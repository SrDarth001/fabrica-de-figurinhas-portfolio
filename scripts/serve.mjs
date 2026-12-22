import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const routes = new Map([
  ['/', ['public/index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['public/app.js', 'text/javascript; charset=utf-8']],
  ['/style.css', ['public/style.css', 'text/css; charset=utf-8']],
  ['/icon.svg', ['public/icon.svg', 'image/svg+xml']],
  ['/ffmpeg/ffmpeg.js', ['node_modules/@ffmpeg/ffmpeg/dist/umd/ffmpeg.js', 'text/javascript']],
  ['/ffmpeg/814.ffmpeg.js', ['node_modules/@ffmpeg/ffmpeg/dist/umd/814.ffmpeg.js', 'text/javascript']],
  ['/ffmpeg-core/ffmpeg-core.js', ['node_modules/@ffmpeg/core/dist/umd/ffmpeg-core.js', 'text/javascript']],
  ['/ffmpeg-core/ffmpeg-core.wasm', ['node_modules/@ffmpeg/core/dist/umd/ffmpeg-core.wasm', 'application/wasm']],
]);

export function localApp() {
  return createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; style-src 'self'; img-src 'self' blob:; media-src blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const route = routes.get((req.url ?? '').split('?')[0]);
    if (!route) { res.writeHead(404).end(); return; }
    const [relative, type] = route;
    const path = fileURLToPath(new URL(relative, root));
    try {
      const file = await stat(path);
      res.writeHead(200, { 'Content-Type': type, 'Content-Length': file.size, 'Cache-Control': 'no-store' });
      if (req.method === 'HEAD') { res.end(); return; }
      const stream = createReadStream(path);
      stream.on('error', () => res.destroy());
      res.on('close', () => stream.destroy());
      stream.pipe(res);
    } catch {
      res.writeHead(404).end();
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number.parseInt(process.env.PORT ?? '4173', 10);
  localApp().listen(port, '127.0.0.1', () => console.log(`Abra http://127.0.0.1:${port}/ no navegador.`));
}
