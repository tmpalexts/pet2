# QA sprite PET2

Controllati **281** fotogrammi con alpha soggetto ≥ 64. Errori: **0**; warning da revisione: **9**.

I pixel con alpha 1–63 sono registrati separatamente: spesso sono residui di chroma-key, non parti del peluche. I fogli di contatto sono in `contact-sheets/`; il dettaglio è in `sprite-qa.json`.

## Sequenza `spazzolatura`

Sono stati aggiunti sei frame, due per ciascuna specie, compositando una spazzola generata AI sulle pose esistenti. I sei WebP originali di `pulizia`/`groom` restano invariati. Il modo autonomo `groom` alterna la nuova sequenza con cadenza di 1000 ms; `sip` conserva le pose originali e le regole temporali e di movimento di `groom`. Riquadri, ancoraggi e scale derivano dalle pose corrispondenti.

I bbox del report usano alpha ≥ 64; il bbox alpha completo è registrato separatamente nel JSON. La revisione visiva mirata dei sei compositi finali e il confronto dei pixel visibili hanno verificato che la spazzola non copre occhi, naso o bocca e che i pixel del peluche fuori dalla spazzola restano invariati. La QA browser per Nina, Buddy e Cookie ha invece verificato animazione, meter, persistenza/reload e offerte chat, con aumento del pelo da 78 a 100 in entrambi i percorsi. Questi controlli mirati non equivalgono a una revisione completa di tutte le sequenze. I nove warning bordo preesistenti restano segnalati sotto, senza padding o ricodifica degli asset originali.

## Asset Nascondino e Riporto aggiuntivi: 15

Nove immagini complete (tre per pet), base e front layer del tunnel fotografico e quattro asset di Riporto (stella e tre peluche) sono controllati senza assegnare loro riquadri delle pose.

| Asset | Dimensioni | Alpha bbox |
|---|---|---|
| `client/src/assets/nascondino/nina-start.webp` | 1200×505 | [23, 8, 1155, 481] |
| `client/src/assets/nascondino/nina-middle.webp` | 1200×505 | [23, 8, 1155, 481] |
| `client/src/assets/nascondino/nina-end.webp` | 1200×505 | [23, 8, 1155, 481] |
| `client/src/assets/nascondino/buddy-start.webp` | 1200×505 | [23, 8, 1155, 481] |
| `client/src/assets/nascondino/buddy-middle.webp` | 1200×505 | [23, 8, 1155, 481] |
| `client/src/assets/nascondino/buddy-end.webp` | 1200×505 | [23, 8, 1155, 481] |
| `client/src/assets/nascondino/cookie-start.webp` | 1200×505 | [23, 8, 1155, 481] |
| `client/src/assets/nascondino/cookie-middle.webp` | 1200×505 | [23, 8, 1155, 481] |
| `client/src/assets/nascondino/cookie-end.webp` | 1200×505 | [23, 8, 1155, 481] |
| `client/src/assets/oggetti/tunnel-3-uscite.webp` | 1200×505 | [23, 8, 1155, 481] |
| `client/src/assets/oggetti/tunnel-3-uscite-fronte.webp` | 1200×505 | [23, 8, 1155, 481] |
| `client/src/assets/oggetti/stella-riporto.webp` | 320×320 | [10, 12, 300, 296] |
| `client/src/assets/oggetti/nina-riporto.webp` | 300×373 | [1, 0, 299, 373] |
| `client/src/assets/oggetti/buddy-riporto.webp` | 300×366 | [0, 0, 300, 366] |
| `client/src/assets/oggetti/cookie-riporto.webp` | 400×480 | [83, 1, 233, 478] |

La colonna `Alpha bbox` usa i pixel con alpha ≥ 64. Per i tunnel la maschera alpha completa ha bbox `[20, 6, 1160, 484]`; le coordinate e le dimensioni sono registrate anche nel JSON.

## Errori

- Nessuno.


## Warning da revisione visiva

