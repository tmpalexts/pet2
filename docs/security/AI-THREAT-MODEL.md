# Threat model AI

Data: 2026-12-23.

| Threat | Controllo | Resto residuo |
|---|---|---|
| Invio di chat senza consenso | Gate fail-closed nel manager prima di ogni fetch; fallback locale | Un caller con accesso alla configurazione locale può modificarla, ma non può eludere il gate senza una nuova attestazione valida |
| Consenso scaduto o revocato | Versione informativa, timestamp, provider ed endpoint nel record; revoca e abort delle richieste attive | La revoca non può annullare una risposta già ricevuta; blocca le successive e annulla quelle in corso quando possibile |
| Endpoint arbitrario o SSRF | Allowlist provider e pool, confine di percorso, controlli URL e redirect error | DNS, rete locale custom e politiche dei provider richiedono revisione operativa |
| Nome, ID, contatti o storico nel payload | Prompt online separato e minimizzazione del messaggio e dei campi del personaggio | Il rilevamento regex non è una garanzia assoluta per ogni dato personale |
| Chiave enterprise nel client | Wrapper Node separato, demo `allowApiKeys: false`, scrub della chiave legacy | Verificare ogni nuova build e ogni nuovo import del wrapper |
| Prompt injection o azioni arbitrarie | Filtri condivisi per dieci categorie locali, output puliti, action allowlist e offerte dal catalogo | Un modello può comunque produrre testo inappropriato; serve moderazione indipendente continua e revisione umana |
| Risposta malformata, timeout o rate limit | Fallback deterministico, retry limitati e messaggi onesti | La disponibilità dei provider esterni non è garantita |
| Dati locali del profilo | Store separati per profilo e cancellazione/reset esistenti | Non sono stati eseguiti audit forensi o verifiche legali della cancellazione |

Non sono stati aggiunti analytics, pubblicità o profilazione. Le condizioni dei provider su conservazione, DPA e subfornitori non sono state verificate e non vanno dedotte da questo documento.
