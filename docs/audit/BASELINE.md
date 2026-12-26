# Baseline tecnica e funzionale — pet2

> Audit iniziale del piano esecutivo. I risultati si riferiscono al commit indicato, non alla baseline storica `docs/BASELINE-V21.md`.

## 1. Fotografia Git e ambiente

- Repository: `https://github.com/tmpalexts/pet2` (pubblico).
- Branch analizzata: `arena/fc3c3e29-pet2`.
- Commit iniziale dell'audit: `012a611e1fe09c336f48198334963a19e4b551d0` (`Completa sprite, progressi di gioco e sorgenti`).
- `origin/main` al momento dell'audit: `b18bca01fd047a8f6ead0663c92823709bfd84ad`, merge della PR #20. La branch locale era 3 commit (i merge) indietro rispetto a `origin/main`, con gli stessi punti di lavoro già uniti.
- Working tree iniziale: pulito. Nessun file temporaneo o modifica non committata da preservare.
- PR: #1–#20 tutte unite; nessuna PR aperta. Issue: nessuna issue aperta. Tag e release GitHub: nessuno trovato.
- Data della sessione UTC: 2026-12-23. Il piano fornito è datato 26 dicembre 2026; la data qui registrata è quella della sessione di esecuzione.
- Runtime locale di questa esecuzione: Node.js 22.22.3; CI dichiarata: Node.js 20 su Ubuntu e Windows. `package.json`: versione `22.0.0`, lockfile v3, 209 voci nel lockfile.

## 2. Comandi e risultati

| Comando | Esito registrato | Note |
|---|---|---|
| `git status --short` | Pulito all'inizio | Verificato di nuovo dopo gli smoke |
| `npm ci` | **Fallito per la rete**, non per il codice | `prebuild-install` non ha potuto verificare il certificato; `node-gyp` ha ricevuto `ECONNRESET` scaricando gli header Node |
| `npm ci --ignore-scripts` | Passato | Recupero locale, 134 pacchetti aggiunti |
| `npm rebuild better-sqlite3 --build-from-source --nodedir=/usr/local` | Passato | Smoke SQLite `:memory:` e `select 1` riusciti |
| `npm run typecheck` | Passato | Exit 0 |
| `npm run test:unit` | Passato | 523 asserzioni superate, 0 fallite |
| `npm run test:integration` | Passato | SSRF/IP, chat offline, CSRF/redirect/rate-limit, DB vuoto, migrazioni, isolamento profili e backup |
| `npm run build` | Passato | Solo avviso dei chunk oltre 500 kB |
| `npm run build:demo` | Passato | Asset demo ripristinati dopo la prova; tree nuovamente pulito |
| `npm audit --json` | 2 vulnerabilità `high`, 0 critical | `zod@4.4.3` diretta; `tar` transitiva nel contesto di sviluppo. Nessun `npm audit fix` eseguito |

I log della baseline sono conservati fuori dal repository in `/tmp/pet2-baseline-*.log`; il report `npm audit` è in `/tmp/pet2-baseline-audit.json`. Questi percorsi sono evidenze locali temporanee, non dipendenze della build.

**Limite di riproducibilità:** il normale `npm ci` non è stato validato su una rete senza il problema del sandbox. La CI Node 20 dovrà essere osservata sulla PR; non si dichiara qui un esito remote non ancora ricevuto.

## 3. Funzionalità già presenti verificate

- Avvio dell'app locale e della demo statica, creazione del profilo iniziale e nome dell'umano.
- Scelta Nina/Buddy/Cookie, cambio personaggio e persistenza dopo il reload.
- Canvas della scena, bisogni, cure, progressione, Legame, premi, album, obiettivi e personalizzazione già presenti nel codice e coperti dai test.
- Profili separati, chat e stato salvato; migrazioni SQLite e backup sono coperti dai test di integrazione.
- Catalogo reale: 10 ID nel catalogo, **9 giochi selezionabili per ciascun personaggio**. Gli otto comuni sono `agguato`, `pallina`, `scatola`, `corda`, `farfalla`, `nascondino`, `riporto`, `acqua`; `capricciosa` è per Nina e Cookie, `rosicchia` solo per Buddy. `bagno` è una sessione automatica, non un ID selezionabile.
- I test puri `play-session` simulano tutte le modalità su viewport telefono e PC, punti, cuori, esiti, input e durata massima; non equivalgono a una prova manuale di ogni partita nel browser.
- AI: preset multipli, `free` come default, chiavi solo sul server per l'app, fallback locale, SSRF, timeout, rate limit e allowlist delle azioni chat. **La gap di consenso prima degli invii esterni è trattata nella Fase 2 e non va letta come già risolta in questa baseline.**
- Accessibilità parziale: etichette ARIA, controlli tastiera/touch, testi alternativi e alcune regole di movimento ridotto sono presenti; non è stata eseguita una certificazione WCAG.

