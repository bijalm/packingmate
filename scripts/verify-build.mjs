import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
async function inspect(directory = 'dist') {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory()) {
      assert.equal(entry.name, 'assets', `Unexpected published directory: ${path}`);
      await inspect(path);
    } else {
      assert.ok(/\.(html|js|css|svg)$/.test(entry.name) || entry.name === 'THIRD_PARTY_NOTICES.txt');
      assert.ok(!['app.js', 'domain.js', 'storage.js'].includes(entry.name), 'V1 persistence must not ship');
      const text = await readFile(path, 'utf8');
      assert.doesNotMatch(text, /sb_secret_[A-Za-z0-9_-]+|-----BEGIN .*PRIVATE KEY-----|sourceMappingURL/);
    }
  }
}
await inspect();
const html = await readFile('dist/index.html', 'utf8');
assert.match(html, /\/assets\/[^" ]+\.js/);
assert.doesNotMatch(html, /src\/main|public\/app/);
console.log('Production output contains only intended bundled assets; no V1 persistence scripts.');
