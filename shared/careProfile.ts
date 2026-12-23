// Quanto valgono le cure e quanto in fretta scendono i bisogni per QUESTO peluche:
// il carattere scelto e i regali che ha già ricevuto, messi insieme. Usato da server e gioco.
import { GIFT_ALWAYS, type RoomGiftId } from "./roomGifts";
import { temperStats, type TemperStats, type Traits } from "./temperament";

export type CareProfile = TemperStats;

export function careProfile(traits: Traits, gifts: readonly RoomGiftId[]): CareProfile {
  const t = temperStats(traits);
  return {
    ...t,
    happinessRate: t.happinessRate * (gifts.includes("cushion") ? GIFT_ALWAYS.cushionHeartRate : 1),
    energyRate: t.energyRate * (gifts.includes("rest") ? GIFT_ALWAYS.restEnergyRate : 1),
    playTires: t.playTires * (gifts.includes("toy") ? GIFT_ALWAYS.toyTires : 1),
  };
}
