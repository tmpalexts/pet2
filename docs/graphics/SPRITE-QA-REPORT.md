# QA sprite PET2

Controllati **278** fotogrammi con alpha soggetto ≥ 64. Errori: **0**; warning da revisione: **9**.

I pixel con alpha 1–63 sono registrati separatamente: spesso sono residui di chroma-key, non parti del peluche. I fogli di contatto sono in [`contact-sheets/`](contact-sheets/); il dettaglio è in [`sprite-qa.json`](sprite-qa.json).

## Errori

- Nessuno.


## Warning da revisione visiva

Revisione del 26 dicembre 2026 sui nove file segnalati. Il controllo automático non trova pixel solidi fuori dai riquadri `RAW_BOXES`: gli avvisi segnalano un contatto con il bordo del WebP originale, non un ritaglio aggiuntivo del canvas. Le fotografie non sono state rigenerate o ritagliate perché non sono disponibili sorgenti ad alta risoluzione per restaurare eventuale anatomia mancante.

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

Gli originali restano invariati. `--strict` non viene attivo fino a quando non si dispone di una fonte ad alta risoluzione e di una nuova revisione visiva; il controllo CI continua a segnalare questi nove warning invece di nasconderli.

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
| nina / walk | 8 | 5 px | 80 px | no |
| nina / zampata | 2 | 0 px | 3 px | no |

## Fogli di contatto

