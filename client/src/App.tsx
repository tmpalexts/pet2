import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, apiProfile, getTabProfileId, setTabProfileId, type ApiResponse, type ProfileSummaryItem } from "./api";

import { COMPANION_PERSONAS, FIRST_MEET_SALUTI, arrivalGreetingLine } from "./companionText";
import idle0 from "./assets/frames/idle-0.webp";
import idle1 from "./assets/frames/idle-1.webp";
import idle2 from "./assets/frames/idle-2.webp";
import idle3 from "./assets/frames/idle-3.webp";
import idle4 from "./assets/frames/idle-4.webp";
import idle5 from "./assets/frames/idle-5.webp";
import idle7 from "./assets/frames/idle-7.webp";
import nanna0 from "./assets/frames2/nanna-0.webp";
import nanna1 from "./assets/frames2/nanna-1.webp";
import nanna2 from "./assets/frames2/nanna-2.webp";
import nanna3 from "./assets/frames2/nanna-3.webp";
import nanna4 from "./assets/frames2/nanna-4.webp";
import nanna5 from "./assets/frames2/nanna-5.webp";
import nanna6 from "./assets/frames2/nanna-6.webp";
import nanna7 from "./assets/frames2/nanna-7.webp";
import nanna8 from "./assets/frames2/nanna-8.webp";
import nanna9 from "./assets/frames2/nanna-9.webp";
import nanna10 from "./assets/frames2/nanna-10.webp";
import nanna11 from "./assets/frames2/nanna-11.webp";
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
import agguato0 from "./assets/frames2/agguato-0.webp";
import agguato3 from "./assets/frames2/agguato-3.webp";
import zampata0 from "./assets/frames2/zampata-0.webp";
import zampata1 from "./assets/frames2/zampata-1.webp";
import pancia0 from "./assets/frames2/pancia-0.webp";
import pancia1 from "./assets/frames2/pancia-1.webp";
import pancia2 from "./assets/frames2/pancia-2.webp";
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
import rotola0 from "./assets/frames2/rotola-0.webp";
import rotola1 from "./assets/frames2/rotola-1.webp";
import eat0 from "./assets/frames/eat-0.webp";
import eat1 from "./assets/frames/eat-1.webp";
import pappa1 from "./assets/frames2/pappa-1.webp";
import pulizia0 from "./assets/frames2/pulizia-0.webp";
import spazzolatura0 from "./assets/frames2/spazzolatura-0.webp";
import spazzolatura1 from "./assets/frames2/spazzolatura-1.webp";

import impasta0 from "./assets/frames2/impasta-0.webp";

import impasta2 from "./assets/frames2/impasta-2.webp";
import stira0 from "./assets/frames2/stira-0.webp";
import sbadiglio0 from "./assets/frames2/sbadiglio-0.webp";
import sbadiglio1 from "./assets/frames2/sbadiglio-1.webp";
import penzola0 from "./assets/frames2/penzola-0.webp";
import penzola1 from "./assets/frames2/penzola-1.webp";
import penzola2 from "./assets/frames2/penzola-2.webp";
import penzola3 from "./assets/frames2/penzola-3.webp";
import jump0 from "./assets/frames/jump-0.webp";
import jump1 from "./assets/frames/jump-1.webp";
import jump2 from "./assets/frames/jump-2.webp";
import jump4 from "./assets/frames/jump-4.webp";
import jump5 from "./assets/frames/jump-5.webp";
import jump6 from "./assets/frames/jump-6.webp";
import jump7 from "./assets/frames/jump-7.webp";
import rollB0 from "./assets/frames/roll2-0.webp";
import rollB1 from "./assets/frames/roll2-1.webp";
import purr0 from "./assets/frames/purr-0.webp";
import purr1 from "./assets/frames/purr-1.webp";
import cuddle0 from "./assets/frames/cuddle-0.webp";

import stanza from "./assets/stanza-nina.webp";
import stanzaWide from "./assets/stanza-nina-wide.webp";
import arrabbiata0 from "./assets/frames3/arrabbiata-0.webp";
import amore0 from "./assets/frames3/amore-0.webp";
import spaventata0 from "./assets/frames3/spaventata-0.webp";
import triste0 from "./assets/frames3/triste-0.webp";
import bWalk0 from "./assets/buddy/walk-0.webp";
import bWalk1 from "./assets/buddy/walk-1.webp";
import bWalk2 from "./assets/buddy/walk-2.webp";
import bWalk3 from "./assets/buddy/walk-3.webp";
import bWalk4 from "./assets/buddy/walk-4.webp";
import bWalk5 from "./assets/buddy/walk-5.webp";
import bWalk6 from "./assets/buddy/walk-6.webp";
import bWalk7 from "./assets/buddy/walk-7.webp";
import bRosicchiaOsso0 from "./assets/buddy/rosicchia-osso-0.webp";
import bRosicchiaOsso1 from "./assets/buddy/rosicchia-osso-1.webp";
import bRosicchiaPantofola0 from "./assets/buddy/rosicchia-pantofola-0.webp";
import bRosicchiaPantofola1 from "./assets/buddy/rosicchia-pantofola-1.webp";
import bRun0 from "./assets/buddy/run-0.webp";
import bRun1 from "./assets/buddy/run-1.webp";
import bRun2 from "./assets/buddy/run-2.webp";
import bRun3 from "./assets/buddy/run-3.webp";
import bStalk1 from "./assets/buddy/stalk-1.webp";
import bLeap0 from "./assets/buddy/leap-0.webp";





import bNanna5 from "./assets/buddy/nanna-5.webp";
import bNanna6 from "./assets/buddy/nanna-6.webp";
import bNanna7 from "./assets/buddy/nanna-7.webp";
import bNanna8 from "./assets/buddy/nanna-8.webp";
import bNanna9 from "./assets/buddy/nanna-9.webp";
import bNanna10 from "./assets/buddy/nanna-10.webp";

import bStretch0 from "./assets/buddy/stretch-0.webp";
import bStretch1 from "./assets/buddy/stretch-1.webp";

import bYawn0 from "./assets/buddy/yawn-0.webp";
import bIdle0 from "./assets/buddy/idle-0.webp";
import bIdle1 from "./assets/buddy/idle-1.webp";
import bIdle2 from "./assets/buddy/idle-2.webp";
import bIdle3 from "./assets/buddy/idle-3.webp";
import bLookL from "./assets/buddy/look-l.webp";
import bHappy0 from "./assets/buddy/happy-0.webp";
import bBark0 from "./assets/buddy/bark-0.webp";
import bBat0 from "./assets/buddy/bat-0.webp";
import bBat1 from "./assets/buddy/bat-1.webp";
import bPancia0 from "./assets/buddy/pancia-0.webp";
import bPancia1 from "./assets/buddy/pancia-1.webp";
import bPancia2 from "./assets/buddy/pancia-2.webp";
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
import bCoda0 from "./assets/buddy/coda-0.webp";
import bPillola0 from "./assets/buddy/pillola-0.webp";
import bRoll0 from "./assets/buddy/roll-0.webp";
import bRoll1 from "./assets/buddy/roll-1.webp";

import bEat1 from "./assets/buddy/eat-1.webp";
import bGroom0 from "./assets/buddy/groom-0.webp";
import bSpazzolatura0 from "./assets/buddy/spazzolatura-0.webp";
import bSpazzolatura1 from "./assets/buddy/spazzolatura-1.webp";

import bPenzola0 from "./assets/buddy/penzola-0.webp";
import bPenzola1 from "./assets/buddy/penzola-1.webp";
import bPenzola2 from "./assets/buddy/penzola-2.webp";
import bPenzola3 from "./assets/buddy/penzola-3.webp";
import bArrabbiata0 from "./assets/buddy/arrabbiata-0.webp";
import bAmore0 from "./assets/buddy/amore-0.webp";
import bSpaventata0 from "./assets/buddy/spaventata-0.webp";
import bTriste0 from "./assets/buddy/triste-0.webp";
import bImpasta0 from "./assets/buddy/impasta-0.webp";

import bSalto0 from "./assets/buddy/salto-0.webp";
import bSalto1 from "./assets/buddy/salto-1.webp";
import bSalto2 from "./assets/buddy/salto-2.webp";
import bSalto3 from "./assets/buddy/salto-3.webp";
import bSalto4 from "./assets/buddy/salto-4.webp";

import bBuddyFoto from "./assets/buddy/buddy-foto.webp";
import cWalk0 from "./assets/coniglio/walk-0.webp";
import cWalk1 from "./assets/coniglio/walk-1.webp";
import cWalk2 from "./assets/coniglio/walk-2.webp";
import cWalk5 from "./assets/coniglio/walk-5.webp";
import cRun0 from "./assets/coniglio/run-0.webp";
import cRun1 from "./assets/coniglio/run-1.webp";

import cWalk3 from "./assets/coniglio/walk-3.webp";
import cWalk4 from "./assets/coniglio/walk-4.webp";

import cWalk6 from "./assets/coniglio/walk-6.webp";
import cWalk7 from "./assets/coniglio/walk-7.webp";


import cRun2 from "./assets/coniglio/run-2.webp";
import cRun3 from "./assets/coniglio/run-3.webp";

import cStalk2 from "./assets/coniglio/stalk-2.webp";
import cLeap0 from "./assets/coniglio/leap-0.webp";
import cNanna0 from "./assets/coniglio/nanna-0.webp";



import cNanna4 from "./assets/coniglio/nanna-4.webp";
import cNanna6 from "./assets/coniglio/nanna-6.webp";
import cNanna7 from "./assets/coniglio/nanna-7.webp";
import cNanna8 from "./assets/coniglio/nanna-8.webp";
import cNanna9 from "./assets/coniglio/nanna-9.webp";
import cNanna10 from "./assets/coniglio/nanna-10.webp";

import cStretch0 from "./assets/coniglio/stretch-0.webp";
import cStretch1 from "./assets/coniglio/stretch-1.webp";
import cRest0 from "./assets/coniglio/rest-0.webp";

import cIdle0 from "./assets/coniglio/idle-0.webp";
import cIdle1 from "./assets/coniglio/idle-1.webp";

import cIdle3 from "./assets/coniglio/idle-3.webp";
import cLookL from "./assets/coniglio/look-l.webp";
import cLookR from "./assets/coniglio/look-r.webp";


import cHappy0 from "./assets/coniglio/happy-0.webp";
import cBark0 from "./assets/coniglio/bark-0.webp";

import cBat0 from "./assets/coniglio/bat-0.webp";
import cBat1 from "./assets/coniglio/bat-1.webp";
import cPancia0 from "./assets/coniglio/pancia-0.webp";
import cPancia1 from "./assets/coniglio/pancia-1.webp";
import cPancia2 from "./assets/coniglio/pancia-2.webp";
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
import cCoda0 from "./assets/coniglio/coda-0.webp";
import cPillola0 from "./assets/coniglio/pillola-0.webp";
import cRoll0 from "./assets/coniglio/roll-0.webp";
import cRoll1 from "./assets/coniglio/roll-1.webp";

import cEat1 from "./assets/coniglio/eat-1.webp";
import cGroom0 from "./assets/coniglio/groom-0.webp";
import cSpazzolatura0 from "./assets/coniglio/spazzolatura-0.webp";
import cSpazzolatura1 from "./assets/coniglio/spazzolatura-1.webp";

import cPenzola0 from "./assets/coniglio/penzola-0.webp";
import cPenzola1 from "./assets/coniglio/penzola-1.webp";
import cPenzola2 from "./assets/coniglio/penzola-2.webp";
import cPenzola3 from "./assets/coniglio/penzola-3.webp";

import cArrabbiata1 from "./assets/coniglio/arrabbiata-1.webp";
import affamata0 from "./assets/frames3/affamata-0.webp";
import bDrowsy0 from "./assets/buddy/drowsy-0.webp";

import cSpaventata0 from "./assets/coniglio/spaventata-0.webp";
import cAmore0 from "./assets/coniglio/amore-0.webp";
import cTriste0 from "./assets/coniglio/triste-0.webp";
import cSonnolenta0 from "./assets/coniglio/sonnolenta-0.webp";
import cInvito0 from "./assets/coniglio/invito-0.webp";
import bInvito0 from "./assets/buddy/invito-0.webp";


import cSalto0 from "./assets/coniglio/salto-0.webp";
import cSalto1 from "./assets/coniglio/salto-1.webp";
import cSalto2 from "./assets/coniglio/salto-2.webp";
import cSalto3 from "./assets/coniglio/salto-3.webp";
import cSalto4 from "./assets/coniglio/salto-4.webp";

import cConiglioFoto from "./assets/coniglio/coniglio-foto.webp";



import { FoodBowlIllustration, WaterBowlIllustration, ToyPropIllustration, ParticleArt, SleepSkyArt } from "./Props";
import { drawPetRings, isRingStyleId, type RingStyleId } from "./rings";
import { petSounds } from "./sounds";
import { spriteBoxFor, spriteScaleK, spriteAnchorOffsetFor } from "./spriteBounds";
import { computePetWidth, gameContactScale, isWideStage, WIDE_MEDIA_QUERY } from "./engine/scale";
import { computeRoomHotspotRects, groundYFor, hitTestRoomHotspots, roomObjectPosition } from "./engine/roomLayout";
import { isBallInMouth, isCarriedInMouth, isHiddenInTunnel, isInsideBox, isStarInMouth, modesFor, sessionStars, startSession, type SessionEvent, type SessionId, type SessionState } from "./features/play/playSession";
import { ContactShadow } from "./features/props/objectArt";
import { SessionLayer, type SessionLayerHandle } from "./features/play/SessionLayer";
import { SessionHud, SessionResult, StarIcon, starCountLabel, type SessionResultView } from "./features/play/SessionHud";
import { sessionEndLine, sessionLine } from "./features/play/sessionLines";
import { HeartIcon, Icon, MoonIcon } from "./components/icons";
import { CHAT_OFFERS, offerLabel, type ChatOffer, type GameId } from "../../shared/gameCatalog";
import { minimizeOutboundText } from "../../shared/aiPrivacy";
import { GameIcon, type GuideFrames } from "./features/play/GameGuide";
import { needsGuide, rememberGuide } from "./features/play/guide";
import { DifficultyPicker, ProgressPanel } from "./features/play/ProgressPanel";
import { AmbientCycle } from "./features/room/AmbientCycle";
import { FirstMinuteGuide } from "./features/onboarding/FirstMinuteGuide";
import { advanceRitual, ritualMemory, type Ritual } from "./features/play/ourRitual";
import { ambientStyleAtDate } from "./engine/ambientCycle";
import { tintedSprite } from "./engine/spriteTint";
import { applyResult, clearRecords, loadRecords, recordStars, saveRecords, EMPTY_RECORDS, type GameRecords } from "./features/play/gameRecords";
import { vibrateFeedback } from "./engine/vibration";
import { MOUTH_BALL, MOUTH_CHEW, RUN_MOUTH, TUG_MOUTH } from "./features/play/propLayout";
import { createRope, drawRope, ROPE_LEN, stepRope, type Pt, type Rope } from "./features/play/ropeSim";
import cordaImg from "./assets/oggetti/corda.webp";
import { applyMindEvent, applyVisit, COAT_WISH_THRESHOLD, parseMind, rifiutaPresa, type AnimalMind, type MindEvent } from "../../shared/animalMind";
import { readMind, writeMind, initialMindMeta } from "./engine/mind";
import { SAY, SAY_BUDDY, SAY_COOKIE } from "./engine/lines";
import { useSceneLoop, sceneLoopRuntimeStats, type SceneLoopBridge } from "./features/scene/useSceneLoop";
import { RoomDecor } from "./features/bond/RoomDecor";
import { giftRects, hitGift } from "./features/bond/decorSpots";
import { GIFT_PURPOSE, GIFT_USES, usefulGift, type UsableGift } from "../../shared/roomGifts";
import { HomeObjects } from "./features/home/HomeObjects";
import { besideObject, hitObject } from "./features/home/objectTap";
import { ROOM_OBJECTS, type RoomObjectId } from "../../shared/roomObjects";
import { changeText, FULL_AT, type Stats3 } from "../../shared/petStats";
import { careProfile } from "../../shared/careProfile";
import { applyCareEffectPure, BASE_NEEDS } from "../../server/src/domain/needs";
import { NEUTRAL_TRAITS, temperName, temperOf, type TemperId } from "../../shared/temperament";
import { cuddledEnough, leaveAfterCuddles } from "./engine/temperActs";
import { bellyFrame, scratchBelly, startBelly } from "./engine/belly";
import maninaImg from "./assets/oggetti/manina.webp";
import { BELLY_POINTS, openGames, pointsFor, prizePath, type Prize } from "../../shared/gameUnlocks";
import { firstBellyNews, forgetKeptOpen, loadKeptOpen } from "./features/bond/unlockedGames";
import { LockIcon, NextPrize, PrizeToast } from "./features/bond/PrizePath";
import ninaPallaImg from "./assets/oggetti/nina-palla.webp";
import buddyPallaImg from "./assets/oggetti/buddy-palla.webp";
import cookiePallaImg from "./assets/oggetti/cookie-palla.webp";
import ninaRiportoImg from "./assets/oggetti/nina-riporto.webp";
import buddyRiportoImg from "./assets/oggetti/buddy-riporto.webp";
import cookieRiportoImg from "./assets/oggetti/cookie-riporto.webp";
import stellaRiportoImg from "./assets/oggetti/stella-riporto.webp";
import palliniaImg from "./assets/oggetti/pallina.webp";
import ossoImg from "./assets/oggetti/osso.webp";
import pantofolaImg from "./assets/oggetti/pantofola.webp";
import nAnnusa from "./assets/pasto/nina-annusa.webp";
import nMangia from "./assets/pasto/nina-mangia.webp";
import nSazio from "./assets/pasto/nina-sazio.webp";
import bAnnusa from "./assets/pasto/buddy-annusa.webp";
import bMangia from "./assets/pasto/buddy-mangia.webp";
import bSazio from "./assets/pasto/buddy-sazio.webp";
import cAnnusa from "./assets/pasto/cookie-annusa.webp";
import cMangia from "./assets/pasto/cookie-mangia.webp";
import cSazio from "./assets/pasto/cookie-sazio.webp";
import nBeve from "./assets/pasto/nina-beve.webp";
import bBeve from "./assets/pasto/buddy-beve.webp";
import cBeve from "./assets/pasto/cookie-beve.webp";
import { angerLevel, giveTreat, isAngry, isLift, isUpset, makePeace as calmDown, provoke, soothe, treatWait } from "./engine/anger";
import { isOnPet, treatHidden, treatRange, treatSpot, TREAT_CHEW_MS, TREAT_MS } from "./engine/treat";
import { Treat } from "./features/treat/Treat";
import { GULP_MS, isIll, isThrow, startCare } from "./engine/sick";
import { drawPlaster, drawDizzyStars } from "./features/treat/careArt";
import { anyRecoveryActive, checkup, cured, finishRecovery, plaster, plasterHint, plasterReady, recoveryActive, recoveryClock, takePill, visited, visitHint, visitReady, WRONGS_TO_ILL } from "../../shared/illness";
import { drawTreatInMouth, TREAT_IMG } from "./features/treat/treatArt";
import { footY, hitLevel, landingLevel, levelOf, objectPlaces, roomLevels, seaSeatX, type LevelId } from "./engine/roomLevels";
import { BOWL_ONLY, DRINK_POSE, WATER_ONLY, MEAL_MS, MEAL_POSES, mealChew, mealScale, mealStep, placeMeal, type MealPose } from "./engine/meal";
import { startDrink } from "./engine/drink";
import { allowAgain, canLeak } from "../../shared/bathroom";
import { borrow, canBorrow, loanNow } from "../../shared/gameLoan";
import { createWorld, healthOf, withHealth, withDifficulty, knockObject, repairObject, addMess, relieve, cleanMesses, registerCare, dayNumber, homeObjectBlock, careCard, carePrizeDue, carePrizeTaken, growthStage, type WorldState, type ObjId } from "../../shared/homeWorld";
import { DEFAULT_GAME_DIFFICULTY, DIFFICULTY_LABEL, type GameDifficulty } from "../../shared/gameDifficulty";
import { applyProgressEvent, type ProgressEvent, type ProgressMemory } from "../../shared/progress";
import { normalizeCollectionSelection, unlockedCollectionItems } from "../../shared/collection";
import { AUTONOMY_LABEL, AUTONOMY_MEMORY_MODES, isAutonomyMode } from "../../shared/autonomy";
import { WishBubble } from "./features/wish/WishBubble";
import {
  createWishSlot, stepWishSlot, satisfyWishSlot, wishRewardPlan,
  type WishKind, type WishSlotState,
} from "./features/wish/wishLogic";
import { GameGoalHud } from "./features/game/GameGoalHud";
import {
  createIdleRound, startRound, stopRound, tickRound, touchRoundActivity, registerRoundContact,
  type RoundState, type RoundPhase,
} from "./features/game/roundLogic";
import {
  canTriggerRoomHotspot, makeRoomIntent, decideRoomIntentProgress, WINDOW_MARE_LINES, ROOM_WATCH_MS,
  type TappableRoomId, type RoomIntent,
} from "./features/room/roomLogic";
import { cleanChatText } from "./features/chat/cleanChatText";

import { bondGiftName, type BondGiftId } from "../../server/src/domain/bond";

// Lotto 4B: pannelli Impostazioni e Chat caricati on-demand come chunk separati.
const LazySettingsPanel = lazy(() => import("./features/settings/SettingsPanel"));
const LazyChatPanel = lazy(() => import("./features/chat/ChatPanel"));
import { createSimRuntime, type SimState, type SimInput, type SimEvent } from "./engine/types";
import { SPECIES_SIM_META } from "./engine/meta";
import { endSession, startMischief } from "./engine/modes";
import { amuse, dashTo, runSpeed, startBored } from "./engine/boredom";
import { acceptsPointerDown } from "./features/scene/pointerGuard";
import { gazeIdleIndex } from "./features/scene/gaze";
import { bubbleMs, placeBubble, topPanel, type Box, type BubbleSide } from "./features/scene/bubbles";
import { newRest, restPose, type RestPose, type RestStyle } from "./engine/restPose";
import { MAX_BODY_STRETCH, posesClash } from "./engine/bodyMotion";
import { createRng } from "./engine/random";
import {
  type CareTool, type ChewItem, type ClipName, type Mode, type Sim, type FrameDef, type Emotion as EngineEmotion,
} from "./engine/types";
export type Emotion = EngineEmotion;

import { PetHud } from "./components/PetHud";



type PetState = ApiResponse<typeof api, "getState">["state"];
type Reaction = ApiResponse<typeof api, "doAction">["reaction"];
type ActionKind = "feed" | "cuddle" | "groom" | "play" | "sleep" | "wake" | "tap";
type ActionCall = ActionKind | { action: ActionKind; eventId?: string };
/* Pose sedute con l'oggetto corretto in bocca: Pallina e Riporto non si mescolano. */
const BALL_MOUTH_IMG: Record<CharacterId, string> = { nina: ninaPallaImg, buddy: buddyPallaImg, cookie: cookiePallaImg };
const STAR_MOUTH_IMG: Record<CharacterId, string> = { nina: ninaRiportoImg, buddy: buddyRiportoImg, cookie: cookieRiportoImg };
/* immagini disegnate direttamente sul canvas, caricate la prima volta che servono */
const canvasImgCache = new Map<string, HTMLImageElement>();
function canvasImg(src: string): HTMLImageElement | null {
  let img = canvasImgCache.get(src);
  if (!img) { img = new Image(); img.src = src; canvasImgCache.set(src, img); }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function moodLabelFor(mood: PetState["mood"], masc: boolean): string {
  const full: Record<PetState["mood"], string> = {
    dorme: "Sta dormendo",
    affamata: "Vorrebbe la pappa",
    stanca: masc ? "È assonnato" : "È assonnata",
    triste: "Vuole coccole",
    felice: masc ? "Felicissimo" : "Felicissima",
    serena: masc ? "Sereno" : "Serena",
  };
  return full[mood] ?? "Serena";
}
/* Lo zip dei sorgenti (23 MB) non viene nemmeno referenziato come URL nell'entry JS:
   viene importato da Vite solo quando l'utente preme davvero il pulsante. */
async function downloadSourcesZip(): Promise<void> {
  try {
    const mod = await import("./assets/nina-sorgenti.zip");
    const href = (mod as { default: string }).default;
    const a = document.createElement("a");
    a.href = href;
    a.download = "tamagotchi-di-nina-buddy-cookie-sorgenti.zip";
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch {
    // Fallback silenzioso: nessun errore bloccante per bambini/genitori.
  }
}

/* Concordanza al maschile per Buddy e Cookie (mai "coccolono" o "equilibrata"!). */
export function carattereLabelFor(carattere: PetState["carattere"], masc: boolean, character?: CharacterId): string {
  if (character === "buddy" && carattere === "dispettosa") return "rosicchione";
  if (!masc) return carattere;
  switch (carattere) {
    case "giocosa": return "giocoso";
    case "coccolona": return "coccolone";
    case "curiosa": return "curioso";
    case "pigra": return "pigro";
    case "dispettosa": return "dispettoso";
    case "arrabbiata": return "arrabbiato";
    case "equilibrata": return "equilibrato";
  }
}

/* Preferenze del cerchio emozione salvate sul PC (localStorage, non contengono dati sensibili). */
const RING_LS_KEY = "nina-ring-v16";
function readRingPrefs(): { enabled: boolean | null; style: RingStyleId } {
  try {
    const raw = window.localStorage.getItem(RING_LS_KEY);
    if (!raw) return { enabled: null, style: "emotion" };
    const j = JSON.parse(raw) as { enabled?: unknown; style?: unknown };
    return {
      enabled: typeof j.enabled === "boolean" ? j.enabled : null,
      style: isRingStyleId(j.style) ? j.style : "emotion",
    };
  } catch {
    return { enabled: null, style: "emotion" };
  }
}
function writeRingPrefs(enabled: boolean, style: RingStyleId): void {
  try {
    window.localStorage.setItem(RING_LS_KEY, JSON.stringify({ enabled, style }));
  } catch { /* storage non disponibile */ }
}

/* ---------- icone ---------- */

const FishIcon = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <path d="M14.5 12 21 6.5v11L14.5 12Z" />
    <path d="M2.8 12c2-3.4 5-5.4 8.4-5.4 2.6 0 4.6 2 5.6 5.4-1 3.4-3 5.4-5.6 5.4-3.4 0-6.4-2-8.4-5.4Z" />
    <circle cx="7" cy="10.6" r="0.5" fill="currentColor" />
  </Icon>
);
const YarnIcon = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <circle cx="10.5" cy="10.5" r="7.5" />
    <path d="M3.6 8.2c3.8 3 9.4 3.6 13.8 1.4" />
    <path d="M5.2 15.8C7 10.6 11.8 6.8 17.4 6" />
    <path d="M15.8 16.2c2.4.6 4 2.2 4.7 4.8" />
  </Icon>
);
const SunIcon = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19" />
  </Icon>
);
const SoundIcon = ({ on, className }: { on: boolean; className?: string }) => (
  <Icon className={className}>
    <path d="M4 10v4h3.5L12 18V6L7.5 10H4Z" />
    {on ? <path d="M15.5 9.5a4 4 0 0 1 0 5M18 7a7.5 7.5 0 0 1 0 10" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
  </Icon>
);
const ChatIcon = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <path d="M21 12a8 8 0 0 1-8 8H4l2.3-2.9A8 8 0 1 1 21 12Z" />
    <path d="M8.5 11h.01M12.5 11h.01M16.5 11h.01" strokeWidth={2.6} />
  </Icon>
);
const GearIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M10.3 2.6a1.7 1.7 0 0 1 3.4 0l.35 2.15a7.6 7.6 0 0 1 1.9.8l1.95-.95a1.7 1.7 0 0 1 2.4 2.4l-.95 1.95c.34.6.6 1.24.8 1.9l2.15.35a1.7 1.7 0 0 1 0 3.4l-2.15.35a7.6 7.6 0 0 1-.8 1.9l.95 1.95a1.7 1.7 0 0 1-2.4 2.4l-1.95-.95a7.6 7.6 0 0 1-1.9.8l-.35 2.15a1.7 1.7 0 0 1-3.4 0l-.35-2.15a7.6 7.6 0 0 1-1.9-.8l-1.95.95a1.7 1.7 0 0 1-2.4-2.4l.95-1.95a7.6 7.6 0 0 1-.8-1.9l-2.15-.35a1.7 1.7 0 0 1 0-3.4l2.15-.35c.2-.66.46-1.3.8-1.9L3.6 7.05a1.7 1.7 0 0 1 2.4-2.4l1.95.95c.6-.34 1.24-.6 1.9-.8l.35-2.15Z" />
    <circle cx="12" cy="12" r="3.1" fill="#33202e" opacity="0.55" />
  </svg>
);
const BallIcon = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M5.5 5.5c3 3.4 3 9.6 0 13M18.5 5.5c-3 3.4-3 9.6 0 13" />
  </Icon>
);
const BoneIcon = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <path d="M7.5 10.5a2.6 2.6 0 1 1 2.4-4.1 2.6 2.6 0 1 1 3.6 1.6l2 2a2.6 2.6 0 1 1 4.1 2.4 2.6 2.6 0 1 1-1.6 3.6l-2 2a2.6 2.6 0 1 1-3.6-1.6l-2-2a2.6 2.6 0 1 1-2.9-4Z" transform="rotate(8 12 12)" />
  </Icon>
);
const CarrotIcon = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <path d="M14.5 9.5c2.8-2.8 6-3.6 8-3.4-.2 2-1 5.2-3.4 7.4-2.6 2.4-6.4 4.6-11.6 6.4-1.2.4-2.3-.7-1.9-1.9 1.8-5.2 4-9 8.9-8.5Z" />
    <path d="m9.5 13.5 2.5 2M12.5 10.5l2 2" />
    <path d="M16 8c.4-2 1.8-3.8 3.8-4.6M17.5 9.5c1.8-.8 3.6-.8 5.2 0" />
  </Icon>
);
const PawIcon = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <ellipse cx="12" cy="16" rx="5" ry="4" />
    <circle cx="4.8" cy="11.2" r="2" /><circle cx="8.8" cy="7.2" r="2.1" />
    <circle cx="15" cy="7.2" r="2.1" /><circle cx="19.2" cy="11.2" r="2" />
  </Icon>
);

/* ---------- suoni veri registrati (CC0 / CC BY, vedi assets/sounds/CREDITS.md) ----------
   Nessun OscillatorNode sintetico: campioni reali per specie con pool di varianti. */
function playSound(kind: string, character?: string) {
  try {
    const ch = character === "buddy" || character === "cookie" ? character : "nina";
    petSounds.play(kind, ch);
  } catch { /* silenzio */ }
}

/* ---------- sprite ----------
   Ogni fotogramma e' precaricato e decodificato prima dell'avvio e viene
   disegnato su canvas nel loop rAF: nessun re-render React per frame,
   nessuna lettura di layout, un solo fotogramma opaco per frame. */
export const BUILD_VERSION = "v22.0.1";

const F = (src: string, w: number, ar: number): FrameDef => ({ src, w, ar, img: null, broken: false, retries: 0, nextRetry: 0 });

const IDLE_F = [idle0, idle1, idle2, idle3, idle4, idle5].map((s) => F(s, 1, 400 / 472)); /* idle-6 è uno sbadiglio: non è una posa di riposo */
const SMILE_F = F(idle7, 1, 400 / 472);
const WALK_F = [cammina0, cammina1, cammina2, cammina3, cammina4, cammina5, cammina6, cammina7].map((s) => F(s, 1.2, 424 / 350));
const RUN_F = [corre0, corre1, corre2, corre3].map((s) => F(s, 1.3, 440 / 300));
const BAT_F = [zampata0, zampata1].map((s) => F(s, 1.02, 399 / 478));
const ROLL_F = [rotola0, rotola1].map((s) => F(s, 1.48, 460 / 245));
const EAT_F = [F(eat0, 1, 400 / 466), F(eat1, 1, 400 / 466), F(pappa1, 1, 398 / 486)]; /* pappa0 scartato v10: muso/bocca deformi */
const GROOM_F = [pulizia0, pulizia0].map((s) => F(s, 1, 400 / 472));
/* Spazzolatura separata: le frame di pulizia originali restano invariate. */
const BRUSH_F = [spazzolatura0, spazzolatura1].map((s) => F(s, 1, 400 / 472));
const KNEAD_F = [F(impasta0, 1, 400 / 472), F(impasta2, 1, 400 / 472), F(impasta0, 1, 400 / 472)];
const STRETCH_F = F(stira0, 1.38, 455 / 439);
const YAWN_F = F(sbadiglio0, 0.98, 384 / 481);
const MEOW_F = F(sbadiglio1, 0.98, 384 / 481);
/* appesa per la collottola: corpo allungato, zampe posteriori penzolanti che calciano alternate, coda che oscilla */
const HELD_F = [penzola0, penzola1, penzola2, penzola3].map((s) => F(s, 0.92, 440 / 624));
/* Sequenza nanna completa: 0 sbadiglio, 1 giro di lato, 2 giro di schiena,
   3-4 impastamento alternato, 5 accucciata a pagnotta, 6 si raggomitola,
   7-9 palla accucciata (respiro/orecchio), 10 risveglio testa su, 11 sbadiglio+stirata */
const NANNA_F = [nanna0, nanna1, nanna2, nanna3, nanna4, nanna5, nanna6, nanna7, nanna8, nanna9, nanna10, nanna11].map((s) => F(s, 1.28, 460 / 452));
/* clip arricchite v9: salto in 8 fotogrammi, rotolamento in 4, fusa/testate
   e stiracchiamento con pose aggiuntive dai fogli gia' generati */
const JUMP8_F = [jump0, jump1, jump2, jump4, jump5, jump6, jump7] /* jump3 scartato v10 */.map((s) => F(s, 1.34, 482 / 410));
const ROLL4_F = [...ROLL_F, F(rollB0, 1.48, 531 / 360), F(rollB1, 1.48, 482 / 360)];
const PURR_F = [F(purr0, 1, 400 / 472), F(purr1, 1, 400 / 472), F(cuddle0, 1, 400 / 466)];
const STRETCH_SEQ_F = [STRETCH_F]; /* v17: solo stira0 profilo destro (stretchB1 era rivolta a sinistra) */
/* v12 emozioni: pose dedicate generate dalla foto di Nina e pulite
   (arrabbiata con orecchie indietro/coda gonfia/zampa alzata, amore a occhi
   chiusi, spaventata accucciata occhi enormi, triste con testa bassa) */
const ANGRY_F = F(arrabbiata0, 1.24, 507 / 460);
const LOVE_F = F(amore0, 0.94, 379 / 460);
const SCARED_F = F(spaventata0, 1.34, 609 / 460);
const SAD_F = F(triste0, 1.22, 561 / 460);
/* Stesso set completo di clip per ogni personaggio: il motore usa solo
   il set del personaggio attivo. Un terzo personaggio = un nuovo set. */
export interface FrameSet {
  /* riposo da svegli (engine/restPose.ts): 0 neutra a occhi aperti, 1 palpebre a metà, 2 occhi chiusi,
     3 orecchio, 4 sguardo a destra, 5 a sinistra. Sorriso e occhiolino solo per chi li ha. */
  idle: FrameDef[]; smile?: FrameDef; wink?: FrameDef;
  walk: FrameDef[]; run: FrameDef[];
  /** acquattato, fermo */
  stalk: FrameDef;
  jump: FrameDef[]; bat: FrameDef[]; roll: FrameDef[]; eat: FrameDef[];
  groom: FrameDef[]; brush?: FrameDef[]; knead: FrameDef[]; stretch: FrameDef; yawn: FrameDef;
  voice: FrameDef; held: FrameDef[]; nanna: FrameDef[]; jump8: FrameDef[];
  roll4: FrameDef[]; purr: FrameDef[]; stretchSeq: FrameDef[];
  angry: FrameDef; angry2: FrameDef; love: FrameDef; scared: FrameDef; sad: FrameDef;
  happy: FrameDef; drowsy: FrameDef; hungry: FrameDef;
  /** gira su sé stesso per acchiapparsi la coda */
  tail: FrameDef;
  /** accucciato a occhi aperti: a pagnotta o con il muso sulle zampe */
  loaf: FrameDef;
  /** pronto a scattare, nei giochi */
  ready: FrameDef;
  /* v16 pose rifinite per specie: invito al gioco, atterraggio basso, balzo pro,
     palla unica che dorme, risveglio e rituale nanna pulito senza frame vietati. */
  playBow: FrameDef; landPose: FrameDef; flightPro: FrameDef;
  /* pappa: annusa, mangia, soddisfatto, con la ciotola già nell'immagine (vedi engine/meal.ts) */
  meal: FrameDef[];
  sleepPose: FrameDef; wakePose: FrameDef; nannaRitual: FrameDef[];
  /** sdraiato a rosicchiare: bocca aperta e bocca chiusa sull'oggetto (solo Buddy) */
  chew?: Record<ChewItem, FrameDef[]>;
  /** a pancia in su: aspetta, beato, scalcia (engine/belly.ts) */
  belly: FrameDef[];
  /** in bagno, sul tappetino: accucciato di lato, sguardo per aria */
  potty: FrameDef;
  tug: FrameDef;
  /** passo d'agguato: otto pose, quattro zampe a terra a turno */
  sneak: FrameDef[];
  /** malato, con la borsa del ghiaccio e il termometro */
  sick: FrameDef;
  /** stordito dopo un volo; smorfia della pastiglia; beve (la ciotola è nell'immagine, come nella pappa) */
  dizzy: FrameDef;
  /** seduto con lo stetoscopio al collo */
  visit: FrameDef;
  gulp: FrameDef;
  drink: FrameDef;
  /** annoiato, spalmato a terra; nascosto dietro le zampe */
  bored: FrameDef;
}
const N_SIT = 400 / 472;
const NINA_SET: FrameSet = {
  meal: [nAnnusa, nMangia, nSazio].map((x) => F(x, 1, 1)),
  idle: IDLE_F, smile: SMILE_F, walk: WALK_F, run: RUN_F,
  stalk: F(agguato0, 1, 440 / 280),
  jump: [F(jump0, 1, N_SIT), F(jump1, 1, N_SIT), F(jump4, 1, N_SIT), F(jump5, 1, N_SIT)],
  bat: BAT_F,
  roll: ROLL_F,
  belly: [pancia0, pancia1, pancia2].map((x) => F(x, 1.7, 689 / 342)),
  potty: F(bagno0, 1.2, 502 / 441),
  tug: F(tira0, 1.15, 462 / 361),
  sneak: [furtiva0, furtiva1, furtiva2, furtiva3, furtiva4, furtiva5, furtiva6, furtiva7].map((x) => F(x, 1, 493 / 256)),
  sick: F(malato0, 1, 452 / 403),
  visit: F(visita0, 1, 369 / 460), dizzy: F(stordito0, 1, 371 / 464), gulp: F(pillola0, 1, 402 / 483), drink: F(nBeve, 1, 1),
  bored: F(noia0, 1.37, 547 / 308),
  eat: EAT_F,
  groom: GROOM_F, brush: BRUSH_F,
  knead: KNEAD_F,
  stretch: STRETCH_F,
  yawn: YAWN_F,
  voice: MEOW_F,
  held: HELD_F,
  nanna: NANNA_F, jump8: JUMP8_F, roll4: ROLL4_F, purr: PURR_F,
  stretchSeq: STRETCH_SEQ_F,
  angry: ANGRY_F, angry2: ANGRY_F,
  happy: SMILE_F,
  love: LOVE_F,
  scared: SCARED_F,
  sad: SAD_F,
  drowsy: F(purr0, 1, N_SIT),
  hungry: F(affamata0, 1, N_SIT),
  tail: F(coda0, 1.2, 478 / 479),
  loaf: F(nanna5, 1, N_SIT), ready: F(agguato3, 1, 440 / 280),
  playBow: F(zampata0, 1, N_SIT),
  landPose: IDLE_F[0] as FrameDef,
  flightPro: F(jump1, 1, N_SIT),
  sleepPose: F(nanna6, 1, N_SIT),
  wakePose: F(nanna6, 1, N_SIT),
  nannaRitual: [F(sbadiglio0, 1, N_SIT), F(purr0, 1, N_SIT), F(nanna5, 1, N_SIT)],
};
/* Buddy: 66 fotogrammi dai 4 fogli sprite generati dalle foto di Alexander
   (sprite-src-buddy/, chroma-key + normalizzazione, QA fotogramma per
   fotogramma come Nina v10/v12). Stesse clip, adattate da cagnolino:
   trotto con coda che scodinzola, play-bow, abbaiata, leccatine,
   penzolamento con calcetti, nanna accucciata con rituale completo. */
const B_SIT = 400 / 460;
const BUDDY_SET: FrameSet = {
  meal: [bAnnusa, bMangia, bSazio].map((x) => F(x, 1, 1)),
  /* battito (1 e 2): solo occhi chiusi, stessa testa della posa base. Sguardo (4 e 5): occhi aperti
     (look-r li ha chiusi, resta tra gli asset). look-l è l'occhiolino. rest-0 ha la testa grande la metà: non si usa. */
  idle: [F(bIdle0, 1, B_SIT), F(bIdle1, 1, B_SIT), F(bIdle1, 1, B_SIT), F(bIdle3, 1, B_SIT),
         F(bIdle2, 1, B_SIT), F(bIdle3, 1, B_SIT)],
  wink: F(bLookL, 1, B_SIT),
  walk: [bWalk0, bWalk1, bWalk2, bWalk3, bWalk4, bWalk5, bWalk6, bWalk7].map((x) => F(x, 1, 460 / 330)),
  run: [bRun0, bRun1, bRun2, bRun3].map((x) => F(x, 1, 460 / 280)),
  stalk: F(bStalk1, 1, 460 / 290),
  jump: [F(bSalto1, 1, B_SIT), F(bLeap0, 1, B_SIT), F(bSalto3, 1, B_SIT), F(bSalto0, 1, B_SIT)],
  bat: [bBat0, bBat1].map((x) => F(x, 1, B_SIT)),
  roll: [bRoll0, bRoll1].map((x) => F(x, 1, 460 / 340)),
  belly: [bPancia0, bPancia1, bPancia2].map((x) => F(x, 1.9, 764 / 299)),
  potty: F(bBagno0, 1.3, 587 / 449),
  tug: F(bTira0, 1.13, 453 / 333),
  sneak: [bFurtiva0, bFurtiva1, bFurtiva2, bFurtiva3, bFurtiva4, bFurtiva5, bFurtiva6, bFurtiva7].map((x) => F(x, 1, 515 / 256)),
  sick: F(bMalato0, 1, 460 / 388),
  visit: F(bVisita0, 1, 378 / 458), dizzy: F(bStordito0, 1, 383 / 451), gulp: F(bPillola0, 1, 425 / 415), drink: F(bBeve, 1, 1),
  bored: F(bNoia0, 1.37, 547 / 328),
  eat: [F(bEat1, 1, B_SIT), F(bEat1, 1, B_SIT), F(bEat1, 1, B_SIT)],
  groom: [bGroom0, bGroom0].map((x) => F(x, 1, B_SIT)),
  brush: [bSpazzolatura0, bSpazzolatura1].map((x) => F(x, 1, B_SIT)),
  knead: [bImpasta0, bImpasta0, bImpasta0].map((x) => F(x, 1, B_SIT)),
  stretch: F(bStretch0, 1, 460 / 300),
  yawn: F(bYawn0, 1, B_SIT),
  voice: F(bBark0, 1, B_SIT),
  held: [bPenzola0, bPenzola1, bPenzola2, bPenzola3].map((x) => F(x, 1.42, 560 / 560)),
  nanna: [bNanna5, bNanna6, bNanna7, bNanna8, bNanna9, bNanna10].map((x) => F(x, 1.3, 460 / 420)),
  jump8: [F(bSalto0, 1.4, 460 / 320), F(bSalto1, 1.4, 460 / 320), F(bLeap0, 1.4, 460 / 320),
          F(bSalto2, 1.4, 460 / 320), F(bSalto3, 1.4, 460 / 320), F(bSalto3, 1.4, 460 / 320),
          F(bSalto4, 1.42, 460 / 300)],
  roll4: [F(bRoll0, 1.48, 460 / 340), F(bRoll1, 1.48, 460 / 340), F(bRoll0, 1.48, 460 / 340), F(bRoll1, 1.48, 460 / 340)],
  purr: [F(bIdle1, 1, B_SIT), F(bIdle2, 1, B_SIT), F(bIdle1, 1, B_SIT)],
  stretchSeq: [F(bStretch0, 1.42, 460 / 300), F(bStretch1, 1.42, 460 / 300)],
  angry: F(bArrabbiata0, 1, B_SIT), angry2: F(bArrabbiata0, 1, B_SIT),
  happy: F(bHappy0, 1, B_SIT), drowsy: F(bDrowsy0, 1, B_SIT), hungry: F(bEat1, 1, B_SIT),
  love: F(bAmore0, 1, B_SIT),
  scared: F(bSpaventata0, 1, B_SIT),
  sad: F(bTriste0, 1, B_SIT),
  tail: F(bCoda0, 1.17, 469 / 452),
  loaf: F(bNanna5, 1, 460 / 420), ready: F(bStalk1, 1, 460 / 290),
  playBow: F(bInvito0, 1, B_SIT),
  landPose: F(bIdle0, 1, B_SIT),
  flightPro: F(bLeap0, 1, B_SIT),
  sleepPose: F(bNanna7, 1, 460 / 420),
  wakePose: F(bNanna7, 1, 460 / 420),
  nannaRitual: [F(bYawn0, 1, B_SIT), F(bDrowsy0, 1, B_SIT), F(bNanna5, 1, 460 / 420)],
  chew: {
    bone: [bRosicchiaOsso0, bRosicchiaOsso1].map((x) => F(x, 1, 460 / 420)),
    slipper: [bRosicchiaPantofola0, bRosicchiaPantofola1].map((x) => F(x, 1, 460 / 420)),
  },
};
/* Cookie: 66 fotogrammi dai 4 fogli sprite generati dalle foto di Alexander
   (sprite-src-coniglio/, chroma-key + normalizzazione, QA fotogramma per
   fotogramma). Stesse clip, adattate da coniglietto: saltelli invece della
   camminata, binky con torsione, flop di lato, thump da arrabbiato, pappa
   con carota, pulizia del muso con le zampine, nanna accucciata con
   orecchie abbassate, penzolamento con zampette che calciano. */
const C_SIT = 400 / 480;
const COOKIE_SET: FrameSet = {
  meal: [cAnnusa, cMangia, cSazio].map((x) => F(x, 1, 1)),
  /* base frontale a occhi aperti, allineata al battito (1 socchiusi, 2 chiusi). Orecchio: idle-3.
     Sguardo: nonostante il nome, look-l è girato a destra (4) e look-r a sinistra (5). */
  idle: [F(cConiglioFoto, 1, C_SIT), F(cIdle0, 1, C_SIT), F(cIdle1, 1, C_SIT), F(cIdle3, 1, C_SIT),
         F(cLookL, 1, C_SIT), F(cLookR, 1, C_SIT)],
  smile: F(cHappy0, 1, C_SIT),
  walk: [cWalk0, cWalk1, cWalk2, cWalk3, cWalk4, cWalk5, cWalk6, cWalk7].map((x) => F(x, 1, 460 / 370)),
  run: [cRun0, cRun1, cRun2, cRun3].map((x) => F(x, 1, 460 / 330)),
  stalk: F(cStalk2, 1, 460 / 330),
  jump: [F(cSalto1, 1, 460 / 340), F(cLeap0, 1, 460 / 340), F(cSalto2, 1, 460 / 340), F(cSalto3, 1, 460 / 340)],
  bat: [F(cBat0, 1, C_SIT), F(cBat1, 1, C_SIT)],
  roll: [cRoll0, cRoll1].map((x) => F(x, 1, 460 / 340)),
  belly: [cPancia0, cPancia1, cPancia2].map((x) => F(x, 1.7, 688 / 290)),
  potty: F(cBagno0, 1.05, 513 / 444),
  tug: F(cTira0, 1.2, 479 / 299),
  sneak: [cFurtiva0, cFurtiva1, cFurtiva2, cFurtiva3, cFurtiva4, cFurtiva5, cFurtiva6, cFurtiva7].map((x) => F(x, 1, 479 / 241)),
  sick: F(cMalato0, 1, 470 / 353),
  visit: F(cVisita0, 1, 233 / 476), dizzy: F(cStordito0, 1, 251 / 471), gulp: F(cPillola0, 1, 237 / 483), drink: F(cBeve, 1, 1),
  bored: F(cNoia0, 1.29, 515 / 297),
  eat: [cEat1, cEat1, cEat1].map((x) => F(x, 1, C_SIT)),
  groom: [cGroom0, cGroom0].map((x) => F(x, 1, C_SIT)),
  brush: [cSpazzolatura0, cSpazzolatura1].map((x) => F(x, 1, C_SIT)),
  knead: [F(cBat1, 1, C_SIT), F(cIdle0, 1, C_SIT), F(cBat1, 1, C_SIT)],
  stretch: F(cStretch0, 1.48, 460 / 340),
  yawn: F(cNanna0, 1, C_SIT),
  voice: F(cBark0, 1, C_SIT),
  held: [cPenzola0, cPenzola1, cPenzola2, cPenzola3].map((x) => F(x, 1.02, 480 / 600)),
  nanna: [cNanna0, cNanna4, cNanna6, cNanna7, cNanna8, cNanna9, cNanna10].map((x) => F(x, 1.3, 460 / 420)),
  jump8: [F(cSalto0, 1.42, 460 / 340), F(cSalto1, 1.42, 460 / 340), F(cSalto2, 1.42, 460 / 340),
          F(cSalto2, 1.42, 460 / 340), F(cSalto3, 1.42, 460 / 340), F(cSalto3, 1.42, 460 / 340),
          F(cSalto4, 1.42, 460 / 340)],
  roll4: [F(cRoll0, 1.48, 460 / 340), F(cRoll1, 1.48, 460 / 340), F(cRoll0, 1.48, 460 / 340), F(cRoll1, 1.48, 460 / 340)],
  purr: [F(cHappy0, 1, C_SIT), F(cIdle0, 1, C_SIT), F(cIdle1, 1, C_SIT)],
  stretchSeq: [F(cStretch0, 1.48, 460 / 340), F(cStretch1, 1.48, 460 / 340)],
  angry: F(cArrabbiata1, 1, C_SIT), angry2: F(cArrabbiata1, 1, C_SIT),
  happy: F(cHappy0, 1, C_SIT), drowsy: F(cSonnolenta0, 1, C_SIT), hungry: F(cFame0, 1, 236 / 474),
  love: F(cAmore0, 1, C_SIT),
  scared: F(cSpaventata0, 1, C_SIT),
  sad: F(cTriste0, 1, C_SIT),
  tail: F(cCoda0, 1.16, 464 / 484),
  loaf: F(cRest0, 1, C_SIT), ready: F(cStalk2, 1, 460 / 330),
  playBow: F(cInvito0, 1, C_SIT),
  landPose: F(cConiglioFoto, 1, C_SIT),
  flightPro: F(cLeap0, 1, 460 / 340),
  sleepPose: F(cNanna6, 1, C_SIT),
  wakePose: F(cNanna6, 1, C_SIT),
  nannaRitual: [F(cIdle1, 1, C_SIT), F(cNanna0, 1, C_SIT), F(cRest0, 1, C_SIT)],
};
const setDefs = (set: FrameSet): FrameDef[] => [
  set.angry, set.angry2, set.love, set.scared, set.sad, set.happy, set.drowsy, set.hungry, set.stretch, set.yawn, set.voice, set.loaf, set.ready,
  ...(set.smile ? [set.smile] : []), ...(set.wink ? [set.wink] : []),
  set.playBow, set.landPose, set.flightPro, set.sleepPose, set.wakePose, ...set.nannaRitual,
  ...set.idle, ...set.walk, ...set.run, set.stalk, ...set.jump, ...set.bat,
  ...set.roll, ...set.eat, ...set.meal, ...set.groom, ...(set.brush ?? []), ...set.knead, ...set.held, ...set.nanna,
  ...set.jump8, ...set.roll4, ...set.belly, set.potty, set.tug, ...set.sneak, set.sick, set.dizzy, set.visit, set.gulp, set.drink, set.bored, set.tail, ...set.purr, ...set.stretchSeq,
  ...(set.chew ? [...set.chew.bone, ...set.chew.slipper] : []),
];
const REST_INDEX = { base: 0, half: 1, closed: 2, ear: 3, right: 4, left: 5 } as const;
export function restFrameOf(set: FrameSet, pose: RestPose): FrameDef {
  return (pose === "smile" ? set.smile : pose === "wink" ? set.wink : set.idle[REST_INDEX[pose]]) ?? (set.idle[0] as FrameDef);
}
/** I disegni delle figure «come si gioca»: gli stessi fotogrammi del gioco. */
function guideFramesOf(set: FrameSet): GuideFrames {
  const src = (d: FrameDef | undefined) => (d ?? (set.idle[0] as FrameDef)).src;
  return {
    sit: src(set.idle[0]), crouch: src(set.stalk), leap: src(set.flightPro), run: src(set.run[0]), walk: src(set.walk[1]),
    bat: src(set.bat[0]), bow: src(set.playBow), tug: src(set.tug), happy: src(set.happy), chew: set.chew?.bone[1]?.src,
  };
}
/** Gesti di riposo che un personaggio non può fare: manca l'immagine. */
export const REST_MISSING: Record<CharacterId, ReadonlySet<RestPose>> = {
  nina: new Set<RestPose>(["wink"]), buddy: new Set<RestPose>(["smile"]), cookie: new Set<RestPose>(["wink"]),
};
/** Misure della posa di pappa di un fotogramma; undefined per tutte le altre pose. */
const MEAL_OF = new Map<FrameDef, MealPose>(
  ([["nina", NINA_SET], ["buddy", BUDDY_SET], ["cookie", COOKIE_SET]] as const)
    .flatMap(([ch, set]) => [...set.meal.map((d, i) => [d, MEAL_POSES[ch][i] as MealPose] as const), [set.drink, DRINK_POSE[ch]] as const]),
);
/* v18: insiemi di appartenenza per specie. Un FrameDef può apparire sul canvas SOLO se
   fa parte del FrameSet della specie attiva (niente lastGoodDef o touchPose di altri!). */
const SPECIES_FRAME_SETS: Record<CharacterId, Set<FrameDef>> = {
  nina: new Set<FrameDef>(setDefs(NINA_SET)),
  buddy: new Set<FrameDef>(setDefs(BUDDY_SET)),
  cookie: new Set<FrameDef>(setDefs(COOKIE_SET)),
};
function belongsToSpecies(d: FrameDef | null | undefined, ch: CharacterId): boolean {
  return !!d && SPECIES_FRAME_SETS[ch].has(d);
}
function frameReadySafe(d: FrameDef | null | undefined): boolean {
  return !!d && !d.broken && !!d.img && d.img.complete && d.img.naturalWidth > 0;
}
function isFloppyCookieFrame(d: FrameDef): boolean {
  // L'oggetto FrameDef non contiene più questi URL in COOKIE_SET; in più in E2E controlliamo
  // anche l'appartenenza stretta all'insieme FrameDef di COOKIE_SET.
  return !belongsToSpecies(d, "cookie");
}
/* Le 3 vecchie pose coniglio col muso da beagle non devono mai finire neppure per errore nei set di nessuno. */

/* ---------- Nina viva in chat (v11) ----------
   Le azioni che Nina "scriveva" tra asterischi ora le esegue davvero:
   miniatura animata con le stesse clip del gioco, cuoricini inclusi. */
export type ChatAction = "testatina" | "fusa" | "impastamento" | "miagolio" | "stiracchiamento" | "salto" | "nessuna";
type ChatPose = ChatAction | "pensando" | "saluto";

export const EMOTION_META: Record<Emotion, { label: string; icon: string; ring: string; ring2: string; dash: number[]; speed: number }> = {
  arrabbiata: { label: "Arrabbiata", icon: "💢", ring: "#e11d48", ring2: "#fb923c", dash: [], speed: 90 },
  amore: { label: "Piena d'affetto", icon: "💗", ring: "#ec4899", ring2: "#f9a8d4", dash: [], speed: 26 },
  felice: { label: "Felice", icon: "✨", ring: "#f59e0b", ring2: "#fde68a", dash: [14, 7], speed: 44 },
  triste: { label: "Giù di morale", icon: "💧", ring: "#64748b", ring2: "#93c5fd", dash: [6, 8], speed: 12 },
  spaventata: { label: "Spaventata", icon: "💦", ring: "#8b5cf6", ring2: "#c4b5fd", dash: [3, 6], speed: 120 },
  annoiata: { label: "Annoiata", icon: "🥱", ring: "#94a3b8", ring2: "#cbd5e1", dash: [5, 9], speed: 8 },
  affamata: { label: "Affamata", icon: "🐟", ring: "#f97316", ring2: "#fbbf24", dash: [10, 6], speed: 52 },
  assonnata: { label: "Assonnata", icon: "💤", ring: "#6366f1", ring2: "#a5b4fc", dash: [12, 8], speed: 10 },
  serena: { label: "Serena", icon: "🐾", ring: "#34d399", ring2: "#a7f3d0", dash: [], speed: 16 },
  malata: { label: "Malata", icon: "🤒", ring: "#0ea5b7", ring2: "#a5f3fc", dash: [4, 7], speed: 9 },
  dorme: { label: "Dorme beata", icon: "🌙", ring: "#818cf8", ring2: "#c7d2fe", dash: [2, 7], speed: 7 },
};
export function emotionLabelFor(e: Emotion, masc: boolean): string {
  if (!masc) return EMOTION_META[e].label;
  switch (e) {
    case "arrabbiata": return "Arrabbiato";
    case "amore": return "Pieno d'affetto";
    case "felice": return "Felice";
    case "triste": return "Giù di morale";
    case "spaventata": return "Spaventato";
    case "annoiata": return "Annoiato";
    case "affamata": return "Affamato";
    case "assonnata": return "Assonnato";
    case "serena": return "Sereno";
    case "malata": return "Malato";
    case "dorme": return "Dorme beato";
  }
}



const GRAV = 2400;
const clampN = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
const pickFrom = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)] as T;

export type CharacterId = "nina" | "buddy" | "cookie";
export interface CharacterDef {
  id: CharacterId; name: string; desc: string; masc: boolean;
  frames: FrameSet; say: Record<keyof typeof SAY, string[]>;
  thumb: string; voiceSound: "meow" | "bark" | "squeak";
  foodIcon: string; ballIcon: string; mischiefIcon: string;
  foodParticle: "fish" | "bone" | "carrot"; ballParticle: "yarn" | "ball" | "carrot";
  grabHint: string; kneadSay: string; ballSay: string;
  angryMoodSay: string; sleepSay: string; tailCaughtSay: string;
  runDoneSay: string; askCuddleFallbackSay: string;
}
/* Registro personaggi: un terzo personaggio si aggiunge qui con il suo
   set di clip e le sue battute, senza toccare il motore. */
export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  nina: {
    id: "nina", name: "Nina", desc: "Gattina di peluche bianco e nero", masc: false,
    frames: NINA_SET, say: SAY, thumb: idle0, voiceSound: "meow",
    foodIcon: "🐟", ballIcon: "🧶", mischiefIcon: "😼",
    foodParticle: "fish", ballParticle: "yarn",
    grabHint: "Accarezzala · se la tieni sollevata si arrabbia sempre di più · tocca le panche e ci salirà · muovi il dito e ti inseguirà · tocca in alto e salterà",
    kneadSay: "Impastiamo un po'… fusa fusa.",
    ballSay: "{nome}, ti porto il gomitolo: giochiamo?",
    angryMoodSay: "Grrr… oggi sono di cattivo umore, {nome}.",
    sleepSay: "Buonanotte, {nome}… mi accuccio.",
    tailCaughtSay: "Presa! …era la mia coda.",
    runDoneSay: "Uff… che corsa, {nome}!",
    askCuddleFallbackSay: "Va bene, impasto da sola… per ora.",
  },
  buddy: {
    id: "buddy", name: "Buddy", desc: "Cagnolino golden, collare rosso e medaglietta a osso", masc: true,
    frames: BUDDY_SET, say: SAY_BUDDY, thumb: bBuddyFoto, voiceSound: "bark",
    foodIcon: "🦴", ballIcon: "🎾", mischiefIcon: "🥿",
    foodParticle: "bone", ballParticle: "ball",
    grabHint: "Accarezzalo · se lo tieni sollevato si arrabbia sempre di più · tocca le panche e ci salirà · muovi il dito e ti inseguirà scodinzolando · tocca in alto e salterà",
    kneadSay: "Zampata affettuosa… scodinzolo!",
    ballSay: "{nome}, ti porto la pallina: giochiamo? Bau!",
    angryMoodSay: "Grrr… oggi sono di cattivo umore, {nome}.",
    sleepSay: "Buonanotte, {nome}… mi accuccio e sogno ossa.",
    tailCaughtSay: "Presa! …era la mia coda. Bau!",
    runDoneSay: "Uff… che corsa, {nome}! Bau!",
    askCuddleFallbackSay: "Va bene, mi accuccio da solo… per ora.",
  },
  cookie: {
    id: "cookie", name: "Cookie", desc: "Coniglietto bianco e marrone chiaro, orecchie lunghe", masc: true,
    frames: COOKIE_SET, say: SAY_COOKIE, thumb: cConiglioFoto, voiceSound: "squeak",
    foodIcon: "🥕", ballIcon: "🥕", mischiefIcon: "🐰",
    foodParticle: "carrot", ballParticle: "carrot",
    grabHint: "Accarezzalo · se lo tieni sollevato si arrabbia sempre di più · tocca le panche e ci salirà · muovi il dito e ti inseguirà a saltelli · tocca in alto e farà un binky",
    kneadSay: "Zampette che impastano… fusa dolci.",
    ballSay: "{nome}, ti porto la carota-gioco: giochiamo?",
    angryMoodSay: "Thump… oggi sono di cattivo umore, {nome}.",
    sleepSay: "Buonanotte, {nome}… mi accuccio con le orecchie abbassate.",
    tailCaughtSay: "Presa! …era la mia codina.",
    runDoneSay: "Uff… che saltelli, {nome}!",
    askCuddleFallbackSay: "Va bene, faccio il flop da solo… per ora.",
  },
};

interface Particle { id: number; x: number; y: number; kind: "heart" | "fish" | "yarn" | "star" | "bone" | "ball" | "carrot" | "anger" | "tear" | "sweat" | "sparkle" | "zzz"; dx: number; size: number }

/** il giocattolo da muovere a mano: ognuno ha il suo */
const TOY_LABEL: Record<CharacterId, string> = { nina: "Gomitolo", buddy: "Pallina a mano", cookie: "Carotina" };
/** pulsante di un gioco nel menu: disegno sopra e nome sotto; con il telefono girato affiancati, per restare basso */
const PICK = "pet-game-choice flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl bg-[#fff1f6] px-1.5 py-1.5 text-xs font-semibold text-[#5a2b47] ring-1 ring-pink-100 active:scale-95 landscape:flex-row landscape:gap-2.5";
interface SessionViewData { id: string; kind: string; punti: number; vite: number; serie: number; gauge?: number; scudo?: boolean }

export function App() {
  const queryClient = useQueryClient();
  const cancelPetQuery = () => { void queryClient.cancelQueries({ queryKey: ["pet"] }); };
  const [message, setMessage] = useState<{ text: string; nonce: number; leaving?: boolean } | null>(null);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [ballOn, setBallOn] = useState(false);
  /* v23: picker dei giochi, oggetto della sessione in corso, dispetti da rimettere a posto */
  const [playPicker, setPlayPicker] = useState(false);
  const [progressOpen, setProgressOpen] = useState(false);
  const progressFromShortcutRef = useRef(false);
  useEffect(() => { if (!playPicker) setProgressOpen(false); }, [playPicker]);
  useEffect(() => {
    const h = window.setInterval(() => {
      const ss = sim.current.session;
      setSessionView((prev) => {
        if (!ss) return prev === null ? null : null;
        const next: SessionViewData = {
          id: ss.id, kind: ss.prop.kind, punti: ss.punti, vite: ss.vite, serie: ss.serie, scudo: ss.scudo,
          gauge: ss.gauge === undefined ? undefined : Math.round(ss.gauge * 50) / 50,
        };
        return prev && (Object.keys(next) as (keyof SessionViewData)[]).every((k) => prev[k] === next[k]) ? prev : next;
      });
    }, 90);
    return () => window.clearInterval(h);
  }, []);
  /* solo ciò che cambia l'interfaccia (punteggio, tipo di oggetto): le posizioni le disegna SessionLayer a ogni fotogramma */
  const [sessionView, setSessionView] = useState<null | SessionViewData>(null);
  const sessionLayerRef = useRef<SessionLayerHandle | null>(null);
  const [sessionResult, setSessionResult] = useState<null | SessionResultView>(null);
  const [gameRecords, setGameRecords] = useState<GameRecords>(EMPTY_RECORDS);
  const [ritual, setRitual] = useState<Ritual | null>(null);
  const [firstMinuteOpen, setFirstMinuteOpen] = useState(false);
  const [firstMinuteStep, setFirstMinuteStep] = useState<"cuddle" | "game" | "done">("cuddle");
  const [firstMinuteStars, setFirstMinuteStars] = useState(0);
  const [firstMinuteInterrupted, setFirstMinuteInterrupted] = useState(false);
  const [firstMinuteRecorded, setFirstMinuteRecorded] = useState(false);
  const firstMinuteGameRef = useRef(false);
  /* v23: mondo della casa (oggetti, sporco, cure) letto dalla mente ogni 300 ms, solo se cambia */
  const [homeView, setHomeView] = useState<null | { world: WorldState; day: number }>(null);
  const [wallUi, setWallUi] = useState(() => Date.now());
  useEffect(() => {
    const h = window.setInterval(() => setWallUi(Date.now()), 1000);
    return () => window.clearInterval(h);
  }, []);
  useEffect(() => {
    const h = window.setInterval(() => {
      const now = Date.now();
      const w = sim.current.mindMeta.mondo ?? createWorld(now);
      const day = dayNumber(now, w.primoGiornoMs);
      setHomeView((prev) => (prev && prev.day === day && JSON.stringify(prev.world) === JSON.stringify(w) ? prev : { world: w, day }));
    }, 300);
    return () => window.clearInterval(h);
  }, []);
  const checkupRef = useRef<() => void>(() => {});
  /** lo spavento per cui ha già spiegato il cerotto */
  const plasterToldRef = useRef(0);
  const healthNewsRef = useRef<(news: "hurt" | "shield" | "hungry" | "ill" | "late" | "soon") => void>(() => {});
  const scheduleMindRef = useRef<() => void>(() => {});
  const handleSessionEventRef = useRef<(id: SessionId, event: SessionEvent, sess: SessionState) => void>(() => {});
  const autonomyEventRef = useRef<(mode: string, character: CharacterId) => void>(() => {});
  const engineCareEventRef = useRef<(action: "feed" | "cuddle" | "groom" | "play" | "sleep" | "wake" | "tap", eventId?: string) => void>(() => {});
  /* vuota quando la chiede, piena quando gliela servi */
  const [bowlOn, setBowlOn] = useState<false | "vuota" | "piena" | "acqua">(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState("");
  const [spritesReady, setSpritesReady] = useState(false);
  const [sleepUi, setSleepUi] = useState<boolean | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [nameError, setNameError] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [localName, setLocalName] = useState<string | null>(null);
  const [mustGiveName, setMustGiveName] = useState(false);
  const mustGiveNameRef = useRef(false);
  mustGiveNameRef.current = mustGiveName;
  const [activeProfileId, setActiveProfileId] = useState<string>("");
  const activeProfileIdRef = useRef<string>("");
  activeProfileIdRef.current = activeProfileId;
  /* Durante un reset non si mette in coda una nuova sync: quelle già partite vengono
     attese, poi il reset diventa il confine persistente della mente. */
  const mindResetBarrierRef = useRef(0);
  /* giochi vinti prima dei premi: restano aperti */
  const [keptGames, setKeptGames] = useState<GameId[]>([]);
  const keptGamesRef = useRef<GameId[]>(keptGames);
  keptGamesRef.current = keptGames;
  const [gain, setGain] = useState<{ text: string; id: number } | null>(null);
  useEffect(() => { if (!gain) return; const t = window.setTimeout(() => setGain(null), 2600); return () => window.clearTimeout(t); }, [gain]);
  const [lockedTap, setLockedTap] = useState<GameId | null>(null);
  /** quando un oggetto della stanza farà di nuovo effetto (`performance.now()`): serve solo a farlo luccicare, l'attesa vera la conta il server */
  const objectReadyRef = useRef<Partial<Record<RoomObjectId, number>>>({});
  useEffect(() => {
    const records = loadRecords(activeProfileId);
    setGameRecords(records); setKeptGames(loadKeptOpen(activeProfileId, records)); setSessionResult(null);
    setGain(null); objectReadyRef.current = {}; /* le attese degli oggetti sono di chi gioca */
  }, [activeProfileId]);
  const [profilesList, setProfilesList] = useState<ProfileSummaryItem[]>([]);
  const [profileBusy, setProfileBusy] = useState(false);
  const [addingProfile, setAddingProfile] = useState(false);
  const [newProfileName, setNewProfileName] = useState("");
  const [profileNotice, setProfileNotice] = useState("");
  const bootProfileDoneRef = useRef(false);
  const chatSaveReadyRef = useRef(false);
  const nameSavingUntilRef = useRef(0);
  const [playUi, setPlayUi] = useState(false);
  const [careMenuOpen, setCareMenuOpen] = useState(false);
  const [foodMenuOpen, setFoodMenuOpen] = useState(false);
  const [renameForId, setRenameForId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // All'apertura di Impostazioni ricarica la lista profili aggiornata dal server per QUESTA scheda
  // (cosi' vedi anche profili creati/rinominati/eliminati da altre schede senza cambiare il tuo profilo attivo).
  useEffect(() => {
    if (!settingsOpen) return;
    let alive = true;
    void apiProfile.profileList({ id: activeProfileIdRef.current || undefined })
      .then((r) => { if (alive && activeProfileIdRef.current) setProfilesList(r.profiles); })
      .catch(() => {});
    return () => { alive = false; };
  }, [settingsOpen]);
  const settingsOpenRef = useRef(false);
  settingsOpenRef.current = settingsOpen;
  const [draftTraits, setDraftTraits] = useState<Sim["traits"] | null>(null);
  const [draftSize, setDraftSize] = useState(1);
  const [settingsNotice, setSettingsNotice] = useState("");
  const [emotionUi, setEmotionUi] = useState<Emotion>("serena");
  const [characterUi, setCharacterUi] = useState<CharacterId>("nina");
  useEffect(() => { setProgressOpen(false); setRitual(null); }, [characterUi, activeProfileId]);
  const [ringUi, setRingUi] = useState<boolean>(() => readRingPrefs().enabled ?? false);
  const [ringStyleUi, setRingStyleUi] = useState<RingStyleId>(() => readRingPrefs().style);
  const ringPinnedRef = useRef<boolean>(readRingPrefs().enabled !== null);
  const [petNamesUi, setPetNamesUi] = useState<Record<CharacterId, string>>({ nina: "Nina", buddy: "Buddy", cookie: "Cookie" });
  const [petNameDrafts, setPetNameDrafts] = useState<Record<CharacterId, string>>({ nina: "Nina", buddy: "Buddy", cookie: "Cookie" });
  const [petNameErrors, setPetNameErrors] = useState<Partial<Record<CharacterId, string>>>({});
  const petNamesRef = useRef<Record<CharacterId, string>>({ nina: "Nina", buddy: "Buddy", cookie: "Cookie" });
  const lastLineRef = useRef<Record<string, string>>({});
  const characterOverrideUntil = useRef(0);
  const withPetName = (def: CharacterDef): CharacterDef => ({ ...def, name: petNamesRef.current[def.id] });
  const charDef = { ...CHARACTERS[characterUi], name: petNamesUi[characterUi] };
  const sayLines = () => CHARACTERS[sim.current.character].say;
  /* frasi mai uguali due volte di fila, per personaggio e situazione */
  const pickLine = (key: keyof typeof SAY): string => {
    const lines = sayLines()[key];
    const id = `${sim.current.character}:${key}`;
    const fresh = lines.filter((l) => l !== lastLineRef.current[id]);
    const chosen = pickFrom(fresh.length ? fresh : lines);
    lastLineRef.current[id] = chosen;
    return chosen;
  };
  const curDef = () => withPetName(CHARACTERS[sim.current.character]);
  const [energyUi, setEnergyUi] = useState<number | null>(null);
  const [statsUi, setStatsUi] = useState<Stats3 & { anger: number; boredom: number; coat: number }>({ ...BASE_NEEDS, anger: 0, boredom: 0, coat: 78 });
  const [wideRoomUi, setWideRoomUi] = useState<boolean>(() => typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(WIDE_MEDIA_QUERY).matches : false);
  const [ambientPhaseUi, setAmbientPhaseUi] = useState(() => ambientStyleAtDate(new Date()).phase);
  const ambientPhaseRef = useRef(ambientPhaseUi);
  ambientPhaseRef.current = ambientPhaseUi;
  const wideRoomRef = useRef<boolean>(wideRoomUi);
  const roomImgRef = useRef<HTMLImageElement>(null);
  wideRoomRef.current = wideRoomUi;

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(WIDE_MEDIA_QUERY);
    const onChange = () => { setWideRoomUi(mq.matches); };
    setWideRoomUi(mq.matches);
    try { mq.addEventListener("change", onChange); } catch { (mq as MediaQueryList & { addListener?: (cb: () => void) => void }).addListener?.(onChange); }
    return () => {
      try { mq.removeEventListener("change", onChange); } catch { (mq as MediaQueryList & { removeListener?: (cb: () => void) => void }).removeListener?.(onChange); }
    };
  }, []);
  const saveCharTimer = useRef<number | undefined>(undefined);
  const [chatOpen, setChatOpen] = useState(false);
  const chatOpenRef = useRef(false);
  chatOpenRef.current = chatOpen;
  const [chatMsgs, setChatMsgs] = useState<{ role: "user" | "nina"; text: string; viaDuck?: boolean }[]>([]);
  /** pulsanti sotto l'ultima risposta: valgono finché quel messaggio resta l'ultimo */
  const [chatOffers, setChatOffers] = useState<{ under: object; items: ChatOffer[] } | null>(null);
  /** gioco aperto dalla chat: alla fine il peluche ne parla anche lì */
  const chatGameRef = useRef<GameId | null>(null);
  const chatMsgsRef = useRef(chatMsgs);
  chatMsgsRef.current = chatMsgs;
  const chatOwnerIdRef = useRef<string>("");
  const chatGenerationRef = useRef(0);
  const chatCacheRef = useRef<Record<string, { role: "user" | "nina"; text: string; viaDuck?: boolean }[]>>({});
  const [chatDraft, setChatDraft] = useState("");
  const [chatError, setChatError] = useState("");
  const [chatPose, setChatPose] = useState<{ pose: ChatPose; nonce: number }>({ pose: "saluto", nonce: 0 });
  /** ultimo gesto fatto in chat; null = chat aperta senza dirsi niente */
  const lastChatActionRef = useRef<ChatAction | null>(null);
  /* Un'offerta scelta subito dopo il saluto non deve essere sovrascritta dal timer del saluto. */
  const chatGreetingTimerRef = useRef<number | null>(null);
  const cancelChatGreeting = () => {
    if (chatGreetingTimerRef.current !== null) {
      window.clearTimeout(chatGreetingTimerRef.current);
      chatGreetingTimerRef.current = null;
    }
  };
  const chatCharacterRef = useRef<CharacterId | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const greetedRef = useRef(false);
  const [soundOn, setSoundOn] = useState<boolean>(() => {
    try { return window.localStorage.getItem("nina-suoni") === "on"; } catch { return false; }
  });
  const [vibrationOn, setVibrationOn] = useState<boolean>(() => {
    try { return window.localStorage.getItem("nina-vibrazione") === "on"; } catch { return false; }
  });
  const vibrationRef = useRef(vibrationOn);
  vibrationRef.current = vibrationOn;
  const feedback = (event: "grab" | "point" | "cuddle") => { vibrateFeedback(vibrationRef.current, event); };

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const zzzRef = useRef<HTMLDivElement | null>(null);
  /* fumetti: misura, lato scelto e tutto quello che non devono coprire (`data-avoid`) */
  const bubbleSpot = useRef<{ w: number; h: number; side: BubbleSide | null }>({ w: 0, h: 0, side: null });
  const wishSpot = useRef<{ w: number; h: number; side: BubbleSide | null }>({ w: 0, h: 0, side: null });
  const avoidRef = useRef<Box[]>([]);
  /* Il tunnel si sposta a ogni giro: la sua area va riletta dopo paint, non solo al layout. */
  const tunnelAvoidRef = useRef<Box | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const buttonsRef = useRef<HTMLDivElement | null>(null);
  const [topUi, setTopUi] = useState({ right: 316, bottom: 79, left: 282, under: 54 }); /* bordi della scheda e dei pulsanti in alto */
  const dockRef = useRef<HTMLElement | null>(null);
  /** bordo di sopra della barra dei pulsanti */
  const [dockTop, setDockTop] = useState(Infinity);
  const measureUi = () => {
    avoidRef.current = Array.from(document.querySelectorAll("[data-avoid]"), (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }).filter((b) => b.w > 0);
    const r = cardRef.current?.getBoundingClientRect(), k = buttonsRef.current?.getBoundingClientRect();
    if (r && k) setTopUi((c) => (c.right === r.right && c.bottom === r.bottom && c.left === k.left && c.under === k.bottom ? c : { right: r.right, bottom: r.bottom, left: k.left, under: k.bottom }));
    setDockTop(dockRef.current?.getBoundingClientRect().top ?? Infinity);
  };
  const ballRef = useRef<HTMLDivElement | null>(null);
  const ballToyRef = useRef<HTMLDivElement | null>(null);
  const ballShadowRef = useRef<HTMLDivElement | null>(null);
  const bowlRef = useRef<HTMLDivElement | null>(null);
  const thoughtRef = useRef<HTMLDivElement | null>(null);
  const thoughtTextRef = useRef<HTMLSpanElement | null>(null);
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;
  useEffect(() => { petSounds.setEnabled(soundOn); }, [soundOn]);
  const sizeRef = useRef({ w: 390, h: 700, dpr: 1 });
  const sceneLoopBridgeRef = useRef<SceneLoopBridge | null>(null);
  useSceneLoop(sceneLoopBridgeRef);
  const msgTimer = useRef<number | undefined>(undefined);

  const sim = useRef<Sim>({
    x: 195, y: 560, vx: 0, vy: 0, dir: 1, face: 1,
    mode: "sit", modeEnd: 0, modeTime: 0, lastMode: "sit",
    nextThink: 0, targetX: 195, speed: 80,
    finger: null, grabDX: 0, grabDY: 0, grabMoved: 0, grabStart: 0,
    samples: [], rotSmooth: 0,
    theta: 0, omega: 0, kickPhase: 0,
    anchor: { x: 195, y: 440 }, anchorVel: { x: 0, y: 0 },
    prevAnchor: { x: 195, y: 440 }, prevAnchorVel: { x: 0, y: 0 },
    landImpact: 0,
    airTarget: null, ball: null, bowlUntil: 0, bowlX: 0,
    lastCatchMsg: 0, lastTapCall: 0, rollStart: 0,
    sleeping: false, ...BASE_NEEDS, ready: false, modeStartWall: 0, sleepOverrideUntil: 0, lastPointerAt: 0,
    name: "", traits: { ...NEUTRAL_TRAITS },
    sizeScale: 1, sleepSince: 0, character: "nina", emotionRing: readRingPrefs().enabled ?? false,
    ringStyle: readRingPrefs().style, lastLocalActionAt: -99999,
    emotion: "serena", emotionUntil: 0, emotionOverride: null,
    emotionSince: 0, emotionIntensity: 40, lastEmotionParticle: 0,
    rewards: { feed: 0, cuddle: 0, play: 0, tap: 0 }, recentModes: [], game: null, brainInfo: null,
    needs: { curiosita: 35, noia: 30, coccole: 35 },
    annoyance: 0, liftTimes: [], anger: 0, angerGoal: 0, sulking: false, liftAngry: false, liftFromY: 0, level: 0, hop: null, route: null, depth: 1, mindAcc: 0, mindMeta: initialMindMeta(), lastAngryAt: 0, lastInteract: 0, lastCall: 0, noAutoSleepUntil: 0, hideSide: 1, zoomLegs: 0,
    thought: null,
    rest: newRest(0),
    hover: null,
    clip: "idle", clipTime: 0, phase: 0,
    curDef: IDLE_F[0] as FrameDef, lastGoodDef: null,
    prevDrawDef: null, fadeStart: -9999, visBob: 0, visRot: 0,
    lastRenderedDef: null, lastRenderedPrev: null, lastRenderedCh: "nina" as CharacterId,
    gameNextBinky: 0, gameJumpAt: 0, gameLastNudge: 0,
    smoothW: 104, smoothH: 123,
  });

  // Caricamento iniziale dei profili del server e aggancio di QUESTA scheda al suo profilo:
  // ogni richiesta successiva invia x-nina-profile-id, così due persone da due dispositivi non si sovrascrivono mai.
  useEffect(() => {
    let alive = true;
    const tabStored = getTabProfileId();
    apiProfile.profileList({ id: tabStored || undefined })
      .then((res) => {
        if (!alive) return;
        const chosen = tabStored && res.profiles.some((pr) => pr.id === tabStored) ? tabStored : res.activeId;
        setTabProfileId(chosen);
        void queryClient.invalidateQueries({ queryKey: ["pet"] });
        activeProfileIdRef.current = chosen;
        setActiveProfileId(chosen);
        setProfilesList(res.profiles);
        chatOwnerIdRef.current = chosen;
        const initChat = Array.isArray(res.chat) ? res.chat : [];
        chatCacheRef.current[chosen] = initChat;
        chatProfileApplyGuard(chosen);
        setChatMsgs(initChat);
        bootProfileDoneRef.current = true;
        window.setTimeout(() => { if (alive) chatSaveReadyRef.current = true; }, 500);
        const prof = res.profiles.find((pr) => pr.id === chosen);
        if (!prof || !prof.name.trim()) {
          mustGiveNameRef.current = true;
          setMustGiveName(true);
        }
      })
      .catch(() => { if (alive) bootProfileDoneRef.current = true; });
    return () => { alive = false; };
  }, []);

  /** Invalida le risposte già in volo quando cambia il contesto della chat.
   *  La mutazione React Query non annulla la promise: senza questa generazione una risposta
   *  vecchio potrebbe finire nella chat del profilo o del personaggio successivo. */
  function chatProfileApplyGuard(id: string) {
    chatGenerationRef.current += 1;
    chatOwnerIdRef.current = id;
    chatCharacterRef.current = sim.current.character;
    lastChatActionRef.current = null;
    setChatOffers(null);
  }

  function chatCharacterApplyGuard(character: CharacterId) {
    if (chatCharacterRef.current === character) return;
    chatGenerationRef.current += 1;
    chatCharacterRef.current = character;
    lastChatActionRef.current = null;
    setChatOffers(null);
  }

  function chatResponseIsCurrent(v: { profileAtSend: string; characterAtSend: CharacterId; generationAtSend: number }): boolean {
    return Boolean(v.profileAtSend)
      && v.generationAtSend === chatGenerationRef.current
      && v.profileAtSend === activeProfileIdRef.current
      && v.profileAtSend === chatOwnerIdRef.current
      && v.characterAtSend === sim.current.character
      && v.characterAtSend === chatCharacterRef.current;
  }

  type AsyncProfileContext = { profile: string; generation: number };
  const asyncProfileContext = (): AsyncProfileContext => ({
    profile: activeProfileIdRef.current || getTabProfileId(),
    generation: chatGenerationRef.current,
  });
  const asyncProfileContextIsCurrent = (context: AsyncProfileContext): boolean =>
    context.profile === (activeProfileIdRef.current || getTabProfileId())
    && context.generation === chatGenerationRef.current;

  // Salva con calma l'ultima versione della chat sul profilo a cui appartiene (mai sopra un altro!).
  useEffect(() => {
    if (!chatSaveReadyRef.current || !chatOwnerIdRef.current) return;
    const ownerForSave = chatOwnerIdRef.current;
    const snapshot = chatMsgs.slice(-60);
    const timer = window.setTimeout(() => {
      void apiProfile.profileSaveChat({ id: ownerForSave, chat: snapshot }).catch(() => {});
    }, 380);
    return () => window.clearTimeout(timer);
  }, [chatMsgs]);

  // Gli avvisi `notice` sono pilloline temporanee: spariscono da soli in pochi secondi (niente messaggi fissi sullo schermo).
  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(""), 3600);
    return () => window.clearTimeout(t);
  }, [notice]);

  const pet = useQuery({ queryKey: ["pet"], queryFn: () => api.getState({}), refetchInterval: 15_000 });
  const state = pet.data?.state;
  /* Il reducer dei progressi può essere chiamato da un timer o da una risposta
     asincrona: legge qui lo stato più recente, non il closure della render. */
  const stateRef = useRef(state);
  stateRef.current = state;
  const sleeping = state?.sleeping ?? false;
  const recoveryNow = recoveryActive(healthOf(sim.current.mindMeta.mondo, sim.current.character), wallUi);
  /* UI nanna immediata al tocco, senza aspettare il server. Il recupero non si può chiudere con Sveglia. */
  const sleepingUi = recoveryNow || (sleepUi ?? sleeping);

  useEffect(() => {
    const effectiveSleeping = recoveryNow || sleeping;
    /* Se Alexander ha appena premuto Nanna/Sveglia, la clip locale vince:
       una risposta del server in ritardo non deve annullare la transizione.
       Durante il recupero invece il timestamp reale ha sempre la precedenza. */
    if (performance.now() < sim.current.sleepOverrideUntil && !recoveryNow) return;
    setSleepUi(null);
    sim.current.sleeping = effectiveSleeping;
    if (state) {
      sim.current.ready = true;
      /* mentre dorme l'energia locale sale in tempo reale: mai farla
         arretrare per una risposta del server arrivata in ritardo */
      sim.current.energy = effectiveSleeping ? Math.max(sim.current.energy, state.energy) : state.energy;
      if (effectiveSleeping && !sim.current.sleepSince) sim.current.sleepSince = performance.now();
      if (!effectiveSleeping) sim.current.sleepSince = 0;
      sim.current.happiness = state.happiness;
      sim.current.satiety = state.satiety;
      if (!settingsOpenRef.current) {
        sim.current.traits = state.traits;
        sim.current.sizeScale = state.sizeScale ?? 1;
      }
      const serverOwner = (state.ownerName || "").trim();
      if (performance.now() >= nameSavingUntilRef.current) {
        if (sim.current.name !== serverOwner) sim.current.name = serverOwner;
        setLocalName((prev) => ((prev || "") === serverOwner ? prev : (serverOwner || null)));
        if (!serverOwner && bootProfileDoneRef.current) {
          if (!mustGiveNameRef.current) { mustGiveNameRef.current = true; setMustGiveName(true); }
        } else if (serverOwner && mustGiveNameRef.current) {
          mustGiveNameRef.current = false;
          setMustGiveName(false);
          sim.current.noAutoSleepUntil = performance.now() + 90000;
        }
      }
      /* personaggio e cerchio emozione persistenti; il cerchio parte
         SPENTO per tutti (v13) finché Alexander non lo attiva dal menu */
      if (performance.now() >= characterOverrideUntil.current) {
        const nextChar = state.character ?? "nina";
        if (sim.current.character !== nextChar) {
          sim.current.character = nextChar;
          chatCharacterApplyGuard(nextChar);
          sim.current.lastGoodDef = null;
          sim.current.prevDrawDef = null;
          sim.current.fadeStart = -9999;
          touchPoseRef.current = { def: null, until: 0 };
          stopInteractivePlayLocal(true);
          sim.current.curDef = CHARACTERS[nextChar].frames.idle[0] as FrameDef;
          (window as unknown as { __ninaPreloadSpecies?: (c: CharacterId) => void }).__ninaPreloadSpecies?.(nextChar);
        }
        setCharacterUi(nextChar);
      }
      if (state.mind && !mindLoadedRef.current) adoptServerMind(state.mind);
      if (!ringPinnedRef.current) {
        sim.current.emotionRing = state.emotionRing ?? false;
        setRingUi(state.emotionRing ?? false);
      }
      if (state.petNames) {
        petNamesRef.current = state.petNames;
        setPetNamesUi(state.petNames);
        if (!settingsOpenRef.current) setPetNameDrafts(state.petNames);
      }
      if (state.brain) {
        sim.current.brainInfo = {
          favorite: state.brain.favorite, usualFeedHour: state.brain.usualFeedHour,
          usualPlayHour: state.brain.usualPlayHour, visits: state.brain.visits,
          returns: state.brain.returns, facts: state.brain.facts,
        };
      }
      if (effectiveSleeping) setMessage(null);
      if (!greetedRef.current) {
        greetedRef.current = true;
        sim.current.lastInteract = performance.now();
        sim.current.lastCall = performance.now();
        if (!state.ownerName && bootProfileDoneRef.current) {
          mustGiveNameRef.current = true;
          setMustGiveName(true);
          sim.current.noAutoSleepUntil = performance.now() + 600000;
          sim.current.mode = "sit";
        } else if (state.ownerName && !effectiveSleeping) {
          /* Saluto caldo in scena (fumetto + cuoricini, nessun pannello che blocca il gioco):
             usa ora/tempo trascorso (hoursAway) e giorni insieme (dayTogether), senza mai far sentire in colpa. */
          const greetPid = activeProfileIdRef.current;
          const greetKind = sim.current.character;
          const greetHours = state.hoursAway ?? 0;
          const greetDays = state.dayTogether ?? 1;
          window.setTimeout(() => {
            if (activeProfileIdRef.current !== greetPid || mustGiveNameRef.current || sim.current.sleeping) return;
            const line = arrivalGreetingLine({ kind: greetKind, petName: CHARACTERS[greetKind].name, hoursAway: greetHours, dayTogether: greetDays });
            if (line) {
              const nowG = performance.now();
              sim.current.mode = "headbutt";
              sim.current.modeEnd = nowG + 2800;
              sim.current.emotionOverride = "amore";
              sim.current.emotionUntil = nowG + 4000;
              sayRef.current(line.text, 5200);
            }
          }, 1100);
        }
      }
    }
    /* usa sim.sleeping, non lo stato server: al primo incontro Nina si e'
       appena svegliata per chiedere il nome e non deve riaddormentarsi */
    if (sim.current.sleeping && !["held", "air", "land", "sleep", "sleepRitual"].includes(sim.current.mode)) {
      sim.current.mode = "sleep";
    } else if (!sim.current.sleeping && (sim.current.mode === "sleep" || sim.current.mode === "sleepRitual")) {
      sim.current.mode = "wake";
      sim.current.modeEnd = performance.now() + 2600;
    }
  }, [sleeping, state, recoveryNow]);

  const lastSayTextRef = useRef("");
  const say = (text: string, ms = 3800) => {
    const filled = text.replaceAll("{nome}", sim.current.name || "tesoro");
    lastSayTextRef.current = filled;
    setMessage({ text: filled, nonce: Date.now() });
    window.clearTimeout(msgTimer.current);
    msgTimer.current = window.setTimeout(() => {
      lastSayTextRef.current = "";
      setMessage((m) => m && { ...m, leaving: true }); /* sfuma, poi se ne va */
      msgTimer.current = window.setTimeout(() => setMessage(null), 220);
    }, bubbleMs(filled, ms));
  };
  const sayRef = useRef(say);
  sayRef.current = say;

  const burst = (kind: Particle["kind"], n = 6) => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const s = sim.current;
    const fresh: Particle[] = Array.from({ length: n }, (_, i) => ({
      id: Date.now() + i + Math.random(),
      x: s.x + rand(-34, 34), y: s.y - rand(42, 96),
      kind, dx: rand(-30, 30), size: rand(22, 35),
    }));
    setParticles((p) => [...p.slice(-14), ...fresh]);
    window.setTimeout(() => {
      setParticles((p) => p.filter((q) => !fresh.some((f) => f.id === q.id)));
    }, 2000);
  };
  const burstRef = useRef(burst);
  burstRef.current = burst;

  const act = useMutation({
    mutationFn: (call: ActionCall) => {
      const action = typeof call === "string" ? call : call.action;
      const eventId = typeof call === "string" ? undefined : call.eventId;
      return api.doAction({ action, ...(eventId ? { eventId } : {}) });
    },
    onSuccess: (data, call) => {
      queryClient.setQueryData(["pet"], { state: data.state });
      setNotice("");
      if (soundRef.current) playSound(data.reaction.kind, sim.current.character);
      handleReaction(data.reaction, typeof call === "string" ? undefined : call.eventId);
    },
    onError: () => setNotice(`Ops, ${curDef().name} non ha sentito. Riprova tra un attimo.`),
  });
  const actRef = useRef(act);
  actRef.current = act;
  const progressEventSequenceRef = useRef(0);
  const nextProgressEventId = () => {
    progressEventSequenceRef.current += 1;
    const uuid = typeof globalThis.crypto?.randomUUID === "function" ? globalThis.crypto.randomUUID() : "";
    return uuid || `progress:${Date.now()}:${progressEventSequenceRef.current}:${Math.random().toString(36).slice(2, 8)}`;
  };

  const saveName = useMutation({
    mutationFn: (name: string) => api.setName({ name }),
    onSuccess: (data) => {
      nameSavingUntilRef.current = 0;
      queryClient.setQueryData(["pet"], { state: data.state });
      const nm = (data.state.ownerName || "").trim();
      sim.current.name = nm;
      setLocalName(nm || null);
      if (nm) {
        mustGiveNameRef.current = false;
        setMustGiveName(false);
        sim.current.noAutoSleepUntil = performance.now() + 180000;
      }
      sim.current.lastInteract = performance.now();
      sim.current.lastCall = performance.now();
      setEditingName(false);
      setNameError("");
      setNameDraft("");
      burst("heart", 8);
      say(data.reaction.message, 2600);
      if (!sim.current.sleeping) {
        sim.current.mode = "headbutt";
        sim.current.modeEnd = performance.now() + 2800;
      }
      sim.current.needs.coccole = 10;
      const tabPid = activeProfileIdRef.current;
      void apiProfile.profileList({ id: tabPid || undefined }).then((r) => {
        setProfilesList(r.profiles);
      }).catch(() => {});
    },
    onError: () => {
      nameSavingUntilRef.current = 0;
      setNameError(curDef().masc ? "Non sono riuscito a memorizzarlo. Riprova." : "Non sono riuscita a memorizzarlo. Riprova.");
    },
  });

  const submitName = () => {
    const name = nameDraft.replace(/\s+/g, " ").trim().slice(0, 30);
    if (!name) { setNameError("Dimmi il nome con cui devo chiamarti."); return; }
    nameSavingUntilRef.current = performance.now() + 12000;
    sim.current.name = name;
    setLocalName(name);
    saveName.mutate(name);
  };

  const [gateSpecies, setGateSpecies] = useState<CharacterId>("nina");
  const [confirmClearMem, setConfirmClearMem] = useState(false);
  const chooseGateSpecies = (id: CharacterId) => {
    cancelPetQuery();
    setGateSpecies(id);
    characterOverrideUntil.current = performance.now() + 60000;
    sim.current.character = id;
    chatCharacterApplyGuard(id);
    setCharacterUi(id);
    sim.current.clipTime = 0;
    sim.current.curDef = CHARACTERS[id].frames.idle[0] as FrameDef;
    sim.current.lastGoodDef = null;
    sim.current.prevDrawDef = null;
    sim.current.fadeStart = -9999;
    if (sim.current.mode !== "held" && sim.current.mode !== "air") {
      sim.current.mode = "sit";
      sim.current.nextThink = performance.now() + 120000;
    }
    if (!sim.current.sleeping) { sim.current.emotionOverride = "amore"; sim.current.emotionUntil = performance.now() + 2400; }
    (window as unknown as { __ninaPreloadSpecies?: (c: CharacterId) => void }).__ninaPreloadSpecies?.(id);
  };
  const firstNameSave = useMutation({
    mutationFn: async (args: { name: string; species: CharacterId; profile: string }) => {
      cancelPetQuery();
      const currentProfile = () => activeProfileIdRef.current || getTabProfileId();
      if (currentProfile() !== args.profile) throw new Error("Il profilo è cambiato: salvataggio annullato.");
      // Nel gate sim.current.character mostra già l'anteprima scelta: per sapere cosa c'è
      // davvero sul server usiamo lo stato caricato da getState (pet.data), non l'anteprima.
      const serverSpecies = (pet.data?.state.character || "nina") as CharacterId;
      if (args.species !== serverSpecies) {
        await api.chooseCharacter({ character: args.species }, args.profile);
      }
      if (currentProfile() !== args.profile) throw new Error("Il profilo è cambiato: salvataggio annullato.");
      return api.setName({ name: args.name }, args.profile);
    },
    onSuccess: (data, args) => {
      if (args.profile !== (activeProfileIdRef.current || getTabProfileId())) return;
      cancelPetQuery();
      nameSavingUntilRef.current = 0;
      characterOverrideUntil.current = 0;
      queryClient.setQueryData(["pet"], { state: data.state });
      const nm = (data.state.ownerName || "").trim();
      const sp = (data.state.character || gateSpecies) as CharacterId;
      sim.current.character = sp;
      chatCharacterApplyGuard(sp);
      setCharacterUi(sp);
      sim.current.curDef = CHARACTERS[sp].frames.idle[0] as FrameDef;
      sim.current.lastGoodDef = null;
      sim.current.prevDrawDef = null;
      sim.current.name = nm;
      setLocalName(nm || null);
      if (nm) {
        mustGiveNameRef.current = false;
        setMustGiveName(false);
        sim.current.noAutoSleepUntil = performance.now() + 180000;
      }
      sim.current.lastInteract = performance.now();
      sim.current.lastCall = performance.now();
      setEditingName(false);
      setNameError("");
      setNameDraft("");
      burst("heart", 10);
      const pool = FIRST_MEET_SALUTI[sp] || FIRST_MEET_SALUTI.nina;
      say(pool[0], 5600);
      openFirstMinute();
      sim.current.emotionOverride = "amore";
      sim.current.emotionUntil = performance.now() + 6000;
      if (!sim.current.sleeping) {
        sim.current.mode = "headbutt";
        sim.current.modeEnd = performance.now() + 3400;
      }
      sim.current.needs.coccole = 10;
      const tabPid = activeProfileIdRef.current;
      void apiProfile.profileList({ id: tabPid || undefined }).then((r) => {
        setProfilesList(r.profiles);
      }).catch(() => {});
    },
    onError: (_error, args) => {
      if (args.profile !== (activeProfileIdRef.current || getTabProfileId())) return;
      nameSavingUntilRef.current = 0;
      characterOverrideUntil.current = 0;
      setNameError("Ops, il nome non si è salvato al volo. Riprova pure tra un secondo!");
    },
  });
  const submitFirstName = () => {
    const name = nameDraft.replace(/\s+/g, " ").trim().slice(0, 30);
    if (!name) { setNameError("Scrivi pure il nome che vuoi sentirti dire."); return; }
    if (firstNameSave.isPending) return;
    nameSavingUntilRef.current = performance.now() + 20000;
    sim.current.name = name;
    setLocalName(name);
    firstNameSave.mutate({ name, species: gateSpecies, profile: activeProfileIdRef.current || getTabProfileId() });
  };

  const saveCharacter = useMutation({
    mutationFn: (args: Sim["traits"] & { sizeScale: number }) => api.setCharacter(args),
    onSuccess: (data) => {
      queryClient.setQueryData(["pet"], { state: data.state });
      setSettingsNotice(`Carattere salvato: ${curDef().name} si comporta già così.`);
    },
    onError: () => setSettingsNotice("Salvataggio non riuscito: riprova tra un attimo."),
  });
  const queueSaveCharacter = (traits: Sim["traits"], sizeScale: number) => {
    sim.current.traits = { ...traits };
    sim.current.sizeScale = sizeScale;
    window.clearTimeout(saveCharTimer.current);
    saveCharTimer.current = window.setTimeout(() => {
      saveCharacter.mutate({ ...traits, sizeScale });
    }, 550);
  };
  const openSettings = () => {
    setDraftTraits({ ...sim.current.traits });
    setDraftSize(sim.current.sizeScale);
    setNameDraft(sim.current.name);
    setPetNameDrafts({ ...petNamesRef.current });
    setPetNameErrors({});
      setSettingsNotice("");
      setConfirmClearMem(false);
      setConfirmReset(false);
      setSettingsOpen(true);
  };
  /* carattere cambiato: chiuse le impostazioni lo fa vedere subito, invece di aspettare che gli venga in mente */
  const temperBefore = useRef<TemperId | null>(null);
  useEffect(() => {
    const s = sim.current;
    const { id } = temperOf(s.traits);
    if (settingsOpen) { temperBefore.current = id; return; }
    if (temperBefore.current !== null && temperBefore.current !== id) {
      const now = performance.now();
      s.temperShow = true; s.cuddleTimes = [];
      if (!s.sleeping && !["held", "air", "land", "session", "game", "eat", "treat", "sleep", "sleepRitual", "wake", "dizzy", "gulp", "drink", "care"].includes(s.mode)) { s.mode = "sit"; s.vx = 0; s.modeTime = 0; s.nextThink = now + 400; }
    }
    temperBefore.current = null;
  }, [settingsOpen]);

  const chooseCharacter = useMutation({
    mutationFn: (character: CharacterId) => api.chooseCharacter({ character }),
    onSuccess: (data) => {
      cancelPetQuery();
      queryClient.setQueryData(["pet"], { state: data.state });
      say(data.reaction.message, 3400);
    },
    onError: () => setNotice("Non si riesce a cambiare personaggio. Riprova."),
  });
  const switchCharacter = (character: CharacterId) => {
    if (character === sim.current.character) return;
    if (blockRecovery()) return;
    cancelPetQuery();
    characterOverrideUntil.current = performance.now() + 15000;
    sim.current.character = character;
    setCharacterUi(character);
    chatProfileApplyGuard(activeProfileIdRef.current);
    const def = withPetName(CHARACTERS[character]);
    /* clip del nuovo personaggio subito: posa neutra (o nanna se dormiva) */
    sim.current.clipTime = 0;
    sim.current.curDef = def.frames.idle[0] as FrameDef;
    sim.current.lastGoodDef = null;
    sim.current.prevDrawDef = null;
    sim.current.fadeStart = -9999;
    touchPoseRef.current = { def: null, until: 0 };
    stopInteractivePlayLocal(true);
    (window as unknown as { __ninaPreloadSpecies?: (c: CharacterId) => void }).__ninaPreloadSpecies?.(character);
    if (!sim.current.sleeping && sim.current.mode !== "held" && sim.current.mode !== "air") {
      sim.current.mode = "headbutt";
      sim.current.modeEnd = performance.now() + 3400;
      sim.current.emotionOverride = "amore";
      sim.current.emotionUntil = performance.now() + 4200;
    }
    burst("heart", 8);
    if (soundRef.current) playSound(def.voiceSound, sim.current.character);
    say(sim.current.name
      ? (character === "buddy" ? `Ciao {nome}, sono ${def.name}! Bau! Giochiamo?`
        : character === "cookie" ? `Ciao {nome}, sono ${def.name}! Naso che freme… saltelliamo?`
        : `Eccomi di nuovo, {nome}! Sono ${def.name}, miao!`)
      : (character === "buddy" ? `Ciao, sono ${def.name}! Bau! Come posso chiamarti?`
        : character === "cookie" ? `Ciao, sono ${def.name}! Come posso chiamarti?`
        : `Eccomi, sono ${def.name}! Come posso chiamarti?`), 3400);
    chooseCharacter.mutate(character);
  };
  const setRing = useMutation({
    mutationFn: (enabled: boolean) => api.setEmotionRing({ enabled }),
    onSuccess: (data) => queryClient.setQueryData(["pet"], { state: data.state }),
    onError: () => setSettingsNotice("Cerchio emozione non salvato: riprova."),
  });
  const toggleRing = (enabled: boolean) => {
    ringPinnedRef.current = true;
    sim.current.emotionRing = enabled;
    setRingUi(enabled);
    writeRingPrefs(enabled, sim.current.ringStyle);
    setRing.mutate(enabled);
  };
  const chooseRingStyle = (style: RingStyleId) => {
    sim.current.ringStyle = style;
    setRingStyleUi(style);
    sim.current.emotionRing = true;
    setRingUi(true);
    ringPinnedRef.current = true;
    writeRingPrefs(true, style);
    setRing.mutate(true);
  };

  const savePetName = useMutation({
    mutationFn: (args: { character: CharacterId; name: string }) => api.setPetName(args),
    onSuccess: (data, args) => {
      const saved = data.state.petNames[args.character];
      if (saved !== args.name) {
        /* non era un nome: si torna a quello di prima, e i premi cambiati tutti insieme non si festeggiano uno a uno */
        const b = data.state.bond;
        if (seenPointsRef.current) seenPointsRef.current.points = { nina: b.nina.points, buddy: b.buddy.points, cookie: b.cookie.points };
        for (const c of ["nina", "buddy", "cookie"] as const) if (b[c].points >= BELLY_POINTS) firstBellyNews(activeProfileIdRef.current, c);
        petNamesRef.current = data.state.petNames;
        setPetNamesUi(data.state.petNames);
        setPetNameDrafts((d) => ({ ...d, [args.character]: saved }));
        setSettingsNotice(data.reaction.message);
        queryClient.setQueryData(["pet"], { state: data.state });
        return;
      }
      queryClient.setQueryData(["pet"], { state: data.state });
      setPetNameErrors((e) => ({ ...e, [args.character]: "" }));
      setSettingsNotice(`Nome salvato: ora si chiama ${args.name}.`);
      if (sim.current.character === args.character) say(data.reaction.message, 3200);
    },
    onError: (_e, args) => setPetNameErrors((e) => ({ ...e, [args.character]: "Nome non salvato. Riprova." })),
  });
  const submitPetName = (character: CharacterId) => {
    const name = petNameDrafts[character].trim();
    if (!name) { setPetNameErrors((e) => ({ ...e, [character]: "Scrivi un nome (1-30 caratteri)." })); return; }
    petNamesRef.current = { ...petNamesRef.current, [character]: name };
    setPetNamesUi(petNamesRef.current);
    savePetName.mutate({ character, name });
  };
  const resetNames = useMutation({
    mutationFn: () => api.resetPetNames({}),
    onSuccess: (data) => {
      queryClient.setQueryData(["pet"], { state: data.state });
      petNamesRef.current = data.state.petNames;
      setPetNamesUi(data.state.petNames);
      setPetNameDrafts(data.state.petNames);
      setSettingsNotice("Nomi originali ripristinati: Nina, Buddy e Cookie.");
    },
    onError: () => setSettingsNotice("Nomi non ripristinati. Riprova."),
  });
  const clearMemory = useMutation({
    mutationFn: (context: AsyncProfileContext) => api.clearMemory({}, context.profile),
    onSuccess: (data, context) => {
      if (!asyncProfileContextIsCurrent(context)) return;
      cancelPetQuery();
      queryClient.setQueryData(["pet"], { state: data.state });
      sim.current.brainInfo = null;
      chatProfileApplyGuard(context.profile);
      setChatMsgs([]);
      chatCacheRef.current[context.profile] = [];
      chat.reset();
      queryClient.invalidateQueries({ queryKey: ["ai-status"] });
      setConfirmClearMem(false);
      // Il nome resta: NON riattivare mai mustGiveName qui!
      setSettingsNotice("Ricordi e vecchi messaggi della chat cancellati. Il tuo nome resta: non l'ho dimenticato!");
    },
    onError: (_error, context) => {
      if (asyncProfileContextIsCurrent(context)) setSettingsNotice("Memoria non cancellata. Riprova.");
    },
  });

  const reset = useMutation({
    mutationFn: async (context: AsyncProfileContext) => {
      cancelPetQuery();
      mindResetBarrierRef.current += 1;
      if (mindTimerRef.current !== null) {
        window.clearTimeout(mindTimerRef.current);
        mindTimerRef.current = null;
      }
      await flushMindRef.current();
      if (!asyncProfileContextIsCurrent(context)) throw new Error("Il contesto è cambiato: reset annullato.");
      return apiProfile.profileResetAll({}, context.profile);
    },
    onSuccess: (data, context) => {
      if (!asyncProfileContextIsCurrent(context)) return;
      cancelPetQuery();
      type StT = ApiResponse<typeof api, "getState">["state"];
      const st = (data.state || null) as StT | null;
      if (st?.mind && anyRecoveryActive(st.mind.mondo, Date.now())) {
        queryClient.setQueryData(["pet"], { state: st });
        setConfirmReset(false);
        setSettingsNotice("Sto ancora recuperando: il reset completo sarà possibile dopo i 30 minuti.");
        return;
      }
      const targetPid = (data.stateProfileId || activeProfileIdRef.current || data.activeId) as string;
      setTabProfileId(targetPid);
      activeProfileIdRef.current = targetPid;
      setActiveProfileId(targetPid);
      setProfilesList(data.profiles);
      chatOwnerIdRef.current = targetPid;
      chatCacheRef.current = {};
      setChatMsgs([]);
      chat.reset();
      if (st) queryClient.setQueryData(["pet"], { state: st });
      void queryClient.invalidateQueries({ queryKey: ["ai-status"] });
      void queryClient.invalidateQueries({ queryKey: ["pet"] });
      sim.current.name = "";
      setLocalName(null);
      sim.current.character = (st?.character as CharacterId | undefined) || "nina";
      setCharacterUi(sim.current.character);
      chatProfileApplyGuard(targetPid);
      sim.current.sleeping = false;
      setSleepUi(false);
      sim.current.lastGoodDef = null;
      sim.current.prevDrawDef = null;
      sim.current.fadeStart = -9999;
      sim.current.curDef = CHARACTERS[sim.current.character].frames.idle[0] as FrameDef;
      if (st?.petNames) { petNamesRef.current = st.petNames; setPetNamesUi(st.petNames); }
      touchPoseRef.current = { def: null, until: 0 };
      sim.current.mode = "sit";
      sim.current.vx = 0; sim.current.vy = 0;
      backOnTheRug();
      sim.current.x = sizeRef.current.w / 2;
      sim.current.sizeScale = 1;
      sim.current.traits = { ...NEUTRAL_TRAITS };
      sim.current.brainInfo = null;
      sim.current.needs = { curiosita: 35, noia: 20, coccole: 35 };
      sim.current.emotion = "serena";
      sim.current.emotionOverride = null;
      sim.current.emotionUntil = 0;
      calmDown(sim.current); sim.current.anger = 0; sim.current.calmUntil = 0; sim.current.treatX = null;
      Object.assign(sim.current, BASE_NEEDS);
      clearRecords(targetPid); setGameRecords(EMPTY_RECORDS);
      forgetKeptOpen(targetPid); setKeptGames([]);
      objectReadyRef.current = {}; sim.current.cuddleTimes = [];
      /* anche la mente riparte: senza, giorni, stelline e abitudini di prima tornavano sul server al primo salvataggio */
      mindGenerationRef.current += 1;
      if (mindTimerRef.current !== null) {
        window.clearTimeout(mindTimerRef.current);
        mindTimerRef.current = null;
      }
      mindDirtyRef.current = false; mindLoadedRef.current = false;
      if (st?.mind) adoptServerMind(st.mind);
      stopInteractivePlayLocal(true);
      setMessage(null);
      setNotice("");
      setConfirmReset(false);
      setEditingName(false);
      setNameDraft("");
      setNameError("");
      setSettingsOpen(false);
      cancelChatGreeting();
      chatOpenRef.current = false;
      setChatOpen(false);
      nameSavingUntilRef.current = 0;
      greetedRef.current = true;
      sim.current.noAutoSleepUntil = performance.now() + 600000;
      sim.current.lastInteract = performance.now();
      sim.current.lastCall = performance.now();
      mustGiveNameRef.current = true;
      setMustGiveName(true);
    },
    onError: (_error, context) => {
      if (asyncProfileContextIsCurrent(context)) setNotice("Non si riesce a ricominciare. Riprova.");
    },
    onSettled: (_data, _error, context) => {
      mindResetBarrierRef.current = Math.max(0, mindResetBarrierRef.current - 1);
      if (mindResetBarrierRef.current === 0 && mindLoadedRef.current && mindDirtyRef.current) scheduleMindSync();
    },
  });

  type ChatVariables = {
    message: string;
    history: { role: "user" | "nina"; text: string }[];
    localHour: number;
    weekday: string;
    profileAtSend: string;
    characterAtSend: CharacterId;
    generationAtSend: number;
    wonGames: GameId[];
  };
  const chat = useMutation({
    mutationFn: (args: ChatVariables) =>
      api.chatNina({ message: args.message, history: args.history, localHour: args.localHour, weekday: args.weekday, wonGames: args.wonGames }, args.profileAtSend),
    onSuccess: (data, variables) => {
      // Una risposta vecchio non può scrivere sul profilo/personaggio successivo.
      if (!chatResponseIsCurrent(variables)) return;
      setChatError("");
      const resting = recoveringNow();
      const action = (resting ? "nessuna" : data.action) as ChatAction;
      if (action !== "nessuna") lastChatActionRef.current = action;
      else lastChatActionRef.current = null;
      setChatPose((prev) => ({ pose: action, nonce: prev.nonce + 1 }));
      const answer = { role: "nina" as const, text: cleanChatText(data.reply) };
      setChatMsgs((prev) => [...prev, answer]);
      setChatOffers(resting ? null : { under: answer, items: data.offers ?? [] });
      // Caso in cui l'utente abbia scritto "mi chiamo ..." in chat: rileggi subito lo stato per mostrarne il nome.
      void queryClient.invalidateQueries({ queryKey: ["pet"] });
      void queryClient.invalidateQueries({ queryKey: ["ai-status"] });
      if (soundRef.current && action !== "nessuna") playSound(action === "miagolio" || action === "salto" ? curDef().voiceSound : "cuddle", sim.current.character);
    },
    onError: (_error, variables) => {
      if (!chatResponseIsCurrent(variables)) return;
      setChatError(sim.current.character === "buddy" ? "Bau… non sono riuscito a rispondere. Controlla la connessione e riprova."
        : sim.current.character === "cookie" ? "Squittio… non sono riuscito a rispondere. Controlla la connessione e riprova."
        : "Miao… non sono riuscita a rispondere. Controlla la connessione e riprova.");
    },
  });


  function groundY() {
    return groundYFor(sizeRef.current.w, sizeRef.current.h, wideRoomRef.current);
  }
  /** Larghezza del peluche in primo piano (tappeto): oggetti, ciotola e regali la seguono. */
  function frontPetW() {
    /* v22: telefono e tablet verticale identici a v21 (clamp 0.22*W a 68..102);
       PC e tablet orizzontale protagonisti (~160 px di corpo seduto su 1440x900). */
    return computePetWidth(sizeRef.current.w, sizeRef.current.h, sim.current.sizeScale);
  }
  /** Larghezza con cui è disegnato adesso: sulle panche, più lontane, è un po' più piccolo. */
  function ninaW() {
    return frontPetW() * (sim.current.depth ?? 1);
  }
  /** Piani rialzati della stanza su questo schermo (vuoto = solo il tappeto). */
  function levelsNow() {
    return roomLevels(sizeRef.current.w, sizeRef.current.h, wideRoomRef.current, frontPetW());
  }
  /** Linea delle zampe dove si trova adesso. */
  function floorLine() {
    const s = sim.current;
    return footY(levelOf(levelsNow(), s.level), s.x, groundY());
  }
  function placesNow() {
    return objectPlaces(sizeRef.current.w, groundY(), frontPetW(), levelsNow(), wideRoomRef.current);
  }
  function giftRectsNow() {
    return giftRects(sizeRef.current.w, sizeRef.current.h, wideRoomRef.current, groundY(), frontPetW());
  }
  function backOnTheRug() {
    const s = sim.current;
    s.level = 0; s.hop = null; s.route = null; s.depth = 1; s.y = groundY();
  }

  const grabRef = useRef({ pending: false, downOnPet: false, startX: 0, startY: 0, pressStart: 0 });
  const toyDragRef = useRef<{ active: boolean; pointerId: number; samples: { x: number; y: number; t: number }[] }>({ active: false, pointerId: -1, samples: [] });
  const touchPoseRef = useRef<{ def: FrameDef | null; until: number }>({ def: null, until: 0 });
  function jumpToward(tx: number, ty: number, power = 1) {
    const s = sim.current;
    if (recoveringNow()) return;
    const rise = Math.max(60, s.y - ty);
    s.vy = -Math.sqrt(2 * GRAV * rise) * power;
    const tAir = (2 * Math.abs(s.vy)) / GRAV;
    s.vx = clampN((tx - s.x) / Math.max(0.35, tAir), -460, 460);
    s.dir = s.vx >= 0 ? 1 : -1;
    s.mode = "air"; s.modeTime = 0; s.modeStartWall = performance.now();
    s.airTarget = { x: tx, y: ty };
    if (soundRef.current) playSound("jump", sim.current.character);
  }
  const jumpRef = useRef(jumpToward);
  jumpRef.current = jumpToward;

  /* Rituale nanna deterministico: parte SUBITO al tocco del pulsante,
     senza aspettare il server. Sbadiglio -> giro -> impasta -> pagnotta
     -> palla accucciata entro ~4 secondi, da qualsiasi stato. */
  function startSleepRitual() {
    const s = sim.current;
    if (recoveringNow()) return;
    const now = performance.now();
    s.lastLocalActionAt = now;
    s.sleeping = true;
    s.sleepSince = now;
    s.sleepOverrideUntil = now + 12000;
    s.mode = "sleepRitual";
    s.modeStartWall = now;
    s.modeTime = 0;
    s.modeEnd = now + 4200;
    s.vx = 0; s.vy = 0;
    if (!s.hop) s.y = floorLine(); /* si addormenta dov'è, anche sulla panca */
    s.ball = null; setBallOn(false);
    s.bowlUntil = 0; setBowlOn(false);
    s.game = null;
    s.emotionOverride = "assonnata"; s.emotionUntil = now + 8000;
    setMessage(null);
  }

  /* Ogni pulsante cambia clip immediatamente in locale; il server conferma
     statistiche e messaggio. Durate brevi e definite, mai catene all'infinito:
     - Pappa: ~2,8 s (poi pausa seduta, non si concatena a pulizia)
     - Coccole: ~3,4 s
     - Gioca: ~3,6 s con UNA sola pallina e play-bow d'invito, ripremibile SUBITO. */
  /* Pappa: la ciotola sta accanto al pet, verso il centro della stanza; se l'aveva già chiesta lì, resta lì. */
  function positionBowlForMeal() {
    const s = sim.current;
    const at = placeMeal(s.character, s.x, frontPetW(), sizeRef.current.w, s.bowlUntil ? s.bowlX : 0);
    s.bowlX = at.bowlX;
    s.dir = at.dir;
  }

  /* La dispensa riusa il bere già presente nel motore: ciotola dell'acqua e posa «drink»,
     senza inventare una nuova cura, un premio o una diversa meccanica del bere. */
  function startWater() {
    const s = sim.current;
    const now = performance.now();
    if (mustGiveNameRef.current || blockRecovery()) return;
    if (s.sleeping || s.mode === "held" || s.mode === "air") {
      say("Shh… adesso non posso bere.", 2200);
      return;
    }
    if (s.mode === "game" || playUi) stopInteractivePlayLocal(true);
    if (s.session) endSession(s);
    s.lastLocalActionAt = now;
    s.lastInteract = now;
    s.lastCall = now;
    s.ball = null; setBallOn(false); s.game = null;
    startDrink(s, now, frontPetW(), sizeRef.current.w, busyFloor());
    setBowlOn("acqua");
    say(pickLine("drink"), 2600);
  }

  /* pappa, coccole e giochi scelti dai pulsanti chiudono la rabbia da sollevamento; le coccole anche l'irritazione accumulata */
  function makePeace(cuddled = false) {
    const s = sim.current;
    if (!isAngry(s) && !(cuddled && isUpset(s, performance.now()))) return;
    calmDown(s); /* la barra finisce di scendere con il suo passo */
    applyMindLocal("angerPassed");
  }

  /* la stessa formula del server, subito: carattere e regali compresi */
  function showCare(action: "feed" | "cuddle" | "groom") {
    const s = sim.current;
    const next = applyCareEffectPure(s, action, careProfile(s.traits, bondUnlockedForActive));
    adoptStats(next, changeText(s, next));
  }
  /* prende i valori nuovi e scrive per un attimo che cosa è cambiato davvero: «Cuore +6» */
  function adoptStats(st: Stats3, text = "") {
    const s = sim.current;
    s.satiety = st.satiety; s.happiness = st.happiness; s.energy = st.energy;
    if (text) setGain({ text, id: performance.now() });
  }
  /* ogni carattere ha la sua pazienza: dopo un po' di coccole di fila dice basta e se ne va a modo suo */
  function enoughCuddles(now: number) {
    const s = sim.current;
    if (s.mode === "askCuddle") s.cuddleTimes = []; /* se le ha appena chieste non può dire basta */
    if (isUpset(s, now) || isAngry(s) || !cuddledEnough(s, now)) return false;
    s.lastInteract = now;
    s.emotionOverride = null; s.emotionUntil = 0;
    say(leaveAfterCuddles(s, now, { w: sizeRef.current.w, levels: levelsNow(), wide: wideRoomRef.current, reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches, pick: pickFrom }), 2800);
    return true;
  }

  /* una cura vera di oggi: riempie i tre pallini della scheda */
  const countCare = () => {
    homeMutate((w) => registerCare(w, Date.now()));
    window.setTimeout(() => carePrizeRef.current(), 2600); /* prima si legge «Cuore +6», e il server ha già salvato la cura */
  };
  /* alla terza cura del giorno i punti arrivano subito, una volta sola */
  const carePrizeRef = useRef(() => {});
  const carePrizeBusy = useRef(false);
  carePrizeRef.current = () => {
    const w = sim.current.mindMeta.mondo, day = w ? dayNumber(Date.now(), w.primoGiornoMs) : 0;
    if (!w || carePrizeBusy.current || !carePrizeDue(w, day)) return;
    const profile = activeProfileIdRef.current;
    carePrizeBusy.current = true;
    api.dayCares({}).then((res) => {
      if (activeProfileIdRef.current !== profile) return;
      queryClient.setQueryData(["pet"], { state: res.state });
      homeMutate((x) => carePrizeTaken(x, day));
      if (!res.gained) return;
      setGain({ text: `Tre cure oggi: +${res.gained} punti`, id: performance.now() });
      burst("star", 5);
    }).catch(() => { /* server non raggiungibile: ci riprova alla prossima cura */ }).finally(() => { carePrizeBusy.current = false; });
  };

  /* chi continua ad accarezzarlo, dopo il premio, gli fa mostrare la pancia */
  const wantsBelly = (s: Sim) => Boolean(s.bellyOpen) && !s.hop && (s.mode === "purr" || s.mode === "askCuddle");
  function lieOnBack(now: number) {
    const s = sim.current;
    if (recoveringNow()) return;
    s.finger = null; s.samples = []; s.route = null; roomIntentRef.current = null;
    grabRef.current.pending = false; touchPoseRef.current = { def: null, until: 0 };
    s.bowlUntil = 0; setBowlOn(false);
    startBelly(s, now);
    firstBellyNews(activeProfileIdRef.current, s.character); /* già visto: il cartoncino non serve più */
    s.emotionOverride = "felice"; s.emotionUntil = s.modeEnd;
    s.lastInteract = now; s.lastCall = now; s.lastLocalActionAt = now;
  }
  /* un grattino: con il dito che va avanti e indietro, un tocco o il pulsante Coccole. A lungo vale come le coccole, con la stessa pazienza */
  function scratchNow(now: number) {
    const s = sim.current;
    if (recoveringNow()) return;
    const first = s.belly?.at == null;
    const care = scratchBelly(s, now);
    s.lastInteract = now; s.lastCall = now; s.lastLocalActionAt = now;
    s.emotionOverride = "amore"; s.emotionUntil = now + 3200;
    if (now - scratchHeartRef.current > 420) { scratchHeartRef.current = now; burst("heart", 1); }
    if (first) { say(pickLine("bellyJoy"), 2400); if (soundRef.current) playSound("cuddle", s.character); }
    if (!care || enoughCuddles(now)) return;
    const eventId = nextProgressEventId();
    recordProgressEvent("cuddle", undefined, {
      kind: "cuddle",
      title: "Coccole insieme",
      text: `${charDef.name} ha accettato le coccole: vicinanza senza fretta.`,
      eventId,
    });
    if (Math.random() < 0.5) say(pickLine("bellyJoy"), 2400);
    s.needs.coccole = Math.max(0, s.needs.coccole - 15);
    applyMindLocal("gentle");
    countCare();
    showCare("cuddle");
    feedback("cuddle");
    act.mutate({ action: "cuddle", eventId });
  }

  /* carezza col dito o col mouse: la stessa cura del pulsante Coccole, con un gesto più breve */
  function strokePet(now: number) {
    const s = sim.current;
    if (blockRecovery()) return;
    if (s.sleeping) { burst("heart", 2); act.mutate("tap"); return; }
    const ill = isIll(s); /* chi sta male resta sdraiato, e le coccole non sono mai troppe */
    if (!ill && enoughCuddles(now)) return;
    s.lastLocalActionAt = now;
    s.lastInteract = now;
    s.lastCall = now;
    s.needs.coccole = Math.max(0, s.needs.coccole - 15);
    applyMindLocal("gentle");
    countCare();
    const eventId = nextProgressEventId();
    recordProgressEvent("cuddle", undefined, {
      kind: "cuddle",
      title: "Coccole insieme",
      text: `${charDef.name} ha accettato le coccole: vicinanza senza fretta.`,
      eventId,
    });
    showCare("cuddle");
    if (ill) say(pickLine("sickStroke"), 2800);
    else if (wantsBelly(s)) lieOnBack(now);
    else {
      s.mode = "purr"; s.modeTime = 0; s.modeStartWall = now; s.modeEnd = now + 2400;
      s.nextThink = now + 5200; s.vx = 0;
      s.emotionOverride = "amore"; s.emotionUntil = now + 3200;
    }
    feedback("cuddle");
    burst("heart", 6);
    act.mutate({ action: "cuddle", eventId });
  }

  /** Il Recovery è reale anche se una risposta del server è ancora in arrivo. */
  function recoveringNow(): boolean {
    return recoveryActive(healthOf(sim.current.mindMeta.mondo, sim.current.character), Date.now());
  }
  function blockRecovery(): boolean {
    if (!recoveringNow()) return false;
    say("Shh… sto recuperando: per 30 minuti non faccio nessuna azione.", 2600);
    return true;
  }

  /* malato: non si alza da lì, e dice di che cosa ha bisogno */
  function tooIll(): boolean {
    if (!isIll(sim.current) || sim.current.sleeping) return false;
    say(pickLine("sick"), 2800);
    return true;
  }
  /* Mentre è malato serve prima la cura; nessun blocco legato a debiti. */
  function gamesShut(): boolean {
    if (!isIll(sim.current)) return false;
    say(pickLine("sickPlay"), 2800);
    return true;
  }

  function applyLocalAction(action: ActionKind, asked = false) {
    const s = sim.current;
    const now = performance.now();
    if (mustGiveNameRef.current || blockRecovery()) return;
    if (action === "cuddle" && s.mode === "belly") { scratchNow(now); return; }
    if (action === "cuddle" && s.mode === "sick") { strokePet(now); return; }
    if (action === "play" && s.mode !== "game" && !playUi && gamesShut()) return;
    if (action !== "play" && s.mode === "game") stopInteractivePlayLocal(true);
    const eventId = action === "feed" || action === "cuddle" || action === "groom" || action === "sleep" ? nextProgressEventId() : undefined;
    const actionCall: ActionCall = eventId ? { action, eventId } : action;
    s.lastLocalActionAt = now;
    s.modeStartWall = now;
    s.modeTime = 0;
    /* qualsiasi altra cura interrompe la sessione di gioco in corso */
    if (action !== "play") endSession(s);
    if (action === "sleep") {
      if (s.sleeping) { act.mutate(actionCall); return; }
      recordProgressEvent("sleep", undefined, {
        kind: "sleep",
        title: "Una nanna insieme",
        text: `${charDef.name} si è ${curDef().masc ? "addormentato" : "addormentata"} dopo averti visto.`,
        eventId,
      });
      setSleepUi(true);
      startSleepRitual();
      act.mutate(actionCall);
      return;
    }
    if (action === "wake") {
      if (!s.sleeping) { act.mutate(action); return; }
      setSleepUi(false);
      s.sleeping = false;
      s.sleepSince = 0;
      s.sleepOverrideUntil = now + 12000;
      s.noAutoSleepUntil = now + 180000;
      s.mode = "wake"; s.modeEnd = now + 2400; s.nextThink = now + 4500;
      s.emotionOverride = null;
      if (s.energy < 60) applyMindLocal("wakeAbrupt");
      burst("star", 5);
      act.mutate(action);
      return;
    }
    if (s.sleeping || s.mode === "held" || s.mode === "air") {
      /* azione bloccata (es. sta dormendo): risponde solo il messaggio */
      act.mutate(actionCall);
      return;
    }
    /* Oltre il massimo: il peluche non ha più posto. Il primo tentativo viene rifiutato,
       insistere entro 20 s lo fa arrabbiare (evento mente «overfill»). */
    if (action === "feed" && s.satiety >= FULL_AT) {
      refuseOverfill(now);
      return;
    }
    if (action === "cuddle" && !asked && enoughCuddles(now)) return;
    if (action !== "feed") overfillRef.current = { count: 0, at: 0 };
    /* conta come cura solo ciò che viene davvero accettato: un rifiuto no, e un gioco conta quando comincia */
    if (action === "feed" || action === "cuddle" || action === "groom") countCare();
    if (action === "feed" || action === "cuddle" || action === "groom") makePeace(action === "cuddle" || action === "groom");
    if (action === "feed") {
      recordProgressEvent("feed", undefined, {
        kind: "feed",
        title: "Una pappa insieme",
        text: `${charDef.name} ha mangiato con calma: una pausa dolce.`,
        eventId,
      });
      showCare("feed");
      s.emotionOverride = "felice"; s.emotionUntil = now + 4200;
      applyMindLocal("feed");
      positionBowlForMeal();
      s.bowlUntil = now + MEAL_MS; setBowlOn("piena");
      s.vx = 0; if (!s.level && !s.hop) s.y = groundY(); /* dalla panca scende con un balzo */
      s.ball = null; setBallOn(false); s.game = null;
      s.mode = "eat"; s.modeEnd = now + MEAL_MS; s.nextThink = now + 14000;
      burst(curDef().foodParticle, 5);
    } else if (action === "cuddle") {
      recordProgressEvent("cuddle", undefined, {
        kind: "cuddle",
        title: "Coccole insieme",
        text: `${charDef.name} ha accettato le coccole: vicinanza senza fretta.`,
        eventId,
      });
      applyMindLocal("gentle");
      showCare("cuddle");
      s.emotionOverride = "amore"; s.emotionUntil = now + 6000;
      s.vx = 0;
      s.bowlUntil = 0; setBowlOn(false);
      if (wantsBelly(s)) lieOnBack(now);
      else { s.mode = "purr"; s.modeEnd = now + 4600; s.nextThink = now + 12000; }
      feedback("cuddle");
      burst("heart", 7);
    } else if (action === "groom") {
      /* La cura è esplicita e appartiene a chi gioca: la toelettatura autonoma del motore
         non aumenta il pelo pulito né conta come una cura fatta insieme. */
      recordProgressEvent("groom", undefined, {
        kind: "groom",
        title: "Una spazzolatura insieme",
        text: `${charDef.name} ha accettato la spazzolatura: il pelo torna morbido con delicatezza.`,
        eventId,
      });
      showCare("groom");
      applyMindLocal("groom");
      s.emotionOverride = "felice"; s.emotionUntil = now + 5200;
      s.vx = 0;
      s.bowlUntil = 0; setBowlOn(false);
      s.mode = "groom"; s.modeStartWall = now; s.modeTime = 0;
      s.modeEnd = now + 5200; s.nextThink = now + 12000;
      burst("sparkle", 4);
      say(sim.current.character === "buddy" ? "Bau… che bella spazzolatura!" : sim.current.character === "cookie" ? "Squittio… che bella spazzolatura!" : "Miao… che bella spazzolatura!", 2600);
    } else if (action === "play") {
      /* v23: «Gioca» apre la scelta del gioco; se un gioco è già in corso lo ferma come prima */
      if (s.mode === "game" || playUi) { startOrStopInteractivePlay(); return; }
      setLockedTap(null); setPlayPicker(true);
      return;
    }
    act.mutate(actionCall);
  }

  function openFirstMinute() {
    firstMinuteGameRef.current = false;
    setFirstMinuteStars(0);
    setFirstMinuteInterrupted(false);
    setFirstMinuteRecorded(false);
    setFirstMinuteStep("cuddle");
    setFirstMinuteOpen(true);
  }
  function completeFirstMinute(stars: number, interrupted = false, recorded = false) {
    if (!firstMinuteGameRef.current) return;
    firstMinuteGameRef.current = false;
    setFirstMinuteStars(stars);
    setFirstMinuteInterrupted(interrupted);
    setFirstMinuteRecorded(recorded);
    setFirstMinuteStep("done");
    setFirstMinuteOpen(true);
  }
  function skipFirstMinute() {
    firstMinuteGameRef.current = false;
    setFirstMinuteOpen(false);
    setFirstMinuteStep("cuddle");
  }

  /* v23: avvio/arresto delle sessioni di gioco a modalità */
  function startSessionUi(wanted: GameId) {
    chatGameRef.current = null;
    if (blockRecovery()) return;
    /* un personaggio cambiato nel frattempo: il gioco di Buddy e quello di Nina e Cookie si scambiano il posto */
    const id: GameId = modesFor(sim.current.character).some((m) => m.id === wanted) ? wanted : wanted === "capricciosa" ? "rosicchia" : "capricciosa";
    const s = sim.current;
    const now = performance.now();
    setPlayPicker(false);
    setProgressOpen(false);
    setSessionResult(null);
    if (mustGiveNameRef.current || gamesShut()) return;
    if (!gamesOpen.includes(id) && loanNow(s.mindMeta.mondo?.prestito, s.character, Date.now()) !== id) { say(`Quel gioco lo imparo a ${pointsFor(s.character, id)} punti di Legame, {nome}!`, 3000); return; }
    if (s.sleeping) applyLocalAction("wake");
    if (s.mode === "game" || playUi) stopInteractivePlayLocal(false);
    s.game = null; s.ball = null; setBallOn(false);
    s.bowlUntil = 0; setBowlOn(false);
    roomIntentRef.current = null; /* una passeggiata verso finestra o cuscini non deve rubare il gioco */
    endSession(s);
    /* il dito che ha premuto il pulsante non è ancora in gioco */
    s.finger = null; s.hover = null;
    grabRef.current.pending = false; touchPoseRef.current = { def: null, until: 0 };
    makePeace();
    const difficulty = s.mindMeta.mondo?.difficolta?.[s.character] ?? DEFAULT_GAME_DIFFICULTY;
    s.session = startSession(id, sizeRef.current.w, s.x, bondUnlockedForActive.includes("toy"), difficulty);
    s.mode = "session"; s.modeStartWall = now; s.modeTime = 0;
    s.lastInteract = now; s.lastCall = now; s.lastLocalActionAt = now;
    s.emotionOverride = "felice"; s.emotionUntil = now + 5000;
    countCare();
    actRef.current.mutate("play");
  }
  /** «Provalo oggi»: un gioco chiuso, a scelta, fino a mezzanotte. */
  function borrowGame(id: GameId) {
    if (blockRecovery() || mustGiveNameRef.current || gamesShut() || !canBorrow(sim.current.mindMeta.mondo?.prestito, Date.now())) return;
    homeMutate((w) => ({ ...w, prestito: borrow(id, Date.now()) }));
    startSessionUi(id);
  }
  function stopSessionUi() {
    const s = sim.current;
    const guided = firstMinuteGameRef.current;
    endSession(s);
    setSessionView(null);
    if (guided) completeFirstMinute(0, true);
  }
  /* eventi della sessione: parole, suoni, punteggio, dispetti (mente), bagno */
  handleSessionEventRef.current = (id, event, sess) => {
    let obj: string | undefined;
    if (event === "knock") {
      /* ribalta l'oggetto vero preso di mira: resta per terra finché non lo si rimette in piedi */
      const target = sess.targetObj === "vaso" ? "vaso" : "tazza";
      obj = target === "vaso" ? "il vaso" : "la tazza";
      homeMutate((w) => knockObject(w, target, "fallen"));
      applyMindLocal("mischief");
    } else if (event === "relief") {
      sim.current.leak = false;
      homeMutate((w) => relieve(w, sess.prop.x / Math.max(1, sizeRef.current.w), Date.now()));
    } else if (event === "grab") feedback("grab");
    else if (event === "point") { feedback("point"); burst("star", 3); }
    else if (event === "heart") { feedback("cuddle"); burst("heart", 4); }
    else if (event === "done" && id !== "bagno") { finishSessionUi(id, sess); return; }
    if (soundRef.current) {
      if (event === "pounce" || event === "shoo") playSound("jump", sim.current.character);
      else if (event === "miss" || event === "bark") playSound("catch", sim.current.character);
    }
    const line = sessionLine(id, event, sess, obj);
    if (line) say(line, event === "nothing" || id === "bagno" ? 3200 : 1700);
  };
  /* fine del gioco: stelle e Legame solo se ha vinto chi gioca; chi guarda non vince e non perde niente */
  function finishSessionUi(id: GameId, sess: SessionState) {
    setSessionView(null);
    const fromChat = chatGameRef.current === id;
    chatGameRef.current = null;
    if (sess.targetObj === undefined && id === "capricciosa") return; /* nessun oggetto in piedi: l'ha già detto */
    say(sessionEndLine(sess), 2600);
    if (fromChat) setChatMsgs((prev) => [...prev, { role: "nina", text: `${offerLabel(id)}: ${sessionEndLine(sess)}` }]);
    const esito = sess.esito ?? "pari";
    const stars = sessionStars(sess);
    if (sess.lastInput === undefined) { completeFirstMinute(stars); return; }
    sim.current.thirsty = true; /* un gioco vero mette sete: appena si è riposato va a bere */
    const profile = activeProfileIdRef.current;
    const next = applyResult(loadRecords(profile), id, esito, stars, sim.current.character, sess.difficulty);
    const recordsSaved = saveRecords(profile, next);
    completeFirstMinute(stars, false, stars > 0 && recordsSaved);
    setGameRecords(next);
    setSessionResult({ id, esito, stars, serie: next.serie, gained: null, capReached: false });
    if (esito !== "vinta") { if (esito === "persa") sim.current.emotionOverride = "felice"; return; }
    recordProgressEvent("game_win", id, {
      kind: "game_win",
      title: `Vittoria a ${offerLabel(id)}`,
      text: `${charDef.name} ha giocato con te e ha vinto: un momento da conservare.`,
      game: id,
    });
    burst("sparkle", 8);
    if (soundRef.current) playSound("play", sim.current.character);
    api.gameReward({ game: "sfida", stars }).then((res) => {
      if (activeProfileIdRef.current !== profile) return;
      queryClient.setQueryData(["pet"], { state: res.state });
      adoptStats(res.state, res.change);
      setSessionResult((r) => (r && r.id === id && r.esito === "vinta" ? { ...r, gained: res.gained, capReached: res.capReached } : r));
    }).catch(() => { /* server non raggiungibile: le stelle restano, il Legame si riprova alla prossima vittoria */ });
  }
  const overfillRef = useRef({ count: 0, at: 0 });
  function refuseOverfill(now: number) {
    const s = sim.current;
    const streak = overfillRef.current;
    overfillRef.current = { count: now - streak.at < 20000 ? streak.count + 1 : 1, at: now };
    applyMindLocal("overfill");
    s.lastInteract = now;
    s.modeStartWall = now; s.modeTime = 0;
    if (overfillRef.current.count >= 2) {
      /* insiste: si arrabbia davvero e poi lo sfogo sarà gestito dal motore della mente */
      s.mode = "angry"; s.modeEnd = now + 3000; s.lastAngryAt = now;
      s.emotionOverride = "arrabbiata"; s.emotionUntil = now + 3000;
      s.vx = 0;
      say(pickLine("angry"), 3000);
      overfillRef.current = { count: 0, at: 0 };
    } else {
      s.mode = "sit"; s.modeEnd = now + 1800;
      s.emotionOverride = "triste"; s.emotionUntil = now + 2200;
      s.vx = 0;
      say(`Sono pienissim${curDef().masc ? "o" : "a"}! Basta, grazie.`, 2400);
    }
  }

  function startOrStopInteractivePlay() {
    const s = sim.current;
    const now = performance.now();
    if (mustGiveNameRef.current || blockRecovery()) return;
    if (s.mode === "game" || playUi) {
      stopInteractivePlayLocal(false);
      return;
    }
    if (gamesShut()) return;
    touchPoseRef.current = { def: null, until: 0 };
    grabRef.current.pending = false;
    if (s.sleeping) {
      s.sleeping = false;
      s.sleepSince = 0;
      setSleepUi(false);
      s.sleepOverrideUntil = now + 12000;
      s.noAutoSleepUntil = now + 180000;
      actRef.current.mutate("wake");
    }
    s.lastLocalActionAt = now;
    s.lastInteract = now;
    s.lastCall = now;
    /* La noia NON viene azzerata premendo il pulsante "Gioca": scende rapidamente solo giocando davvero (case "game"). */
    s.needs.curiosita = Math.max(0, s.needs.curiosita - 35);
    applyMindLocal("play");
    countCare();
    s.emotionOverride = "felice";
    s.emotionUntil = now + 8000;
    s.bowlUntil = 0; setBowlOn(false);
    s.game = null;
    const W = sizeRef.current.w;
    const gs = gameContactScale(W, sizeRef.current.h, s.sizeScale);
    const side = s.x > W * 0.62 ? -1 : s.x < W * 0.38 ? 1 : (s.dir || 1);
    const bx = clampN(s.x + side * 115 * gs, Math.min(68 * gs, W * 0.3), W - Math.min(68 * gs, W * 0.3));
    s.dir = bx >= s.x ? 1 : -1;
    s.ball = { x: bx, y: groundY(), vx: 0, vy: -160, until: now + 3600000 };
    toyDragRef.current = { active: false, pointerId: -1, samples: [] };
    setBallOn(true);
    setPlayUi(true);
    s.mode = "game";
    s.modeTime = 0;
    s.modeStartWall = now;
    s.modeEnd = now + 3600000;
    s.vx = 0; s.vy = 0;
    if (!s.level && !s.hop) s.y = Math.max(s.y, groundY());
    s.gameNextBinky = now + 1600;
    s.gameJumpAt = now;
    s.gameLastNudge = now;
    roundRef.current = startRound(now, roundRef.current);
    resetRoundUiIfNeeded(roundRef.current);
    lastSeenNudgeRef.current = now;
    roomIntentRef.current = null; pendingGiftRef.current = null;
    burst(curDef().ballParticle, 3);
    if (soundRef.current) playSound(curDef().voiceSound, sim.current.character);
    say(curDef().ballSay, 2200);
    // Un'unica registrazione sul DB per la statistica giocate; non fa ripartire playtime perché handleReaction lo ignora in "game".
    actRef.current.mutate("play");
  }

  function stopInteractivePlayLocal(silent = true) {
    const s = sim.current;
    const now = performance.now();
    toyDragRef.current = { active: false, pointerId: -1, samples: [] };
    s.ball = null;
    setBallOn(false);
    setPlayUi(false);
    roomIntentRef.current = null; pendingGiftRef.current = null;
    if (s.mode === "game") {
      s.thirsty = true;
      s.mode = s.sleeping ? "sleep" : "sit";
      s.modeTime = 0;
      s.modeStartWall = now;
      s.modeEnd = now + 2600;
      s.nextThink = now + 2800;
      s.vx = 0; s.vy = 0;
      s.y = Math.max(s.y, floorLine());
    }
    if (!silent) {
      s.emotionOverride = "felice";
      s.emotionUntil = now + 2400;
      burst("heart", 3);
    }
  }

  /* ================= FASE 2: desideri (2A), round dei 5 punti (2B), stanza toccabile (2C), Amicizia/regali (2D) ================= */
  const roomIntentRef = useRef<RoomIntent | null>(null);
  const finishGiftRef = useRef<(gift: UsableGift) => void>(() => {});
  const pendingGiftRef = useRef<{ gift: UsableGift | "belly" | { level: LevelId; x: number }; until: number } | null>(null);
  /* dolcetto che calma: fino a quando ricordarsi che l'ha chiesto, se è nella mano, e cosa si vede sul tappeto */
  const pendingTreatRef = useRef(0);
  const treatDragRef = useRef(false);
  /* pastiglia sul tappeto accanto a lui; `pillAtRef`: dove si trova, scelto una volta o lasciato a mano */
  const [pillX, setPillX] = useState<number | null>(null);
  /* cerotto (dopo uno spavento) o stetoscopio (chiesto con «Visita»): uno solo alla volta, stesso gesto della pastiglia */
  const [toolUi, setToolUi] = useState<{ tool: CareTool; x: number } | null>(null);
  const toolAtRef = useRef<number | null>(null);
  const visitUntilRef = useRef(0);
  const pillAtRef = useRef<number | null>(null);
  const pillBusyRef = useRef(false);
  const [treatUi, setTreatUi] = useState<{ x: number; wait: number; coming: boolean } | null>(null);
  const wishSlotRef = useRef<WishSlotState>(createWishSlot());
  const wishKindRef = useRef<WishKind | null>(null);
  const [wishUi, setWishUi] = useState<WishKind | null>(null);
  const wishPosRef = useRef<HTMLDivElement | null>(null);

  const roundRef = useRef<RoundState>(createIdleRound());
  const lastSeenNudgeRef = useRef<number>(0);
  const [roundUi, setRoundUi] = useState<{ score: number; phase: RoundPhase; timedOut: boolean }>({ score: 0, phase: "idle", timedOut: false });
  const completeGameSentRef = useRef<number>(0);

  const [specialToyUi, setSpecialToyUi] = useState<boolean>(() => {
    try { return window.localStorage.getItem("nina-special-toy") !== "0"; /* appena sbloccato si usa da subito */ } catch { return true; }
  });
  /* premi appena arrivati, uno alla volta */
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [prizeReady, setPrizeReady] = useState(false);
  const prizeFromRef = useRef(0);
  /* mai sopra un gioco, un menu o la chat: aspetta che siano chiusi */
  const prizeBlocked = Boolean(sessionView || playUi || playPicker || chatOpen || settingsOpen || editingName || firstMinuteOpen || careMenuOpen || foodMenuOpen);
  useEffect(() => {
    if (settingsOpen || chatOpen || playPicker || sessionView || sessionResult || firstMinuteOpen || ritual) {
      setCareMenuOpen(false);
      setFoodMenuOpen(false);
    }
  }, [settingsOpen, chatOpen, playPicker, sessionView, sessionResult, firstMinuteOpen, ritual]);
  const bondCelebration = !prizeReady || prizeBlocked ? null : prizes[0] ?? null;
  /* uno alla volta: il prossimo aspetta un momento, così un doppio tocco non lo chiude senza averlo visto */
  const closePrize = (restMs = 900) => { setPrizes((q) => q.slice(1)); setPrizeReady(false); prizeFromRef.current = performance.now() + restMs; };
  /* arriva quando la mano è ferma da un po': chi sta accarezzando non preme «Giochiamo» per sbaglio */
  const prizeWaiting = prizes.length > 0 && !prizeReady && !prizeBlocked;
  useEffect(() => { if (prizeBlocked) setPrizeReady(false); }, [prizeBlocked]);
  useEffect(() => {
    if (!prizeWaiting) return;
    const t = window.setInterval(() => {
      const now = performance.now();
      if (now >= prizeFromRef.current && now - sim.current.lastPointerAt > 1500 && !scratchRef.current && !["dizzy", "gulp", "drink", "care"].includes(sim.current.mode)) setPrizeReady(true);
    }, 250);
    return () => window.clearInterval(t);
  }, [prizeWaiting]);
  const seenPointsRef = useRef<{ profile: string; points: Record<CharacterId, number>; since: number } | null>(null);
  const [confirmResetDay, setConfirmResetDay] = useState(false);

  const bondUnlockedForActive: BondGiftId[] = (state?.bond?.[characterUi]?.unlockedIds ?? []) as BondGiftId[];
  const bondPoints = state?.bond?.[characterUi]?.points ?? 0;
  /* il punteggio migliore conserva i premi già aperti */
  const bestPoints = state?.bond?.[characterUi]?.best ?? bondPoints;
  /* Il menu usa la stessa soglia controllata da onTryBelly: sotto soglia i grattini restano disabilitati. */
  const bellyAvailable = bondPoints >= BELLY_POINTS;
  const health = healthOf(homeView?.world, characterUi);
  const recovering = recoveryActive(health, wallUi);
  const bondFull = state?.bond?.[characterUi]?.dayFull ?? false;
  /* il gioco chiuso preso in prestito per oggi: si gioca come gli altri, ma i premi restano quelli dei punti */
  const loan = loanNow(homeView?.world.prestito, characterUi, Date.now());
  const loanFree = canBorrow(homeView?.world.prestito, Date.now());
  const collectionUnlocked = unlockedCollectionItems(
    bestPoints,
    homeView?.world.obiettivi,
    characterUi,
    homeView?.world.decorSbloccati?.[characterUi],
  );
  const collectionSelected = normalizeCollectionSelection(
    homeView?.world.decorScelti?.[characterUi],
    collectionUnlocked,
  );
  /* Il prestito permette di giocare, ma non conta come gioco aperto per le sfide. */
  const goalGamesOpen = openGames(characterUi, bestPoints, keptGames);
  const gamesOpen = openGames(characterUi, bestPoints, loan ? [...keptGames, loan] : keptGames);
  const activeDifficulty = homeView?.world.difficolta?.[characterUi] ?? DEFAULT_GAME_DIFFICULTY;
  sim.current.bellyOpen = bestPoints >= BELLY_POINTS && !prizes.some((p) => p.kind === "belly"); /* prima arriva il cartoncino, poi lo fa */

  useEffect(() => {
    const bond = state?.bond;
    if (!bond) return;
    const now = { nina: bond.nina.best, buddy: bond.buddy.best, cookie: bond.cookie.best };
    const before = seenPointsRef.current;
    const since = before?.profile === activeProfileId ? before.since : performance.now();
    seenPointsRef.current = { profile: activeProfileId, points: now, since };
    /* appena cambiato profilo si legge prima lo stato vecchio e poi il suo: quello che ha già non si festeggia */
    if (!before || performance.now() - since < 1500) return;
    const had = before.points[characterUi];
    const fresh = prizePath(characterUi).filter((p) => p.at <= now[characterUi]
      && (p.kind === "belly" ? firstBellyNews(activeProfileId, characterUi) : p.at > had && !(p.kind === "game" && keptGames.includes(p.id))));
    if (fresh.length > 0) {
      setPrizes((q) => [...q, ...fresh]);
      burstRef.current("heart", 12);
      burstRef.current("star", 10);
    }
  }, [state?.bond, characterUi, activeProfileId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setPrizes([]); setPrizeReady(false); }, [characterUi, activeProfileId]);
  /* si chiude da solo: timer a parte, così altri punti di Legame nel frattempo non lo lasciano aperto */
  useEffect(() => {
    if (!bondCelebration) return;
    const t = window.setTimeout(() => closePrize(), 12000);
    return () => window.clearTimeout(t);
  }, [bondCelebration]);

  const onChooseSpecialToy = (active: boolean) => {
    if (active && !bondUnlockedForActive.includes("toy")) return;
    setSpecialToyUi(active);
    try { window.localStorage.setItem("nina-special-toy", active ? "1" : "0"); } catch { /* ignora */ }
    if (active) say("Uso il giocattolo nuovo, che festa! Facciamo giocare insieme?", 3000);
  };

  /* «Usa» dalle impostazioni o dal cartoncino della sorpresa: chiude tutto e lo prova subito nella stanza */
  const onUseBondGift = (gift: BondGiftId) => {
    setSettingsOpen(false); settingsOpenRef.current = false;
    setConfirmReset(false);
    setConfirmClearMem(false);
    if (bondCelebration) closePrize(gift === "toy" ? undefined : 9000); /* prima si vede che cosa fa il regalo */
    if (gift === "toy") { onChooseSpecialToy(true); setPlayPicker(true); return; }
    goToGift(gift, true);
  };

  /* «Prova i grattini», dal cartoncino o dalle impostazioni: si mette a pancia in su e aspetta la mano */
  const onTryBelly = () => {
    setSettingsOpen(false); settingsOpenRef.current = false;
    if (bondCelebration) closePrize(9000);
    const s = sim.current;
    if (blockRecovery()) return;
    if (bondPoints < BELLY_POINTS || s.session) return;
    if (s.sleeping) { say("Shh… adesso sto dormendo.", 2200); return; }
    if (tooIll()) return;
    if (isAngry(s)) { say(pickLine("sulky"), 1800); return; }
    if (s.mode === "game" || playUi) stopInteractivePlayLocal(true);
    if (s.hop || !canTriggerRoomHotspot({ sleeping: false, inGame: false, mustGiveName: mustGiveNameRef.current, modalOpen: false, mode: s.mode, onPet: false })) {
      pendingGiftRef.current = { gift: "belly", until: performance.now() + 12000 };
      say("Finisco e arrivo!", 1800);
      return;
    }
    lieOnBack(performance.now());
  };

  /* Valutazione gentile dei desideri: timer controllato (mai un secondo loop rAF!). */
  useEffect(() => {
    const tickWish = () => {
      const s = sim.current;
      const now = performance.now();
      const heldOrBusy = s.mode === "held" || s.mode === "air" || s.mode === "game" || grabRef.current.pending || roomIntentRef.current !== null || playUi;
      const res = stepWishSlot(
        wishSlotRef.current,
        { satiety: s.satiety, happiness: s.happiness, energy: s.energy, sleeping: s.sleeping },
        { coccole: s.needs.coccole, noia: s.needs.noia, curiosita: s.needs.curiosita },
        {
          now,
          mode: s.mode,
          mustGiveName: mustGiveNameRef.current,
          chatOpen: chatOpenRef.current,
          settingsOpen: settingsOpenRef.current || editingName || bondCelebration !== null,
          heldOrBusy,
        },
      );
      wishSlotRef.current = res.slot;
      if (wishKindRef.current !== res.wish) {
        wishKindRef.current = res.wish;
        setWishUi(res.wish);
      }
    };
    const id = window.setInterval(tickWish, 2500);
    return () => window.clearInterval(id);
  }, [editingName, playUi, bondCelebration]);

  /* Esaudimento di un desiderio: prima azione/cura locale coerente, poi UNA sola chiamata api.fulfillWish. */
  const wishBusyRef = useRef(false);
  const satisfyWish = (kind: WishKind) => {
    if (wishBusyRef.current || blockRecovery()) return;
    const s = sim.current;
    const now = performance.now();
    if (s.sleeping && kind !== "rest") return;
    wishBusyRef.current = true;
    roomIntentRef.current = null;
    const nextSlot = satisfyWishSlot(wishSlotRef.current, kind, now);
    wishSlotRef.current = nextSlot;
    wishKindRef.current = null;
    setWishUi(null);

    const ch: WishCharacterSafe = (s.character === "buddy" ? "buddy" : s.character === "cookie" ? "cookie" : "nina");
    const plan = wishRewardPlan(kind, ch);
    const finishApi = () => {
      api.fulfillWish({ kind }).then((res) => {
        queryClient.setQueryData(["pet"], { state: res.state });
        void queryClient.invalidateQueries({ queryKey: ["pet"] });
      }).catch(() => { /* il regalo/bisogno locale e' gia' stato applicato */ });
      wishBusyRef.current = false;
    };

    if (kind === "food") {
      applyLocalAction("feed");
      window.setTimeout(() => {
        const s2 = sim.current;
        if (s2.mode === "sit" || s2.mode === "eat") {
          s2.mode = plan.bonusMode === "knead" ? "knead" : "sit";
          s2.modeStartWall = performance.now(); s2.modeTime = 0;
          s2.modeEnd = performance.now() + plan.bonusMs;
          s2.nextThink = performance.now() + plan.bonusMs + 3500;
          if (plan.bonusClip) { s2.emotionOverride = "felice"; s2.emotionUntil = performance.now() + plan.bonusMs; }
        }
      }, 3300);
      burstRef.current(plan.particle, 6);
      say(plan.phrase, 3600);
      finishApi();
      return;
    }
    if (kind === "cuddle") {
      applyLocalAction("cuddle", true);
      burstRef.current(plan.particle, 8);
      say(plan.phrase, 3600);
      finishApi();
      return;
    }
    if (kind === "rest") {
      applyLocalAction("sleep");
      burstRef.current("zzz", 4);
      say(plan.phrase, 3400);
      finishApi();
      return;
    }
    // kind === "play": festa breve e naturale (playtime breve sul posto, NON il toggle lungo se non richiesto)
    if (s.mode === "game") stopInteractivePlayLocal(true);
    s.lastLocalActionAt = now; s.lastInteract = now; s.lastCall = now;
    s.mode = "playtime"; s.modeStartWall = now; s.modeTime = 0; s.modeEnd = now + 3600;
    s.nextThink = now + 6800; s.sleeping = false;
    amuse(s, 28);
    s.emotionOverride = "felice"; s.emotionUntil = now + 4200;
    actRef.current.mutate("play");
    burstRef.current(plan.particle, 7);
    say(plan.phrase, 3600);
    finishApi();
  };
  type WishCharacterSafe = "nina" | "buddy" | "cookie";

  /* Avanza il giocattolo della modalità speciale per la reazione della festa 2C. */
  function triggerCushionPlay() {
    const s = sim.current;
    if (blockRecovery()) return;
    const now = performance.now();
    roomIntentRef.current = null;
    s.lastInteract = now; s.lastCall = now; s.lastLocalActionAt = now;
    amuse(s, 20);
    benefitFrom("cuscini");
    s.emotionOverride = null; s.emotionUntil = 0;
    s.mode = "playtime"; s.modeStartWall = now; s.modeTime = 0; s.modeEnd = now + 3600;
    s.nextThink = now + 6800; s.vx = 0;
    if (!s.ball) {
      s.ball = { x: clampN(s.x + 46, 56, sizeRef.current.w - 56), y: groundY() - 26, vx: 140, vy: -170, until: now + 6000 };
    }
    setBallOn(true);
    burst("star", 4);
    const ch = s.character === "buddy" ? "buddy" : s.character === "cookie" ? "cookie" : "nina";
    say(ch === "buddy" ? "Bau! Corriamo coi cuscini, {nome}!" : ch === "cookie" ? "Salto sul plaid! Che morbidezza, {nome}!" : "Troppo divertente sul tappeto, {nome}!", 2600);
  }

  function triggerRoomHotspot(id: TappableRoomId) {
    const s = sim.current;
    if (blockRecovery()) return;
    if (s.mode === "sick" && tooIll()) return; /* da malato lo dice, invece di non fare niente */
    const now = performance.now();
    const W = sizeRef.current.w;
    const H = sizeRef.current.h;
    const wide = wideRoomRef.current;
    const allowed = canTriggerRoomHotspot({
      sleeping: Boolean(s.sleeping || sleepingUi),
      inGame: Boolean(s.mode === "game" || playUi),
      mustGiveName: Boolean(mustGiveNameRef.current),
      modalOpen: Boolean(settingsOpenRef.current || chatOpenRef.current || editingName),
      mode: s.mode,
      onPet: false,
    });
    if (!allowed) return;
    const rects = computeRoomHotspotRects(W, H, wide);
    const rect = rects.find((r) => r.id === id);
    if (!rect) return;
    grabRef.current = { pending: false, downOnPet: false, startX: rect.cx, startY: rect.cy, pressStart: now };
    s.finger = null;
    s.samples = [];
    s.lastInteract = now; s.lastCall = now;
    touchPoseRef.current = { def: null, until: 0 };
    /* il mare si guarda seduti sulla panca alta, il resto si raggiunge sul tappeto */
    const seat = id === "window" ? seaSeatX(levelsNow(), wide) : null;
    roomIntentRef.current = makeRoomIntent(id, seat ?? rect.walkX, W, (s.simElapsed ?? 0) * 1000, seat === null ? 0 : 2);
    s.forceRunUntil = 0;
    s.targetX = roomIntentRef.current.targetX;
    s.speed = 128;
    s.vx = (s.targetX >= s.x ? 1 : -1) * 48;
    s.dir = s.targetX >= s.x ? 1 : -1;
    s.mode = "walk"; s.modeStartWall = now; s.modeTime = 0; s.nextThink = now + 9500;
    s.route = { level: roomIntentRef.current.level, x: s.targetX };
    if (id === "window") {
      say("Vado a guardare il mare da vicino, {nome}!", 2200);
    } else if (id === "cushions") {
      say("Che bei cuscini morbidi! Arrivo, {nome}!", 2200);
    }
  }

  /* Tocco su una panca: ci sale a balzi e si ferma lì. Il gioco e il pisolino che fa da solo li lascia a metà;
     se è in volo o sta mangiando ci va appena ha finito, così il tocco non cade mai nel vuoto. */
  function goToLevel(level: LevelId, x: number) {
    const s = sim.current;
    if (blockRecovery()) return;
    const now = performance.now();
    if (s.sleeping || sleepingUi) { say("Shh… adesso sto dormendo.", 2200); return; }
    if (tooIll()) return;
    if (s.mode === "playtime") { s.ball = null; setBallOn(false); s.mode = "sit"; }
    if (s.mode === "nap" && !s.giftUse) s.mode = "sit";
    if (["air", "land", "eat", "treat", "dizzy", "gulp", "drink", "care"].includes(s.mode)) { pendingGiftRef.current = { gift: { level, x }, until: now + 9000 }; return; }
    if (s.session?.id === "bagno") { pendingGiftRef.current = { gift: { level, x }, until: now + 16000 }; say("Un attimo e arrivo!", 1800); return; }
    if (!canTriggerRoomHotspot({
      sleeping: Boolean(s.sleeping || sleepingUi), inGame: Boolean(s.mode === "game" || playUi), mustGiveName: Boolean(mustGiveNameRef.current),
      modalOpen: Boolean(settingsOpenRef.current || chatOpenRef.current || editingName),
      mode: s.mode, onPet: false,
    })) return;
    roomIntentRef.current = null; pendingGiftRef.current = null;
    s.finger = null; s.samples = [];
    grabRef.current.pending = false; touchPoseRef.current = { def: null, until: 0 };
    s.lastInteract = now; s.lastCall = now; s.lastLocalActionAt = now;
    s.bowlUntil = 0; setBowlOn(false);
    if (s.level !== level && Math.random() < 0.5) say(pickLine("go"), 1500);
    s.forceRunUntil = 0; s.speed = 128; s.targetX = s.x;
    s.mode = "walk"; s.modeStartWall = now; s.modeTime = 0; s.nextThink = now + 9500;
    s.route = { level, x, hurry: s.level !== level };
  }

  /* Regali del Legame: il peluche ci cammina, ci sale e ne ricava qualcosa (shared/roomGifts.ts). */
  function goToGift(gift: UsableGift, fromUi = false) {
    const s = sim.current;
    const now = performance.now();
    if (blockRecovery()) return;
    if (!bondUnlockedForActive.includes(gift)) return;
    if (s.sleeping) { if (fromUi) say("Shh… adesso sto dormendo.", 2200); return; }
    if (s.session || tooIll()) return;
    if (s.mode === "game" || playUi) stopInteractivePlayLocal(true);
    if (!canTriggerRoomHotspot({
      sleeping: Boolean(sleepingUi), inGame: false, mustGiveName: Boolean(mustGiveNameRef.current),
      modalOpen: !fromUi && Boolean(settingsOpenRef.current || chatOpenRef.current || editingName),
      mode: s.mode, onPet: false,
    })) {
      /* scelto da un pulsante mentre mangia o si stiracchia: finisce e poi ci va */
      if (fromUi) { pendingGiftRef.current = { gift, until: now + 12000 }; say("Finisco e arrivo!", 1800); }
      return;
    }
    pendingGiftRef.current = null;
    const rect = giftRectsNow().find((r) => r.gift === gift);
    if (!rect) return;
    s.finger = null; s.samples = [];
    grabRef.current.pending = false; touchPoseRef.current = { def: null, until: 0 };
    s.lastInteract = now; s.lastCall = now;
    s.bowlUntil = 0; setBowlOn(false);
    roomIntentRef.current = makeRoomIntent(gift === "cushion" ? "giftCushion" : "giftRest", rect.cx, sizeRef.current.w, (s.simElapsed ?? 0) * 1000, rect.level);
    s.forceRunUntil = 0;
    s.targetX = roomIntentRef.current.targetX;
    s.speed = 128;
    s.vx = (s.targetX >= s.x ? 1 : -1) * 48;
    s.dir = s.targetX >= s.x ? 1 : -1;
    s.mode = "walk"; s.modeStartWall = now; s.modeTime = 0; s.nextThink = now + 9500;
    s.route = { level: rect.level, x: rect.cx };
    say(gift === "cushion" ? "Il mio cuscino! Arrivo, {nome}!" : "Un riposino? Volentieri, {nome}.", 1800);
  }

  /* ---- Oggetti della stanza (shared/roomObjects.ts): effetto e attesa li decide il server ---- */
  function benefitFrom(id: RoomObjectId) {
    const profile = activeProfileIdRef.current;
    api.useObject({ object: id }).then((res) => {
      if (activeProfileIdRef.current !== profile) return;
      queryClient.setQueryData(["pet"], { state: res.state });
      objectReadyRef.current[id] = performance.now() + (res.applied ? ROOM_OBJECTS[id].cooldownMs : res.waitMs);
      if (res.applied) {
        adoptStats(res.state, res.change);
        burst(id === "tazza" ? "star" : "heart", 4);
      }
      if (id === "tazza") say(res.applied ? "Slurp! Un sorso caldo ci voleva, {nome}." : "Ne ho appena bevuto: un altro sorso fra poco.", 2600);
      if (id === "vaso") say(res.applied ? "Che buon profumo, questo fiore!" : "Che profumo! Lo annuso ancora un pochino.", 2600);
    }).catch(() => { /* server non raggiungibile: il gesto resta, l'effetto no */ });
  }
  const standing = (id: ObjId) => (sim.current.mindMeta.mondo?.objects.find((o) => o.id === id)?.state ?? "up") === "up";
  /* tazza o fiore: ci va, ci si mette accanto e lo usa */
  function goToObject(id: ObjId) {
    const s = sim.current;
    const now = performance.now();
    if (blockRecovery()) return;
    const place = placesNow().find((p) => p.id === id);
    if (tooIll()) return;
    if (!place || !standing(id) || !canTriggerRoomHotspot({
      sleeping: Boolean(s.sleeping || sleepingUi), inGame: Boolean(s.mode === "game" || playUi), mustGiveName: Boolean(mustGiveNameRef.current),
      modalOpen: Boolean(settingsOpenRef.current || chatOpenRef.current || editingName), mode: s.mode, onPet: false,
    })) return;
    pendingGiftRef.current = null;
    s.finger = null; s.samples = [];
    grabRef.current.pending = false; touchPoseRef.current = { def: null, until: 0 };
    s.lastInteract = now; s.lastCall = now;
    s.bowlUntil = 0; setBowlOn(false);
    const spot = besideObject(place, levelsNow(), frontPetW(), sizeRef.current.w);
    const intent = makeRoomIntent(id === "tazza" ? "cup" : "vase", spot.x, sizeRef.current.w, (s.simElapsed ?? 0) * 1000, spot.level);
    /* sulle panche il posto è già dentro i loro bordi: niente margine del tappeto */
    roomIntentRef.current = { ...intent, lookDir: spot.dir, targetX: spot.level ? spot.x : intent.targetX };
    s.forceRunUntil = 0;
    s.targetX = roomIntentRef.current.targetX;
    s.speed = 128;
    s.mode = "walk"; s.modeStartWall = now; s.modeTime = 0; s.nextThink = now + 9500;
    s.route = { level: spot.level, x: s.targetX };
    say(id === "tazza" ? "Un sorso caldo? Arrivo, {nome}!" : "Vado ad annusare il fiore!", 1800);
  }
  /* ---- Dolcetto che calma (engine/treat.ts): si vede solo se la barra Rabbia non è vuota ---- */
  function treatReach() {
    const s = sim.current;
    const free = levelsNow().length > 0;
    return treatRange(sizeRef.current.w, frontPetW(), free ? 0 : homeObjectBlock(s.mindMeta.mondo, "tazza", ninaW()), free ? 0 : homeObjectBlock(s.mindMeta.mondo, "vaso", ninaW()));
  }
  /* sul tappeto c'è già qualcosa: sporco, oggetti caduti, ciotola */
  function busyFloor(): number[] {
    const s = sim.current, W = sizeRef.current.w, world = s.mindMeta.mondo;
    return [
      ...(world?.messes ?? []).map((m) => m.x * W),
      ...placesNow().filter((p) => world?.objects.some((o) => o.id === p.id && o.state !== "up")).flatMap((p) => [p.pivot, p.pivot + p.dir * frontPetW()]),
      ...(s.bowlUntil ? [s.bowlX] : []),
    ];
  }
  function syncTreat() {
    const s = sim.current;
    const now = performance.now();
    const away = !s.ready || s.sleeping || Boolean(s.session) || mustGiveNameRef.current || isIll(s) || ["game", "playtime", "treat"].includes(s.mode);
    const wanted = s.anger > 0 || treatDragRef.current || pendingTreatRef.current > 0 || roomIntentRef.current?.kind === "treat";
    if (away || !wanted) {
      s.treatX = null; treatDragRef.current = false; pendingTreatRef.current = 0;
    } else {
      const reach = treatReach();
      /* si è seduto o sdraiato proprio lì: il biscotto scivola più in là, così non gli copre il muso */
      const under = s.treatX != null && !s.level && !s.hop && Math.abs(s.vx) < 5 && s.mode !== "walk" && s.mode !== "held" && s.mode !== "air" && treatHidden(s.treatX, s.x, frontPetW());
      const settled = !treatDragRef.current && pendingTreatRef.current === 0 && roomIntentRef.current?.kind !== "treat";
      if (s.treatX == null || (under && settled)) {
        s.treatX = treatSpot(reach, s.x, frontPetW(), busyFloor());
        TREAT_IMG[s.character].forEach((src) => canvasImg(src)); /* i morsi sono pronti prima del primo */
      } else s.treatX = clampN(s.treatX, reach.lo, reach.hi);
    }
    const next = s.treatX == null ? null : { x: Math.round(s.treatX), wait: Math.ceil(treatWait(s, now) / 1000), coming: roomIntentRef.current?.kind === "treat" };
    setTreatUi((cur) => (cur?.x === next?.x && cur?.wait === next?.wait && cur?.coming === next?.coming ? cur : next));
  }
  /* toccato, o lasciato sul tappeto: viene a prenderselo di corsa */
  function goToTreat() {
    const s = sim.current;
    if (blockRecovery()) return;
    const now = performance.now();
    treatDragRef.current = false;
    if (s.treatX == null || s.sleeping || s.session) return;
    const wait = Math.ceil(treatWait(s, now) / 1000);
    if (wait > 0) { say(`Un dolcetto alla volta, {nome}! Il prossimo fra ${wait} ${wait === 1 ? "secondo" : "secondi"}.`, 2600); return; }
    if (s.mode === "held" || s.mode === "air") { say(pickLine("treatHeld"), 2000); return; }
    if (!canTriggerRoomHotspot({
      sleeping: Boolean(sleepingUi), inGame: false, mustGiveName: Boolean(mustGiveNameRef.current),
      modalOpen: Boolean(settingsOpenRef.current || chatOpenRef.current), mode: s.mode, onPet: false,
    })) { pendingTreatRef.current = now + 12000; return; } /* atterra, mangia o si stiracchia: finisce e poi ci va */
    pendingTreatRef.current = 0; pendingGiftRef.current = null;
    s.finger = null; s.samples = [];
    grabRef.current.pending = false; touchPoseRef.current = { def: null, until: 0 };
    s.lastInteract = now; s.lastCall = now;
    s.bowlUntil = 0; setBowlOn(false);
    if (!s.level && !s.hop && Math.abs(s.x - s.treatX) < 40) { serveTreat(); return; }
    roomIntentRef.current = makeRoomIntent("treat", s.treatX, sizeRef.current.w, (s.simElapsed ?? 0) * 1000, 0);
    s.forceRunUntil = 0;
    s.targetX = roomIntentRef.current.targetX;
    s.speed = 230;
    s.mode = "walk"; s.modeStartWall = now; s.modeTime = 0; s.nextThink = now + 9500;
    s.route = { level: 0, x: s.targetX, hurry: true };
    syncTreat();
    say(pickLine("treatGo"), 1500);
  }
  /* lo mangia dov'è: la rabbia sparisce al primo morso, tutti gli altri valori restano com'erano */
  function serveTreat() {
    const s = sim.current;
    if (blockRecovery()) return;
    const now = performance.now();
    if (!giveTreat(s, now)) return;
    applyMindLocal("angerPassed");
    roomIntentRef.current = null; pendingGiftRef.current = null; pendingTreatRef.current = 0; treatDragRef.current = false;
    s.finger = null; s.samples = []; s.route = null; s.bowlUntil = 0; setBowlOn(false);
    grabRef.current.pending = false; touchPoseRef.current = { def: null, until: 0 };
    s.mode = "treat"; s.vx = 0;
    s.modeStartWall = now; s.modeTime = 0; s.modeEnd = now + TREAT_MS; s.nextThink = now + TREAT_MS + 6000;
    s.lastInteract = now; s.lastCall = now; s.lastLocalActionAt = now;
    s.emotionOverride = "serena"; s.emotionUntil = s.modeEnd; /* è contento appena ha finito: prima le stelline coprirebbero il biscotto */
    setStatsUi((cur) => ({ ...cur, anger: 0 }));
    syncTreat();
    say(pickLine(s.satiety < 25 ? "treatHungry" : s.energy < 25 ? "treatSleepy" : s.happiness < 25 ? "treatCuddle" : "treat"), 3200);
  }
  /* lasciato andare: su di lui lo mangia subito, altrove cade sul tappeto, sopra i pulsanti torna al suo posto */
  function dropTreat(p: { x: number; y: number } | null) {
    const s = sim.current;
    if (blockRecovery()) return;
    treatDragRef.current = false;
    if (!p || s.treatX == null) return;
    const onPet = isOnPet(p, { x: s.x, y: s.y, w: s.drawW ?? ninaW(), h: s.drawH ?? ninaW() });
    if (onPet && treatWait(s, performance.now()) === 0 && !s.sleeping && !s.session
      && canTriggerRoomHotspot({ sleeping: false, inGame: false, mustGiveName: false, modalOpen: false, mode: s.mode, onPet: false })) { serveTreat(); return; }
    if (!onPet) {
      if (p.y > groundY() + 48) return;
      const reach = treatReach();
      s.treatX = clampN(p.x, reach.lo, reach.hi);
      syncTreat();
    }
    goToTreat();
  }

  /* Pastiglia gratuita: si tocca o si trascina sul peluche quando è malato. */
  function syncPill() {
    const s = sim.current;
    if (!isIll(s) || s.sleeping || s.mode !== "sick" || mustGiveNameRef.current) {
      if (!isIll(s)) pillAtRef.current = null;
      setPillX(null);
      return;
    }
    const reach = treatReach(), petW = frontPetW();
    if (pillAtRef.current === null || (!s.level && treatHidden(pillAtRef.current, s.x, petW))) pillAtRef.current = treatSpot(reach, s.x, petW, busyFloor());
    setPillX(Math.round(clampN(pillAtRef.current, reach.lo, reach.hi)));
  }
  function givePill() {
    const s = sim.current;
    if (pillBusyRef.current || blockRecovery() || !isIll(s) || s.sleeping) return;
    pillBusyRef.current = true;
    const profile = activeProfileIdRef.current, pet = s.character;
    s.lastInteract = performance.now();
    api.health({ event: "pill" }).then((res) => {
      if (activeProfileIdRef.current !== profile || sim.current.character !== pet) return;
      queryClient.setQueryData(["pet"], { state: res.state });
      /* Il server è autorevole: al terzo sorso restituisce anche il timestamp del recupero. */
      if (res.state.mind) {
        const nextMind = parseMind(res.state.mind, Date.now());
        writeMind(sim.current, nextMind);
        mindLoadedRef.current = true;
      } else {
        homeMutate((w) => withHealth(w, pet, takePill(healthOf(w, pet), Date.now())));
      }
      flushMindRef.current();
      const now = performance.now();
      const nextHealth = healthOf(sim.current.mindMeta.mondo, pet);
      const resting = recoveryActive(nextHealth, Date.now());
      if (resting) {
        endSession(s); stopInteractivePlayLocal(true);
        s.sleeping = true; s.sleepSince = now; s.sleepOverrideUntil = now + 12000;
        s.mode = "sleepRitual"; s.modeStartWall = now; s.modeTime = 0; s.modeEnd = now + 4200;
        s.vx = 0; s.vy = 0; s.ball = null; s.game = null;
        setSleepUi(true);
        say("Tre pastiglie! Adesso dormo per 30 minuti: non faccio nessuna azione, nemmeno svegliarmi.", 5200);
      } else {
        s.emotionOverride = "felice"; s.emotionUntil = now + 4000;
        if (s.mode === "sick") { s.mode = "gulp"; s.modeTime = 0; s.modeStartWall = now; s.modeEnd = now + GULP_MS; s.nextThink = now + 9000; } /* smorfia, poi un sorso d'acqua */
        else { burst("sparkle", 6); burst("heart", 5); }
        say(pickLine("cured"), 3400);
      }
      s.lastLocalActionAt = now;
      setPillX(null);
      if (soundRef.current) playSound("cuddle", pet);
    }).catch(() => setNotice(`Ops, la pastiglia non è arrivata a ${curDef().name}. Riprova tra un attimo.`)).finally(() => { pillBusyRef.current = false; });
  }
  function dropPill(p: { x: number; y: number } | null) {
    const s = sim.current;
    if (!p) return;
    if (isOnPet(p, { x: s.x, y: s.y, w: s.drawW ?? ninaW(), h: s.drawH ?? ninaW() })) { givePill(); return; }
    if (p.y > groundY() + 48) return;
    pillAtRef.current = p.x;
    syncPill();
  }
  /* ---- Cerotto e visita: si toccano o si trascinano su di lui, che si siede e si lascia curare ---- */
  function canCare(): boolean {
    const s = sim.current;
    return s.ready && !isIll(s) && !s.hop && !isAngry(s) && canTriggerRoomHotspot({
      sleeping: s.sleeping, inGame: Boolean(s.session) || s.mode === "game", mustGiveName: mustGiveNameRef.current, modalOpen: false, mode: s.mode, onPet: false,
    });
  }
  function syncTool() {
    const s = sim.current, now = performance.now();
    if (now > visitUntilRef.current || isIll(s) || s.sleeping) visitUntilRef.current = 0;
    const tool: CareTool | null = visitUntilRef.current ? "visita" : plasterReady(healthOf(s.mindMeta.mondo, s.character), Date.now()) ? "cerotto" : null;
    if (!tool || !canCare() || s.treatX != null) { setToolUi(null); if (!tool) toolAtRef.current = null; return; }
    const reach = treatReach(), petW = frontPetW();
    if (toolAtRef.current === null || (!s.level && Math.abs(s.vx) < 5 && treatHidden(toolAtRef.current, s.x, petW))) toolAtRef.current = treatSpot(reach, s.x, petW, busyFloor());
    const x = Math.round(clampN(toolAtRef.current, reach.lo, reach.hi));
    setToolUi((cur) => (cur?.tool === tool && cur.x === x ? cur : { tool, x }));
    /* passato lo stordimento spiega lui a che cosa serve, una volta per spavento */
    if (tool === "cerotto" && s.hurtAt && plasterToldRef.current !== s.hurtAt && now - s.hurtAt > 4500) { plasterToldRef.current = s.hurtAt; say(pickLine("askPlaster"), 4200); }
  }
  function askVisit() {
    if (tooIll() || !visitReady(healthOf(sim.current.mindMeta.mondo, sim.current.character), Date.now())) return;
    visitUntilRef.current = performance.now() + 45000;
    sim.current.lastInteract = performance.now();
    syncTool();
    say("Lo stetoscopio è sul tappeto: mi ascolti il cuore, {nome}?", 3200);
  }
  function useTool(tool: CareTool) {
    const s = sim.current, now = performance.now();
    if (!canCare()) return;
    if (tool === "cerotto") {
      if (!plasterReady(healthOf(s.mindMeta.mondo, s.character), Date.now())) return;
      homeMutate((w) => withHealth(w, s.character, plaster(healthOf(w, s.character), Date.now())));
      const left = healthOf(s.mindMeta.mondo, s.character).torti;
      setGain({ text: left ? `Spaventi: ${left} su ${WRONGS_TO_ILL}` : "Nessuno spavento", id: now });
      flushMindRef.current();
      s.emotionOverride = "amore"; s.emotionUntil = now + 5500;
      if (soundRef.current) playSound("cuddle", s.character);
    }
    visitUntilRef.current = 0; toolAtRef.current = null;
    roomIntentRef.current = null; pendingGiftRef.current = null;
    grabRef.current.pending = false; touchPoseRef.current = { def: null, until: 0 };
    s.bowlUntil = 0; setBowlOn(false);
    startCare(s, tool, now);
    s.lastInteract = now; s.lastCall = now; s.lastLocalActionAt = now;
    setToolUi(null);
    say(pickLine(tool === "cerotto" ? "patched" : "visit"), 3000);
  }
  function dropTool(tool: CareTool, p: { x: number; y: number } | null) {
    const s = sim.current;
    if (!p) return;
    if (isOnPet(p, { x: s.x, y: s.y, w: s.drawW ?? ninaW(), h: s.drawH ?? ninaW() })) { useTool(tool); return; }
    if (p.y > groundY() + 48) return;
    toolAtRef.current = p.x;
    syncTool();
  }
  checkupRef.current = () => {
    const s = sim.current;
    homeMutate((w) => withHealth(w, s.character, visited(healthOf(w, s.character), Date.now())));
    flushMindRef.current();
    say(checkup(healthOf(s.mindMeta.mondo, s.character), s), 5200);
  };
  /* Ogni cambiamento di salute si salva; gli eventi di scadenza legacy non applicano penalità. */
  healthNewsRef.current = (news) => {
    scheduleMindRef.current();
    if (news === "ill") {
      flushMindRef.current(); setPlayPicker(false); setWishUi(null);
      if (sim.current.mode === "game") stopInteractivePlayLocal(true);
    }
    if (news === "shield") setGain({ text: "Spavento annullato dalla visita", id: performance.now() });
  };

  /* arrivato: sale sul cuscino a fare le fusa, o si acciambella per il riposino */
  function settleOnGift(gift: UsableGift) {
    const s = sim.current;
    if (blockRecovery()) return;
    const now = performance.now();
    const rect = giftRectsNow().find((r) => r.gift === gift);
    if (!rect) return;
    const { useMs } = GIFT_USES[gift];
    makePeace();
    s.giftUse = { id: gift, x: rect.cx, seat: rect.seat };
    s.vx = 0; s.modeStartWall = now; s.modeTime = 0; s.modeEnd = now + useMs; s.nextThink = now + useMs + 6000;
    s.lastInteract = now; s.lastCall = now; s.lastLocalActionAt = now;
    s.mode = gift === "cushion" ? "knead" : "nap";
    s.emotionOverride = gift === "cushion" ? "amore" : "assonnata"; s.emotionUntil = s.modeEnd;
    /* «Faccio un pisolino?»: con il riposino è accontentato, senza passare dalla nanna */
    if (gift === "rest" && wishKindRef.current === "rest") {
      wishSlotRef.current = satisfyWishSlot(wishSlotRef.current, "rest", now);
      wishKindRef.current = null; setWishUi(null);
      api.fulfillWish({ kind: "rest" }).then((res) => queryClient.setQueryData(["pet"], { state: res.state })).catch(() => { /* il riposino vale lo stesso */ });
    }
    if (gift === "cushion") { applyMindLocal("gentle"); say(curDef().kneadSay, 2400); if (soundRef.current) playSound("cuddle", s.character); }
  }
  /* usato fino in fondo: l'effetto e l'attesa li decide il server */
  finishGiftRef.current = (gift) => {
    const profile = activeProfileIdRef.current;
    const masc = curDef().masc;
    api.useGift({ gift }).then((res) => {
      if (activeProfileIdRef.current !== profile) return;
      queryClient.setQueryData(["pet"], { state: res.state });
      const s = sim.current;
      if (res.applied) { adoptStats(res.state, res.change); burst(gift === "cushion" ? "heart" : "star", 6); }
      s.emotionOverride = "felice"; s.emotionUntil = performance.now() + 3200;
      say(gift === "cushion"
        ? (res.applied ? "Che morbido! Ho il cuore più pieno, {nome}." : "Che morbido… ci starei per ore.")
        : (res.applied ? "Che riposino! Ho di nuovo energia, {nome}!" : `Sono già ${masc ? "riposato" : "riposata"}: il prossimo fra qualche minuto.`), 3000);
    }).catch(() => setNotice(`Ops, ${curDef().name} non ha sentito. Riprova tra un attimo.`));
  };

  /* Logica pura intent di stanza eseguita in makeInput PRIMA di updateScene (un solo loop rAF). */
  const stepRoomIntentRef = useRef<(now: number, simNow: number) => void>(() => {});
  /* now = tempo di parete (campi di scena); simNow = orologio di simulazione (scadenza e arrivo dell'intento). */
  stepRoomIntentRef.current = (now: number, simNow: number) => {
    if (recoveringNow()) {
      roomIntentRef.current = null;
      pendingGiftRef.current = null;
      pendingTreatRef.current = 0;
      return;
    }
    const intent = roomIntentRef.current;
    const waiting = pendingGiftRef.current;
    if (waiting && !intent) {
      const { mode, sleeping, session } = sim.current;
      if (now > waiting.until || sleeping || (session && session.id !== "bagno")) pendingGiftRef.current = null;
      else if (canTriggerRoomHotspot({ sleeping, inGame: mode === "game", mustGiveName: false, modalOpen: false, mode, onPet: false })) { pendingGiftRef.current = null; if (waiting.gift === "belly") onTryBelly(); else if (typeof waiting.gift === "object") goToLevel(waiting.gift.level, waiting.gift.x); else goToGift(waiting.gift, true); }
      return;
    }
    if (pendingTreatRef.current && !intent) {
      const { mode, sleeping, session } = sim.current;
      if (now > pendingTreatRef.current || sleeping || session) pendingTreatRef.current = 0;
      else if (canTriggerRoomHotspot({ sleeping, inGame: mode === "game", mustGiveName: false, modalOpen: false, mode, onPet: false })) goToTreat();
      return;
    }
    if (!intent) return;
    const s = sim.current;
    if (settingsOpenRef.current || chatOpenRef.current || mustGiveNameRef.current) {
      roomIntentRef.current = null;
      return;
    }
    const dec = decideRoomIntentProgress(intent, { x: s.x, mode: s.mode, sleeping: s.sleeping, level: s.hop ? -1 : s.level ?? 0 }, simNow);
    if (dec.kind === "none") {
      if (s.sleeping || s.mode === "game") roomIntentRef.current = null;
      return;
    }
    const stillFar = (Math.abs(s.x - intent.targetX) > 34 || Boolean(s.hop) || (s.level ?? 0) !== intent.level) && simNow < intent.expiresAt;
    if (dec.kind === "keep_walking" || (stillFar && dec.kind !== "start_sleep")) {
      s.forceRunUntil = 0;
      if (s.mode !== "walk") {
        s.mode = "walk"; s.modeStartWall = now; s.modeTime = 0;
      }
      if (!s.route) { s.targetX = intent.targetX; s.route = { level: intent.level, x: intent.targetX, hurry: intent.kind === "treat" }; }
      s.speed = intent.kind === "treat" ? 230 : 128;
      s.nextThink = now + 9000;
      s.lastInteract = now;
      return;
    }
    roomIntentRef.current = null;
    if (dec.kind === "start_sleep") {
      applyLocalAction("sleep");
      return;
    }
    /* scaduto a metà strada: l'effetto vale solo se è arrivato davvero */
    if (s.hop || (s.level ?? 0) !== intent.level || Math.abs(s.x - intent.targetX) > (dec.kind === "start_treat" ? 60 : 40)) return;
    if (dec.kind === "start_watch") {
      s.mode = "watch";
      s.modeStartWall = now; s.modeTime = 0;
      s.modeEnd = now + ROOM_WATCH_MS;
      s.nextThink = s.modeEnd + 4500;
      s.vx = 0;
      s.dir = dec.dir ?? intent.lookDir;
      s.face = s.dir;
      s.emotionOverride = null; s.emotionUntil = 0;
      s.lastInteract = now; s.lastCall = now; s.lastLocalActionAt = now;
      benefitFrom("finestra");
      const lines = WINDOW_MARE_LINES[s.character === "buddy" ? "buddy" : s.character === "cookie" ? "cookie" : "nina"];
      say(lines[Math.floor(Math.random() * lines.length)] ?? lines[0]!, 4200);
      return;
    }
    if (dec.kind === "start_cushion" || dec.kind === "start_nap") {
      settleOnGift(dec.kind === "start_cushion" ? "cushion" : "rest");
      return;
    }
    if (dec.kind === "start_treat") {
      serveTreat();
      return;
    }
    if (dec.kind === "start_sip" || dec.kind === "start_sniff") {
      const id: ObjId = dec.kind === "start_sip" ? "tazza" : "vaso";
      if (!standing(id)) return; /* nel frattempo è caduto */
      s.mode = id === "tazza" ? "sip" : "headbutt";
      s.modeStartWall = now; s.modeTime = 0; s.modeEnd = now + 3600; s.nextThink = now + 8000;
      s.vx = 0; s.dir = dec.dir ?? 1; s.face = s.dir;
      s.lastInteract = now; s.lastCall = now; s.lastLocalActionAt = now;
      benefitFrom(id);
      recordProgressEvent("room_visit", undefined, { kind: "autonomy", title: id === "tazza" ? "Un sorso insieme" : "Il profumo del fiore", text: id === "tazza" ? "Una pausa vicino alla tazza." : "Un momento tranquillo vicino al fiore." });
      return;
    }
    if (dec.kind === "start_play") {
      triggerCushionPlay();
      return;
    }
  };

  /* Se il recupero arriva da un polling o da un'altra scheda, chiude anche ciò che era già in scena. */
  useEffect(() => {
    if (!recoveryNow) return;
    setPlayPicker(false);
    setPlayUi(false);
    setSessionView(null);
    setSessionResult(null);
    setPillX(null);
    setToolUi(null);
    setTreatUi(null);
    setChatOffers(null);
    lastChatActionRef.current = null;
    roomIntentRef.current = null;
    pendingGiftRef.current = null;
    pendingTreatRef.current = 0;
    treatDragRef.current = false;
    toyDragRef.current = { active: false, pointerId: -1, samples: [] };
    sessionPidRef.current = null;
    scratchRef.current = null;
    grabRef.current.pending = false;
  }, [recoveryNow]);

  /* Round dei 5 punti collegato al gioco interattivo reale (contatti fra peluche e giocattolo). */
  const roundUiRef = useRef({ score: 0, phase: "idle" as RoundPhase, timedOut: false });
  const resetRoundUiIfNeeded = (next: RoundState) => {
    const cur = roundUiRef.current;
    if (cur.score !== next.score || cur.phase !== next.phase || cur.timedOut !== next.timedOut) {
      roundUiRef.current = { score: next.score, phase: next.phase, timedOut: next.timedOut };
      setRoundUi(roundUiRef.current);
    }
  };

  const startFreshRound = () => {
    const now = performance.now();
    const next = startRound(now, roundRef.current);
    roundRef.current = next;
    completeGameSentRef.current = next.startedAt;
    if (sim.current.mode !== "game" || !playUi) {
      startOrStopInteractivePlay();
    } else if (sim.current.ball) {
      sim.current.ball.x = clampN(sim.current.x + 90, 48, sizeRef.current.w - 48);
      sim.current.ball.y = groundY() - 30;
    }
    lastSeenNudgeRef.current = sim.current.gameLastNudge;
    resetRoundUiIfNeeded(roundRef.current);
  };

  /* Avvia ogni round nuovo quando il giocatore entra nel gioco interattivo dal pulsante Gioca. */
  const playUiRef = useRef(playUi);
  playUiRef.current = playUi;
  useEffect(() => {
    if (!playUi) {
      roomIntentRef.current = null;
      if (roundRef.current.phase !== "idle") {
        roundRef.current = stopRound(roundRef.current);
        resetRoundUiIfNeeded(roundRef.current);
      }
    }
  }, [playUi]); // eslint-disable-line react-hooks/exhaustive-deps

  const stepRoundOnFrame = (s: SimState, now: number) => {
    // Avvia il round la prima volta che l'utente entra in modalità gioco (anche se entrato dal codice/test).
    if (s.mode === "game" && !s.sleeping) {
      if (roundRef.current.phase === "idle") {
        roundRef.current = startRound(now, roundRef.current);
        lastSeenNudgeRef.current = s.gameLastNudge;
      }
      if (toyDragRef.current.active) {
        roundRef.current = touchRoundActivity(roundRef.current, now);
      }
      if (s.ball && roundRef.current.phase === "playing" && s.gameLastNudge !== lastSeenNudgeRef.current) {
        lastSeenNudgeRef.current = s.gameLastNudge;
        const out = registerRoundContact(roundRef.current, now, { x: s.ball.x, y: s.ball.y });
        roundRef.current = out.round;
        if (out.scored) {
          burstRef.current("star", 3);
          if (!out.completed) {
            const phrases = s.character === "buddy"
              ? ["Evviva! Un punto per noi, {nome}!", "Bau! Un'altra presa!"]
              : s.character === "cookie"
                ? ["Squittio! Presa al volo!", "Carotina acchiappata, {nome}!"]
                : ["Miao! Preso, {nome}!", "Acchiappata al volo!"];
              say(phrases[Math.floor(Math.random() * phrases.length)]!, 1700);
          }
        }
        if (out.completed) {
          const roundKey = roundRef.current.startedAt;
          if (completeGameSentRef.current !== roundKey) {
            completeGameSentRef.current = roundKey;
            burstRef.current("heart", 10);
            burstRef.current("star", 8);
            say("Cinque prese! Evviva, che bravi che siamo, {nome}!", 3800);
            if (soundRef.current) playSound(curDef().voiceSound, s.character);
            api.completeGame({}).then((res) => {
              queryClient.setQueryData(["pet"], { state: res.state });
              adoptStats(res.state, res.change);
            }).catch(() => { /* nessuna punizione */ });
          }
        }
      }
      resetRoundUiIfNeeded(roundRef.current);
    } else {
      const t = tickRound(roundRef.current, now);
      if (t !== roundRef.current) roundRef.current = t;
      if (roundRef.current.phase !== "idle" && !playUiRef.current) {
        resetRoundUiIfNeeded(roundRef.current);
      }
    }
  };

  /* Reset giornata 3F: conserva Legame, nomi, personaggio, tratti e chi non deve ridare il nome. */
  const dayReset = useMutation({
    mutationFn: async (context: AsyncProfileContext) => {
      cancelPetQuery();
      mindResetBarrierRef.current += 1;
      if (mindTimerRef.current !== null) {
        window.clearTimeout(mindTimerRef.current);
        mindTimerRef.current = null;
      }
      await flushMindRef.current();
      if (!asyncProfileContextIsCurrent(context)) throw new Error("Il contesto è cambiato: reset annullato.");
      return api.resetPet({}, context.profile);
    },
    onSuccess: (res, context) => {
      if (!asyncProfileContextIsCurrent(context)) return;
      cancelPetQuery();
      queryClient.setQueryData(["pet"], { state: res.state });
      if (res.state.mind && recoveryActive(healthOf(res.state.mind.mondo, res.state.character), Date.now())) {
        setConfirmResetDay(false);
        setSettingsNotice("Sto ancora recuperando: il reset della giornata sarà possibile dopo i 30 minuti.");
        return;
      }
      mindGenerationRef.current += 1;
      mindDirtyRef.current = false;
      chatProfileApplyGuard(activeProfileIdRef.current);
      if (res.state.mind) writeMind(sim.current, parseMind(res.state.mind, Date.now()));
      mindLoadedRef.current = true;
      void queryClient.invalidateQueries({ queryKey: ["pet"] });
      roomIntentRef.current = null;
      setConfirmResetDay(false);
      setConfirmReset(false);
      setSettingsOpen(false);
      if (!mustGiveNameRef.current) {
        say("È un nuovo giorno insieme, {nome}! Cosa facciamo di bello?", 3600);
      }
    },
    onError: (_error, context) => {
      if (asyncProfileContextIsCurrent(context)) setSettingsNotice("Non si riesce a ricominciare la giornata. Riprova.");
    },
    onSettled: () => {
      mindResetBarrierRef.current = Math.max(0, mindResetBarrierRef.current - 1);
      if (mindResetBarrierRef.current === 0 && mindLoadedRef.current && mindDirtyRef.current) scheduleMindSync();
    },
  });

  const closeSettings = () => {
    setSettingsOpen(false);
    setConfirmReset(false);
    setConfirmResetDay(false);
    setConfirmClearMem(false);
  };

  const characterCards = (["nina", "buddy", "cookie"] as CharacterId[]).map((id) => ({
    id,
    name: petNamesUi[id] || CHARACTERS[id].name,
    desc: CHARACTERS[id].desc,
    masc: CHARACTERS[id].masc,
    thumb: CHARACTERS[id].thumb,
  }));

  /* Lotto 4B: prefetch intelligente dei due chunk modali DOPO che la scena e' pronta (niente risparmio dati). */
  useEffect(() => {
    if (!spritesReady || !pet.data) return;
    const conn = (typeof navigator !== "undefined" ? (navigator as Navigator & { connection?: { saveData?: boolean } }).connection : undefined);
    if (conn?.saveData) return;
    let cancelled = false;
    const runPrefetch = () => {
      if (cancelled) return;
      void import("./features/settings/SettingsPanel").catch(() => {});
      void import("./features/chat/ChatPanel").catch(() => {});
    };
    let idleId: number | undefined;
    const timerId = window.setTimeout(() => {
      const w = window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number };
      if (w.requestIdleCallback) {
        idleId = w.requestIdleCallback(runPrefetch, { timeout: 2500 });
      } else {
        runPrefetch();
      }
    }, 2800);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      const w = window as unknown as { cancelIdleCallback?: (id: number) => void };
      if (idleId !== undefined && w.cancelIdleCallback) w.cancelIdleCallback(idleId);
    };
  }, [spritesReady, Boolean(pet.data)]); // eslint-disable-line react-hooks/exhaustive-deps

  function onToyPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    sim.current.lastPointerAt = performance.now();
    sim.current.lastInteract = performance.now();
    if (mustGiveNameRef.current || sim.current.sleeping || !playUi) return;
    const s = sim.current;
    const bToy = s.ball;
    if (!bToy) return;
    const p = pointerPos(e);
    const now = performance.now();
    toyDragRef.current = { active: true, pointerId: e.pointerId, samples: [{ x: p.x, y: p.y, t: now }] };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ok */ }
    bToy.x = clampN(p.x, 28, sizeRef.current.w - 28);
    bToy.y = clampN(p.y + 21 * gameContactScale(sizeRef.current.w, sizeRef.current.h, s.sizeScale), 75, groundY());
    bToy.vx = 0; bToy.vy = 0;
    bToy.until = now + 3600000;
  }

  function onToyPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = toyDragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    const s = sim.current;
    if (!s.ball) return;
    const p = pointerPos(e);
    const now = performance.now();
    s.ball.x = clampN(p.x, 28, sizeRef.current.w - 28);
    s.ball.y = clampN(p.y + 21 * gameContactScale(sizeRef.current.w, sizeRef.current.h, s.sizeScale), 75, groundY());
    s.ball.vx = 0;
    s.ball.vy = 0;
    d.samples.push({ x: p.x, y: p.y, t: now });
    while (d.samples.length > 2 && now - (d.samples[0]?.t ?? now) > 120) d.samples.shift();
  }

  function onToyPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const d = toyDragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    d.active = false;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* ok */ }
    const s = sim.current;
    if (!s.ball) return;
    const now = performance.now();
    const first = d.samples[0];
    const lastS = d.samples[d.samples.length - 1];
    const span = first && lastS ? (lastS.t - first.t) / 1000 : 0;
    const vx = span > 0.025 ? (lastS!.x - first!.x) / span : 0;
    const vy = span > 0.025 ? (lastS!.y - first!.y) / span : 0;
    s.ball.vx = clampN(Math.abs(vx) > 50 ? vx : 0, -560, 560);
    s.ball.vy = span > 0.025 && vy < -30 ? clampN(vy, -700, 100) : (s.ball.y < groundY() - 12 ? -30 : -190);
    s.ball.until = now + (s.mode === "game" ? 3600000 : 8000);
    d.samples = [];
  }

  type ProfilePetStateT = ApiResponse<typeof api, "getState">["state"];

  function applyProfileSwitchResult(res: { profiles: ProfileSummaryItem[]; activeId: string; chat?: { role: "user" | "nina"; text: string; viaDuck?: boolean }[]; state?: unknown }, targetId: string) {
    cancelPetQuery();
    nameSavingUntilRef.current = 0;
    characterOverrideUntil.current = 0;
    const curPid = activeProfileIdRef.current;
    if (curPid && curPid !== targetId) chatCacheRef.current[curPid] = chatMsgsRef.current;
    /* Il salvataggio del profilo precedente è già stato atteso prima della richiesta.
       Qui si invalida soltanto il timer: una risposta vecchia non deve più scrivere questo profilo. */
    mindGenerationRef.current += 1;
    if (mindTimerRef.current !== null) {
      window.clearTimeout(mindTimerRef.current);
      mindTimerRef.current = null;
    }
    mindDirtyRef.current = false;
    mindLoadedRef.current = false; /* la mente del nuovo profilo si carica e conta come visita */
    endSession(sim.current); /* il gioco in corso appartiene al profilo che si sta lasciando */
    setSessionView(null);
    setTabProfileId(targetId);
    activeProfileIdRef.current = targetId;
    setActiveProfileId(targetId);
    setProfilesList(res.profiles);
    const st = (res.state || null) as ProfilePetStateT | null;
    if (st) {
      queryClient.setQueryData(["pet"], { state: st });
      sim.current.character = st.character || "nina";
      setCharacterUi(sim.current.character);
      sim.current.sleeping = st.sleeping;
      setSleepUi(null);
      sim.current.happiness = st.happiness;
      sim.current.satiety = st.satiety;
      sim.current.energy = st.energy;
      if (st.mind) adoptServerMind(st.mind);
      sim.current.traits = st.traits;
      sim.current.sizeScale = st.sizeScale ?? 1;
      if (st.petNames) {
        petNamesRef.current = st.petNames;
        setPetNamesUi(st.petNames);
      }
      if (st.brain) {
        sim.current.brainInfo = {
          favorite: st.brain.favorite, usualFeedHour: st.brain.usualFeedHour,
          usualPlayHour: st.brain.usualPlayHour, visits: st.brain.visits,
          returns: st.brain.returns, facts: st.brain.facts,
        };
      } else {
        sim.current.brainInfo = null;
      }
    }
    const profMeta = res.profiles.find((pr) => pr.id === targetId);
    const ownerNm = ((st?.ownerName || profMeta?.name || "") + "").trim();
    sim.current.name = ownerNm;
    setLocalName(ownerNm || null);
    sim.current.lastGoodDef = null;
    sim.current.prevDrawDef = null;
    sim.current.fadeStart = -9999;
    touchPoseRef.current = { def: null, until: 0 };
    sim.current.curDef = CHARACTERS[sim.current.character].frames.idle[0] as FrameDef;
    sim.current.x = clampN(sizeRef.current.w / 2, 80, sizeRef.current.w - 80);
    backOnTheRug();
    sim.current.vx = 0; sim.current.vy = 0;
    stopInteractivePlayLocal(true);
    sim.current.mode = sim.current.sleeping ? "sleep" : "sit";
    sim.current.modeTime = 0;
    const now = performance.now();
    sim.current.modeStartWall = now;
    sim.current.modeEnd = now + 4000;
    sim.current.nextThink = now + 4200;
    sim.current.lastLocalActionAt = now;
    sim.current.lastInteract = now;
    sim.current.lastCall = now;
    sim.current.needs.noia = 25;
    sim.current.emotionOverride = null;
    sim.current.emotionUntil = 0;
    calmDown(sim.current); sim.current.anger = 0; sim.current.calmUntil = 0; sim.current.treatX = null;
    sim.current.game = null;
    sim.current.bowlUntil = 0;
    setBowlOn(false);
    setMessage(null);
    setParticles([]);
    (window as unknown as { __ninaPreloadSpecies?: (c: CharacterId) => void }).__ninaPreloadSpecies?.(sim.current.character);

    const nextChat = Array.isArray(res.chat) ? res.chat : (chatCacheRef.current[targetId] || []);
    chatProfileApplyGuard(targetId);
    chatCacheRef.current[targetId] = nextChat;
    setChatMsgs(nextChat);
    chat.reset();
    setChatError("");
    setChatDraft("");
    cancelChatGreeting();
    chatOpenRef.current = false;
    setChatOpen(false);
    greetedRef.current = !ownerNm;
    setConfirmClearMem(false);
    const need = !ownerNm;
    mustGiveNameRef.current = need;
    setMustGiveName(need);
    setEditingName(false);
    setNameDraft("");
    setNameError("");
  }

  async function switchProfileById(targetId: string) {
    if (profileBusy || firstNameSave.isPending || targetId === activeProfileIdRef.current) return;
    setProfileBusy(true);
    setProfileNotice("");
    try {
      const prevPid = activeProfileIdRef.current || chatOwnerIdRef.current;
      if (prevPid && prevPid !== targetId) {
        await apiProfile.profileSaveChat({ id: prevPid, chat: chatMsgsRef.current }).catch(() => {});
        await flushMindRef.current();
      }
      chatOwnerIdRef.current = targetId;
      const res = await apiProfile.profileSwitch({ id: targetId });
      applyProfileSwitchResult(res, targetId);
      const p = res.profiles.find((pr) => pr.id === targetId);
      setProfileNotice(`Profilo attivo: ${p?.name || "tuo"} (ricordi, nome e chat separati).`);
    } catch {
      setProfileNotice("Non si riesce a cambiare profilo. Riprova.");
    } finally {
      setProfileBusy(false);
    }
  }

  async function createProfileFromForm() {
    const clean = newProfileName.replace(/\s+/g, " ").trim().slice(0, 30);
    if (!clean) { setProfileNotice("Scrivi il nome della persona per il nuovo profilo."); return; }
    setProfileBusy(true);
    setProfileNotice("");
    try {
      await flushMindRef.current();
      const res = await apiProfile.profileCreate({ name: clean });
      applyProfileSwitchResult(res, res.activeId);
      setAddingProfile(false);
      setNewProfileName("");
      setProfileNotice(`Creato il profilo di ${clean}: nome, ricordi e chat sono solo suoi!`);
    } catch (err) {
      setProfileNotice((err as Error)?.message || "Profilo non creato. Riprova.");
    } finally {
      setProfileBusy(false);
    }
  }

  async function submitRenameProfile(id: string) {
    const clean = renameDraft.replace(/\s+/g, " ").trim().slice(0, 30);
    if (!clean) { setProfileNotice("Scrivi un nome valido per il profilo."); return; }
    setProfileBusy(true);
    try {
      await flushMindRef.current();
      const res = await apiProfile.profileRename({ id, name: clean });
      setProfilesList(res.profiles);
      if (id === activeProfileIdRef.current) {
        sim.current.name = clean;
        setLocalName(clean);
        nameSavingUntilRef.current = performance.now() + 4000;
        const st = (res.state || null) as ProfilePetStateT | null;
        if (st) queryClient.setQueryData(["pet"], { state: st });
        mustGiveNameRef.current = false;
        setMustGiveName(false);
      }
      setRenameForId(null);
      setRenameDraft("");
      setProfileNotice(`Profilo rinominato in ${clean}.`);
    } catch (err) {
      setProfileNotice((err as Error)?.message || "Profilo non rinominato. Riprova.");
    } finally {
      setProfileBusy(false);
    }
  }

  async function deleteProfileRow(id: string) {
    if (profilesList.length <= 1) {
      setProfileNotice("Deve restare almeno un profilo. Per azzerare quello che stai usando puoi scegliere «Ricomincia da capo» più sotto.");
      setDeleteConfirmId(null);
      return;
    }
    setProfileBusy(true);
    try {
      await apiProfile.profileSaveChat({ id: activeProfileIdRef.current || chatOwnerIdRef.current, chat: chatMsgsRef.current }).catch(() => {});
      await flushMindRef.current();
      const res = await apiProfile.profileDelete({ id });
      setDeleteConfirmId(null);
      if (id === activeProfileIdRef.current) {
        const newPid = res.stateProfileId || res.activeId;
        applyProfileSwitchResult({ ...res, activeId: newPid }, newPid);
        setSettingsOpen(true);
      } else {
        setProfilesList(res.profiles);
      }
      setProfileNotice("Profilo eliminato. Gli altri profili non sono stati toccati.");
    } catch (err) {
      setProfileNotice((err as Error)?.message || "Profilo non eliminato. Riprova.");
      setDeleteConfirmId(null);
    } finally {
      setProfileBusy(false);
    }
  }

  function handleReaction(r: Reaction, eventId?: string) {
    const progressEventId = r.eventId ?? eventId;
    const s = sim.current;
    const now = performance.now();
    if (recoveringNow()) { say("Sto ancora dormendo per recuperare: nessuna azione fino alla fine dei 30 minuti.", 3000); return; }
    /* Mentre giochiamo davvero in modalità interattiva la risposta server di play non riavvia il filmato! */
    if ((s.mode === "game" || s.mode === "session") && (r.kind === "play" || r.kind === "blocked")) return;
    /* Quando l'azione è bloccata mostriamo SOLO il messaggio: niente cambio pose, palle o nanna! */
    if (r.kind === "blocked") {
      say(r.message, 3400);
      return;
    }
    /* durante la prima presentazione (nome non ancora scelto) non dire frasi di risveglio contraddittorie */
    if (!s.name && r.kind === "wake") return;
    const justStartedLocally = now - s.lastLocalActionAt < 6000;
    if (r.kind === "cuddle" && (s.mode === "belly" || s.mode === "sick")) return; /* a pancia in su, o malato, parla già lui */
    if (r.kind === "tap" && now - s.lastCatchMsg < 3500) return; /* ha appena acchiappato il dito: l'ha già detto */
    if (r.kind === "play" && justStartedLocally) return; /* il gioco parla da sé, anche se è già finito («È già tutto per terra!») */
    /* Con l'ID il reducer scarta la risposta già applicata localmente, anche
       se arriva dopo sei secondi. Senz'ID vale il vecchio fallback per client legacy. */
    if (progressEventId || !justStartedLocally) {
      const identity = progressEventId ? { eventId: progressEventId } : {};
      if (r.kind === "feed") recordProgressEvent("feed", undefined, { kind: "feed", title: "Una pappa insieme", text: "Un pasto tranquillo, anche quando lo ha chiesto lui.", ...identity });
      else if (r.kind === "cuddle") recordProgressEvent("cuddle", undefined, { kind: "cuddle", title: "Coccole insieme", text: "Un momento di vicinanza tranquillo.", ...identity });
      else if (r.kind === "groom") recordProgressEvent("groom", undefined, { kind: "groom", title: "Una spazzolatura insieme", text: "Il pelo è stato spazzolato con delicatezza, insieme.", ...identity });
      else if (r.kind === "sleep") recordProgressEvent("sleep", undefined, { kind: "sleep", title: "Una nanna insieme", text: "Il sonno arriva piano, senza fretta.", ...identity });
    }
    say(r.kind === "feed" && isIll(s) ? pickLine("sickFeed") : r.message, 3200);

    if (r.kind === "feed") {
      if (s.sleeping || justStartedLocally || s.mode === "eat") return;
      positionBowlForMeal();
      s.bowlUntil = now + MEAL_MS;
      setBowlOn("piena");
      s.vx = 0;
      s.mode = "eat"; s.modeStartWall = now; s.modeEnd = now + MEAL_MS; s.nextThink = now + 14000;
    } else if (r.kind === "cuddle") {
      if (!s.sleeping && !justStartedLocally && !s.finger?.down) {
        s.mode = "purr"; s.modeStartWall = now; s.modeEnd = now + 3400; s.nextThink = now + 5600;
      }
      burst("heart", 5);
    } else if (r.kind === "groom") {
      if (!s.sleeping && !justStartedLocally) {
        s.mode = "groom"; s.modeStartWall = now; s.modeTime = 0;
        s.modeEnd = now + 5200; s.nextThink = now + 12000;
      }
      burst("sparkle", 4);
    } else if (r.kind === "play") {
      /* Se playtime è già partito da applyLocalAction NON lo riavviamo e non aggiungiamo palline */
      if (!s.sleeping && !justStartedLocally && s.mode !== "playtime" && s.mode !== "game" && s.mode !== "session" && now >= s.modeEnd) {
        const W = sizeRef.current.w;
        const fromLeft = s.x > W * 0.6;
        s.dir = fromLeft ? -1 : 1;
        s.ball = { x: fromLeft ? 56 : W - 56, y: groundY() - 30, vx: fromLeft ? 180 : -180, vy: -250, until: now + 3600 };
        setBallOn(true);
        s.game = null;
        s.mode = "playtime"; s.modeStartWall = now; s.modeTime = 0; s.modeEnd = now + 3600; s.nextThink = now + 6200;
      }
    } else if (r.kind === "sleep") {
      if (s.mode !== "sleepRitual" && s.mode !== "sleep") startSleepRitual();
    } else if (r.kind === "wake") {
      if (s.mode === "sleep" || s.mode === "sleepRitual") {
        s.mode = "wake"; s.modeStartWall = now; s.modeEnd = now + 2400; s.nextThink = now + 4500;
      }
    }
  }

  /* ---------- precaricamento sprite ----------
     Priorita' alle clip critiche (penzola, nanna): se il webview serve
     asset vecchi o un 404 da cache, il fotogramma viene RICARICATO con
     cache-busting invece di restare rotto per sempre (fallback silenzioso
     alla posa idle = "non cambia clip" sul telefono). */
  useEffect(() => {
    let cancelled = false;
    /* Richieste contemporanee della stessa posa condividono un solo decode.
       Le chiamate da cambio profilo/specie non sostituiscono immagini ancora in caricamento. */
    const inFlight = new Map<FrameDef, Promise<void>>();
    const loadDef = (def: FrameDef): Promise<void> => {
      if (!def.broken && def.img?.complete && def.img.naturalWidth > 0) return Promise.resolve();
      const pending = inFlight.get(def);
      if (pending) return pending;
      const job = new Promise<void>((resolve) => {
        const img = new Image();
        img.decoding = "async";
        let settled = false;
        const finish = (ok: boolean) => {
          if (settled) return;
          settled = true;
          def.broken = !ok;
          if (!ok && def.retries < 3) {
            def.retries += 1;
            def.nextRetry = performance.now() + 700 * def.retries;
            window.setTimeout(() => { if (!cancelled) void loadDef(def); }, 700 * def.retries);
          }
          resolve();
        };
        img.onerror = () => finish(false);
        img.onload = () => finish(true);
        def.img = img;
        img.src = def.retries > 0 ? `${def.src}${def.src.includes("?") ? "&" : "?"}v=${BUILD_VERSION}-${def.retries}` : def.src;
        if (typeof img.decode === "function") void img.decode().then(() => finish(true), () => { if (img.complete) finish(img.naturalWidth > 0); });
      });
      inFlight.set(def, job);
      void job.finally(() => { if (inFlight.get(def) === job) inFlight.delete(def); });
      return job;
    };
    (window as unknown as { __ninaReloadFrame?: (d: FrameDef) => void }).__ninaReloadFrame = (d) => { void loadDef(d); };
    // Carica subito solo la specie attiva; gli altri set arrivano quando il
    // personaggio viene scelto, senza download iniziali non necessari.
    const initialCh = (sim.current.character || "nina") as CharacterId;
    const initialSet = [...SPECIES_FRAME_SETS[initialCh]];
    let preloadDoneCurrent = false;
    const markReady = () => {
      if (!preloadDoneCurrent) {
        preloadDoneCurrent = true;
        if (!cancelled) setSpritesReady(true);
      }
    };
    // Concorrenza morbida a blocchi da 14 per non intasare decode() su cellulari modesti
    const loadBatch = async (list: FrameDef[]) => {
      for (let i = 0; i < list.length; i += 14) {
        if (cancelled) return;
        await Promise.all(list.slice(i, i + 14).map(loadDef));
      }
    };
    void Promise.race([loadBatch(initialSet), new Promise<void>((r) => window.setTimeout(r, 1400))]).then(markReady);
    // Hook interno chiamato quando si cambia personaggio: precarica subito tutte le pose di quella specie.
    (window as unknown as { __ninaPreloadSpecies?: (ch: CharacterId) => void }).__ninaPreloadSpecies = (ch: CharacterId) => {
      if (!SPECIES_FRAME_SETS[ch]) return;
      void loadBatch([...SPECIES_FRAME_SETS[ch]]);
    };
    return () => { cancelled = true; };
  }, []);

  /* ---------- motore: un solo loop rAF, delta-time, canvas ---------- */
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    /* ombra morbida pre-renderizzata: niente blur/filtri nel loop */
    const shadowSprite = document.createElement("canvas");
    shadowSprite.width = 256; shadowSprite.height = 64;
    const sctx = shadowSprite.getContext("2d");
    if (sctx) {
      const grad = sctx.createRadialGradient(128, 32, 4, 128, 32, 126);
      grad.addColorStop(0, "rgba(30,10,25,0.62)");
      grad.addColorStop(0.45, "rgba(30,10,25,0.36)");
      grad.addColorStop(0.9, "rgba(30,10,25,0)");
      grad.addColorStop(1, "rgba(30,10,25,0)");
      sctx.fillStyle = grad;
      sctx.save();
      sctx.translate(128, 32); sctx.scale(1, 0.25); sctx.translate(-128, -32);
      sctx.beginPath(); sctx.arc(128, 32, 126, 0, Math.PI * 2); sctx.fill();
      sctx.restore();
    }

    const applySize = () => {
      const r = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sizeRef.current = { w: r.width, h: r.height, dpr };
      if (roomImgRef.current) roomImgRef.current.style.objectPosition = roomObjectPosition(r.width, r.height, wideRoomRef.current);
      /* Assegnare canvas.width/height cancella il canvas anche a parita' di
         valore: su telefono il ResizeObserver puo' scattare spesso (barre del
         browser) e Nina lampeggiava/spariva. Ridimensiona solo se cambia. */
      const cw = Math.round(r.width * dpr);
      const ch = Math.round(r.height * dpr);
      if (canvas.width !== cw) canvas.width = cw;
      if (canvas.height !== ch) canvas.height = ch;
    };
    applySize();
    const ro = new ResizeObserver(applySize);
    ro.observe(stage);
    const s0 = sim.current;
    if (!s0.ready) s0.x = sizeRef.current.w / 2;
    if (s0.y > floorLine()) s0.y = floorLine();
    s0.x = clampN(s0.x, 60, Math.max(120, sizeRef.current.w - 60));
    s0.rest = newRest(performance.now());

    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = reducedMq.matches;
    const onReducedMotionChange = () => { reduced = reducedMq.matches; };
    try { reducedMq.addEventListener("change", onReducedMotionChange); } catch { /* browser datato */ }
    if (!s0.lastInteract) s0.lastInteract = performance.now();
    let debugClipOverride: ClipName | null = null;
    
    
    
    
    let lastSpeciesForPreload: CharacterId = sim.current.character;
    const loopRt = createSimRuntime();
    petSounds.init(soundRef.current, sim.current.character);
    
    
    
    
    const ownerOfDef = (d: FrameDef | null | undefined): CharacterId | "none" => {
      if (!d) return "none";
      if (SPECIES_FRAME_SETS.nina.has(d)) return "nina";
      if (SPECIES_FRAME_SETS.buddy.has(d)) return "buddy";
      if (SPECIES_FRAME_SETS.cookie.has(d)) return "cookie";
      return "none";
    };

    /* misura fps (per verifica): window.__ninaPerf() */
    const frameTimes: number[] = [];
    (window as unknown as { __ninaPerf?: () => unknown }).__ninaPerf = () => {
      const arr = frameTimes.slice(-240);
      if (!arr.length) return { frames: 0 };
      const sorted = [...arr].sort((a, b) => a - b);
      const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
      return {
        frames: arr.length,
        fps: Math.round(1000 / avg),
        avgMs: Math.round(avg * 100) / 100,
        p95Ms: Math.round((sorted[Math.floor(sorted.length * 0.95)] ?? 0) * 100) / 100,
        worstMs: Math.round((sorted[sorted.length - 1] ?? 0) * 100) / 100,
        mode: sim.current.mode,
        clip: sim.current.clip,
        x: Math.round(sim.current.x),
        y: Math.round(sim.current.y),
      };
    };

    /* gancio di verifica dal vivo: stato, opacita' reale del canvas e
       forzatura dei comportamenti autonomi (pulizia, rotolamento, ecc.) */
    (window as unknown as { __nina?: unknown }).__nina = {
      state: (opts?: { alpha?: boolean }) => {
        const s = sim.current;
        let alpha = -1;
        /* readback del canvas (getImageData) solo su richiesta esplicita: costoso a ogni frame */
        if (opts && opts.alpha) {
          try {
            const cx = Math.round((s.mode === "held" ? s.anchor.x + Math.sin(s.theta) * 60 : s.x) * sizeRef.current.dpr);
            const cy = Math.round((s.mode === "held" ? s.anchor.y + Math.cos(s.theta) * 60 : s.y - 42) * sizeRef.current.dpr);
            alpha = ctx.getImageData(clampN(cx, 0, canvas.width - 1), clampN(cy, 0, canvas.height - 1), 1, 1).data[3] ?? -1;
          } catch { alpha = -1; }
        }
        return {
          mode: s.mode, clip: s.clip,
          session: s.session ? { id: s.session.id, phase: s.session.phase, timer: Math.round(s.session.timer * 100) / 100, t: Math.round(s.session.t * 10) / 10, propX: Math.round(s.session.prop.x), propY: Math.round(s.session.prop.y), tunnelHole: s.session.tunnelHole, x: Math.round(s.x), targetX: Math.round(s.targetX ?? -1), carrying: s.session.carrying, punti: s.session.punti, vite: s.session.vite, leap: !!s.session.leap } : null,
          leak: !!s.leak, brim: s.brim ? { over: Math.round(s.brim.over), held: Math.round(s.brim.held * 10) / 10 } : null,
          frame: ((s.lastRenderedDef || s.curDef).img?.currentSrc || (s.lastRenderedDef || s.curDef).src).split("/").pop(),
          src: (s.lastRenderedDef || s.curDef).src,
          drawnSrc: (s.lastRenderedDef || s.curDef).src,
          drawnUrl: (s.lastRenderedDef?.img?.currentSrc || s.lastRenderedDef?.img?.src || s.curDef.src),
          drawnOwner: ownerOfDef(s.lastRenderedDef || s.curDef),
          drawnSet: ownerOfDef(s.lastRenderedDef || s.curDef),
          renderedCharacter: s.lastRenderedCh,
          drawnDefs: [
            ...((s.lastRenderedDef) ? [{ src: s.lastRenderedDef.src, url: s.lastRenderedDef.img?.currentSrc || s.lastRenderedDef.src, owner: ownerOfDef(s.lastRenderedDef), isDefOfSpecies: belongsToSpecies(s.lastRenderedDef, s.character) }] : []),
            ...((s.lastRenderedPrev) ? [{ src: s.lastRenderedPrev.src, url: s.lastRenderedPrev.img?.currentSrc || s.lastRenderedPrev.src, owner: ownerOfDef(s.lastRenderedPrev), isDefOfSpecies: belongsToSpecies(s.lastRenderedPrev, s.character), isPrev: true }] : []),
          ],
          ball: s.ball ? { x: Math.round(s.ball.x * 10) / 10, y: Math.round(s.ball.y * 10) / 10, vx: Math.round(s.ball.vx), vy: Math.round(s.ball.vy) } : null,
          playInteractive: s.mode === "game",
          needsNameGate: mustGiveNameRef.current,
          activeProfileId: activeProfileIdRef.current,
          recallCount: loopRt.recallCount,
          lastRecallText: loopRt.lastRecallText,
          pendingRafCount: sceneLoopRuntimeStats.pendingRafCount,
          lastSayText: lastSayTextRef.current,
          drawW: Math.round((s.drawW ?? 0) * 100) / 100, drawH: Math.round((s.drawH ?? 0) * 100) / 100,
          imgNW: ((s.lastRenderedDef || s.curDef).img && (s.lastRenderedDef || s.curDef).img!.naturalWidth) || 0, imgNH: ((s.lastRenderedDef || s.curDef).img && (s.lastRenderedDef || s.curDef).img!.naturalHeight) || 0,
          frameSrc: ((s.lastRenderedDef || s.curDef).img && (s.lastRenderedDef || s.curDef).img!.src) || "",
          vx: Math.round(s.vx), modeTime: Math.round(s.modeTime * 1000) / 1000,
          x: Math.round(s.x), y: Math.round(s.y),
          anchor: { x: Math.round(s.anchor.x), y: Math.round(s.anchor.y) },
          theta: Math.round(s.theta * 1000) / 1000,
          omega: Math.round(s.omega * 1000) / 1000,
          alphaAtBody: alpha,
          sleeping: s.sleeping,
          name: s.name, needs: { ...s.needs }, traits: { ...s.traits },
          satiety: Math.round(s.satiety), energy: Math.round(s.energy), happiness: Math.round(s.happiness),
          annoyance: Math.round(s.annoyance),
          anger: angerLevel(s), sulking: s.sulking, treatX: s.treatX ?? null, treatWait: Math.round(treatWait(s, performance.now())),
          level: s.level ?? 0, hop: s.hop ? s.hop.to : null, route: s.route ? { ...s.route } : null, depth: Math.round((s.depth ?? 1) * 1000) / 1000,
          levels: levelsNow(), places: placesNow(), gifts: giftRectsNow(),
          emotion: s.emotion, emotionIntensity: Math.round(s.emotionIntensity),
          game: s.game ? { ...s.game } : null,
          rewards: { ...s.rewards }, recentModes: [...s.recentModes],
          brainInfo: s.brainInfo, sizeScale: s.sizeScale,
          character: s.character, emotionRing: s.emotionRing, ringStyle: s.ringStyle,
          thought: s.thought && performance.now() < s.thought.until ? s.thought.text : null,
          w: Math.round(sizeRef.current.w), h: Math.round(sizeRef.current.h),
          groundY: Math.round(groundY()),
          wideRoom: wideRoomRef.current,
          ninaNominalW: Math.round(ninaW() * 100) / 100,
          roomHotspots: computeRoomHotspotRects(sizeRef.current.w, sizeRef.current.h, wideRoomRef.current),
        };
      },
      leak: () => { sim.current.leak = true; },
      say: (text: string, ms?: number) => sayRef.current(text, ms),
      /* v23 (debug E2E): mondo della casa — dispetto, macchia, rabbia, stato corrente */
      home: {
        knock: (id: ObjId) => { const s = sim.current; s.mindMeta.mondo = knockObject(s.mindMeta.mondo ?? createWorld(Date.now()), id, "fallen"); scheduleMindSync(); },
        mess: (x: number) => { const s = sim.current; s.mindMeta.mondo = addMess(s.mindMeta.mondo ?? createWorld(Date.now()), x); scheduleMindSync(); },
        anger: (on: boolean) => { const s = sim.current; s.mindMeta.mondo = { ...(s.mindMeta.mondo ?? createWorld(Date.now())), arrabbiatoBisogni: on }; scheduleMindSync(); },
        state: () => sim.current.mindMeta.mondo ?? null,
      },
      brain: (patch: { satiety?: number; energy?: number; happiness?: number; annoyance?: number; noia?: number; curiosita?: number; coccole?: number }) => {
        const s = sim.current;
        if (patch.satiety !== undefined) s.satiety = patch.satiety;
        if (patch.energy !== undefined) s.energy = patch.energy;
        if (patch.noia !== undefined) s.needs.noia = patch.noia;
        if (patch.curiosita !== undefined) s.needs.curiosita = patch.curiosita;
        if (patch.coccole !== undefined) s.needs.coccole = patch.coccole;
        if (patch.happiness !== undefined) s.happiness = patch.happiness;
        if (patch.annoyance !== undefined) s.annoyance = patch.annoyance;
        if (s.mode !== "game") { s.mode = "sit"; s.nextThink = performance.now(); }
        return s.mode;
      },
      simulateInactivity: (seconds: number) => {
        const s = sim.current;
        const now = performance.now();
        s.lastInteract = now - Math.max(0, seconds) * 1000;
        s.lastCall = 0;
        if (!s.sleeping) {
          s.needs.noia = clampN(Math.max(s.needs.noia, seconds * 1.4), 0, 100);
          s.mode = "sit"; s.modeTime = 0; s.vx = 0;
          s.nextThink = now + 120;
        }
        return s.needs.noia;
      },
      forceAttentionNow: () => {
        const s = sim.current;
        const now = performance.now();
        if (recoveringNow()) return s.mode;
        s.sleeping = false;
        s.energy = Math.max(s.energy, 72);
        s.happiness = Math.max(s.happiness, 50);
        s.needs.noia = Math.max(s.needs.noia, 82);
        s.lastInteract = now - 60000;
        s.lastCall = 0;
        s.mode = "sit"; s.modeTime = 0; s.vx = 0;
        s.nextThink = now + 30000;
        loopRt.nextCallGapMs = 0;
        return s.mode;
      },
      forceClip: (clip: string) => {
        if (!clip || clip === "off" || clip === "none") {
          debugClipOverride = null;
        } else {
          debugClipOverride = clip as ClipName;
        }
        sim.current.clipTime = 0;
        return debugClipOverride;
      },
      allClips: () => [
        "idle", "walk", "run", "stalk", "leap", "fall", "held", "land", "roll",
        "eat", "groom", "sip", "purr", "knead", "stretch", "sleep", "sleepRitual", "bat", "meow",
        "yawn", "wake", "crouch", "zoomies", "tail", "hide", "headbutt", "watch",
        "angry", "love", "scared", "sad", "happy", "bored", "hungry", "sleepy", "calm", "playbow", "chew", "belly", "sick", "dizzy", "gulp", "care", "drink", "potty", "tug",
      ],
      force: (what: string) => {
        const s = sim.current;
        const now = performance.now();
        const W = sizeRef.current.w;
        if (what === "walk") { s.forceRunUntil = 0; s.targetX = s.x < W / 2 ? W - 60 : 60; s.speed = 88; s.mode = "walk"; }
        else if (what === "run") { s.forceRunUntil = now + 6500; s.targetX = s.x < W / 2 ? W - 68 : 68; s.speed = 280; s.vx = (s.targetX >= s.x ? 1 : -1) * 235; s.dir = s.vx >= 0 ? 1 : -1; s.mode = "walk"; s.nextThink = now + 9000; }
        else if (what === "groom") { s.mode = "groom"; s.modeEnd = now + 4200; }
        else if (what === "sip") { s.mode = "sip"; s.modeEnd = now + 3600; }
        else if (what === "roll") { s.mode = "roll"; s.rollStart = now; s.modeEnd = now + 1900; }
        else if (what === "belly") startBelly(s, now);
        else if (what === "meow") { s.mode = "meow"; s.modeEnd = now + 2200; sayRef.current(s.character === "buddy" ? "Bau bau!" : s.character === "cookie" ? "Squittio!" : "Miao!", 2000); }
        else if (what === "dizzy") { s.mode = "dizzy"; s.modeEnd = now + 2600; }
        else if (what === "gulp") { s.mode = "gulp"; s.modeEnd = now + GULP_MS; }
        else if (what === "drink") { s.thirsty = true; s.drankAt = -1e9; s.mode = "sit"; s.nextThink = now; s.lastLocalActionAt = 0; }
        else if (what === "crouch") { s.mode = "crouch"; s.modeEnd = now + 3600; }
        else if (what === "knead") { s.mode = "knead"; s.modeEnd = now + 3600; }
        else if (what === "stretch") { s.mode = "stretch"; s.modeEnd = now + 1900; }
        else if (what === "jump") {
          s.mode = "stalk"; s.modeEnd = now + 780;
          s.airTarget = { x: clampN(s.x + (s.x < W / 2 ? 130 : -130), 52, W - 52), y: groundY() - 190 };
          s.dir = s.airTarget.x >= s.x ? 1 : -1;
        }
        else if (what === "sit") { s.mode = "sit"; s.nextThink = now + 60000; }
        else if (what === "zoomies") { s.mode = "zoomies"; s.zoomLegs = 4; s.targetX = s.x < W / 2 ? W - 54 : 54; }
        else if (what === "tail") { s.mode = "tail"; s.modeEnd = now + 3400; }
        else if (what === "bored") startBored(s, now, 9000);
        else if (what === "hide") { s.hideSide = s.x < W / 2 ? -1 : 1; s.targetX = s.hideSide < 0 ? 58 : W - 58; s.mode = "hide"; s.modeEnd = now + 4500; }
        else if (what === "headbutt") { s.mode = "headbutt"; s.modeEnd = now + 3400; }
        else if (what === "think") { s.mode = "sit"; s.nextThink = now; }
        else if (what === "angry") { s.annoyance = 90; s.mode = "angry"; s.modeEnd = now + 3400; s.emotionOverride = "arrabbiata"; s.emotionUntil = now + 3400; sayRef.current(pickLine("angry"), 2600); }
        else if (what === "love") { s.mode = "headbutt"; s.modeEnd = now + 3600; s.emotionOverride = "amore"; s.emotionUntil = now + 4200; burstRef.current("heart", 8); sayRef.current(pickLine("love"), 2600); }
        else if (what === "scared") { s.mode = "scared"; s.modeEnd = now + 3000; s.emotionOverride = "spaventata"; s.emotionUntil = now + 3200; sayRef.current(pickLine("scared"), 2600); }
        else if (what === "sad") { s.mode = "sad"; s.modeEnd = now + 4200; s.emotionOverride = "triste"; s.emotionUntil = now + 4600; sayRef.current(pickLine("sad"), 2800); }
        else if (what === "mischief") { startMischief(s, now, 3800, W, ninaW()); sayRef.current(pickLine("mischief"), 2400); }
        else if (what === "proposal") { s.game = null; const fl = s.x > W / 2; s.ball = { x: fl ? 56 : W - 56, y: groundY(), vx: fl ? 180 : -180, vy: -240, until: now + 3600 }; setBallOn(true); s.mode = "playtime"; s.modeStartWall = now; s.modeTime = 0; s.modeEnd = now + 3600; s.nextThink = now + 6200; }
        else if (what === "memory") { s.mode = "watch"; s.modeEnd = now + 4200; s.thought = { icon: "🧠", text: "mi ricordo…", until: now + 4200 }; sayRef.current(s.brainInfo?.facts.length ? `{nome}, mi ricordo: ${s.brainInfo.facts[0]}` : pickLine("memory"), 3600); }
        else if (what === "return") { s.targetX = W / 2; s.speed = 330; s.mode = "walk"; s.emotionOverride = "amore"; s.emotionUntil = now + 6000; sayRef.current(`Ero qui ad aspettarti, {nome}! Che bello rivederti.`, 3800); burstRef.current("heart", 10); }
        else if (what.startsWith("emotion:")) { const e = what.slice(8) as Emotion; s.mode = "sit"; s.nextThink = now + 30000; s.emotionOverride = e; s.emotionUntil = now + 30000; if (e === "affamata") s.satiety = 18; if (e === "assonnata") s.energy = 20; if (e === "triste") s.happiness = 18; if (e === "annoiata") s.needs.noia = 90; if (e === "arrabbiata") s.annoyance = 90; }
        return s.mode;
      },
    };

    /* CERVELLO v9: Nina decide in base a bisogni (fame/energia/felicita' +
       curiosita'/noia/voglia di coccole), carattere evoluto e ora del giorno.
       Niente scelte puramente casuali: ogni azione ha un perche'. */
    

    /* fotogramma della clip a questo istante: fasi accumulate con dt,
       mai orologio globale (niente salti di fase cambiando clip) */
    const pickFrame = (c: ClipName, now: number): FrameDef => {
      const s = sim.current;
      const set = CHARACTERS[s.character].frames;
      /* Tocco col dito/mouse: tiene esattamente lo stesso fotogramma, quindi nessuna variazione
         di posa, larghezza o altezza ("corpo che pompa"), e mai penzolamento. */
      if (!["held", "air", "sleep", "sleepRitual", "playtime", "game", "eat", "session", "treat", "belly", "dizzy", "gulp", "drink", "sip", "care"].includes(s.mode)) {
        if (!grabRef.current.pending && touchPoseRef.current.def && now >= touchPoseRef.current.until) {
          touchPoseRef.current = { def: null, until: 0 };
        }
        const lk = touchPoseRef.current.def;
        if (lk && belongsToSpecies(lk, s.character) && !(s.character === "cookie" && isFloppyCookieFrame(lk))) {
          if ((grabRef.current.pending || now < touchPoseRef.current.until) && frameReadySafe(lk)) return lk;
        } else if (lk && !belongsToSpecies(lk, s.character)) {
          touchPoseRef.current = { def: null, until: 0 };
        }
      } else if (touchPoseRef.current.def) {
        touchPoseRef.current = { def: null, until: 0 };
      }
      const restFrame = (style: RestStyle): FrameDef => {
        const look = s.finger?.down ? s.finger : s.hover && now - s.hover.t < 4200 ? s.hover : null;
        const pose = restPose(s.rest, {
          now, rng: rand, style, missing: REST_MISSING[s.character], reduced, touched: !!s.finger?.down,
          gaze: look && Math.abs(look.x - s.x) > 60 ? gazeIdleIndex(look.x, s.x, s.face) : null,
        });
        return restFrameOf(set, pose);
      };
      const alt = (frames: FrameDef[], dur: number) =>
        frames[Math.floor(s.clipTime / dur) % frames.length] as FrameDef;
      switch (c) {
        case "walk": {
          const nw = Math.max(1, set.walk.length);
          return set.walk[Math.floor(s.phase * nw) % nw] as FrameDef;
        }
        case "run": {
          const nr = Math.max(1, set.run.length);
          return set.run[Math.floor(s.phase * nr) % nr] as FrameDef;
        }
        case "stalk":
          /* si avvicina passo passo, basso e lungo; da fermo sta acquattato */
          return Math.abs(s.vx) > 6 ? set.sneak[Math.floor(s.phase * set.sneak.length) % set.sneak.length] as FrameDef : set.stalk;
        case "eat": {
          /* annusa, mangia, si siede soddisfatto. Se un'immagine non è ancora arrivata restano
             la posa seduta di sempre e la ciotola da sola. */
          const meal = set.meal[mealStep(s.modeTime * 1000)] as FrameDef;
          if (frameReadySafe(meal)) return meal;
          return set.eat[1] as FrameDef;
        }
        case "treat":
          /* seduto di fronte con il biscotto fra i denti, poi soddisfatto (Cookie: la posa «eat» ha già una carota vera) */
          return s.modeTime * 1000 < TREAT_CHEW_MS ? set.idle[0] as FrameDef : s.character === "cookie" ? set.happy : set.eat[2] as FrameDef;
        case "groom":
          /* La toelettatura autonoma usa la spazzola; la clip «pulizia»
             conserva le leccature e i grattini delle pose originali. */
          return alt(set.brush?.length ? set.brush : set.groom, 1.0);
        case "sip":
          /* Il sorso dalla tazza conserva la posa originale di pulizia. */
          return alt([set.groom[0], set.groom[1]] as FrameDef[], 1.0);
        case "held":
          /* calcetti delle zampe penzolanti: piu' si dondola, piu' si agita */
          return set.held[Math.floor(s.kickPhase) % 4] as FrameDef;
        case "bat":
          return alt(set.bat, 0.42);
        case "meow":
          return alt([set.voice, set.voice, set.idle[0]] as FrameDef[], 0.85);
        case "knead":
          return alt(set.knead, 0.85);
        case "purr":
          /* fusa dolci e tranquille: posa affettuosa della stessa taglia, senza impastamento ravvicinato */
          return alt(set.purr, 1.4);
        case "headbutt":
          return alt(set.purr, 1.2);
        case "angry":
          /* una sola posa seria e composta, niente alternanza fulminea con zampate diverse */
          return set.angry as FrameDef;
        case "happy":
          return set.happy as FrameDef;
        case "hungry":
          /* posa di richiesta ferma e leggibile (taglia identica) */
          return set.hungry as FrameDef;
        case "sleepy":
          /* sempre seduto assonnato (mai palla a terra alternata a seduta) */
          return alt([set.drowsy, set.drowsy, set.yawn] as FrameDef[], 2.4);
        case "love":
          return set.love as FrameDef;
        case "scared":
          return set.scared as FrameDef;
        case "sad":
          return set.sad as FrameDef;
        case "zoomies":
          return set.run[Math.floor(s.phase * Math.max(1, set.run.length)) % Math.max(1, set.run.length)] as FrameDef;
        case "tail":
          return set.tail;
        case "hide":
          /* Nascondino usa le nove overlay dedicate; qui resta una posa di
             accucciata per gli altri usi del clip, senza il vecchio sprite. */
          return set.stalk;
        case "bored":
          return set.bored;
        case "watch":
          return restFrame("watch");
        case "playbow":
          return set.playBow;
        case "chew": {
          if (!set.chew) return set.bat[0] as FrameDef;
          const item: ChewItem = s.session ? (s.session.prop.kind === "slipper" ? "slipper" : "bone") : s.chewItem ?? "bone";
          /* tre morsi svelti, poi stringe e se lo gusta; con «riduci movimento» un morso lento */
          const t = s.clipTime % 2.2;
          const shut = reduced ? s.clipTime % 2.4 > 1.2 : t > 1.5 || Math.floor(t / 0.25) % 2 === 1;
          return set.chew[item][shut ? 1 : 0] as FrameDef;
        }
        case "sleepRitual": {
          const t = Math.max(s.modeTime, (now - s.modeStartWall) / 1000);
          const R = set.nannaRitual;
          if (t < 1.1) return R[0] as FrameDef;
          if (t < 2.5) return R[1] as FrameDef;
          if (t < 3.4) return R[2] as FrameDef;
          return set.sleepPose;
        }
        case "sleep":
          return set.sleepPose;
        case "yawn":
          return s.modeTime < 1.05 ? set.yawn : (set.idle[2] as FrameDef);
        case "wake": {
          /* risveglio morbido: si tuffa ancora un istante nella palla di sonno,
             poi si siede sbadigliando e resta seduto assonnato (taglia da seduto). */
          const t = s.modeTime;
          if (t < 0.7) return set.sleepPose;
          if (t < 1.75) return set.yawn;
          return set.drowsy;
        }
        case "leap": {
          const arr = set.jump.length ? set.jump : [set.flightPro];
          if (s.mode === "playtime" || s.mode === "game" || s.mode === "session") {
            const idx = (s as unknown as { playLeapIdx?: number }).playLeapIdx ?? 1;
            return arr[Math.max(0, Math.min(arr.length - 1, idx))] as FrameDef;
          }
          const nJ = Math.max(1, arr.length);
          const u = clampN(s.modeTime / 0.80, 0, 0.999);
          return arr[Math.min(nJ - 1, Math.floor(u * nJ))] as FrameDef;
        }
        case "fall": {
          const arr = set.jump.length ? set.jump : [set.flightPro];
          return arr[arr.length - 1] as FrameDef;
        }
        case "land":
          return s.modeTime < 0.48 ? set.landPose : (set.idle[0] as FrameDef);
        case "crouch":
          /* nei giochi si carica per il balzo; per conto suo si accuccia a riposare */
          return s.mode === "session" ? set.ready : set.loaf;
        case "roll":
          return alt(set.roll4, 0.27);
        case "belly":
          return set.belly[bellyFrame(s, reduced)] as FrameDef;
        case "potty":
          return set.potty;
        case "tug":
          return set.tug;
        case "sick":
          return set.sick;
        case "dizzy":
          return set.dizzy;
        case "gulp":
          return set.gulp;
        case "care":
          return s.careTool === "visita" && frameReadySafe(set.visit) ? set.visit : set.idle[0] as FrameDef;
        case "drink":
          return frameReadySafe(set.drink) ? set.drink : set.stalk;
        case "stretch":
          return set.stretch;
        default:
          /* fermo, sereno o annoiato: occhi aperti e un piccolo gesto ogni tanto */
          return restFrame("sit");
      }
    };

    

    
    const sceneRng = createRng(20261221);
    let rope: Rope | null = null;
    const renderScene = (s: SimState, now: number, dt: number) => {
      petSounds.syncLoop(s.character, s.mode, s.sleeping, soundRef.current);
      const { w: W, h: H, dpr } = sizeRef.current;
      const gY = groundY();
          const face = Math.abs(s.face) < 0.8 ? 0.8 * s.dir : s.face;
      const clip: ClipName = (debugClipOverride || s.simClip || s.clip) as ClipName;
      if (clip !== s.clip) { s.clip = clip; s.clipTime = 0; }
      s.clipTime += dt;

const pickedRaw = pickFrame(clip, now);
const ownSet = SPECIES_FRAME_SETS[s.character];
const picked: FrameDef = belongsToSpecies(pickedRaw, s.character)
        ? pickedRaw
        : (CHARACTERS[s.character].frames.idle[0] as FrameDef);
const frameReady = (d: FrameDef | null | undefined): boolean => frameReadySafe(d) && belongsToSpecies(d, s.character);
if (!frameReadySafe(picked) && picked.retries < 3 && now >= picked.nextRetry) {
        picked.nextRetry = now + 1200;
        (window as unknown as { __ninaReloadFrame?: (d: FrameDef) => void }).__ninaReloadFrame?.(picked);
      }
if (s.character !== lastSpeciesForPreload) {
        lastSpeciesForPreload = s.character;
        (window as unknown as { __ninaPreloadSpecies?: (c: CharacterId) => void }).__ninaPreloadSpecies?.(s.character);
      }
const idleOfSpecies = CHARACTERS[s.character].frames.idle[0] as FrameDef;
let def: FrameDef = picked;
if (!frameReady(picked)) {
        if (frameReady(s.lastGoodDef)) def = s.lastGoodDef as FrameDef;
        else if (frameReady(idleOfSpecies)) def = idleOfSpecies;
        else {
          const anyReady = [...ownSet].find((d) => belongsToSpecies(d, s.character) && frameReadySafe(d));
          def = anyReady || idleOfSpecies;
        }
      }
if (!belongsToSpecies(def, s.character)) def = idleOfSpecies;
if (frameReadySafe(def) && belongsToSpecies(def, s.character)) s.lastGoodDef = def;
const isGaitClip = clip === "walk" || clip === "run" || clip === "zoomies" || clip === "stalk";
if (def !== s.curDef) {
        const prevCandidate = belongsToSpecies(s.curDef, s.character) && frameReadySafe(s.curDef) ? s.curDef : null;
        /* da o verso una posa in movimento niente dissolvenza: due sagome diverse sovrapposte sembrano due peluche */
        const poses = CHARACTERS[s.character].frames;
        const moving = (d: FrameDef) => poses.run.includes(d) || poses.walk.includes(d) || poses.jump.includes(d) || d === poses.tail;
        const tall = (d: FrameDef) => (spriteBoxFor(d.src)?.[3] ?? d.img?.naturalHeight ?? 460) * spriteScaleK(d.src);
        const clash = prevCandidate !== null && !MEAL_OF.has(def) && !MEAL_OF.has(prevCandidate) && posesClash(tall(prevCandidate), tall(def));
        /* si accuccia o si alza: il corpo si assesta con lo stesso piccolo rimbalzo delle altre animazioni */
        if (clash && !reduced) s.visScaleY = 1 + (tall(def) < tall(prevCandidate) ? MAX_BODY_STRETCH : -MAX_BODY_STRETCH);
        const kicks = def === poses.belly[2] || s.curDef === poses.belly[2]; /* la zampa scatta: due zampe in dissolvenza sembrerebbero di troppo */
        const hardCut = isGaitClip || kicks || s.mode === "session" || moving(def) || (prevCandidate !== null && moving(prevCandidate)) || clash;
        if (!hardCut && prevCandidate && now - s.fadeStart >= 135) {
          s.prevDrawDef = prevCandidate;
          s.fadeStart = now;
        } else if (hardCut) {
          s.prevDrawDef = null;
        }
        s.curDef = def;
      }
const breathBob = reduced || s.sleeping || s.mode === "held" || s.mode === "game" ? 0 : Math.sin(now / 1250) * 0.85;
const drawBob = s.visBob + breathBob;
const idleRefDef = CHARACTERS[s.character].frames.idle[0];
const refWsrc = idleRefDef && idleRefDef.img && idleRefDef.img.naturalWidth > 0 ? idleRefDef.img.naturalWidth : 400;
const basePxScale = ninaW() / refWsrc;
const scaleFor = (d: FrameDef) => basePxScale * spriteScaleK(d.src);
const dimsFor = (d: FrameDef) => {
        const mp = MEAL_OF.get(d);
        if (mp) {
          const sc = mealScale(mp, ninaW());
          return { img: d.img, bx: 0, by: 0, bw: mp.w, bh: mp.h, axOff: mp.bowlX, sc, dw: mp.w * sc, dh: mp.h * sc };
        }
        const imgW = d.img && d.img.naturalWidth > 0 ? d.img.naturalWidth : Math.round(400 * (d.ar || 0.85));
        const imgH = d.img && d.img.naturalHeight > 0 ? d.img.naturalHeight : Math.round(460);
        const box = spriteBoxFor(d.src) ?? ([0, 0, imgW, imgH] as const);
        const sc = scaleFor(d);
        return { img: d.img, bx: box[0], by: box[1], bw: box[2], bh: box[3], axOff: spriteAnchorOffsetFor(d.src), sc, dw: box[2] * sc, dh: box[3] * sc };
      };
const mainDims = dimsFor(def);
const w = mainDims.dw;
const dhMain = mainDims.dh;
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
ctx.globalAlpha = 1;
ctx.clearRect(0, 0, W, H);
/* Dentro la scatola il peluche è disegnato dall'immagine della scatola; nel
   tunnel la canvas non disegna mai il corpo: il muso è nell'immagine del tunnel. */
const hiddenInBox = isInsideBox(s.session);
const hiddenInTunnel = isHiddenInTunnel(s.session);
const hiddenPet = hiddenInBox || hiddenInTunnel;
const ballInMouth = isBallInMouth(s.session);
const starInMouth = isStarInMouth(s.session);
const carriedInMouth = isCarriedInMouth(s.session);
const levels = levelsNow();
/* in mano o in caduta l'ombra è sulla panca o sul tappeto dove si poserebbe; in un balzo passa da un piano all'altro */
const below = s.mode === "held" || (s.mode === "air" && s.perch) ? landingLevel(levels, s.x, s.y, Infinity) : levelOf(levels, s.level);
const line = s.hop ? s.hop.y0 + (s.hop.y1 - s.hop.y0) * clampN(s.hop.t / s.hop.dur, 0, 1) : footY(below, s.x, gY);
const floorY = line - (s.giftUse ? Math.max(0, line - s.y) : 0); /* sul cuscino l'ombra sale con lui */
const heightAbove = clampN((floorY - s.y) / 320, 0, 1);
const shadowW = Math.max(34, (s.mode === "held" ? w * 0.8 : w) * 0.86 * (1 - heightAbove * 0.42));
ctx.globalAlpha = clampN(0.8 - heightAbove * 0.45, 0, 1);
const mealDef = MEAL_OF.get(def);
const facing = s.dir >= 0 ? 1 : -1;
/* nella pappa la figura comprende la ciotola: il suo centro non è quello del corpo */
const poseCx = mealDef ? s.bowlX + facing * (mealDef.w / 2 - mealDef.bowlX) * mainDims.sc : s.x;
const shadowH = shadowW * (mealDef ? 0.17 : 0.25);
if (!hiddenPet) ctx.drawImage(shadowSprite, poseCx - shadowW / 2, floorY - shadowH / 2 + 2, shadowW, shadowH);
if (mealDef) {
        const bowlW = ninaW() * 0.62, bowlY = gY + (mealDef.h - mealDef.footY - 3) * mainDims.sc;
        ctx.drawImage(shadowSprite, s.bowlX - bowlW * 0.54, bowlY - bowlW * 0.13, bowlW, bowlW * 0.22);
      }
ctx.globalAlpha = 1;
const drawPose = (d: FrameDef, alphaVal: number) => {
        if (hiddenInBox || hiddenInTunnel) return;
        const dm = dimsFor(d);
        if (!dm.img || dm.img.naturalWidth <= 0) return;
        const source = tintedSprite(d.img!, ambientPhaseRef.current);
        ctx.globalAlpha = alphaVal;
        ctx.save();
        const mp = MEAL_OF.get(d);
        if (mp) {
          /* perno sulla ciotola, che non si muove: solo la parte del corpo sopra il bordo si abbassa a ogni boccone */
          ctx.translate(s.bowlX, gY);
          ctx.scale(facing, 1);
          const x0 = -mp.bowlX * dm.sc, cut = (mp.chewY - mp.footY) * dm.sc;
          const top = mp.chewY * dm.sc * mealChew(d === CHARACTERS[s.character].frames.drink ? 1 : CHARACTERS[s.character].frames.meal.indexOf(d) as 0 | 1 | 2, s.modeTime, reduced);
          ctx.drawImage(source, 0, mp.chewY - 1, mp.w, mp.h - mp.chewY + 1, x0, cut - dm.sc, dm.dw, (mp.h - mp.chewY + 1) * dm.sc);
          ctx.drawImage(source, 0, 0, mp.w, mp.chewY, x0, cut - top, dm.dw, top);
        } else if (s.mode === "held") {
          ctx.translate(s.anchor.x, s.anchor.y);
          ctx.rotate(-s.theta);
          ctx.drawImage(source, dm.bx, dm.by, dm.bw, dm.bh, -dm.dw / 2, -dm.dh * 0.12, dm.dw, dm.dh);
        } else {
          ctx.translate(s.x, s.y - drawBob);
          ctx.rotate((s.visRot * Math.PI) / 180);
          /* perno ai piedi (origine a terra): respiro e atterraggio non staccano il peluche dal tappeto */
          ctx.scale(face * (s.visSquashX ?? 1), s.visScaleY ?? 1);
          const seated = carriedInMouth && s.session?.phase === "offer"
            ? canvasImg(ballInMouth ? BALL_MOUTH_IMG[s.character] : STAR_MOUTH_IMG[s.character])
            : null;
          if (seated) {
            /* te la porge da seduto: alto quanto la sua posa seduta normale */
            const sh = dimsFor(idleRefDef as FrameDef).dh;
            const sw = (sh * seated.naturalWidth) / seated.naturalHeight;
            ctx.drawImage(tintedSprite(seated, ambientPhaseRef.current), -sw / 2, -sh, sw, sh);
          } else {
            ctx.drawImage(source, dm.bx, dm.by, dm.bw, dm.bh, -dm.axOff * dm.sc, -dm.dh, dm.dw, dm.dh);
            const mouth = carriedInMouth ? RUN_MOUTH[s.character][CHARACTERS[s.character].frames.run.indexOf(d)] ?? RUN_MOUTH[s.character][0] : undefined;
            const carriedImg = mouth ? canvasImg(starInMouth ? stellaRiportoImg : palliniaImg) : null;
            if (mouth && carriedImg) {
              /* Pallina porta la pallina, Riporto la stella: stesso punto del
                 muso ma oggetto, dimensione e posa sempre distinguibili. */
              const r = (ninaW() * MOUTH_BALL) / 2;
              ctx.drawImage(carriedImg, (mouth[0] - dm.bx - dm.axOff) * dm.sc - r, (mouth[1] - dm.by) * dm.sc - dm.dh - r, r * 2, r * 2);
            }
            /* Buddy porta in giro l'osso o la pantofola prima di sdraiarsi a rosicchiarli */
            const bite = s.mode === "mischief" && s.character === "buddy" ? RUN_MOUTH.buddy[CHARACTERS.buddy.frames.run.indexOf(d)] : undefined;
            const chewImg = bite ? canvasImg(s.chewItem === "slipper" ? pantofolaImg : ossoImg) : null;
            if (bite && chewImg) {
              const cw = ninaW() * MOUTH_CHEW, ch = (cw * chewImg.naturalHeight) / chewImg.naturalWidth;
              ctx.drawImage(chewImg, (bite[0] - dm.bx - dm.axOff) * dm.sc - cw * 0.42, (bite[1] - dm.by) * dm.sc - dm.dh - ch * 0.4, cw, ch);
            }
            if (s.mode === "treat" && d === CHARACTERS[s.character].frames.idle[0]) {
              drawTreatInMouth(ctx, s.character, s.modeTime * 1000, (x, y) => [(x - dm.bx - dm.axOff) * dm.sc, (y - dm.by) * dm.sc - dm.dh], dm.sc, canvasImg, reduced);
            }
            if (s.mode === "care" && s.careTool === "cerotto" && d === CHARACTERS[s.character].frames.idle[0]) {
              drawPlaster(ctx, s.character, s.modeTime * 1000, (x, y) => [(x - dm.bx - dm.axOff) * dm.sc, (y - dm.by) * dm.sc - dm.dh], dm.sc, canvasImg, reduced);
            }
          }
        }
        ctx.restore();
      };
let prevDrawnThisFrame: FrameDef | null = null;
const h = dhMain;
s.drawW = mainDims.dw;
s.drawH = mainDims.dh;
if (!hiddenPet) drawPetRings({
        ctx,
        cx: s.mode === "held" ? s.anchor.x + Math.sin(s.theta) * h * 0.42 : poseCx,
        cy: s.mode === "held" ? s.anchor.y + Math.cos(s.theta) * h * 0.42 : s.y - drawBob - dhMain / 2,
        w, h: dhMain, now, emotion: s.emotion, emotionSince: s.emotionSince,
        intensity: clampN(s.emotionIntensity / 100, 0, 1),
        satiety: s.satiety, happiness: s.happiness, energy: s.energy,
        style: s.ringStyle, glow: 1.05, particles: !reduced, badge: false,
        showRing: s.emotionRing, foodIcon: CHARACTERS[s.character].foodIcon, reducedMotion: reduced,
      });
if (def.img && def.img.complete && def.img.naturalWidth > 0) {
        drawPose(def, 1);
        const prevD = s.prevDrawDef;
        const fadeMs = 240;
        const u = (now - s.fadeStart) / fadeMs;
        if (prevD && prevD !== def && u >= 0 && u < 1 && belongsToSpecies(prevD, s.character) && frameReadySafe(prevD)) {
          // curva ease-out morbida: la posa precedente sfuma via in modo naturale
          const eased = 1 - Math.pow(1 - u, 2);
          drawPose(prevD, Math.max(0, 1 - eased));
          prevDrawnThisFrame = prevD;
        } else if (s.prevDrawDef && u >= 1) {
          s.prevDrawDef = null;
        }
      }
ctx.globalAlpha = 1;
if (s.mode === "dizzy") drawDizzyStars(ctx, s.x, s.y - dhMain * 0.97, ninaW(), s.modeTime, s.modeEnd - now, canvasImg, reduced);
if (s.mode === "belly" && s.belly && s.belly.at === null && !s.hop && s.modeTime > 0.5) {
        /* aspetta i grattini: una manina mostra il gesto finché non arriva la tua */
        const hand = canvasImg(maninaImg);
        if (hand) {
          const hw = ninaW() * 0.36, swing = reduced ? 0 : Math.sin(s.modeTime * 5) * ninaW() * 0.16;
          ctx.globalAlpha = Math.min(1, (s.modeTime - 0.5) / 0.3);
          ctx.drawImage(hand, s.x + Math.sign(face) * ninaW() * 0.32 + swing - hw * 0.25, s.y - dhMain * 0.62, hw, (hw * hand.naturalHeight) / hand.naturalWidth);
          ctx.globalAlpha = 1;
        }
      }
if (!hiddenPet) drawPetRings({
        ctx,
        cx: s.mode === "held" ? s.anchor.x + Math.sin(s.theta) * h * 0.42 : poseCx,
        cy: s.mode === "held" ? s.anchor.y + Math.cos(s.theta) * h * 0.42 : s.y - drawBob - dhMain / 2,
        w, h: dhMain, now, emotion: s.emotion, emotionSince: s.emotionSince,
        intensity: clampN(s.emotionIntensity / 100, 0, 1),
        satiety: s.satiety, happiness: s.happiness, energy: s.energy,
        style: s.ringStyle, glow: 1, particles: false, badge: s.emotionRing,
        showRing: false, foodIcon: CHARACTERS[s.character].foodIcon, reducedMotion: reduced,
      });
ctx.globalAlpha = 1;
const ropeSess = s.session?.id === "corda" ? s.session : null;
if (!ropeSess) rope = null;
else {
        /* un capo in mano a te, l'altro fra i denti: il punto della bocca segue la posa disegnata */
        const len = ninaW() * ROPE_LEN, floor = line - ninaW() * 0.05;
        const teeth = ropeSess.phase === "tug" ? TUG_MOUTH[s.character] : ropeSess.phase === "proud" ? RUN_MOUTH[s.character][CHARACTERS[s.character].frames.run.indexOf(def)] ?? RUN_MOUTH[s.character][0] : undefined;
        const box = spriteBoxFor(def.src);
        const mouth: Pt | null = teeth && box ? {
          x: s.x + (teeth[0] - box[0] - mainDims.axOff) * mainDims.sc * face * (s.visSquashX ?? 1),
          y: s.y - drawBob + ((teeth[1] - box[1]) * mainDims.sc - mainDims.dh) * (s.visScaleY ?? 1),
        } : null;
        const hand: Pt | null = ropeSess.phase === "proud" ? null : { x: ropeSess.prop.x, y: line - ropeSess.prop.y };
        rope = stepRope(rope ?? createRope(hand ?? { x: s.x, y: line - ninaW() }, len, floor), dt, { mouth, hand, floor, len });
        const img = canvasImg(cordaImg);
        if (img) drawRope(ctx, img, shadowSprite, rope, len, line, mouth !== null);
      }
sessionLayerRef.current?.paint({ sess: s.session ?? null, petX: s.x, petW: ninaW(), stageW: W, groundY: line, tunnelGroundY: groundY(), pointer: s.hover, now, reduced });
const tunnelEl = stageRef.current?.querySelector<HTMLElement>('[data-testid="session-prop"][data-kind="tunnel"]');
if (s.session?.prop.kind === "tunnel" && tunnelEl) {
  const r = tunnelEl.getBoundingClientRect();
  tunnelAvoidRef.current = { x: r.left, y: r.top, w: r.width, h: r.height };
} else {
  tunnelAvoidRef.current = null;
}
s.lastRenderedDef = def;
s.lastRenderedPrev = prevDrawnThisFrame;
s.lastRenderedCh = s.character;
/* in mano dondola: il riquadro tiene conto dell'oscillazione da tutte e due le parti, così il fumetto sta fermo */
const sway = w * 0.5 + Math.abs(Math.sin(s.theta)) * h * 0.6;
const petBox: Box = s.mode === "held" ? { x: s.anchor.x - sway, y: s.anchor.y - 6, w: sway * 2, h: h + 6 } : mealDef ? { x: poseCx - w / 2, y: s.y - h, w, h } : { x: s.x - w * 0.4, y: s.y - h, w: w * 0.8, h };
      const avoid = tunnelAvoidRef.current ? [...avoidRef.current, tunnelAvoidRef.current] : avoidRef.current;
      for (const [el, spot] of [[bubbleRef.current, bubbleSpot.current], [wishPosRef.current, wishSpot.current]] as const) {
        if (!el || !spot.w) continue;
        const at = placeBubble({ stage: { w: W, h: H }, size: spot, pet: petBox, avoid, prev: spot.side });
        spot.side = at.side;
        if (el.dataset.side !== at.side) el.dataset.side = at.side;
        el.style.transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0)`;
      }
if (thoughtRef.current) { thoughtRef.current.style.opacity = "0"; }
if (zzzRef.current) {
        zzzRef.current.style.transform = `translate3d(${s.x + w * 0.3}px, ${s.y - h * 0.62}px, 0)`;
        zzzRef.current.style.opacity = s.mode === "sleep" || (s.mode === "sleepRitual" && s.modeTime > 3.4) ? "1" : "0";
      }
      if (s.ball) {
        const b = s.ball;
        const gsBall = gameContactScale(W, H, s.sizeScale);
        if (ballRef.current) {
          ballRef.current.style.transform = `translate3d(${b.x - 48}px, ${b.y - 82}px, 0) scale(${gsBall.toFixed(4)})`;
          const bs = ballShadowRef.current;
          if (bs) {
            const hAbove = Math.max(0, gY - b.y);
            const sc = Math.max(0.4, 1 - hAbove / 260) * gsBall;
            const op = Math.max(0.25, 0.95 - hAbove / 230);
            bs.style.transform = `translate3d(${b.x - 30}px, ${gY - 7}px, 0) scale(${sc.toFixed(3)})`;
            bs.style.opacity = op.toFixed(2);
          }
          const bt = ballToyRef.current;
          if (bt) bt.style.transform = `rotate(${(s.ballAngle ?? 0).toFixed(1)}deg)`;
        }
      }
      if (bowlRef.current && s.bowlUntil) {
        /* nella posa di pappa la ciotola è già nell'immagine: quella da sola serve prima, quando la chiede */
        const bo = (bowlRef.current.dataset.bowl === "acqua" ? WATER_ONLY : BOWL_ONLY)[s.character], k = mealScale(bo, frontPetW());
        bowlRef.current.style.visibility = mealDef ? "hidden" : "visible";
        bowlRef.current.style.transform = `translate3d(${(s.bowlX - bo.bowlX * k).toFixed(1)}px, ${(gY + (bo.drop - bo.h) * k).toFixed(1)}px, 0) scaleX(${s.bowlX >= s.x ? 1 : -1})`;
      }

    };


    sceneLoopBridgeRef.current = {
      getSim: () => sim.current,
      recordFrame: (frameMs: number) => {
        if (frameMs > 0 && frameMs < 250) {
          frameTimes.push(frameMs);
          if (frameTimes.length > 480) frameTimes.splice(0, 240);
        }
      },
      makeInput: (now: number): SimInput => {
        stepRoomIntentRef.current(now, (sim.current.simElapsed ?? 0) * 1000);
        const s = sim.current;
        const W = sizeRef.current.w;
        const H = sizeRef.current.h;
        const heldDef = CHARACTERS[s.character].frames.held[0];
        const levels = levelsNow();
        const hEst = (ninaW() * (heldDef ? heldDef.w : 1)) / (heldDef && heldDef.ar ? heldDef.ar : 1);
        return {
          w: W, h: H,
          groundY: groundY(),
          ninaW: ninaW(),
          frontPetW: frontPetW(),
          levels,
          wide: wideRoomRef.current,
          hEst,
          jumpFrameCount: CHARACTERS[s.character].frames.jump.length,
          /* Senza panche gli oggetti in piedi sono ai bordi del tappeto: il peluche non entra nella loro area. */
          blockLeftPx: levels.length ? 0 : homeObjectBlock(s.mindMeta.mondo, "tazza", ninaW()),
          blockRightPx: levels.length ? 0 : homeObjectBlock(s.mindMeta.mondo, "vaso", ninaW()),
          /* ora vera: `now` conta i millisecondi dall'apertura della pagina, con quello era sempre notte */
          localHour: new Date().getHours(),
          weekday: new Date().getDay(),
          wallMs: Date.now(),
          reduced,
          owed: false,
          leakAllowed: canLeak(s.mindMeta.mondo, Date.now()),
          soundEnabled: soundRef.current,
          mustGiveName: mustGiveNameRef.current,
          chatOpen: chatOpenRef.current,
          settingsOpen: settingsOpenRef.current,
          grab: grabRef.current,
          toyDrag: { active: toyDragRef.current.active },
          meta: SPECIES_SIM_META[s.character],
          rt: loopRt,
          rng: sceneRng,
          pick: <T,>(arr: readonly T[]): T => sceneRng.pickFrom(arr),
          events: [] as SimEvent[],
        };
      },
      applyEvents: (events: SimEvent[]) => {
        for (const ev of events) {
          if (ev.type === "say") sayRef.current(ev.text, ev.ms);
          else if (ev.type === "burst") burstRef.current(ev.kind as Particle["kind"], ev.count);
          else if (ev.type === "sound") { if (soundRef.current) playSound(ev.name, ev.character); }
          else if (ev.type === "care") {
            const eventId = ev.action === "feed" || ev.action === "cuddle" || ev.action === "groom" || ev.action === "sleep" ? nextProgressEventId() : undefined;
            engineCareEventRef.current(ev.action, eventId);
            actRef.current.mutate(eventId ? { action: ev.action, eventId } : ev.action);
          }
          else if (ev.type === "mind") applyMindLocalRef.current(ev.kind);
          else if (ev.type === "gift") finishGiftRef.current(ev.id);
          else if (ev.type === "health") healthNewsRef.current(ev.news);
          else if (ev.type === "checkup") checkupRef.current();
          else if (ev.type === "session") handleSessionEventRef.current(ev.id, ev.event, ev.sess);
          else if (ev.type === "autonomy") autonomyEventRef.current(ev.mode, ev.character);
          else if (ev.type === "ui") {
            if (ev.key === "bowlOn") setBowlOn(ev.value === "acqua" ? "acqua" : ev.value ? "vuota" : false);
            else if (ev.key === "sleeping") setSleepUi(ev.value);
            else if (ev.value !== null) setBallOn(ev.value);
          }
        }
      },
      render: (s: SimState, now: number, dt: number) => { stepRoundOnFrame(s, now); renderScene(s, now, dt); },
    };

    
    return () => {
      sceneLoopBridgeRef.current = null;
      ro.disconnect();
      try { reducedMq.removeEventListener("change", onReducedMotionChange); } catch { /* ok */ }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- tocco ---------- */
  /* ---------- mente animale v22: trattamento, memoria e sincronizzazione col server ---------- */
  const mindLoadedRef = useRef(false);
  const mindDirtyRef = useRef(false);
  const mindTimerRef = useRef<number | null>(null);
  const mindGenerationRef = useRef(0);
  const mindSendQueueRef = useRef<Promise<void>>(Promise.resolve());
  const applyMindLocalRef = useRef<(kind: MindEvent) => void>(() => {});
  scheduleMindRef.current = () => scheduleMindSync();
  /* v23: modifica del mondo della casa: passa dalla mente, quindi viene salvata con lo stesso sync */
  const homeMutate = (fn: (w: WorldState) => WorldState) => {
    if (!mindLoadedRef.current) return;
    const s = sim.current;
    const cur = s.mindMeta.mondo ?? createWorld(Date.now());
    writeMind(s, { ...readMind(s), mondo: fn(cur) });
    scheduleMindSync();
  };
  const recordProgressEvent = (
    event: ProgressEvent,
    game: GameId | undefined,
    memory: ProgressMemory,
    petOverride?: CharacterId,
  ) => {
    const pet = petOverride ?? sim.current.character;
    if (mindLoadedRef.current) setRitual((current) => advanceRitual(current, pet, event));
    const now = Date.now();
    homeMutate((current) => {
      const bond = stateRef.current?.bond?.[pet];
      const best = bond?.best ?? bond?.points ?? 0;
      const kept = keptGamesRef.current;
      /* Il prestito non entra in `kept`: le sfide ricevono solo giochi aperti. */
      const availableGames = openGames(pet, best, kept);
      return applyProgressEvent({
        world: current,
        pet,
        event,
        game,
        memory,
        at: now,
        petName: petNamesRef.current[pet] || pet,
        availableGames,
      });
    });
  };
  engineCareEventRef.current = (action, eventId) => {
    if (action !== "feed" && action !== "cuddle" && action !== "groom" && action !== "sleep") return;
    const s = sim.current;
    const now = performance.now();
    /* Il motore segnala una cura reale anche se il server non risponde. L'ID
       collega questo evento alla risposta senza confondere cure successive. */
    s.lastLocalActionAt = now;
    const name = petNamesRef.current[s.character] || s.character;
    const identity = eventId ? { eventId } : {};
    recordProgressEvent(action, undefined, {
      ...(action === "feed"
        ? { kind: "feed" as const, title: "Una pappa insieme", text: `${name} ha mangiato con calma: una pausa dolce.` }
        : action === "cuddle"
          ? { kind: "cuddle" as const, title: "Coccole insieme", text: `${name} ha accettato le coccole: vicinanza senza fretta.` }
          : action === "groom"
            ? { kind: "groom" as const, title: "Una spazzolatura insieme", text: `${name} ha accettato la spazzolatura: il pelo torna morbido.` }
            : { kind: "sleep" as const, title: "Una nanna insieme", text: `${name} si è ${CHARACTERS[s.character].masc ? "addormentato" : "addormentata"} dopo averti visto.` }),
      ...identity,
    });
  };
  autonomyEventRef.current = (mode, character) => {
    if (!isAutonomyMode(mode) || !AUTONOMY_MEMORY_MODES.has(mode)) return;
    const world = sim.current.mindMeta.mondo;
    const day = world ? dayNumber(Date.now(), world.primoGiornoMs) : 1;
    recordProgressEvent("autonomy", undefined, {
      kind: "autonomy",
      title: `Un momento: ${AUTONOMY_LABEL[mode]}`,
      text: `${petNamesRef.current[character] || character} ha scelto da solo: ${AUTONOMY_LABEL[mode]}.`,
      key: `autonomy:${character}:${mode}:${day}`,
    }, character);
  };
  const homeRepair = (id: ObjId) => {
    const wasDown = sim.current.mindMeta.mondo?.objects.some((o) => o.id === id && o.state !== "up") ?? false;
    homeMutate((w) => repairObject(w, id));
    if (wasDown) recordProgressEvent("repair", undefined, { kind: "repair", title: "Casa in ordine", text: "Un oggetto è stato rimesso a posto con cura." });
    benefitFrom("ordine"); say("Ecco, rimesso a posto!", 1800);
  };
  const homeClean = () => {
    const hadMess = (sim.current.mindMeta.mondo?.messes.length ?? 0) > 0;
    homeMutate(cleanMesses);
    if (hadMess) recordProgressEvent("repair", undefined, { kind: "repair", title: "Casa in ordine", text: "La stanza è di nuovo pulita e ordinata." });
    benefitFrom("ordine"); say("Pulito! Se vuoi rivederla, guarda in «Gioca».", 3200);
  };
  /* la pipì di oggi si può azzerare: così può scappargli di nuovo */
  const peeAgain = () => {
    if (mustGiveNameRef.current) return;
    homeMutate(allowAgain);
    setPlayPicker(false);
    say("Pipì ricaricata! Tienimi su in aria a lungo e vediamo che succede…", 4200);
  };
  const flushMindRef = useRef<() => Promise<void>>(() => Promise.resolve());

  const flushMind = async (): Promise<void> => {
    /* Un reset ha priorità sul timer: attende la coda esistente, ma non ne aggiunge
       una nuova fino a quando il server non ha confermato o respinto il reset. */
    if (mindResetBarrierRef.current > 0) {
      await mindSendQueueRef.current;
      return;
    }
    /* Ogni richiesta conserva profilo, generazione e snapshot: il timer non può più
       leggere la mente del profilo successivo mentre sta scrivendo quella di prima. */
    if (mindLoadedRef.current && mindDirtyRef.current && activeProfileIdRef.current) {
      const profile = activeProfileIdRef.current;
      const generation = mindGenerationRef.current;
      const snapshot = readMind(sim.current);
      mindDirtyRef.current = false;
      const send = async () => {
        if (generation !== mindGenerationRef.current || profile !== activeProfileIdRef.current) return;
        try {
          await api.animalSync({ mind: snapshot }, profile);
        } catch {
          if (generation === mindGenerationRef.current && profile === activeProfileIdRef.current) mindDirtyRef.current = true;
        }
      };
      mindSendQueueRef.current = mindSendQueueRef.current.then(send, send);
    }
    /* Anche senza una nuova richiesta attende quelle già partite: il cambio profilo/reset
       deve ordinarsi dopo l'ultimo salvataggio del profilo che si sta lasciando. */
    await mindSendQueueRef.current;
  };
  const scheduleMindSync = () => {
    mindDirtyRef.current = true;
    if (mindTimerRef.current !== null) return;
    mindTimerRef.current = window.setTimeout(() => { mindTimerRef.current = null; flushMindRef.current(); }, 1500);
  };
  const applyMindLocal = (kind: MindEvent) => {
    if (!mindLoadedRef.current) return;
    writeMind(sim.current, applyMindEvent(readMind(sim.current), kind, Date.now()));
    scheduleMindSync();
  };
  /* Prima lettura della mente di questo profilo: è una visita (abitudini e «ti aspettavo»). */
  const adoptServerMind = (raw: unknown) => {
    const now = Date.now();
    const mind = parseMind(raw, now);
    /* 0 = mai visitato: la creazione del profilo e il reset non sono ritorni. */
    const returning = mind.ultimaVisitaMs > 0;
    writeMind(sim.current, applyVisit(mind, now, new Date(now).getHours()));
    sim.current.leak = false; sim.current.brim = undefined;
    mindLoadedRef.current = true;
    if (returning) recordProgressEvent("return", undefined, {
      kind: "return",
      title: "Il primo saluto",
      text: "Ci siamo rivisti: un momento bello da ricordare.",
      key: `return:${sim.current.character}`,
    });
    scheduleMindSync();
  };
  applyMindLocalRef.current = applyMindLocal;
  flushMindRef.current = flushMind;

  useEffect(() => {
    /* La mente cambia anche senza eventi (evolve nel tempo): sincronizzazione periodica e alla chiusura. */
    const save = () => {
      if (!mindLoadedRef.current) return;
      mindDirtyRef.current = true;
      void flushMindRef.current();
    };
    const periodic = window.setInterval(save, 30000);
    const onVisibilityChange = () => {
      if (document.visibilityState !== "hidden") return;
      /* Una partita non deve continuare in background: la si interrompe senza
         attribuirle una vittoria, una sconfitta o una penalità. */
      if (sim.current.session) stopSessionUi();
      save();
    };
    /* pagehide può arrivare con la pagina ancora visibile: non deve dipendere da visibilityState. */
    const onPageHide = () => save();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.clearInterval(periodic);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, []);

  const pointerPos = (e: React.PointerEvent) => {
    const r = stageRef.current?.getBoundingClientRect();
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) };
  };

  /** dito che gratta la pancia, e dove ha dato l'ultimo grattino */
  const scratchRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const scratchHeartRef = useRef(0);
  /** dito che sta giocando in una sessione (uno alla volta) */
  const sessionPidRef = useRef<number | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    sim.current.lastPointerAt = performance.now();
    sim.current.lastInteract = performance.now();
    if ((e.target as HTMLElement).closest("[data-ui]")) return;
    if (mustGiveNameRef.current || blockRecovery()) return;
    const p = pointerPos(e);
    const s = sim.current;
    if (!acceptsPointerDown(s.finger, e.pointerId, e.isPrimary)) return;
    if (!bondCelebration) setSessionResult(null); /* coperto dalla festa del regalo non si è ancora visto: resta lì */
    if (s.session && s.session.id !== "bagno") {
      /* durante un gioco il dito appartiene al gioco: niente presa, coccole, passeggiate o mobili della stanza */
      sessionPidRef.current = e.pointerId;
      s.session.tap = { x: p.x, h: (s.session.prop.kind === "tunnel" ? groundY() : floorLine()) - p.y };
      s.hover = { x: p.x, y: p.y, t: performance.now(), pressed: true };
      s.finger = null; s.samples = [];
      grabRef.current.pending = false; touchPoseRef.current = { def: null, until: 0 };
      try { (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); } catch { /* webview vecchi */ }
      return;
    }
    if (s.finger && s.finger.id !== e.pointerId && s.mode === "held") {
      /* il dito che lo teneva è sparito senza rilascio: scende a terra invece di restare appeso */
      s.mode = "air"; s.vx = 0; s.vy = 0;
    }
    const w = ninaW() * s.curDef.w;
    const hgt = w / s.curDef.ar;
    const onNina = Math.abs(p.x - s.x) < Math.max(w / 2 + 58, 92) && p.y > s.y - hgt - 64 && p.y < s.y + 34; /* presa generosa invariata in assoluto nonostante la taglia ridotta */
    if (s.mode === "belly" && Math.abs(p.x - s.x) < (s.drawW ?? w) / 2 + 14 && p.y > s.y - (s.drawH ?? hgt) - 26 && p.y < s.y + 22) {
      /* a pancia in su la mano gratta: finché il dito resta giù non lo si prende in braccio */
      scratchRef.current = { id: e.pointerId, ...p };
      scratchNow(performance.now());
      try { (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); } catch { /* webview vecchi */ }
      return;
    }
    /* un regalo nella stanza: il tocco lo usa, a meno che il dito non sia proprio sul corpo del peluche */
    const body = { x: s.x, y: s.y, w, h: hgt };
    if (!s.sleeping && !["game", "hide", "held", "air"].includes(s.mode)) {
      const gift = hitGift(p.x, p.y, giftRectsNow(), bondUnlockedForActive, body);
      /* dove il margine di un oggetto finisce sopra un regalo vince il regalo: l'oggetto va toccato davvero */
      const object = hitObject(p.x, p.y, placesNow(), frontPetW(), standing, body, gift ? 0 : undefined);
      if (object) { goToObject(object); return; }
      if (gift && !s.giftUse) { goToGift(gift.gift); return; }
    }
    /* una panca: ci sale (o ci si sposta), a meno che il dito non sia proprio su di lui */
    if (!["game", "held"].includes(s.mode)) {
      const bench = hitLevel(p.x, p.y, levelsNow());
      const onBody = Math.abs(p.x - s.x) < w * 0.5 && p.y > s.y - hgt - 10 && p.y < s.y + 10;
      const asBasket = hitTestRoomHotspots(p.x, p.y, computeRoomHotspotRects(sizeRef.current.w, sizeRef.current.h, wideRoomRef.current)) === "basket";
      if (bench && !onBody && !asBasket) { goToLevel(bench.id, p.x); return; }
    }
    if (!onNina && s.mode === "sick" && tooIll()) return; /* non si muove: si può solo prenderlo, coccolarlo o dargli la pastiglia */
    s.finger = { x: p.x, y: p.y, down: true, id: e.pointerId };
    s.samples = [{ x: p.x, y: p.y, t: performance.now() }];
    if (onNina && s.mode === "hide" && !s.sleeping) {
      /* nascondino: trovato! */
      s.game = null;
      s.mode = "headbutt"; s.modeEnd = performance.now() + 3600;
      s.emotionOverride = "felice"; s.emotionUntil = performance.now() + 5000;
      s.rewards.play += 1;
      say(pickLine("found"), 3200);
      burst("heart", 9);
      if (soundRef.current) playSound(curDef().voiceSound, sim.current.character);
      s.finger = null;
      return;
    }
    if (onNina) {
      /* v17: il tocco/click non appende il peluche e non cambia posa ne' proporzioni.
         Si entra in "held" SOLO quando il puntatore si sposta davvero (> 15px in onPointerMove). */
      const nowMs = performance.now();
      grabRef.current = { pending: true, downOnPet: true, startX: p.x, startY: p.y, pressStart: nowMs };
      feedback("grab");
      /* il tocco ferma il gesto di riposo: tenere il fotogramma di un battito lo lascerebbe a occhi chiusi */
      const { idle, smile, wink } = CHARACTERS[s.character].frames;
      const gesture = idle.indexOf(s.curDef) > 0 || s.curDef === smile || s.curDef === wink;
      touchPoseRef.current = { def: (gesture ? idle[0] : s.curDef) || null, until: nowMs + 1200 };
      if (s.mode === "stalk" || s.mode === "chase" || s.mode === "walk") { s.mode = "sit"; s.vx = 0; s.route = null; s.dash = null; s.nextThink = nowMs + 2200; }
      s.grabDX = p.x - s.x;
      s.grabDY = p.y - s.y;
      s.grabMoved = 0;
      s.grabStart = nowMs;
      s.anchor = { x: p.x, y: p.y };
      s.prevAnchor = { x: p.x, y: p.y };
      s.anchorVel = { x: 0, y: 0 };
      s.prevAnchorVel = { x: 0, y: 0 };
      s.theta = 0;
      s.omega = 0;
    } else {
      /* In modalità Gioca interattivo un tocco sull'area libera sposta/lancia il giocattolo lì
         e lui parte a inseguirlo: non diventa una passeggiata generica. */
      if (s.mode === "game" && !s.sleeping) {
        const nowG = performance.now();
        if (!s.ball) {
          s.ball = { x: clampN(p.x, 32, sizeRef.current.w - 32), y: groundY(), vx: 0, vy: -100, until: nowG + 3600000 };
          setBallOn(true);
        }
        s.ball.x = clampN(p.x, 34, sizeRef.current.w - 34);
        s.ball.y = clampN(p.y + 18, 90, groundY());
        s.ball.vx = 0;
        s.ball.vy = s.ball.y < groundY() - 30 ? -80 : -170;
        s.ball.until = nowG + 3600000;
        grabRef.current = { pending: false, downOnPet: false, startX: p.x, startY: p.y, pressStart: nowG };
        touchPoseRef.current = { def: null, until: 0 };
        s.finger = null;
        s.lastInteract = nowG;
        /* noia non azzerata col semplice tocco sul pavimento: cala giocando davvero */
        try { (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); } catch { /* ok */ }
        return;
      }
      /* Lotto 2C: stanza toccabile — se il tocco cade sul cestino, sulla finestra o sui cuscini,
         avvia l'intento dedicato invece della camminata generica sul pavimento. */
      if (!s.sleeping) {
        const hsRect = computeRoomHotspotRects(sizeRef.current.w, sizeRef.current.h, wideRoomRef.current);
        const hitHs = hitTestRoomHotspots(p.x, p.y, hsRect);
        if (hitHs) {
          s.finger = null;
          s.samples = [];
          triggerRoomHotspot(hitHs);
          try { (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId); } catch { /* ok */ }
          return;
        }
      }
      /* Dito sul tappeto: gli corre dietro finché resta giù (engine/update.ts, «chase»); un tocco solo, e corre fin lì. */
      grabRef.current = { pending: false, downOnPet: false, startX: p.x, startY: p.y, pressStart: performance.now() };
      touchPoseRef.current = { def: null, until: 0 };
      if (s.sleeping || ["air", "eat", "held", "playtime", "treat", "dizzy", "gulp", "drink", "care"].includes(s.mode)) s.finger = null;
      else {
        runTo(p.x);
        if (isAngry(s)) s.finger = null; /* ha il muso: ci va, ma non gioca a rincorrerti */
      }
    }
    try { (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); } catch { /* webview vecchi */ }
  };

  /** Di corsa fino al punto toccato; con il muso ci va piano. */
  const runTo = (x: number) => {
    const s = sim.current, now = performance.now(), W = sizeRef.current.w;
    const to = clampN(x, 56, W - 56);
    s.route = null;
    if (isAngry(s) || Math.abs(to - s.x) < 40) { s.dash = null; s.targetX = to; s.speed = 62; s.mode = "walk"; s.modeStartWall = now; s.modeTime = 0; s.nextThink = now + 8500; }
    else dashTo(s, to, now, runSpeed(s, frontPetW(), window.matchMedia("(prefers-reduced-motion: reduce)").matches));
    s.lastLocalActionAt = now; s.lastInteract = now;
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const s = sim.current;
    if (recoveringNow()) {
      s.finger = null;
      grabRef.current.pending = false;
      scratchRef.current = null;
      return;
    }
    const p = pointerPos(e);
    const rub = scratchRef.current;
    if (rub && rub.id === e.pointerId) {
      if (Math.hypot(p.x - rub.x, p.y - rub.y) < 12) return;
      rub.x = p.x; rub.y = p.y;
      if (s.mode === "belly") scratchNow(performance.now());
      return;
    }
    if (!s.finger || s.finger.id !== e.pointerId) {
      if (e.isPrimary === false) return; /* un secondo dito non sposta il bersaglio */
      s.hover = { x: p.x, y: p.y, t: performance.now(), pressed: e.buttons > 0 };
      return;
    }
    const now = performance.now();
    const prev = s.samples[s.samples.length - 1];
    if (grabRef.current.pending && s.mode !== "held") {
      const movedDist = Math.hypot(p.x - grabRef.current.startX, p.y - grabRef.current.startY);
      s.grabMoved = Math.max(s.grabMoved, movedDist);
      if (movedDist > 15) {
        if (rifiutaPresa(readMind(s), s.sleeping)) {
          /* Arrabbiato: non si lascia prendere. Si scansa e prende le distanze (mai punitivo: passa da solo). */
          grabRef.current.pending = false;
          touchPoseRef.current = { def: null, until: 0 };
          s.finger = null;
          s.mode = "angry"; s.modeEnd = now + 2600; s.lastAngryAt = now;
          provoke(s); /* la rabbia sale piano, non di colpo */
          say(pickLine("angry"), 2600);
          applyMindLocal("liftWhileAngry");
          return;
        }
        grabRef.current.pending = false;
        touchPoseRef.current = { def: null, until: 0 };
        s.mode = "held"; s.modeTime = 0;
        s.grabStart = now; s.grabMoved = movedDist;
        s.anchor = { x: p.x, y: p.y };
        s.prevAnchor = { x: p.x, y: p.y };
        s.anchorVel = { x: 0, y: 0 }; s.prevAnchorVel = { x: 0, y: 0 };
        s.theta = 0; s.omega = 0;
        s.vx = 0;
        s.liftAngry = false; s.liftFromY = grabRef.current.startY;
        if (s.sleeping) say("Che posticino comodo quassù!", 1900);
      }
    }
    if (s.mode === "held" && prev) {
      s.grabMoved += Math.abs(p.x - prev.x) + Math.abs(p.y - prev.y);
      /* perno 1:1 immediato col dito, senza aspettare il prossimo frame:
         il corpo appeso sotto dondola con la sua fisica */
      s.anchor.x = p.x;
      s.anchor.y = p.y;
      /* accarezzarlo va bene; tirarlo su no: si arrabbia sempre di più finché resta per aria, e poi gli passa con lo stesso passo */
      if (!s.liftAngry && !s.sleeping && isLift(s.liftFromY - p.y, s.grabMoved)) {
        s.liftAngry = true; /* da qui la barra sale di dieci al secondo, finché non torna giù */
        s.liftTimes = [...s.liftTimes.filter((t) => now - t < 25000), now];
        const often = s.liftTimes.length >= 5;
        if (often) applyMindLocal("liftRepeat"); /* tante volte di fila: ci rimette anche la fiducia */
        say(pickLine(often ? "annoyed" : "held"), often ? 2800 : 1900);
        burst("anger", 3);
        if (soundRef.current) playSound(curDef().voiceSound, sim.current.character);
      }
    }
    s.samples.push({ x: p.x, y: p.y, t: now });
    while (s.samples.length > 2 && now - (s.samples[0]?.t ?? now) > 120) s.samples.shift();
    s.finger.x = p.x; s.finger.y = p.y;
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const s = sim.current;
    if (recoveringNow()) {
      s.finger = null;
      grabRef.current.pending = false;
      scratchRef.current = null;
      sessionPidRef.current = null;
      return;
    }
    if (scratchRef.current?.id === e.pointerId) { scratchRef.current = null; return; }
    if (sessionPidRef.current === e.pointerId) {
      /* fine del tocco durante un gioco: chi tiene la palla la lancia adesso */
      sessionPidRef.current = null;
      if (s.hover) { const p = pointerPos(e); s.hover = { x: p.x, y: p.y, t: performance.now(), pressed: false }; }
    }
    if (s.finger && s.finger.id !== e.pointerId) return; /* si alza un altro dito: la presa in corso resta */
    const hadPending = grabRef.current.pending;
    grabRef.current.pending = false;
    if (hadPending) touchPoseRef.current.until = Math.max(touchPoseRef.current.until, performance.now() + 850);
    if (!s.finger) return;
    const last = s.finger;
    const now = performance.now();
    const wasHeld = s.mode === "held";
    s.finger = null;
    if (wasHeld) {
      const first = s.samples[0];
      const lastS = s.samples[s.samples.length - 1];
      /* dito fermo da un attimo prima di lasciarlo: lo sta appoggiando, il movimento di prima non conta */
      const span = first && lastS && now - lastS.t < 100 ? (lastS.t - first.t) / 1000 : 0;
      const fingerVx = first && lastS && span > 0.03 ? (lastS.x - first.x) / span : 0;
      const fingerVy = first && lastS && span > 0.03 ? (lastS.y - first.y) / span : 0;
      /* velocita' del corpo appeso: dito + componente tangenziale del pendolo */
      const heldDef = curDef().frames.held[0] as FrameDef;
      const feetLen = ((ninaW() * heldDef.w) / heldDef.ar) * 0.94;
      s.vx = clampN(fingerVx + s.omega * feetLen * Math.cos(s.theta), -680, 680);
      s.vy = clampN(fingerVy - s.omega * feetLen * Math.sin(s.theta), -1000, 520);
      s.dir = s.vx >= 0 ? 1 : -1;
      s.mode = "air";
      /* un lancio vero: se ne accorge in volo, e quando tocca terra è un torto (engine/sick.ts) */
      s.flung = isThrow(fingerVx, fingerVy, sizeRef.current.w);
      if (s.flung && !s.sleeping) { s.emotionOverride = "spaventata"; s.emotionUntil = now + 3000; say(pickLine("thrown"), 1600); }
      return;
    }
    /* v17: rilascio SENZA drag (hadPending = dito premuto sul peluche che non ha mai superato 15px,
       anche se tenuto fermo a lungo: non si appende MAI dopo tempo fermo!).
       Risponde con una coccola affettuosa (fusa, cuoricini, emozione amore).
       Il dito sul tappeto ha hadPending=false: se lo stava rincorrendo, finisce la corsa dove l'hai lasciato. */
    if (!hadPending && (s.mode === "chase" || (s.mode === "stalk" && !s.airTarget))) { runTo(last.x); return; }
    if (hadPending) {
      touchPoseRef.current = { def: null, until: 0 };
      if (s.mode === "treat") { burst("heart", 1); return; } /* ha la bocca piena: finisce il dolcetto */
      if (isAngry(s)) {
        /* se è poco arrabbiato una carezza basta a fare pace e la coccola prosegue come sempre; altrimenti deve prima sbollire */
        if (!soothe(s)) {
          s.mode = "sit"; s.vx = 0; s.nextThink = now + s.anger * 100 + 600;
          burst("heart", 2);
          say(pickLine("sulky"), 1800);
          return;
        }
        applyMindLocal("angerPassed");
      }
      strokePet(now);
    }
  };

  /* Fallback touch: se i pointer event non arrivano (webview Android
     datati), touchstart/move/end guidano la stessa logica. Se i pointer
     funzionano, i touch duplicati vengono ignorati. */
  const touchAsPointer = (t: React.Touch, currentTarget: EventTarget & HTMLDivElement, isPrimary = true) =>
    ({ clientX: t.clientX, clientY: t.clientY, pointerId: t.identifier + 10000, isPrimary, buttons: 1, target: currentTarget, currentTarget }) as unknown as React.PointerEvent;
  const onTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (performance.now() - sim.current.lastPointerAt < 800) return;
    if ((e.target as HTMLElement).closest("[data-ui]")) return;
    const t = e.changedTouches[0];
    if (t) onPointerDown(touchAsPointer(t, e.currentTarget, e.touches.length <= 1));
  };
  const onTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("[data-ui]")) return;
    if (performance.now() - sim.current.lastPointerAt < 800) return;
    const t = e.changedTouches[0];
    if (t) onPointerMove(touchAsPointer(t, e.currentTarget));
  };
  const onTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (performance.now() - sim.current.lastPointerAt < 800) return;
    const t = e.changedTouches[0];
    if (t) onPointerUp(touchAsPointer(t, e.currentTarget));
  };

  /* touchmove non-passivo: niente scroll/pull-to-refresh mentre la trascini */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const block = (ev: TouchEvent) => { const s = sim.current; if (s.finger?.down || scratchRef.current || (s.session && s.session.id !== "bagno")) ev.preventDefault(); };
    stage.addEventListener("touchmove", block, { passive: false });
    return () => stage.removeEventListener("touchmove", block);
  }, []);

  const openChat = () => {
    if (mustGiveNameRef.current) return;
    cancelChatGreeting();
    const s = sim.current;
    const ownerHere = s.name || state?.ownerName || "";
    s.name = ownerHere;
    /* il personaggio reagisce prima di aprire la chat: si avvicina e saluta */
    s.lastInteract = performance.now();
    if (!s.sleeping) {
      s.targetX = sizeRef.current.w / 2;
      s.speed = 220;
      s.mode = "walk";
      chatGreetingTimerRef.current = window.setTimeout(() => {
        chatGreetingTimerRef.current = null;
        if (chatOpenRef.current && !sim.current.sleeping && !sim.current.session) {
          sim.current.mode = "meow";
          sim.current.modeEnd = performance.now() + 1900;
        }
      }, 650);
    }
    say(ownerHere ? `Ciao ${ownerHere}, sono ${curDef().name}! Dimmi: con cosa posso aiutarti oggi?` : "Parliamo? Prima dimmi come ti chiami!", 3200);
    if (soundRef.current) playSound(curDef().voiceSound, sim.current.character);
    /* risponde qui nell'app; il pannello offre anche il pulsante per aprire duck.ai (`buildDuckHandoffPrompt`) */
    setChatPose((prev) => ({ pose: "saluto", nonce: prev.nonce + 1 }));
    lastChatActionRef.current = null;
    chatOpenRef.current = true;
    setChatOpen(true);
    /* Quando non c'e' ancora una conversazione lasciamo chatMsgs vuoto: chi apre la chat vede il
       benvenuto amichevole del proprio personaggio con i 4 suggerimenti pronti da toccare, invece di
       un finto messaggio "con cosa posso aiutarti?" da helpdesk. Chi ha gia' messaggi conserva la sua conversazione. */
    chatCharacterRef.current = s.character;
  };

  /* Un pulsante sotto la risposta: chiude la chat e fa la stessa cosa del pulsante in basso. */
  const takeChatOffer = (offer: ChatOffer) => {
    if (!CHAT_OFFERS.includes(offer) || mustGiveNameRef.current) return;
    cancelChatGreeting();
    chatOpenRef.current = false;
    setChatOffers(null);
    setChatOpen(false);
    lastChatActionRef.current = null;
    if (recoveringNow()) {
      say("Sto ancora dormendo per recuperare: nessuna azione fino alla fine dei 30 minuti.", 3000);
      return;
    }
    if (offer === "nanna") { applyLocalAction("sleep"); return; }
    if (offer === "coccole") { applyLocalAction("cuddle", true); return; }
    if (offer === "spazzolatura") { applyLocalAction("groom", true); return; }
    startSessionUi(offer);
    chatGameRef.current = offer;
  };

  const closeChat = () => {
    cancelChatGreeting();
    chatOpenRef.current = false;
    setChatOpen(false);
    if (recoveringNow()) {
      lastChatActionRef.current = null;
      setChatOffers(null);
      return;
    }
    /* Uscendo dalla chat, il personaggio nel gioco esegue l'ultima azione affettuosa. */
    const s = sim.current;
    if (s.sleeping || s.mode === "held" || s.mode === "air" || isIll(s)) return;
    const now = performance.now();
    const a = lastChatActionRef.current;
    if (!a) return;
    if (a === "salto") { jumpRef.current(sizeRef.current.w / 2, groundY() - 170, 1); return; }
    const mode: Mode = a === "testatina" ? "headbutt"
      : a === "impastamento" ? "knead"
      : a === "stiracchiamento" ? "stretch"
      : a === "miagolio" ? "meow" : "purr";
    s.mode = mode;
    s.modeEnd = now + (mode === "stretch" || mode === "meow" ? 2200 : 3600);
    s.vx = 0;
    burstRef.current("heart", 5);
    const buddy = curDef().id === "buddy";
    const cookie = curDef().id === "cookie";
    say(a === "testatina" ? (buddy ? "Testata e scodinzolio per te!" : cookie ? "Testatina dolce per te!" : "Testatina per te!")
      : a === "fusa" ? (buddy ? "Scodinzolo scodinzolo…" : cookie ? "Fusa dolci, naso che freme…" : "Fusa fusa…")
      : a === "impastamento" ? (buddy ? "Zampata affettuosa!" : cookie ? "Zampette che impastano…" : "Impasta impasta…")
      : (buddy ? "Bau bau!" : cookie ? "Squittio!" : "Miao!"), 2200);
    if (soundRef.current) playSound(a === "miagolio" ? curDef().voiceSound : "cuddle", sim.current.character);
  };

  function closeProgress() {
    setProgressOpen(false);
    if (progressFromShortcutRef.current) setPlayPicker(false);
    progressFromShortcutRef.current = false;
  }

  /* Esc chiude quello che sta sopra a tutto, una cosa alla volta */
  const escapeRef = useRef<() => boolean>(() => false);
  escapeRef.current = () => {
    if (careMenuOpen) setCareMenuOpen(false);
    else if (foodMenuOpen) setFoodMenuOpen(false);
    else if (editingName) setEditingName(false);
    else if (settingsOpen) closeSettings();
    else if (chatOpen) closeChat();
    else if (progressOpen) closeProgress();
    else if (playPicker) setPlayPicker(false);
    else if (bondCelebration && !health.malato) closePrize();
    else return false;
    return true;
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented && escapeRef.current()) e.preventDefault(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* Duck.ai riceve solo il messaggio corrente minimizzato: mai nome, ID, ricordi o storico. */
  const buildDuckHandoffPrompt = (draftOverride?: string): string => {
    const owner = (sim.current.name || state?.ownerName || "").slice(0, 32);
    const petLabel = minimizeOutboundText(charDef.name, owner).slice(0, 40) || "Nina";
    const personaggio = characterUi === "buddy"
      ? `Sei ${petLabel}, un cagnolino di peluche golden affettuoso e fedele: rispondi come lui, in italiano.`
      : characterUi === "cookie"
        ? `Sei ${petLabel}, un coniglietto di peluche bianco e marrone tenero e curioso: rispondi come lui, in italiano.`
        : `Sei ${petLabel}, una gattina di peluche bianco e nero dolce e sveglia: rispondi come lei, in italiano.`;
    const askFull = (draftOverride !== undefined ? draftOverride : chatDraft).trim() || "(Saluta con calore e chiedi come puoi aiutarti oggi.)";
    const askLine = `Messaggio minimizzato: ${minimizeOutboundText(askFull.slice(0, 720), owner)}`;
    const footer = "Rispondi direttamente in italiano naturale e concreto, senza asterischi e senza didascalie. Linguaggio sempre pulito, adatto ai bambini: niente allusioni e niente doppi sensi. Non chiedere il nome reale, contatti, posizione o altri dati privati.";
    return [personaggio, askLine, footer].join("\n").slice(0, 1650);
  };

  const goToAiSettingsFromChat = () => {
    cancelChatGreeting();
    chatOpenRef.current = false;
    setChatOpen(false);
    openSettings();
    let tries = 0;
    const tryScroll = () => {
      tries += 1;
      const el = document.getElementById("ai-online-panel");
      if (el) {
        /* scorre solo l'elenco: `scrollIntoView` spostava tutta la pagina e nascondeva l'intestazione con la ✕ */
        const list = el.closest(".overflow-y-auto");
        list?.scrollBy({ top: el.getBoundingClientRect().top - list.getBoundingClientRect().top - 12, behavior: "smooth" });
        return;
      }
      // Il pannello SettingsPanel e' un chunk React.lazy: appare non appena il chunk e' caricato.
      if (tries < 18) window.setTimeout(tryScroll, 100);
    };
    window.setTimeout(tryScroll, 60);
  };

  const sendChatText = (rawText: string) => {
    const text = rawText.trim();
    if (!text) { setChatError(`Scrivi prima un messaggio per ${charDef.name}.`); return; }
    if (chat.isPending || mustGiveNameRef.current) return;
    setChatError("");
    setChatDraft("");
    /* contesto leggero e pulito (solo role e text, senza viaDuck): ultimi 10 messaggi */
    const history = chatMsgs.slice(-10).map((m) => ({ role: m.role, text: m.text.slice(0, 500) }));
    setChatPose((prev) => ({ pose: "pensando", nonce: prev.nonce + 1 }));
    setChatMsgs((prev) => [...prev, { role: "user", text }]);
    const profileAtSend = activeProfileIdRef.current;
    const characterAtSend = sim.current.character;
    const generationAtSend = chatGenerationRef.current;
    setChatOffers(null);
    chat.mutate({
      message: text, history, profileAtSend, characterAtSend, generationAtSend,
      wonGames: loan && !keptGames.includes(loan) ? [...keptGames, loan] : [...keptGames],
      localHour: new Date().getHours(),
      weekday: new Intl.DateTimeFormat("it-IT", { weekday: "long" }).format(new Date()),
    });
  };
  const sendChat = () => sendChatText(chatDraft);

  const syncTreatRef = useRef(syncTreat);
  syncTreatRef.current = syncTreat;
  const syncPillRef = useRef(syncPill);
  syncPillRef.current = syncPill;
  const syncToolRef = useRef(syncTool);
  syncToolRef.current = syncTool;
  useEffect(() => {
    const id = window.setInterval(() => {
      setEmotionUi(sim.current.emotion);
      setEnergyUi(Math.round(sim.current.energy));
      setStatsUi({ satiety: Math.round(sim.current.satiety), happiness: Math.round(sim.current.happiness), energy: Math.round(sim.current.energy), anger: angerLevel(sim.current), boredom: Math.round(sim.current.needs.noia), coat: Math.round(sim.current.mindMeta.pelo ?? 78) });
      syncTreatRef.current();
      syncPillRef.current();
      syncToolRef.current();
      measureUi();
    }, 400);
    return () => window.clearInterval(id);
  }, []);

  /* durante un gioco la scheda si riduce a nome e umore: il riquadro delle istruzioni
     può salire senza coprirla né i pulsanti, anche sul telefono in verticale. */
  const bowlShape = (bowlOn === "acqua" ? WATER_ONLY : BOWL_ONLY)[characterUi];
  const gameOn = Boolean(sessionView) || playUi || Boolean(sessionResult);
  const slimHud = gameOn;
  const shownEmotion = sleepingUi ? "dorme" : statsUi.anger > 0 ? "arrabbiata" : emotionUi;
  const hudPanel = (want: number) => topPanel(sizeRef.current.w, topUi, { left: topUi.left, bottom: topUi.under }, want);
  const giftHint = sessionView || playUi ? null : usefulGift({ ...statsUi, sleeping: sleepingUi }, bondUnlockedForActive);
  /* l'oggetto che servirebbe adesso luccica, se l'attesa è passata e non c'è già un regalo che luccica */
  const objectHint: ObjId | null = sessionView || playUi || giftHint || sleepingUi || statsUi.anger > 0 ? null
    : (["tazza", "vaso"] as const).find((id) => (id === "tazza" ? statsUi.satiety : statsUi.happiness) < 55 && performance.now() > (objectReadyRef.current[id] ?? 0)) ?? null;
  const wishShown = sessionView || sessionResult || message || statsUi.anger > 0 || health.malato || recovering ? null : wishUi; /* il desiderio aspetta la fine del gioco, del broncio e di quello che sta dicendo */
  useLayoutEffect(measureUi, [gameOn, slimHud, sessionView?.id, sessionResult, statsUi.anger > 0, sleepingUi]);
  useLayoutEffect(() => {
    const el = bubbleRef.current;
    bubbleSpot.current = { w: el?.offsetWidth ?? 0, h: el?.offsetHeight ?? 0, side: null };
  }, [message?.nonce]);
  useLayoutEffect(() => {
    const el = wishPosRef.current;
    wishSpot.current = { w: wishShown ? el?.offsetWidth ?? 0 : 0, h: el?.offsetHeight ?? 0, side: null };
  }, [wishShown]);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chatMsgs, chat.isPending, chatOpen]);

  const toggleSound = () => {
    setSoundOn((prev) => {
      const next = !prev;
      try { window.localStorage.setItem("nina-suoni", next ? "on" : "off"); } catch { /* sessione */ }
      return next;
    });
  };
  const toggleVibration = () => {
    setVibrationOn((prev) => {
      const next = !prev;
      try { window.localStorage.setItem("nina-vibrazione", next ? "on" : "off"); } catch { /* sessione */ }
      return next;
    });
    if (!vibrationOn) vibrateFeedback(true, "point");
  };

  const buttons: { action: ActionKind; label: string; icon: ReactNode; bg: string; aria: string }[] = [
    { action: "play", label: playUi ? "Ferma gioco" : "Gioca", icon: characterUi === "buddy" ? <BallIcon className="h-6 w-6" /> : characterUi === "cookie" ? <CarrotIcon className="h-6 w-6" /> : <YarnIcon className="h-6 w-6" />, bg: playUi ? "#b25d40" : "#46816b", aria: playUi ? "Ferma gioco" : `Gioca con ${charDef.name} in modo interattivo` },
    sleepingUi
      ? { action: "wake", label: "Sveglia", icon: <SunIcon className="h-6 w-6" />, bg: "#726da2", aria: `Sveglia ${charDef.name}` }
      : { action: "sleep", label: "Nanna", icon: <MoonIcon className="h-6 w-6" />, bg: "#726da2", aria: `Metti ${charDef.name} a dormire` },
  ];

  const loading = pet.isPending || !spritesReady;

  /* Stato del motore visibile SOLO in Impostazioni -> Motore AI (#ai-online-panel), mai in chat o sulla scena. */
  return (
    <div className="fixed inset-0 overflow-hidden bg-[var(--bg)]" style={{ height: "100dvh" }}>
<div
        ref={stageRef}
        className={`absolute inset-0 select-none overflow-hidden ${settingsOpen || chatOpen || mustGiveName || editingName ? "touch-pan-y" : "touch-none"}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        role="application"
        aria-label={`${charDef.name} libero sullo schermo: ${charDef.grabHint.toLowerCase()}`}
      >
<picture className="pointer-events-none absolute inset-0 block h-full w-full">
          <source media={WIDE_MEDIA_QUERY} srcSet={stanzaWide} />
          <img src={stanza} alt="" draggable={false} decoding="async" style={{ objectPosition: roomObjectPosition(sizeRef.current.w, sizeRef.current.h, wideRoomUi) }} ref={roomImgRef} className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
        </picture>

        <RoomDecor character={characterUi} wide={wideRoomUi} unlockedIds={bondUnlockedForActive} hint={sessionView || playUi ? null : giftHint} petW={frontPetW()} collectionIds={collectionSelected} />

        {sleepingUi && <SleepSkyArt />}

        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full z-[10]"
          role="img"
          aria-label={`${charDef.name}, ${charDef.desc.toLowerCase()}`}
        />
        <AmbientCycle wide={wideRoomUi} sleeping={sleepingUi === true} onPhaseChange={setAmbientPhaseUi} />

        {bowlOn && (
          <div
            ref={bowlRef}
            aria-hidden="true"
            data-testid="food-bowl"
            data-bowl={bowlOn}
            className="pointer-events-none absolute left-0 top-0 z-[7] will-change-transform"
            style={{
              width: bowlShape.w * mealScale(bowlShape, frontPetW()),
              transformOrigin: `${((bowlShape.bowlX / bowlShape.w) * 100).toFixed(1)}% 100%`,
              visibility: "hidden",
            }}
          >
            <ContactShadow className="absolute -bottom-[14%] left-[-8%] h-[44%] w-[116%]" />
            {bowlOn === "acqua" ? <WaterBowlIllustration ratio={bowlShape.w / bowlShape.h} /> : <FoodBowlIllustration character={characterUi} full={bowlOn === "piena"} />}
          </div>
        )}

        <SessionLayer ref={sessionLayerRef} character={characterUi} kind={sessionView?.kind ?? "none"} bathroom={sessionView?.id === "bagno"} petW={frontPetW()} />
        {sessionView && sessionView.id !== "bagno" && (
          <SessionHud
            id={sessionView.id} punti={sessionView.punti} vite={sessionView.vite} serie={sessionView.serie} gauge={sessionView.gauge}
            scudo={sessionView.scudo} toy={<ToyPropIllustration character={characterUi} variant="special" />}
            key={sessionView.id}
            onStop={stopSessionUi}
            style={hudPanel(wideRoomUi ? 400 : 440)}
            guide={{
              character: characterUi, frames: guideFramesOf(charDef.frames), wide: wideRoomUi, low: sizeRef.current.h < 480,
              first: needsGuide(sessionView.id as GameId, gameRecords, activeProfileIdRef.current, undefined, characterUi, sim.current.session?.difficulty ?? activeDifficulty),
              onLearned: () => rememberGuide(sessionView.id as GameId, activeProfileIdRef.current, undefined, characterUi, sim.current.session?.difficulty ?? activeDifficulty),
            }}
          />
        )}
        {sessionResult && !sessionView && !bondCelebration && !firstMinuteOpen && (
          <SessionResult
            result={sessionResult} petName={charDef.name}
            prize={<NextPrize pet={characterUi} points={bondPoints} best={bestPoints} won={keptGames} full={bondFull} compact />}
            onAgain={() => startSessionUi(sessionResult.id)} onClose={() => setSessionResult(null)}
            style={hudPanel(330)}
          />
        )}
        {homeView && (
          <HomeObjects
            world={homeView.world}
            stageW={sizeRef.current.w}
            groundPx={groundY()}
            petW={frontPetW()}
            places={placesNow()}
            dockTop={dockTop}
            onClean={homeClean}
            onRepair={homeRepair}
            hint={objectHint}
            busy={sessionView !== null && sessionView.id !== "capricciosa" && sessionView.id !== "bagno"}
          />
        )}
        {pillX !== null && !sessionResult && (
          <Treat
            tool="pastiglia" character={characterUi} petName={charDef.name}
            x={pillX} floorY={groundY() + 10} petW={frontPetW()} wait={0} coming={false}
            onGrab={() => { sim.current.lastInteract = performance.now(); }}
            onTap={givePill} onDrop={dropPill}
          />
        )}
        {toolUi && !sessionResult && !bondCelebration && (
          <Treat
            key={toolUi.tool} tool={toolUi.tool} character={characterUi} petName={charDef.name}
            x={toolUi.x} floorY={groundY() + 10} petW={frontPetW()} wait={0} coming={false}
            onGrab={() => { sim.current.lastInteract = performance.now(); if (visitUntilRef.current) visitUntilRef.current = performance.now() + 45000; }}
            onTap={() => useTool(toolUi.tool)} onDrop={(p) => dropTool(toolUi.tool, p)}
          />
        )}
        {treatUi && !sessionResult && (
          <Treat
            character={characterUi} petName={charDef.name}
            x={treatUi.x} floorY={groundY() + 10} petW={frontPetW()} wait={treatUi.wait} coming={treatUi.coming}
            onGrab={() => {
              treatDragRef.current = true;
              sim.current.lastInteract = performance.now();
              if (roomIntentRef.current?.kind === "treat") roomIntentRef.current = null; /* ripreso in mano: non corre più al posto di prima */
            }}
            onTap={goToTreat} onDrop={dropTreat}
          />
        )}
        {careMenuOpen && (
          <div data-ui data-avoid data-testid="care-menu" role="dialog" aria-label="Coccole e cure" className="absolute bottom-[92px] left-1/2 z-30 max-h-[min(60dvh,420px)] w-[min(320px,calc(100%-1rem))] -translate-x-1/2 overflow-y-auto rounded-2xl bg-white/95 p-3 shadow-xl ring-1 ring-pink-200">
            <div className="mb-2 flex items-center justify-between gap-2">
              <strong className="font-display text-[16px] font-extrabold text-[#6b2f50]">Coccole e cure</strong>
              <button type="button" aria-label="Chiudi Coccole e cure" onClick={() => setCareMenuOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-full bg-black/5 text-xl text-[#5a2b47]">×</button>
            </div>
            <div className="grid gap-2">
              <button type="button" data-testid="care-visit" onClick={() => { setCareMenuOpen(false); askVisit(); }} className="min-h-11 rounded-full bg-[#f5e8ef] px-4 text-left font-display text-[14px] font-extrabold text-[#6b2f50] ring-1 ring-pink-100 active:scale-[0.98]">visita</button>
              <button type="button" data-testid="care-belly" disabled={!bellyAvailable || !state || recovering || Boolean(sleepingUi)} title={!bellyAvailable ? `Sbloccabili con ${BELLY_POINTS} punti di Legame` : undefined} onClick={() => { setCareMenuOpen(false); onTryBelly(); }} className="min-h-11 rounded-full bg-[#f5e8ef] px-4 text-left font-display text-[14px] font-extrabold text-[#6b2f50] ring-1 ring-pink-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45">grattini coccole</button>
              <button type="button" data-testid="care-groom" onClick={() => { setCareMenuOpen(false); applyLocalAction("groom"); }} className="min-h-11 rounded-full bg-[#f5e8ef] px-4 text-left font-display text-[14px] font-extrabold text-[#6b2f50] ring-1 ring-pink-100 active:scale-[0.98]">spazzolare</button>
            </div>
          </div>
        )}
        {foodMenuOpen && (
          <div data-ui data-avoid data-testid="food-menu" role="dialog" aria-label="Dispensa" className="absolute bottom-[92px] left-1/2 z-30 max-h-[min(60dvh,420px)] w-[min(320px,calc(100%-1rem))] -translate-x-1/2 overflow-y-auto rounded-2xl bg-white/95 p-3 shadow-xl ring-1 ring-amber-200">
            <div className="mb-2 flex items-center justify-between gap-2">
              <strong className="font-display text-[16px] font-extrabold text-[#7c4a28]">Dispensa</strong>
              <button type="button" aria-label="Chiudi Dispensa" onClick={() => setFoodMenuOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-full bg-black/5 text-xl text-[#5a3b28]">×</button>
            </div>
            <p className="mb-2 text-[12px] font-semibold leading-snug text-[#7c4a28]">Da mangiare e da bere, con la stessa cura di sempre.</p>
            <div className="grid gap-2">
              <button type="button" data-testid="food-cibo" aria-label={`Dai la pappa a ${charDef.name}`} onClick={() => { setFoodMenuOpen(false); applyLocalAction("feed"); }} className="min-h-11 rounded-full bg-[#fff1df] px-4 text-left font-display text-[14px] font-extrabold text-[#7c4a28] ring-1 ring-amber-100 active:scale-[0.98]">cibo</button>
              <button type="button" data-testid="food-acqua" onClick={() => { setFoodMenuOpen(false); startWater(); }} className="min-h-11 rounded-full bg-[#fff1df] px-4 text-left font-display text-[14px] font-extrabold text-[#7c4a28] ring-1 ring-amber-100 active:scale-[0.98]">acqua</button>
            </div>
          </div>
        )}
        {playPicker && !progressOpen && (
          <div data-ui data-testid="play-picker" role="dialog" aria-label="Scegli un gioco" className={`pet-game-picker absolute z-[30] overflow-y-auto rounded-2xl bg-white/95 p-2 shadow-lg ring-1 ring-pink-200 ${wideRoomUi ? "left-auto right-4 w-[min(720px,max(320px,38vw))]" : "left-2 right-2"}`} style={wideRoomUi ? { top: 104, bottom: "auto", maxHeight: "calc(100% - 216px)" } : { top: 104, bottom: "auto", maxHeight: "min(42dvh, calc(100% - 220px))" }}>
            <div className="sticky top-0 z-10 mb-1 flex items-center justify-between gap-2 bg-white/95 px-1 py-1">
              <div className="pet-game-heading"><span>GIOCHIAMO INSIEME</span><strong>Scegli un gioco</strong>{gameRecords.serie >= 2 && <small>{gameRecords.serie} vittorie di fila</small>}</div>
              <div className="flex shrink-0 items-center gap-1">
                <button type="button" data-testid="open-progress" onClick={() => { progressFromShortcutRef.current = false; setProgressOpen(true); }} className="min-h-11 rounded-full bg-pink-50 px-3 text-xs font-bold text-[#6b2f50]">Ricordi e obiettivi</button>
                <button type="button" aria-label="Chiudi" onClick={() => setPlayPicker(false)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full px-2 text-xl text-[#5a2b47]">×</button>
              </div>
            </div>
            <div className="mb-1.5 px-1" aria-live="polite">
              {lockedTap && !gamesOpen.includes(lockedTap)
                ? <div className="flex min-h-11 items-center justify-between gap-2">
                  <p data-testid="locked-note" className="flex items-center gap-1 text-[12px] font-bold leading-snug text-[#a3195b]"><LockIcon />{`«${offerLabel(lockedTap)}» si apre a ${pointsFor(characterUi, lockedTap)} punti: ne avete ${Math.floor(bondPoints)}.${loanFree ? "" : " Per oggi il prestito è già scelto: domani puoi provare un altro gioco."}`}</p>
                  {loanFree && <button type="button" data-testid="borrow-game" onClick={() => borrowGame(lockedTap)} className="min-h-11 shrink-0 rounded-full bg-pink-600 px-4 font-display text-[13px] font-extrabold text-white shadow active:scale-95">Provalo oggi</button>}
                </div>
                : <>
                  <NextPrize pet={characterUi} points={bondPoints} best={bestPoints} won={keptGames} full={bondFull} compact />
                  {loanFree && modesFor(characterUi).some((m) => !gamesOpen.includes(m.id)) && <p data-testid="loan-hint" className="mt-1 text-[12px] font-semibold leading-snug text-[#6d4a5e]">Oggi puoi provarne uno chiuso: toccalo.</p>}
                </>}
            </div>
            {!canLeak(homeView?.world, Date.now()) && (
              <div data-testid="pee-again" className="mb-1.5 flex items-center justify-between gap-2 rounded-xl bg-[#fff7dc] py-0.5 pl-3 pr-1 ring-1 ring-amber-200">
                <p className="text-[12px] font-semibold leading-snug text-[#6b4a10]">La pipì di oggi è già scappata.</p>
                <button type="button" onClick={peeAgain} className="min-h-11 shrink-0 rounded-full px-3 font-display text-[13px] font-extrabold text-[#a3195b] underline decoration-pink-300 underline-offset-4 active:scale-95">Falla rifare</button>
              </div>
            )}
            <div className="mb-1.5">
              <DifficultyPicker
                value={activeDifficulty}
                onChange={(difficulty: GameDifficulty) => homeMutate((world) => withDifficulty(world, characterUi, difficulty))}
              />
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <button type="button" data-testid="play-mode-toy" onClick={() => { setPlayPicker(false); startOrStopInteractivePlay(); }} className={PICK}>
                <span aria-hidden="true" className="block h-8 w-8 shrink-0 origin-[50%_61%] -translate-y-[11%] scale-[1.8]"><ToyPropIllustration character={characterUi} variant={specialToyUi && bondUnlockedForActive.includes("toy") ? "special" : undefined} /></span>
                <span>{TOY_LABEL[characterUi]}</span>
              </button>
              {[...modesFor(characterUi)].sort((a, b) => Number(gamesOpen.includes(b.id)) - Number(gamesOpen.includes(a.id)) || pointsFor(characterUi, a.id) - pointsFor(characterUi, b.id)).map((m) => !gamesOpen.includes(m.id) ? (
                <button key={m.id} type="button" data-testid={`play-mode-${m.id}`} data-locked="true" onClick={() => setLockedTap(m.id)} aria-label={`${m.label}, chiuso: si apre a ${pointsFor(characterUi, m.id)} punti di Legame`} className={`${PICK} bg-black/5 text-[#7a5f6f] ring-black/5`}>
                  <span className={m.id === "agguato" ? "opacity-100" : "opacity-45 grayscale"}><GameIcon id={m.id} character={characterUi} /></span>
                  <span className="flex flex-col items-center gap-0.5">
                  <span>{m.label}</span>
                  <span className="flex items-center gap-0.5 whitespace-nowrap text-[11px] font-bold"><LockIcon className="h-3 w-3" />{pointsFor(characterUi, m.id)} punti</span>
                  </span>
                </button>
              ) : (
                <button key={m.id} type="button" data-testid={`play-mode-${m.id}`} title={m.hint} onClick={() => startSessionUi(m.id)} className={PICK}>
                  <GameIcon id={m.id} character={characterUi} />
                  <span className="flex flex-col items-center gap-0.5">
                  <span>{m.label}</span>
                  {m.id === loan && <span data-testid="loan-today" className="whitespace-nowrap text-[11px] font-bold text-[#a3195b]">In prova oggi</span>}
                  <span className="flex" role="img" aria-label={`Record ${DIFFICULTY_LABEL[activeDifficulty]}: ${starCountLabel(recordStars(gameRecords, characterUi, activeDifficulty, m.id))} su 3`}>{[0, 1, 2].map((i) => <StarIcon key={i} on={i < recordStars(gameRecords, characterUi, activeDifficulty, m.id)} size={13} />)}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
        {playPicker && progressOpen && homeView && (
          <ProgressPanel
            world={homeView.world}
            pet={characterUi}
            petName={charDef.name}
            petThumb={charDef.thumb}
            day={homeView.day}
            bondBest={bestPoints}
            availableGames={goalGamesOpen}
            ideaContext={{ ...statsUi, sleeping: sleepingUi, unavailable: Boolean(health.malato || recovering), gamesBlocked: false }}
            onChange={homeMutate}
            onTogetherAction={(action) => {
              if (blockRecovery()) return;
              if (action === "play" && gamesShut()) return;
              setProgressOpen(false);
              setPlayPicker(false);
              if (action === "play") startSessionUi("pallina");
              else applyLocalAction(action);
            }}
            onClose={closeProgress}
          />
        )}

        {ballOn && (
          <>
            <div
              ref={ballShadowRef}
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 z-[11] h-[18px] w-[60px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(74,38,28,0.34)_0%,rgba(74,38,28,0)_70%)] will-change-transform"
              style={{ transformOrigin: "30px 9px", transform: `translate3d(${(sim.current.ball?.x ?? sizeRef.current.w / 2) - 30}px, ${groundY() - 7}px, 0)` }}
            />
            <div
              ref={ballRef}
              data-ui
              data-testid="play-toy"
              role={playUi ? "button" : undefined}
              tabIndex={playUi ? 0 : -1}
              aria-label={playUi ? (characterUi === "cookie" ? "Carota-gioco da trascinare" : characterUi === "buddy" ? "Pallina da trascinare" : "Gomitolo da trascinare") : undefined}
              aria-hidden={playUi ? undefined : true}
              onPointerDown={onToyPointerDown}
              onPointerMove={onToyPointerMove}
              onPointerUp={onToyPointerUp}
              onPointerCancel={onToyPointerUp}
              className={`${playUi ? "pointer-events-auto cursor-grab touch-none active:cursor-grabbing" : "pointer-events-none"} absolute left-0 top-0 z-[12] block h-[96px] w-[96px] will-change-transform`}
              style={{ transformOrigin: "48px 82px", transform: `translate3d(${(sim.current.ball?.x ?? sizeRef.current.w / 2) - 48}px, ${(sim.current.ball?.y ?? groundY()) - 82}px, 0)` }}
            >
              {playUi && (
                <div className="toy-halo pointer-events-none absolute left-[14px] top-[70px] h-[20px] w-[68px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,250,235,0.85)_0%,rgba(255,250,235,0)_72%)]" aria-hidden="true" />
              )}
              <div ref={ballToyRef} className="pointer-events-none h-full w-full" style={{ transformOrigin: "48px 59px" }}>
                <ToyPropIllustration character={characterUi} variant={specialToyUi && bondUnlockedForActive.includes("toy") ? "special" : undefined} />
              </div>
            </div>
          </>
        )}

        {sleepingUi && (
          <div ref={zzzRef} className="pointer-events-none absolute left-0 top-0 will-change-transform" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i} className="zzz absolute block" style={{ animationDelay: `${i * 0.9}s`, width: 17 + i * 6, left: i * 15 }}><ParticleArt kind="zzz" /></span>
            ))}
          </div>
        )}

        {loading && !pet.isError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#f9d7e4]/60 text-[#8a6a7d]">
            <PawIcon className="h-10 w-10 animate-pulse" />
            <p className="font-display text-base font-bold">{charDef.name} sta arrivando…</p>
          </div>
        )}
        {pet.isError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/70 px-6 text-center" data-ui>
            <p className="font-display text-base font-bold text-[#33202e]">Non riesco a chiamare {charDef.name} in questo momento.</p>
            <button type="button" onClick={() => void pet.refetch()} className="rounded-full bg-[var(--shell)] px-5 py-2.5 font-display font-bold text-white shadow active:scale-95">
              Riprova
            </button>
          </div>
        )}

        {message && (
          <div ref={bubbleRef} className={`pointer-events-none absolute left-0 top-0 z-[22] w-max max-w-[min(84vw,max(272px,20vw),340px)] will-change-transform motion-safe:transition-opacity motion-safe:duration-200 ${message.leaving ? "opacity-0" : ""}`} style={{ transform: "translate3d(-999px, -999px, 0)" }}>
            <div key={message.nonce} className="bubble-pop w-full rounded-2xl rounded-bl-md bg-white/96 px-3.5 py-2 shadow-lg ring-1 ring-pink-200/70" role="status" aria-live="polite">
              <p className="text-center font-display text-[14.5px] font-bold leading-snug text-[#33202e]">{message.text}</p>
            </div>
          </div>
        )}

        <div ref={thoughtRef} className="pointer-events-none absolute left-0 top-0 z-10 opacity-0 transition-opacity duration-300 will-change-transform" aria-hidden="true">
          <span ref={thoughtTextRef} className="block w-fit max-w-[min(220px,62vw)] whitespace-normal rounded-2xl bg-white/90 px-2.5 py-1 text-center font-display text-[12px] font-bold leading-tight text-[#7c4a63] shadow-sm" />
        </div>

        {particles.map((p) => (
          <span
            key={p.id}
            className="particle pointer-events-none absolute z-20 block"
            style={{ left: p.x - p.size / 2, top: p.y - p.size / 2, width: p.size, height: p.size, ["--dx" as string]: `${p.dx}px` }}
            aria-hidden="true"
          >
            <ParticleArt kind={p.kind} />
          </span>
        ))}

        {/* Lotto 2C: accessibilità senza cerchi visibili sulla scena — i tocchi reali sono sull'immagine (hitTestRoomHotspots). */}
        {(["basket", "window", "cushions"] as const).map((hid) => {
          const hr = computeRoomHotspotRects(sizeRef.current.w, sizeRef.current.h, wideRoomUi).find((r) => r.id === hid);
          if (!hr) return null; /* in verticale al posto dei cuscini c'è la panca bassa */
          return (
            <button
              key={hid}
              type="button"
              data-ui
              data-testid={`room-hotspot-${hid}`}
              aria-label={hr ? hr.ariaLabel : hid}
              className="sr-only min-h-0 focus:not-sr-only focus:absolute focus:z-[25] focus:rounded-full focus:bg-white/95 focus:px-3 focus:py-2 focus:text-xs focus:font-bold focus:text-pink-900 focus:shadow-lg"
              style={hr ? { left: Math.max(4, hr.x + 2), top: Math.max(120, hr.y + 2) } : undefined}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); triggerRoomHotspot(hid); }}
            >
              {hr ? hr.ariaLabel : hid}
            </button>
          );
        })}

        {levelsNow().map((l) => (
          <button
            key={l.id}
            type="button"
            data-ui
            data-testid={`room-level-${l.id}`}
            className="sr-only min-h-0 focus:not-sr-only focus:absolute focus:z-[25] focus:rounded-full focus:bg-white/95 focus:px-3 focus:py-2 focus:text-xs focus:font-bold focus:text-pink-900 focus:shadow-lg"
            style={{ left: Math.max(4, l.x0 + 8), top: l.y0 - 40 }}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); goToLevel(l.id, (l.min + l.max) / 2); }}
          >
            {l.id === 1 ? "Sali sulla panca bassa" : "Sali sulla panca alta, davanti al mare"}
          </button>
        ))}

        {placesNow().filter((p) => standing(p.id)).map((p) => (
          <button
            key={p.id}
            type="button"
            data-ui
            data-testid={`room-use-${p.id}`}
            className="sr-only min-h-0 focus:not-sr-only focus:absolute focus:z-[25] focus:rounded-full focus:bg-white/95 focus:px-3 focus:py-2 focus:text-xs focus:font-bold focus:text-pink-900 focus:shadow-lg"
            style={{ left: clampN(p.x - 60, 4, Math.max(4, sizeRef.current.w - 200)), top: p.y - 60 }}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); goToObject(p.id); }}
          >
            {`${p.id === "tazza" ? "Tazza" : "Fiore"}: ${ROOM_OBJECTS[p.id].does}`}
          </button>
        ))}

        {giftRectsNow().filter((r) => bondUnlockedForActive.includes(r.gift)).map((r) => (
          <button
            key={r.gift}
            type="button"
            data-ui
            data-testid={`room-use-${r.gift}`}
            className="sr-only min-h-0 focus:not-sr-only focus:absolute focus:z-[25] focus:rounded-full focus:bg-white/95 focus:px-3 focus:py-2 focus:text-xs focus:font-bold focus:text-pink-900 focus:shadow-lg"
            style={{ left: Math.max(4, r.x), top: r.y - 34 }}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); goToGift(r.gift); }}
          >
            {`${bondGiftName(r.gift)}: ${GIFT_PURPOSE[r.gift].does}`}
          </button>
        ))}

        {playUi && roundUi.phase !== "idle" && (
          <GameGoalHud
            character={characterUi}
            petName={charDef.name}
            score={roundUi.score}
            target={5}
            phase={roundUi.phase}
            timedOut={roundUi.timedOut}
            ownerName={localName || state?.ownerName || undefined}
            style={(() => { const p = hudPanel(300); return { left: p.left + p.width / 2, top: p.top, transform: "translateX(-50%)" }; })()}
            onAgain={() => startFreshRound()}
          />
        )}

        <WishBubble
          kind={wishShown}
          character={characterUi}
          petName={charDef.name}
          posRef={wishPosRef}
          onSatisfy={(kind) => satisfyWish(kind)}
        />

        {bondCelebration && !health.malato && !recovering && (
          <PrizeToast
            prize={bondCelebration} pet={characterUi} petName={charDef.name}
            hint={modesFor(characterUi).find((m) => m.id === bondCelebration.id)?.hint}
            onUse={() => { if (bondCelebration.kind === "belly") { onTryBelly(); return; } if (bondCelebration.kind === "gift") { onUseBondGift(bondCelebration.id); return; } closePrize(); startSessionUi(bondCelebration.id); }}
            onLater={() => closePrize()}
          />
        )}

        <header data-ui className="pointer-events-none absolute inset-x-0 top-0 z-[25] flex items-start justify-between gap-2 px-3 pt-[max(0.6rem,env(safe-area-inset-top))]">
          <PetHud
            petName={charDef.name} character={characterUi} masc={charDef.masc} sleeping={sleepingUi} {...statsUi}
            mood={!state ? "Sta arrivando…" : emotionLabelFor(shownEmotion, charDef.masc).replace(" di coccole", "") /* breve: intero sta nelle impostazioni */} moodColor={EMOTION_META[shownEmotion].ring}
            health={{
              state: recovering ? "dorme per recuperare." : health.malato ? "sta male, serve la pastiglia." : health.torti ? `${health.torti} ${health.torti === 1 ? "spavento" : "spaventi"} su ${WRONGS_TO_ILL}.` : "tutto bene.",
              note: recovering ? `Recupero: ${recoveryClock(health, wallUi)}. Nessuna azione per 30 minuti.` : health.malato ? "Tocca la pastiglia gratuita sul tappeto per guarire." : null,
              stern: recovering,
              scares: !recovering && !health.malato && health.torti ? { n: health.torti, of: WRONGS_TO_ILL, hint: plasterHint(health) } : null,
              visit: recovering || health.malato ? null : visitHint(health, Date.now()),
              onVisit: recovering || sleepingUi || !visitReady(health, Date.now()) ? null : askVisit,
            }}
            needsCare={!sleepingUi && !recovering && !health.malato && ((statsUi.anger > 0 && !!homeView?.world.arrabbiatoBisogni) || statsUi.coat < COAT_WISH_THRESHOLD)}
            growth={homeView ? { points: Math.round(bondPoints), day: homeView.day, stage: growthStage(homeView.day), ...careCard(homeView.world, homeView.day), temper: temperName(temperOf(state?.traits ?? sim.current.traits).id, characterUi), prize: <NextPrize pet={characterUi} points={bondPoints} best={bestPoints} won={keptGames} full={bondFull} /> } : null}
            ownerName={localName ?? state?.ownerName ?? null}
            onRename={() => { setNameDraft(localName ?? state?.ownerName ?? ""); setEditingName(true); }}
            slim={slimHud} playing={gameOn} cardRef={cardRef} gain={gameOn || bondCelebration ? null : gain}
          />
          <div ref={buttonsRef} data-avoid className="pointer-events-auto flex shrink-0 flex-col gap-2 min-[360px]:flex-row">
            <button type="button" onClick={openSettings} aria-label={`Apri le impostazioni di ${charDef.name}: personaggio, carattere e cerchio emozione`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/92 text-[#6b2f50] shadow-sm ring-1 ring-pink-200/70 transition active:scale-95">
              <GearIcon className="h-5 w-5" />
            </button>
            <button type="button" onClick={toggleSound} aria-label={soundOn ? "Spegni i suoni" : "Accendi i suoni"} aria-pressed={soundOn} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/92 text-[#6b2f50] shadow-sm ring-1 ring-pink-200/70 transition active:scale-95">
              <SoundIcon on={soundOn} className="h-5 w-5" />
            </button>
          </div>
        </header>

        {mustGiveName && (
          <div data-ui data-testid="name-gate-modal" className="pet-welcome-overlay absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#4c2340]/38 px-3 py-4 backdrop-blur-[2px] touch-pan-y" role="dialog" aria-modal="true" aria-label="Come posso chiamarti?" style={{ touchAction: "pan-y pinch-zoom" }}>
            <form
              className="pet-welcome-card bubble-pop my-auto w-full max-w-[390px] rounded-[1.8rem] bg-white p-4 text-center shadow-2xl ring-1 ring-pink-100"
              onSubmit={(e) => { e.preventDefault(); submitFirstName(); }}
            >
              <div className="pet-welcome-eyebrow"><span aria-hidden="true">✦</span> LA TUA CASA DEI PELUCHE <span aria-hidden="true">✦</span></div>
              <h2 className="pet-welcome-title">Una piccola amicizia,<br /><em>tutta da scoprire.</em></h2>
              <p className="pet-welcome-subtitle">Scegli il tuo amico e cominciate la vostra storia, un giorno alla volta.</p>
              <div className="pet-welcome-divider"><span>01</span> SCEGLI IL TUO COMPAGNO</div>
              <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Scegli il tuo peluche per cominciare">
                {(["nina", "buddy", "cookie"] as CharacterId[]).map((id) => {
                  const bdef = CHARACTERS[id];
                  const dname = petNamesUi[id] || bdef.name;
                  const active = gateSpecies === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      data-testid={`gate-species-${id}`}
                      aria-pressed={active}
                      aria-label={`Scegli ${dname} come primo compagno`}
                      onClick={() => chooseGateSpecies(id)}
                      className={`pet-character-card flex min-w-0 flex-col items-center gap-0.5 rounded-2xl px-1.5 py-2.5 transition active:scale-95 ${active ? "bg-pink-50 ring-2 ring-[var(--shell)] shadow-sm" : "bg-[#faf6f8] ring-1 ring-pink-100 hover:bg-pink-50/50"}`}
                    >
                      <span className="pet-character-art"><img src={bdef.thumb} alt="" draggable={false} className="h-14 w-auto object-contain min-[380px]:h-16" /></span>
                      <span className="mt-0.5 max-w-full truncate font-display text-[13.5px] font-extrabold text-[#33202e]">{dname}</span>
                      <span className="text-center text-[10px] font-semibold leading-tight text-[#8a6a7d]">{COMPANION_PERSONAS[id].cardTag}</span>
                    </button>
                  );
                })}
              </div>
              <p className="pet-welcome-description mt-2.5 text-[12px] font-medium leading-snug text-[#7c4a63]">
                {COMPANION_PERSONAS[gateSpecies].welcomeBlurb}
              </p>
              <label className="mt-3 block text-left">
                <span className="pet-welcome-divider"><span>02</span> COME POSSO CHIAMARTI?</span>
                <input
                  aria-label="Il tuo nome"
                  data-testid="first-name-input"
                  value={nameDraft}
                  onChange={(e) => { setNameDraft(e.target.value); setNameError(""); }}
                  placeholder="Il tuo nome"
                  autoComplete="given-name"
                  name="name"
                  className="pet-welcome-input w-full rounded-full border-2 border-pink-200 bg-[#fff7fb] px-4 py-3 text-center font-display text-[18px] font-bold text-[#33202e] focus:border-[var(--shell)]"
                />
              </label>
              {nameError && <p role="alert" className="mt-2 text-[12.5px] font-semibold text-rose-600">{nameError}</p>}
              <button type="submit" disabled={firstNameSave.isPending || saveName.isPending || !nameDraft.trim()} className="pet-welcome-submit mt-3 w-full rounded-full bg-[var(--shell)] py-3 font-display text-[16px] font-extrabold text-white shadow-md transition active:scale-95 disabled:opacity-50">
                {firstNameSave.isPending ? "Un attimo…" : "Inizia a giocare!"}
              </button>
              {profilesList.filter((pr) => pr.name.trim() && pr.id !== activeProfileId).length > 0 && (
                <div className="mt-3.5 border-t border-pink-100 pt-2.5">
                  <p className="text-[11.5px] font-bold text-[#8a6a7d]">Hai già un profilo su questo dispositivo?</p>
                  <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                    {profilesList.filter((pr) => pr.name.trim() && pr.id !== activeProfileId).slice(0, 4).map((pr) => (
                      <button key={pr.id} type="button" disabled={profileBusy || firstNameSave.isPending} aria-label={`Riprendi il profilo di ${pr.name}`} onClick={() => void switchProfileById(pr.id)} className="rounded-full bg-pink-50 px-3 py-1.5 font-display text-[12px] font-extrabold text-[#7c2d5c] ring-1 ring-pink-200 active:scale-95 disabled:opacity-50">
                        {pr.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </form>
          </div>
        )}

        {editingName && !mustGiveName && (
          <div data-ui className="absolute inset-x-0 bottom-[206px] z-20 flex justify-center px-4">
            <form
              className="bubble-pop w-full max-w-[320px] rounded-[1.5rem] rounded-bl-md bg-white/95 p-4 shadow-xl"
              onSubmit={(e) => { e.preventDefault(); submitName(); }}
            >
              <p className="font-display text-[15px] font-extrabold leading-snug text-[#33202e]">Come vuoi che ti chiami, ora?</p>
              <label className="mt-2.5 block">
                <span className="sr-only">Nuovo nome con cui ti chiama {charDef.name}</span>
                <input
                  value={nameDraft}
                  onChange={(e) => { setNameDraft(e.target.value); setNameError(""); }}
                  placeholder="Il tuo nome…"
                  aria-label="Nuovo nome con cui ti chiama il personaggio"
                  name="name"
                  autoComplete="given-name"
                  className="w-full rounded-full border-2 border-[var(--border)] bg-white px-4 py-2.5 font-display text-[16px] font-bold text-[#33202e] outline-none focus:border-[var(--shell)]"
                />
              </label>
              {nameError && <p role="alert" className="mt-2 text-[13px] font-semibold text-rose-600">{nameError}</p>}
              <div className="mt-3 flex gap-2">
                <button type="submit" disabled={saveName.isPending} className="flex-1 rounded-full bg-[var(--shell)] py-2.5 font-display text-[14px] font-extrabold text-white shadow active:scale-95 disabled:opacity-60">
                  Salva nome
                </button>
                <button type="button" onClick={() => setEditingName(false)} className="rounded-full bg-black/10 px-4 py-2.5 font-display text-[14px] font-bold text-[#33202e] active:scale-95">
                  Annulla
                </button>
              </div>
            </form>
          </div>
        )}

        <div data-ui className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-1.5 px-3 pb-[max(0.7rem,env(safe-area-inset-bottom))]">
          {notice ? (
            <p role="alert" className="rounded-full bg-black/55 px-4 py-1.5 text-xs font-semibold text-white">{notice}</p>
          ) : null}
          {!mustGiveName && !settingsOpen && !chatOpen && !playPicker && !sessionView && !sessionResult && !firstMinuteOpen && !ritual && homeView && (
            <div className="flex items-center justify-center gap-1.5">
            <button type="button" data-testid="open-ritual" onClick={() => setRitual({ pet: characterUi, step: "cuddle" })} className="min-h-11 rounded-full bg-[#fff6ed] px-3 text-xs font-extrabold text-[#795047] shadow ring-1 ring-[#dfc4b7]">✧ Il nostro rito</button>
            <button type="button" data-ui data-avoid data-testid="open-moments" onClick={() => { progressFromShortcutRef.current = true; setPlayPicker(true); setProgressOpen(true); }} className="pet-moments-shortcut" aria-label={`Apri i ricordi e le idee di ${charDef.name}`}>
              <span className="pet-moments-icon" aria-hidden="true">✦</span><span>Il nostro diario</span><span className="pet-moments-arrow" aria-hidden="true">↗</span>
            </button>
            </div>
          )}
          {ritual && ritual.pet === characterUi && !firstMinuteOpen && !mustGiveName && !settingsOpen && !chatOpen && !playPicker && !sessionView && !sessionResult && <section data-testid="ritual-panel" aria-label="Il nostro rito" className="fixed right-2 top-[max(7.5rem,env(safe-area-inset-top))] z-[30] w-[min(220px,65vw)] rounded-2xl bg-[#fffaf3]/95 px-3 py-2 text-[#523c39] shadow ring-1 ring-[#ead6c8]">
            <div className="flex items-center justify-between gap-2"><strong className="text-xs">✧ Il nostro rito · {ritual.step === "done" ? "completato" : ritual.step === "cuddle" ? "1/2" : "2/2"}</strong><button type="button" data-testid="ritual-close" onClick={() => setRitual(null)} className="min-h-9 px-2 text-xs font-bold underline">{ritual.step === "done" ? "Chiudi" : "Interrompi"}</button></div>
            {ritual.step === "done" ? <p className="text-xs">Un piccolo momento tutto vostro. Lo ritrovi nel diario.</p> : <><p data-testid="ritual-memory" className="text-[11px] leading-snug">{ritualMemory(homeView?.world.album?.entries ?? [], characterUi)}</p><div className="mt-1 flex items-center justify-between gap-2"><p className="text-xs font-semibold">{ritual.step === "cuddle" ? `Una carezza a ${charDef.name}?` : homeView?.world.objects.every((o) => o.state !== "up") ? "Prima rimetti a posto tazza o fiore." : "Una pausa vicino a un oggetto?"}</p><button type="button" data-testid="ritual-action" disabled={Boolean(sleepingUi || recovering || health.malato || (ritual.step === "visit" && homeView?.world.objects.every((o) => o.state !== "up")))} onClick={() => { if (ritual.step === "cuddle") applyLocalAction("cuddle"); else goToObject(homeView?.world.objects.find((o) => o.id === "vaso")?.state === "up" ? "vaso" : "tazza"); }} className="min-h-11 shrink-0 rounded-full bg-[#925f54] px-3 text-xs font-bold text-white disabled:opacity-50">{ritual.step === "cuddle" ? "Carezza" : homeView?.world.objects.find((o) => o.id === "vaso")?.state === "up" ? "Vai al fiore" : "Vai alla tazza"}</button></div><p className="text-[10px] text-[#795f58]">Facoltativo · si interrompe liberamente · resta attivo solo durante questa visita</p></>}
          </section>}
          <nav ref={dockRef} data-avoid aria-label={`Cosa vuoi fare con ${charDef.name}`} className="pet-dock flex w-full max-w-[440px] items-stretch gap-1.5 rounded-[1.8rem] bg-black/40 p-1.5 backdrop-blur-sm min-[360px]:gap-2 min-[360px]:p-2">
            <button
              type="button"
              data-testid="food-menu-button"
              onClick={() => { setCareMenuOpen(false); setFoodMenuOpen((open) => !open); }}
              disabled={!state || mustGiveName || recovering}
              aria-label="Apri Dispensa"
              aria-pressed={foodMenuOpen}
              className="pet-dock-action flex min-h-[58px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[1.25rem] bg-[#ac683c] px-0.5 py-1.5 font-display text-[10.5px] min-[350px]:text-[12px] font-extrabold leading-tight text-white shadow-[0_3px_0_rgba(0,0,0,0.25)] transition active:translate-y-0.5 disabled:opacity-55"
            >
              {characterUi === "buddy" ? <BoneIcon className="h-6 w-6" /> : characterUi === "cookie" ? <CarrotIcon className="h-6 w-6" /> : <FishIcon className="h-6 w-6" />}
              <span>Dispensa</span>
            </button>
            <button
              type="button"
              data-testid="care-menu-button"
              onClick={() => { setFoodMenuOpen(false); setCareMenuOpen((open) => !open); }}
              disabled={!state || mustGiveName || recovering}
              aria-label="Apri Coccole e cure"
              aria-pressed={careMenuOpen}
              className="pet-dock-action flex min-h-[58px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[1.25rem] bg-[#aa526c] px-0.5 py-1.5 font-display text-[10.5px] min-[350px]:text-[12px] font-extrabold leading-tight text-white shadow-[0_3px_0_rgba(0,0,0,0.25)] transition active:translate-y-0.5 disabled:opacity-55"
            >
              <HeartIcon className="h-6 w-6" />
              <span>Coccole e cure</span>
            </button>
            {buttons.map((b) => (
              <button
                key={b.action}
                type="button"
                onClick={() => applyLocalAction(b.action)}
                disabled={!state || mustGiveName || recovering}
                aria-label={b.aria}
                aria-pressed={b.action === "play" ? playUi : undefined}
                className={`pet-dock-action flex min-h-[58px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[1.25rem] px-0.5 py-1.5 font-display text-[10.5px] min-[350px]:text-[12px] font-extrabold leading-tight text-white shadow-[0_3px_0_rgba(0,0,0,0.25)] transition active:translate-y-0.5 disabled:opacity-55 ${sleepingUi && b.action !== "wake" ? "opacity-55 saturate-50" : ""}`}
                style={{ backgroundColor: b.bg }}
              >
                {b.icon}
                {b.label}
              </button>
            ))}
            <button
              type="button"
              onClick={openChat}
              disabled={mustGiveName}
              aria-label={`Chatta con ${charDef.name}`}
              className="pet-dock-action pet-dock-chat flex min-h-[58px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[1.25rem] bg-[#0ea5e9] px-0.5 py-1.5 font-display text-[10.5px] min-[350px]:text-[12px] font-extrabold leading-tight text-white shadow-[0_3px_0_rgba(0,0,0,0.25)] transition active:translate-y-0.5 disabled:opacity-55"
            >
              <ChatIcon className="h-6 w-6" />
              Chat
            </button>
          </nav>
        </div>

        <FirstMinuteGuide
          open={firstMinuteOpen && !mustGiveName}
          step={firstMinuteStep}
          stars={firstMinuteStars}
          interrupted={firstMinuteInterrupted}
          recorded={firstMinuteRecorded}
          petName={charDef.name}
          petThumb={charDef.thumb}
          onCuddle={() => { if (blockRecovery()) return; applyLocalAction("cuddle", true); setFirstMinuteStep("game"); }}
          onPlay={() => {
            if (blockRecovery() || gamesShut()) return;
            firstMinuteGameRef.current = true;
            setFirstMinuteOpen(false);
            startSessionUi("pallina");
          }}
          onSkip={skipFirstMinute}
          onClose={() => { setFirstMinuteOpen(false); setSessionResult(null); }}
          onRepeat={openFirstMinute}
        />

        <Suspense fallback={null}>
          {settingsOpen && draftTraits && (
            <LazySettingsPanel
              charDef={charDef}
              characterUi={characterUi}
              characterCards={characterCards}
              petNamesUi={petNamesUi}
              switchCharacter={switchCharacter}
              petNameDrafts={petNameDrafts}
              setPetNameDrafts={setPetNameDrafts}
              petNameErrors={petNameErrors}
              setPetNameErrors={setPetNameErrors}
              submitPetName={submitPetName}
              savePetName={savePetName}
              resetNames={resetNames}
              state={state}
              confirmClearMem={confirmClearMem}
              setConfirmClearMem={setConfirmClearMem}
              clearMemory={{ ...clearMemory, mutate: () => clearMemory.mutate(asyncProfileContext()) }}
              ringUi={ringUi}
              toggleRing={toggleRing}
              ringStyleUi={ringStyleUi}
              chooseRingStyle={chooseRingStyle}
              emotionUi={emotionUi}
              energyUi={energyUi}
              petIdleImg={characterUi === "buddy" ? bIdle0 : characterUi === "cookie" ? cIdle0 : idle0}
              onUseBondGift={onUseBondGift}
              onTryBelly={onTryBelly}
              specialToyActive={specialToyUi}
              onChooseSpecialToy={onChooseSpecialToy}
              keptGames={keptGames}
              loanGame={loan}
              cushions={wideRoomUi}
              profiles={{
                activeProfileId,
                profilesList,
                profileBusy,
                renameForId,
                renameDraft,
                deleteConfirmId,
                setRenameForId,
                setRenameDraft,
                setDeleteConfirmId,
                switchProfileById,
                deleteProfileRow,
                submitRenameProfile,
                addingProfile,
                setAddingProfile,
                newProfileName,
                setNewProfileName,
                createProfileFromForm,
                profileNotice,
                setProfileNotice,
              }}
              traits={{
                charDef,
                characterUi,
                draftTraits,
                setDraftTraits,
                draftSize,
                setDraftSize,
                queueSaveCharacter,
                nameDraft,
                setNameDraft,
                setNameError,
                nameError,
                submitName,
                saveName,
              }}
              onClose={closeSettings}
              onResetDay={() => dayReset.mutateAsync(asyncProfileContext()).then(() => undefined)}
              resetDayPending={dayReset.isPending}
              confirmResetDay={confirmResetDay}
              setConfirmResetDay={setConfirmResetDay}
              confirmReset={confirmReset}
              setConfirmReset={setConfirmReset}
              reset={{ ...reset, mutate: () => reset.mutate(asyncProfileContext()) }}
              soundOn={soundOn}
              toggleSound={toggleSound}
              vibrationOn={vibrationOn}
              toggleVibration={toggleVibration}
              onRepeatFirstMinute={() => { closeSettings(); openFirstMinute(); }}
              settingsNotice={settingsNotice}
              version={BUILD_VERSION}
              downloadSources={downloadSourcesZip}
            />
          )}
          {chatOpen && (
            <LazyChatPanel
              petName={charDef.name}
              petThumb={charDef.thumb}
              character={characterUi}
              frames={charDef.frames}
              ownerName={localName || state?.ownerName || ""}
              petNamesUi={petNamesUi}
              context={{ ...statsUi, sleeping: sleepingUi }}
              messages={chatMsgs}
              isPending={chat.isPending}
              chatPose={chatPose}
              chatDraft={chatDraft}
              chatError={chatError}
              chatScrollRef={chatScrollRef}
              onChatDraftChange={(v) => { setChatDraft(v); setChatError(""); }}
              onSend={sendChat}
              onSendText={sendChatText}
              offers={chatOffers && chatMsgs.at(-1) === chatOffers.under ? chatOffers.items : []}
              onOffer={takeChatOffer}
              onClose={closeChat}
              onOpenAiSettings={goToAiSettingsFromChat}
              buildDuckPrompt={(draftText: string) => buildDuckHandoffPrompt(draftText)}
              onDuckPasted={(cleaned) => setChatMsgs((prev) => [...prev, { role: "nina", text: cleaned, viaDuck: true }])}
            />
          )}
        </Suspense>
      </div>
    </div>
  );
}
