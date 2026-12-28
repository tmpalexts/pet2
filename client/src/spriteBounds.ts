// Geometrie pre-calcolate v21 dai WebP originali (misurate offline su alpha solido, zero lavoro a runtime).
// Ogni box [bx, by, bw, bh] racchiude il corpo intero (orecchie, zampe, coda) con il bordo inferiore sui piedi
// e ogni RAW_AX contiene la distanza in pixel sorgente dal bordo sinistro del ritaglio (bx) fino all'asse
// petto/muso della posa. Il canvas disegna con scala isotropa (drawW/drawH solo proporzionali al ritaglio)
// appoggiando l'ancora su (s.x, s.y), cosi' corpo e testa non cambiano taglia ne' slittano fra una clip e l'altra.
// Buddy: riquadri rimisurati dopo il ritaglio rifatto da scripts/ritocca-sprite.py (stessa scala e stessa posizione).

import affamata0 from "./assets/frames3/affamata-0.webp";
import agguato0 from "./assets/frames2/agguato-0.webp";
import agguato3 from "./assets/frames2/agguato-3.webp";
import amore0 from "./assets/frames3/amore-0.webp";
import arrabbiata0 from "./assets/frames3/arrabbiata-0.webp";
import atterraPro from "./assets/frames-pro/atterra-0.webp";
import bAmore0 from "./assets/buddy/amore-0.webp";
import bArrabbiata0 from "./assets/buddy/arrabbiata-0.webp";
import bBark0 from "./assets/buddy/bark-0.webp";
import bBat0 from "./assets/buddy/bat-0.webp";
import bBat1 from "./assets/buddy/bat-1.webp";
import bBuddyFoto from "./assets/buddy/buddy-foto.webp";
import bCoda0 from "./assets/buddy/coda-0.webp";
import bDrowsy0 from "./assets/buddy/drowsy-0.webp";
import bEat0 from "./assets/buddy/eat-0.webp";
import bEat1 from "./assets/buddy/eat-1.webp";
import bGroom0 from "./assets/buddy/groom-0.webp";
import bGroom1 from "./assets/buddy/groom-1.webp";
import bSpazzolatura0 from "./assets/buddy/spazzolatura-0.webp";
import bSpazzolatura1 from "./assets/buddy/spazzolatura-1.webp";
import bHappy0 from "./assets/buddy/happy-0.webp";
import bIdle0 from "./assets/buddy/idle-0.webp";
import bIdle1 from "./assets/buddy/idle-1.webp";
import bIdle2 from "./assets/buddy/idle-2.webp";
import bIdle3 from "./assets/buddy/idle-3.webp";
import bImpasta0 from "./assets/buddy/impasta-0.webp";
import bImpasta1 from "./assets/buddy/impasta-1.webp";
import bInvito0 from "./assets/buddy/invito-0.webp";
import bLeap0 from "./assets/buddy/leap-0.webp";
import bLookL from "./assets/buddy/look-l.webp";
import bLookR from "./assets/buddy/look-r.webp";
import bNanna0 from "./assets/buddy/nanna-0.webp";
import bNanna1 from "./assets/buddy/nanna-1.webp";
import bNanna10 from "./assets/buddy/nanna-10.webp";
import bNanna11 from "./assets/buddy/nanna-11.webp";
import bNanna2 from "./assets/buddy/nanna-2.webp";
import bNanna3 from "./assets/buddy/nanna-3.webp";
import bNanna4 from "./assets/buddy/nanna-4.webp";
import bNanna5 from "./assets/buddy/nanna-5.webp";
import bNanna6 from "./assets/buddy/nanna-6.webp";
import bNanna7 from "./assets/buddy/nanna-7.webp";
import bNanna8 from "./assets/buddy/nanna-8.webp";
import bNanna9 from "./assets/buddy/nanna-9.webp";
import bPenzola0 from "./assets/buddy/penzola-0.webp";
import bPenzola1 from "./assets/buddy/penzola-1.webp";
import bPenzola2 from "./assets/buddy/penzola-2.webp";
import bPenzola3 from "./assets/buddy/penzola-3.webp";
import bRest0 from "./assets/buddy/rest-0.webp";
import bBagno0 from "./assets/buddy/bagno-0.webp";
import bTira0 from "./assets/buddy/tira-0.webp";
import bFurtiva0 from "./assets/buddy/furtiva-0.webp";
import bFurtiva1 from "./assets/buddy/furtiva-1.webp";
import bFurtiva2 from "./assets/buddy/furtiva-2.webp";
import bFurtiva3 from "./assets/buddy/furtiva-3.webp";
import bFurtiva4 from "./assets/buddy/furtiva-4.webp";
import bFurtiva5 from "./assets/buddy/furtiva-5.webp";
import bFurtiva6 from "./assets/buddy/furtiva-6.webp";
import bFurtiva7 from "./assets/buddy/furtiva-7.webp";
import bMalato0 from "./assets/buddy/malato-0.webp";
import bVisita0 from "./assets/buddy/visita-0.webp";
import bStordito0 from "./assets/buddy/stordito-0.webp";
import bNoia0 from "./assets/buddy/noia-0.webp";
import bPillola0 from "./assets/buddy/pillola-0.webp";
import bPancia0 from "./assets/buddy/pancia-0.webp";
import bPancia1 from "./assets/buddy/pancia-1.webp";
import bPancia2 from "./assets/buddy/pancia-2.webp";
import bRoll0 from "./assets/buddy/roll-0.webp";
import bRoll1 from "./assets/buddy/roll-1.webp";
import bRosicchiaOsso0 from "./assets/buddy/rosicchia-osso-0.webp";
import bRosicchiaOsso1 from "./assets/buddy/rosicchia-osso-1.webp";
import bRosicchiaPantofola0 from "./assets/buddy/rosicchia-pantofola-0.webp";
import bRosicchiaPantofola1 from "./assets/buddy/rosicchia-pantofola-1.webp";
import bRun0 from "./assets/buddy/run-0.webp";
import bRun1 from "./assets/buddy/run-1.webp";
import bRun2 from "./assets/buddy/run-2.webp";
import bRun3 from "./assets/buddy/run-3.webp";
import bSalto0 from "./assets/buddy/salto-0.webp";
import bSalto1 from "./assets/buddy/salto-1.webp";
import bSalto2 from "./assets/buddy/salto-2.webp";
import bSalto3 from "./assets/buddy/salto-3.webp";
import bSalto4 from "./assets/buddy/salto-4.webp";
import bSpaventata0 from "./assets/buddy/spaventata-0.webp";
import bStalk1 from "./assets/buddy/stalk-1.webp";
import bStretch0 from "./assets/buddy/stretch-0.webp";
import bStretch1 from "./assets/buddy/stretch-1.webp";
import bTriste0 from "./assets/buddy/triste-0.webp";
import bWalk0 from "./assets/buddy/walk-0.webp";
import bWalk1 from "./assets/buddy/walk-1.webp";
import bWalk2 from "./assets/buddy/walk-2.webp";
import bWalk3 from "./assets/buddy/walk-3.webp";
import bWalk4 from "./assets/buddy/walk-4.webp";
import bWalk5 from "./assets/buddy/walk-5.webp";
import bWalk6 from "./assets/buddy/walk-6.webp";
import bWalk7 from "./assets/buddy/walk-7.webp";
import bYawn0 from "./assets/buddy/yawn-0.webp";
import cAmore0 from "./assets/coniglio/amore-0.webp";
import cArrabbiata0 from "./assets/coniglio/arrabbiata-0.webp";
import cArrabbiata1 from "./assets/coniglio/arrabbiata-1.webp";
import cBark0 from "./assets/coniglio/bark-0.webp";
import cBat0 from "./assets/coniglio/bat-0.webp";
import cBat1 from "./assets/coniglio/bat-1.webp";
import cCoda0 from "./assets/coniglio/coda-0.webp";
import cConiglioFoto from "./assets/coniglio/coniglio-foto.webp";
import cEat0 from "./assets/coniglio/eat-0.webp";
import cEat1 from "./assets/coniglio/eat-1.webp";
import cGroom0 from "./assets/coniglio/groom-0.webp";
import cGroom1 from "./assets/coniglio/groom-1.webp";
import cSpazzolatura0 from "./assets/coniglio/spazzolatura-0.webp";
import cSpazzolatura1 from "./assets/coniglio/spazzolatura-1.webp";
import cHappy0 from "./assets/coniglio/happy-0.webp";
import cIdle0 from "./assets/coniglio/idle-0.webp";
import cIdle1 from "./assets/coniglio/idle-1.webp";
import cIdle2 from "./assets/coniglio/idle-2.webp";
import cIdle3 from "./assets/coniglio/idle-3.webp";
import cImpasta0 from "./assets/coniglio/impasta-0.webp";
import cImpasta1 from "./assets/coniglio/impasta-1.webp";
import cInvito0 from "./assets/coniglio/invito-0.webp";
import cLeap0 from "./assets/coniglio/leap-0.webp";
import cLookL from "./assets/coniglio/look-l.webp";
import cLookR from "./assets/coniglio/look-r.webp";
import cNanna0 from "./assets/coniglio/nanna-0.webp";
import cNanna1 from "./assets/coniglio/nanna-1.webp";
import cNanna10 from "./assets/coniglio/nanna-10.webp";
import cNanna11 from "./assets/coniglio/nanna-11.webp";
import cNanna2 from "./assets/coniglio/nanna-2.webp";
import cNanna3 from "./assets/coniglio/nanna-3.webp";
import cNanna4 from "./assets/coniglio/nanna-4.webp";
import cNanna6 from "./assets/coniglio/nanna-6.webp";
import cNanna7 from "./assets/coniglio/nanna-7.webp";
import cNanna8 from "./assets/coniglio/nanna-8.webp";
import cNanna9 from "./assets/coniglio/nanna-9.webp";
import cPenzola0 from "./assets/coniglio/penzola-0.webp";
import cPenzola1 from "./assets/coniglio/penzola-1.webp";
import cPenzola2 from "./assets/coniglio/penzola-2.webp";
import cPenzola3 from "./assets/coniglio/penzola-3.webp";
import cRest0 from "./assets/coniglio/rest-0.webp";
import cBagno0 from "./assets/coniglio/bagno-0.webp";
import cTira0 from "./assets/coniglio/tira-0.webp";
import cFurtiva0 from "./assets/coniglio/furtiva-0.webp";
import cFurtiva1 from "./assets/coniglio/furtiva-1.webp";
import cFurtiva2 from "./assets/coniglio/furtiva-2.webp";
import cFurtiva3 from "./assets/coniglio/furtiva-3.webp";
import cFurtiva4 from "./assets/coniglio/furtiva-4.webp";
import cFurtiva5 from "./assets/coniglio/furtiva-5.webp";
import cFurtiva6 from "./assets/coniglio/furtiva-6.webp";
import cFurtiva7 from "./assets/coniglio/furtiva-7.webp";
import cMalato0 from "./assets/coniglio/malato-0.webp";
import cVisita0 from "./assets/coniglio/visita-0.webp";
import cStordito0 from "./assets/coniglio/stordito-0.webp";
import cFame0 from "./assets/coniglio/fame-0.webp";
import cNoia0 from "./assets/coniglio/noia-0.webp";
import cPillola0 from "./assets/coniglio/pillola-0.webp";
import cPancia0 from "./assets/coniglio/pancia-0.webp";
import cPancia1 from "./assets/coniglio/pancia-1.webp";
import cPancia2 from "./assets/coniglio/pancia-2.webp";
import cRoll0 from "./assets/coniglio/roll-0.webp";
import cRoll1 from "./assets/coniglio/roll-1.webp";
import cRun0 from "./assets/coniglio/run-0.webp";
import cRun1 from "./assets/coniglio/run-1.webp";
import cRun2 from "./assets/coniglio/run-2.webp";
import cRun3 from "./assets/coniglio/run-3.webp";
import cSalto0 from "./assets/coniglio/salto-0.webp";
import cSalto1 from "./assets/coniglio/salto-1.webp";
import cSalto2 from "./assets/coniglio/salto-2.webp";
import cSalto3 from "./assets/coniglio/salto-3.webp";
import cSalto4 from "./assets/coniglio/salto-4.webp";
import cSonnolenta0 from "./assets/coniglio/sonnolenta-0.webp";
import cSpaventata0 from "./assets/coniglio/spaventata-0.webp";
import cStalk0 from "./assets/coniglio/stalk-0.webp";
import cStalk2 from "./assets/coniglio/stalk-2.webp";
import cStretch0 from "./assets/coniglio/stretch-0.webp";
import cStretch1 from "./assets/coniglio/stretch-1.webp";
import cTriste0 from "./assets/coniglio/triste-0.webp";
import cWalk0 from "./assets/coniglio/walk-0.webp";
import cWalk1 from "./assets/coniglio/walk-1.webp";
import cWalk2 from "./assets/coniglio/walk-2.webp";
import cWalk3 from "./assets/coniglio/walk-3.webp";
import cWalk4 from "./assets/coniglio/walk-4.webp";
import cWalk5 from "./assets/coniglio/walk-5.webp";
import cWalk6 from "./assets/coniglio/walk-6.webp";
import cWalk7 from "./assets/coniglio/walk-7.webp";
import cYawn0 from "./assets/coniglio/yawn-0.webp";
import cammina0 from "./assets/frames2/cammina-0.webp";
import cammina1 from "./assets/frames2/cammina-1.webp";
import cammina2 from "./assets/frames2/cammina-2.webp";
import cammina3 from "./assets/frames2/cammina-3.webp";
import cammina4 from "./assets/frames2/cammina-4.webp";
import cammina5 from "./assets/frames2/cammina-5.webp";
import cammina6 from "./assets/frames2/cammina-6.webp";
import cammina7 from "./assets/frames2/cammina-7.webp";
import corre0 from "./assets/frames2/corre-0.webp";
import corre1 from "./assets/frames2/corre-1.webp";
import corre2 from "./assets/frames2/corre-2.webp";
import corre3 from "./assets/frames2/corre-3.webp";
import cuddle0 from "./assets/frames/cuddle-0.webp";
import eat0 from "./assets/frames/eat-0.webp";
import eat1 from "./assets/frames/eat-1.webp";
import giocoBowDx from "./assets/frames-pro/gioco-bow-dx.webp";
import giocoBowPro from "./assets/frames-pro/gioco-bow.webp";
import gwalk0 from "./assets/frames/walk-0.webp";
import gwalk1 from "./assets/frames/walk-1.webp";
import gwalk2 from "./assets/frames/walk-2.webp";
import gwalk3 from "./assets/frames/walk-3.webp";
import gwalk4 from "./assets/frames/walk-4.webp";
import gwalk5 from "./assets/frames/walk-5.webp";
import gwalk6 from "./assets/frames/walk-6.webp";
import gwalk7 from "./assets/frames/walk-7.webp";
import idle0 from "./assets/frames/idle-0.webp";
import idle1 from "./assets/frames/idle-1.webp";
import idle2 from "./assets/frames/idle-2.webp";
import idle3 from "./assets/frames/idle-3.webp";
import idle4 from "./assets/frames/idle-4.webp";
import idle5 from "./assets/frames/idle-5.webp";
import idle6 from "./assets/frames/idle-6.webp";
import idle7 from "./assets/frames/idle-7.webp";
import impasta0 from "./assets/frames2/impasta-0.webp";
import impasta1 from "./assets/frames2/impasta-1.webp";
import impasta2 from "./assets/frames2/impasta-2.webp";
import jump0 from "./assets/frames/jump-0.webp";
import jump1 from "./assets/frames/jump-1.webp";
import jump2 from "./assets/frames/jump-2.webp";
import jump4 from "./assets/frames/jump-4.webp";
import jump5 from "./assets/frames/jump-5.webp";
import jump6 from "./assets/frames/jump-6.webp";
import jump7 from "./assets/frames/jump-7.webp";
import nanna0 from "./assets/frames2/nanna-0.webp";
import nanna1 from "./assets/frames2/nanna-1.webp";
import nanna10 from "./assets/frames2/nanna-10.webp";
import nanna11 from "./assets/frames2/nanna-11.webp";
import nanna2 from "./assets/frames2/nanna-2.webp";
import nanna3 from "./assets/frames2/nanna-3.webp";
import nanna4 from "./assets/frames2/nanna-4.webp";
import nanna5 from "./assets/frames2/nanna-5.webp";
import nanna6 from "./assets/frames2/nanna-6.webp";
import nanna7 from "./assets/frames2/nanna-7.webp";
import nanna8 from "./assets/frames2/nanna-8.webp";
import nanna9 from "./assets/frames2/nanna-9.webp";
import pappa1 from "./assets/frames2/pappa-1.webp";
import penzola0 from "./assets/frames2/penzola-0.webp";
import penzola1 from "./assets/frames2/penzola-1.webp";
import penzola2 from "./assets/frames2/penzola-2.webp";
import penzola3 from "./assets/frames2/penzola-3.webp";
import pulizia0 from "./assets/frames2/pulizia-0.webp";
import pulizia1 from "./assets/frames2/pulizia-1.webp";
import spazzolatura0 from "./assets/frames2/spazzolatura-0.webp";
import spazzolatura1 from "./assets/frames2/spazzolatura-1.webp";
import purr0 from "./assets/frames/purr-0.webp";
import purr1 from "./assets/frames/purr-1.webp";
import rollB0 from "./assets/frames/roll2-0.webp";
import rollB1 from "./assets/frames/roll2-1.webp";
import bagno0 from "./assets/frames2/bagno-0.webp";
import tira0 from "./assets/frames2/tira-0.webp";
import furtiva0 from "./assets/frames2/furtiva-0.webp";
import furtiva1 from "./assets/frames2/furtiva-1.webp";
import furtiva2 from "./assets/frames2/furtiva-2.webp";
import furtiva3 from "./assets/frames2/furtiva-3.webp";
import furtiva4 from "./assets/frames2/furtiva-4.webp";
import furtiva5 from "./assets/frames2/furtiva-5.webp";
import furtiva6 from "./assets/frames2/furtiva-6.webp";
import furtiva7 from "./assets/frames2/furtiva-7.webp";
import malato0 from "./assets/frames2/malato-0.webp";
import visita0 from "./assets/frames2/visita-0.webp";
import stordito0 from "./assets/frames2/stordito-0.webp";
import noia0 from "./assets/frames2/noia-0.webp";
import coda0 from "./assets/frames2/coda-0.webp";
import pillola0 from "./assets/frames2/pillola-0.webp";
import pancia0 from "./assets/frames2/pancia-0.webp";
import pancia1 from "./assets/frames2/pancia-1.webp";
import pancia2 from "./assets/frames2/pancia-2.webp";
import rotola0 from "./assets/frames2/rotola-0.webp";
import rotola1 from "./assets/frames2/rotola-1.webp";
import salto3 from "./assets/frames2/salto-3.webp";
import sbadiglio0 from "./assets/frames2/sbadiglio-0.webp";
import sbadiglio1 from "./assets/frames2/sbadiglio-1.webp";
import spaventata0 from "./assets/frames3/spaventata-0.webp";
import stanza from "./assets/stanza-nina.webp";
import stira0 from "./assets/frames2/stira-0.webp";
import stretchB1 from "./assets/frames/stretch2-1.webp";
import triste0 from "./assets/frames3/triste-0.webp";
import voloPro from "./assets/frames-pro/volo-0.webp";
import zampata0 from "./assets/frames2/zampata-0.webp";
import zampata1 from "./assets/frames2/zampata-1.webp";

