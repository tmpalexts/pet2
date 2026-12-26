# Report finale implementazione — PET2, Lotto 1

> Riepilogo della sola implementazione del Lotto 1 del piano v2. Non è una certificazione per minori, una revisione legale o una prova su dispositivi fisici. La matrice `REQUIREMENTS-MATRIX.md` resta l'audit statico iniziale; questo report registra le prove effettivamente eseguite sul commit indicato.

## 1. Perimetro, ramo e allegati

- Repository: `tmpalexts/pet2`.
- Ramo utilizzato esclusivamente: `arena/fc3c3e29-pet2`.
- Perimetro della sessione: **Tutto**, con lettura del riepilogo e degli allegati forniti. I quattro file Markdown e le tre strisce PNG sono stati esaminati come fonti; non sono state interpretate come approvazioni automatiche di sostituzioni o decisioni legali/commerciali.
- Il Lotto 1 comprende i quattro difetti della sezione 3 del piano v2 e la risoluzione delle vulnerabilità delle dipendenze. I lotti successivi non sono stati implementati in questo lotto.
- Google Drive non è stato usato: il connettore era disattivato. Gli allegati restano nelle fonti locali indicate dalla matrice.
- Nessun cambiamento a licenza, copyright, titolarità, attribuzioni, immagini, suoni o archivio delle sorgenti.

## 2. Commit di riferimento

### Baseline e finale

- Baseline del codice prima di questo lotto: `a31548f` (`Aggiunge registri provenance, QA sprite e SBOM`), già presente sul ramo remoto.
- Matrice dei requisiti aggiunta durante la sessione: `a9174ac`.
- **Commit finale di implementazione e demo: `1c3f063`** (`Aggiorna la demo dopo i fix del Lotto 1`).
- Il presente report è un commit documentale successivo e non modifica il codice o la demo.

### Commit del lotto, in ordine

| Commit | Contenuto |
|---|---|
| `a9174ac` | Matrice `R01`–`R65` e perimetro della sessione. |
| `adfa979` | Test che riproduce la perdita dei traguardi dopo eviction. |
| `ffa3621` | Traguardi e ricevute permanenti nell’album, migrazione e sync. |
| `01d3f02` | Test che riproduce le sfide su giochi ancora chiusi. |
| `c218852` | Goals limitati ai giochi aperti, gioco salvato stabile, `gameLabel`, pannello e reducer. |
| `a741e34` | Test che riproduce il falso primo saluto. |
| `165ff17` | Il ritorno viene registrato solo dopo una visita precedente reale. |
| `e43d67e` | Test che riproduce la perdita degli sblocchi decorativi. |
| `448aaa3` | `decorSbloccati` opzionale, per personaggio, con migrazione e sync. |
| `a19ab78` | Il prestito non entra tra i giochi aperti usati dalle sfide. |
| `4315b33` | Zod `4.4.3` → `4.6.7`; Tailwind `4.1.13` → `4.1.15`, eliminazione di `tar` vulnerabile. |
| `89f5e64` | Rimozione del fallback che poteva aggiungere un gioco chiuso alla lista delle sfide. |
| `1d6b3e3` | Test rosso per la migrazione di un goal chiuso già completato. |
| `4d660ec` | Conservazione dei premi meritati prima di prune/sostituzione dei goal. |
| `b6b7b0f` | Test rosso per il calendario azzerato nel round-trip di una mente nuova. |
| `a9ec7c8` | Fallback del timestamp di serializzazione senza `Date.now()` nel modulo puro. |
| `1c3f063` | Rigenerazione della demo dopo i fix del client. |

I test principali sono stati eseguiti prima dei rispettivi fix e hanno prodotto il rosso atteso. I due casi collaterali `1d6b3e3` e `b6b7b0f` sono stati aggiunti dopo la revisione e hanno anch’essi prima riprodotto un fallimento.

## 3. Modifiche implementate

### 3.1 Sfide personali e giochi in prestito

- `goalDefinitions` riceve i giochi realmente aperti e usa `pallina` come ripiego.
- Il titolo e la descrizione usano `gameLabel`, non l’identificativo tecnico.
- Il gioco scelto è salvato nell’obiettivo e `advanceDailyGoals`/il pannello leggono quel gioco, non lo ricalcolano a ogni lettura.
- Un obiettivo salvato su un gioco chiuso viene sostituito solo per il giorno/personaggio interessato.
- Il prestito permette di giocare, ma non viene passato come gioco aperto alle sfide; nessun evento può aggiungere arbitrariamente un gioco chiuso alla lista.
- Test: tutti i personaggi per 30 giorni, gioco chiuso, gioco salvato, nome leggibile e avanzamenti dei progressi.

