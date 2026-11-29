const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

test('Pages build serves crawler files that point only to the canonical game URL', (t) => {
  const root = path.join(__dirname, '..');
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'mini-nasa-build-'));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  fs.mkdirSync(path.join(fixture, 'assets'));
  for (const name of ['index.html', 'robots.txt', 'sitemap.xml']) {
    fs.copyFileSync(path.join(root, name), path.join(fixture, name));
  }
  execFileSync(process.execPath, [path.join(root, 'scripts/build.mjs')], { cwd: fixture });
  const read = (name) => fs.readFileSync(path.join(fixture, 'dist', name), 'utf8');
  const [, canonical] = read('index.html').match(/<link rel="canonical" href="([^"]+)">/);
  const robots = read('robots.txt');
  assert.match(robots, /^User-agent: \*\nDisallow:\n/m);
  assert.ok(robots.includes('Sitemap: ' + new URL('sitemap.xml', canonical)));
  assert.match(read('sitemap.xml'), /xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/);
  assert.deepEqual([...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]), [canonical]);
});
