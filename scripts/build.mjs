import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'dist');
const BASE_URL = (process.env.BASE_URL ?? '').replace(/\/+$/, '');

const SITE = {
  title: 'Appunti',
  description: 'Ricerche, guide, idee e strumenti raccolti nel tempo.',
  lang: 'it',
  timezone: 'Europe/Rome',
};

marked.setOptions({
  gfm: true,
  breaks: false,
});

function withBase(urlPath) {
  const clean = urlPath.startsWith('/') ? urlPath : `/${urlPath}`;
  if (!BASE_URL) return clean;
  if (clean === '/') return `${BASE_URL}/`;
  return `${BASE_URL}${clean}`;
}

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function stripHtml(value = '') {
  return String(value)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(value = '', max = 220) {
  if (value.length <= max) return value;
  return value.slice(0, max - 3).trimEnd() + '...';
}

function ensureTrailingSlash(p) {
  const withLead = p.startsWith('/') ? p : `/${p}`;
  return withLead.endsWith('/') ? withLead : `${withLead}/`;
}

function parseDate(rawDate, fallbackYmd) {
  if (rawDate instanceof Date && !Number.isNaN(rawDate.getTime())) {
    return rawDate;
  }
  if (typeof rawDate === 'string' && rawDate.trim()) {
    const parsed = new Date(rawDate.trim());
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date(`${fallbackYmd}T00:00:00+01:00`);
}

function formatDateIt(date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: SITE.timezone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('day')}/${get('month')}/${get('year')}`;
}

function formatDateIso(date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SITE.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function formatVersion(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate()),
    pad(date.getUTCHours()),
    pad(date.getUTCMinutes()),
    pad(date.getUTCSeconds()),
  ].join('');
}

function writeRouteHtml(route, html) {
  const normalized = route.replace(/^\/+|\/+$/g, '');
  const targetDir = normalized ? path.join(OUT_DIR, normalized) : OUT_DIR;
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');
}

function renderLayout(page, content, posts) {
  const description = page.description || SITE.description;
  const titleText = page.title ? `${escapeHtml(page.title)} | ${escapeHtml(SITE.title)}` : escapeHtml(SITE.title);
  const extraCss = Array.isArray(page.extra_css) ? page.extra_css : [];
  const extraJs = Array.isArray(page.extra_js) ? page.extra_js : [];
  const year = new Date().getFullYear();

  let mainInner = '';
  if (page.series_id) {
    const chapters = posts
      .filter((p) => p.series_id === page.series_id)
      .sort((a, b) => a.series_order - b.series_order);
    const prevChapter = chapters.find((c) => c.series_order === page.series_order - 1);
    const nextChapter = chapters.find((c) => c.series_order === page.series_order + 1);

    mainInner = `<article class="prose series-article">
      <a class="series-back" href="${withBase('/serie/ai-engineering/')}">← Indice della serie</a>
      <div class="chapter-meta">
        <span>Serie · ${escapeHtml(page.series_label || '')}</span>
        <span>Capitolo ${page.series_order} di ${chapters.length}</span>
      </div>
      <nav class="series-progress" aria-label="Capitoli della serie">
        ${chapters
          .map(
            (chapter) =>
              `<a href="${withBase(chapter.url)}" ${
                chapter.series_order === page.series_order ? 'class="active" aria-current="page"' : ''
              } title="Capitolo ${chapter.series_order}: ${escapeHtml(chapter.series_chapter)}">${chapter.series_order}</a>`
          )
          .join('\n        ')}
      </nav>
      <div class="post-meta"><time datetime="${formatDateIso(page.date)}">${formatDateIt(page.date)}</time> · <span>${escapeHtml(page.series_chapter || '')}</span></div>
      <h1>${escapeHtml(page.title)}</h1>
      ${page.description ? `<p class="summary">${escapeHtml(page.description)}</p>` : ''}
      <div class="series-content">${content}</div>
      <nav class="chapter-navigation" aria-label="Capitoli precedente e successivo">
        ${
          prevChapter
            ? `<a class="chapter-nav-card" href="${withBase(prevChapter.url)}"><span>← Capitolo precedente</span><strong>${escapeHtml(prevChapter.series_chapter)}</strong></a>`
            : ''
        }
        ${
          nextChapter
            ? `<a class="chapter-nav-card next" href="${withBase(nextChapter.url)}"><span>Capitolo successivo →</span><strong>${escapeHtml(nextChapter.series_chapter)}</strong></a>`
            : ''
        }
      </nav>
      <details class="series-index">
        <summary>Indice completo della serie (${chapters.length} capitoli)</summary>
        <ol>
          ${chapters
            .map(
              (chapter) =>
                `<li><a href="${withBase(chapter.url)}"${
                  chapter.series_order === page.series_order ? ' aria-current="page"' : ''
                }>${escapeHtml(chapter.series_chapter)}</a></li>`
            )
            .join('\n          ')}
        </ol>
      </details>
    </article>`;
  } else if (page.layout === 'post' || page.article_style || page.article_layout) {
    mainInner = `<article class="prose${page.article_style ? ' binance-report' : ''}">
      <div class="post-meta"><time>${formatDateIt(page.date)}</time></div>
      <h1>${escapeHtml(page.title)}</h1>
      ${page.description ? `<p class="summary">${escapeHtml(page.description)}</p>` : ''}
      ${content}
    </article>`;
  } else {
    mainInner = content;
  }

  return `<!doctype html>
<html lang="${SITE.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(description)}">
  <title>${titleText}</title>
  <link rel="icon" type="image/svg+xml" data-theme-icon data-dark-src="${withBase('/assets/icons/favicon.svg')}" data-light-src="${withBase('/assets/icons/favicon-light.svg')}" href="${withBase('/assets/icons/favicon.svg')}">
  <meta name="theme-color" content="#0c1422">
  <script src="${withBase('/assets/js/theme.js')}"></script>
  <link rel="stylesheet" href="${withBase('/assets/css/theme.css')}">
  <link rel="stylesheet" href="${withBase('/assets/css/style.css')}">
  <link rel="manifest" href="${withBase('/manifest.webmanifest')}">
  <meta name="application-name" content="Appunti">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="default">
  <link rel="apple-touch-icon" href="${withBase('/assets/icons/icon-192.png')}">
  ${extraCss.map((cssFile) => `<link rel="stylesheet" href="${withBase(cssFile)}">`).join('\n  ')}
  ${extraJs.map((jsFile) => `<script defer src="${withBase(jsFile)}"></script>`).join('\n  ')}
  <script defer src="${withBase('/assets/js/pwa.js')}" data-sw-src="${withBase('/sw.js')}"></script>
  <script defer src="${withBase('/assets/js/install-prompt.js')}"></script>
</head>
<body>
  <header class="site-header">
    <div class="wrap">
      <a class="brand" href="${withBase('/')}">
        <img class="brand-icon" data-theme-icon data-dark-src="${withBase('/assets/icons/favicon.svg')}" data-light-src="${withBase('/assets/icons/favicon-light.svg')}" src="${withBase('/assets/icons/favicon.svg')}" alt="" width="28" height="28">Appunti<span>.</span>
      </a>
      <nav aria-label="Navigazione principale">
        <a href="${withBase('/')}">Articoli</a>
        <a href="${withBase('/serie/ai-engineering/')}">Serie</a>
        <a href="${withBase('/informazioni/')}">Info</a>
        <button type="button" class="theme-toggle" data-theme-toggle aria-label="Passa al tema chiaro" aria-pressed="false"><span class="theme-toggle-icon" aria-hidden="true">☀</span><span class="theme-toggle-label">Tema chiaro</span></button>
      </nav>
    </div>
  </header>
  <main class="wrap${page.wide_layout ? ' wrap-wide' : ''}">
  ${mainInner}
  </main>
  <div id="pwa-update" class="pwa-update" role="status" aria-live="polite" hidden>
    <span>Una nuova versione di Appunti è disponibile.</span>
    <button type="button" id="pwa-update-action">Aggiorna</button>
    <button type="button" id="pwa-update-dismiss" aria-label="Chiudi avviso aggiornamento">×</button>
  </div>
  <aside id="pwa-install" class="pwa-install" aria-label="Invito a installare Appunti" hidden>
    <img class="pwa-install-icon" src="${withBase('/assets/icons/icon-192.png')}" alt="" width="52" height="52" loading="lazy">
    <div class="pwa-install-copy">
      <strong>Installa Appunti sul telefono</strong>
      <p>Leggi gli articoli anche offline e apri Appunti dalla schermata Home.</p>
    </div>
    <div class="pwa-install-actions">
      <button type="button" id="pwa-install-dismiss" class="pwa-install-later">Non ora</button>
      <button type="button" id="pwa-install-action" class="pwa-install-accept">Installa</button>
    </div>
  </aside>
  <footer class="site-footer"><div class="wrap">Appunti · ${year} · Ricerche e guide</div></footer>
</body>
</html>
`;
}

function loadPosts() {
  const postsDir = path.join(ROOT, '_posts');
  const now = Date.now();
  const files = fs
    .readdirSync(postsDir)
    .filter((f) => /\.(md|html)$/i.test(f))
    .sort();

  const posts = [];
  for (const filename of files) {
    const match = filename.match(/^(\d{4}-\d{2}-\d{2})-(.+)\.(md|html)$/i);
    if (!match) continue;
    const [, ymd, slug, ext] = match;
    const fullPath = path.join(postsDir, filename);
    const raw = fs.readFileSync(fullPath, 'utf8');
    const parsed = matter(raw);
    const data = parsed.data || {};
    const date = parseDate(data.date, ymd);

    // Match _config.yml future: false
    if (date.getTime() > now) continue;

    const url = ensureTrailingSlash(data.permalink || `/articoli/${slug}/`);
    const htmlContent =
      ext.toLowerCase() === 'md' ? marked.parse(parsed.content) : parsed.content;

    const categories = Array.isArray(data.categories)
      ? data.categories
      : data.categories
      ? [data.categories]
      : [];

    posts.push({
      ...data,
      date,
      url,
      slug,
      categories,
      content: htmlContent,
      excerpt: truncate(stripHtml(htmlContent), 220),
    });
  }

  // Sort newest first, matching Jekyll site.posts
  posts.sort((a, b) => b.date.getTime() - a.date.getTime());
  return posts;
}

function buildHome(posts) {
  const aiChapters = posts
    .filter((p) => p.series_id === 'ai-engineering')
    .sort((a, b) => a.series_order - b.series_order);
  const otherPosts = posts.filter((p) => !p.series_id);

  const seriesSection =
    aiChapters.length > 0
      ? `<section class="home-series" aria-labelledby="home-series-title">
  <div class="home-series-top"><span class="eyebrow">IN EVIDENZA · SERIE IN ${aiChapters.length} CAPITOLI</span><span class="home-series-pill">AI Engineering</span></div>
  <h2 id="home-series-title"><a href="${withBase('/serie/ai-engineering/')}">Da Vibe Coder ad AI Engineer</a></h2>
  <p>Dal primo prompt alla Software Factory: una guida ragionata a stack, skills, GitHub, test e agenti AI, con esempi e valutazione critica.</p>
  <ol class="home-series-preview">
    ${aiChapters
      .slice(0, 3)
      .map(
        (chapter) =>
          `<li><a href="${withBase(chapter.url)}"><span>${chapter.series_order}</span>${escapeHtml(chapter.series_chapter)}</a></li>`
      )
      .join('\n    ')}
  </ol>
  <a class="series-cta" href="${withBase('/serie/ai-engineering/')}">Apri tutti i ${aiChapters.length} capitoli →</a>
</section>`
      : '';

  const listingCards = otherPosts
    .map(
      (post) => `<article class="postcard">
      <div class="post-meta"><time datetime="${formatDateIso(post.date)}">${formatDateIt(post.date)}</time>
      ${post.categories.map((cat) => `<span class="category">${escapeHtml(String(cat).replaceAll('-', ' '))}</span>`).join('')}</div>
      <h3><a href="${withBase(post.url)}">${escapeHtml(post.title)}</a></h3>
      <p>${escapeHtml(post.description || post.excerpt)}</p>
      <a class="readmore" href="${withBase(post.url)}">Leggi l'articolo →</a>
    </article>`
    )
    .join('\n  ');

  const content = `<section class="intro">
  <span class="eyebrow">RACCOLTA DI IDEE · GUIDE · TECNOLOGIA</span>
  <h1>Appunti<span class="dot">.</span></h1>
  <p>Uno spazio per conservare ricerche, confronti e approfondimenti. Articoli indipendenti, serie tematiche e strumenti interattivi.</p>
</section>
${seriesSection}
<section class="listing">
  <div class="section-heading"><h2>Altri articoli</h2><span>${otherPosts.length} pubblicati</span></div>
  ${listingCards}
</section>`;

  const html = renderLayout(
    { title: 'Appunti — Ricerche e guide', description: SITE.description },
    content,
    posts
  );
  writeRouteHtml('/', html);
}

function buildSeriesPage(posts) {
  const chapters = posts
    .filter((p) => p.series_id === 'ai-engineering')
    .sort((a, b) => a.series_order - b.series_order);

  const content = `<section class="series-lead">
  <span class="eyebrow">SERIE · SVILUPPO E INTELLIGENZA ARTIFICIALE</span>
  <h1>Da Vibe Coder<br>ad AI Engineer<span class="dot">.</span></h1>
  <p class="series-subtitle">Sette capitoli per capire come usare gli agenti AI senza rinunciare alle buone pratiche di ingegneria del software.</p>
  <div class="series-stats"><span>${chapters.length} capitoli</span><span>Una roadmap pratica</span><span>Test, GitHub e sicurezza</span></div>
  ${
    chapters.length > 0
      ? `<a class="series-cta" href="${withBase(chapters[0].url)}">Inizia dal capitolo 1 →</a>`
      : ''
  }
</section>
<section class="series-overview" aria-labelledby="capitoli-title">
  <div class="section-heading"><h2 id="capitoli-title">Indice della serie</h2><span>Leggi in ordine</span></div>
  <ol class="series-toc">
  ${chapters
    .map(
      (chapter) => `<li class="series-toc-item">
      <a href="${withBase(chapter.url)}">
        <span class="toc-number">${String(chapter.series_order).padStart(2, '0')}</span>
        <span class="toc-body"><strong>${escapeHtml(chapter.series_chapter)}</strong><small>${escapeHtml(chapter.description || '')}</small></span>
        <span class="toc-arrow" aria-hidden="true">↗</span>
      </a>
    </li>`
    )
    .join('\n  ')}
  </ol>
</section>
<aside class="series-about">
  <h2>Da dove nasce la serie?</h2>
  <p>Dal video <a href="https://youtu.be/uD99aKV4fq8">From Vibe Coder to AI Engineer: The Complete Roadmap</a> di Leon van Zyl, presentato all'AI Practitioners Summit 2026. I primi sei articoli seguono la struttura della conferenza; il settimo aggiunge una valutazione critica, un piano applicativo, una checklist e le conclusioni.</p>
  <p>Gli articoli sono una rielaborazione in italiano basata sulla trascrizione del video, con consigli ed esempi pratici indipendenti. Non sono una traduzione integrale.</p>
</aside>`;

  const html = renderLayout(
    {
      title: 'Da Vibe Coder ad AI Engineer — Serie completa',
      description:
        'Sette articoli per passare dai prompt isolati a un processo di sviluppo affidabile con coding agent, GitHub, CI/CD e Software Factory.',
    },
    content,
    posts
  );
  writeRouteHtml('/serie/ai-engineering/', html);
}

function buildInfoPage(posts) {
  const content = `<section class="prose"><h1>Informazioni</h1><p>Appunti è una raccolta in continuo aggiornamento di ricerche, guide tecniche, confronti e strumenti statici.</p><p>Gli articoli vengono pubblicati su GitHub e distribuiti gratuitamente con GitHub Pages.</p><p><a href="${withBase('/')}">← Torna agli articoli</a></p></section>`;
  const html = renderLayout(
    { title: 'Informazioni', description: SITE.description },
    content,
    posts
  );
  writeRouteHtml('/informazioni/', html);
}

function buildOfflinePage(posts) {
  const content = `<section class="prose offline-page">
  <div class="eyebrow">APPUNTI · LETTURA OFFLINE</div>
  <h1>Non sei connesso.</h1>
  <p>Puoi continuare a leggere gli articoli già salvati nella memoria del dispositivo. Le nuove pagine saranno disponibili quando tornerai online.</p>
  <a class="series-cta" href="${withBase('/')}">Torna agli articoli</a>
  <p>Se questa è la prima visita dopo l'installazione, apri Appunti una volta con Internet per completare il salvataggio automatico delle pagine.</p>
</section>`;
  const html = renderLayout(
    {
      title: 'Modalità offline — Appunti',
      description: 'Sei offline: puoi consultare gli articoli già salvati sul dispositivo.',
    },
    content,
    posts
  );
  writeRouteHtml('/offline/', html);
}

function buildManifest() {
  const raw = fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8');
  const manifest = JSON.parse(raw);
  const rewrite = (val) =>
    typeof val === 'string' ? withBase(val.replace(/^\/appunti(?=\/|$)/, '') || '/') : val;

  manifest.id = rewrite(manifest.id);
  manifest.start_url = rewrite(manifest.start_url);
  manifest.scope = rewrite(manifest.scope);
  if (Array.isArray(manifest.icons)) {
    manifest.icons = manifest.icons.map((icon) => ({
      ...icon,
      src: rewrite(icon.src),
    }));
  }

  fs.writeFileSync(
    path.join(OUT_DIR, 'manifest.webmanifest'),
    JSON.stringify(manifest, null, 2) + '\n',
    'utf8'
  );
}

function buildServiceWorker(posts) {
  const version = formatVersion(new Date());
  const scope = withBase('/');
  const offlineUrl = withBase('/offline/');
  const pageUrls = [
    withBase('/'),
    withBase('/informazioni/'),
    withBase('/serie/ai-engineering/'),
    offlineUrl,
    ...posts.map((p) => withBase(p.url)),
  ];
  const assetUrls = [
    '/assets/css/theme.css',
    '/assets/css/style.css',
    '/assets/css/ai-coding.css',
    '/assets/css/report-theme.css',
    '/assets/js/theme.js',
    '/assets/js/pwa.js',
    '/assets/js/install-prompt.js',
    '/assets/js/ai-coding.js',
    '/assets/icons/favicon.svg',
    '/assets/icons/favicon-light.svg',
    '/assets/icons/icon-192.png',
    '/assets/icons/icon-512.png',
    '/assets/icons/icon-maskable.png',
    '/manifest.webmanifest',
  ].map(withBase);

  const sw = `/* Appunti: Service Worker condiviso per tutte le pagine e per i nuovi articoli. */
'use strict';
const SCOPE = ${JSON.stringify(scope)};
const VERSION = ${JSON.stringify(version)};
const PREFIX = 'appunti-pwa-';
const STATIC_CACHE = PREFIX + 'static-' + VERSION;
const PAGE_CACHE = PREFIX + 'pages-' + VERSION;
const OFFLINE_URL = ${JSON.stringify(offlineUrl)};

const PAGE_URLS = ${JSON.stringify(pageUrls, null, 2)};
const ASSET_URLS = ${JSON.stringify(assetUrls, null, 2)};

self.addEventListener('install', function (event) {
  event.waitUntil((async function () {
    const staticCache = await caches.open(STATIC_CACHE);
    await staticCache.addAll(ASSET_URLS);
    const pageCache = await caches.open(PAGE_CACHE);
    await pageCache.addAll(PAGE_URLS);
  })());
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    const keys = await caches.keys();
    await Promise.all(keys.filter(function (key) {
      return key.startsWith(PREFIX) && key !== STATIC_CACHE && key !== PAGE_CACHE;
    }).map(function (key) { return caches.delete(key); }));
    await self.clients.claim();
  })());
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;
  if (request.mode === 'navigate') {
    event.respondWith((async function () {
      try {
        const response = await fetch(request);
        if (response.ok && response.type === 'basic') {
          const cache = await caches.open(PAGE_CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        const cached = await caches.match(request, { ignoreSearch: true });
        return cached || await caches.match(OFFLINE_URL) ||
          new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
      }
    })());
    return;
  }
  event.respondWith((async function () {
    const cached = await caches.match(request, { ignoreSearch: true });
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && response.type === 'basic') {
      const cache = await caches.open(STATIC_CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
`;
  fs.writeFileSync(path.join(OUT_DIR, 'sw.js'), sw, 'utf8');
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function main() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const posts = loadPosts();
  buildHome(posts);
  buildSeriesPage(posts);
  buildInfoPage(posts);
  buildOfflinePage(posts);

  for (const post of posts) {
    const html = renderLayout(post, post.content, posts);
    writeRouteHtml(post.url, html);
  }

  copyDir(path.join(ROOT, 'assets'), path.join(OUT_DIR, 'assets'));
  buildManifest();
  buildServiceWorker(posts);

  console.log(`Built Appunti into dist/ (${posts.length} posts, base="${BASE_URL || '/'}")`);
}

main();
