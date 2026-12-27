# Lotto 3 — QA della giocabilità

Questo file registra le prove effettivamente eseguite sul ramo corrente. Non è una certificazione su dispositivi fisici, una revisione di accessibilità o una prova umana di ogni partita.

## Perimetro

- **81 combinazioni** di personaggio, difficoltà e gioco: Nina, Buddy e Cookie; Tranquillo, Normale e Svelto; 9 giochi compatibili per personaggio.
- **243 scenari del motore**: le stesse 81 combinazioni provate a 320, 390 e 1440 px di larghezza.
- Browser: Chromium headless shell, demo locale a **320×568**, richieste HTTP esterne bloccate.
- Il bot del motore reagisce dopo **0,18 s**; è una simulazione deterministica, non un testimone umano.

## Esito sintetico

| Prova | Esito |
|---|---|
| Motore, vittoria/sconfitta/assenza | **243/243** vittorie del bot sveglio, **243/243** sconfitte del bot imbambolato, **243/243** pari per chi non interagisce |
| Dettaglio cuori del motore | 240 vittorie con 3 cuori e 3 con 2; 225 sconfitte con 0 cuori e 18 con 1 |
| Browser: avvio, uscita e perdita del focus | **81/81** scenari verdi a 320×568; nessun errore JS, richiesta esterna o richiesta fallita |
| Onboarding completo | Nome + scelta Buddy → carezza → Pallina → vittoria con 3 stelle → record → ripetizione |
| Saltare la guida | Guida chiusa senza avviare una sessione |
| Record legacy e zero | Legacy Normale 2 stelle, Tranquillo 1 stella, Svelto 0 stelle; dopo il parsing gli zeri restano a zero |
| Vibrazione | Interruttore e pattern verificati con API simulata; hardware non verificato |

### Legenda della tabella

Nel motore `V3` significa vittoria con 3 cuori, `V2` vittoria con 2 cuori; `D0`/`D1` significa sconfitta con 0/1 cuori; `0` significa assenza/parità senza punti e con 3 cuori. I punti del bot sveglio sono 5 in tutti gli scenari; quelli del bot imbambolato e dell’assente sono 0. La colonna browser indica solo avvio/HUD e uscita, non una partita umana completa.

## Tabella completa

| Personaggio | Difficoltà | Gioco | Motore 320 / 390 / 1440 px | Avvio + uscita browser 320×568 | Perdita del focus browser | Schermo piccolo |
|---|---|---|---|---|---|---|
| Nina | Tranquillo | agguato | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Tranquillo | pallina | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Tranquillo | scatola | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Tranquillo | corda | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Tranquillo | farfalla | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Tranquillo | nascondino | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Tranquillo | riporto | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Tranquillo | acqua | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Tranquillo | capricciosa | V3/D1/0 · V3/D1/0 · V3/D1/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Normale | agguato | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Normale | pallina | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Normale | scatola | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Normale | corda | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Normale | farfalla | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Normale | nascondino | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Normale | riporto | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Normale | acqua | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Normale | capricciosa | V3/D1/0 · V3/D1/0 · V3/D1/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Svelto | agguato | V2/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Svelto | pallina | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Svelto | scatola | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Svelto | corda | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Svelto | farfalla | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Svelto | nascondino | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Svelto | riporto | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Svelto | acqua | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Nina | Svelto | capricciosa | V3/D1/0 · V3/D1/0 · V3/D1/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Tranquillo | agguato | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Tranquillo | pallina | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Tranquillo | scatola | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Tranquillo | corda | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Tranquillo | farfalla | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Tranquillo | nascondino | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Tranquillo | riporto | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Tranquillo | acqua | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Tranquillo | rosicchia | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Normale | agguato | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Normale | pallina | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Normale | scatola | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Normale | corda | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Normale | farfalla | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Normale | nascondino | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Normale | riporto | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Normale | acqua | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Normale | rosicchia | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Svelto | agguato | V2/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Svelto | pallina | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Svelto | scatola | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Svelto | corda | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Svelto | farfalla | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Svelto | nascondino | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Svelto | riporto | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Svelto | acqua | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Buddy | Svelto | rosicchia | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Tranquillo | agguato | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Tranquillo | pallina | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Tranquillo | scatola | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Tranquillo | corda | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Tranquillo | farfalla | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Tranquillo | nascondino | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Tranquillo | riporto | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Tranquillo | acqua | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Tranquillo | capricciosa | V3/D1/0 · V3/D1/0 · V3/D1/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Normale | agguato | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Normale | pallina | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Normale | scatola | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Normale | corda | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Normale | farfalla | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Normale | nascondino | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Normale | riporto | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Normale | acqua | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Normale | capricciosa | V3/D1/0 · V3/D1/0 · V3/D1/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Svelto | agguato | V2/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Svelto | pallina | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Svelto | scatola | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Svelto | corda | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Svelto | farfalla | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Svelto | nascondino | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Svelto | riporto | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Svelto | acqua | V3/D0/0 · V3/D0/0 · V3/D0/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |
| Cookie | Svelto | capricciosa | V3/D1/0 · V3/D1/0 · V3/D1/0 | OK | OK: sessione nulla, HUD chiuso | HUD visibile a 320×568 |

## Onboarding, record e feedback

### Primo minuto

- Prova completa su demo: scelta **Buddy** nel name gate, nome sintetico `QA`, carezza guidata, apertura di Pallina, **10 tocchi**, vittoria con **3 stelle**.
- Il record scritto è `buddy:normale:pallina = 3`; la schermata finale mostra «Prova completata!» e i controlli Chiudi/Ripeti.
- La guida è saltabile e non avvia una partita; «Ripeti il primo minuto» è disponibile dalle Impostazioni.
- La vibrazione è opzionale: con `navigator.vibrate` simulato sono stati osservati `[18]` sul punto e `[10, 35, 10]` sulla coccola; accensione e spegnimento persistono in `nina-vibrazione`. **Non è stata provata la vibrazione hardware.**

