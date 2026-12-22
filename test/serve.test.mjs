import { once } from 'node:events';
import assert from 'node:assert/strict';
import test from 'node:test';
import { localApp } from '../scripts/serve.mjs';

test('publica só os arquivos permitidos no servidor local, sem rota de envio', async () => {
  const server = localApp();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const page = await fetch(base);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-security-policy'), /connect-src 'self'/);
    assert.match(await page.text(), /Fábrica de Figurinhas/);
    const wasm = await fetch(`${base}/ffmpeg-core/ffmpeg-core.wasm`, { method: 'HEAD' });
    assert.equal(wasm.status, 200);
    assert.equal(wasm.headers.get('content-type'), 'application/wasm');
    for (const path of ['/package-lock.json', '/.git/config', '/README.md', '/ffmpeg/package.json', '/node_modules/@ffmpeg/core/package.json']) {
      assert.equal((await fetch(base + path)).status, 404);
    }
    assert.equal((await fetch(`${base}/`, { method: 'POST', body: 'fixture' })).status, 405);
  } finally {
    server.close();
  }
});
