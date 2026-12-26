import scintillaImg from "../../assets/effetti/scintilla.webp";
import lunaImg from "../../assets/effetti/luna.webp";
import cuoreImg from "../../assets/effetti/cuore.webp";
import pesciolinoImg from "../../assets/effetti/pesciolino.webp";
import { useEffect, useState } from "react";
import { normalizeCollectionSelection, type CollectionItemId } from "../../../../shared/collection";
import { giftRects } from "./decorSpots";
import type { UsableGift } from "../../../../shared/roomGifts";
import { groundYFor } from "../../engine/roomLayout";
import { bondGiftName, type BondGiftId } from "../../../../server/src/domain/bond";
import { ToyPropIllustration } from "../../Props";
import { ContactShadow } from "../props/objectArt";
import cuscinoNina from "../../assets/arredo/cuscino-nina.webp";
import cuscinoBuddy from "../../assets/arredo/cuscino-buddy.webp";
import cuscinoCookie from "../../assets/arredo/cuscino-cookie.webp";
import angoloNina from "../../assets/arredo/angolo-nina.webp";
import angoloBuddy from "../../assets/arredo/angolo-buddy.webp";
import angoloCookie from "../../assets/arredo/angolo-cookie.webp";

export type DecorCharacter = "nina" | "buddy" | "cookie";

const CUSHION_IMG: Record<DecorCharacter, string> = { nina: cuscinoNina, buddy: cuscinoBuddy, cookie: cuscinoCookie };
const NOOK_IMG: Record<DecorCharacter, string> = { nina: angoloNina, buddy: angoloBuddy, cookie: angoloCookie };

const COLLECTION_ART: Record<CollectionItemId, string> = {
  luna: lunaImg,
  scintilla: scintillaImg,
  cuore: cuoreImg,
  pesciolino: pesciolinoImg,
  adesivi: scintillaImg,
  guirlanda: scintillaImg,
};
const COLLECTION_SPOTS: Record<CollectionItemId, { left: string; top: string; scale: number }> = {
  luna: { left: "82%", top: "12%", scale: 1 },
  scintilla: { left: "5%", top: "22%", scale: 0.8 },
  cuore: { left: "43%", top: "15%", scale: 0.85 },
  pesciolino: { left: "76%", top: "28%", scale: 0.9 },
  adesivi: { left: "12%", top: "32%", scale: 0.65 },
  guirlanda: { left: "25%", top: "8%", scale: 1.8 },
};

/** Cuscino di velluto del colore del peluche, appoggiato al tappeto con la sua ombra. */
export function CushionArt({ character }: { character: DecorCharacter }) {
  return (
    <div className="relative w-full" aria-hidden="true">
      <ContactShadow className="absolute -bottom-[10%] left-[-3%] h-[46%] w-[106%]" />
      <img src={CUSHION_IMG[character]} alt="" draggable={false} className="relative block w-full" />
    </div>
  );
}

/** Angolino riposo sbloccabile al 3° traguardo: copertina piegata e cuscino sul tappeto. */
export function RestNookArt({ character }: { character: DecorCharacter }) {
  return (
    <div className="relative w-full" aria-hidden="true">
      <ContactShadow className="absolute -bottom-[8%] left-[-3%] h-[42%] w-[106%]" />
      <img src={NOOK_IMG[character]} alt="" draggable={false} className="relative block w-full" />
    </div>
  );
}

/** Icona carina per la scheda di sblocco e per «La vostra storia» nelle Impostazioni. */
export function RoomGiftPreview({ gift, character }: { gift: BondGiftId; character: DecorCharacter }) {
  if (gift === "cushion") return <div className="w-28"><CushionArt character={character} /></div>;
  if (gift === "rest") return <div className="w-28"><RestNookArt character={character} /></div>;
  return <div className="h-20 w-20 origin-[50%_61%] -translate-y-[11%] scale-[1.9]"><ToyPropIllustration character={character} variant="special" /></div>;
}

export interface RoomDecorProps {
  character: DecorCharacter;
  wide: boolean;
  unlockedIds: readonly BondGiftId[];
  /** regalo utile in questo momento: brilla piano per invitare a toccarlo */
  hint?: UsableGift | null;
  /** larghezza del peluche in primo piano: i regali la seguono */
  petW?: number;
  /** decorazioni estetiche scelte nella collezione; non hanno effetti di gioco */
  collectionIds?: readonly CollectionItemId[];
}

/**
 * Strato decorativo sulle panche (o sul tappeto) posizionato FRA `<picture>` (sfondo) e `<canvas>` di Nina:
 * così i cuscini sono davvero sotto i suoi piedini, mai sopra la sua faccia!
 * pointer-events-none: non ruba mai il tocco al peluche o agli oggetti della stanza.
 */
export function RoomDecor({ character, wide, unlockedIds, hint = null, petW, collectionIds = [] }: RoomDecorProps) {
  const [size, setSize] = useState(() => ({
    w: typeof window !== "undefined" ? window.innerWidth : 390,
    h: typeof window !== "undefined" ? window.innerHeight : 844,
  }));

  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const hasCushion = unlockedIds.includes("cushion");
  const hasRest = unlockedIds.includes("rest");
  const collection = normalizeCollectionSelection(collectionIds);
  if (!hasCushion && !hasRest && collection.length === 0) return null;

  const rects = giftRects(size.w, size.h, wide, groundYFor(size.w, size.h, wide), petW).filter((r) => (r.gift === "cushion" ? hasCushion : hasRest));

  return (
    <div data-testid="room-decor" className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {collection.map((id) => {
        const spot = COLLECTION_SPOTS[id];
        const size = Math.max(18, Math.min(44, (petW ?? 86) * 0.28)) * spot.scale;
        return <img key={id} data-testid={`collection-decor-${id}`} src={COLLECTION_ART[id]} alt="" draggable={false} className="absolute max-w-none opacity-75" style={{ left: spot.left, top: spot.top, width: size, height: "auto" }} />;
      })}
      {rects.map((r) => (
        <div
          key={r.gift}
          data-testid={`room-gift-${r.gift}`}
          data-hint={hint === r.gift ? "true" : undefined}
          title={bondGiftName(r.gift)}
          className="absolute left-0 top-0"
          style={{ transform: `translate3d(${r.x.toFixed(1)}px, ${r.y.toFixed(1)}px, 0)`, width: `${Math.round(r.w)}px` }}
        >
          <div className={hint === r.gift ? "gift-hint" : undefined}>
            {r.gift === "cushion" ? <CushionArt character={character} /> : <RestNookArt character={character} />}
          </div>
          {/* il regalo che servirebbe adesso luccica: è un invito a toccarlo */}
          {hint === r.gift && [["6%", "4%", 22, "0s"], ["84%", "-10%", 17, "0.7s"], ["93%", "46%", 13, "1.3s"]].map(([left, top, s, delay]) => (
            <img key={String(left)} src={scintillaImg} alt="" draggable={false} className="twinkle absolute" style={{ left, top, width: s, height: s, animationDelay: String(delay) }} />
          ))}
        </div>
      ))}
    </div>
  );
}