- Bordo: ./assets/frames3/affamata-0.webp: il soggetto tocca il bordo del WebP
- Bordo: ./assets/frames3/amore-0.webp: il soggetto tocca il bordo del WebP
- Bordo: ./assets/frames3/arrabbiata-0.webp: il soggetto tocca il bordo del WebP
- Bordo: ./assets/frames-pro/atterra-0.webp: il soggetto tocca il bordo del WebP
- Bordo: ./assets/coniglio/arrabbiata-1.webp: il soggetto tocca il bordo del WebP
- Bordo: ./assets/frames-pro/gioco-bow-dx.webp: il soggetto tocca il bordo del WebP
- Bordo: ./assets/frames-pro/gioco-bow.webp: il soggetto tocca il bordo del WebP
- Bordo: ./assets/frames3/spaventata-0.webp: il soggetto tocca il bordo del WebP
- Bordo: ./assets/frames3/triste-0.webp: il soggetto tocca il bordo del WebP

## Revisione manuale dei warning preesistenti

La revisione documentata dei nove warning preesistenti resta valida per i file elencati: il controllo automatico segnala il contatto con il bordo del WebP originale, non un ritaglio aggiuntivo del canvas. Le fotografie non sono state rigenerate per nascondere questi warning.

| File | Esito della revisione |
|---|---|
| `frames3/affamata-0.webp` | Eccezione documentata: orecchie e zampe toccano il bordo originale; riquadro completo, nessun pixel solido oltre il box. |
| `frames3/amore-0.webp` | Eccezione documentata: coda e bordo inferiore segue la posa originale; nessun ritaglio nel box. |
| `frames3/arrabbiata-0.webp` | Eccezione documentata: coda e zampa sono a filo del file; il box contiene i pixel solidi. |
| `frames3/spaventata-0.webp` | Eccezione documentata: coda e orecchie segue il crop fotografico; nessun overflow del box. |
| `frames3/triste-0.webp` | Eccezione documentata: coda e bordo destro segue la posa; nessun overflow del box. |
| `frames-pro/atterra-0.webp` | Eccezione documentata: coda e zampe a filo del WebP; il rendering non aggiunge taglio. |
| `frames-pro/gioco-bow.webp` | Eccezione documentata: coda e zampa anteriore segue la posa di gioco; box completo. |
| `frames-pro/gioco-bow-dx.webp` | Eccezione documentata: versione speculare con gli stessi limiti del file originale; box completo. |
| `coniglio/arrabbiata-1.webp` | Eccezione documentata: orecchie, zampe e coda toccano il bordo originale; nessun overflow del box. |

Gli originali restano invariati. `--strict` è attivo e restituisce exit 0 con questi nove warning documentati; il controllo non li nasconde. Per gli asset Nascondino/Riporto nuovi il dettaglio è nella sezione iniziale e nel JSON aggiornato.

## Linea dei piedi dentro le clip

`footOffset` è la distanza fra il bordo inferiore dei pixel visibili e l’ancoraggio del riquadro; zero è ideale.

