# Guida completa all’avvio locale — Nina, Buddy e Cookie (v19)

Questa guida spiega come avviare, usare e provare in sicurezza **Nina, Buddy e Cookie** sul tuo computer con **Node.js + npm + Vite + SQLite**.

- **Nessun Bun richiesto**, nessun account obbligatorio.
- **Tre personaggi** a scelta per ciascun profilo: **Nina** (gattina, personaggio femmina), **Buddy** (cagnolino golden, maschio) e **Cookie** (coniglietto bianco e marrone, maschio). Tutti e tre possono essere rinominati dalle Impostazioni; il nome che hai dato al tuo compagno viene usato nella scena, nei fumetti e nella chat.
- **Due motori per parlare**:
  1. **AI gratis online (senza chiave)** — predefinita su una nuova installazione: prova più modelli online gratuiti alternandoli da solo quando uno è occupato, senza chiedere chiavi da registrare.
  2. **Offline integrato** — motore italiano scritto per questo gioco che risponde sul tuo computer **anche senza internet**, dando risposte affettuose e naturali (coccole, comfort quando sei giù, storie della stanza, indovinelli, piani in passi, riassunti, conti e curiosità).

> **Cosa vedi se i servizi online non rispondono?** La chat **continua a funzionare**: passa automaticamente al motore offline integrato. **Non vedi banner d’errore sulla scena o sopra la chat**: l’indicatore onesto dell’ultimo motore usato (`data-testid="last-engine-status"`) si trova in **⚙️ Impostazioni → «Motore AI della chat»**, lontano dai momenti di gioco.

---

## 1. Comandi principali

```bash
npm install
npm run dev               # Ambiente di sviluppo su http://localhost:5173 (usa local-data/)
npm run preview           # Build di produzione servita su 0.0.0.0:4173 (con backend locale attivo)

npm run typecheck         # Controllo tipi TypeScript (tsc) su tutto il progetto
npm test                  # Test unitari sul cervello offline, affetto, ricordi e tono (pochi secondi)

npm run build:sources-zip # Rigenera client/src/assets/nina-sorgenti.zip (da lanciare PRIMA di build!)
npm run build             # Compila la build di produzione in client/dist/
```

### Anteprima delle pose (`pose.html`)

Pagina per controllare le immagini dei peluche: <http://localhost:5173/pose.html> in sviluppo, `/pose.html` nell'app compilata, <https://tmpalexts.github.io/pet2/docs/pose.html> online. Mostra una posa alla volta o un'animazione intera (anche a metà o a un quarto della velocità), due pose sovrapposte, la linea dei piedi, cinque sfondi per vedere gli aloni e la grandezza vera su telefono e computer. Per ogni immagine dice in quali animazioni è usata.

Il riposo da svegli è deciso da `client/src/engine/restPose.ts` (durate e frequenze di battiti, sguardi, sorrisi e occhiolino) ed è lo stesso codice che gira nel gioco. Confronto prima/dopo: `docs/confronto-riposo.jpg`.

### Demo online (`npm run build:demo`)

Scrive in `docs/` una versione che funziona **senza server**, adatta a GitHub Pages: <https://tmpalexts.github.io/pet2/>. Dopo una modifica all'app va rilanciato il comando e vanno salvati su git i file di `docs/`.

- Regole, giochi, regali e chat integrata sono gli stessi dell'app (`client/src/demo/browserBackend.ts` esegue le azioni di `server/src/actions.ts` nel browser).
- Profili, ricordi e progressi restano nel `localStorage` di chi gioca: non passano da un dispositivo all'altro e non toccano il database locale.
- In chat si parte dall'AI online gratuita, come nell'app; ci sono anche tutti gli altri motori (`client/src/demo/browserAi.ts` usa la stessa logica di `server/ai-settings.ts`). Le chiamate partono dal browser, quindi funzionano solo i servizi che accettano richieste da un sito (CORS): se uno non le accetta si passa al successivo e poi al motore integrato.
- La scelta e l'eventuale chiave stanno nel `localStorage` di chi gioca e la chiave va solo al servizio scelto. Nella build non c'è nessuna chiave.
- Per usare Ollama dalla demo va avviato con `OLLAMA_ORIGINS=https://tmpalexts.github.io`.

### Perché `npm run build:sources-zip` va fatto prima di `npm run build`?

L’app incorpora il file `client/src/assets/nina-sorgenti.zip` dentro la build come collegamento scaricabile dalle Impostazioni (in fondo: *«Scarica il codice sorgente (.zip, per sviluppatori)»*).
Quindi la sequenza corretta per pubblicare una versione aggiornata è sempre:

```bash
npm run typecheck
npm test
npm run build:sources-zip
npm run build
```

**Immagini ritoccate:** `sprite-src-originali/` conserva le versioni originali di Nina, Buddy, Cookie, scatola, corda e pallina. `python3 scripts/ritocca-sprite.py` (richiede numpy, scipy e pillow) ricrea da lì le versioni usate dall’app; per tornare indietro basta ricopiare i file in `client/src/assets/` e ripristinare i riquadri di Buddy in `client/src/spriteBounds.ts`.

**Pappa e oggetti fotografici:** `python3 scripts/prepara-oggetti.py` ricava le immagini della pappa da `sprite-src-pasto/` (le tre strisce originali) e gli oggetti da `sprite-src-oggetti/`. Gli oggetti di questa cartella (tazza e vaso interi e rotti, pozzanghera, schizzo, piuma, stella, gomitolo, carota, cuscino, pipì, i tre biscotti; cuore, scintilla, pesciolino, ossetto, goccia, sbuffo, «Z» e luna per i piccoli effetti in `client/src/assets/effetti/`) sono foto create con un generatore di immagini; versioni colorate, liquidi e cocci si ottengono dalle stesse foto. I disegni sostituiti sono in `sprite-src-originali/mondo/`. Corda, panno e le tre pose in cui il peluche tira nascono con `python3 scripts/prepara-corda.py` (posa: `sprite-src-tira/`). Confronto prima/dopo: `docs/confronto-pasto-oggetti.jpg`, `docs/confronto-cookie-effetti.jpg` e `docs/confronto-stanza.jpg`.

**Buddy che rosicchia:** `python3 scripts/prepara-rosicchia.py` ricava i quattro fotogrammi e i due oggetti (osso e pantofola) da `sprite-src-rosicchia/`. Il corpo è lo stesso in tutti i fotogrammi: cambiano solo muso e oggetto.

**Stanza su tre piani:** i due dipinti `client/src/assets/stanza-nina*.webp` sono quelli originali (salvati in `sprite-src-originali/stanza/`) con in più i due mobili dipinti in `sprite-src-stanza/`; `python3 scripts/prepara-oggetti.py stanza` li ricompone, `ciotole` ricrea le ciotole vuote. Se cambi il dipinto aggiorna le misure in `client/src/engine/roomLevels.ts`.

**Sicurezza dell’archivio zip:** lo script `scripts/make-sources-zip.py` non include mai `local-data/`, database `*.sqlite*` (né `-wal` / `-shm`), `ai-settings.json`, file `.env*`, `node_modules/`, cartelle `dist/` o altri file `.zip` annidati. Il nome con cui lo salva il browser è `tamagotchi-di-nina-buddy-cookie-sorgenti.zip`.

---

## 2. Salvataggi, isolamento dei dati e test sicuri

L’app salva tutto sul computer che la esegue, in due posti che stanno sempre nella **stessa cartella**:

1. Il **database SQLite** (`local-data/nina.sqlite` di default, oppure il file indicato dalla variabile d’ambiente `NINA_DB_PATH`).
2. Il piccolo file **`ai-settings.json`** con il motore AI scelto nelle Impostazioni (scritto in modo atomico e con permessi `0600` dove il sistema lo consente; nessuna chiave viene salvata nel browser).

### Provare senza toccare il proprio salvataggio vero

Per fare prove, automazioni o esperimenti usa **sempre** una cartella separata con `NINA_DB_PATH`:

```bash
NINA_DB_PATH=/tmp/nina-prova/nina.sqlite npx vite preview --host 0.0.0.0 --port 4185 --strictPort
```

Così sia `nina.sqlite` sia `ai-settings.json` nascono in `/tmp/nina-prova/` e `local-data/` non viene neanche sfiorata.

Per impostare sul **solo server di test** il motore integrato offline (utile per test rapidi senza aspettare risposte dalla rete esterna), basta chiamare `POST /api/ai-settings` su quel server isolato con:

```json
{ "provider": "offline" }
```

> ⚠️ **Attenzione ai profili di un database nuovo di zecca:**
> - Al primo avvio su un DB vuoto l’app crea il primo profilo **senza nome**, quindi **compare correttamente la finestra di primo incontro** (`name-gate-modal`) con scelta fra Nina, Buddy e Cookie e i campi del tuo nome.
> - Se invece prepari profili tramite le API di gestione profili (`profileCreate`), fallo **solo dopo** una prima chiamata `getState` su quel database (`POST /actions` con `{ "action": "getState", "args": {} }`): in questo modo la riga base del gioco viene creata prima e i profili che crei con un nome (per esempio `"Anna"`) partono già col loro `ownerName` impostato (senza mostrare la richiesta del nome).
> - Se vuoi che un profilo di prova abbia già un personaggio diverso da Nina, usa l’azione `chooseCharacter` con header `x-nina-profile-id` uguale all’`id` di quel profilo e verifica che `ownerName` e `character` corrispondano a ciò che ti aspetti prima di aprire il browser sul quel profilo.

---

## 3. Primo incontro, profili multipli e ritorno nella stanza

### 3.1 «Come posso chiamarti?» (il primo nome)

Finché un profilo non ha un nome (`ownerName` vuoto), `mustGiveName` resta attivo:

- Compare il riquadro centrale **`[data-testid="name-gate-modal"]`** (`role="dialog"`, `aria-modal="true"`), che scorre col dito anche sugli schermi piccoli o quando la tastiera del telefono occupa mezzo schermo.
- Vedi le tre anteprime dei compagni con il loro nome e un breve carattere (*Dolce e coccolona* Nina, *Festoso e leale* Buddy, *Timido ma affettuoso* Cookie). Toccarne una evidenzia la carta (`gate-species-nina`, `gate-species-buddy`, `gate-species-cookie`) e cambia subito il peluche che si vede dietro nella stanza.
- Se non tocchi nessuna carta resta quella preselezionata (il compagno predefinito del profilo).
- Scrivi il nome in `[data-testid="first-name-input"]` e premi **`Inizia a giocare!`** (o Invio).
  - Se avevi scelto un personaggio diverso da quello attuale, l’app lo salva sul server **prima** del tuo nome (niente stati misti o sovrascritture!).
  - La finestra si chiude, spariscono i blocchi sui bottoni e il peluche ti saluta subito nel fumetto con il tuo nome (*FIRST_MEET_SALUTI*), facendo una testatina e stelline di cuori.
- Se esistono già altri profili completi, sotto la finestra c’è anche il gruppo *«Hai già un profilo su questo dispositivo?»* per riprendere uno di quelli con un tocco.

### 3.2 Cambio nome successivo (piccola modifica online)

Dopo il primo nome puoi cambiarlo quando vuoi:

- Toccando la tua pillola col nome rosa in alto nella scena (`aria-label` che contiene *Tocca per cambiare nome*), che apre una casellina sopra i comandi con il campo `aria-label="Nuovo nome con cui ti chiama il personaggio"`.
- Oppure dalle **Impostazioni → «Come deve chiamarti»**.

Cambiare il nome con cui ti chiama il peluche **non** cancella ricordi, statistiche o chat, e **non** riapre la richiesta obbligatoria del primo nome.

### 3.3 Multi-profilo isolato per scheda del browser

In **Impostazioni → «Persone che giocano»** (`data-testid="profiles-section"`) puoi:

- Passare da un profilo all’altro, **Aggiungere una persona**, **Rinominare** o **Eliminare** un profilo (con conferma inline; deve sempre restare almeno un profilo).
- Ogni profilo possiede **il proprio nome di persona (`ownerName`), il proprio personaggio e il nome di quel personaggio, carattere, dimensione, statistiche, `brain_json` (memoria) e chat salvata**.
- Ogni **scheda del browser** conserva in `sessionStorage` (chiave `"nina-client-profile-id"`) l’identificativo del profilo che stai usando tu e lo invia al backend nell’intestazione `x-nina-profile-id`. Così due persone con due schede diverse non si calpestano i salvataggi.

### 3.4 Saluto al ritorno senza sensi di colpa

Quando rientri con un profilo che ha già un nome, non trovi schermate intermedie né pannelli da chiudere: **si gioca subito nella scena**. Dopo circa un secondo, se c’è qualcosa di bello da dire (sei stato via almeno mezz’ora o molte ore, oppure è uno dei giorni speciali insieme come 7, 14, 30, 50, 100, 200 o 365 giorni), il personaggio ti saluta **una sola volta** con un piccolo fumetto caldo e una testatina — come *«Che gioia rivederti! Le mie fusa ti stavano proprio aspettando»*. Non ci sono mai frasi che ti fanno sentire in colpa per aver lavorato, studiato o dormito.

---

## 4. Come funziona l’amore senza colpa (bisogni e tempo lontano)

Le statistiche di gioco sono tre: **Pappa** (sazietà), **Cuore** (felicità) ed **Energia**. Un profilo nuovo parte da **58 / 60 / 72**: c’è subito qualcosa da fare.

**Come salgono** (`shared/petStats.ts`, `CARE_VALUES` in `server/src/domain/needs.ts`): una cura vale per intero fino a 50, poi sempre meno. Così le barre dicono la verità, e non si arriva a 100 in tre tocchi.

| Cura | Pappa | Cuore | Energia |
|---|---|---|---|
| Pappa | +26 | +5 | +6 |
| Coccole | | +14 | +2 |
| Gioco | −8 | +12 | −7 |
| Vittoria in un gioco | | +4 per stella | |

Il Cuore è il più lento a riempirsi, e con la Pappa o l’Energia sotto 55 non può arrivare al massimo. Da 92 in su il peluche è sazio e rifiuta la ciotola. Dopo ogni cura una piccola scritta sotto la scheda dice che cosa è cambiato davvero (*«Cuore +6»*, `data-testid="stat-gain"`).

**Come scendono:**

- **Insieme**, ogni minuto: circa `-1,5` Pappa, `-0,7` Cuore e `-1,1` Energia, senza passare sotto **34 / 46 / 32**. A pancia vuota o con il sonno il Cuore scende più in fretta.
- **Lontano dal gioco**, ogni ora: circa `-4` Pappa, `-3` Cuore e `-3` Energia, con un pavimento di tranquillità a **22 / 32 / 26**.
  - Chi ha statistiche già più basse non viene *curato gratis* solo perché è passato del tempo: il tempo ferma semplicemente la discesa.