### Record e compatibilità

- Browser con dati sintetici: `Record Normale: 2 stelle su 3`, `Record Tranquillo: 1 stella su 3`, `Record Svelto: 0 stelle su 3`.
- I vecchi ID senza personaggio/difficoltà restano letti come **Normale**; uno zero non diventa un record positivo e resta zero anche dopo il parsing del salvataggio.
- `tests/lotto3-playability.test.ts` copre isolatezza per personaggio/difficoltà, legacy, zero, guida, vibrazione simulata e ciclo di gioco.
- Il pulsante **Ripeti la prova** è stato verificato dopo la vittoria; anche la guida ripetuta dalle Impostazioni si apre correttamente.
- Per il reset artificiale del browser QA si svuotano sia `localStorage` sia `sessionStorage`: il secondo contiene l’ID della scheda. Svuotare solo `localStorage` lascerebbe un riferimento obsoleto e non è il reset supportato dalla demo.

## Integrazione Nascondino/Riporto — prova browser

Aggiornamento del 23 dicembre 2026. Verifiche su Vite e sul build statico di `docs/`, con Chromium headless shell, viewport desktop **1280×900** e telefono **390×844**, mouse ed eventi touch; non sono prove su dispositivi fisici.

- **Nascondino, Nina/Buddy/Cookie:** il tunnel fotografico è **1200×505** e le nove immagini complete contengono già tunnel e muso. Durante `peek` il client cambia soltanto l’immagine e nasconde il front layer; il disegno del corpo resta disattivato in tutte le fasi. Le prove desktop e telefono hanno toccato `start`, `middle` ed `end`, con `MOVEMENT []`, `propX` invariato e `ERRORS []`.
- **Partite, punti e cuori:** sulla build statica ogni pet ha completato **7 `peek`**, coperto tutti e tre i fori, subito due ritiri con perdita di un cuore, raggiunto `esito:"vinta"` e ripetuto la partita con punti e cuori reimpostati. Log: `/tmp/vis/nascondino-demo-final-all.log`.
- **Riporto, Nina/Buddy/Cookie:** sulla stessa build ogni partita completata con `esito:"vinta"`, **3 lanci e 3 offerte**. La stella e la posa specifica del personaggio sono caricate senza `?import`; durante `offer` l’oggetto non è duplicato nel layer degli oggetti. La ripetizione avvia una nuova sessione `riporto` con `kind:"star"`, senza riaprire il risultato. Log: `/tmp/vis/nascondino-demo-final-riporto.log`.
- **Guida:** la prima figura mostra il tunnel vuoto senza il peluche; la seconda usa l’immagine completa con il muso. Il marcatore `nascondino-5` fa vedere la revisione anche a chi aveva già visto la guida precedente. Probe e screenshot: `/tmp/vis/nascondino-guide-static.log`.
- Gli screenshot delle aperture, della guida e dei risultati sono stati ispezionati in scena per Nina, Buddy e Cookie su desktop e telefono. La matrice completa delle 81 combinazioni resta una prova del motore/browser di avvio, non una revisione manuale di tutte le partite.
- `play-session`: **698871 asserzioni** verdi nella suite unitaria corrente; suite unitaria complessiva **523 asserzioni superate, 0 fallite** e test di integration verdi.

La calibrazione manuale su dispositivi reali e su altre panche/scatole resta fuori da questa prova.

## Lotto 4 — PWA e offline

| Scenario | Risultato |
|---|---|
| Demo alla root | Service worker attivo, manifest HTTP 200, reload offline con canvas: **sì** |
| Demo sotto `/pet2/` | Scope `http://127.0.0.1:4177/pet2/`, manifest HTTP 200, reload offline con canvas: **sì** |
| Chat della demo offline | Risposta del motore locale; `privateCache=[]`, errori JS/esteri: nessuno |
| App production con backend locale | Il guscio statico si apre offline, ma `/actions` fallisce con `net::ERR_INTERNET_DISCONNECTED` e compare l’overlay di errore: **non verde** |

Il service worker mette in cache solo HTML, manifest, icone e asset statici; API, chat e dati personali non vengono cachecati. La production app richiede il backend locale: non è stato aggiunto un fallback che nascondesse questo limite.

## Limiti e lavoro non verificato

- Non sono disponibili prove su Android Chrome, iPhone Safari, desktop Chrome/Firefox, tablet o dispositivi fisici.
- La vittoria/sconfitta di ogni riga è del motore simulato; non sono state giocate a mano tutte le 81 partite nel browser.
- La calibrazione visiva manuale di panche, tunnel, scatole e hitbox su ogni dispositivo resta aperta.
- La production app non è offline completa finché non esiste un backend locale esplicito; non sono stati cachecati API, chat o dati personali.

## Comandi di validazione

```bash
npm run typecheck
npm test
GAME_QA_MATRIX=1 node scripts/run-unit-tests.mjs play-session
node scripts/run-unit-tests.mjs lotto3-playability
npm run build
npm run build:demo
```

Risultati finali del 23 dicembre 2026: `npm run typecheck` exit 0; `npm run test:unit` exit 0 (**523 asserzioni superate, 0 fallite**; `play-session` **698871**); `npm run test:integration` exit 0; `controlla-sprite.py --strict` exit 0 (**0 errori, 9 warning preesistenti**); `npm run build` e `npm run build:demo` exit 0 (avvisi non bloccanti di chunk oltre 500 kB e commenti Rollup); probe touch sulla demo statica exit 0 per Nina, Buddy e Cookie in Nascondino e Riporto.