| Personaggio / clip | Fotogrammi | Escursione piedi | Escursione altezza | Da rivedere |
|---|---:|---:|---:|---|
| buddy / bat | 2 | 2 px | 19 px | no |
| buddy / eat | 2 | 4 px | 83 px | no |
| buddy / furtiva | 8 | 1 px | 2 px | no |
| buddy / groom | 2 | 2 px | 58 px | no |
| buddy / idle | 4 | 0 px | 7 px | no |
| buddy / impasta | 2 | 1 px | 22 px | no |
| buddy / look | 2 | 0 px | 1 px | no |
| buddy / nanna | 12 | 2 px | 155 px | no |
| buddy / pancia | 3 | 0 px | 7 px | no |
| buddy / penzola | 4 | 0 px | 2 px | no |
| buddy / roll | 2 | 0 px | 16 px | no |
| buddy / rosicchia | 4 | 0 px | 5 px | no |
| buddy / run | 4 | 2 px | 28 px | no |
| buddy / salto | 5 | 3 px | 30 px | no |
| buddy / spazzolatura | 2 | 2 px | 9 px | no |
| buddy / stretch | 2 | 0 px | 0 px | no |
| buddy / walk | 8 | 2 px | 27 px | no |
| cookie / arrabbiata | 2 | 1 px | 156 px | no |
| cookie / bat | 2 | 0 px | 1 px | no |
| cookie / eat | 2 | 1 px | 1 px | no |
| cookie / furtiva | 8 | 0 px | 3 px | no |
| cookie / groom | 2 | 0 px | 0 px | no |
| cookie / idle | 4 | 1 px | 1 px | no |
| cookie / impasta | 2 | 1 px | 22 px | no |
| cookie / look | 2 | 0 px | 0 px | no |
| cookie / nanna | 11 | 2 px | 158 px | no |
| cookie / pancia | 3 | 1 px | 33 px | no |
| cookie / penzola | 4 | 0 px | 0 px | no |
| cookie / roll | 2 | 0 px | 48 px | no |
| cookie / run | 4 | 0 px | 113 px | no |
| cookie / salto | 5 | 1 px | 1 px | no |
| cookie / spazzolatura | 2 | 0 px | 0 px | no |
| cookie / stalk | 2 | 1 px | 35 px | no |
| cookie / stretch | 2 | 1 px | 70 px | no |
| cookie / walk | 8 | 2 px | 75 px | no |
| nina / agguato | 2 | 0 px | 8 px | no |
| nina / cammina | 8 | 1 px | 7 px | no |
| nina / corre | 4 | 0 px | 22 px | no |
| nina / eat | 2 | 0 px | 7 px | no |
| nina / furtiva | 8 | 0 px | 4 px | no |
| nina / gioco | 2 | 0 px | 0 px | no |
| nina / idle | 8 | 1 px | 19 px | no |
| nina / impasta | 3 | 0 px | 17 px | no |
| nina / jump | 7 | 1 px | 168 px | no |
| nina / nanna | 12 | 1 px | 149 px | no |
| nina / pancia | 3 | 3 px | 36 px | no |
| nina / penzola | 4 | 1 px | 15 px | no |
| nina / pulizia | 2 | 1 px | 55 px | no |
| nina / purr | 2 | 1 px | 1 px | no |
| nina / roll2 | 2 | 1 px | 14 px | no |
| nina / rotola | 2 | 1 px | 14 px | no |
| nina / sbadiglio | 2 | 0 px | 4 px | no |
| nina / spazzolatura | 2 | 1 px | 0 px | no |
| nina / walk | 8 | 5 px | 80 px | no |
| nina / zampata | 2 | 0 px | 3 px | no |

## Fogli di contatto

