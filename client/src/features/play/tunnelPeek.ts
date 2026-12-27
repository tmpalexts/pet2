// Nove immagini complete di Nascondino: tre per pet, una per ciascuna uscita.
// Ogni WebP contiene già il tunnel fotografico e il muso nel foro corretto.
// Il client non deve più ritagliare una sprite completa a runtime.
import type { PetId } from "../../../../shared/gameCatalog";
import type { TunnelHole } from "./tunnel";
import ninaStart from "../../assets/nascondino/nina-start.webp";
import ninaMiddle from "../../assets/nascondino/nina-middle.webp";
import ninaEnd from "../../assets/nascondino/nina-end.webp";
import buddyStart from "../../assets/nascondino/buddy-start.webp";
import buddyMiddle from "../../assets/nascondino/buddy-middle.webp";
import buddyEnd from "../../assets/nascondino/buddy-end.webp";
import cookieStart from "../../assets/nascondino/cookie-start.webp";
import cookieMiddle from "../../assets/nascondino/cookie-middle.webp";
import cookieEnd from "../../assets/nascondino/cookie-end.webp";

export type TunnelPet = PetId;

export const TUNNEL_PEEK_IMG: Record<TunnelPet, Record<TunnelHole, string>> = {
  nina: { start: ninaStart, middle: ninaMiddle, end: ninaEnd },
  buddy: { start: buddyStart, middle: buddyMiddle, end: buddyEnd },
  cookie: { start: cookieStart, middle: cookieMiddle, end: cookieEnd },
};
