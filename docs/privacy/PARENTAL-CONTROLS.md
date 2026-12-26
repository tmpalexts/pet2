# Controlli parentali e consenso AI

Data: 2026-12-23. Il flusso è un'implementazione tecnica, non una verifica dell'identità dell'adulto o una valutazione legale della base per il trattamento dei dati dei minori.

## Come funziona

1. Nelle Impostazioni AI, oppure nel banner direttamente dentro la chat, l'adulto legge l'informativa con versione `2026-12-23-v1`.
2. Per la chat gratuita o per un provider esterno deve spuntare esplicitamente: «Confermo di essere un adulto, ho letto l'informativa e autorizzo …».
3. Il manager salva provider, endpoint, versione, timestamp e conferma adulta. Senza questo record valido usa il motore locale.
4. Lo stato mostra provider preferito, provider effettivo e consenso attivo. La preferenza gratuita online resta salvata senza rendere il provider disponibile senza consenso.
5. Il pulsante «Resta locale» e la revoca nel banner disattivano il consenso o il provider esterno, annullano le richieste attive registrate e fanno usare il motore locale per i turni successivi.
6. Duck.ai richiede lo stesso consenso esterno attivo: senza di esso il pulsante è disabilitato e il prompt non contiene nome, ID, ricordi o storico.
7. Ollama e custom loopback restano utilizzabili senza consenso esterno; il motore offline è sempre disponibile.

## Controlli disponibili

- lettura dell'informativa e scelta locale o online;
- consenso esplicito e persistito;
- revoca immediata per le nuove richieste e annullamento quando possibile di quelle in corso;
- visione dello stato del motore attivo;
- cancellazione o reset del profilo tramite le funzioni esistenti del gioco.

## Limiti

Non è introdotta una verifica dell'età invasiva. L'attestazione adulta non equivale a una verifica d'identità. L'idoneità del consenso genitoriale, la conservazione dei dati e i diritti delle persone vanno valutati con una revisione professionale prima di una pubblicazione mirata ai minori.
