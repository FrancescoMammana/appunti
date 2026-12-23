import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSite } from './scripts/build.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');
const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';
const STATIC_ASSET_EXT_RE = /\.(?:js|mjs|css|png|jpe?g|gif|svg|webp|ico|webmanifest|json|woff2?|ttf|txt|xml|map)$/i;

// Build static assets before serving so `node server.js` always starts cleanly.
buildSite();

const app = express();
app.disable('x-powered-by');

app.get('/favicon.ico', (_req, res) => {
  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.sendFile(path.join(DIST_DIR, 'assets/icons/favicon.svg'));
});

app.get('/manifest.webmanifest', (_req, res) => {
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(DIST_DIR, 'manifest.webmanifest'));
});

app.get('/sw.js', (_req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Service-Worker-Allowed', '/');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(DIST_DIR, 'sw.js'));
});

app.use(
  express.static(DIST_DIR, {
    extensions: ['html'],
    index: 'index.html',
    setHeaders(res, filePath) {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  })
);

// Return pure 404 for missing static assets instead of masking them with index.html.
app.use((req, res) => {
  if (STATIC_ASSET_EXT_RE.test(req.path)) {
    return res.status(404).end();
  }
  const cleanPath = req.path.replace(/^\/+|\/+$/g, '');
  if (cleanPath && !cleanPath.includes('..')) {
    const candidate = path.join(DIST_DIR, cleanPath, 'index.html');
    if (candidate.startsWith(DIST_DIR + path.sep) && fs.existsSync(candidate)) {
      return res.sendFile(candidate);
    }
  }
  res.status(404).sendFile(path.join(DIST_DIR, 'index.html'));
});

const server = app.listen(PORT, HOST, () => {
  console.log(`Appunti server running on http://${HOST}:${PORT}`);
});

server.on('error', (err) => {
  console.error('Failed to start Appunti server:', err);
  process.exit(1);
});

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 2000).unref();
  });
}
