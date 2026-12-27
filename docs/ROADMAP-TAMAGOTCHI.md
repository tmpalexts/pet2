# Evoluzione del Tamagotchi: visione e roadmap

**Stato: proposta di prodotto e tecnica da approvare.**  
**Punto di partenza:** il repository attuale, con i peluche Nina, Buddy e Cookie, i bisogni, il Legame, i giochi, la stanza, i ricordi e la persistenza per profilo.

Questa roadmap non dichiara implementate nuove meccaniche. Le funzioni indicate come *proposte* sono incrementi da definire e verificare uno alla volta; non vanno considerate già disponibili.

## 1. Visione

Costruire un compagno digitale caldo, leggibile e duraturo: non un simulatore di statistiche fine a sé stesso, ma una piccola vita quotidiana in cui il peluche impara le abitudini di chi lo accudisce.

L'ambizione di creare un fenomeno di massa passa da una promessa semplice:

> apri l'app, prenditi cura di qualcosa, gioci, scopri un piccolo ricordo e torna quando vuoi.

Il valore non deve dipendere da punizioni, pressione a non saltare un giorno o acquisti che promettono affetto. La crescita deve essere visibile, equa e rispettosa del tempo di chi gioca.

### Principi non negoziabili

- **Eventi reali, non eventi inventati.** Un ricordo, una preferenza o un traguardo deriva da un'azione realmente avvenuta.
- **Nessuna penalità per assenza.** Saltare una giornata non cancella i progressi e non crea rimproveri.
- **Persistenza prima di tutto.** Vecchi salvataggi, sync ripetute e client più vecchi non devono distruggere dati.
- **Mobile e accessibilità come requisiti.** Aree touch adequate, lettura, contrasto, movimento ridotto e chiusura esplicita delle guide.
- **Privacy per impostazione predefinita.** Offline quando possibile; nessun dato personale verso servizi esterni senza una scelta esplicita.
- **Personalizzazione senza vantaggi ingannevoli.** Decorazioni ed estetiche non devono essere presentate come una prova dell'affetto.

## 2. Cosa già esiste e va riutilizzato

| Area | Fondamenta attuali | Come usarla |
|---|---|---|
| Eventi e progressi | `shared/progress.ts` | Reducer puro: un evento entra, il mondo aggiornato esce. Estendere il contratto con ID evento e idempotenza, non duplicare la logica in React. |
| Mondo della casa | `shared/homeWorld.ts` | `WorldState`, parsing tollerante, creazione e `mergeWorldForSync`. Nuovi campi opzionali e migrazioni non distruttive. |
| Pannello dei progressi | `client/src/features/play/ProgressPanel.tsx` | Un unico luogo per obiettivi, preferenze, cartoline e personalizzazione; il collegamento esistente in `App.tsx` resta la porta d'accesso. |
| Obiettivi giornalieri | `shared/dailyGoals.ts` | Definizioni deterministiche, progressi per personaggio/giorno e sfide personali compatibili con i giochi aperti. |
| Album e cartoline | `shared/memoryAlbum.ts` | Eventi reali, deduplicazione, ricevute durevoli e traguardi permanenti. |
| Preferenze | `shared/personalPreferences.ts` | Cibo e gioco scoperti attraverso interazioni, senza rivelazioni fittizie. |
| Collezione | `shared/collection.ts` | ID validi, sblocchi permanenti e selezione estetica limitata. |
| Legame e premi | `shared/gameUnlocks.ts`, `shared/roomGifts.ts`, `server/src/domain/bond.ts` | Punteggi, giochi sbloccati, regali e loro effetti già definiti. |
| Sincronizzazione | `server/src/domain/stateSchema.ts`, `server/src/actions.ts` | Persistenza del mondo dentro la mente animale e merge dei progressi. |
| Orchestrazione UI | `client/src/App.tsx` | `homeMutate`, `recordProgressEvent`, `homeView` e sincronizzazione già collegati. |

