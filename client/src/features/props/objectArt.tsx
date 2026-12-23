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

/** Pozzanghera del gioco «Zampe bagnate», con l'onda che si allarga. */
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

/** Impronta di zampa bagnata, muso a destra: quattro dita e cuscinetto; quella di Cookie è lunga e stretta. Già schiacciata dalla prospettiva. */
export function PawPrintArt({ long = false }: { long?: boolean }) {
  const toes = long ? [[70, 12], [79, 24], [79, 38], [69, 50]] : [[58, 7], [79, 19], [79, 41], [58, 53]];
  return (
    <svg viewBox="0 0 100 60" aria-hidden="true" className="block h-full w-full overflow-visible" fill="#6b4433" fillOpacity="0.62">
      {long
        ? <path d="M8 31C8 18 26 14 44 16C60 17 66 23 66 31C66 39 60 45 44 46C26 48 8 44 8 31Z" />
        : <path d="M12 30C12 19 24 11 36 13C48 15 58 22 58 30C58 38 48 45 36 47C24 49 12 41 12 30Z" />}
      {toes.map(([x, y]) => <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={long ? 9 : 11} ry={long ? 5 : 6.5} />)}
    </svg>
  );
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
