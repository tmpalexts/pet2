// Ritagli del muso usados dal tunnel e dalla guida «Come si gioca».
import ninaImg from "../../assets/frames2/tunnel-peek.webp";
import buddyImg from "../../assets/buddy/tunnel-peek.webp";
import cookieImg from "../../assets/coniglio/tunnel-peek.webp";

export type TunnelPet = "nina" | "buddy" | "cookie";
/** Il muso è al centro orizzontale; noseY è la sua posizione verticale nel ritaglio. */
export const TUNNEL_PEEK_IMG: Record<TunnelPet, { src: string; noseY: number; width: number; height: number }> = {
  nina: { src: ninaImg, noseY: 145 / 230, width: 320, height: 230 },
  buddy: { src: buddyImg, noseY: 155 / 255, width: 360, height: 255 },
  cookie: { src: cookieImg, noseY: 225 / 290, width: 240, height: 290 },
};
