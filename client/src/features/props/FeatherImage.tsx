import type { CSSProperties } from "react";
import originalFeather from "../../assets/oggetti/piuma.webp?inline";

/** Piuma originale incorporata nella build: nessun disegno sostitutivo se manca il file di rete. */
export function FeatherImage({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return <img data-testid="feather-image" src={originalFeather} alt="" draggable={false} aria-hidden="true" className={className} style={style} />;
}