- Il **carattere** e i **regali** cambiano questi numeri (`shared/careProfile.ts`): per esempio Dolce guadagna di più con le coccole ma resta senza Cuore prima.
- **Durante la nanna** l’energia sale di circa **20 punti al minuto** (1200 all’ora) fino a **100**. Dopo una breve nanna il compagno è di nuovo pieno di energie.
- Nella nanna compare la **luna illuminata e la notte stellata (`SleepSkyArt`)**, tre **`Z` che salgono (`.zzz`)** e la barra di ricarica energia; il bottone Nanna diventa **«Sveglia»**.
  - Mentre il peluche dorme davvero non riceve animazioni contraddittorie di pasto o gioco in piedi: i comandi mostrano una risposta coerente col riposo, mentre il bottone **«Sveglia»** lo risveglia con calma. (Scegliendo **Gioca** parte invece una partita vera, che se serve sveglia dolcemente il compagno iniziando con una palla da inseguire.)
  - Suggerimento pratico per i test automatici: se riusi un profilo su un database di prova, prima di verificare l’apparizione della ciotola (`data-testid="food-bowl"`) o delle fusa controlla che il personaggio non sia addormentato, e in caso contrario tocca prima **«Sveglia»**.

### 4.1 La noia

È la barra **Noia** nella scheda in alto (`shared/animalMind.ts`, `client/src/engine/boredom.ts`). Non è una colpa e non fa ammalare: dice che è ora di giocare.

| Quando | Quanto |
|---|---|
| Insieme, senza giocare | +3 al minuto |
| Lontano | +0,6 al minuto, fino a 80 |
| Mentre dorme | scende di 1 al minuto |
| Gioco finito, vinto o perso, se chi gioca ha fatto qualcosa | −25 |
| Durante un gioco | −1,3 al secondo; si ferma dopo 8 secondi senza toccare niente |
| Rincorre il dito o il giocattolo | −4 al secondo |

- **Pappa e Coccole non la abbassano.**
- **Da 60** si annoia: si spalma a terra (`noia-0.webp`), sbuffa, chiede di giocare nel fumetto e in chat, e il Cuore scende un po' più in fretta.
- **Da 80** ogni tanto combina qualcosa, al massimo una volta ogni 75 secondi.
- Quando è passata lo dice. Pose nuove (`noia`, `coda`, `fame`): `python3 scripts/prepara-noia.py`. Per Nascondino e Riporto: `python3 scripts/prepara-nascondino.py`.

---

## 5. Interazioni di tutti i giorni (bottoni, tocco e gioco interattivo)

Sotto la scena trovi una barra con 5 bottoni grandi e leggibili che entrano senza sbavare da destra a sinistra anche su **320 px di larghezza** (`nav[aria-label^="Cosa vuoi fare"]`):

### 5.1 I quattro bottoni delle azioni + Chat

1. **Pappa** — tre pose fotografiche in circa **5,4 secondi**: annusa, mangia, soddisfatto (`client/src/engine/meal.ts`). La ciotola resta ferma ed è il peluche ad avvicinarsi; se l’aveva chiesta lui, mangia da quella già a terra. Quando la chiede la ciotola è **vuota**; si riempie quando premi Pappa. Con «riduci movimento» cambiano le pose ma il corpo non si muove.
2. **Coccole** — fusa/affetto (`purr`) per circa **3,4 secondi**, emozione `amore` e nuvoletta di cuoricini illustrati.
3. **Gioca / Ferma gioco** — **gioco interattivo continuo**:
   - Premendo **Gioca** compare **un solo** giocattolo ridotto e curato in scena — **gomitolo** per Nina, **pallina** per Buddy, **carota-gioco** per Cookie — con alone morbido sotto e **insieme di massimo un giocattolo alla volta**.
   - Il giocattolo interattivo è l’elemento `[data-testid="play-toy"]` (dimensione base 96×96 px nella posizione calcolata, con punto comodo per afferrarlo attorno al centro-visibile, es. `(x + 48, y + 59)`). Ha `aria-label` specifico della specie (*«Gomitolo da trascinare»*, *«Pallina da trascinare»*, *«Carota-gioco da trascinare»*) quando il gioco è attivo.
   - Il gioco **non scade più da solo dopo 3,6 secondi**: continua in modalità `mode = "game"` finché premi **«Ferma gioco»** (o un altro bottone come Pappa, Coccole o Nanna, che ferma e pulisce il gioco).
   - **Trascinare e lanciare il giocattolo:** afferra il giocattolo (`pointer-events-auto`, `touch-none` su di lui), muovilo per la stanza e lascialo: rotola/rimbalza col moto che gli hai dato e il peluche lo insegue e ci gioca.
   - **Toccare una zona libera della stanza mentre giochi** sposta/lancia il giocattolo là e il peluche corre a raggiungerlo.
   - **Ferma gioco** (bottone arancione, con `aria-label="Ferma gioco"` quando attivo) spegne la modalità gioco in modo pulito: toglie il giocattolo e riporta il compagno tranquillo in posizione di seduta. Premere Coccole, Pappa o Nanna durante il gioco lo chiude altrettanto pulitamente.
4. **Nanna / Sveglia** — avvia la breve preparazione alla nanna e poi la posa rilassata «a palla» fissa con respiro morbido e la luna della nanna (`SleepSkyArt` montata prima del `<canvas>`); **«Sveglia»** riporta alla veglia con una breve animazione e un bello stiracchiarsi.
5. **Chat** — apre la chat del tuo peluche (chiusura dal bottone con `aria-label` che inizia per *Chiudi la chat*).

### 5.2 Dito sul peluche: carezza, sollevamento e Rabbia

| Cosa fai sul peluche | Effetto |
|---|---|
| **Tocco breve**, o dito premuto ma fermo | **Coccola**: fusa, cuoricini e Cuore che sale. |
| **Carezza di lato** (il dito resta alla stessa altezza) | Resta una carezza: non lo solleva e non lo fa arrabbiare. |
| **Lo sollevi** (dito più in alto di 28 px, o portato in giro per oltre 190 px) | La barra **Rabbia** in alto sale di **10 punti al secondo** finché è in aria: dopo un secondo si vede che è seccato, dopo dieci è al massimo. |
| **Lo rimetti giù** | La barra scende di **10 punti al secondo**, senza salti. Quando è vuota dice che gli è passata. Non restano strascichi. |

**Cuori e stelle.** Escono solo in risposta a chi gioca: cuori per una coccola, la pappa buona o la visita; stelle per una presa, un premio o dei punti. Da solo il peluche non ne fa, neanche con il Cuore pieno, quando torni o se chiudi la chat senza scrivere. Un dito fermo su di lui non conta come una presa. Restano i segni di quando sta male o ha sonno (`moodSign` in `engine/update.ts`): lacrima, goccia, sbuffo e «Z».

**Dito sul tappeto.** Se lo tieni giù o lo trascini sul pavimento, il peluche lo rincorre di corsa, a circa 380 px al secondo su un telefono; con un tocco solo corre fin lì e si ferma. Arrabbiato cammina e basta, malato resta giù.

Per fare pace prima: sotto i 40 punti basta una carezza; sopra deve prima sbollire. **Pappa**, **Coccole**, **Gioca** e il **cuscino** fanno pace subito (smette di tenere il muso e la barra finisce di scendere con il suo passo). Se dorme non se ne accorge. La stessa barra mostra anche la rabbia dovuta ad altro (un risveglio brusco, bisogni trascurati), sempre con la stessa velocità. **Quella dovuta ad altro passa da sola in pochi minuti**, sveglio o addormentato, anche a pagina chiusa: dal massimo servono circa 8 minuti. **Coccole** lo calma sempre, anche con il Cuore già pieno, e insistere con la Pappa a pancia piena lo infastidisce ma non lo porta mai al massimo. Regole e tempi sono in `client/src/engine/anger.ts`; il server non toglie Legame per un sollevamento.

