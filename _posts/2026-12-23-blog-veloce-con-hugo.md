---
template: report
title: "Come creare un blog veloce con Hugo"
date: 2026-12-23 00:20:00 +01:00
description: "Guida pratica e aggiornata per creare, configurare e pubblicare un blog statico velocissimo con Hugo, Markdown e GitHub Pages."
categories: [guide, sviluppo]
tags: [hugo, siti-statici, blog, markdown, github-pages]
permalink: /articoli/blog-veloce-con-hugo/
---

## Cosa è cambiato rispetto alle guide datate

Molti tutorial su Hugo — inclusa la parte storica della guida di riferimento — contengono comandi o nomi di file superati. Prima di iniziare conviene conoscere le differenze principali tra le guide più vecchie e la versione attuale (**v0.173.0**, rilasciata il 22 dicembre 2026):

| Aspetto | Vecchie guide | Stato aggiornato (fine 2026) |
|---|---|---|
| Edizione e binario | Distinzione tra Hugo standard e *Hugo Extended* | **Binario unico** dalla `v0.170.0`: l'edizione *Extended* separata è stata rimossa; WebP è integrato e per Sass/SCSS si usa **Dart Sass** (`libsass` rimosso) |
| File di configurazione | `config.toml` | **`hugo.toml`** (oppure `hugo.yaml` / `hugo.json` con `--format`) |
| Creazione articoli | `hugo new posts/articolo.md` | **`hugo new content content/posts/articolo.md`** |
| Cartella template | `layouts/_default/`, `layouts/partials/`, `layouts/index.html` | Ristrutturata dalla `v0.146.0`: `layouts/home.html`, `layouts/page.html`, `layouts/list.html` e cartelle speciali **`_partials/`**, **`_shortcodes/`**, **`_markup/`** |
| Repository tema Ananke | Vecchi fork `budparr/` o `theNewDynamic/` | Repository ufficiale del quick start: `github.com/gohugo-ananke/ananke` |
| Funzione `hugo.IsExtended` | Usata nei temi per verificare le feature Sass/WebP | Deprecata dalla `v0.171.0` (restituisce sempre `true`) |
| Immagini e screenshot | Screenshot esterni di terminale, pannelli e `config.toml` | Non più rappresentativi (e dipendenti da server terzi): sostituiti con esempi testuali e link alle fonti ufficiali |

## Perché Hugo è ideale per un blog veloce

Hugo è un generatore di siti statici open-source scritto in **Go**. Invece di interrogare un database o eseguire codice lato server a ogni visita, legge i tuoi file Markdown, applica i template e genera in anticipo una cartella `public/` fatta di HTML, CSS e asset pronti da servire via CDN.

I vantaggi pratici per un blog:

- **Velocità di build:** centinaia o migliaia di articoli vengono compilati in pochi millisecondi/secondi.
- **Sicurezza e manutenzione minima:** nessun database, nessun PHP o plugin da aggiornare ogni settimana.
- **Contenuti portabili:** gli articoli sono file Markdown (`.md`) versionati con Git.
- **Zero dipendenze pesanti:** un singolo eseguibile copre generazione HTML, gestione immagini (incluso WebP), menu, tassonomie, sitemap e feed RSS.
- **Deploy gratuito:** la cartella generata si pubblica senza server su GitHub Pages, Kinsta Static Site Hosting, Cloudflare Pages o Netlify.

```text
content/posts/*.md   ─┐
hugo.toml            ─┼─►  hugo --gc --minify  ─►  public/ (HTML/CSS/RSS)  ─►  CDN / GitHub Pages
themes/ o layouts/   ─┘
```

## 1. Installare Hugo

Installa Hugo usando il gestore pacchetti del tuo sistema operativo.

**macOS (Homebrew):**

```bash
brew install hugo
```

**Linux (Debian/Ubuntu):**

```bash
sudo apt install hugo
```

**Windows (Winget):**

```powershell
winget install Hugo.Hugo.Extended
```

> **Nota sui pacchetti:** dalla `v0.170.0` Hugo distribuisce un binario unico ufficiale, ma alcuni manifest dei gestori pacchetti Windows mantengono ancora il nome storico `Hugo.Hugo.Extended`. Se usi Sass/SCSS installa anche **Dart Sass**, perché il vecchio transpiler LibSass non è più supportato.

Verifica l'installazione e controlla che la versione sia recente:

```bash
hugo version
```

## 2. Creare il nuovo blog

Genera la struttura iniziale del progetto con `hugo new site` e inizializza il repository Git:

```bash
hugo new site mio-blog
cd mio-blog
git init
```

