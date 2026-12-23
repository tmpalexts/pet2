// Oggetti fotografici della scena: pozzanghera, schizzi, stella, piuma e ciò che succede quando tazza e vaso
// si ribaltano. Le immagini nascono da `scripts/prepara-oggetti.py` (foto in `sprite-src-oggetti/`).
// Qui si decide solo come si appoggiano al tappeto: la luce viene dalla finestra a destra, l'ombra va a sinistra.
import pozzangheraImg from "../../assets/oggetti/pozzanghera.webp";
import schizzoImg from "../../assets/oggetti/schizzo.webp";
import stellaImg from "../../assets/oggetti/stella.webp";
import piumaImg from "../../assets/oggetti/piuma.webp";
import cioccolataImg from "../../assets/mondo/cioccolata.webp";
import acquaVasoImg from "../../assets/mondo/acqua-vaso.webp";
import cocciTazzaImg from "../../assets/mondo/cocci-tazza.webp";
import cocciVasoImg from "../../assets/mondo/cocci-vaso.webp";
import tappetinoImg from "../../assets/oggetti/bagno-tappetino.webp";

function Photo({ src, className = "" }: { src: string; className?: string }) {
  return <img src={src} alt="" draggable={false} aria-hidden="true" className={`block h-full w-full ${className}`} />;
}

/**
 * Ombra a terra in due parti: una stretta e scura dove l'oggetto tocca il tappeto, una larga e morbida che
 * scivola a sinistra, dalla parte opposta alla finestra. Stessa tinta calda dell'ombra del peluche.
 */
export function ContactShadow({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none ${className}`}>
      <div className="absolute inset-y-0 -left-[12%] right-[4%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(86,40,30,0.3)_0%,rgba(86,40,30,0.14)_45%,rgba(86,40,30,0)_72%)]" />
      <div className="absolute inset-x-[14%] inset-y-[26%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(58,24,18,0.5)_0%,rgba(58,24,18,0.26)_50%,rgba(58,24,18,0)_74%)]" />
    </div>
  );
}

/** Tappetino del bagno, disteso per terra: lo stesso mentre lo usa e finché non si pulisce. `at` = quota dal pavimento. */
export const BATH_MAT = { w: 1.2, h: 0.4, at: 0.2 };
export function BathMat({ petW }: { petW: number }) {
  return <img src={tappetinoImg} alt="" draggable={false} className="block max-w-none" style={{ width: petW * BATH_MAT.w, height: petW * BATH_MAT.h }} />;
}

/** Pozzanghera del gioco «Acqua», con l'onda che si allarga quando ci si avvicina. */
export function PuddleArt() {
  return (
    <div className="relative h-full w-full">
      <Photo src={pozzangheraImg} />
      <svg viewBox="0 0 140 50" fill="none" aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible">
        <ellipse className="puddle-ripple" cx="70" cy="25" rx="30" ry="7.5" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.2" />
      </svg>
    </div>
  );
}

/** Schizzo: l'acqua parte dalla pozzanghera, si apre e ricade. */
export function SplashArt() {
  return <img src={schizzoImg} alt="" draggable={false} aria-hidden="true" className="splash-burst absolute inset-x-0 bottom-0 block w-full" />;
}

/** Stella di peluche da raggiungere in «Percorsi». */
export function StarArt() {
  return <Photo src={stellaImg} className="star-hover object-contain object-bottom" />;
}

/** Piume con campanella di «Agguato»: il filo sale verso il dito. */
export function FeatherArt() {
  return <Photo src={piumaImg} className="object-contain object-top" />;
}

/** Ciò che esce dall'oggetto rovesciato: cioccolata dalla tazza (verso sinistra), acqua e petali dal vaso (verso destra). */
export function SpillArt({ from }: { from: "tazza" | "vaso" }) {
  return <Photo src={from === "tazza" ? cioccolataImg : acquaVasoImg} />;
}

/** Cocci sul pavimento. */
export function ShardsArt({ from }: { from: "tazza" | "vaso" }) {
  return <Photo src={from === "tazza" ? cocciTazzaImg : cocciVasoImg} className="object-contain" />;
}