**Il dolcetto (calma subito).** Finché la barra Rabbia non è vuota, sul tappeto c'è un biscotto: pesciolino per Nina, ossetto per Buddy, carotina per Cookie.

| Gesto | Che cosa succede |
| --- | --- |
| Lo tocchi (o Invio da tastiera) | Il peluche corre a prenderselo; se sta mangiando la pappa ci va appena ha finito. Durante i giochi e la nanna il biscotto non c'è. |
| Lo trascini sul peluche | Lo mangia lì dov'è, anche sulle panche. |
| Lo lasci in un altro punto della stanza | Cade sul tappeto e il peluche ci corre. Lasciato in basso, sui bottoni, torna al suo posto. |
| Il peluche ci si siede o ci si sdraia sopra | Il biscotto si sposta dove si vede, così non gli copre il muso. |
| Mentre tieni il peluche per aria | Non lo prende: prima va messo giù. |

La Rabbia va a **zero di colpo** e il muso finisce: è l'unica eccezione ai 10 punti al secondo. Pappa, Cuore, Energia e Legame non cambiano, e non conta come pasto né come cura del giorno. Se ne può dare **uno al minuto** (sul biscotto compare «fra N s»). Per quel minuto fame, stanchezza e malumore non lo fanno arrabbiare; poi, se il bisogno c'è ancora, la rabbia torna. Un dispetto nuovo, come sollevarlo, lo fa arrabbiare anche subito dopo. L'attesa non si salva: ricaricando la pagina il dolcetto è di nuovo pronto. Codice: `client/src/engine/treat.ts`, `client/src/features/treat/`, regole della calma in `client/src/engine/anger.ts`.

### 5.2 bis Malattia, pastiglia e castigo

Le regole sono in `shared/illness.ts`, uguali per server e gioco. Ogni peluche ha la sua salute, salvata nel mondo della casa (`salute`).

| Che cosa | Regola |
|---|---|
| **Spavento** | Un lancio (dito che lascia a più di 620 px al secondo, di lato o in su; nella stanza larga di più, vedi `isThrow`), una caduta da molto in alto o la barra Rabbia piena. Al terzo si ammala; ogni 5 minuti tranquilli se ne dimentica uno. |
| **Fame** | Pappa sotto 35 per 3 minuti insieme. A metà avvisa. |
| **Malato** | Si sdraia con la borsa del ghiaccio e non gioca. Pappa, Coccole, Nanna e Chat funzionano, ma lo guarisce solo la pastiglia. |
| **Pastiglia** | È sul tappeto (`data-testid="pill"`): si tocca o si trascina su di lui. Costa 1 punto di Legame. |
| **Recupero** | Il punteggio di prima va ripreso in 3 minuti insieme. Il conto è nella scheda in alto (`data-testid="health-note"`) e un minuto prima lo ricorda lui. |
| **Castigo** | Scaduto il tempo: un altro punto in meno e giochi chiusi finché il punteggio non torna. Si ripete al massimo tre volte. |

**Curarlo prima che si ammali** (stesso gesto della pastiglia: si tocca o si trascina su di lui)

| Che cosa | Regola |
|---|---|
| **Cerotto** | Compare da solo sul tappeto dopo uno spavento (`data-testid="plaster"`), con scritto «Cerotto: via 1 spavento». Toccato o trascinato su di lui ne cancella uno subito, gratis. Per il prossimo servono 5 minuti insieme, così chi lancia di continuo lo fa ammalare lo stesso. A peluche malato non serve: ci vuole la pastiglia. La scheda in alto dice gli spaventi e quando torna il cerotto. |
| **Visita** | Pulsante nella scheda in alto (`visit`): porta lo stetoscopio (`stethoscope`). Se lo mette al collo (`visita-0.webp`), tre battiti, poi dice come sta: spaventi rimasti, fame, sonno o coccole. **Da quel momento il prossimo spavento non conta** (`scudo` in `shared/illness.ts`): la botta si vede, ma il conto resta fermo. Una al giorno per peluche, e solo se non è già protetto né malato. Non protegge dalla fame. La scheda dice a che cosa serve e quando torna (`visit-hint`). |

- Dopo un volo si vede la botta: per due secondi e mezzo gli gira la testa (`stordito-0.webp`). Presa la pastiglia fa la smorfia (`pillola-0.webp`), poi beve.
- **Beve da solo** (`client/src/engine/drink.ts`, `pasto/*-beve.webp`): dopo la pappa, un gioco o la pastiglia, e comunque ogni sette minuti circa. La ciotola non finisce sulle macchie se c'è posto pulito. È solo da guardare: non cambia le barre.
- I tempi contano solo mentre si sta insieme: con la pagina chiusa, o senza toccare niente da due minuti, si fermano.
- Si rimedia sempre: i punti tolti abbassano anche il conto di oggi, quindi pappa e coccole bastano anche a punti del giorno finiti.
- I premi già aperti non si richiudono: vale il punteggio più alto raggiunto (`best`).
- I punti li cambia solo il server, con l'azione `health` (`pill` o `late`). Il motore è in `client/src/engine/sick.ts`; le prove in `tests/illness.test.ts`.
- Pose `malato-0.webp`, `stordito-0.webp`, `pillola-0.webp` e attrezzi: `python3 scripts/prepara-malato.py`. Pose «beve»: `python3 scripts/prepara-beve.py`. Passo dell'agguato `furtiva-0..7.webp`: `python3 scripts/prepara-furtiva.py`.

### 5.2 ter La stanza su tre piani

La stanza ha il **tappeto**, una **panca bassa** e una **panca alta** sotto la finestra. Il peluche ci sale a balzi, un gradino alla volta, e scende con un salto solo.

- **Tocca una panca** (`room-level-1`, `room-level-2`): ci sale e resta lì. **Tocca la finestra**: va a sedersi sulla panca alta a guardare il mare.
- **Lascialo sopra una panca** dopo averlo sollevato: si posa lì.
- Da solo ci sale con **ogni carattere**: cambia solo quanto spesso e quanto ci resta. Nelle finestre basse e larghe il dipinto taglia il soffitto, non il pavimento, così le panche restano intere e usabili.
- Da solo cambia posto ogni tanto. Pappa, giochi e corse si fanno sul tappeto: se è su una panca prima scende, e il tempo della pappa non si accorcia.
- La **tazza** sta sulla panca bassa e il **vaso** su quella alta: in *Capricciosa* deve arrampicarsi fin lì, e quando li spinge cadono sul pavimento. Buddy non li tocca: lui rosicchia.
- L’**angolino del riposo** è sulla panca bassa, il **cuscino** su quella alta davanti al mare.
- Con il telefono girato in orizzontale le panche sarebbero troppo basse: si resta sul tappeto come prima. Con «riduci movimento» i balzi diventano spostamenti brevi senza arco.

### 5.3 A cosa servono i regali del Legame

