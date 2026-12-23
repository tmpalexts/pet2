# Baseline v21.0.0 — Misure di partenza prima dei lavori v22

Data rilievo: **21 dicembre 2026** (eseguita su copia isolata del repository in `/tmp/nina-v21-baseline`, mai sul live `4173`).

## 1. Ambiente e integrità

- Node.js: `v20.20.2`, npm con `package-lock.json` presente, `vite` `6.4.6`, `typescript` `5.6.3`, React `19.2.5`, `better-sqlite3` `11.10.0`, `drizzle-orm` `0.45.2`, `zod` `4.4.3`.
- `npm run typecheck`: **0 errori**.
- `npm test` (`scripts/run-unit-tests.mjs` → `tests/unit.test.ts`): **205 asserzioni superate, 0 fallite**.
- Server QA avviato da `/tmp/nina-v21-baseline` su `http://127.0.0.1:4185` con `NINA_DB_PATH=/tmp/nina-baseline-v21/nina.sqlite` e `ai-settings.json` pre-scritto con `{"provider":"offline"}` nella stessa cartella temporanea.
- Playwright: contesti browser con **tutte le richieste non dirette a `127.0.0.1:4185` bloccate/aborte**: in tutte le sessioni di gioco è stato misurato **0 tentativi di richiesta verso l'esterno** e **0 richieste dello zip sorgenti all'avvio**.
- Integrità post-baseline verificata via SHA-256 (invariati rispetto all'inizio): `local-data/ai-settings.json`, `local-data/nina.sqlite`, `client/src/sounds.ts`, `client/src/theme.css`, `client/src/spriteBounds.ts`. Il processo live `4173` (pid `32369`) non è stato toccato e la porta QA `4185` è stata chiusa e verificata libera alla fine.

## 2. Taglia reale dei peluche su canvas (misura pixel effettivi di `drawW`/`drawH` da `window.__nina.state()`)

| Viewport | Larghezza×Altezza | `drawW` idle (px) | `drawH` idle (px) | `drawW` in % della larghezza schermo | `groundY` | Top nav azioni | `sleep` `s.y` | Chiavi errori JS |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| `desktop-1440` | 1440×900 | 92.06 | 114.5 | **6.39%** | 760 | 815 | 760 | 0 |
| `laptop-1366` | 1366×768 | 94.1 | 117.81 | **6.89%** | 628 | 683 | 628 | 0 |
| `tablet-834` | 834×1112 | 95.37 | 113.22 | **11.44%** | 972 | 1027 | 972 | 0 |
| `phone-390` | 390×844 | 79.15 | 99.1 | **20.29%** | 704 | 759 | 704 | 0 |
| `narrow-320` | 320×700 | 64.94 | 81.31 | **20.29%** | 560 | 619 | 560 | 0 |

Su PC (`1440×900`) la gattina seduta è alta circa **114–118 px** e larga circa **92–99 px**, cioè **~6,4% della larghezza dello schermo**: a occhio sembra minuscola persa in un tappeto enorme, mentre sul telefono da 390 px (`phone-390`) `drawW` è **~79,2 px** e `drawH` **~99,1 px** (20,3% della larghezza). Il tablet verticale `834×1112` usa la formula da desktop saturata a `102px` nominali (`drawW` ~95 px, solo 11,4% della larghezza).

Tre specie (idle, owner corretto della specie):

| Personaggio | PC 1440×900 (`drawW`×`drawH`) | Telefono 390×844 (`drawW`×`drawH`) | `drawnOwner` |
|---|---|---|---|
| Nina | 94.35×116.03 px | 79.36×97.6 px | `nina` |
| Buddy | 98.94×113.99 px | 83.23×95.88 px | `buddy` |
| Cookie | 59.42×120.11 px | 48.26×100.82 px | `cookie` |

Nota su queste misure: la posa casualmente visibile in un dato istante può essere `idle-1`, `idle-5`, `cuddle-0`, `impasta-0` o `drowsy-0` con bounding box trasparenti leggermente diverse; per questo il valore di riferimento viene rilevato anche fissando `forceClip("idle")` e verificando `frame` `idle-*`.

## 3. Osservazioni visive dalle foto «prima» (screenshot salvati in `/tmp/nina-v21-baseline-shots/`, riferiti nella documentazione)

- **Stanza tagliata su PC**: `stanza-nina.webp` è verticale (960×1200, 4:5) con `object-cover object-[50%_78%]`: a 1440×900 l'immagine viene ridimensionata a ~2160 px di larghezza e **la parte alta dell'arco della finestra sparisce fuori dallo schermo**.
- **Medaglione bianco accanto alla testa**: in tutte le 25 foto (5 viewport × 5 momenti) appare un cerchietto bianco con contorno/emoji o iconcina disegnato da `drawPetRings` con `badge: true` (seconda chiamata in `App.tsx` con `showRing: false` sempre) anche quando `emotionRing === false` e nessuno ha attivato il cerchio emozione. Su `320×700` sembra un piccolo bottone staccato accanto all'orecchio di Nina.
- **Chip statistiche da cruscotto**: su ogni viewport ci sono **6 elementi con testo `%`** (`70%`, `75%`, `80%` ecc., a 11px nel chip e nel suo `span`), `role="group"` con etichetta tipo `Sazietà: 70 su 100`, e **0 elementi con `role="meter"`**.
- **Overflow orizzontale v21**: `scrollWidth` non supera mai `innerWidth` su nessuno dei 5 viewport (`0` bottoni fuori schermo).
- **Bisogni v21**: nel loop locale RAM la noia sale di `+1,25/s` (alta, sparisce solo col gioco), mentre `satiety` (sazietà) nel DB cambia di `-2,5` punti **all'ora** da sveglia (`RATES.awake` in `server/src/actions.ts`); con `getState` chiamato ogni 15 secondi, `satiety` resta bloccato per ore se non si interagisce. Nel client `s.energy` scende invece di `3 / 3600` punti al secondo (`3` punti/ora, diverso dal server `-2`!), dimostrando che RAM client e DB server usano due calcoli diversi.

## 4. Inventario asset e rotte HTTP v21

- Immagini fotografiche peluche: **217 import `.webp`** (~**6,82 MiB** complessivi; 244 `.webp` totali nella cartella `client/src/assets` includendo le miniature/foto di riferimento e stanza).
- Audio: **50 file `.wav`** (~**1,88 MiB**) registrati veri, licenze **CC0 1.0** e **CC BY 4.0** documentate in `client/src/assets/sounds/CREDITS.md` (autori: Zabuhailo, noctaro, kessir, dobroide per i CC BY 4.0). **Problema diritti v21**: `CREDITS.md` è `.md` e non importato da alcun JS, quindi Vite **non lo include in `client/dist`**: le attribuzioni CC BY 4.0 non accompagnano la build.
- Zip sorgenti interno: `client/src/assets/nina-sorgenti.zip` ~**23,13 MB**; in v21 è importato come URL statico (`assetsInlineLimit: 0`), non scaricato all'avvio (verificato `0` richieste di `.zip` all'avvio).
- Bundle JS v21 iniziale: `dist/assets/index-*.js` = **498,85 kB** (152,34 kB gzip), CSS 45,48 kB (9,21 kB gzip). `Settings` e `Chat` sono renderizzati sincronicamente dentro `App.tsx` (~5.697 righe, 315,7 KB).
- Stato DB: singola riga condivisa `pet_state.id = 1` più snapshot JSON (`state_json`, `brain_json`, `chat_json`) in `user_profiles`; lo swap temporaneo di `pet_state` per altri profili obbliga a serializzare **tutte** le chiamate `/actions` in una coda FIFO globale (`actionQueue`), inclusa l'attesa dell'LLM.
- Rotte HTTP esposte da `server/local-backend.ts` e `server/ai-settings.ts`:
  - `POST /actions` (e path che terminano con `/actions`): tutte le azioni in `Actions` (`getState`, `doAction`, `setName`, `setCharacter`, `chooseCharacter`, `setPetName`, `setEmotionRing`, `clearMemory`, `resetPet`, `chatNina`, …) **più** le 8 azioni profilo eseguite fuori da Zod (`profileList`, `profileSwitch`, `profileConfirmName`, `profileCreate`, `profileRename`, `profileDelete`, `profileSaveChat`, `profileResetAll`), senza `request.parse` né `response.parse` e chiamate dal client con cast `as unknown as`.
  - `GET /api/health`
  - Gestite da `aiManager.handleHttp` (**invocato per primo prima di qualsiasi guardia**): `GET /api/ai-status`, `GET /api/ai-settings`, `POST /api/ai-settings`, `POST /api/ai-test`, `POST /api/ai-models`.
- Sicurezza v21 (misure di partenza): `allowedHosts: true`, `host: "0.0.0.0"` fisso, nessun controllo `Origin` / `Sec-Fetch-Site` / header custom CSRF (una `<form>` cross-site `text/plain` con JSON verrebbe parsata e accettata), `fetch` verso URL AI senza `redirect: "error"` e `sanitizeBaseUrl` che non blocca IP link-local `169.254.169.254`.
- Privacy AI v21: `ai-settings.ts` `loadStored()` usa `defaultsFor("free")` quando `ai-settings.json` non esiste → **AI online gratuita come default sulle nuove installazioni**, che invia a servizi esterni (OVHcloud/Kilo) nome, fatti/ricordi, umore e turni della chat; esiste inoltre `resetCurrentProfileForFreshStart` (`profiles.ts`) con `resetEngineToFree`.
