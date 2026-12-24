import ciotolaNina from "./assets/pasto/ciotola-nina.webp";
import ciotolaBuddy from "./assets/pasto/ciotola-buddy.webp";
import ciotolaCookie from "./assets/pasto/ciotola-cookie.webp";
import ciotolaVuotaNina from "./assets/pasto/ciotola-vuota-nina.webp";
import ciotolaVuotaBuddy from "./assets/pasto/ciotola-vuota-buddy.webp";
import ciotolaVuotaCookie from "./assets/pasto/ciotola-vuota-cookie.webp";
import gomitoloImg from "./assets/giochi/gomitolo.webp";
import gomitoloRegaloImg from "./assets/giochi/gomitolo-regalo.webp";
import pallinaImg from "./assets/giochi/pallina.webp";
import pallinaRegaloImg from "./assets/giochi/pallina-regalo.webp";
import carotaImg from "./assets/giochi/carota.webp";
import carotaRegaloImg from "./assets/giochi/carota-regalo.webp";
import cuoreImg from "./assets/effetti/cuore.webp";
import scintillaImg from "./assets/effetti/scintilla.webp";
import ciotolaAcqua from "./assets/oggetti/ciotola-acqua.webp";
import pesciolinoImg from "./assets/effetti/pesciolino.webp";
import ossettoImg from "./assets/effetti/ossetto.webp";
import zetaImg from "./assets/effetti/zeta.webp";
import gomitoloMiniImg from "./assets/effetti/gomitolo.webp";
import pallinaMiniImg from "./assets/effetti/pallina.webp";
import carotaMiniImg from "./assets/effetti/carota.webp";
import gocciaImg from "./assets/effetti/goccia.webp";
import sbuffoImg from "./assets/effetti/sbuffo.webp";
import lunaImg from "./assets/effetti/luna.webp";

/**
 * Oggetti interattivi della scena: ciotola, giocattoli, piccoli effetti (cuori, croccantini, lacrime, «Z» del sonno)
 * e luna della nanna sono fotografie ritagliate da `scripts/prepara-oggetti.py`.
 */

type PetKind = "nina" | "buddy" | "cookie";

export type ParticleArtKind =
  | "heart" | "fish" | "yarn" | "star" | "bone" | "ball"
  | "carrot" | "anger" | "tear" | "sweat" | "sparkle" | "zzz";

/* La stessa ciotola delle immagini della pappa: vuota quando la chiede, piena quando gliela servi. */
const BOWL_IMG: Record<PetKind, { full: string; empty: string }> = {
  nina: { full: ciotolaNina, empty: ciotolaVuotaNina },
  buddy: { full: ciotolaBuddy, empty: ciotolaVuotaBuddy },
  cookie: { full: ciotolaCookie, empty: ciotolaVuotaCookie },
};

export function FoodBowlIllustration({ character, full }: { character: PetKind; full: boolean }) {
  return <img src={BOWL_IMG[character][full ? "full" : "empty"]} alt="" draggable={false} aria-hidden="true" data-full={full} className="relative block w-full" />;
}

/** La ciotola dell'acqua, schiacciata quanto quella nella posa «beve» (WATER_ONLY in engine/meal.ts). */
export function WaterBowlIllustration({ ratio }: { ratio: number }) {
  return <img src={ciotolaAcqua} alt="" draggable={false} aria-hidden="true" className="relative block w-full" style={{ aspectRatio: String(ratio) }} />;
}

/* ------------------------------------------------------------------ */
/* GIOCATTOLI — tela quadrata: contatto a terra all'85% dell'altezza,    */
/* centro della rotazione a (50%, 61%), uguale per normale e «regalo».   */
/* ------------------------------------------------------------------ */
export type ToyVariant = "default" | "special";

/* «special» è il regalo di Legame: gomitolo lavanda con campanella, pallina azzurra con stelle, carota corallo. */
const TOY_IMG: Record<PetKind, Record<ToyVariant, string>> = {
  nina: { default: gomitoloImg, special: gomitoloRegaloImg },
  buddy: { default: pallinaImg, special: pallinaRegaloImg },
  cookie: { default: carotaImg, special: carotaRegaloImg },
};

export function ToyPropIllustration({ character, variant = "default" }: { character: PetKind; variant?: ToyVariant }) {
  return <img src={TOY_IMG[character][variant]} alt="" draggable={false} aria-hidden="true" className="block h-full w-full" />;
}

/* ------------------------------------------------------------------ */
/* PARTICELLE / EFFETTI — niente più emoji sfocate del sistema operativo  */
/* ------------------------------------------------------------------ */
const PARTICLE_IMG: Record<ParticleArtKind, string> = {
  heart: cuoreImg, fish: pesciolinoImg, bone: ossettoImg, carrot: carotaMiniImg, yarn: gomitoloMiniImg, ball: pallinaMiniImg,
  star: scintillaImg, sparkle: scintillaImg, anger: sbuffoImg, tear: gocciaImg, sweat: gocciaImg, zzz: zetaImg,
};

export function ParticleArt({ kind }: { kind: ParticleArtKind }) {
  return <img src={PARTICLE_IMG[kind]} alt="" draggable={false} aria-hidden="true" className="block h-full w-full [filter:drop-shadow(0_1px_1px_rgba(70,30,30,0.35))]" />;
}

/* ------------------------------------------------------------------ */
/* CIELO DELLA NANNA — luna e stelline a 4 punte                       */
/* ------------------------------------------------------------------ */
const NIGHT_STARS = [
  { left: "8%", top: "12%", s: 18, delay: "0s" },
  { left: "19%", top: "24%", s: 12, delay: "0.6s" },
  { left: "34%", top: "9%", s: 20, delay: "1.1s" },
  { left: "47%", top: "18%", s: 13, delay: "0.3s" },
  { left: "58%", top: "8%", s: 16, delay: "1.6s" },
  { left: "12%", top: "38%", s: 13, delay: "0.9s" },
  { left: "29%", top: "33%", s: 11, delay: "1.9s" },
  { left: "66%", top: "30%", s: 14, delay: "0.4s" },
];

export function SleepSkyArt() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Notte blu indaco con alone lunare dalla finestra sulla destra */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_78%_22%,rgba(199,210,254,0.34)_0%,rgba(67,56,202,0.24)_34%,rgba(30,27,75,0.46)_100%)]" />
      {/* Luna luminosa e morbida */}
      <div className="absolute right-[9%] top-[20%] h-24 w-24 sm:right-[13%] sm:top-[12%]">
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(254,243,199,0.5)_0%,rgba(253,230,138,0.2)_38%,rgba(253,230,138,0)_70%)]" />
        <img src={lunaImg} alt="" draggable={false} className="absolute left-[18%] top-[14%] block w-[64%]" />
      </div>
      {/* Stelline scintillanti */}
      {NIGHT_STARS.map((st, i) => (
        <span key={i} className="twinkle absolute" style={{ left: st.left, top: st.top, width: st.s, height: st.s, animationDelay: st.delay }}>
          <img src={scintillaImg} alt="" draggable={false} className="block h-full w-full [filter:brightness(1.5)_saturate(0.7)_drop-shadow(0_0_5px_rgba(254,243,199,0.9))]" />
        </span>
      ))}
    </div>
  );
}