**Attenzione tecnica:** `server/src/domain/stateSchema.ts` contiene oggi `mondo: z.any().optional()`. Prima di aggiungere molti campi è necessario definire uno schema versionato e test di compatibilità; non è un motivo per riscrivere il salvataggio esistente.

## 3. Architettura target

### Un evento, una fonte della verità

Ogni azione che deve lasciare una traccia passa per un formato comune:

- identificativo stabile dell'evento (`eventId`);
- personaggio e tipo di evento;
- timestamp reale e contesto facoltativo (gioco, oggetto, origine);
- payload minimo e validato;
- origine della richiesta, senza testo libero di chat come comando.

Il reducer condiviso applica l'evento solo una volta. Le ricevute persistenti evitano doppio progresso anche dopo una sync o una risposta ritardata. Le chiavi dei traguardi e gli ID delle azioni restano due identità distinte, come già previsto nell'album.

### Mondo versionato e merge conservativo

- ogni nuovo campo è opzionale finché non è necessario;
- `parseWorld` normalizza e migra senza cancellare dati sconosciuti utili;
- `mergeWorldForSync` unisce traguardi, ricevute e sblocchi permanenti;
- i progressi per profilo restano separati da quelli degli altri personaggi;
- una sync più vecchia non può azzerare un progresso più recente;
- reset ed export restano operazioni esplicite dell'utente.

### UI senza duplicazioni

`ProgressPanel` usa selettori puri condivisi per leggi e modifiche. `App.tsx` coordina eventi, motore e backend; non contiene una seconda implementazione delle regole. Le nuove sezioni del pannello ereditano lo stesso comportamento di chiusura, scroll e touch della guida mobile.

## 4. Fasi dell'evoluzione

Le fasi sono ordinate per dipendenze. Ogni fase ha un risultato verificabile e può essere fermata senza bloccare le precedenti.

### Fase 0 — Fondamenta, contratto eventi e QA

**Obiettivo:** rendere sicuro ogni aumento di contenuto.

- Definire lo schema versionato degli eventi e del mondo.
- Documentare migrazioni, limiti di dimensione e regole di merge.
- Coprire con test delle regole pure: evento duplicato, timestamp non valido, vecchio salvataggio, sync fuori ordine, profili isolati.
- Aggiungere un probe browser che verifichi chiusura guida, tocco sul bersaglio e assenza di errori.

**Criterio di accettazione:** un salvataggio precedente al nuovo formato continua a leggersi; lo stesso evento non avanza due volte; una sync non perde traguardi o sblocchi.

### Fase 1 — Routine di cura più leggibile *(proposta)*

**Obiettivo:** dare una routine quotidiana senza trasformare la cura in un obbligo.

- Un piano del giorno visibile ma facoltativo: pappa, coccole, gioco, nanna e ordine.
- Tempi di recupero e indicazioni comprensibili quando il peluche è stanco o ha fame.
- Possibilità di scegliere un obiettivo giornaliero o ignorarlo.
- Ripresa offline limitata e spiegata, senza simulare azioni mentre l'app è chiusa.

**Criterio di accettazione:** saltare un giorno non azzera i ricordi o i premi; ogni azione mostra immediatamente che cosa è successo; i controlli restano utilizzabili su telefono.

### Fase 2 — Crescita e identità del peluche *(proposta)*

**Obiettivo:** una progressione che sia più che un contatore di giorni.

- Stadi di crescita basati su traguardi di cura, gioco e relazione, con regole pure e testabili.
- Cambiamenti visivi e sonori coerenti con gli asset esistenti, senza richiedere una riscrittura delle sprite.
- Un diario della crescita che spieghi perché è stato raggiunto uno stadio.
- Migrazione dei salvataggi esistenti senza far regressire lo stadio.

**Criterio di accettazione:** due salvataggi equivalenti producono lo stesso stato; una sync non fa tornare indietro la crescita; ogni stadio ha un criterio leggibile e un test.

### Fase 3 — Storie, preferenze e stanza più personale *(proposta)*

**Obiettivo:** rendere il passato condiviso e la stanza veramente propria.