type Box = readonly [number, number, number, number];
const RAW_BOXES: Array<[string, Box]> = [
  [affamata0, [0, 0, 373, 460]],
  [agguato0, [5, 62, 450, 230]],
  [agguato3, [19, 54, 421, 238]],
  [amore0, [0, 0, 379, 460]],
  [arrabbiata0, [0, 0, 507, 460]],
  [atterraPro, [0, 0, 589, 460]],
  [bAmore0, [3, 90, 394, 365]],
  [bArrabbiata0, [4, 96, 393, 360]],
  [bBark0, [3, 37, 394, 418]],
  [bBat0, [10, 2, 379, 453]],
  [bBat1, [4, 23, 392, 431]],
  [bBuddyFoto, [17, 4, 366, 445]],
  [bCoda0, [3, 2, 464, 448]],
  [bDrowsy0, [3, 3, 394, 453]],
  [bEat0, [4, 84, 452, 332]],
  [bEat1, [61, 3, 339, 410]],
  [bGroom0, [3, 12, 394, 439]],
  [bGroom1, [3, 68, 394, 384]],
  [bSpazzolatura0, [3, 20, 394, 432]],
  [bSpazzolatura1, [3, 12, 394, 439]],
  [bHappy0, [4, 75, 388, 379]],
  [bIdle0, [12, 2, 376, 454]],
  [bIdle1, [10, 2, 377, 454]],
  [bIdle2, [10, 4, 378, 452]],
  [bIdle3, [4, 9, 393, 447]],
  [bImpasta0, [5, 76, 390, 380]],
  [bImpasta1, [3, 55, 395, 401]],
  [bInvito0, [23, 15, 354, 438]],
  [bLeap0, [16, 3, 427, 312]],
  [bLookL, [22, 2, 354, 453]],
  [bLookR, [32, 2, 335, 453]],
  [bNanna0, [62, 2, 336, 413]],
  [bNanna1, [3, 3, 453, 413]],
  [bNanna10, [3, 152, 454, 264]],
  [bNanna11, [46, 2, 367, 412]],
  [bNanna2, [52, 3, 355, 412]],
  [bNanna3, [3, 13, 453, 402]],
  [bNanna4, [4, 99, 449, 317]],
  [bNanna5, [5, 157, 451, 258]],
  [bNanna6, [3, 118, 453, 298]],
  [bNanna7, [4, 126, 452, 289]],
  [bNanna8, [4, 148, 453, 268]],
  [bNanna9, [3, 122, 453, 294]],
  [bPenzola0, [58, 10, 442, 546]],
  [bPenzola1, [4, 9, 553, 547]],
  [bPenzola2, [70, 9, 419, 547]],
  [bPenzola3, [42, 9, 475, 547]],
  [bRest0, [3, 118, 453, 218]],
  [bBagno0, [2, 3, 583, 443]],
  [bTira0, [2, 2, 449, 329]],
  [bFurtiva0, [3, 2, 510, 251]],
  [bFurtiva1, [3, 2, 510, 251]],
  [bFurtiva2, [3, 2, 510, 252]],
  [bFurtiva3, [3, 2, 510, 252]],
  [bFurtiva4, [3, 2, 510, 252]],
  [bFurtiva5, [3, 2, 510, 252]],
  [bFurtiva6, [3, 2, 510, 252]],
  [bFurtiva7, [3, 2, 510, 252]],
  [bMalato0, [2, 2, 456, 384]],
  [bVisita0, [3, 2, 372, 454]],
  [bStordito0, [2, 2, 379, 447]],
  [bNoia0, [2, 2, 543, 324]],
  [bPillola0, [2, 2, 421, 411]],
  [bPancia0, [2, 2, 759, 295]],
  [bPancia1, [2, 2, 759, 295]],
  [bPancia2, [2, 2, 759, 295]],
  [bRoll0, [4, 57, 447, 277]],
  [bRoll1, [3, 72, 454, 262]],
  [bRun0, [5, 48, 451, 267]],
  [bRun1, [3, 19, 450, 296]],
  [bRun2, [5, 40, 449, 275]],
  [bRun3, [4, 43, 450, 271]],
  [bSalto0, [32, 3, 394, 313]],
  [bSalto1, [64, 2, 333, 315]],
  [bSalto2, [2, 32, 451, 282]],
  [bSalto3, [54, 2, 350, 314]],
  [bSalto4, [9, 2, 439, 293]],
  [bSpaventata0, [2, 10, 455, 344]],
  [bStalk1, [3, 48, 450, 248]],
  [bRosicchiaOsso0, [9, 9, 425, 378]],
  [bRosicchiaOsso1, [9, 9, 425, 378]],
  [bRosicchiaPantofola0, [9, 9, 425, 383]],
  [bRosicchiaPantofola1, [9, 9, 425, 383]],
  [bStretch0, [46, 2, 368, 294]],
  [bStretch1, [15, 2, 429, 294]],
  [bTriste0, [4, 38, 393, 417]],
  [bWalk0, [4, 27, 450, 328]],
  [bWalk1, [3, 38, 452, 318]],
  [bWalk2, [4, 31, 450, 325]],
  [bWalk3, [3, 25, 450, 331]],
  [bWalk4, [3, 41, 452, 315]],
  [bWalk5, [3, 38, 450, 318]],
  [bWalk6, [4, 23, 450, 333]],
  [bWalk7, [3, 15, 450, 341]],
  [bYawn0, [3, 12, 394, 441]],
  [cAmore0, [42, 4, 316, 472]],
  [cArrabbiata0, [6, 169, 388, 306]],
  [cArrabbiata1, [0, 0, 403, 460]],
  [cBark0, [81, 4, 238, 470]],
  [cBat0, [56, 3, 289, 471]],
  [cBat1, [80, 3, 240, 472]],
  [cCoda0, [2, 2, 460, 480]],
  [cConiglioFoto, [83, 3, 234, 472]],
  [cEat0, [37, 4, 366, 470]],
  [cEat1, [100, 4, 237, 470]],
  [cGroom0, [79, 3, 242, 471]],
  [cGroom1, [40, 4, 321, 470]],
  [cSpazzolatura0, [40, 4, 321, 470]],
  [cSpazzolatura1, [79, 3, 242, 471]],
  [cHappy0, [84, 4, 232, 470]],
  [cIdle0, [83, 3, 233, 471]],
  [cIdle1, [83, 5, 234, 469]],
  [cIdle2, [42, 3, 316, 471]],
  [cIdle3, [87, 4, 225, 470]],
  [cImpasta0, [5, 25, 391, 449]],
  [cImpasta1, [20, 3, 360, 473]],
  [cInvito0, [23, 15, 354, 458]],
  [cLeap0, [101, 3, 258, 332]],
  [cLookL, [66, 4, 269, 470]],
  [cLookR, [62, 4, 278, 471]],
  [cNanna0, [103, 3, 253, 413]],
  [cNanna1, [28, 5, 404, 411]],
  [cNanna10, [75, 4, 309, 411]],
  [cNanna11, [42, 4, 376, 411]],
  [cNanna2, [102, 4, 255, 412]],
  [cNanna3, [5, 110, 449, 306]],
  [cNanna4, [5, 110, 450, 305]],
  [cNanna6, [5, 136, 449, 277]],
  [cNanna7, [6, 145, 449, 269]],
  [cNanna8, [6, 160, 448, 254]],
  [cNanna9, [6, 134, 448, 280]],
  [cPenzola0, [90, 10, 297, 586]],
  [cPenzola1, [20, 10, 438, 586]],
  [cPenzola2, [22, 12, 436, 584]],
  [cPenzola3, [7, 12, 465, 584]],
  [cRest0, [6, 66, 449, 268]],
  [cBagno0, [3, 2, 508, 440]],
  [cTira0, [2, 2, 475, 295]],
  [cFurtiva0, [35, 2, 442, 234]],
  [cFurtiva1, [21, 2, 456, 234]],
  [cFurtiva2, [29, 2, 448, 237]],
  [cFurtiva3, [30, 2, 447, 237]],
  [cFurtiva4, [16, 2, 461, 237]],
  [cFurtiva5, [2, 2, 475, 237]],
  [cFurtiva6, [11, 2, 466, 237]],
  [cFurtiva7, [48, 2, 429, 237]],
  [cMalato0, [2, 2, 465, 349]],
  [cVisita0, [2, 3, 229, 471]],
  [cStordito0, [2, 2, 247, 467]],
  [cNoia0, [2, 2, 511, 293]],
  [cFame0, [2, 2, 232, 470]],
  [cPillola0, [2, 3, 233, 478]],
  [cPancia0, [2, 2, 684, 286]],
  [cPancia1, [2, 2, 684, 286]],
  [cPancia2, [2, 2, 684, 286]],
  [cRoll0, [6, 54, 449, 281]],
  [cRoll1, [6, 103, 449, 232]],
  [cRun0, [6, 117, 450, 217]],
  [cRun1, [5, 68, 451, 267]],
  [cRun2, [20, 4, 419, 330]],
  [cRun3, [51, 4, 358, 330]],
  [cSalto0, [39, 3, 381, 332]],
  [cSalto1, [68, 3, 323, 333]],
  [cSalto2, [59, 4, 341, 330]],
  [cSalto3, [70, 4, 319, 331]],
  [cSalto4, [29, 5, 402, 330]],
  [cSonnolenta0, [11, 24, 378, 449]],
  [cSpaventata0, [11, 3, 438, 371]],
  [cStalk0, [6, 41, 449, 293]],
  [cStalk2, [7, 6, 447, 328]],
  [cStretch0, [5, 55, 451, 279]],
  [cStretch1, [5, 124, 451, 210]],
  [cTriste0, [40, 15, 320, 458]],
  [cWalk0, [26, 3, 408, 371]],
  [cWalk1, [8, 3, 443, 373]],
  [cWalk2, [6, 78, 448, 297]],
  [cWalk3, [28, 4, 404, 370]],
  [cWalk4, [6, 4, 448, 370]],
  [cWalk5, [6, 20, 448, 354]],
  [cWalk6, [22, 4, 417, 371]],
  [cWalk7, [26, 3, 410, 371]],
  [cYawn0, [6, 50, 389, 425]],
  [cammina0, [18, 6, 424, 351]],
  [cammina1, [17, 10, 425, 348]],
  [cammina2, [15, 9, 429, 349]],
  [cammina3, [7, 8, 427, 351]],
  [cammina4, [11, 12, 424, 346]],
  [cammina5, [7, 12, 436, 345]],
  [cammina6, [13, 14, 434, 344]],
  [cammina7, [11, 13, 422, 345]],
  [corre0, [11, 27, 437, 285]],
  [corre1, [5, 13, 451, 299]],
  [corre2, [15, 5, 429, 307]],
  [corre3, [11, 16, 436, 295]],
  [cuddle0, [19, 13, 361, 449]],
  [eat0, [2, 27, 397, 435]],
  [eat1, [1, 33, 397, 428]],
  [giocoBowDx, [0, 0, 469, 419]],
  [giocoBowPro, [0, 0, 469, 419]],
  [gwalk0, [19, 2, 431, 419]],
  [gwalk1, [10, 3, 398, 422]],
  [gwalk2, [1, 39, 469, 381]],
  [gwalk3, [19, 2, 433, 421]],
  [gwalk4, [23, 4, 426, 421]],
  [gwalk5, [2, 82, 429, 343]],
  [gwalk6, [1, 47, 469, 377]],
  [gwalk7, [3, 3, 467, 420]],
  [idle0, [16, 13, 368, 455]],
  [idle1, [15, 13, 370, 455]],
  [idle2, [16, 13, 369, 455]],
  [idle3, [7, 7, 385, 461]],
  [idle4, [3, 11, 395, 457]],
  [idle5, [15, 5, 369, 462]],
  [idle6, [16, 24, 367, 442]],
  [idle7, [14, 18, 371, 449]],
  [impasta0, [29, 24, 374, 444]],
  [impasta1, [6, 7, 419, 461]],
  [impasta2, [31, 14, 370, 455]],
  [jump0, [7, 115, 425, 291]],
  [jump1, [5, 5, 472, 400]],
  [jump2, [1, 115, 480, 290]],
  [jump4, [29, 31, 424, 375]],
  [jump5, [15, 59, 451, 347]],
  [jump6, [31, 173, 420, 232]],
  [jump7, [29, 33, 424, 373]],
  [nanna0, [50, 7, 361, 437]],
  [nanna1, [34, 19, 392, 426]],
  [nanna10, [14, 119, 431, 324]],
  [nanna11, [44, 10, 371, 434]],
  [nanna2, [71, 15, 319, 429]],
  [nanna3, [74, 5, 313, 440]],
  [nanna4, [84, 58, 291, 386]],
  [nanna5, [20, 152, 418, 291]],
  [nanna6, [6, 134, 448, 310]],
  [nanna7, [13, 136, 432, 307]],
  [nanna8, [12, 147, 435, 296]],
  [nanna9, [8, 154, 443, 289]],
  [pappa1, [12, 7, 373, 469]],
  [penzola0, [130, 24, 262, 586]],
  [penzola1, [24, 8, 391, 601]],
  [penzola2, [108, 9, 289, 599]],
  [penzola3, [14, 8, 411, 599]],
  [pulizia0, [7, 7, 368, 468]],
  [pulizia1, [7, 62, 368, 414]],
  [spazzolatura0, [7, 7, 368, 468]],
  [spazzolatura1, [7, 5, 368, 471]],
  [purr0, [25, 13, 350, 455]],
  [purr1, [25, 12, 350, 455]],
  [rollB0, [16, 72, 499, 284]],
  [rollB1, [29, 84, 438, 271]],
  [bagno0, [2, 3, 497, 436]],
  [tira0, [2, 2, 458, 357]],
  [furtiva0, [2, 2, 489, 252]],
  [furtiva1, [2, 2, 489, 252]],
  [furtiva2, [2, 2, 489, 252]],
  [furtiva3, [2, 2, 489, 252]],
  [furtiva4, [2, 2, 489, 252]],
  [furtiva5, [2, 2, 489, 252]],
  [furtiva6, [2, 2, 489, 248]],
  [furtiva7, [2, 2, 489, 248]],
  [malato0, [2, 2, 447, 399]],
  [visita0, [3, 2, 364, 456]],
  [stordito0, [2, 3, 367, 459]],
  [noia0, [2, 2, 543, 303]],
  [coda0, [3, 2, 472, 474]],
  [pillola0, [2, 2, 398, 478]],
  [pancia0, [2, 2, 685, 338]],
  [pancia1, [2, 2, 685, 338]],
  [pancia2, [2, 2, 685, 338]],
  [rotola0, [8, 4, 444, 233]],
  [rotola1, [6, 19, 448, 217]],
  [salto3, [25, 165, 410, 266]],
  [sbadiglio0, [7, 11, 370, 460]],
  [sbadiglio1, [8, 7, 369, 464]],
  [spaventata0, [0, 0, 609, 460]],
  [stira0, [6, 7, 444, 422]],
  [stretchB1, [25, 88, 433, 307]],
  [triste0, [0, 0, 561, 460]],
  [voloPro, [16, 16, 687, 460]],
  [zampata0, [8, 9, 382, 460]],
  [zampata1, [5, 6, 389, 464]],
];
const BOX_MAP = new Map<string, Box>(RAW_BOXES);

