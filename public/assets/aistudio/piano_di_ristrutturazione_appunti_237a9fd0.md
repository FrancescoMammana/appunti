# Piano di ristrutturazione — Repository `Appunti`

Questo documento definisce il piano operativo per consolidare il sito statico **Appunti** attorno a **Node/npm** e **`scripts/build.mjs`** come unica fonte di verità, rimuovendo i residui Jekyll/Liquid, rendendo la build deterministica tramite **`SOURCE_DATE_EPOCH`** e allineando PWA, routing, CI/CD e documentazione.

- **Obiettivo:** mantenere un micro-SSG leggero e deterministico in JavaScript, senza introdurre multilingua.
- **Stack di riferimento:** Node.js + `npm` (`package-lock.json`), `scripts/build.mjs` (`gray-matter`, `marked`), GitHub Actions → GitHub Pages.
- **Convenzione branch:** ogni fase corrisponde a una branch/PR separata verso `main`, secondo le regole di `AGENTS.md`.

---

## Fase 1 — Standardizzare su Node/npm e rimuovere i residui Jekyll

**Branch:** `chore/node-npm-and-remove-jekyll`  
**Obiettivo:** un solo package manager, nessun doppio binario Jekyll/Liquid vs `scripts/build.mjs`.

### Modifiche
1. **Package manager:**
   - Eseguire `npm install` per generare `package-lock.json`.
   - Rimuovere `bun.lock`.
   - *(Opzionale)* Spostare `express` in `devDependencies` se in produzione `dist/` viene servito direttamente da GitHub Pages o da un reverse proxy.
2. **Rimozione legacy Jekyll:**
   - Eliminare `_config.yml` e `_layouts/default.html` (non più letti da `scripts/build.mjs`).
   - Eliminare (o spostare fuori dalla root) `offline.html` e `sw.js` sorgenti con sintassi Liquid, poiché `scripts/build.mjs` genera già entrambi in `dist/` tramite `buildOfflinePage()` e `buildServiceWorker()`.
3. **Pulizia `manifest.webmanifest`:**
   - Trasformare `id`, `start_url`, `scope` e `icons[].src` in percorsi neutri (es. `/`, `/assets/icons/icon-192.png`), così `buildManifest()` applica solo `withBase()` senza dover usare regex per rimuovere `/appunti`.

### Verifiche
- Eseguire `npm run lint && npm run build`.
- Verificare che `dist/offline/index.html`, `dist/sw.js` e `dist/manifest.webmanifest` non contengano `{{`, `{%` né prefissi `/appunti/` duplicati.

---

## Fase 2 — Rendere `scripts/build.mjs` deterministico con `SOURCE_DATE_EPOCH`

**Branch:** `fix/deterministic-build`  
**Obiettivo:** build riproducibile byte-for-byte sullo stesso commit e aggiornamenti PWA guidati solo dai nuovi commit.

### Modifiche
1. **Helper per la data di riferimento in `scripts/build.mjs`:**
   - Leggere `process.env.SOURCE_DATE_EPOCH` (timestamp Unix in secondi → `new Date(Number(val) * 1000)`).
   - Se assente o non valido, usare fallback controllato (`new Date()` solo per esecuzioni locali).
2. **Sostituire i tre punti non deterministici:**
   - `buildServiceWorker()`: usare `formatVersion(buildDate)` al posto di `formatVersion(new Date())`.
   - `renderLayout()`: usare `buildDate.getFullYear()` al posto di `new Date().getFullYear()`.
   - `loadPosts()`: confrontare `date.getTime()` con `buildDate.getTime()` al posto di `Date.now()`.
3. **Fuso orario in `parseDate()`:**
   - Usare una data ISO coerente o specificare esplicitamente il fuso nel front matter invece del fallback fisso `+01:00`.