| Regalo | Come si usa | Effetto |
|---|---|---|
| **Cuscino** (18 punti) | Toccalo nella stanza, o Impostazioni → «Prova il cuscino» | Ci sale a fare le fusa: **Cuore +20**, Energia +4 e **fate subito pace**. Di nuovo efficace dopo 1 minuto. Da quando c’è, il Cuore scende di un quarto più piano. |
| **Giocattolo speciale** (54 punti) | È attivo da solo; si cambia nelle Impostazioni | **Portafortuna**: in ogni gioco a punti il primo cuore perso torna da te (gettone accanto ai cuori), e giocare stanca meno. |
| **Angolino del riposo** (108 punti) | Toccalo nella stanza, o Impostazioni → «Prova il riposino» | Riposino di 8 secondi: **Energia +32**, Cuore +4, senza la nanna completa. Di nuovo efficace dopo 3 minuti. Da quando c’è, l’Energia scende di un quarto più piano. |

Il regalo utile in quel momento **luccica**. Se lo usi durante l’attesa il peluche ci va lo stesso, ma senza effetto e senza perdere niente. Anche qui i valori si riducono verso il massimo. Effetti e attese sono in `shared/roomGifts.ts`; li applica il server (azione `useGift`), che conserva l’ora nel campo `lastByReason` già esistente: il formato dei salvataggi non cambia.

### 5.4 Premi: un gioco alla volta

Tutti partono con la sola **Pallina**, oltre al giocattolo a mano libera. Gli altri giochi si conquistano con i **punti di Legame**, che si contano sul server per ogni peluche (`shared/gameUnlocks.ts`). Scendono solo per la pastiglia e per il castigo (5.2 bis), e un premio aperto resta aperto:

| Punti | Nina | Buddy | Cookie |
|---|---|---|---|
| 0 | Pallina | Pallina | Pallina |
| 10 | Agguato | Riporto | Nascondino |
| 18 | *Cuscino* | *Cuscino* | *Cuscino* |
| 22 | Farfalla | Rosicchia | Scatola |
| 28 | Scatola | Corda | Farfalla |
| 35 | *Grattini sulla pancia* | *Grattini sulla pancia* | *Grattini sulla pancia* |
| 42 | Corda | Zampe bagnate | Corda |
| 54 | *Giocattolo speciale* | *Giocattolo speciale* | *Giocattolo speciale* |
| 70 | Capricciosa | Agguato | Capricciosa |
| 90 | Nascondino | Farfalla | Zampe bagnate |
| 108 | *Angolino del riposo* | *Angolino del riposo* | *Angolino del riposo* |
| 126 | Zampe bagnate | Scatola | Agguato |
| 150 | Riporto | Nascondino | Riporto |

- **Venti punti al giorno** per ogni peluche (`DAILY_BOND_MAX` in `server/src/domain/bond.ts`): ogni giorno arriva almeno un premio e per averli tutti servono otto giorni. Finiti i punti si continua a giocare: Cuore, stelle e record salgono lo stesso, e sotto la barra si legge che gli altri punti arrivano domani.
- **Il prestito del giorno** (`shared/gameLoan.ts`): in «Gioca» si tocca un gioco chiuso e poi «Provalo oggi». Resta aperto fino a mezzanotte con la scritta «In prova oggi»; il giorno dopo se ne sceglie un altro. Se ne sceglie uno al giorno per profilo e si salva con la casa. Vincere dà punti come negli altri giochi: 4, 8 o 12 secondo le stelle, e 8 le cinque prese con il giocattolo a mano.
- Nel menu «Gioca» i giochi chiusi hanno il lucchetto e il loro punteggio (`data-locked="true"`). Il prossimo premio, con quanto manca, si vede nel menu, nella scheda in alto, a fine partita e nella carta Amicizia delle Impostazioni.
- All’apertura compare `data-testid="game-unlock-toast"` con «Giochiamo». Non copre mai una partita in corso.
- **Chi giocava già** non perde niente: i giochi già vinti quando è arrivata questa regola restano aperti. L’elenco si salva una volta sola per profilo nel `localStorage` (`nina-giochi-aperti-v2`) e arriva alla chat con ogni messaggio.
- In chat il peluche non propone un gioco chiuso: se glielo chiedi, dice a quanti punti si apre e che si può prendere in prestito.

**Grattini sulla pancia** (`client/src/engine/belly.ts`, modalità `belly`). Da 35 punti, accarezzandolo due volte di fila (con il dito, il mouse o il pulsante Coccole) il peluche si mette a pancia in su; se è su una panca prima scende. Una manina mostra il gesto finché non arriva la tua.

- Passando il dito o il mouse avanti e indietro sulla pancia socchiude gli occhi e la zampa scalcia. Valgono anche i tocchi e il pulsante Coccole. Finché è a pancia in su il dito gratta e non lo prende in braccio.
- Ogni due secondi e mezzo di grattini valgono una coccola, con la pazienza del suo carattere: quando ne ha abbastanza lo dice e se ne va. Tolta la mano si rialza dopo circa tre secondi; se nessuno lo gratta, dopo nove, senza perdere niente.
- Chi è dolce, dormiglione, giocherellone o equilibrato ogni tanto si mette a pancia in su da solo.
- Il cartoncino (`data-testid="belly-unlock-toast"`) si vede una volta sola per profilo e peluche, anche a chi aveva già i punti (`nina-grattini-visti-v1` nel `localStorage`). «Prova i grattini» c'è anche nella carta Amicizia delle Impostazioni.
- Fotogrammi `pancia-0..2.webp`: aspetta, beato, scalcia. Si rifanno con `python3 scripts/prepara-grattini.py` dalle sorgenti in `sprite-src-grattini/`.

### 5.5 Oggetti della stanza

Toccando un oggetto il peluche ci va, lo usa e la barra sale. I numeri sono in `shared/roomObjects.ts`; li applica il server (azione `useObject`) e l’attesa è conservata in `lastByReason` con chiave `obj:<nome>`.

| Oggetto | Effetto | Di nuovo efficace dopo |
|---|---|---|
| **Tazza** | Pappa +11, Cuore +2 | 4 minuti |
| **Fiore** | Cuore +7, Energia +3 | 3 minuti |
| **Finestra** | Cuore +9 | 2 minuti |
| **Cuscini a terra** (solo nella stanza larga) | Cuore +10, Energia −3 | 90 secondi |
| **Rimettere a posto o pulire** | Cuore +6 | 1 minuto |

Durante l’attesa si possono usare lo stesso, senza effetto. Tazza e fiore luccicano quando servirebbero. Se sono caduti prima vanno rimessi a posto.

---

## 6. La chat e i momenti che creano legame

Nella chat trovi:

- **Intestazione pulita** con il visino del tuo personaggio, *«Chat con …»* e la chiusura in alto a destra.
- **Piccoli collegamenti compatti** in un’unica fila leggera (`data-testid="chat-compact-links"`):
  - *Apri nel browser (duck.ai)* per il metodo manuale tramite scheda esterna;
  - *Motore AI…* per aprire direttamente la sezione **Motore AI della chat** nelle Impostazioni.
  Sotto trovi anche un piccolo testo d’aiuto per capire cosa significa aprire Duck.ai sul browser senza parlare di `API pubbliche` inutili.
