# Piano 2027: stato di attuazione

Questo registro distingue le modifiche effettive dal piano iniziale. Non certifica la prontezza commerciale. La fonte dei dati e dei comportamenti è il codice; verifiche su dispositivi fisici e utenti non sono state eseguite.

## Realizzato e verificato automaticamente
- Consenso prima della chat esterna, AI gratuita proposta per default, fallback locale e revoca: test unitari e browser, senza verifica contrattuale dei provider. Le note e gli argomenti prodotti dal modello remoto non vengono salvati: si usano quelli ricavati localmente; le azioni restano limitate a una lista.
- Primo incontro non modale: scelta personaggio e nome, carezza e Pallina, con prove browser a 320, 390 e 1280 pixel; non testato su dispositivi fisici.
- Suggerimento giornaliero facoltativo e rito di visita interrompibile; eventi del rito legati a coccola e arrivo effettivi, non al solo clic.
- Diario con eventi di gioco, modifica ed eliminazione di momenti e copie delle cartoline, esportazione volontaria JSON per personaggio e cartolina PNG locale; l'export non contiene chat, non è un backup e può contenere nomi e testi nel diario.
- Backup versionato della demo browser, senza configurazione AI o consenso; ripristino validato con rollback best effort. Non copre il database SQLite né sincronizzazione tra dispositivi.
- Privacy e consenso visibili in chat, banner compatto e revoca. Test automatici non sostituiscono una valutazione legale.
- Obiettivo di stanza completabile anche senza generare danni. Pastiglia gratuita, niente debito, penalità o riposo obbligatorio; i vecchi riposi vengono chiusi al caricamento e le sync obsolete non li riaprono; i vecchi debiti vengono annullati e i punti ripristinati entro il massimo storico documentato. Verificati unit test, Actions condivise e browser demo.
- Revisione visiva dei nove sprite che toccano i bordi: conservati gli originali, senza fingere di ricostruire parti mancanti.
- Build demo temporanea e pubblicazione con ripristino in caso di errore: testati input incompleto e interruzione durante la sostituzione.
- Benchmark locale ripetibile (`npm run measure:demo`): Chromium headless, server locale non compresso, 390×844: 154 richieste locali, circa 6,98 MB trasferiti alla prima scena, 1,19 s fino ai comandi, mediana frame 16,7 ms; nessun archivio sorgenti richiesto. Misura indicativa, non prova su dispositivi fisici o rete reale. Decode sprite duplicati ora condivisi; non è stato dimostrato un calo del trasferimento.
- Le vittorie ripetute in un gioco influenzano lievemente la scelta di un comportamento autonomo compatibile; bisogni, disponibilità e antiripetizione restano attivi. Nel diario si possono spiegare e azzerare le abitudini di gioco, senza cancellare ricordi o premi; il reset resiste a sync vecchie nei test. Le vecchie preferenze senza conteggi non attivano il comportamento.

## Ancora da realizzare o approfondire
- Continuare il bilanciamento di malattia e ritorno con prove di gioco: cure gratuite e rimozione del riposo obbligatorio non dimostrano da sole che l’esperienza sia soddisfacente.
- Testare modifica ed eliminazione dei ricordi anche su dispositivi reali e su installazioni multi-scheda concorrenti; copie esportate e backup esterni non possono essere cancellati dal gioco. La memoria chat è un archivio separato.
- Espandere e bilanciare il carattere osservabile: la tendenza derivata dalle vittorie è limitata a un moltiplicatore su azioni compatibili, non un sistema di personalità completo; serve valutazione con persone reali.
- AI: il contratto già usa risposta e azioni consentite, ma la validazione di un campo emozione dedicato, i limiti economici e l’affidabilità di produzione non sono completi; i filtri e il fallback non costituiscono una certificazione.
- Scomposizione graduale di App, motore, impostazioni e azioni server; riduzione dei 6,98 MB iniziali misurati, analisi memoria e caricamento progressivo degli asset. Le misure disponibili sono solo su browser emulato locale.
- Accessibilità completa, verifica dei flussi su telefoni fisici, ricerca con utenti e misure D1/D7/D30 solo con adeguate basi privacy. Nessuna metrica di prodotto reale è stata raccolta.
- Distribuzione opzionale con account e sincronizzazione: non implementate. Test su conflitti, cancellazione e backup devono precedere il rilascio.
- Diritti commerciali, licenza PolyForm Noncommercial, diritti di immagini/suoni, condizioni dei provider e conformità per minori: richiedono verifica e autorizzazioni esterne, non risolvibili con modifiche al codice.
