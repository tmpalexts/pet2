# Specifiche sprite — Lotto 2

Le fotografie esistenti sono conservate. Questa scheda registra gli interventi richiesti dal piano senza dichiararli completati: non sono disponibili sorgenti ad alta risoluzione e una rigenerazione AI non garantirebbe la continuità di identità, pelliccia, occhi, orecchie e proporzioni.

## Priorità e specifiche

1. **`pasto/buddy-sazio` e `pasto/*`** — confrontare risoluzione, luce, pelliccia e ciotola con `nina-sazio` (183×246) e con le pose normali. Specifiche per una futura fonte originale: stesso angolo, stessa scala del corpo, ciotola ferma, nessuna deformazione del muso; non interpolare o generare una nuova posa senza approvazione dell'inventario.
2. **Cookie: `noia`, `malato`, `triste`, `sonnolenta`** — le orecchie devono essere più lunghe del solito ma con coerenza con `coniglio-foto` e con le altre pose. Specifiche: lunghezza e angolo misurati sul fotogramma, nessuna deformazione del cranio, stessa palette bianco/marrone.
3. **`coniglio/walk-5`, `walk-6`, `walk-7`** — verificare che le differenze siano un vero passo e non due copie quasi identiche. Specifiche: alternanza delle zampe, stessa altezza del corpo, nessun slittamento del piede.
4. **`frames2/cammina-*`** — aumentare la leggibilità del movimento delle zampe senza cambiare la cadenza già testata. Specifiche: fasi di contatto, fasi di spinta, ancoraggio sui piedi, nessuna variazione di scala tra i frame.
5. **Nove warning bordo** — vedere `SPRITE-QA-REPORT.md`; sono eccezioni documentate, non autorizzano una ricostruzione inventata.

## Regole per una futura sostituzione

- conservare l'originale in `sprite-src-originali/` e registrarne hash, fonte, licenza e modifiche in `ASSET-PROVENANCE-REGISTER.md`;
- mantenere dimensioni, ancoraggio (`RAW_AX`), ritaglio (`RAW_BOXES`) e scala (`RAW_SCALE_K`) coerenti;
- rieseguire `controlla-sprite.py` e la contact sheet, poi il QA browser dei contatti nei giochi;
- non usare `--strict` finché warning o tagli reali non sono risolti;
- non sostituire asset solo per nascondere un warning.

## Aggiornamento `spazzolatura`

Sono stati aggiunti sei nuovi compositi, due per specie, con una spazzola generata AI sulle pose esistenti. Non sostituiscono i WebP originali di `pulizia`/`groom` e non modificano i nove asset con warning bordo. Riquadri, ancoraggi e scale sono coordinati con le pose di origine; provenienza e licenze della spazzola restano da verificare.

Stato: **specifiche originali consegnate; nuova sequenza `spazzolatura` aggiunta come composito e revisionata visivamente in modo mirato**. La QA browser finale per Nina, Buddy e Cookie è superata; i test automatici e questa revisione non vengono dichiarati una revisione completa di tutte le sequenze.