- **Stato iniziale (chat vuota, prima di aver scritto)** (`data-testid="chat-empty-welcome"`):
  - Foto del personaggio e saluto col tuo nome se già lo sa;
  - La descrizione della sua personalità (`welcomeBlurb` di `companionText.ts`);
  - **4 pulsanti di suggerimento** (`data-testid="chat-starter-chip"`) che inviano subito quel messaggio esattamente come se lo avessi scritto tu:
    1. *Come stai oggi?* — ti risponde dicendoti come si sente a parole sue (niente cruscotti «sazietà 70/100»!), e ti chiede come stai tu;
    2. *{Nome del tuo peluche}, raccontami una storia* — ti racconta una delle **10 storie della stanza** scritte per questo gioco, collocate proprio nella stanza con la finestra sul mare, il tappeto rosa, il cestino col cuore e la luna (funziona offline!). Dopo una storia puoi scrivere anche *«un’altra storia»* e non ricevi subito la stessa: ne ruota altre;
    3. *Facciamo un indovinello!* — parte un indovinello; anche se in mezzo ci scrivi *«sono triste»* il gioco si mette da parte e prima ti ascolta con affetto (non ti punisce dicendo *«sbagliato»* a una tristezza!);
    4. *Ti voglio bene* — ricambia l’affetto davvero (fusa per Nina, scodinzolii per Buddy, testatine e orecchie rosa per Cookie).
- **Pulsanti sotto la risposta** (`data-testid="chat-offers"`): a *«Giochiamo?»*, *«Giochiamo a farfalla?»*, *«facciamo qualcosa di tranquillo»*, *«sei stanco?»* e *«andiamo a dormire»* il peluche aggiunge uno o due pulsanti che chiudono la chat e aprono quel gioco, la nanna o le coccole. Finito un gioco aperto così, il suo commento resta anche in chat.
  - Li sceglie `server/chat-offers.ts` da ciò che ha scritto la persona, con qualsiasi motore: il testo di un'AI non può né aggiungerli né far partire altro. Le voci possibili sono solo quelle di `CHAT_OFFERS` in `shared/gameCatalog.ts`.
- **Lunghezza dei messaggi**: al massimo 2000 caratteri; il conto alla rovescia compare negli ultimi 300.
- **Campo di scrittura**: *«Scrivi a [Nome]…»*; puoi inviare anche con **Invio** dalla tastiera (con `Shift+Invio` vai a capo).
- **Come i motori usano il tono**:
  - Online, il prompt di sistema istruisce il modello a parlare come un compagno di peluche affettuoso, con 2–4 frasi naturali (e poche frasi calde quando serve conforto), senza asterischi (`*fusa*`), senza inventare di essere un animale reale in carne e ossa se glielo chiedono direttamente, e senza nomi di termini tecnici nella risposta.
  - Offline integrato, le risposte di comfort e affetto sono già scritte e curate in italiano con concordanza corretta sul personaggio (*Nina* parla di sé al femminile, *Buddy* e *Cookie* al maschile, es. Cookie *«mi sono scaldato le orecchie»*, mai «scaldata»).
  - **Verso la persona che gioca non viene indovinato il genere**: gli aggettivi come *amico/amica*, *bravo/brava*, *caro/cara*, *stanco/stanca* riferiti a chi scrive non vengono associati al solo nome (non sappiamo se chi si chiama *Andrea* o *Claudia* o *Domenica* si sente `o` o `a`!). Quando non c’è ancora il nome si usa un tenero sostantivo neutro come *«tesoro»* o si parla direttamente con *«tu»* e con il nome appena si conosce.

### Supporto umano nei momenti di vera crisi

Il cervello offline (e il prompt online) include una priorità speciale per la sicurezza personale: messaggi che parlano di farsi del male o non voler più vivere ricevono subito una risposta seria, vicina e rispettosa che invita a rivolgersi **adesso** a una persona fidata presente e ai numeri di emergenza **112** (e **Telefono Azzurro 19696** per giovani e famiglie). Non sono scherzi né testi da pianificazione.

---

## 7. I ricordi e cancellare senza rimpianti

I ricordi nascono da ciò che racconti in chat (preferenze, abitudini, cose che ami, allergie, progetti) e dalle abitudini del gioco (orari abituali, coccole preferite, ritorni).

- In scena, di tanto in tanto, il compagno li rievoca naturalmente (*recallBubbleLine*): invece di leggere *«mi ricordo: ama disegnare»*, dice *«Ami disegnare: me lo ricordo sempre, Clelia!»* e non ripete a casaccio battute tipo «ti chiami Clelia» fuori contesto.
- In **Impostazioni → «I ricordi di …»** vedi in italiano corretto le cose che ricorda (es. *«Ami la pizza»*, *«Stai studiando storia»*, *«Ti chiami Anna»*), le info sui giorni trascorsi insieme e i contatori delle azioni (*pappe, coccole, giochi, nanne*) che non ingombrano più la scena principale.
- **Cancella memoria** (`aria-label="Cancella la memoria dei personaggi"`):
  - **Non è più a un solo click accidentale!** Al primo tocco compare il riquadro di conferma `data-testid="clear-memory-confirm-box"`.
  - Premendo **«No, tienili pure»** (`data-testid="confirm-clear-memory-no"`) non succede nulla e tutti i ricordi restano.
  - Premendo **«Sì, cancella i ricordi»** (`data-testid="confirm-clear-memory-yes"`) vengono dimenticati i ricordi (`facts`) e svuotati i messaggi della chat **di quel solo profilo**, insieme ai piani e indovinelli che erano solo in memoria temporanea di sessione (`clearSession()`). **Il tuo nome resta salvato e la finestra del primo nome NON ricompare.**
- **Ricomincia da capo** (`data-testid="reset-section"`, bottone `data-testid="open-reset-btn"` e conferma `confirm-reset-yes`): azzera invece **tutto il profilo attivo** (nome di chi gioca, ricordi, statistiche, tratti, chat, giorni insieme e cure di oggi, Legame, stelle e giochi aperti, carattere e nome dei personaggi, riportando anche il compagno selezionato a Nina come sul primo avvio). **Non** cancella gli altri profili e **non** cambia il motore della chat impostato nelle Impostazioni (che è una scelta condivisa sul dispositivo: si cambia solo da «Motore AI della chat»). Al termine ricompare la finestra del primo incontro dove scegli di nuovo il compagno e scrivi il tuo nome.

---

## 8. Personaggi, carattere, dimensione e cerchi

Nelle Impostazioni trovi, sempre visibili senza dover aprire sottomenù nascosti (per comodità di chi non usa la vista e per chi usa tecnologie assistive):

- **Personaggio** (tre carte con foto e nome, `aria-label` come *«Gioca con Buddy»* o *«Buddy è il personaggio attivo»*). Cambiando personaggio su un profilo, statistiche e carattere restano del tuo profilo; i 3 personaggi hanno i propri nomi (modificabili nella sezione **Nomi dei personaggi**, con il tasto *Ripristina nomi originali*).
- **Cerchio emozione**: interruttore on/off (`aria-pressed`) che salva sul database e nella preferenza locale (`localStorage` chiave `"nina-ring-v16"`), più il **selettore con anteprima dei 16 stili** (`RingStylePicker`):
  1. `Aura Emozione`
  2. `Alone Morbido`
  3. `Anelli dei Bisogni`
  4. `Cerchio del Legame`
  5. `Sogni Notturni`
  6. `Emozione + Bisogni`
  7. `Automatico (Stagioni & Feste)`
  8. `Natale Magico`
  9. `Capodanno & Fuochi`
  10. `Halloween Notte`
  11. `Pasqua Primaverile`
  12. `San Valentino`
  13. `Primavera in Fiore`
  14. `Sole d'Estate`
  15. `Foglie d'Autunno`
  16. `Inverno Cristallino`
  Ogni stile ha bottone `aria-label="Scegli stile cerchio: …"` con il nome esatto indicato qui sopra. L’etichetta dell’emozione in alto è presente anche quando il cerchio colorato è spento.