### 3.2 Cartoline e deduplicazione

- `MemoryAlbum.milestones` conserva il primo traguardo per personaggio/cartolina, con la data più vecchia.
- `MemoryAlbum.receipts` conserva le identità `key`/`eventId` anche quando la voce ordinaria è evicted.
- La migrazione legge tutte le voci esistenti prima del limite di 48; la finestra UI resta limitata, i traguardi no.
- `mergeWorldForSync` unisce voci, traguardi e ricevute senza troncare i dati permanenti.
- Test: eviction, migrazione legacy per Nina/Buddy, round-trip serializzato, sync e ripetizione di un `eventId` evicted.

### 3.3 Decorazioni permanenti

- Nuovo campo opzionale `WorldState.decorSbloccati`, separato dalla selezione `decorScelti` (massimo tre oggetti).
- La migrazione conta i goal completati prima del prune e isola il conteggio per personaggio.
- Parsing, sync e reducer conservano gli ID già meritati; il reducer migra anche i goal presenti prima di una sostituzione.
- I premi basati sul Legame non possono essere introdotti da un campo decorativo corrotto; gli sblocchi estetici non danno vantaggi di gioco.
- Test: prune, isolamento Nina/Buddy, sync di un client senza il nuovo campo, evento reale e goal chiuso completato.

### 3.4 Primo saluto e compatibilità del calendario

- `ultimaVisitaMs=0` significa «mai visitato» in creazione, parsing e reset.
- `adoptServerMind` registra `return` solo se esiste una visita precedente; il primo avvio non crea una cartolina finta.
- La serializzazione usa `syncEpoch`/visita/primo giorno come fallback per non azzerare `primoGiornoMs` quando la visita è `0`.
- Test: primo avvio, visita reale, reset, legacy senza timestamp e round-trip del calendario.

### 3.5 Dipendenze e demo

- `zod` aggiornato alla fix non major `4.6.7`.
- Tailwind aggiornato alla versione vicina `4.1.15`: `@tailwindcss/oxide@4.1.15` non dichiara più la dipendenza `tar` presente nelle versioni vulnerabili.
- Non è stato usato `npm audit fix --force` né un override cieco.
- `npm run build:demo` ha rigenerato solo bundle JS/CSS e i due HTML che li referenziano. Gli asset grafici, audio e ZIP non sono stati modificati.

## 4. Verifiche eseguite sul commit finale

Ambiente locale: Linux x64, Node.js `22.22.3`, npm `10.9.8`. La CI del repository dichiara Node.js `20` su Ubuntu e Windows; il suo esito remoto non è ancora una prova qui disponibile.

| Comando | Esito |
|---|---|
| `npm ci` | Fallito la prima volta per `ECONNRESET`/certificato durante il download degli header da `nodejs.org`; non è un errore del lockfile. |
| `npm ci --ignore-scripts` + `npm rebuild better-sqlite3 --build-from-source --nodedir=/usr/local` | Recupero locale riuscito; addon SQLite nativo presente. |
| `npm_config_nodedir=/usr/local npm ci` | **Passato**, installazione pulita con header locali; audit npm `found 0 vulnerabilities`. |
| `npm run typecheck` | **Passato**, exit 0. |
| `npm test` | **Passato**, exit 0: unit `523 asserzioni superate, 0 fallite`; tutte le suite di integrazione elencate dal runner superate. |
| `npm run build` | **Passato**, exit 0; resta un avviso non bloccante per chunk oltre 500 kB. |
| `npm run build:demo` | **Passato**, exit 0; avvisi Rollup sui commenti Zod e sulle dimensioni dei chunk, non errori di build. |
| `PATH=/tmp/pet2-sprite-venv/bin:$PATH python3 scripts/controlla-sprite.py` | **Passato**, exit 0: 279 import, 278 fotogrammi, 0 errori, 9 warning, 0 gruppi duplicati, 116 sheet. Pillow è stato installato solo in un venv temporaneo, non in `package.json`. |
| `npm audit --omit=dev --json` | **Passato**, exit 0: `vulnerabilities: {}`, totale 0. |
| `npm audit --json` | **Passato**, exit 0: totale 0, comprese le dipendenze di sviluppo. |
| `git diff --check` | **Passato**, exit 0. |

