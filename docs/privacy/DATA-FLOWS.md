# Flussi dei dati AI

Data: 2026-12-23. Le informazioni sui provider sono quelle configurate nel codice; condizioni commerciali e tecniche non verificate restano segnate come tali.

| Flusso | Dati | Finalità | Conservazione e subfornitori |
|---|---|---|---|
| Motore locale o integrato | Messaggio, profilo, ricordi e stato di gioco | Risposta e gioco locale | Restano sul dispositivo o nel DB locale secondo il profilo |
| Ollama o custom loopback | Messaggio e contesto locale necessario | Inferenza sul computer | Destinazione locale; nessun consenso Internet richiesto |
| Provider online con consenso | Messaggio corrente minimizzato, personaggio e stato minimo, suggerimenti delle offerte validate | Generare una risposta | Provider scelto; tempi di conservazione e subfornitori da verificare presso ciascuno |
| Duck.ai manuale con consenso | Solo messaggio corrente minimizzato e istruzioni limitate | Handoff manuale nel browser | Servizio esterno Duck.ai; nessuna cronologia, ID o nome dell'umano nel link |
| Banner nella chat | Messaggio minimizzato solo dopo attivazione; nessun invio al solo apertura del banner | Attivazione da parte di un adulto, scelta locale o revoca dalla pagina chat | Esito salvato come configurazione AI; il banner non contiene chat o ricordi |
| Configurazione AI | Provider, endpoint, versione informativa, timestamp e attestazione adulta | Dimostrare il consenso e applicarlo | File server oppure `localStorage` della demo; nessun testo chat nel record privacy |

## Provider esterni possibili

- Pool gratuito: OVHcloud e Kilo Gateway, secondo la rotazione configurata; la regione europea OVH è un'indicazione del codice e dell'interfaccia, non una verifica contrattuale.
- Gemini e Groq: solo se scelti, configurati e autorizzati; nella demo richiedono configurazione server perché le chiavi non sono accettate.
- Custom remoto: solo con consenso esplicito per quell'endpoint.

Non sono presenti analytics o tracciamento cross-site introdotti da questo flusso. Non si affermano DPA, garanzia di cancellazione o elenco completo dei subfornitori senza prove aggiornate.

## Regole di minimizzazione

Non entrano nel payload online `profileId`, `ownerName`, `facts`, `topics` o `turns`. Il nome dell'umano presente nel messaggio viene sostituito; email, URL e numeri evidenti vengono rimossi o fanno usare il motore locale. Nome, ID, ricordi e storico restano sul dispositivo.