- [`sheets/buddy-amore.png`](contact-sheets/buddy-amore.png)
- [`sheets/buddy-arrabbiata.png`](contact-sheets/buddy-arrabbiata.png)
- [`sheets/buddy-bagno.png`](contact-sheets/buddy-bagno.png)
- [`sheets/buddy-bark.png`](contact-sheets/buddy-bark.png)
- [`sheets/buddy-bat.png`](contact-sheets/buddy-bat.png)
- [`sheets/buddy-buddy.png`](contact-sheets/buddy-buddy.png)
- [`sheets/buddy-coda.png`](contact-sheets/buddy-coda.png)
- [`sheets/buddy-drowsy.png`](contact-sheets/buddy-drowsy.png)
- [`sheets/buddy-eat.png`](contact-sheets/buddy-eat.png)
- [`sheets/buddy-furtiva.png`](contact-sheets/buddy-furtiva.png)
- [`sheets/buddy-groom.png`](contact-sheets/buddy-groom.png)
- [`sheets/buddy-happy.png`](contact-sheets/buddy-happy.png)
- [`sheets/buddy-idle.png`](contact-sheets/buddy-idle.png)
- [`sheets/buddy-impasta.png`](contact-sheets/buddy-impasta.png)
- [`sheets/buddy-invito.png`](contact-sheets/buddy-invito.png)
- [`sheets/buddy-leap.png`](contact-sheets/buddy-leap.png)
- [`sheets/buddy-look.png`](contact-sheets/buddy-look.png)
- [`sheets/buddy-malato.png`](contact-sheets/buddy-malato.png)
- [`sheets/buddy-nanna.png`](contact-sheets/buddy-nanna.png)
- [`sheets/buddy-noia.png`](contact-sheets/buddy-noia.png)
- [`sheets/buddy-pancia.png`](contact-sheets/buddy-pancia.png)
- [`sheets/buddy-penzola.png`](contact-sheets/buddy-penzola.png)
- [`sheets/buddy-pillola.png`](contact-sheets/buddy-pillola.png)
- [`sheets/buddy-rest.png`](contact-sheets/buddy-rest.png)
- [`sheets/buddy-roll.png`](contact-sheets/buddy-roll.png)
- [`sheets/buddy-rosicchia.png`](contact-sheets/buddy-rosicchia.png)
- [`sheets/buddy-run.png`](contact-sheets/buddy-run.png)
- [`sheets/buddy-salto.png`](contact-sheets/buddy-salto.png)
- [`sheets/buddy-spaventata.png`](contact-sheets/buddy-spaventata.png)
- [`sheets/buddy-spazzolatura.png`](contact-sheets/buddy-spazzolatura.png)
- [`sheets/buddy-stalk.png`](contact-sheets/buddy-stalk.png)
- [`sheets/buddy-stordito.png`](contact-sheets/buddy-stordito.png)
- [`sheets/buddy-stretch.png`](contact-sheets/buddy-stretch.png)
- [`sheets/buddy-tira.png`](contact-sheets/buddy-tira.png)
- [`sheets/buddy-triste.png`](contact-sheets/buddy-triste.png)
- [`sheets/buddy-visita.png`](contact-sheets/buddy-visita.png)
- [`sheets/buddy-walk.png`](contact-sheets/buddy-walk.png)
- [`sheets/buddy-yawn.png`](contact-sheets/buddy-yawn.png)
- [`sheets/cookie-amore.png`](contact-sheets/cookie-amore.png)
- [`sheets/cookie-arrabbiata.png`](contact-sheets/cookie-arrabbiata.png)
- [`sheets/cookie-bagno.png`](contact-sheets/cookie-bagno.png)
- [`sheets/cookie-bark.png`](contact-sheets/cookie-bark.png)
- [`sheets/cookie-bat.png`](contact-sheets/cookie-bat.png)
- [`sheets/cookie-coda.png`](contact-sheets/cookie-coda.png)
- [`sheets/cookie-coniglio.png`](contact-sheets/cookie-coniglio.png)
- [`sheets/cookie-eat.png`](contact-sheets/cookie-eat.png)
- [`sheets/cookie-fame.png`](contact-sheets/cookie-fame.png)
- [`sheets/cookie-furtiva.png`](contact-sheets/cookie-furtiva.png)
- [`sheets/cookie-groom.png`](contact-sheets/cookie-groom.png)
- [`sheets/cookie-happy.png`](contact-sheets/cookie-happy.png)
- [`sheets/cookie-idle.png`](contact-sheets/cookie-idle.png)
- [`sheets/cookie-impasta.png`](contact-sheets/cookie-impasta.png)
- [`sheets/cookie-invito.png`](contact-sheets/cookie-invito.png)
- [`sheets/cookie-leap.png`](contact-sheets/cookie-leap.png)
- [`sheets/cookie-look.png`](contact-sheets/cookie-look.png)
- [`sheets/cookie-malato.png`](contact-sheets/cookie-malato.png)
- [`sheets/cookie-nanna.png`](contact-sheets/cookie-nanna.png)
- [`sheets/cookie-noia.png`](contact-sheets/cookie-noia.png)
- [`sheets/cookie-pancia.png`](contact-sheets/cookie-pancia.png)
- [`sheets/cookie-penzola.png`](contact-sheets/cookie-penzola.png)
- [`sheets/cookie-pillola.png`](contact-sheets/cookie-pillola.png)
- [`sheets/cookie-rest.png`](contact-sheets/cookie-rest.png)
- [`sheets/cookie-roll.png`](contact-sheets/cookie-roll.png)
- [`sheets/cookie-run.png`](contact-sheets/cookie-run.png)
- [`sheets/cookie-salto.png`](contact-sheets/cookie-salto.png)
- [`sheets/cookie-sonnolenta.png`](contact-sheets/cookie-sonnolenta.png)
- [`sheets/cookie-spaventata.png`](contact-sheets/cookie-spaventata.png)
- [`sheets/cookie-spazzolatura.png`](contact-sheets/cookie-spazzolatura.png)
- [`sheets/cookie-stalk.png`](contact-sheets/cookie-stalk.png)
- [`sheets/cookie-stordito.png`](contact-sheets/cookie-stordito.png)
- [`sheets/cookie-stretch.png`](contact-sheets/cookie-stretch.png)
- [`sheets/cookie-tira.png`](contact-sheets/cookie-tira.png)
- [`sheets/cookie-triste.png`](contact-sheets/cookie-triste.png)
- [`sheets/cookie-visita.png`](contact-sheets/cookie-visita.png)
- [`sheets/cookie-walk.png`](contact-sheets/cookie-walk.png)
- [`sheets/cookie-yawn.png`](contact-sheets/cookie-yawn.png)
- [`sheets/nina-affamata.png`](contact-sheets/nina-affamata.png)
- [`sheets/nina-agguato.png`](contact-sheets/nina-agguato.png)
- [`sheets/nina-amore.png`](contact-sheets/nina-amore.png)
- [`sheets/nina-arrabbiata.png`](contact-sheets/nina-arrabbiata.png)
- [`sheets/nina-atterra.png`](contact-sheets/nina-atterra.png)
- [`sheets/nina-bagno.png`](contact-sheets/nina-bagno.png)
- [`sheets/nina-cammina.png`](contact-sheets/nina-cammina.png)
- [`sheets/nina-coda.png`](contact-sheets/nina-coda.png)
- [`sheets/nina-corre.png`](contact-sheets/nina-corre.png)
- [`sheets/nina-cuddle.png`](contact-sheets/nina-cuddle.png)
- [`sheets/nina-eat.png`](contact-sheets/nina-eat.png)
- [`sheets/nina-furtiva.png`](contact-sheets/nina-furtiva.png)
- [`sheets/nina-gioco.png`](contact-sheets/nina-gioco.png)
- [`sheets/nina-idle.png`](contact-sheets/nina-idle.png)
- [`sheets/nina-impasta.png`](contact-sheets/nina-impasta.png)
- [`sheets/nina-jump.png`](contact-sheets/nina-jump.png)
- [`sheets/nina-malato.png`](contact-sheets/nina-malato.png)
- [`sheets/nina-nanna.png`](contact-sheets/nina-nanna.png)
- [`sheets/nina-noia.png`](contact-sheets/nina-noia.png)
- [`sheets/nina-pancia.png`](contact-sheets/nina-pancia.png)
- [`sheets/nina-pappa.png`](contact-sheets/nina-pappa.png)
- [`sheets/nina-penzola.png`](contact-sheets/nina-penzola.png)
- [`sheets/nina-pillola.png`](contact-sheets/nina-pillola.png)
- [`sheets/nina-pulizia.png`](contact-sheets/nina-pulizia.png)
- [`sheets/nina-purr.png`](contact-sheets/nina-purr.png)
- [`sheets/nina-roll2.png`](contact-sheets/nina-roll2.png)
- [`sheets/nina-rotola.png`](contact-sheets/nina-rotola.png)
- [`sheets/nina-salto.png`](contact-sheets/nina-salto.png)
- [`sheets/nina-sbadiglio.png`](contact-sheets/nina-sbadiglio.png)
- [`sheets/nina-spaventata.png`](contact-sheets/nina-spaventata.png)
- [`sheets/nina-spazzolatura.png`](contact-sheets/nina-spazzolatura.png)
- [`sheets/nina-stira.png`](contact-sheets/nina-stira.png)
- [`sheets/nina-stordito.png`](contact-sheets/nina-stordito.png)
- [`sheets/nina-stretch2.png`](contact-sheets/nina-stretch2.png)
- [`sheets/nina-tira.png`](contact-sheets/nina-tira.png)
- [`sheets/nina-triste.png`](contact-sheets/nina-triste.png)
- [`sheets/nina-visita.png`](contact-sheets/nina-visita.png)
- [`sheets/nina-volo.png`](contact-sheets/nina-volo.png)
- [`sheets/nina-walk.png`](contact-sheets/nina-walk.png)
- [`sheets/nina-zampata.png`](contact-sheets/nina-zampata.png)
