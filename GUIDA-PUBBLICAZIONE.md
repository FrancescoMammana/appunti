# Pubblicare articoli nuovi

Non occorre aggiornare manualmente la home, l'indice della serie o il Service Worker: `scripts/build.mjs` legge `_posts/`, valida ogni file e genera l'intero sito statico dentro `dist/`.

## Contratto del front matter

Tutti i file in `_posts/` seguono il nome `YYYY-MM-DD-slug.md` oppure `YYYY-MM-DD-slug.html`. I campi obbligatori sono validati automaticamente prima della generazione:

| Campo | Requisito |
|---|---|
| `template` | `article` (standard/serie), `report` (analisi con tabelle e card `binance-status`) oppure `custom` (HTML autonomo con esattamente un `<h1>` nel corpo) |
| `title` | Testo non vuoto |
| `date` | Data completa con fuso orario esplicito (`+01:00`, `+0100` o `Z`) e non futura |
| `description` | Descrizione breve non vuota |
| `categories` | Lista non vuota di categorie |
| `tags` | Lista non vuota di tag |
| `permalink` | Percorso univoco e stabile che inizia e finisce con `/` (solo `[a-z0-9/_-]`) |

## Articolo Markdown standard o report

Esempio `_posts/2026-11-18-titolo-esempio.md`:

```markdown
---
template: article
title: "Titolo dell'articolo"
date: 2026-11-18 00:20:00 +01:00
description: "Una descrizione breve per la home e i motori di ricerca."
categories: [guide]
tags: [argomento]
permalink: /articoli/titolo-esempio/
---

Contenuto **Markdown** con sezioni (`##`, `###`), tabelle, blocchi codice e link.
```

Non inserire `# Titolo` o `<h1>` nel corpo degli articoli con `template: article` o `template: report`: il layout genera già il titolo principale dal campo `title`.

Per un report con tabelle scrollabili e card informativa `binance-status`, imposta `template: report`.

## Articolo HTML interattivo (`template: custom`)

Per pagine interattive autonome (come *AI Coding 2026*), usa `template: custom` e nel corpo inserisci **solo** il markup del contenuto (senza `<!doctype>`, `<html>`, `<head>` o `<body>`), includendo **esattamente un `<h1>`**:

```yaml
---
template: custom
wide_layout: true
extra_css:
  - /assets/css/nome-report.css
extra_js:
  - /assets/js/nome-report.js
title: "Titolo del report"
date: 2026-11-18 12:00:00 +01:00
description: "Descrizione breve."
categories: [guide]
tags: [report]
permalink: /articoli/nome-report/
---
```

Tutti gli asset indicati in `extra_css` e `extra_js` devono esistere realmente sotto `/assets/`: in caso contrario la build si interrompe con un errore esplicito.

## Aggiungere un capitolo a una serie

I capitoli della serie *Da Vibe Coder ad AI Engineer* usano `template: article` e questi campi aggiuntivi:

```yaml
series_id: ai-engineering
series_label: "Da Vibe Coder ad AI Engineer"
series_order: 8
series_chapter: "Titolo breve del capitolo"
permalink: /serie/ai-engineering/08-titolo-del-capitolo/
```

Il generatore valida che `series_order` sia un intero positivo univoco nella serie e costruisce automaticamente barra di progresso, pulsanti precedente/successivo e indice.

## Tema condiviso, icone e PWA

- Il layout generato include automaticamente `assets/js/theme.js`, `assets/css/theme.css`, `assets/css/style.css`, favicon dinamiche, manifest PWA, Service Worker e banner di installazione.
- Usa solo le variabili CSS condivise (`--bg`, `--panel`, `--panel2`, `--border`, `--line`, `--text`, `--muted`, `--accent`, `--aqua`).
- Non modificare manualmente `dist/` o il file `sw.js` generato.

## Verifica locale prima della pull request

```bash
npm run lint
npm run build
BASE_URL=/appunti SITE_URL=https://francescomammana.github.io SOURCE_DATE_EPOCH=$(git log -1 --format=%ct) npm run build
BUILD_DIR=dist BASE_URL=/appunti SITE_URL=https://francescomammana.github.io node .github/scripts/check-pwa.mjs
BUILD_DIR=dist node .github/scripts/check-install-prompt.mjs
```

- Non inserire chiavi API, password o dati privati: il repository e il sito sono pubblici.
- Non cambiare il `permalink` di un articolo già pubblicato per non rompere i link condivisi.