- **Motore AI della chat** (`#ai-online-panel`, `aria-label="Motore AI della chat"`):
  - Le **6 scelte** (`role="radio"`, `aria-label` che inizia per `Scegli motore: …` seguito da `shortLabel`, per esempio `AI gratis online` per il `free` predefinito, `Motore locale` per l’offline integrato, poi `Gemini`, `Groq`, `Ollama` e `Personalizzato`):
  - Lo stato del motore usato di recente (`data-testid="last-engine-status"`) con onestà se l’ultima risposta arriva dal servizio online o dal fallback integrato sul computer.
  - Campi specifici per modello/chiave (`ai-model-input` dove previsto) e test connessione solo per i motori che li prevedono.
- **Carattere**, subito sotto al personaggio (`shared/temperament.ts` per nomi, frasi ed effetti; `client/src/engine/temperActs.ts` per quello che fa):
  - Sette scelte (`data-testid="temper-<id>"`, `aria-pressed` su quella attiva), ognuna con una riga che dice che cosa si vede. Appena chiudi le impostazioni il peluche te lo mostra.

    | Carattere | Che cosa fa da solo | Coccole di fila | Barre |
    |---|---|---|---|
    | **Dolce** | Viene al centro, chiede coccole, fa la pasta e le fusa | 9 | Coccole più efficaci, il Cuore scende prima |
    | **Esploratrice / Esploratore** | Gira, sale alla finestra, si nasconde agli angoli | 3 | Consuma più Energia |
    | **Monella / Monello** (Buddy: **Rosicchione**) | Dispetti (Buddy rosicchia), agguati, nascondigli | 3 | Più fame |
    | **Principessa / Principino** | Sta sulla panca alta, si pulisce, sbuffa | 2 | La Pappa vale molto di più per il Cuore, le coccole meno |
    | **Giocherellona / Giocherellone** | Corre, rotola, rincorre il suo giocattolo | 4 | I giochi riempiono di più il Cuore, ma stancano |
    | **Dormigliona / Dormiglione** | Si accuccia, sonnecchia, cammina piano | 7 | Meno fame, si stanca prima giocando |
    | **Equilibrata / Equilibrato** | Un po’ di tutto | 5 | Nella media |

  - Finita la pazienza dice «basta» e se ne va a modo suo, senza togliere niente. Dopo un minuto ne vuole ancora.
  - Giocando insieme i tratti crescono da soli, ma non oltre 60: il carattere lo decide chi lo sceglie, giocare non lo cambia mai.
  - Sei slider 0–100 con `id` stabili: `#trait-coccolona`, `#trait-curiosa`, `#trait-dispettosa`, `#trait-arrabbiata`, `#trait-giocosa`, `#trait-pigra`.
- **Dimensione** (`#nina-size`, da 70% a 135%, con testo neutro *«Più piccolo o più grande sul monitor»* per non dire «più piccola» quando il compagno è Buddy o Cookie).

---

## 9. Accessibilità, mobile e interfaccia pulita

- **Pinch-to-zoom abilitato**: il meta `viewport` in `client/index.html` non contiene `user-scalable=no`, così puoi avvicinare le dita sullo schermo per leggere più grande.
- **Palette sempre coerente e riposante**: `:root` usa `color-scheme: light` e non cambia in modo parziale se il sistema operativo del telefono è in modalità scura (così non si ottengono pannelli bianchi con scritte pensate per sfondo scuro).
- **Focus da tastiera ben visibile**: `:focus-visible` mostra un bordo di 3 px rosa acceso (`#db2777`) anche sui bottoni con classi utilitarie.
- **Movimento ridotto (`prefers-reduced-motion: reduce`)**:
  - Le regole CSS dedicate sono **in fondo assoluto a `theme.css`** e usano `animation: none !important`, vincendo così anche l’animazione dell’alone del giocattolo (`.toy-halo`), più stelline, cuoricini, `Z` del sonno e animazioni della chat;
  - Anche il JavaScript controlla `matchMedia("(prefers-reduced-motion: reduce)")` in tempo reale per non generare scie di particelle animate e per regolare la velocità di passeggio.
- **Scorrimento touch dei pannelli**: lo sfondo della stanza usa `touch-action: none` solo quando non ci sono modali aperte (per trascinare il peluche senza che la pagina scatti); quando apri **Impostazioni**, **Chat**, **Rinomina nome** o il **primo incontro**, lo sfondo passa a `touch-pan-y` e i contenitori scrollabili hanno `touch-pan-y` esplicito con `touch-action: pan-y pinch-zoom`.
- **Una scheda sola in cima** (`client/src/components/PetHud.tsx`): nome, umore scritto una volta e quattro barre con icona e nome (l’ultima è la Rabbia). Un tocco, o Invio da tastiera, apre il resto: giorni insieme, crescita, cure di oggi e il tuo nome con «Cambia». Si chiude toccando fuori o con Esc. Esc chiude anche impostazioni, chat, menu dei giochi e cartoncino di un premio, una cosa alla volta. Le **cure di oggi** contano solo ciò che accetta davvero: pappa, coccole (dal pulsante o col dito) e giochi cominciati. **Alla terza arrivano subito 3 punti di Legame** (`CARE_PRIZE`, azione `dayCares`), una volta al giorno per profilo e oltre il tetto dei 20; prima c’era una «stellina» che non serviva a niente. Il giorno cambia a mezzanotte. Quando i bisogni sono trascurati al posto dell’umore c’è «Vuole cure».
- **Fumetti che non coprono niente** (`client/src/features/scene/bubbles.ts`): stanno sopra la testa e, se lì c’è già la scheda, un bottone o il riquadro del gioco, si spostano accanto al peluche. Durano in base alla lunghezza del testo (al massimo 9 secondi) e svaniscono sfumando. Un elemento nuovo da non coprire si segna con l’attributo `data-avoid`. Le istruzioni dei giochi stanno sempre nel loro riquadro in alto, mai nel fumetto.
- I bottoni ⚙️ Impostazioni e Suoni sono bianchi morbidi da **44×44 px**. Il numero di versione non compare più sulla scena: sta solo in fondo alle Impostazioni (`BUILD_VERSION = "v19"`).
- **Navigazione mobile fluida**: i cinque comandi in basso hanno larghezza flessibile (`flex-1`, `min-w-0`) e altezza minima comoda (58 px) — niente bottoni che sbordano a 320×568 px.

---

## 10. Test unitari e test automatici end-to-end (E2E)

### Unit test integrati (`npm test`)

Eseguono senza avviare server né aprire database (`scripts/run-unit-tests.mjs` compila `tests/unit.test.ts` con l’`esbuild` già incluso fra le dipendenze e lo lancia in `/tmp`, poi lo cancella):