- Espandere le cartoline del diario con eventi reali e traguardi permanenti.
- Preferenze più ricche, scoperte gradualmente e mai inventate dalla chat.
- Nuove decorazioni estetiche collegate ai traguardi, mantenendo il limite di tre elementi selezionati.
- Possibilità di cambiare ambiente senza perdere i progressi.

**Criterio di accettazione:** un ricordo rimosso dalla finestra UI non perde la cartolina; gli sblocchi non dipendono da obiettivi rimossi dal salvataggio; la stanza resta leggibile su schermi piccoli.

### Fase 4 — Più giochi e sfide coerenti *(proposta)*

**Obiettivo:** ampliare il catalogo senza creare meccaniche incompatibili o obiettivi impossibili.

- Nuove modalità solo dopo una scheda di design: regola, input, difficoltà, ricompensa e accessibilità.
- Sfide personali sempre legate a giochi realmente aperti.
- Record e difficoltà conservati per personaggio e contesto.
- Replay breve, guida chiudibile e feedback visivo/tattile che non dipenda solo dal colore.

**Criterio di accettazione:** nessuna sfida richiede un gioco bloccato; ogni modalità ha test deterministici e un probe touch; una guida chiusa non impedisce di giocare.

### Fase 5 — Community, piattaforma e crescita *(proposta)*

**Obiettivo:** rendere il prodotto pubblicabile e sostenibile, non solo divertente in locale.

- Condivisione opt-in di cartoline e momenti, con controllo dei dati e moderazione.
- PWA offline, performance, accessibilità, localizzazione e assistenza.
- Metriche aggregate e consenzienti per attivazione, retention e qualità; nessuna telemetria invasiva come default.
- Release graduali, backup, reset ed export documentati.

**Criterio di accettazione:** il prodotto funziona offline con le funzioni principali; nessuna richiesta esterna avviene senza consenso; QA mobile, desktop, sync e sicurezza sono ripetibili.

## 5. Backlog candidato, da priorizzare dopo l'approvazione

| Candidata | Dipendenza | Perché vale la pena |
|---|---|---|
| Routine settimanale facoltativa | Fase 1 | Dà contesto senza introdurre serie punitive. |
| Diario di crescita | Fase 2 | Rende visibile il valore della relazione. |
| Nuove cartoline e decorazioni | Fase 3 | Riutilizza album e collezione esistenti. |
| Sfide cooperative locali | Fase 4 | Aggiunge varietà senza dipendere da un social network. |
| Condivisione opt-in | Fase 5 | Aiuta la diffusione senza profilazione forzata. |

Non sono promesse di release: il contenuto entra solo dopo approvazione di regola, asset, testi, persistenza e test.

## 6. Misurazione e qualità

### Indicatori da definire prima del lancio

- attivazione: primo gesto di cura completato;
- retention consentita e aggregata a 1, 7 e 30 giorni;
- successo della prima sessione e uso delle guide;
- tasso di errori, sessioni senza crash e tempo di caricamento;
- conflitti di sync e perdita di progressi (obiettivo: zero dati persi);
- accessibilità: aree touch, movimento ridotto, lettura e chiusura delle overlay.

Non usare metriche di engagement come scopo in sé: una sessione più lunga non è automaticamente un successo.

### QA minima per ogni incremento

1. test unitari delle regole pure e deterministici;
2. test di migrazione, sync, deduplicazione e isolamento dei profili;
3. test di integrazione del backend;
4. probe browser su telefono verticale, orizzontale e desktop;
5. build di produzione e verifica degli asset;
6. controllo accessibilità e privacy;
7. backup del salvataggio prima di una migrazione.

## 7. Rollout consigliato

1. Approvare la visione e la Fase 0;
2. Realizzare una sola Fase alla volta, con una PR e un QA documentato;
3. Pubblicare con feature flag e rollback;
4. Raccogliere feedback sugli incrementi realmente usati;
5. Solo dopo, ampliare contenuto e community.

L'obiettivo finale è un prodotto completo e professionale: cura, crescita, relazione, memoria, personalizzazione e community si sostengono a vicenda, senza sacrificare privacy, accessibilità o tranquillità d'uso.
