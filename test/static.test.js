import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { readFile } from 'node:fs/promises';
import { createVercelConfig } from '../scripts/vercel-config.mjs';

test('AC-16: local static server serves every application asset and no repository documents', async t => {
  const probe = createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  const child = spawn(process.execPath, ['scripts/serve.js'], {
    cwd: new URL('../', import.meta.url), env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  t.after(async () => { if (child.exitCode === null) { const exit = once(child, 'exit'); child.kill(); await exit; } });
  await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'error').then(([error]) => { throw error; }),
    once(child, 'exit').then(([code]) => { throw new Error(`Local server exited: ${code}`); }),
  ]);
  const origin = `http://127.0.0.1:${port}`;
  for (const [path, mime] of [['/', 'text/html'], ['/styles.css', 'text/css'], ['/app.js', 'text/javascript'], ['/domain.js', 'text/javascript'], ['/storage.js', 'text/javascript'], ['/favicon.svg', 'image/svg+xml']]) {
    // This asset-boundary test does not exercise pooled connection lifetime.
    const response = await fetch(origin + path, { headers: { Connection: 'close' } });
    assert.equal(response.status, 200, path);
    assert.ok(response.headers.get('content-type').startsWith(mime), path);
    assert.ok((await response.text()).length > 0, path);
  }
  for (const path of ['/SPEC.md', '/package.json', '/test/domain.test.js', '/api/packing']) assert.equal((await fetch(origin + path, { headers: { Connection: 'close' } })).status, 404, path);
});

test('V1 assets remain local and V2 uses isolated Vite distribution', async () => {
  const config = createVercelConfig();
  assert.equal(config.framework, 'vite');
  assert.equal(config.outputDirectory, 'dist');
  assert.equal(config.buildCommand, 'npm test && npm run check && npm run build');
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  for (const [, asset] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (asset.startsWith('#') || asset === './') continue;
    assert.ok(asset.startsWith('./'), `External resource: ${asset}`);
    await readFile(new URL(`../public/${asset.slice(2)}`, import.meta.url));
  }
  for (const file of ['app.js', 'domain.js', 'storage.js', 'styles.css']) {
    const source = await readFile(new URL(`../public/${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|https?:\/\//, file);
  }
});