const RAW_AX: Array<[string, number]> = [
  [affamata0, 220],
  [agguato0, 254],
  [agguato3, 238],
  [amore0, 120],
  [arrabbiata0, 254],
  [atterraPro, 339],
  [bAmore0, 194],
  [bArrabbiata0, 192],
  [bBark0, 192],
  [bBat0, 176],
  [bBat1, 205],
  [bBuddyFoto, 155],
  [bCoda0, 214],
  [bDrowsy0, 155],
  [bEat0, 241],
  [bEat1, 144],
  [bGroom0, 162],
  [bGroom1, 216],
  [bSpazzolatura0, 216],
  [bSpazzolatura1, 162],
  [bHappy0, 227],
  [bIdle0, 159],
  [bIdle1, 161],
  [bIdle2, 146],
  [bIdle3, 155],
  [bImpasta0, 213],
  [bImpasta1, 223],
  [bInvito0, 177],
  [bLeap0, 217],
  [bLookL, 181],
  [bLookR, 158],
  [bNanna0, 134],
  [bNanna1, 204],
  [bNanna10, 213],
  [bNanna11, 168],
  [bNanna2, 153],
  [bNanna3, 216],
  [bNanna4, 241],
  [bNanna5, 227],
  [bNanna6, 229],
  [bNanna7, 216],
  [bNanna8, 215],
  [bNanna9, 219],
  [bPenzola0, 182],
  [bPenzola1, 291],
  [bPenzola2, 210],
  [bPenzola3, 214],
  [bRest0, 220],
  [bBagno0, 310],
  [bTira0, 236],
  [bFurtiva0, 259],
  [bFurtiva1, 259],
  [bFurtiva2, 259],
  [bFurtiva3, 259],
  [bFurtiva4, 259],
  [bFurtiva5, 259],
  [bFurtiva6, 259],
  [bFurtiva7, 259],
  [bMalato0, 228],
  [bVisita0, 157],
  [bStordito0, 168],
  [bNoia0, 276],
  [bPillola0, 184],
  [bPancia0, 380],
  [bPancia1, 380],
  [bPancia2, 380],
  [bRoll0, 228],
  [bRoll1, 220],
  [bRun0, 254],
  [bRun1, 236],
  [bRun2, 248],
  [bRun3, 240],
  [bSalto0, 172],
  [bSalto1, 156],
  [bSalto2, 243],
  [bSalto3, 167],
  [bSalto4, 232],
  [bSpaventata0, 215],
  [bStalk1, 261],
  [bRosicchiaOsso0, 228],
  [bRosicchiaOsso1, 228],
  [bRosicchiaPantofola0, 228],
  [bRosicchiaPantofola1, 228],
  [bStretch0, 175],
  [bStretch1, 215],
  [bTriste0, 157],
  [bWalk0, 219],
  [bWalk1, 226],
  [bWalk2, 225],
  [bWalk3, 220],
  [bWalk4, 233],
  [bWalk5, 232],
  [bWalk6, 221],
  [bWalk7, 219],
  [bYawn0, 182],
  [cAmore0, 179],
  [cArrabbiata0, 214],
  [cArrabbiata1, 188],
  [cBark0, 100],
  [cBat0, 144],
  [cBat1, 114],
  [cCoda0, 218],
  [cConiglioFoto, 116],
  [cEat0, 221],
  [cEat1, 118],
  [cGroom0, 117],
  [cGroom1, 152],
  [cSpazzolatura0, 152],
  [cSpazzolatura1, 117],
  [cHappy0, 114],
  [cIdle0, 116],
  [cIdle1, 117],
  [cIdle2, 126],
  [cIdle3, 104],
  [cImpasta0, 195],
  [cImpasta1, 176],
  [cInvito0, 177],
  [cLeap0, 131],
  [cLookL, 161],
  [cLookR, 112],
  [cNanna0, 126],
  [cNanna1, 222],
  [cNanna10, 164],
  [cNanna11, 227],
  [cNanna2, 134],
  [cNanna3, 228],
  [cNanna4, 232],
  [cNanna6, 235],
  [cNanna7, 233],
  [cNanna8, 232],
  [cNanna9, 232],
  [cPenzola0, 141],
  [cPenzola1, 166],
  [cPenzola2, 244],
  [cPenzola3, 242],
  [cRest0, 218],
  [cBagno0, 262],
  [cTira0, 240],
  [cFurtiva0, 205],
  [cFurtiva1, 219],
  [cFurtiva2, 211],
  [cFurtiva3, 210],
  [cFurtiva4, 224],
  [cFurtiva5, 238],
  [cFurtiva6, 229],
  [cFurtiva7, 192],
  [cMalato0, 234],
  [cVisita0, 114],
  [cStordito0, 138],
  [cNoia0, 256],
  [cFame0, 116],
  [cPillola0, 117],
  [cPancia0, 342],
  [cPancia1, 342],
  [cPancia2, 342],
  [cRoll0, 250],
  [cRoll1, 204],
  [cRun0, 258],
  [cRun1, 228],
  [cRun2, 246],
  [cRun3, 197],
  [cSalto0, 185],
  [cSalto1, 168],
  [cSalto2, 201],
  [cSalto3, 158],
  [cSalto4, 194],
  [cSonnolenta0, 189],
  [cSpaventata0, 218],
  [cStalk0, 234],
  [cStalk2, 222],
  [cStretch0, 214],
  [cStretch1, 256],
  [cTriste0, 160],
  [cWalk0, 218],
  [cWalk1, 250],
  [cWalk2, 264],
  [cWalk3, 221],
  [cWalk4, 236],
  [cWalk5, 234],
  [cWalk6, 224],
  [cWalk7, 225],
  [cYawn0, 235],
  [cammina0, 216],
  [cammina1, 220],
  [cammina2, 220],
  [cammina3, 220],
  [cammina4, 222],
  [cammina5, 220],
  [cammina6, 224],
  [cammina7, 218],
  [corre0, 220],
  [corre1, 222],
  [corre2, 214],
  [corre3, 211],
  [cuddle0, 198],
  [eat0, 227],
  [eat1, 228],
  [giocoBowDx, 194],
  [giocoBowPro, 274],
  [gwalk0, 214],
  [gwalk1, 188],
  [gwalk2, 236],
  [gwalk3, 220],
  [gwalk4, 207],
  [gwalk5, 236],
  [gwalk6, 244],
  [gwalk7, 244],
  [idle0, 220],
  [idle1, 220],
  [idle2, 220],
  [idle3, 222],
  [idle4, 229],
  [idle5, 204],
  [idle6, 220],
  [idle7, 218],
  [impasta0, 224],
  [impasta1, 244],
  [impasta2, 218],
  [jump0, 260],
  [jump1, 296],
  [jump2, 266],
  [jump4, 232],
  [jump5, 272],
  [jump6, 209],
  [jump7, 232],
  [nanna0, 214],
  [nanna1, 193],
  [nanna10, 222],
  [nanna11, 222],
  [nanna2, 188],
  [nanna3, 159],
  [nanna4, 142],
  [nanna5, 214],
  [nanna6, 226],
  [nanna7, 225],
  [nanna8, 226],
  [nanna9, 241],
  [pappa1, 214],
  [penzola0, 140],
  [penzola1, 200],
  [penzola2, 117],
  [penzola3, 204],
  [pulizia0, 238],
  [pulizia1, 234],
  [spazzolatura0, 238],
  [spazzolatura1, 234],
  [purr0, 190],
  [purr1, 194],
  [rollB0, 260],
  [rollB1, 245],
  [bagno0, 285],
  [tira0, 246],
  [furtiva0, 248],
  [furtiva1, 248],
  [furtiva2, 248],
  [furtiva3, 248],
  [furtiva4, 248],
  [furtiva5, 248],
  [furtiva6, 248],
  [furtiva7, 248],
  [malato0, 222],
  [visita0, 217],
  [stordito0, 220],
  [noia0, 277],
  [coda0, 240],
  [pillola0, 235],
  [pancia0, 342],
  [pancia1, 342],
  [pancia2, 342],
  [rotola0, 228],
  [rotola1, 214],
  [salto3, 234],
  [sbadiglio0, 218],
  [sbadiglio1, 216],
  [spaventata0, 310],
  [stira0, 198],
  [stretchB1, 225],
  [triste0, 327],
  [voloPro, 406],
  [zampata0, 246],
  [zampata1, 240],
];
const AX_MAP = new Map<string, number>(RAW_AX);