### Verifiche
- Eseguire due build consecutive con lo stesso `SOURCE_DATE_EPOCH=1766480000` e verificare che `dist/sw.js` e `dist/index.html` siano identici.
- Cambiare `SOURCE_DATE_EPOCH` e verificare che cambi solo `VERSION` in `dist/sw.js` (e l'eventuale anno nel footer).

---

## Fase 3 — Allineare routing, `BASE_URL` e `server.js`

**Branch:** `fix/routing-and-pwa-scope`  
**Obiettivo:** comportamento coerente tra deploy su GitHub Pages (`/appunti/`) e ambiente locale/VPS (`/`).

### Modifiche
1. **In `scripts/build.mjs`:**
   - Verificare che `withBase()` venga applicato in modo uniforme a `href`, `src`, `data-sw-src`, `manifest.webmanifest` e agli array `PAGE_URLS` / `ASSET_URLS` in `sw.js`.
   - Aggiungere `<link rel="canonical">` in `renderLayout()` solo quando è valorizzata `SITE_URL` via variabile d'ambiente (es. `https://francescomammana.github.io`).
2. **In `server.js`:**
   - Per richieste con estensione statica mancante (`.js`, `.css`, `.png`, `.svg`, `.webmanifest`), restituire `404` puro (`res.status(404).end()`) invece di servire `index.html`, evitando di mascherare asset rotti.

### Verifiche
- Build locale con `BASE_URL=""` e controllo rapido tramite `npm run dev`.
- Build simulata per GitHub Pages con `BASE_URL="/appunti"` e verifica di `dist/manifest.webmanifest` e `dist/sw.js`.

---

## Fase 4 — Pipeline CI/CD GitHub Actions e validazione PWA

**Branch:** `chore/ci-build-and-pwa`  
**Obiettivo:** automatizzare build, controlli PWA e deploy su GitHub Pages usando Node/npm e `SOURCE_DATE_EPOCH`.

### Modifiche
Configurare il workflow GitHub Actions affinché esegua in ordine:
1. Calcolo di `SOURCE_DATE_EPOCH=$(git log -1 --format=%ct)`.
2. Setup di Node.js con `actions/setup-node` e cache `npm`.
3. Installazione pulita con `npm ci`.
4. `npm run lint` e `BASE_URL=/appunti npm run build`.
5. Esecuzione degli script `.github/scripts/check-pwa.mjs` e `.github/scripts/check-install-prompt.mjs` sulla cartella `dist/`.
6. Deploy della cartella `dist/` su GitHub Pages (disattivando il deploy automatico da branch/Jekyll nelle impostazioni del repository).

### Verifiche
- Workflow verde su PR di prova.
- Risposta `200` su `https://francescomammana.github.io/appunti/` e assenza di warning in DevTools (Manifest / Service Worker).

---

## Fase 5 — Aggiornare `AGENTS.md` e `README.md`

**Branch:** `docs/align-docs-to-build-mjs`  
**Obiettivo:** eliminare istruzioni contraddittorie per sviluppatori e agenti AI.

### Modifiche
1. **`AGENTS.md`:**
   - Sostituire i riferimenti a `_config.yml` (`future: false`) e `layout: default` automatico con il comportamento reale di `scripts/build.mjs`.
   - Aggiungere i comandi obbligatori pre-PR: `npm run lint`, `npm run build` e test con `BASE_URL=/appunti`.
   - Esplicitare il divieto di modificare `dist/` a mano.
2. **`README.md`:**
   - Aggiornare la sezione *Struttura* rimuovendo `_config.yml` e `_layouts/` e documentando `scripts/build.mjs`, `SOURCE_DATE_EPOCH`, `BASE_URL`, `package-lock.json` e il deploy tramite GitHub Actions.

### Verifiche
- Cercare nel repository eventuali riferimenti residui (`Jekyll`, `kramdown`, `relative_url`, `_config.yml`, `bun.lock`) per confermare la coerenza finale.

---

## Istruzioni rapide per Google AI Studio
Quando carichi questo file insieme al codice sorgente (`scripts/build.mjs`, `server.js`, `manifest.webmanifest`, `package.json`), chiedi di:
1. Eseguire una fase alla volta producendo diff minimi e completi.
2. Rispettare le verifiche indicate al termine di ogni fase prima di passare alla successiva.
3. Non modificare design, classi CSS esistenti o `permalink` degli articoli già pubblicati.