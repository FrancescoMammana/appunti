# Appunti

Un sito di appunti dove raccolgo ricerche, guide tecniche, confronti e strumenti interattivi.

Sito statico generato in modo deterministico con **Node.js + npm** (`scripts/build.mjs`) e pubblicato su **GitHub Pages** tramite **GitHub Actions**.

## Struttura

- `scripts/build.mjs` — generatore statico deterministico: valida front matter e gerarchia `H1`, compila Markdown/HTML e genera home, indice della serie, pagina info, pagina offline, `manifest.webmanifest` e `sw.js` dentro `dist/`.
- `server.js` — server Express locale/di anteprima (`0.0.0.0:3000`) con `404` puri per asset statici mancanti e MIME type PWA corretti.
- `_posts/YYYY-MM-DD-slug.{md,html}` — articoli Markdown e report HTML interattivi.
- `manifest.webmanifest` — manifest PWA con percorsi neutri a cui la build applica `BASE_URL`.
- `assets/css/theme.css` — palette scura e chiara condivise.
- `assets/css/style.css` — stile principale del blog.
- `assets/css/report-theme.css` — correzioni di contrasto per il report *AI Coding 2026* in modalità chiara.
- `assets/js/theme.js` — selettore Chiaro/Scuro con preferenza salvata nel browser.
- `assets/js/pwa.js` e `assets/js/install-prompt.js` — registrazione del Service Worker, avviso di aggiornamento e invito all'installazione su smartphone.
- `assets/icons/` — favicon SVG dinamiche e icone PNG della PWA.
- `.github/workflows/pwa-validate.yml` — validazione deterministica su PR (lint, build, PWA, banner installazione).
- `.github/workflows/deploy-pages.yml` — build e deploy automatico di `dist/` su GitHub Pages ai push su `main`.
- `.github/scripts/check-pwa.mjs` e `.github/scripts/check-install-prompt.mjs` — test automatici parametrici su `BUILD_DIR`, `BASE_URL` e `SITE_URL`.
- `package.json` e `package-lock.json` — dipendenze e script `npm`.
- `GUIDA-PUBBLICAZIONE.md` — guida operativa per pubblicare nuovi articoli.
- `AGENTS.md` — regole di lavoro obbligatorie per sviluppatori e agenti AI.

## Sviluppo locale e variabili d'ambiente

```bash
npm ci
npm run dev      # compila in dist/ e avvia server Express su http://0.0.0.0:3000
npm run lint     # controllo sintattico di scripts/build.mjs e server.js
npm run build    # build statica pulita in dist/
```

Variabili supportate in build:

- `SOURCE_DATE_EPOCH` — timestamp Unix in secondi per rendere la build riproducibile byte-for-byte (versione `sw.js`, anno footer, filtro date future). In CI viene calcolato con `git log -1 --format=%ct`.
- `BASE_URL` — prefisso percorso (`""` in locale/VPS su `/`, `"/appunti"` su GitHub Pages).
- `SITE_URL` — origine pubblica opzionale (es. `https://francescomammana.github.io`) per emettere `<link rel="canonical">`.

## Pubblicazione su GitHub Pages

Apri **Settings → Pages → Build and deployment** sul repository e seleziona **GitHub Actions**. Ad ogni merge su `main`, `.github/workflows/deploy-pages.yml` compila `dist/` con `BASE_URL=/appunti`, valida PWA e layout e pubblica la cartella generata.

Sito pubblico: https://francescomammana.github.io/appunti/

## Nuovi articoli

Crea un file in `_posts/YYYY-MM-DD-slug.{md,html}` rispettando il contratto validato da `scripts/build.mjs` (dettagli in [`GUIDA-PUBBLICAZIONE.md`](GUIDA-PUBBLICAZIONE.md) e [`AGENTS.md`](AGENTS.md)). Home, serie e cache offline in `sw.js` si aggiornano automaticamente a ogni build.

Non pubblicare credenziali o informazioni riservate: repository e sito sono pubblici.

## Regole di lavoro

Ogni modifica passa da un branch e da una pull request verso `main`, con verifiche `npm run lint`, `npm run build` e test PWA verdi prima del merge. Non modificare mai manualmente la cartella generata `dist/`.

## Prima serie di approfondimento

[Da Vibe Coder ad AI Engineer](https://francescomammana.github.io/appunti/serie/ai-engineering/) — 7 articoli dedicati al metodo di sviluppo con coding agent, rielaborati dal video di Leon van Zyl. I capitoli vivono in `_posts/` con `series_id: ai-engineering` e sono collegati automaticamente con indice e navigazione precedente/successivo.

## Modalità chiara e scura

Logo e favicon seguono automaticamente il tema scelto (scuro predefinito). Il pulsante **Tema chiaro / Tema scuro** è incluso dal template condiviso e salva la scelta in `localStorage` (`appunti-theme-v1`). I fogli di stile usano le variabili di `assets/css/theme.css` (`--bg`, `--panel`, `--text`, `--muted`, `--accent`, `--border`).

## Progressive Web App (PWA)

- `manifest.webmanifest` contiene identità, nome e icone con percorsi neutri prefissati da `BASE_URL` in fase di build.
- `dist/sw.js` è l'**unico Service Worker** del sito, rigenerato automaticamente con tutti gli articoli pubblicati e gli asset statici.
- `assets/js/pwa.js` registra il Service Worker e mostra l'avviso **Aggiorna** quando è disponibile una nuova versione.
- `assets/js/install-prompt.js` mostra l'invito all'installazione solo su smartphone supportati (`beforeinstallprompt`), con rinvio di 24 ore su **Non ora**.
- `/offline/` è la pagina di fallback quando una risorsa mai memorizzata viene aperta senza connessione.