const RAW_SCALE_K: Array<[string, number]> = [
  [cFurtiva0, 1.08],
  [cFurtiva1, 1.08],
  [cFurtiva2, 1.08],
  [cFurtiva3, 1.08],
  [cFurtiva4, 1.08],
  [cFurtiva5, 1.08],
  [cFurtiva6, 1.08],
  [cFurtiva7, 1.08],
  [bFurtiva0, 1.02],
  [bFurtiva1, 1.02],
  [bFurtiva2, 1.02],
  [bFurtiva3, 1.02],
  [bFurtiva4, 1.02],
  [bFurtiva5, 1.02],
  [bFurtiva6, 1.02],
  [bFurtiva7, 1.02],
  [furtiva0, 1.05],
  [furtiva1, 1.05],
  [furtiva2, 1.05],
  [furtiva3, 1.05],
  [furtiva4, 1.05],
  [furtiva5, 1.05],
  [furtiva6, 1.05],
  [furtiva7, 1.05],
  [amore0, 0.95],
  [arrabbiata0, 0.72],
  [bAmore0, 1.24],
  [bArrabbiata0, 1.05],
  [bBark0, 1.08],
  [bBat1, 1.05],
  [bEat1, 1.11],
  [bGroom0, 1.03],
  [bSpazzolatura1, 1.03],
  [bHappy0, 1.2],
  [bImpasta0, 1.18],
  [bPenzola0, 0.83],
  [bPenzola1, 0.83],
  [bPenzola2, 0.83],
  [bPenzola3, 0.83],
  [bRosicchiaOsso0, 1.1],
  [bRosicchiaOsso1, 1.1],
  [bRosicchiaPantofola0, 1.1],
  [bRosicchiaPantofola1, 1.1],
  [bSpaventata0, 0.88],
  [bTriste0, 1.03],
  [bYawn0, 1.03],
  [cNanna0, 1.06],
  [cPenzola0, 0.8],
  [cPenzola1, 0.8],
  [cPenzola2, 0.8],
  [cPenzola3, 0.8],
  [eat0, 1.03],
  [eat1, 1.03],
  [penzola0, 0.77],
  [penzola1, 0.77],
  [penzola2, 0.77],
  [penzola3, 0.77],
  [spaventata0, 0.62],
  [triste0, 0.72]
];
const SCALE_K_MAP = new Map<string, number>(RAW_SCALE_K);

export function spriteBoxFor(src: string): Box | null {
  return BOX_MAP.get(src) ?? null;
}

export function spriteScaleK(src: string): number {
  return SCALE_K_MAP.get(src) ?? 1;
}

/** Distanza in pixel sorgente dal bordo sinistro del box all'ancora petto/muso (asse stabile della posa). */
export function spriteAnchorOffsetFor(src: string): number {
  const b = BOX_MAP.get(src);
  if (!b) return Math.round(200);
  const off = AX_MAP.get(src) ?? Math.round(b[2] / 2);
  return Math.max(0, Math.min(b[2], off));
}
