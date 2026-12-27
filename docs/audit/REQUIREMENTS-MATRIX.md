# Matrice dei requisiti PET2

> Audit iniziale, non una certificazione funzionale o legale. Questo documento è la traccia di perimetro concordata prima delle implementazioni; lo stato va aggiornato con le prove eseguite, non con affermazioni presunte.

## Riferimento e regole della sessione

- Repository: `tmpalexts/pet2`; ramo fissato: `arena/fc3c3e29-pet2`; commit iniziale di questo audit: `a31548fba7a55b8d37b9c60e802998ca61a1d9bd`.
- `origin/main` letto alla refresh: `5701ac7d16d1fa28806b6d1c4dbc7f5bcd9ad2d2` (merge PR #22). Non si riscrive la storia e non si riapre una PR unita.
- Perimetro scelto dall'utente: **Tutto**, comprensivo del riepilogo e degli allegati. Le quattro fonti Markdown e le tre immagini sono l’inventario del perimetro, non approvazioni automatiche.
- Vincoli espliciti: commit separati, una PR sul ramo corrente, nessun altro ramo in questa sessione; preferenza AI online gratuita conservata, ma ogni invio esterno bloccato finché un adulto non autorizza; salvataggi, asset, licenze/attribuzioni, test e veridicità da preservare.
- D1 è trattato come risposta operativa del vincolo privacy: la preferenza `free` resta, il gate consenso resta obbligatorio. **D2–D5 restano aperte** e non vengono decise da questo audit.
- Legenda: **GIÀ PRESENTE** = evidenza nel codice/documenti; **PARZIALE** = esiste una base ma manca una prova o una parte; **MANCANTE** = non trovato nel tree; **BLOCCATO** = richiede una decisione, un dispositivo, una revisione umana o dati reali; **NON APPLICABILE** = motiva perché non si applica.

## Fonti esaminate

| Codice | Fonte | Uso nell'audit |
|---|---|---|
| S1 | `/tmp/arena-coding-uploads/ANALISI-PROFESSIONALE-PET2-25-12-2026.md` | Giocabilità, grafica, UX, fasi e criteri di quality assurance |
| S2 | `/tmp/arena-coding-uploads/PET2-PIANO-ESECUTIVO-AGENTE-v2.md` | Lotti prioritari, quattro difetti, D1–D5 e criteri di chiusura |
| S3 | `/tmp/arena-coding-uploads/PET2-PIANO-ESECUTIVO-AGENTE.md` | Requisiti integrali: IP, privacy, PWA, white-label, ricerca, commerciale, release |
| S4 | `/tmp/arena-coding-uploads/piano-completo-miglioramento-pet2.md` | Personaggi, giochi, autonomia, progressione, asset, dati e accettazione |
| A1 | `/tmp/arena-coding-uploads/nina_striscia_mangia.png` | Riferimento visivo Nina: annusa, mangia, soddisfatta; identità bianco/nero, occhi e muso da confrontare con gli asset |
| A2 | `/tmp/arena-coding-uploads/buddy_striscia_mangia.png` | Riferimento visivo Buddy: identità golden, collare rosso/medaglietta e gesto della pappa |
| A3 | `/tmp/arena-coding-uploads/coniglio_striscia_mangia.png` | Riferimento visivo Cookie: bianco/marrone, orecchie, carota e postura da confrontare |

Le immagini sono state osservate solo come allegati di riferimento. Non equivalgono a una licenza, a una prova di titolarità o all'approvazione di una sostituzione degli asset. Le sorgenti e i metadati di provenienza vanno aggiunti al registro prima di qualsiasi utilizzo nuovo.

## Matrice requirement → evidenza → stato

| ID | Requisito / voce delle fonti | Evidenza sul commit iniziale | Stato | Prossima azione o limite |
|---|---|---|---|---|
| R01 | Repository GitHub pubblico, cronologia conservata, nessun rewrite | Repository e history presenti; PR #1–#22 risultano unite | GIÀ PRESENTE | Non riscrivere, non fare force-push |
| R02 | Branch corrente e commit separati, una PR per lotto | Ramo `arena/fc3c3e29-pet2`; PR #22 unita, nessuna PR aperta al controllo | GIÀ PRESENTE | Usare solo questo ramo e aprirne una nuova PR per il lotto |
| R03 | Audit iniziale e fotografia dello stato | `docs/audit/BASELINE.md` esiste, ma si riferisce a commit più vecchi | PARZIALE | Aggiornare la fotografia con commit e test di questa sessione |
| R04 | Typecheck, unit, integration, build, build:demo | Baseline storica: tutti exit 0; unit 523 asserzioni superate | PARZIALE | Eseguire nuovamente i comandi sul commit finale; non ereditare l’esito come prova nuova |
| R05 | CI Ubuntu/Windows e dipendenza riproducibile | Workflow e lockfile presenti; `npm ci` storico ha avuto un problema di rete nel sandbox | PARZIALE | Osservare CI remota; non dichiarare installabilità universale |
| R06 | Vulnerabilità dipendenze e SBOM | `sbom/pet2.cdx.json` presente; baseline segnala `zod` e `tar` | PARZIALE | Rieseguire audit; aggiornamento solo con test/build e senza force |
| R07 | Profili familiari separati e isolamento | SQLite, repository/migrazioni e test di integrazione presenti | GIÀ PRESENTE | Mantenere i test di isolamento e backup |
| R08 | Salvataggi vecchi, migrazioni e nessuna perdita | Parsing tollerante e merge presente; nuovi campi devono restare opzionali | PARZIALE | Testare ogni nuova migrazione con fixture vecchio/corrotto/futuro |
| R09 | Demo browser senza server | `browserBackend.ts` e build demo presenti | GIÀ PRESENTE | Verificare build e offline dopo le modifiche client |
| R10 | Album dei ricordi per profilo | Modulo e UI presenti, ma le cartoline dipendono dalle sole 48 voci residue | PARZIALE | Difetto S2 §3.2: traguardi permanenti, migrazione e sync |
| R11 | Deduplicazione degli eventi reali | `eventId` è controllato sulle entry dell'album | PARZIALE | Un `eventId` evicted può essere riapplicato: serve un registro durevole |
| R12 | obiettivi facoltativi, senza scadenze punitive | `dailyGoals.ts`, UI e test presenti | PARZIALE | Difetto S2 §3.1: gioco chiuso, nome leggibile e gioco salvato |
| R13 | Decorazioni/personalizzazione senza vantaggi di gioco | Collezione e selezione presenti; sblocchi calcolati dai goal salvati | PARZIALE | Difetto S2 §3.3: contatore/permanenza e isolamento per personaggio |
| R14 | Record di gioco per profilo e personaggio | Record salvati per profilo; chiave attuale non distingue il personaggio | PARZIALE | Aggiungere dimensione personaggio/migrazione senza sovrascrivere i record |
| R15 | Sync non cancella dati già salvati | `mergeWorldForSync` unisce album/goal, poi applica limiti | PARZIALE | Testare unione e limiti; conservare traguardi/contatori |
| R16 | Esporta/importa profilo, versione e validazione | Funzioni di backup/integration presenti; flusso export/import completo non verificato | PARZIALE | Verificare che export non includa chiavi o dati di altri profili |
| R17 | Cancellazione memoria chat senza cancellare progressi | Separazione `brainJson`/stato e controlli di reset presenti | PARZIALE | Testare cancellazione e preservazione dei premi |
| R18 | AI online gratuita predefinita, senza chiave/account/pagamento | `DEFAULT_AI_PROVIDER=free`, preset e fallback presenti | GIÀ PRESENTE | Conservare questa preferenza; non cambiare in offline come default |
| R19 | Nessun messaggio esterno senza autorizzazione adulto | Gate privacy, consenso, revoca e abort presenti nei moduli e test | GIÀ PRESENTE | README deve essere coerente; non interpretare la preferenza come consenso |
| R20 | Fallback automatico al motore locale | Provider rotation, timeout e fallback presenti e testati | GIÀ PRESENTE | Rieseguire test dopo modifiche AI |
| R21 | Minimizzazione e nessun ID/nome/storico non necessario | Payload online e test di minimizzazione presenti | GIÀ PRESENTE | Non estendere il payload senza nuovo consenso/documentazione |
| R22 | Revoca immediata e annullamento richieste in corso | Gate, AbortController e test presenti | GIÀ PRESENTE | Verificare anche elenco modelli e Duck.ai |
| R23 | Moderazione input/output indipendente dal provider | Filtri, risposte curate, allowlist e test presenti | PARZIALE | Coprire tutte le categorie e casi malformed/timeout richiesti in S3 |
| R24 | Allowlist delle azioni chat e validazione parametri | Allowlist e DTO presenti | GIÀ PRESENTE | Non consentire azioni arbitrarie dall'AI |
| R25 | Nessun segreto nel client, bundle o log | Demo `allowApiKeys:false`, scrub chiave legacy e documenti presenti | GIÀ PRESENTE | Rieseguire scansione dopo build |
| R26 | Nessun analytics invasivo/profilazione/testi chat | Nessun sistema analytics trovato | GIÀ PRESENTE | Metriche future solo locali, minimizzate e volontarie |
| R27 | Tre personaggi con identità visiva e comportamentale | Nina, Buddy, Cookie e asset/profili presenti | GIÀ PRESENTE | Non trasformare in varianti generiche |
| R28 | Stanza illustrata e peluche fotografici | Asset, stanza verticale/panoramica e engine presenti | GIÀ PRESENTE | Non cambiare stile senza inventory/approvazione |
| R29 | Cura, bisogni, movimento e interazioni dirette | Engine, azioni, test e scene presenti | GIÀ PRESENTE | Non riscrivere il motore senza necessità dimostrata |
| R30 | Assenze non punitive, niente morte/serie/perdita premi | Regole di comfort e test presenti; bilanciamento malattia resta da decidere | PARZIALE | D2 aperta: non cambiare pastiglia/penalità/blocchi |
| R31 | Nove giochi selezionabili per personaggio | Catalogo 10 ID; 9 compatibili per personaggio; `bagno` automatico | GIÀ PRESENTE | Non confondere ID totali con giochi disponibili |
| R32 | Tre difficoltà e record per livello | Tranquillo/Normale/Svelto presente; stelle attuali non distinte per difficoltà | PARZIALE | Leggere stelle esistenti come Normale; aggiungere test e migrazione |
| R33 | Tutorial visivo breve, saltabile e accessibile | Mini tutorial e guide presenti; primo minuto/onboarding completo non verificato | PARZIALE | Verificare ogni gioco e aggiungere solo ciò che manca |
| R34 | QA di tutti i giochi/personaggi/difficoltà | Test puri ampi; nessuna tabella completa browser/dispositivi | PARZIALE | Creare `docs/audit/GAME-QA.md`; niente nuovi giochi prima |
| R35 | Difficoltà calibrata e Svelto sempre vincibile | Parametri puri presenti; collaudo manuale/calibrazione non completato | BLOCCATO | Serve QA reale e dati di gioco, non valori inventati |
| R36 | Onboarding dopo nome/personaggio, gioco guidato e ricompensa | Elementi singoli presenti; percorso completo non verificato | PARZIALE | Provare con browser e profili temporanei |
| R37 | Personalità autonome, anti-ripetizione e cooldown | `autonomy.ts`, mente e behavior presenti | PARZIALE | Verificare la differenza osservabile e l'assenza di interruzioni degli input |
| R38 | Ciclo giorno/sera/notte e atmosfera | `AmbientCycle` e test presenti | GIÀ PRESENTE | Verificare movimento ridotto e varianti visive |
| R39 | Menu giochi leggibile e non copre il peluche | Pannelli esistenti; leggibilità/responsive da verificare | PARZIALE | Screenshot 390×844, 844×390, 1440×900 |
| R40 | Testo ricordi almeno 12–13 px e target touch | UI attuale usa testi piccoli in alcuni pannelli; accessibility parziale | PARZIALE | Modifica solo dopo audit visivo; verifica touch 44–48 px |
| R41 | Scala peluche, panche, hitbox e giochi | `scale.ts`, geometria e test presenti; proposta S2 non applicata | PARZIALE | Non cambiare senza test `scale-room` e QA visivo |
| R42 | Ombre/tinta/occlusione e coerente luce | Base presente; intervento S2 non verificato come completo | PARZIALE | Confronto mattina/sera/notte, senza alterare colori identitari |
| R43 | Inventario sprite e QA automatico | 276 import con riquadro, 275 frame, 15 asset aggiuntivi, 0 errori, 9 warning, 113 sheet; registri aggiornati | PARZIALE | Rieseguire `controlla-sprite.py --strict`; warning preesistenti da rivedere |
| R44 | QA visivo completo delle sequenze | Contact sheet aggiornati; Nascondino/Riporto verificati in scena per i tre pet; altre sequenze non revisionate uno-per-uno | PARZIALE | Non estendere la prova a tutte le sequenze o ai dispositivi reali |
| R45 | Allegati A1–A3: confronto pappa e identità | Tre strisce osservate; nessuna modifica agli asset | PARZIALE | Registrare fonte/licenza e confrontare con asset esistenti; nessuna sostituzione automatica |
| R46 | Buddy riposo neutro e sequenza non involontaria | Asset `rest-0`, `drowsy`, `idle`, `look`; proposta S4 non applicata | PARZIALE | Confronto visivo prima di scegliere posa; test sequenza |
| R47 | PWA manifest, icone maskable e service worker | Nessun manifest/service worker trovato nella baseline | MANCANTE | Lotto separato; verificare percorso `/pet2/` e cache privata |
| R48 | Avvio offline dopo primo caricamento e chat locale | Motore locale presente; offline PWA non validato | BLOCCATO | Serve implementazione PWA e prova browser/dispositivo |
| R49 | Accessibilità: tastiera, focus, label, contrasto, reduced motion | ARIA/controlli parziali e alcune regole reduced motion | PARZIALE | Nessuna certificazione WCAG; test con screen reader non eseguiti |
| R50 | Audio/mute/autoplay/fallback e crediti | Asset audio e CREDITS presenti | PARZIALE | Provare policy browser, file mancanti e senza audio |
| R51 | Prestazioni: loop, delta time, cache, memoria | Engine e test presenti; metriche device non complete | PARZIALE | Misurare `window.__ninaPerf()` e memory senza inventare valori |
| R52 | White-label con schema versionato, default e brand demo | Nessun sistema di configurazione validato trovato | BLOCCATO da D5 | Non avviare prima della decisione del proprietario |
| R53 | Registro titolarità e catena diritti | `IP-OWNERSHIP-REGISTER.md` presente, dichiarativo/non provata | PARZIALE | Revisione legale; D3 attribuzione aperta |
| R54 | Registro provenienza asset e licenze | `ASSET-PROVENANCE-REGISTER.md` presente per 783 file, inclusi i 15 derivativi Nascondino/Riporto | PARZIALE | Verificare licenze e provenienza dei sorgenti derivativi |
| R55 | SBOM/licenze dipendenze e documenti commerciali | SBOM e alcuni documenti presenti | PARZIALE | Verificare contenuto/lockfile corrente; non classificare licenze senza fonti |
| R56 | Licenza pubblica e diritti | PolyForm Noncommercial 1.0.0 presente | GIÀ PRESENTE / BLOCCATO per i cambi | Non cambiare licenza/titolarità senza approvazione legale |
| R57 | Opzioni commerciali e due diligence | Documenti parziali presenti; nessun diritto promesso | BLOCCATO | Revisione legale e decisione D5 |
| R58 | README IT coerente con stato reale/privacy | README presente ma contiene frase storica “senza domande” | PARZIALE | Correggere in un commit documentale separato |
| R59 | README inglese revisionato, landing, one-pager IT/EN, video | Non trovati nel tree corrente | MANCANTE / BLOCCATO | Serve revisione umana e diritti; non inventare contenuti/metriche |
| R60 | Metriche privacy-friendly locali/esportabili | Non implementate; nessuna metrica reale da pubblicare | MANCANTE | Definire solo dopo privacy/consenso; nessun ID/testo chat |
| R61 | Protocollo e report test con famiglie | Non trovati; nessun test famiglia eseguito | BLOCCATO | Consenso adulto, protocollo e dati reali; agente non contatta nessuno |
| R62 | Dispositivi reali Android/iOS/tablet/desktop | Solo smoke Chromium/emulazione storica | BLOCCATO | Non dichiarare prova su telefoni fisici |
| R63 | Matrice browser/dispositivo e orientamento | Smoke storico desktop/mobile emulato | PARZIALE | Aggiornare con prove reali; Firefox/Safari non provati |
| R64 | Struttura `App.tsx` progressiva, non riscrittura | File molto grande; moduli puri già separati | PARZIALE | Estrarre a piccoli passi con test; non riscrivere tutto |
| R65 | Report finale con commit, modifiche, comandi, dispositivi, rischi e decisioni | Richiesto da S2/S3 | MANCANTE | Preparare `docs/audit/FINAL-IMPLEMENTATION-REPORT.md` al termine |

## Copertura delle sezioni delle fonti

Per evitare che una voce venga scartata silenziosamente, le sezioni sono tracciate così:

| Fonte | Sezioni incluse | Disposizione |
|---|---|---|
| S1 | §§1–3 vincoli/stato; §§4–6 giochi, progressione, personalità, grafica, UX | R27–R46, R30–R45; non applicare proposte grafiche senza QA |
| S1 | §§7–9 architettura, chat, piano operativo | R03–R26, R47–R64; lotto per lotto |
| S1 | §§10–17 QA, test reali, matrice, DoD, report | R43–R49, R61–R65 |
| S2 | §0 regole e metodo; §1 stato; §2 D1–D5 | R01–R06, R18–R26, decisioni aperte |
| S2 | §3 Lotto 1: quattro difetti + vulnerabilità | R10–R15, R04–R06: prima test, poi fix; D2 non incluso |
| S2 | §4 Lotto 2 leggibilità/grafica | R39–R46 |
| S2 | §5 Lotto 3 giocabilità | R32–R37, R50 |
| S2 | §6 Lotto 4 PWA/peso | R47–R51 |
| S2 | §7 Lotto 5 chat/privacy/sicurezza | R18–R26 |
| S2 | §8 Lotto 6 struttura; §9 Lotto 7 diritti; §10 Lotto 8 white-label; §11 Lotto 9 validazione | R52–R65; D3–D5 bloccanti dove indicato |
| S3 | §§0–2 vincoli, prodotto, audit | R01–R18, R27–R33, R64 |
| S3 | §§3–4 IP, licenze, SBOM, AI/privacy/sicurezza | R19–R26, R53–R57 |
| S3 | §§5–8 white-label, PWA, gameplay, grafica | R30–R52 |
| S3 | §§9–12 UX, analytics, commerciale, QA/release | R49–R65 |
| S3 | Appendici A/B e Definition of Done | Tutte le voci restano nel perimetro; lo stato blocca solo le prove mancanti |
| S4 | §§1–3 identità, vincoli e Buddy a riposo | R27–R30, R46 |
| S4 | §§4–7 giochi, nuove idee, autonomia, progressione/diario | R31–R38, R60; nessuna penalità o nuovo gioco prima della QA |
| S4 | §§8–10 UX, sprite, oggetti/icone | R39–R50 |
| S4 | §§11–13 AI, dati, architettura | R18–R26, R07–R17, R64 |
| S4 | §§14–19 test, fasi, non fare, backlog, accettazione | R03–R06, R34–R65 |
| A1–A3 | Strisce `annusa`, `mangia`, `soddisfatto` | R45: riferimento visivo e provenance; non sono requisiti di sostituzione degli asset |

## Evidenze statiche da riprodurre prima del fix

1. `goalDefinitions` sceglie dai preferiti senza conoscere i giochi aperti; all'inizio può chiedere un gioco chiuso. Il nome viene stampato come ID.
2. `memoryAlbum.ts` conserva `slice(-48)` e `memoryCardsFor` deduce gli sbloccati da quelle entry: una cartolina può richiudersi.
3. `progress.ts` controlla `eventId` solo nelle entry residue; dopo eviction la stessa azione può essere applicata di nuovo.
4. `collection.ts` conta i goal completati fra quelli ancora salvati (`MAX_STORED_GOALS=120`), quindi il conteggio può diminuire e include tutti i personaggi.
5. `mergeWorldForSync` concatena e poi tronca album/obiettivi: una sync può perdere elementi già presenti.
6. `gameRecords.ts` salva record per `profileId`, ma `serie`/`serieMax` non hanno il personaggio; va verificato il contratto prima della migrazione.
7. `App.tsx` registra un evento `return` al primo caricamento della mente; serve distinguere il primo avvio da un ritorno reale.

Queste sono constatazioni statiche, non una dichiarazione che ogni scenario sia già riprodotto in browser. Il primo fix seguirà test fallenti.

## Decisioni e limiti espliciti

- **D1 / consenso:** il vincolo utente è già chiaro: preferenza gratuita online sì; invio esterno no finché un adulto non autorizza. La documentazione va allineata senza cambiare il default.
- **D2 / penalità malattia:** aperta. Non rimuovere o modificare costi, punti o blocchi in questo lotto.
- **D3 / attribuzione:** aperta. Non ripristinare o modificare nomi/cognome.
- **D4 / ZIP in Release:** aperta. Non spostare o pubblicare l'archivio.
- **D5 / white-label e dossier commerciale:** aperta; il lavoro commerciale resta documentale/bloccato finché non decide.
- Non si dichiarano GDPR/COPPA, certificazione per minori, titolarità esclusiva, test con famiglie, metriche reali o installabilità store.
- Google Drive non è usato in questa sessione.
