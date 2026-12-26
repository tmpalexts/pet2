# Safety dei minori e moderazione AI

Data: 2026-12-23. Lo stato delle regole è descritto senza presumere conformità a GDPR, COPPA o altre normative.

## Pipeline attuale

1. Input normalizzato e validato dalle azioni.
2. Crisi e messaggi di autolesionismo ricevono una risposta protettiva locale con invito a un adulto di fiducia e ai numeri di emergenza previsti dal gioco.
3. Contenuti sessuali, violenze e contatti o dati personali evidenti non vengono inviati ai provider esterni.
4. Il provider esterno viene chiamato solo con consenso valido; il payload è minimizzato.
5. `shared/chatSafety.ts` reconoce dieci categorie locali: crisi, abuso, minacce, incontri/segretezza, prompt injection, bullismo, spacciarsi per altri, contenuti sessuali, sfruttamento e disagio. Le risposte curate restano sul dispositivo.
6. La risposta online passa dai filtri testuali esistenti, dal filtro `isUnsafeChatOutput` e dalla validazione delle azioni strutturate; una risposta non sicura viene sostituita da quella locale.
7. Le offerte di gioco derivano solo dall'allowlist `CHAT_OFFERS`; il testo dell'AI non diventa un comando.

## Test esistenti

- `ai-default`: crisi e fallback senza rete.
- `plain-words`: contenuti sessuali, violenza e risposte ambigue; nessun testo ambiguo viene lasciato in chat.
- `ai-privacy`: dati personali e contatti, consenso, revoca, minimizzazione e limiti del payload.
- `ai-safety`: dieci categorie, negazioni legittime, privacy e sostituzione degli output non sicuri.
- `chat-offers`: azioni e offerte limitate al catalogo.
- `ai-fallback`: output vuoto o malformato, timeout, errori e rate limit.

## Limiti da completare

La classificazione è mirata, non un sistema universale di moderazione. Le dieci categorie hanno regressioni locali, ma non equivalgono a una revisione umana di tutte le formulazioni possibili o a una certificazione di sicurezza per minori. Restano da verificare il contesto dei provider, la conservazione e i subfornitori, oltre a una revisione professionale della base per il trattamento dei dati dei minori prima di una pubblicazione mirata a loro.