## 4. Smoke browser su dati temporanei

Prova eseguita con Chromium headless tramite Puppeteer, viewport desktop `1440×900` e mobile emulato `390×844`, su app locale e demo statica. L'app usava `NINA_DB_PATH=/tmp/pet2-baseline-browser/nina.sqlite` e `ai-settings.json` offline in `/tmp`; la demo era configurata offline in storage locale. Le richieste HTTP esterne sono state intercettate e bloccate: **0 richieste esterne osservate**.

| Scenario | Avvio/canvas | Cambio personaggio e reload | Pallina: avvio | Pallina: uscita | Errori JS |
|---|---|---|---|---|---|
| App desktop | Passato | Buddy persistente | Passato | Sessione chiusa | 0 |
| App mobile emulato | Passato | Buddy persistente | Passato | Sessione chiusa | 0 |
| Demo desktop | Passato | Buddy persistente | Passato | Sessione chiusa | 0 |
| Demo mobile emulato | Passato | Buddy persistente | Passato | Sessione chiusa | 0 |

Screenshot temporanei: `/tmp/pet2-baseline-app-1440.png`, `/tmp/pet2-baseline-app-390.png`, `/tmp/pet2-baseline-demo-1440.png`, `/tmp/pet2-baseline-demo-390.png`. Log smoke: `/tmp/pet2-baseline-browser-smoke.jsonl`.

Non sono stati usati `local-data/nina.sqlite*`, profili o chat reali. Non è stata eseguita una prova su telefono/iPhone fisici, Firefox, Safari o tablet.

## 5. Matrice requisiti iniziale

Legenda: **GIÀ PRESENTE**, **PARZIALE**, **MANCANTE**, **BLOCCATO**, **NON APPLICABILE**.

| Area | Stato | Evidenza / limite |
|---|---|---|
| Repository pubblico e cronologia | GIÀ PRESENTE | Repository e history conservati; nessuna riscrittura |
| TypeScript, test, build, CI locale | GIÀ PRESENTE | Esiti nella tabella; CI remota da verificare |
| Profili, salvataggi, migrazioni | GIÀ PRESENTE | Test SQLite temporanei |
| Giochi e progressione | PARZIALE | Test puri ampi; QA visivo/manual completo e bilanciamento non completati |
| AI gratuita e fallback | PARZIALE | Default e fallback presenti; gate consenso da implementare |
| Moderazione indipendente | PARZIALE | Filtri e risposte curate esistenti; categorie e test del piano da completare |
| Controlli genitore e revoca | MANCANTE | Esiste solo un consenso UI parziale per alcuni cambi provider |
| White-label | MANCANTE | Nessuna configurazione validata/versionata trovata |
| PWA/offline | MANCANTE | Nessun manifest o service worker trovato |
| Analytics privacy-friendly | MANCANTE | Nessun sistema analytics trovato; nessuna metrica di trazione da pubblicare |
| Dossier IP/licenze/provenienza | PARZIALE | NOTICE, LICENSE e crediti audio presenti; registri completi in preparazione |
| SBOM e licenze dipendenze | PARZIALE | Lockfile e audit disponibili; SBOM da generare |
| Documentazione commerciale/ING | PARZIALE | README IT esistente; inglese, landing e scheda da preparare |
| Test famiglie e metriche reali | BLOCCATO | Nessun test famiglia effettuato; consenso/protocollo e dati reali non inventati |
| Dispositivi fisici e store | BLOCCATO | Non verificati; nessuna dichiarazione di installabilità store |

## 6. Limiti e decisioni da non interpretare come approval

- La licenza resta **PolyForm Noncommercial 1.0.0**. Nessun cambiamento di licenza, copyright, titolarità o cessione è autorizzato da questo audit.
- Le occorrenze storiche del cognome già segnalate non equivalgono a una purga della storia. Tree e ZIP corrente sono puliti, ma non si dichiara il repository storico purgato; non si fanno force-push o rewrite.
- Il bilanciamento di malattia, punti Legame e blocco dei giochi è una decisione di prodotto: non viene modificato senza approvazione esplicita del proprietario.
- Asset, sorgenti, QA e sprite già validati non vengono eliminati o sostituiti in questa fase.
- Non si dichiarano conformité GDPR/COPPA, certificazione per minori, titolarità esclusiva, test con famiglie o metriche di utilizzo.
