# Registro titolarità e catena di Provenienza — pet2

Stato: **documento informativo per due diligence, non parere legale**. Aggiornato sulla baseline `012a611`. Le diciture “dichiarato” riportano solo testi del repository; non equivalgono a una verifica del titolare, della capacità giuridica o della catena dei diritti.

## Regole di lettura

- **Fatto documentato**: presenza di un file, di un commit, di una licenza dichiarata o di un URL di fonte.
- **Dichiarazione**: frase di `NOTICE`, README o credito, non provata da un contratto.
- **Non provata**: nessuna prova disponibile nel repository o prova insufficiente.
- La proprietà del repository GitHub, il nome del(account) e la presenza di un copyright non provano da soli titolarità, rappresentanza o validità degli atti.

## Registro per categoria

| Categoria | Creatore/autore noto | Titolare dichiarato | Prova disponibile | Stato | Azione richiesta |
|---|---|---|---|---|---|
| Codice e architettura | Realizzazione dichiarata a `tmpalexts`; contributori Git non equivalgono a titolarità | `NOTICE`: “Tutti i diritti … appartengono a Clelia” | `NOTICE`, `LICENSE`, history Git | Dichiarazione, non verifica legale | Revisione legale di titolarità, rappresentanza e licenze dei contributi |
| Nina, Buddy, Cookie: nomi e caratterizzazione | Non documentato per singolo elemento | Stessa dichiarazione generale di `NOTICE` | README, `NOTICE`, asset e testi | Non provata separatamente | Identificare autore, eventuali collaborazioni e diritti sui personaggi |
| Storie, dialoghi, prompt e testi UI | Non documentato per singolo testo | Dichiarazione generale del progetto | `server/src/personas`, `server/src/prompts`, README | Non provata separatamente | Inventario degli autori e verifica di eventuali fonti third-party |
| Disegni, illustrazioni, sprite, pose e animazioni | Non documentato per singolo file; alcuni sorgenti hanno metadati di generazione | Dichiarazione generale del progetto | `client/src/assets`, `sprite-src*`, ZIP sorgenti, script Python | Provenienza individuale da verificare | Verificare tool, prompt, licenza del servizio e autorizzazioni; conservare sorgenti |
| Sfondi, stanza e oggetti | Non documentato per singolo file | Dichiarazione generale del progetto | `client/src/assets/stanza*`, `oggetti`, `mondo`, `sprite-src-stanza` | Non provata separatamente | Revisione delle sorgenti e delle licenze dei materiali usati |
| Suoni, musiche ed effetti | Autori elencati nel credito audio | Licenze dei singoli autori; progetto non revendica i diritti | `client/src/assets/sounds/CREDITS.md`, `THIRD-PARTY-NOTICES.md` | Documentato per i 50 WAV, da verificare sui link originari | Conservare attribuzioni CC BY e prove delle licenze CC0 |
| Loghi, marchi e materiali promozionali | Non documentato | Dichiarazione generale del progetto | README, immagini docs, icona SVG inline | Non provata separatamente | Verificare nomi, marchi, immagini promozionali e eventuali diritti di immagine |
| Documentazione | Realizzazione dichiarata a `tmpalexts` | Dichiarazione generale del progetto | README, `docs/`, commit | Dichiarazione, non verifica legale | Revisione legale e inventario delle fonti esterne |

## Evidenze da richiedere al proprietario

1. Dichiarazione dell'autore/creatore di ciascuna categoria e dei contributi esterni.
2. Contratti o autorizzazioni per i materiali generati con servizi AI e per le fotografie di riferimento.
3. Prova della rappresentanza e della capacità di concessioni, in particolare se il progetto è attribuito a una persona minorenne.
4. Elenco dei marchi/nomi utilizzati e delle eventuali autorizzazioni.
5. Documentazione delle licenze dei sorgenti e delle modifiche applicati agli asset.

**Nessuna cessione, licenza esclusiva o titolarità esclusiva è proposta qui.** Le opzioni commerciali sono solo un elenco di modelli da valutare con un legale e il titolare.
