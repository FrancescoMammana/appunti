# Regole di sviluppo e aggiornamento

Regole da seguire per ogni modifica al repository **Appunti**, sia che la faccia una persona sia che la faccia un agente AI. Valgono per articoli nuovi, correzioni, documentazione, test e configurazione CI/CD.

Il file si chiama `AGENTS.md` perché è il nome che gli agenti di coding leggono automaticamente all'inizio di ogni sessione.

## 1. Architettura unica e fonte di verità

Il sito è generato in modo deterministico da **Node.js + npm** tramite `scripts/build.mjs` (`gray-matter`, `marked`) e produce l'output statico in `dist/`.

- **Un solo package manager:** `npm` con `package-lock.json` (`npm ci` in CI). Non usare `bun.lock`, `yarn.lock` o altri lockfile.
- **Divieto di modifica manuale di `dist/`:** la cartella `dist/` è generata automaticamente ed è ignorata da Git.
- **Build deterministica:** in CI/CD viene impostata `SOURCE_DATE_EPOCH=$(git log -1 --format=%ct)` così versione del Service Worker, anno nel footer e filtro date future dipendono solo dal commit.
- **Percorso base e canonical:** `BASE_URL` gestisce sia anteprima locale/VPS (`""` → `/`) sia GitHub Pages (`"/appunti"` → `/appunti/`). `SITE_URL` abilita `<link rel="canonical">` quando valorizzata.

## 2. Flusso di lavoro obbligatorio

Nessuna modifica va scritta direttamente su `main`. Ogni cambiamento segue questo giro:

```
main aggiornato → branch → commit → push → pull request → merge → branch eliminato
```

### Passi

1. **Aggiorna `main`** prima di iniziare:
   ```bash
   git checkout main
   git pull --ff-only
   ```
2. **Crea un branch dedicato** con nome parlante:
   ```bash
   git checkout -b article/nome-articolo
   git checkout -b fix/descrizione-breve
   git checkout -b docs/descrizione-breve
   git checkout -b chore/descrizione-breve
   ```
3. **Fai le modifiche** e un commit chiaro in italiano:
   ```bash
   git add <file>
   git commit -m "Articolo: titolo dell'articolo"
   ```
4. **Pubblica il branch e apri la pull request** verso `main`, indicando cosa cambia e quali verifiche sono state eseguite.
5. **Merge con squash**, poi elimina il branch remoto e locale.

### Nomi dei branch

| Prefisso | Uso |
|---|---|
| `article/` | nuovo articolo o revisione sostanziale |
| `fix/` | correzione di bug, testo, data, link, layout |
| `docs/` | README, guide, regole |
| `chore/` | dipendenze, workflow CI/CD, manutenzione |

### Regole sui commit

- Un commit = una modifica coerente.
- Prefissi consigliati: `Articolo:`, `Fix:`, `Docs:`, `Chore:`.
- Non inserire mai chiavi API, token, password o dati personali: il repository e il sito sono pubblici.

## 3. Articoli nuovi (contratto deterministico)

Ogni articolo è un file in `_posts/` con nome `YYYY-MM-DD-slug.md` (Markdown) o `YYYY-MM-DD-slug.html` (HTML interattivo). `scripts/build.mjs` **blocca la build** se uno qualsiasi dei requisiti sotto non è rispettato.

Front matter obbligatorio minimo:

```yaml
---
template: article
title: "Titolo dell'articolo"
date: 2026-11-18 00:20:00 +01:00
description: "Descrizione breve per home e motori di ricerca."
categories: [guide, intelligenza-artificiale]
tags: [argomento, secondo-argomento]
permalink: /articoli/slug-articolo/
---
```

### Valori di `template`

| Valore | Uso | Comportamento |
|---|---|---|
| `article` | Articoli e guide standard, capitoli di serie | `<article class="prose">`, titolo `<h1>` generato dal layout |
| `report` | Analisi con tabelle e card `binance-status` | `<article class="prose binance-report">`, titolo `<h1>` generato dal layout |
| `custom` | Report HTML autonomi (es. *AI Coding 2026*) | Contenuto diretto dentro `<main>`, **esattamente un `<h1>` nel corpo** |

