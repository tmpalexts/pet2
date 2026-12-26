# Architettura AI di PET2

Data della revisione: 2026-12-23. Documento tecnico, non una certificazione legale o di sicurezza.

## Componenti e confini

- `server/ai-settings.ts`: wrapper Node. Fornisce il file privato `ai-settings.json` e le chiavi enterprise lette dall'environment solo sul server.
- `server/ai-settings-core.ts`: manager multiprovider condiviso. Contiene il gate privacy, i provider, timeout, retry limitati, abort e normalizzazione degli errori, ma nessun path, file system o environment del server.
- `server/local-inference.ts` e `server/local-inference-core.ts`: adattatore Node e motore chat condiviso. Il motore locale resta disponibile anche quando il provider esterno è bloccato.
- `client/src/demo/browserAi.ts`: demo browser con store `localStorage`, environment vuoto e `allowApiKeys: false`.
- `ChatProvider.complete(ChatRequestDto)`: interfaccia tipizzata per il personaggio; non esiste un secondo sistema parallelo per i provider.

La preferenza predefinita resta `free` (AI gratuita online senza chiave). Senza un consenso valido il provider effettivo è `offline`; la preferenza online non viene cancellata e può essere riattivata con un nuovo consenso. Il banner `ChatAiConsentBanner` permette di attivare la chat gratuita, scegliere «Resta locale» o revocare direttamente nella pagina chat; le opzioni avanzate restano in Impostazioni e Duck.ai usa lo stesso gate.

## Flusso di una richiesta

1. Le azioni HTTP validano i parametri con Zod e costruiscono un DTO tipizzato.
2. Il motore locale valuta crisi, contenuti delicati e dati personali evidenti prima della rete.
3. Il manager rilegge la configurazione privacy salvata e autorizza soltanto provider ed endpoint consentiti.
4. Prima di ogni `fetch` vengono controllati URL, provider, consenso, versione dell'informativa e conferma adulta. Il pool gratuito usa soltanto i suoi endpoint configurati.
5. Timeout e `AbortController` limitano le chiamate; la revoca annulla le richieste attive registrate, inclusa l'elenco modelli.
6. La risposta viene controllata prima del rendering: testo pulito, allowlist delle azioni e validazione dello schema. In caso di errore o risposta non valida viene usato il motore locale.

## Minimizzazione online

Il prompt online non eredita `system`, `ownerName`, `facts`, `topics`, `profileId` o `turns`. Vengono inviati il messaggio corrente sanitizzato e un contesto minimo del personaggio e dello stato di gioco. Nome, ID profilo, ricordi e storico restano sul dispositivo. Anche i campi del personaggio personalizzati passano per la sanification.

Il link manuale Duck.ai è disabilitato senza consenso esterno attivo e non include nome, ID, ricordi o cronologia; il messaggio corrente è minimizzato.

## Provider locali

Ollama e custom su loopback sono classificati come destinazione locale e non richiedono il consenso per Internet. Un endpoint remoto custom richiede il consenso. La classificazione locale non autorizza indirizzi pubblici o domini arbitrari.

## Segreti e build

Le chiavi enterprise non sono ammesse nella demo e non vengono persistite in `localStorage`; una eventuale chiave legacy viene rimossa all'avvio quando lo storage è disponibile. Il bundle demo è stato controllato dopo `build:demo`: non contiene nomi delle variabili enterprise, override endpoint, `process.env`, `node:fs`, `node:path` o `local-data`.

## Verifiche e limiti

I test mirati coprono consenso mancante o incompleto, revoca, abort in-flight, endpoint, minimizzazione, fallback, provider locale e dieci categorie di sicurezza. La verifica del 2026-12-23 include typecheck, suite unit/integration, build e audit Chromium della demo con richieste esterne simulate: attivazione dal banner, scelta locale, revoca con abort e Duck.ai disabilitato senza consenso. Restano da verificare le condizioni di conservazione e i subfornitori dei provider, nonché una revisione legale della base per il consenso dei minori.