- [`contact-sheets/buddy-amore.png`](contact-sheets/buddy-amore.png)
- [`contact-sheets/buddy-arrabbiata.png`](contact-sheets/buddy-arrabbiata.png)
- [`contact-sheets/buddy-bagno.png`](contact-sheets/buddy-bagno.png)
- [`contact-sheets/buddy-bark.png`](contact-sheets/buddy-bark.png)
- [`contact-sheets/buddy-bat.png`](contact-sheets/buddy-bat.png)
- [`contact-sheets/buddy-buddy.png`](contact-sheets/buddy-buddy.png)
- [`contact-sheets/buddy-coda.png`](contact-sheets/buddy-coda.png)
- [`contact-sheets/buddy-drowsy.png`](contact-sheets/buddy-drowsy.png)
- [`contact-sheets/buddy-eat.png`](contact-sheets/buddy-eat.png)
- [`contact-sheets/buddy-furtiva.png`](contact-sheets/buddy-furtiva.png)
- [`contact-sheets/buddy-groom.png`](contact-sheets/buddy-groom.png)
- [`contact-sheets/buddy-happy.png`](contact-sheets/buddy-happy.png)
- [`contact-sheets/buddy-idle.png`](contact-sheets/buddy-idle.png)
- [`contact-sheets/buddy-impasta.png`](contact-sheets/buddy-impasta.png)
- [`contact-sheets/buddy-invito.png`](contact-sheets/buddy-invito.png)
- [`contact-sheets/buddy-leap.png`](contact-sheets/buddy-leap.png)
- [`contact-sheets/buddy-look.png`](contact-sheets/buddy-look.png)
- [`contact-sheets/buddy-malato.png`](contact-sheets/buddy-malato.png)
- [`contact-sheets/buddy-nanna.png`](contact-sheets/buddy-nanna.png)
- [`contact-sheets/buddy-nascondi.png`](contact-sheets/buddy-nascondi.png)
- [`contact-sheets/buddy-noia.png`](contact-sheets/buddy-noia.png)
- [`contact-sheets/buddy-pancia.png`](contact-sheets/buddy-pancia.png)
- [`contact-sheets/buddy-penzola.png`](contact-sheets/buddy-penzola.png)
- [`contact-sheets/buddy-pillola.png`](contact-sheets/buddy-pillola.png)
- [`contact-sheets/buddy-rest.png`](contact-sheets/buddy-rest.png)
- [`contact-sheets/buddy-roll.png`](contact-sheets/buddy-roll.png)
- [`contact-sheets/buddy-rosicchia.png`](contact-sheets/buddy-rosicchia.png)
- [`contact-sheets/buddy-run.png`](contact-sheets/buddy-run.png)
- [`contact-sheets/buddy-salto.png`](contact-sheets/buddy-salto.png)
- [`contact-sheets/buddy-spaventata.png`](contact-sheets/buddy-spaventata.png)
- [`contact-sheets/buddy-stalk.png`](contact-sheets/buddy-stalk.png)
- [`contact-sheets/buddy-stordito.png`](contact-sheets/buddy-stordito.png)
- [`contact-sheets/buddy-stretch.png`](contact-sheets/buddy-stretch.png)
- [`contact-sheets/buddy-tira.png`](contact-sheets/buddy-tira.png)
- [`contact-sheets/buddy-triste.png`](contact-sheets/buddy-triste.png)
- [`contact-sheets/buddy-visita.png`](contact-sheets/buddy-visita.png)
- [`contact-sheets/buddy-walk.png`](contact-sheets/buddy-walk.png)
- [`contact-sheets/buddy-yawn.png`](contact-sheets/buddy-yawn.png)
- [`contact-sheets/cookie-amore.png`](contact-sheets/cookie-amore.png)
- [`contact-sheets/cookie-arrabbiata.png`](contact-sheets/cookie-arrabbiata.png)
- [`contact-sheets/cookie-bagno.png`](contact-sheets/cookie-bagno.png)
- [`contact-sheets/cookie-bark.png`](contact-sheets/cookie-bark.png)
- [`contact-sheets/cookie-bat.png`](contact-sheets/cookie-bat.png)
- [`contact-sheets/cookie-coda.png`](contact-sheets/cookie-coda.png)
- [`contact-sheets/cookie-coniglio.png`](contact-sheets/cookie-coniglio.png)
- [`contact-sheets/cookie-eat.png`](contact-sheets/cookie-eat.png)
- [`contact-sheets/cookie-fame.png`](contact-sheets/cookie-fame.png)
- [`contact-sheets/cookie-furtiva.png`](contact-sheets/cookie-furtiva.png)
- [`contact-sheets/cookie-groom.png`](contact-sheets/cookie-groom.png)
- [`contact-sheets/cookie-happy.png`](contact-sheets/cookie-happy.png)
- [`contact-sheets/cookie-idle.png`](contact-sheets/cookie-idle.png)
- [`contact-sheets/cookie-impasta.png`](contact-sheets/cookie-impasta.png)
- [`contact-sheets/cookie-invito.png`](contact-sheets/cookie-invito.png)
- [`contact-sheets/cookie-leap.png`](contact-sheets/cookie-leap.png)
- [`contact-sheets/cookie-look.png`](contact-sheets/cookie-look.png)
- [`contact-sheets/cookie-malato.png`](contact-sheets/cookie-malato.png)
- [`contact-sheets/cookie-nanna.png`](contact-sheets/cookie-nanna.png)
- [`contact-sheets/cookie-nascondi.png`](contact-sheets/cookie-nascondi.png)
- [`contact-sheets/cookie-noia.png`](contact-sheets/cookie-noia.png)
- [`contact-sheets/cookie-pancia.png`](contact-sheets/cookie-pancia.png)
- [`contact-sheets/cookie-penzola.png`](contact-sheets/cookie-penzola.png)
- [`contact-sheets/cookie-pillola.png`](contact-sheets/cookie-pillola.png)
- [`contact-sheets/cookie-rest.png`](contact-sheets/cookie-rest.png)
- [`contact-sheets/cookie-roll.png`](contact-sheets/cookie-roll.png)
- [`contact-sheets/cookie-run.png`](contact-sheets/cookie-run.png)
- [`contact-sheets/cookie-salto.png`](contact-sheets/cookie-salto.png)
- [`contact-sheets/cookie-sonnolenta.png`](contact-sheets/cookie-sonnolenta.png)
- [`contact-sheets/cookie-spaventata.png`](contact-sheets/cookie-spaventata.png)
- [`contact-sheets/cookie-stalk.png`](contact-sheets/cookie-stalk.png)
- [`contact-sheets/cookie-stordito.png`](contact-sheets/cookie-stordito.png)
- [`contact-sheets/cookie-stretch.png`](contact-sheets/cookie-stretch.png)
- [`contact-sheets/cookie-tira.png`](contact-sheets/cookie-tira.png)
- [`contact-sheets/cookie-triste.png`](contact-sheets/cookie-triste.png)
- [`contact-sheets/cookie-visita.png`](contact-sheets/cookie-visita.png)
- [`contact-sheets/cookie-walk.png`](contact-sheets/cookie-walk.png)
- [`contact-sheets/cookie-yawn.png`](contact-sheets/cookie-yawn.png)
- [`contact-sheets/nina-affamata.png`](contact-sheets/nina-affamata.png)
- [`contact-sheets/nina-agguato.png`](contact-sheets/nina-agguato.png)
- [`contact-sheets/nina-amore.png`](contact-sheets/nina-amore.png)
- [`contact-sheets/nina-arrabbiata.png`](contact-sheets/nina-arrabbiata.png)
- [`contact-sheets/nina-atterra.png`](contact-sheets/nina-atterra.png)
- [`contact-sheets/nina-bagno.png`](contact-sheets/nina-bagno.png)
- [`contact-sheets/nina-cammina.png`](contact-sheets/nina-cammina.png)
- [`contact-sheets/nina-coda.png`](contact-sheets/nina-coda.png)
- [`contact-sheets/nina-corre.png`](contact-sheets/nina-corre.png)
- [`contact-sheets/nina-cuddle.png`](contact-sheets/nina-cuddle.png)
- [`contact-sheets/nina-eat.png`](contact-sheets/nina-eat.png)
- [`contact-sheets/nina-furtiva.png`](contact-sheets/nina-furtiva.png)
- [`contact-sheets/nina-gioco.png`](contact-sheets/nina-gioco.png)
- [`contact-sheets/nina-idle.png`](contact-sheets/nina-idle.png)
- [`contact-sheets/nina-impasta.png`](contact-sheets/nina-impasta.png)
- [`contact-sheets/nina-jump.png`](contact-sheets/nina-jump.png)
- [`contact-sheets/nina-malato.png`](contact-sheets/nina-malato.png)
- [`contact-sheets/nina-nanna.png`](contact-sheets/nina-nanna.png)
- [`contact-sheets/nina-nascondi.png`](contact-sheets/nina-nascondi.png)
- [`contact-sheets/nina-noia.png`](contact-sheets/nina-noia.png)
- [`contact-sheets/nina-pancia.png`](contact-sheets/nina-pancia.png)
- [`contact-sheets/nina-pappa.png`](contact-sheets/nina-pappa.png)
- [`contact-sheets/nina-penzola.png`](contact-sheets/nina-penzola.png)
- [`contact-sheets/nina-pillola.png`](contact-sheets/nina-pillola.png)
- [`contact-sheets/nina-pulizia.png`](contact-sheets/nina-pulizia.png)
- [`contact-sheets/nina-purr.png`](contact-sheets/nina-purr.png)
- [`contact-sheets/nina-roll2.png`](contact-sheets/nina-roll2.png)
- [`contact-sheets/nina-rotola.png`](contact-sheets/nina-rotola.png)
- [`contact-sheets/nina-salto.png`](contact-sheets/nina-salto.png)
- [`contact-sheets/nina-sbadiglio.png`](contact-sheets/nina-sbadiglio.png)
- [`contact-sheets/nina-spaventata.png`](contact-sheets/nina-spaventata.png)
- [`contact-sheets/nina-stira.png`](contact-sheets/nina-stira.png)
- [`contact-sheets/nina-stordito.png`](contact-sheets/nina-stordito.png)
- [`contact-sheets/nina-stretch2.png`](contact-sheets/nina-stretch2.png)
- [`contact-sheets/nina-tira.png`](contact-sheets/nina-tira.png)
- [`contact-sheets/nina-triste.png`](contact-sheets/nina-triste.png)
- [`contact-sheets/nina-visita.png`](contact-sheets/nina-visita.png)
- [`contact-sheets/nina-volo.png`](contact-sheets/nina-volo.png)
- [`contact-sheets/nina-walk.png`](contact-sheets/nina-walk.png)
- [`contact-sheets/nina-zampata.png`](contact-sheets/nina-zampata.png)