Non usare vecchie chiavi come `layout`, `article_style` o `article_layout`: la validazione le rifiuta esplicitamente.

### Regole obbligatorie di validazione

- **`date` con fuso orario esplicito** (`+01:00`, `+0100` o `Z`) e **non futura** rispetto a `SOURCE_DATE_EPOCH` (o alla data locale): i post futuri vengono esclusi dal build.
- **`permalink` esplicito, univoco e stabile:** deve iniziare e finire con `/` e usare solo `[a-z0-9/_-]`. Non cambiarlo dopo la pubblicazione.
- **`description`, `categories` e `tags`:** sempre presenti e non vuoti.
- **Un solo `<h1>` per pagina:** per `article` e `report` non inserire `# Titolo` o `<h1>` nel corpo; per `custom` inserirne esattamente uno.
- **Niente wrapper HTML:** il corpo non deve contenere `<!doctype>`, `<html>`, `<head>` o `<body>`.
- **Asset aggiuntivi (`extra_css` / `extra_js`):** devono puntare a file esistenti sotto `/assets/`.
- **Serie tematiche:** se è presente `series_id`, sono obbligatori `series_label`, `series_chapter` e `series_order` intero univoco nella serie.

## 4. Design grafico e classi CSS

**Non si modificano il design e le classi CSS quando si crea un articolo.** L'articolo deve adattarsi alla grafica esistente, non il contrario.

- Usa solo le classi già presenti in `assets/css/style.css` e le variabili di `assets/css/theme.css` (`--bg`, `--panel`, `--text`, `--muted`, `--accent`, `--border`).
- Non creare nuovi file CSS o JS per un articolo, salvo richiesta esplicita in una PR dedicata.
- Non usare selettori globali (`body`, `h1`, `section`) in stili specifici: isola sempre sotto una classe radice.
- Per report con tabelle larghe usa `wide_layout: true` e `template: report` (o `custom`).

## 5. README e documentazione

- `README.md` va aggiornato quando cambiano struttura del repository, flusso di build/deploy, PWA o temi.
- `GUIDA-PUBBLICAZIONE.md` va aggiornato quando cambia il contratto del front matter o il flusso editoriale.
- Non serve aggiornare la documentazione per ogni nuovo articolo: home, indice serie e Service Worker si rigenerano da soli.

## 6. Verifiche obbligatorie prima della pull request

Eseguire sempre localmente prima di aprire la PR:

```bash
npm run lint
npm run build
BASE_URL=/appunti SITE_URL=https://francescomammana.github.io SOURCE_DATE_EPOCH=$(git log -1 --format=%ct) npm run build
BUILD_DIR=dist BASE_URL=/appunti SITE_URL=https://francescomammana.github.io node .github/scripts/check-pwa.mjs
BUILD_DIR=dist node .github/scripts/check-install-prompt.mjs
```

Checklist finale:

1. `npm run lint` e build verdi sia con `BASE_URL=""` sia con `BASE_URL=/appunti`.
2. Controlli PWA e banner di installazione verdi.
3. Permalink univoci e invariati per gli articoli già pubblicati.
4. Nessun file CSS/JS condiviso modificato senza motivo e nessuna modifica manuale a `dist/`.
5. Nessuna credenziale o dato riservato nel repository.
6. Dopo il merge su `main`, workflow di validazione e deploy GitHub Pages verdi.

## 7. Cosa non fare

- Push diretti su `main` o force push su branch condivisi.
- Modificare o rinominare il `permalink` di un articolo già pubblicato.
- Modificare a mano `dist/`, il manifest generato o il Service Worker generato.
- Aggiungere CSS o JS "solo per questo articolo" senza PR dedicata.
- Reintrodurre file sorgenti con sintassi template esterna al generatore Node.js.
