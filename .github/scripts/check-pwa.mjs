/* Structural smoke tests of the generated site directory (default: dist/). */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const buildDir = process.env.BUILD_DIR || 'dist';
const rawBase = (process.env.BASE_URL ?? '').trim();
const baseUrl = !rawBase || rawBase === '/' ? '' : `/${rawBase.replace(/^\/+|\/+$/g, '')}`;
const basePrefix = baseUrl ? `${baseUrl}/` : '/';
const siteUrl = (process.env.SITE_URL ?? '').trim().replace(/\/+$/, '');

const root = path.resolve(buildDir);
const file = (name) => path.join(root, name);
const content = (name) => fs.readFileSync(file(name), 'utf8');
const withBase = (p) => {
  const clean = p.startsWith('/') ? p : `/${p}`;
  if (!baseUrl) return clean;
  return clean === '/' ? `${baseUrl}/` : `${baseUrl}${clean}`;
};

const manifest = JSON.parse(content('manifest.webmanifest'));
assert.equal(manifest.id, basePrefix, 'manifest.id must match BASE_URL');
assert.equal(manifest.start_url, basePrefix, 'manifest.start_url must match BASE_URL');
assert.equal(manifest.scope, basePrefix, 'manifest.scope must match BASE_URL');
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.icons.length, 3);
for (const icon of manifest.icons) {
  assert.ok(icon.src.startsWith(basePrefix), `Icon outside BASE_URL scope: ${icon.src}`);
  assert.ok(!icon.src.includes('//'), `Double slash in icon path: ${icon.src}`);
  const rel = icon.src.slice(basePrefix.length);
  const bytes = fs.readFileSync(file(rel));
  assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a', rel);
  const expected = Number(icon.sizes.split('x')[0]);
  assert.equal(bytes.readUInt32BE(16), expected, rel + ' width');
  assert.equal(bytes.readUInt32BE(20), expected, rel + ' height');
}

const sw = content('sw.js');
assert.ok(!sw.includes('{{') && !sw.includes('{%'), 'Uncompiled Liquid syntax in sw.js');
const context = {
  self: { addEventListener() {}, location: { origin: siteUrl || 'http://localhost:3000' } },
};
vm.runInNewContext(sw + '\nthis.__sw = { PAGE_URLS, ASSET_URLS, SCOPE, VERSION };', context);
const data = context.__sw;
assert.equal(data.SCOPE, basePrefix, 'SW SCOPE must match BASE_URL');
assert.match(data.VERSION, /^\d{14}$/, 'SW VERSION must be YYYYMMDDHHMMSS');
assert.ok(data.PAGE_URLS.length >= 15, 'Expected core pages + all published articles');
assert.equal(new Set(data.PAGE_URLS).size, data.PAGE_URLS.length, 'No duplicate precache URLs');

for (const rawUrl of [...data.PAGE_URLS, ...data.ASSET_URLS]) {
  assert.ok(rawUrl.startsWith(basePrefix), 'URL outside PWA scope: ' + rawUrl);
  assert.ok(!rawUrl.includes('//'), 'Double slash in precache URL: ' + rawUrl);
  const pathname = rawUrl.slice(basePrefix.length);
  const target = pathname.endsWith('/') || pathname === '' ? pathname + 'index.html' : pathname;
  assert.ok(fs.existsSync(file(target)), 'Unpublished precache URL: ' + rawUrl);
}

for (const pageUrl of data.PAGE_URLS) {
  const pathname = pageUrl.slice(basePrefix.length);
  const target = pathname.endsWith('/') || pathname === '' ? pathname + 'index.html' : pathname;
  const html = content(target);
  assert.ok(!html.includes('{{') && !html.includes('{%'), 'Uncompiled Liquid in ' + pageUrl);
  assert.equal((html.match(/<html\b/gi) || []).length, 1, 'Expected single <html> in ' + pageUrl);
  assert.equal((html.match(/<h1\b/gi) || []).length, 1, 'Expected single <h1> in ' + pageUrl);
  assert.ok(html.includes(`data-sw-src="${withBase('/sw.js')}"`), 'Missing SW URL in ' + pageUrl);
  assert.ok(html.includes(`href="${withBase('/manifest.webmanifest')}"`), 'Missing manifest in ' + pageUrl);
  assert.ok(html.includes('id="pwa-install"'), 'Missing install banner in ' + pageUrl);
  if (siteUrl) {
    assert.ok(
      html.includes(`<link rel="canonical" href="${siteUrl}${pageUrl}">`),
      `Missing or invalid canonical link in ${pageUrl}`
    );
  } else {
    assert.ok(!html.includes('rel="canonical"'), `Unexpected canonical link without SITE_URL in ${pageUrl}`);
  }
}

const home = content('index.html');
assert.ok(home.includes('id="pwa-install-dismiss"'), 'Home missing Non ora action');
assert.ok(home.includes('id="pwa-install-action"'), 'Home missing Installa action');
assert.ok(home.includes(withBase('/assets/js/install-prompt.js')), 'Home missing installation script');
assert.ok(
  data.ASSET_URLS.includes(withBase('/assets/js/install-prompt.js')),
  'Service Worker must precache installation script'
);

const report = content('articoli/ai-coding-2026/index.html');
assert.ok(report.includes('site-header'), 'Report missing shared site navigation');
assert.ok(report.includes('ai-coding.css'), 'Report missing isolated styles');
assert.ok(report.includes('ai-coding.js'), 'Report missing interactive script');
assert.ok(report.includes('id="bars"'), 'Cost calculator missing');
assert.ok(report.includes('data-theme-toggle'), 'Theme toggle missing');
assert.ok(report.includes('site-footer'), 'Report missing shared footer');

for (let n = 1; n <= 7; n++) {
  const prefix = withBase('/serie/ai-engineering/' + String(n).padStart(2, '0') + '-');
  const chapter = data.PAGE_URLS.find((url) => url.startsWith(prefix));
  assert.ok(chapter, 'Missing series chapter ' + n);
  const html = content(chapter.slice(basePrefix.length) + 'index.html');
  assert.ok(html.includes('series-progress'), 'Missing chapter navigation ' + n);
}

console.log(
  `PWA build check passed (${buildDir}, base="${basePrefix}"): ${data.PAGE_URLS.length} pages and ${data.ASSET_URLS.length} assets precached.`
);
