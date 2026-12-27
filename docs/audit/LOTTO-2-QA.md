# Lotto 2 — QA leggibilità, scala e scena

Data: 26 dicembre 2026. Ambiente: Chromium headless shell su Linux x64, Puppeteer, richieste esterne bloccate. Non sono telefono Android, iPhone, tablet o desktop fisici.

## Schermate

La contact sheet [`lotto2-responsive.png`](lotto2-responsive.png) contiene menu e pannello “Ricordi e obiettivi” a **390×844**, **844×390** e **1440×900**. I file singoli temporanei non sono dipendenze della build.

| Viewport | Menu: posizione e altezza | Scroll interno | Testo minimo | Target “Ricordi e obiettivi” | FPS osservati* |
|---|---|---:|---:|---:|---:|
| 390×844 | x=8, y=104, altezza 354,47 px (42dvh) | sì, 584/354 px | 12 px | 44 px | 59 |
| 844×390 | x=507,28, y=104, altezza 174 px, lato destro | sì, 466/174 px | 12 px | 44 px | 59 |
| 1440×900 | x=876,81, y=104, larghezza 547,19 px (max 720 px) | contenuto entro il pannello | 12 px | 44 px | 57 |

\* `window.__ninaPerf()` su 240 frame; non è una certificazione di prestazioni su dispositivi reali. Nei viewport wide il pannello è sul lato e non copre il peluche; su telefono verticale è in alto e lascia visibile il peluche sotto. Il dock non viene coperto nel landscape.

Nessun errore JavaScript e nessuna richiesta HTTP esterna sono stati osservati nei tre scenari.

## Scala e geometria

- `computeBasePetWidth` verticale: 27% della larghezza, limiti nominali 84–130 px; a 390×844 il valore nominale misurato è **105,3 px**.
- `gameContactScale` verticale usa la vecchia base 22% come riferimento, quindi panche, tunnel, scatola e prese seguono la crescita del peluche anche con `sizeScale`.
- `tests/scale-room.test.ts`: prima del fix 20 asserzioni fallite; dopo **176 superate, 0 fallite**.
- `tests/sprite-tint.test.ts`: **13 superate, 0 fallite**. La tinta è limitata ai pixel del sprite e cache per immagine/fase; l'overlay della stanza è sotto il canvas.

## Caricamento dei set

Prova sulla build di production, con mapping SHA-256 fra gli asset sorgente e gli asset hashed:

- caricamento iniziale Nina: **0 file Buddy/Cookie** tra le request WebP;
- dopo `window.__ninaPreloadSpecies("buddy")`, che è il hook usato al cambio personaggio: **76 file non attivi caricati** e nuova richiesta di set solo quando richiesto.

Il dev server Vite mostra request `?import` per tutti gli import statici; il risultato viene misurato sulla build di production, non confuso con il comportamento dello dev server.

## Sprite

`controlla-sprite.py`: **279 import, 278 fotogrammi, 0 errori, 9 warning, 0 duplicate groups, 116 sheet**. I nove warning sono revisionati uno per uno in [`../graphics/SPRITE-QA-REPORT.md`](../graphics/SPRITE-QA-REPORT.md): sono contatti con il bordo del file originale, non overflow dei riquadri del motore. Gli asset originali non sono stati modificati e `--strict` resta disattivato fino a nuove sorgenti ad alta risoluzione.

Le specifiche per pappa, orecchie di Cookie e camminate restano in [`../graphics/SPRITE-INTERVENTIONS.md`](../graphics/SPRITE-INTERVENTIONS.md); nessuna sostituzione visiva è stata fatta senza asset coerenti.

## Limiti

- Non è stata completata la calibrazione manuale di tutte le panche/tunnel/scatole su ogni dispositivo.
- Non sono disponibili prove su Android Chrome, iPhone Safari, Firefox o screen reader.
- I warning sprite restano documentati; non sono dichiarati risolti.
- Il confronto prima/dopo usa gli screenshot storici della baseline e la contact sheet di questo commit; non si dichiarano metriche visive inventate.