- Controllano che i **4 chip iniziali della chat funzionino davvero sul motore offline** per Nina, Buddy e Cookie;
- Controllano che il «come stai» non mostri percentuali cruscotto (`sazietà 70/100`), che *«ti voglio bene»* non riceva risposte da servizio clienti e che il comfort per tristezza, solitudine e paura venga prima di piani e quiz;
- Verificano che Cookie sia *scaldato* e mai *scaldato al femminile*, niente aggettivi femminili per Buddy/Cookie riferiti a loro stessi e niente `amico mio` attribuito a chi non ci ha detto il proprio nome;
- Verificano la rotazione delle **10 storie** (otto richieste di fila → otto racconti diversi, tutti col nome della persona, senza che *«Ciao»* dopo le storie ne chieda un’altra);
- `tests/plain-words.test.ts` legge tutti i testi dal codice e non ammette allusioni o doppi sensi (`shared/plainWords.ts`); lo stesso filtro ferma le risposte dell’AI online, e i messaggi su sesso o violenza ricevono sempre il testo curato sul dispositivo;
- `tests/ai-fallback.test.ts` finge un’AI gratuita al limite (429), guasta, muta o con risposte vuote e rovinate: chi scrive riceve sempre una risposta in italiano; `tests/chat-offers.test.ts` e `tests/guide.test.ts` coprono pulsanti in chat e figure dei giochi;
- Verificano la risposta di sostegno per crisi personali con riferimento al **112**, la trasformazione dei ricordi (*«Ami…»*, *«non ti piace…»*) e i saluti di ritorno senza sensi di colpa.

### Collaudi E2E con Playwright (consigliati su istanze isolate!)

Se scrivi o esegui test automatici con browser reale:

1. Usa **sempre** un database separato in `/tmp` tramite `NINA_DB_PATH=/tmp/.../nina.sqlite` e una porta libera dedicata (`--strictPort` su una porta libera scelta da te, **diversa da 5173 di default dev e diversa dalla 4173 se l’utente sta giocando lì**).
2. Non eseguire click automatici, `doAction`, `profileCreate`/`profileDelete`/`profileResetAll` sulla sessione reale di chi sta usando il gioco.
3. Ricordati che la nanna resta salvata sul DB di prova: se riusi profili diversi in test diversi, assicurati che siano svegli prima di cercare il bottone *Nanna*.
4. Ricordati che `window.__nina` (hook di collaudo presente in `App.tsx`) espone `state()`, `brain(patch)`, `simulateInactivity(seconds)` e `force(...)` per simulare situazioni (`sad`, `love`, `emotion:...`, ecc.) senza aspettare minuti di gioco vero. Non rimuoverlo se modifichi `App.tsx`.
5. I campi intercettati dall’integrazione `local-inference.ts` nella stringa `system` (`Sei Nome, gattina/cagnolino/coniglietto di peluche`, `Il tuo umano si chiama ...:`, `Il tuo carattere è soprattutto ...`, `Cose che ricordi di ... dalle conversazioni passate:`, `Ultimi argomenti di cui avete parlato:`, `nel gioco ora sei ... (sazietà ..., felicità ..., energia ...)`) sono contratti tecnici interni: vanno mantenuti compatibili se modifichi `chatNina` in `server/src/actions.ts`.

## 11. Novità v22–v23: mente animale, mondo della casa e sessioni di gioco

**Mente animale (v22).** Il peluche ha bisogni interiori che evolvono anche a pagina chiusa: quando sei lontano si annoia con calma e sente la mancanza, senza punizioni. Se viene svegliato di colpo o stuzzicato si arrabbia, e la rabbia scende con il tempo, nel sonno e con le cure gentili; per il sollevamento vale la regola dei 10 punti al secondo (5.2). La fiducia cresce con le visite, e il peluche impara le tue abitudini orarie. I dati stanno nella colonna `mind_json` del profilo e si sincronizzano con il server.

**Mondo della casa (v23).** Nella stanza ci sono sempre la tazza e il vaso. Il peluche può farli cadere, e in quel caso compare il bottone «Rimetti» per ogni oggetto: si ripristinano uno alla volta. Se si rompono, restano rotti finché non li rimetti a posto. La pipì capita di rado, solo per tantissima rabbia: se lo si tiene per aria anche dopo che la barra è piena, la rabbia continua a salire di nascosto fino a 120 (`stepBrim` in `client/src/engine/anger.ts`) e il peluche avvisa. Chi lo mette giù fa in tempo; dopo altri quattro secondi gli scappa, e appena è a terra corre sul tappetino. Lo stesso succede per lo spavento, se a barra piena lo si fa cadere forte. Al massimo una volta al giorno (`shared/bathroom.ts`); con «Falla rifare», nel menu «Gioca», può succedere di nuovo subito. Non fa mai perdere niente e «Pulisci» la toglie. Le pose nascono da `sprite-src-bagno/` con `python3 scripts/prepara-bagno.py`. Sotto 20 di bisogni il peluche è arrabbiato finché non si recupera (sopra 25), e la rabbia può far cadere o rompere gli oggetti (non a Buddy, che si sfoga rosicchiando la pantofola). Toccando la scheda in alto a sinistra vedi il giorno, lo stadio di crescita (Cucciolo, Giovane, Adulto), le stelline e le cure del giorno: una giornata con tre cure vale una stellina, che arriva il giorno dopo. Oggetti, macchie, stelle e crescita si salvano sul server e restano anche dopo il reset giornaliero della mente.

**Come si gioca.** La prima volta che apri un gioco, il cartoncino mostra due figure con il gesto da fare (`client/src/features/play/guide.ts` per le scene, `GameGuide.tsx` per il disegno). Non fermano la partita e non ricevono tocchi; si chiudono al primo punto o dopo 12 secondi e «?» le riapre. Il primo punto viene ricordato per profilo nel `localStorage` (`nina-come-si-gioca-v1`); con movimento ridotto la manina sta ferma.

**Sessioni di gioco (v23).** «Gioca» apre la scelta tra nove modalità: pallina, agguato, scatola, corda, farfalla, nascondino, riporto, zampe bagnate e capricciosa. In **Pallina** **trascini la palla e la lasci: parte alla velocità del dito**; un tocco semplice la lancia piano, e parte da sola dopo 5 secondi solo se non stai giocando. In **Riporto** lo stesso gesto vale per una **stella viola distinta**: il peluche la riporta in bocca e te la offre; prendila e rilanciala. Pallina e Riporto hanno quindi oggetti, pose e stati in bocca separati. La modalità capricciosa (Nina e Cookie) fa dispetti, come far cadere la tazza. Buddy al suo posto ha **Rosicchia**: quando annusa la pantofola la tocchi e gliela scambi con il suo osso di gomma, mentre l'osso va lasciato a lui; i tocchi a raffica non valgono. Nella **corda** un capo lo tieni tu e l'altro lo morde lui: la corda ha una lunghezza fissa (`ropeSim.ts`), si piega ma non si allunga. In **Zampe bagnate** (id `acqua`) asciughi la pozzanghera con il panno mentre lui cerca di camminarci dentro; un tocco lo fa tornare indietro, e se ci arriva lascia impronte che si puliscono con lo stesso panno. In **Nascondino** il peluche entra nel nuovo tunnel a tre uscite e resta nascosto; poi esce automaticamente da uno dei tre fori (inizio, centro o fine), scegliendo a caso l'uscita a ogni giro. Devi vedere il muso e toccarlo prima che si ritiri: se perdi il giro scende un cuore e il tunnel cambia posizione. Ci sono esattamente **9 sprite di Nascondino** — `start`, `middle` ed `end` per Nina, Buddy e Cookie — già ritagliate, più base e front layer del tunnel; il client non ritaglia più le sprite a runtime. Non ci sono percorsi o pali da seguire.

**Quando arriva un premio.** Il cartoncino aspetta che non ci siano giochi, menu o chat aperti e che la mano sia ferma da un secondo e mezzo: così chi sta accarezzando non preme «Giochiamo» per sbaglio. Più premi si vedono uno alla volta.

**Limiti noti.** Il cartoncino di un premio compare solo quando la pagina vede salire i punti: quelli già raggiunti quando apri il gioco o cambi profilo non si festeggiano di nuovo.