### Riproduzioni rosso prima del fix

| Test | Esito pre-fix |
|---|---|
| `node scripts/run-unit-tests.mjs persistence-regressions` | Exit 1: cartolina richiusa dopo eviction. |
| `node scripts/run-unit-tests.mjs goals-regressions` | Exit 1: sfida su gioco ancora chiuso. |
| `node scripts/run-unit-tests.mjs return-regressions` | Exit 1: il primo avvio generava un ritorno finto. |
| `node scripts/run-unit-tests.mjs collection-regressions` | Exit 1: sblocchi permanenti dipendenti dai goal ancora nel prune. |
| `node scripts/run-unit-tests.mjs collection-regressions` dopo `1d6b3e3` | Exit 1: premio perduto durante la sostituzione di un goal chiuso. |
| `node scripts/run-unit-tests.mjs return-regressions` dopo `b6b7b0f` | Exit 1: primo giorno della casa azzerato. |

Dopo i fix i stessi test e l’intera suite sono verdi.

## 5. Salvataggi e compatibilità

- I nuovi campi sono opzionali; `parseWorld`, `parseMemoryAlbum` e `parseMind` accettano fixture senza i campi appena introdotti.
- La migrazione degli album e delle decorazioni legge i dati prima del truncamento; la sync conserva traguardi, ricevute e sblocchi da un client più vecchio.
- Il round-trip della mente nuova conserva il primo giorno della casa.
- Sono stati usati dati sintetici e database SQLite temporanei. **Non è stato usato un salvataggio reale del proprietario e non è stata provata una migrazione su un dispositivo reale.**

## 6. Dispositivi e controlli non eseguiti

- Runtime finale: solo sandbox Linux x64 con Node.js 22; non telefono Android, iPhone/iPad, tablet o desktop fisico.
- Non è stata ripetuta una smoke browser completa sul commit finale; i test di integrazione e le build non equivalgono a QA manuale delle partite.
- Non verificati in questa sessione: Firefox, Safari, screen reader, audio/autoplay, tutte le partite complete, orientamenti e prestazioni su dispositivi reali.
- La CI Ubuntu/Windows remota sarà osservata dopo la pubblicazione della PR; non si anticipa il suo esito.
- I 9 avvisi sprite restano da revisionare e sono rinviati al Lotto 2: `frames3/{affamata,amore,arrabbiata,spaventata,triste}-0`, `frames-pro/{atterra-0,gioco-bow,gioco-bow-dx}`, `coniglio/arrabbiata-1`. Nessun asset è stato tagliato o sostituito per nascondere gli warning.

## 7. Rischi residui e decisioni aperte

- I chunk JavaScript oltre 500 kB e i commenti Rollup di Zod restano avvisi di build/prestazione da valutare in un lotto dedicato.
- `milestones` e `receipts` sono volutamente permanenti per evitare perdita di traguardi o riapplicazioni; la loro crescita nel tempo va monitorata nei prossimi lotti.
- Lo stato delle decorazioni estetiche è sincronizzato come il resto del mondo: non è una validazione anti-tampering server-side e non conferisce vantaggi di gioco.
- `sbom/pet2.cdx.json` non è stato rigenerato in questo lotto; va riallineato alle nuove versioni nella fase SBOM/licenze.
- La frase storica del README sull’AI online va riallineata al gate di consenso in un commit documentale separato; questo report non la interpreta come consenso.
- **D2 aperta:** costi/penalità della pastiglia e blocco dei giochi non modificati.
- **D3 aperta:** forma di nome/cognome nelle attribuzioni non modificata.
- **D4 aperta:** `nina-sorgenti.zip` non spostato in una GitHub Release.
- **D5 aperta:** white-label e dossier commerciale non avviati.
- Il gate di consenso D1 e le preferenze privacy esistenti sono stati preservati; non si dichiarano conformità GDPR/COPPA o approvazioni legali.

## 8. Esito del Lotto 1

I quattro difetti principali hanno regressioni, fix separati e test verdi; i salvataggi legacy hanno fixture di compatibilità; l’audit delle dipendenze non riporta vulnerabilità. Il Lotto 1 è pronto per la revisione dell’utente sulla PR del ramo corrente. Restano aperti i limiti e le decisioni elencati sopra, senza estendere il perimetro a Lotti 2–9.
