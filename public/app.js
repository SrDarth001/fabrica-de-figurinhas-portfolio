/* Edição de portfólio: recorte e conversão local, adaptados da Fábrica de Figurinhas v0.10. */
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const file = el('fileInput');
  const pick = el('pickBtn');
  const cropBox = el('cropBox');
  const frame = el('cropFrame');
  const rounded = el('cropOn');
  const x = el('cropX');
  const y = el('cropY');
  const zoom = el('cropZ');
  const controls = el('cropCtls');
  const output = el('previewBox');
  const progress = el('progress');
  const mime = { gif: 'image/gif', mp4: 'video/mp4', webm: 'video/webm' };
  const maxBytes = 40 * 1000 * 1000;
  const targetBytes = 480 * 1024;
  const stickerLimit = 500 * 1024;
  const core = new URL('./ffmpeg-core/', location.href);
  let engine;
  let outputURL;
  let busy = false;

  function status(message = '', error = false) {
    el('status').textContent = message;
    el('status').classList.toggle('error', error);
  }

  function selectCrop(source, type) {
    return new Promise((resolve, reject) => {
      const sourceURL = URL.createObjectURL(source);
      const isImage = type.startsWith('image/');
      const media = document.createElement(isImage ? 'img' : 'video');
      const go = el('cropGo');
      const cancel = el('cropCancel');
      let width = 0, height = 0, done = false, timer;
      const onResize = new ResizeObserver(layout);

      function finish(result, error) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        onResize.disconnect();
        for (const control of [rounded, x, y, zoom]) control.oninput = null;
        go.onclick = null;
        cancel.onclick = null;
        frame.replaceChildren();
        media.removeAttribute('src');
        URL.revokeObjectURL(sourceURL);
        cropBox.hidden = true;
        if (error) reject(error); else resolve(result);
      }
      function layout() {
        controls.hidden = !rounded.checked;
        if (!width || !height || !frame.clientWidth) return;
        const side = frame.clientWidth;
        const selection = Math.min(width, height) / (Number(zoom.value) / 100);
        const factor = rounded.checked ? side / selection : Math.min(side / width, side / height);
        media.style.width = `${width * factor}px`;
        media.style.height = `${height * factor}px`;
        const left = rounded.checked ? -(width - selection) * Number(x.value) * factor / 100 : (side - width * factor) / 2;
        const top = rounded.checked ? -(height - selection) * Number(y.value) * factor / 100 : (side - height * factor) / 2;
        media.style.left = `${left}px`;
        media.style.top = `${top}px`;
      }
      function ready() {
        width = isImage ? media.naturalWidth : media.videoWidth;
        height = isImage ? media.naturalHeight : media.videoHeight;
        if (!width || !height || width > 4096 || height > 4096) {
          finish(null, new Error('Use uma imagem ou vídeo de até 4096 pixels de cada lado.'));
          return;
        }
        clearTimeout(timer);
        cropBox.hidden = false;
        layout();
        onResize.observe(frame);
        status('Ajuste o recorte e clique em Criar figurinha.');
        go.focus({ preventScroll: true });
      }
      rounded.checked = true;
      x.value = '50'; y.value = '50'; zoom.value = '100';
      for (const control of [rounded, x, y, zoom]) control.oninput = layout;
      go.onclick = () => finish({ on: rounded.checked, x: Number(x.value) / 100, y: Number(y.value) / 100, zoom: Number(zoom.value) / 100 });
      cancel.onclick = () => finish(null);
      if (isImage) media.onload = ready;
      else {
        media.muted = true; media.loop = true; media.autoplay = true; media.playsInline = true;
        media.onloadedmetadata = ready;
      }
      const unreadable = () => finish(null, new Error('O navegador não conseguiu abrir esse arquivo. Verifique o formato e selecione outro.'));
      media.onerror = unreadable;
      frame.replaceChildren(media);
      timer = setTimeout(unreadable, 8000);
      media.src = sourceURL;
    });
  }

  async function getEngine() {
    if (engine) return engine;
    if (!window.FFmpegWASM?.FFmpeg) throw new Error('Conversor não instalado. Execute npm ci e reinicie a demo.');
    const ff = new window.FFmpegWASM.FFmpeg();
    ff.on('progress', ({ progress: value }) => {
      if (Number.isFinite(value) && value >= 0) progress.value = Math.min(1, value);
    });
    try {
      await ff.load({ coreURL: new URL('ffmpeg-core.js', core).href, wasmURL: new URL('ffmpeg-core.wasm', core).href });
    } catch {
      ff.terminate();
      throw new Error('Não consegui carregar o conversor local. Reinicie a demo e tente de novo.');
    }
    engine = ff;
    return engine;
  }

  async function convert(source, ext, crop) {
    const ff = await getEngine();
    const input = `entrada.${ext}`;
    const outputName = 'saida.webp';
    try {
      await ff.writeFile(input, new Uint8Array(await source.arrayBuffer()));
      let result;
      for (const [quality, fps] of [[80, 15], [65, 15], [50, 12], [40, 10]]) {
        progress.value = 0;
        const side = `floor(min(iw\\,ih)/${crop.zoom})`;
        const slicing = crop.on ? `,crop=w=${side}:h=${side}:x=(iw-ow)*${crop.x}:y=(ih-oh)*${crop.y}` : '';
        const filter = `fps=${fps},format=rgba${slicing},scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,setsar=1`;
        const code = await ff.exec(['-i', input, '-t', '8', '-vf', filter, '-an', '-c:v', 'libwebp', '-lossless', '0', '-q:v', String(quality), '-loop', '0', '-y', outputName], 120_000);
        if (code !== 0) throw new Error('Não consegui converter esse arquivo. Tente um GIF ou vídeo mais curto ou menor.');
        const candidate = await ff.readFile(outputName);
        if (!(candidate instanceof Uint8Array) || candidate.length === 0) throw new Error('A conversão não gerou um arquivo.');
        if (!result || candidate.length < result.length) result = candidate;
        if (result.length <= targetBytes) break;
      }
      return result;
    } finally {
      await ff.deleteFile(input).catch(() => {});
      await ff.deleteFile(outputName).catch(() => {});
    }
  }

  pick.onclick = () => file.click();
  file.onchange = async () => {
    const source = file.files?.[0];
    file.value = '';
    if (!source || busy) return;
    output.hidden = true;
    el('download').removeAttribute('href');
    el('previewImg').removeAttribute('src');
    if (outputURL) { URL.revokeObjectURL(outputURL); outputURL = undefined; }
    const ext = source.name.split('.').pop()?.toLowerCase();
    if (!Object.hasOwn(mime, ext) || source.size === 0 || source.size > maxBytes) {
      status('Escolha um GIF, MP4 ou WebM válido de até 40 MB.', true);
      return;
    }
    busy = true;
    pick.disabled = true;
    status('Abrindo arquivo…');
    try {
      const crop = await selectCrop(source, mime[ext]);
      if (!crop) { status('Recorte cancelado.'); return; }
      status('Convertendo no navegador…');
      progress.value = 0;
      progress.hidden = false;
      const bytes = await convert(source, ext, crop);
      outputURL = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }));
      el('previewImg').src = outputURL;
      el('download').href = outputURL;
      el('sizeLabel').textContent = `512 × 512 · ${new Intl.NumberFormat('pt-BR').format(bytes.length)} bytes`;
      output.hidden = false;
      status(bytes.length > stickerLimit ? 'O arquivo passou de 500 KB. Para reduzir, tente um trecho mais curto.' : 'Conversão concluída.');
    } catch (error) {
      status(error?.message ?? 'Erro inesperado. Tente outro arquivo.', true);
    } finally {
      progress.hidden = true;
      busy = false;
      pick.disabled = false;
      if (output.hidden) pick.focus({ preventScroll: true });
    }
  };
})();