Per impostazione predefinita Hugo crea `hugo.toml`. Se preferisci YAML (lo stesso formato di molti generatori moderni), aggiungi `--format yaml`:

```bash
hugo new site mio-blog --format yaml
```

La struttura creata è pulita e prevedibile:

| Cartella / File | Ruolo |
|---|---|
| `hugo.toml` (o `hugo.yaml`) | Configurazione globale del blog (titolo, URL base, lingua, tema, menu) |
| `archetypes/` | Modelli di front matter usati quando crei un nuovo articolo |
| `assets/` | Risorse elaborate da Hugo Pipes (CSS, JS, immagini ottimizzabili) |
| `content/` | Articoli e pagine in Markdown |
| `layouts/` | Template HTML personalizzati (dalla `v0.146.0` senza `_default/`) |
| `static/` | File copiati tali e quali in `public/` (favicon, file di verifica, icone) |
| `themes/` | Temi installati (ad esempio tramite submodule Git) |

## 3. Aggiungere un tema leggero

Nel quick start ufficiale il tema di partenza è **Ananke**:

```bash
git submodule add https://github.com/gohugo-ananke/ananke themes/ananke
```

In alternativa, se vuoi la massima velocità e una grafica essenziale pensata per blog tecnici, nella galleria ufficiale di [themes.gohugo.io](https://themes.gohugo.io/) esistono temi molto leggeri come *PaperMod*, *Congo* o *Blowfish*. Prima di sceglierne uno, controlla sempre nel suo `README` la versione minima di Hugo supportata e che sia compatibile con il nuovo sistema di template (`v0.146+`).

## 4. Configurare `hugo.toml`

Apri il file `hugo.toml` nella radice del progetto e imposta i parametri principali per un blog in italiano:

```toml
baseURL = "https://esempio.it/"
languageCode = "it-it"
title = "Il mio blog veloce"
theme = "ananke"

[params]
  description = "Guide pratiche, appunti e approfondimenti tecnici."
  author = "Il tuo Nome"
```

Se usi `hugo.yaml`, l'equivalente è:

```yaml
baseURL: "https://esempio.it/"
languageCode: "it-it"
title: "Il mio blog veloce"
theme: "ananke"

params:
  description: "Guide pratiche, appunti e approfondimenti tecnici."
  author: "Il tuo Nome"
```

**Suggerimento pratico:** se pubblichi su un sottopath come GitHub Pages (`https://utente.github.io/nome-repo/`), non serve hardcodare il sottopath in locale: passalo in fase di build con il flag `--baseURL`.

## 5. Scrivere il primo articolo in Markdown

Usa il comando aggiornato `hugo new content`:

```bash
hugo new content content/posts/primo-articolo.md
```

Apri il file generato. Hugo inserisce un front matter di partenza con `draft = true` (o `draft: true` se usi YAML) per evitare che le bozze vengano pubblicate per errore:

```markdown
+++
date = '2026-12-23T00:20:00+01:00'
draft = false
title = 'Il mio primo articolo veloce con Hugo'
description = 'Come impostare un blog statico leggero e semplice da mantenere.'
tags = ['hugo', 'blog', 'markdown']
+++

Questo è il contenuto del mio primo articolo.

## Una sezione

Puoi usare **grassetto**, link, tabelle e blocchi di codice.
```

Ricorda tre regole semplici per evitare problemi in pubblicazione:

1. Imposta **`draft = false`** quando l'articolo è pronto.
2. Specifica sempre il **fuso orario esplicito** nella data (es. `+01:00` o `Z`) ed evita date future.
3. Non duplicare il titolo con `# Titolo` nel corpo se il tema lo mostra già nell'intestazione.

## 6. Anteprima locale con ricaricamento istantaneo

Avvia il server di sviluppo integrato:

```bash
hugo server
```

Per visualizzare anche le bozze con `draft = true`:

```bash
hugo server -D
```

Apri **`http://localhost:1313`** nel browser: ogni salvataggio di un file Markdown, CSS o di configurazione aggiorna automaticamente la pagina in tempo reale.

## 7. Build di produzione e ottimizzazione

Per generare il sito finale nella cartella `public/`:

```bash
hugo --gc --minify
```

- `--gc` rimuove i file di cache non più usati.
- `--minify` comprime HTML, CSS, JS, JSON e XML per ridurre il peso trasferito.

Non committare la cartella `public/` nel repository Git: aggiungila a `.gitignore` e lascia che la build venga eseguita in automatico dalla pipeline CI/CD.

### Consigli extra per tenere il blog al massimo delle prestazioni

- **Immagini leggere:** converti foto e schermate in **WebP** o **AVIF** e usa la pipeline immagini nativa di Hugo (`resources.Get` + `.Resize`) evitando di caricare file originali da diversi megabyte.
- **Meno script di terze parti:** rimuovi widget e tracker superflui; un blog statico perde subito il vantaggio di velocità se carica centinaia di KB di JavaScript esterno.
- **CSS mirato:** usa solo gli stili necessari al tema e verifica che eventuali personalizzazioni in `layouts/` seguano la nuova convenzione (`home.html`, `page.html`, `_partials/`).
- **Controllo automatico in CI:** esegui sempre `hugo --gc --minify` su ogni pull request per intercettare errori di template, shortcodes o URL non validi (dalla `v0.173.0`, `errorf` e `erroridf` interrompono sempre la build in caso di errore).

## 8. Pubblicare il blog gratuitamente

### Opzione A: GitHub Pages con GitHub Actions

1. Su GitHub vai in **Settings → Pages → Build and deployment** e seleziona **GitHub Actions** come sorgente.
2. Crea `.github/workflows/hugo.yml` con la versione esatta di Hugo che usi in locale (es. `0.173.0`) per evitare sorprese tra aggiornamenti.
3. Usa il binario Linux ufficiale del release GitHub (dalla `v0.170.0` puoi scaricare il pacchetto standard senza *extended*) e pubblica `./public` tramite `actions/upload-pages-artifact@v3` e `actions/deploy-pages@v4`.

Esempio minimo di build nel workflow:

```yaml
env:
  HUGO_VERSION: "0.173.0"
  HUGO_ENVIRONMENT: production
run: |
  wget -O "${RUNNER_TEMP}/hugo.deb" \
    "https://github.com/gohugoio/hugo/releases/download/v${HUGO_VERSION}/hugo_${HUGO_VERSION}_linux-amd64.deb"
  sudo dpkg -i "${RUNNER_TEMP}/hugo.deb"
  hugo --gc --minify --baseURL "${BASE_URL}/"
```

Se il tema è collegato come sottomodulo Git, ricorda di impostare `submodules: recursive` in `actions/checkout@v4`.

### Opzione B: Kinsta Static Site Hosting (gratuito)

Come segnalato anche nella guida di riferimento, **Kinsta Static Site Hosting** offre un piano **gratuito** per i siti statici distribuiti su rete Cloudflare:

| Risorsa inclusa (piano gratuito Kinsta) | Limite indicato |
|---|---|
| Siti statici per account | Fino a 100 |
| Banda mensile | 100 GB |
| Minuti di build mensili | 600 |
| Dimensione immagine di build | 1 GB per sito |
| Deploy automatico | GitHub, GitLab, Bitbucket con SSL gratuito |

*Prima di configurare un nuovo account, verifica sempre quote e condizioni correnti sulla pagina ufficiale di Kinsta perché i limiti possono cambiare nel tempo.*

### Confronto rapido tra piattaforme

| Piattaforma | Costo base | Quando sceglierla |
|---|---|---|
| **GitHub Pages** | Gratuito (repo pubblici) | Se il blog vive già su GitHub e vuoi controllo totale sul workflow |
| **Kinsta Static Site Hosting** | Gratuito entro le quote sopra | Se vuoi deploy immediato su rete Cloudflare con dashboard gestionale |
| **Cloudflare Pages** | Gratuito | Se gestisci già dominio e DNS su Cloudflare |
| **Netlify** | Gratuito (con limiti) | Se vuoi preview automatiche immediate per ogni pull request |

## Checklist rapida prima di mettere online

1. `hugo version` allineata tra computer locale e workflow CI.
2. `hugo.toml` (o `hugo.yaml`) configurato con titolo, `languageCode = "it-it"` e `baseURL` corretto.
3. `public/` presente in `.gitignore` e mai modificata a mano.
4. Nessun articolo lasciato per errore con `draft = true` o data futura.
5. `hugo --gc --minify` eseguito senza errori né avvisi.
6. Immagini ottimizzate in WebP/AVIF e nessun hotlink fragile verso screenshot esterni.

## Fonti e approfondimenti

- [Hugo — Quick Start ufficiale](https://gohugo.io/getting-started/quick-start/)
- [Hugo — Host on GitHub Pages](https://gohugo.io/host-and-deploy/host-on-github-pages/)
- [Hugo — Release ufficiali su GitHub (`v0.173.0`)](https://github.com/gohugoio/hugo/releases)
- [Hugo — Nuova struttura template (`v0.146.0`)](https://gohugo.io/templates/new-templatesystem-overview/)
- [Hugo Themes — Galleria ufficiale dei temi](https://themes.gohugo.io/)
