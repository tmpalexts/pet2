import { BrowserBackupPanel } from "../backup/BrowserBackupPanel";
import { GIFT_IDS, GIFT_POINTS, GIFT_PURPOSE } from "../../../../shared/roomGifts";
import { AI_PRIVACY_INFORMATIVE_VERSION, isLocalAiEndpoint } from "../../../../shared/aiPrivacy";
import { postAiJson, type AiProviderKey, type AiProviderPresetInfo, type AiStatusInfo } from "../ai/aiShared";
import { BASE_NEEDS } from "../../../../server/src/domain/needs";
import { useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { useQuery } from "@tanstack/react-query";
import RingStylePicker from "../../RingPreview";
import { SoundCredits } from "../../components/SoundCredits";
import { RoomGiftPreview } from "../bond/RoomDecor";
import { BellyPrize, GamePrizes, NextPrize, ObjectPrizes } from "../bond/PrizePath";
import { NEUTRAL_TRAITS, TEMPER_COLOR, TEMPER_ORDER, TEMPER_PRESETS, temperName, temperOf, temperSeen, type TemperId } from "../../../../shared/temperament";
import { prettyFactLabel } from "../../companionText";
import { cleanChatText } from "../chat/cleanChatText";
import type { CharacterId, Sim } from "../../engine/types";
import type { RingStyleId } from "../../rings";
import type { ProfileSummaryItem } from "../../api";
import type { PetState } from "../../../../server/src/domain/stateSchema";
import { bondGiftName, bondLevel, bondTitleIt, DAILY_BOND_MAX, type BondGiftId } from "../../../../server/src/domain/bond";

export type SettingsCharacterId = CharacterId;

export interface CharacterCardMeta {
  id: CharacterId;
  name: string;
  desc: string;
  masc: boolean;
  thumb: string;
}

export interface CharacterSummaryMeta {
  name: string;
  desc: string;
  masc: boolean;
  foodIcon: string;
  ballIcon: string;
  mischiefIcon: string;
}

const GearIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M10.3 2.6a1.7 1.7 0 0 1 3.4 0l.35 2.15a7.6 7.6 0 0 1 1.9.8l1.95-.95a1.7 1.7 0 0 1 2.4 2.4l-.95 1.95c.34.6.6 1.24.8 1.9l2.15.35a1.7 1.7 0 0 1 0 3.4l-2.15.35a7.6 7.6 0 0 1-.8 1.9l.95 1.95a1.7 1.7 0 0 1-2.4 2.4l-1.95-.95a7.6 7.6 0 0 1-1.9.8l-.35 2.15a1.7 1.7 0 0 1-3.4 0l-.35-2.15a7.6 7.6 0 0 1-1.9-.8l-1.95.95a1.7 1.7 0 0 1-2.4-2.4l.95-1.95a7.6 7.6 0 0 1-.8-1.9l-2.15-.35a1.7 1.7 0 0 1 0-3.4l2.15-.35c.2-.66.46-1.3.8-1.9L3.6 7.05a1.7 1.7 0 0 1 2.4-2.4l1.95.95c.6-.34 1.24-.6 1.9-.8l.35-2.15Z" />
    <circle cx="12" cy="12" r="3.1" fill="#33202e" opacity="0.55" />
  </svg>
);

type PendingFlag = { isPending: boolean };
type MutateFlag = { mutate: () => void; isPending: boolean };

/* ---------------- ProfilesSection ---------------- */
export interface ProfilesSectionProps {
  activeProfileId: string;
  profilesList: ProfileSummaryItem[];
  profileBusy: boolean;
  renameForId: string | null;
  renameDraft: string;
  deleteConfirmId: string | null;
  setRenameForId: Dispatch<SetStateAction<string | null>>;
  setRenameDraft: Dispatch<SetStateAction<string>>;
  setDeleteConfirmId: Dispatch<SetStateAction<string | null>>;
  switchProfileById: (id: string) => void | Promise<void>;
  deleteProfileRow: (id: string) => void | Promise<void>;
  submitRenameProfile: (id: string) => void | Promise<void>;
  addingProfile: boolean;
  setAddingProfile: Dispatch<SetStateAction<boolean>>;
  newProfileName: string;
  setNewProfileName: Dispatch<SetStateAction<string>>;
  createProfileFromForm: () => void | Promise<void>;
  profileNotice: string;
  setProfileNotice: (value: string) => void;
}

export function ProfilesSection({
  activeProfileId, profilesList, profileBusy, renameForId, renameDraft, deleteConfirmId,
  setRenameForId, setRenameDraft, setDeleteConfirmId, switchProfileById, deleteProfileRow, submitRenameProfile,
  addingProfile, setAddingProfile, newProfileName, setNewProfileName, createProfileFromForm, profileNotice, setProfileNotice,
}: ProfilesSectionProps) {
  return (
                  <section aria-label="Profili delle persone che giocano" className="mb-6 rounded-3xl bg-white p-4 shadow-sm ring-2 ring-pink-100" data-testid="profiles-section">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-[16px] font-extrabold text-[#33202e]">Persone che giocano</h3>
                      {activeProfileId && (() => {
                        const curP = profilesList.find((pr) => pr.id === activeProfileId);
                        return curP ? <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-[11px] font-extrabold text-pink-800">Tu: {curP.name}</span> : null;
                      })()}
                    </div>
                    <p className="mt-0.5 text-[12.5px] font-medium leading-snug text-[#8a6a7d]">
                      Più persone possono giocare e chattare: ognuna ha il proprio nome, la propria chat, i propri ricordi e il suo personaggio. Nessuno sovrascrive gli altri!
                    </p>
                    <div className="mt-3 flex flex-col gap-2" role="group" aria-label="Scegli, rinomina o elimina un profilo persona">
                      {profilesList.map((pr) => {
                        const isMe = activeProfileId === pr.id;
                        const isRenaming = renameForId === pr.id;
                        const isConfirmDel = deleteConfirmId === pr.id;
                        return (
                          <div key={pr.id} className={`rounded-2xl p-1.5 ${isMe ? "bg-pink-50/90 ring-1 ring-pink-200" : "bg-white"}`}>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={profileBusy}
                                aria-pressed={isMe}
                                aria-label={isMe ? `Profilo attivo di ${pr.name}` : `Passa al profilo di ${pr.name}`}
                                onClick={() => void switchProfileById(pr.id)}
                                className={`flex-1 rounded-xl px-3 py-2 text-left font-display text-[13.5px] font-extrabold transition active:scale-[0.99] disabled:opacity-50 ${isMe ? "bg-[var(--shell)] text-white shadow-sm" : "bg-pink-50 text-[#6b2f50]"}`}
                              >
                                {pr.name || "Senza nome"} {isMe ? <span className="ml-1 text-[11px] font-bold opacity-95">· in uso</span> : null}
                              </button>
                              <button
                                type="button"
                                disabled={profileBusy}
                                aria-label={`Rinomina il profilo di ${pr.name}`}
                                onClick={() => { setRenameForId(isRenaming ? null : pr.id); setRenameDraft(pr.name); setDeleteConfirmId(null); }}
                                className="rounded-xl bg-white px-2.5 py-2 text-[12px] font-bold text-[#6b2f50] ring-1 ring-pink-200 active:scale-95 disabled:opacity-50"
                              >
                                Rinomina
                              </button>
                              {profilesList.length > 1 && (
                                <button
                                  type="button"
                                  disabled={profileBusy}
                                  aria-label={isConfirmDel ? `Conferma eliminazione di ${pr.name}` : `Elimina il profilo di ${pr.name}`}
                                  onClick={() => {
                                    if (isConfirmDel) void deleteProfileRow(pr.id);
                                    else { setDeleteConfirmId(pr.id); setRenameForId(null); }
                                  }}
                                  className={`rounded-xl px-2.5 py-2 text-[12px] font-bold transition active:scale-95 disabled:opacity-50 ${isConfirmDel ? "bg-rose-600 text-white" : "bg-white text-rose-700 ring-1 ring-rose-200"}`}
                                >
                                  {isConfirmDel ? "Conferma?" : "Elimina"}
                                </button>
                              )}
                            </div>
                            {isRenaming && (
                              <form className="mt-2 flex items-center gap-2 px-1 pb-1" onSubmit={(e) => { e.preventDefault(); void submitRenameProfile(pr.id); }}>
                                <input
                                  aria-label={`Nuovo nome per il profilo di ${pr.name}`}
                                  value={renameDraft}
                                  onChange={(e) => setRenameDraft(e.target.value)}
                                  maxLength={30}
                                  className="min-w-0 flex-1 rounded-full border-2 border-pink-200 bg-white px-3 py-1.5 text-[13.5px] font-bold text-[#33202e] outline-none focus:border-[var(--shell)]"
                                />
                                <button type="submit" disabled={profileBusy || !renameDraft.trim()} className="rounded-full bg-[var(--shell)] px-3.5 py-1.5 font-display text-[12.5px] font-extrabold text-white disabled:opacity-50">Salva</button>
                              </form>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {!addingProfile ? (
                      <button type="button" onClick={() => { setAddingProfile(true); setProfileNotice(""); }} aria-label="Aggiungi una nuova persona con un profilo proprio" className="mt-3 rounded-full bg-emerald-50 px-4 py-2 font-display text-[12.5px] font-extrabold text-emerald-800 ring-1 ring-emerald-200 active:scale-95">
                        + Aggiungi una persona
                      </button>
                    ) : (
                      <form className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-pink-50/70 p-2.5" onSubmit={(e) => { e.preventDefault(); void createProfileFromForm(); }}>
                        <input
                          aria-label="Nome della nuova persona"
                          value={newProfileName}
                          onChange={(e) => { setNewProfileName(e.target.value); setProfileNotice(""); }}
                          placeholder="Nome della persona…"
                          maxLength={30}
                          className="min-w-[160px] flex-1 rounded-full border-2 border-pink-200 bg-white px-3.5 py-2 font-display text-[14px] font-bold text-[#33202e] outline-none focus:border-[var(--shell)]"
                        />
                        <button type="submit" disabled={profileBusy || !newProfileName.trim()} className="rounded-full bg-emerald-600 px-4 py-2 font-display text-[13px] font-extrabold text-white shadow active:scale-95 disabled:opacity-50">Crea profilo</button>
                        <button type="button" onClick={() => { setAddingProfile(false); setNewProfileName(""); }} className="rounded-full bg-white px-3 py-2 font-display text-[12px] font-bold text-[#6b2f50]">Annulla</button>
                      </form>
                    )}
                    {profileNotice && <p role="status" className="mt-2.5 rounded-2xl bg-emerald-50 px-3 py-2 text-[12px] font-bold text-emerald-800">{profileNotice}</p>}
                  </section>
  );
}

/* ---------------- CharacterSection (incl. card Legame sotto «La vostra storia») ---------------- */
export interface CharacterSectionProps {
  charDef: CharacterSummaryMeta;
  characterUi: CharacterId;
  characterCards: CharacterCardMeta[];
  petNamesUi: Record<CharacterId, string>;
  switchCharacter: (id: CharacterId) => void;
  petNameDrafts: Record<CharacterId, string>;
  setPetNameDrafts: Dispatch<SetStateAction<Record<CharacterId, string>>>;
  petNameErrors: Partial<Record<CharacterId, string>>;
  setPetNameErrors: Dispatch<SetStateAction<Partial<Record<CharacterId, string>>>>;
  submitPetName: (id: CharacterId) => void;
  savePetName: PendingFlag;
  resetNames: MutateFlag;
  state: PetState | null | undefined;
  confirmClearMem: boolean;
  setConfirmClearMem: (value: boolean) => void;
  clearMemory: MutateFlag;
  ringUi: boolean;
  toggleRing: (enabled: boolean) => void;
  ringStyleUi: RingStyleId;
  chooseRingStyle: (style: RingStyleId) => void;
  emotionUi: string;
  energyUi: number | null | undefined;
  petIdleImg: string;
  onUseBondGift: (gift: BondGiftId) => void;
  onTryBelly: () => void;
  specialToyActive: boolean;
  onChooseSpecialToy: (active: boolean) => void;
  /** giochi vinti prima dei premi, che restano aperti */
  keptGames: readonly string[];
  loanGame: string | null;
  /** in questa stanza i cuscini a terra ci sono */
  cushions: boolean;
}

export function CharacterSection({
  charDef, characterUi, characterCards, petNamesUi, switchCharacter,
  petNameDrafts, setPetNameDrafts, petNameErrors, setPetNameErrors, submitPetName, savePetName, resetNames,
  state, confirmClearMem, setConfirmClearMem, clearMemory, ringUi, toggleRing, ringStyleUi, chooseRingStyle,
  emotionUi, energyUi, petIdleImg, onUseBondGift, onTryBelly, specialToyActive, onChooseSpecialToy, keptGames, loanGame, cushions, children,
}: CharacterSectionProps & { /** il carattere: subito sotto al personaggio */ children?: ReactNode }) {
  const petLabel = petNamesUi[characterUi] || charDef.name;
  return (
    <div>
                    <h3 className="font-display text-[16px] font-extrabold text-[#33202e]">Personaggio</h3>
                    <p className="mt-0.5 text-[13px] font-medium text-[#8a6a7d]">Scegli il tuo compagno di giochi per questo profilo: le tue statistiche e i nomi che hai dato restano salvati sul tuo profilo.</p>
                    <div className="mt-3 grid grid-cols-3 gap-2.5" role="group" aria-label="Scegli il personaggio">
                      {(characterCards).map((baseDef) => {
                        const def = { ...baseDef, name: petNamesUi[baseDef.id] };
                        const active = characterUi === def.id;
                        return (
                          <button key={def.id} type="button" onClick={() => switchCharacter(def.id)}
                            aria-pressed={active}
                            aria-label={active ? `${def.name} è il personaggio attivo` : `Gioca con ${def.name}`}
                            className={`flex flex-col items-center gap-1 rounded-3xl bg-white px-3 py-3 shadow-sm transition active:scale-95 ${active ? "ring-4 ring-[var(--shell)]" : "ring-1 ring-[var(--border)]"}`}>
                            <img src={def.thumb} alt="" draggable={false} className="h-16 w-auto object-contain" />
                            <span className="font-display text-[15px] font-extrabold leading-none text-[#33202e]">{def.name}</span>
                            <span className="text-center text-[11px] font-medium leading-tight text-[#8a6a7d]">{def.desc}</span>
                            <span className={`mt-1 rounded-full px-3 py-1 font-display text-[12px] font-extrabold ${active ? "bg-[var(--shell)] text-white" : "bg-black/8 text-[#7c4a63]"}`}>
                              {active ? "In gioco ✓" : "Gioca con " + (def.masc ? "lui" : "lei")}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {children}

                    <h3 className="mt-7 font-display text-[16px] font-extrabold text-[#33202e]">Nomi dei personaggi</h3>
                    <p className="mt-0.5 text-[13px] font-medium text-[#8a6a7d]">Rinomina chi vuoi: il nuovo nome viene usato ovunque, in selettore, saluti, nuvolette, chip e chat.</p>
                    <div className="mt-3 space-y-3">
                      {(characterCards).map((baseDef) => (
                        <form key={baseDef.id} className="flex items-center gap-2.5 rounded-3xl bg-white p-3 shadow-sm"
                          onSubmit={(e) => { e.preventDefault(); submitPetName(baseDef.id); }}>
                          <img src={baseDef.thumb} alt="" draggable={false} className="h-12 w-12 shrink-0 object-contain" />
                          <div className="min-w-0 flex-1">
                            <label htmlFor={`pet-name-${baseDef.id}`} className="font-display text-[13px] font-extrabold text-[#33202e]">
                              {baseDef.id === "nina" ? "Gattina" : baseDef.id === "buddy" ? "Cagnolino" : "Coniglietto"} · ora si chiama {petNamesUi[baseDef.id]}
                            </label>
                            <input id={`pet-name-${baseDef.id}`} value={petNameDrafts[baseDef.id]}
                              onChange={(e) => { setPetNameDrafts((d) => ({ ...d, [baseDef.id]: e.target.value })); setPetNameErrors((er) => ({ ...er, [baseDef.id]: "" })); }}
                              placeholder={`Nome ${baseDef.masc ? "del" : "della"} ${baseDef.id === "nina" ? "gattina" : baseDef.id === "buddy" ? "cagnolino" : "coniglietto"}…`}
                              name="name" autoComplete="off"
                              aria-label={`Nuovo nome per ${petNamesUi[baseDef.id]}`}
                              className="mt-1 w-full rounded-full border-2 border-[var(--border)] bg-white px-4 py-2 font-display text-[16px] font-bold text-[#33202e] outline-none focus:border-[var(--shell)]" />
                            {petNameErrors[baseDef.id] && <p role="alert" className="mt-1 text-[12.5px] font-semibold text-rose-600">{petNameErrors[baseDef.id]}</p>}
                          </div>
                          <button type="submit" disabled={savePetName.isPending}
                            aria-label={`Salva il nome di ${petNamesUi[baseDef.id]}`}
                            className="shrink-0 rounded-full bg-[var(--shell)] px-4 py-2.5 font-display text-[14px] font-extrabold text-white shadow active:scale-95 disabled:opacity-60">Salva</button>
                        </form>
                      ))}
                    </div>
                    <button type="button" onClick={() => resetNames.mutate()} disabled={resetNames.isPending}
                      aria-label="Ripristina i nomi originali Nina, Buddy e Cookie"
                      className="mt-3 rounded-full bg-black/10 px-4 py-2 font-display text-[13.5px] font-extrabold text-[#33202e] active:scale-95 disabled:opacity-60">
                      Ripristina nomi originali (Nina, Buddy, Cookie)
                    </button>

                    <section aria-label={`I ricordi di ${charDef.name}`} className="mt-7 rounded-3xl bg-white p-4 shadow-sm ring-2 ring-pink-100">
                      <h3 className="font-display text-[16px] font-extrabold text-[#33202e]">I ricordi di {charDef.name}</h3>
                      <p className="mt-0.5 text-[13px] font-medium leading-snug text-[#8a6a7d]">
                        {state?.brain
                          ? `Siete insieme da ${state.dayTogether} ${state.dayTogether === 1 ? "giorno" : "giorni"}. Ecco le cose di te che custodisce con cura:`
                          : `Sta cominciando adesso a conoscerti, un po' di più ogni giorno.`}
                      </p>
                      {state?.brain && state.brain.facts.length > 0 ? (
                        <ul className="mt-2.5 space-y-1.5" aria-label="Cose che ricorda di te">
                          {state.brain.facts.slice(-24).map((fact, i) => (
                            <li key={`${i}-${fact.slice(0, 12)}`} className="rounded-2xl bg-[#fff5fa] px-3.5 py-2 text-[13.5px] font-semibold text-[#5c3650] ring-1 ring-pink-100">💗 {prettyFactLabel(fact)}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 rounded-2xl bg-[#fff5fa] px-3.5 py-2 text-[13px] font-medium text-[#8a6a7d]">
                          Racconta qualcosa di te in chat, anche piccolo (per esempio un colore, un cibo o che cosa ami fare): {charDef.name} imparerà a conoscerti.
                        </p>
                      )}
                      {state && (
                        <p className="mt-2.5 text-[12px] font-medium text-[#8a6a7d]">
                          La vostra storia: {state.meals} {state.meals === 1 ? "pappa" : "pappe"} · {state.cuddles} {state.cuddles === 1 ? "coccola" : "coccole"} · {state.plays} {state.plays === 1 ? "gioco" : "giochi"} · {state.sleeps} {state.sleeps === 1 ? "nanna" : "nanne"}.
                        </p>
                      )}
      <div data-testid="bond-card" className="mt-4 rounded-2xl bg-gradient-to-b from-[#fff5fa] to-[#fffaf5] p-3.5 ring-1 ring-pink-200/90">
      {(() => {
      const bEntry = state?.bond?.[characterUi] ?? { points: 0, best: 0, owed: null, dayFull: false, unlockedIds: [] as BondGiftId[] };
      const pts = Math.max(0, Math.round(bEntry.points || 0));
      const unlocked = (bEntry.unlockedIds || []) as BondGiftId[];
      const lvl = bondLevel(pts);
      return (
      <>
      <div className="flex flex-wrap items-center justify-between gap-2">
      <h4 className="font-display text-[15px] font-extrabold text-[#5c3650]">Amicizia con {petLabel}</h4>
      <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-[11px] font-extrabold text-pink-900">
      Livello {lvl} · {bondTitleIt(lvl)}
      </span>
      </div>
      <div className="mt-1.5 flex items-center gap-1 text-[18px] leading-none" aria-label={`${lvl} cuori su 4 di Amicizia`}>
      {[1, 2, 3, 4].map((n) => (
      <span key={n} aria-hidden="true" style={{ color: n <= lvl ? "#ec4899" : "#e6d5de" }}>♥</span>
      ))}
      <span className="ml-2 text-[12.5px] font-bold text-[#7c4a63]">{pts} punti di Legame</span>
      </div>
      <div className="mt-2"><NextPrize pet={characterUi} points={bEntry.points || 0} best={bEntry.best} won={keptGames} full={bEntry.dayFull} /></div>
      <p className="mt-1.5 text-[12px] font-medium leading-snug text-[#8a6a7d]">I punti arrivano giocando, con la pappa, le coccole e i desideri. Restano anche se cancelli la memoria. Se {petLabel} si ammala, la pastiglia è gratuita e non toglie punti. I premi già aperti restano tuoi. Ogni giorno se ne possono fare fino a {DAILY_BOND_MAX}.</p>
      <h5 className="mt-3 font-display text-[13px] font-extrabold text-[#5c3650]">Giochi</h5>
      <p className="mt-0.5 text-[12px] font-medium leading-snug text-[#8a6a7d]">Si parte con la pallina. Ogni giorno puoi provare un gioco chiuso, a scelta: tocca «Gioca» e poi il suo lucchetto.</p>
      <GamePrizes pet={characterUi} points={bEntry.best} won={keptGames} loan={loanGame} />
      <h5 className="mt-3 font-display text-[13px] font-extrabold text-[#5c3650]">Regali per la stanza</h5>
      <ul className="mt-2.5 space-y-2" aria-label="Regali dell'Amicizia">
      {GIFT_IDS.map((gift) => {
      const isOpen = unlocked.includes(gift);
      const limit = GIFT_POINTS[gift];
      return (
      <li key={gift} data-testid={`bond-gift-row-${gift}`} data-unlocked={isOpen ? "true" : "false"} className={`flex items-center gap-2.5 rounded-2xl p-2 ${isOpen ? "bg-white ring-1 ring-pink-100" : "bg-white/60 opacity-90"}`}>
      <div className="pointer-events-none flex h-[52px] w-[68px] shrink-0 items-center justify-center overflow-visible" aria-hidden="true">
      <div style={{ transform: "scale(0.58)", transformOrigin: "center center", flexShrink: 0 }}>
      <RoomGiftPreview gift={gift} character={characterUi} />
      </div>
      </div>
      <div className="min-w-0 flex-1">
      <p className="font-display text-[12.5px] font-extrabold leading-tight text-[#43253a]">{bondGiftName(gift)}</p>
      <p className="mt-0.5 text-[11px] font-semibold text-[#8a6a7d]">{isOpen ? "Sbloccato!" : `${pts} / ${limit} punti`}</p>
      <p className="mt-0.5 text-[12px] font-medium leading-snug text-[#5c3650]">{GIFT_PURPOSE[gift].does}</p>
      {isOpen && (
      gift === "toy" ? (
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
      <button
      type="button"
      data-testid="bond-toy-choose-btn"
      aria-pressed={specialToyActive}
      aria-label="Gioca con l'aspetto del giocattolo speciale"
      onClick={() => onChooseSpecialToy(true)}
      className={`min-h-11 rounded-full px-3.5 font-display text-[12px] font-extrabold transition active:scale-95 ${specialToyActive ? "bg-emerald-600 text-white" : "bg-pink-100 text-pink-900"}`}
      >
      {specialToyActive ? "In uso" : "Usa quello speciale"}
      </button>
      {specialToyActive && (
      <button
      type="button"
      data-testid="bond-toy-default-btn"
      onClick={() => onChooseSpecialToy(false)}
      className="min-h-11 rounded-full bg-black/8 px-3.5 font-display text-[12px] font-bold text-[#5c3650] active:scale-95"
      >
      Quello classico
      </button>
      )}
      </div>
      ) : (
      <button
      type="button"
      data-testid={`bond-use-${gift}`}
      aria-label={`${GIFT_PURPOSE[gift].action}: ${bondGiftName(gift)}`}
      onClick={() => onUseBondGift(gift)}
      className="mt-1.5 min-h-11 rounded-full bg-pink-100 px-4 font-display text-[12px] font-extrabold text-pink-900 transition active:scale-95"
      >
      {GIFT_PURPOSE[gift].action}
      </button>
      )
      )}
      </div>
      </li>
      );
      })}
      </ul>
      <h5 className="mt-3 font-display text-[13px] font-extrabold text-[#5c3650]">Coccole speciali</h5>
      <BellyPrize pet={characterUi} petName={petLabel} points={bEntry.best} onTry={onTryBelly} />
      <h5 className="mt-3 font-display text-[13px] font-extrabold text-[#5c3650]">Oggetti da toccare</h5>
      <ObjectPrizes cushions={cushions} />
      </>
      );
      })()}
      </div>

                      {!confirmClearMem ? (
                        <button type="button" onClick={() => setConfirmClearMem(true)} disabled={clearMemory.isPending}
                          aria-label="Cancella la memoria dei personaggi"
                          className="mt-3 rounded-full bg-rose-50 px-4 py-2 font-display text-[13px] font-extrabold text-rose-700 ring-1 ring-rose-200 active:scale-95 disabled:opacity-60">
                          Cancella memoria
                        </button>
                      ) : (
                        <div className="mt-3 rounded-2xl bg-rose-50 p-3 ring-1 ring-rose-200" data-testid="clear-memory-confirm-box">
                          <p className="text-[12.5px] font-bold leading-snug text-rose-800">
                            Vuoi davvero che {charDef.name} dimentichi i ricordi di te e i vecchi messaggi della chat? Il tuo nome e il profilo restano. (Potrai sempre raccontargli di nuovo tutto con calma!)
                          </p>
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            <button type="button" data-testid="confirm-clear-memory-yes" onClick={() => clearMemory.mutate()} disabled={clearMemory.isPending}
                              className="rounded-full bg-rose-600 px-4 py-2 font-display text-[12.5px] font-extrabold text-white shadow-sm active:scale-95 disabled:opacity-50">
                              {clearMemory.isPending ? "Sto cancellando…" : "Sì, cancella i ricordi"}
                            </button>
                            <button type="button" data-testid="confirm-clear-memory-no" onClick={() => setConfirmClearMem(false)}
                              className="rounded-full bg-white px-4 py-2 font-display text-[12.5px] font-extrabold text-[#5c3650] ring-1 ring-pink-200 active:scale-95">
                              No, tienili pure
                            </button>
                          </div>
                        </div>
                      )}
                    </section>

                    <div className="mt-5 rounded-3xl bg-white p-4 shadow-sm">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-display text-[15px] font-extrabold text-[#33202e]">Cerchio emozione</p>
                          <p className="text-[12.5px] font-medium text-[#8a6a7d]">
                            L'anello colorato e il piccolo distintivo attorno a {charDef.name}. Quando è spento non compare nessun cerchietto sul peluche: l'umore resta leggibile nelle barre e nell'emozione in alto.
                          </p>
                        </div>
                        <button type="button" onClick={() => toggleRing(!ringUi)} aria-pressed={ringUi}
                          aria-label={ringUi ? "Disattiva il cerchio emozione" : "Attiva il cerchio emozione"}
                          className={`shrink-0 rounded-full px-5 py-2.5 font-display text-[14px] font-extrabold text-white shadow active:scale-95 ${ringUi ? "bg-emerald-500" : "bg-black/35"}`}>
                          {ringUi ? "Attivo" : "Spento"}
                        </button>
                      </div>
                      <RingStylePicker
                        value={ringStyleUi}
                        onChange={chooseRingStyle}
                        petImgSrc={petIdleImg}
                        emotion={emotionUi}
                        satiety={state?.satiety ?? BASE_NEEDS.satiety}
                        happiness={state?.happiness ?? BASE_NEEDS.happiness}
                        energy={energyUi ?? state?.energy ?? BASE_NEEDS.energy}
                        foodIcon={charDef.foodIcon}
                        petName={charDef.name}
                      />
                    </div>
    </div>
  );
}

/* ---------------- TraitsSection ---------------- */
export interface TraitsSectionProps {
  charDef: CharacterSummaryMeta;
  characterUi: CharacterId;
  draftTraits: Sim["traits"];
  setDraftTraits: (traits: Sim["traits"]) => void;
  draftSize: number;
  setDraftSize: (size: number) => void;
  queueSaveCharacter: (traits: Sim["traits"], size: number) => void;
  nameDraft: string;
  setNameDraft: (value: string) => void;
  setNameError: (value: string) => void;
  nameError: string;
  submitName: () => void;
  saveName: PendingFlag;
}

export function TraitsSection({
  charDef, characterUi, draftTraits, setDraftTraits, draftSize, setDraftSize, queueSaveCharacter,
  nameDraft, setNameDraft, setNameError, nameError, submitName, saveName,
}: TraitsSectionProps) {
  const temper = temperOf(draftTraits).id;
  return (
    <div>
                    <h3 className="mt-7 font-display text-[16px] font-extrabold text-[#33202e]">Carattere</h3>
                    <p className="mt-0.5 text-[13px] font-medium text-[#8a6a7d]">Cambia quello che fa da {charDef.masc ? "solo" : "sola"}, dove si mette, che cosa dice, quante coccole vuole e come cambiano le barre. Quando chiudi le impostazioni te lo fa vedere subito.</p>
                    <div className="mt-3 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2" role="group" aria-label="Scegli il carattere">
                      {([...TEMPER_ORDER, "equilibrata"] as TemperId[]).map((id) => {
                        const on = temper === id;
                        const traits = id === "equilibrata" ? { ...NEUTRAL_TRAITS } : { ...TEMPER_PRESETS[id] };
                        return (
                          <button key={id} type="button" data-testid={`temper-${id}`} aria-pressed={on}
                            onClick={() => { setDraftTraits(traits); queueSaveCharacter(traits, draftSize); }}
                            className={`rounded-2xl px-3.5 py-2.5 text-left transition active:scale-[0.98] ${on ? "bg-[#fff1f6] ring-2 ring-[#db2777]" : "bg-white ring-1 ring-pink-200"}`}>
                            <span className="flex items-center gap-2 font-display text-[15px] font-extrabold text-[#33202e]">
                              <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: TEMPER_COLOR[id] }} aria-hidden="true" />
                              {temperName(id, characterUi)}
                              {on && <span className="ml-auto rounded-full bg-[#a3195b] px-2 py-0.5 text-[11px] text-white">Adesso</span>}
                            </span>
                            <span className="mt-0.5 block text-[12.5px] font-medium leading-snug text-[#5c3650]">{temperSeen(id, characterUi)}</span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-5 text-[13px] font-medium leading-snug text-[#8a6a7d]">Oppure regola i singoli tratti: comanda quello che spicca di più sugli altri. Si salvano da soli.</p>
                    <div className="mt-4 space-y-4">
                      {([
                        ["coccolona", `💗 Affettuos${charDef.masc ? "o" : "a"}`, characterUi === "cookie" ? "Testatine, fusa dolci e flop vicino a te" : charDef.masc ? "Testate, scodinzolii e richieste di coccole" : "Testate, fusa e richieste di coccole"],
                        ["curiosa", `🔎 Curios${charDef.masc ? "o" : "a"}`, "Esplorazioni e nascondino"],
                        ["dispettosa", characterUi === "buddy" ? `${charDef.mischiefIcon} Rosicchione` : `${charDef.mischiefIcon} Dispettos${charDef.masc ? "o" : "a"}`, characterUi === "cookie" ? "Dispetti, carota-gioco rubata, agguati" : characterUi === "buddy" ? "Quanto spesso si mette a rosicchiare l'osso o la pantofola" : "Dispetti, gomitolo rubato, agguati"],
                        ["arrabbiata", `💢 Arrabbiat${charDef.masc ? "o" : "a"} / irritabile`, characterUi === "cookie" ? "Si scoccia prima e batte la zampa (thump)" : charDef.masc ? "Si scoccia prima e ringhia" : "Si scoccia prima e soffia"],
                        ["giocosa", `${charDef.ballIcon} Giocos${charDef.masc ? "o" : "a"}`, "Zoomies e voglia di giocare"],
                        ["pigra", `💤 Pigr${charDef.masc ? "o" : "a"}`, characterUi === "cookie" ? "Flop, riposini e nanna accucciata" : charDef.masc ? "Accucciate, riposini e nanna" : "Pagnotte, riposini e nanna"],
                      ] as [keyof Sim["traits"], string, string][]).map(([key, label, hintText]) => (
                        <div key={key}>
                          <div className="flex items-baseline justify-between gap-2">
                            <label htmlFor={`trait-${key}`} className="font-display text-[15px] font-extrabold text-[#33202e]">{label}</label>
                            <span className="rounded-full bg-black/8 px-2 py-0.5 text-[12.5px] font-extrabold tabular-nums text-[#7c4a63]">{Math.round(draftTraits[key])}</span>
                          </div>
                          <p className="text-[12px] font-medium text-[#8a6a7d]">{hintText}</p>
                          <input id={`trait-${key}`} type="range" min={0} max={100} step={1} value={draftTraits[key]}
                            aria-label={`${label}: ${Math.round(draftTraits[key])} su 100`}
                            onChange={(e) => {
                              const next = { ...draftTraits, [key]: Number(e.target.value) };
                              setDraftTraits(next);
                              queueSaveCharacter(next, draftSize);
                            }}
                            className="mt-1 w-full accent-[#ec4899]" />
                        </div>
                      ))}
                    </div>

                    <h3 className="mt-7 font-display text-[16px] font-extrabold text-[#33202e]">Dimensione di {charDef.name}</h3>
                    <div className="mt-1 flex items-baseline justify-between">
                      <label htmlFor="nina-size" className="text-[13px] font-medium text-[#8a6a7d]">Più piccolo o più grande sul monitor</label>
                      <span className="rounded-full bg-black/8 px-2 py-0.5 text-[12.5px] font-extrabold tabular-nums text-[#7c4a63]">{Math.round(draftSize * 100)}%</span>
                    </div>
                    <input id="nina-size" type="range" min={70} max={135} step={1} value={Math.round(draftSize * 100)}
                      aria-label={`Dimensione di ${charDef.name}: ${Math.round(draftSize * 100)} per cento`}
                      onChange={(e) => { const v = Number(e.target.value) / 100; setDraftSize(v); queueSaveCharacter(draftTraits, v); }}
                      className="mt-1 w-full accent-[#ec4899]" />

                    <h3 className="mt-7 font-display text-[16px] font-extrabold text-[#33202e]">Come deve chiamarti</h3>
                    <p className="mt-0.5 text-[13px] font-medium text-[#8a6a7d]">Il nome con cui {charDef.name} ti chiama quando giocate insieme e si scrivono messaggi.</p>
                    <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); submitName(); }}>
                      <label className="flex-1">
                        <span className="sr-only">Il nome con cui {charDef.name} deve chiamarti</span>
                        <input value={nameDraft} onChange={(e) => { setNameDraft(e.target.value); setNameError(""); }}
                          placeholder="Il tuo nome…" name="name" autoComplete="given-name"
                          className="w-full rounded-full border-2 border-[var(--border)] bg-white px-4 py-2.5 font-display text-[16px] font-bold text-[#33202e] outline-none focus:border-[var(--shell)]" />
                      </label>
                      <button type="submit" disabled={saveName.isPending} className="rounded-full bg-[var(--shell)] px-5 py-2.5 font-display text-[15px] font-extrabold text-white shadow active:scale-95 disabled:opacity-60">Salva</button>
                    </form>
                    {nameError && <p role="alert" className="mt-2 text-[13px] font-semibold text-rose-600">{nameError}</p>}
    </div>
  );
}

/* ---------------- AiSection (default: AI gratuita online, con avviso chiaro e ripiego offline) ---------------- */
function providerShortName(p: string): string {
  if (p === "free") return "AI online gratis";
  if (p === "ollama") return "Ollama (sul PC)";
  if (p === "gemini") return "Google Gemini";
  if (p === "groq") return "Groq";
  if (p === "custom") return "AI compatibile OpenAI";
  return "Motore offline";
}

const AI_OFFLINE_TAGLINE = "AI del peluche, funziona subito senza internet";
const OLLAMA_HONEST_TAGLINE = "AI più avanzata sul tuo computer (Ollama, non invia messaggi su internet)";
const AI_PRESET_ORDER: readonly AiProviderKey[] = ["free", "offline", "ollama", "gemini", "groq", "custom"];

function externalConsentRequired(provider: AiProviderKey, baseUrl: string): boolean {
  return provider !== "offline" && !isLocalAiEndpoint(provider, baseUrl);
}

/** Preset di riserva (allineati a `AI_PRESETS` del server): prima l'AI gratuita predefinita, poi l'offline. */
const FALLBACK_AI_PRESETS: AiProviderPresetInfo[] = [
  {
    id: "offline", label: "Motore offline integrato (senza Internet)", shortLabel: "Motore offline",
    baseUrl: "", defaultModel: "Motore Nina/Buddy/Cookie integrato", modelSuggestions: [], needsKey: false,
    keyHint: "Nessuna chiave, nessun account e nessuna connessione Internet: funziona subito qui sul computer.",
    hint: AI_OFFLINE_TAGLINE + ". Risponde sul tuo computer con la personalità del peluche e i ricordi salvati.",
  },
  {
    id: "ollama", label: "Ollama sul tuo PC (AI più avanzata, in locale)", shortLabel: "Ollama (PC)",
    baseUrl: "http://127.0.0.1:11434/v1", defaultModel: "llama3.2",
    modelSuggestions: ["llama3.2", "llama3.2:3b", "qwen2.5:3b", "phi3.5"], needsKey: false,
    keyHint: "Nessuna API key necessaria. Installa Ollama da ollama.com, poi nel Terminale esegui: ollama pull llama3.2 (una volta sola, scarica il modello sul PC).",
    keyUrl: "https://ollama.com",
    hint: OLLAMA_HONEST_TAGLINE + ": chatti con un modello che gira sulla CPU/GPU del tuo PC, senza inviare niente a server esterni. Se Ollama non è avviato, il peluche continua comunque a rispondere col motore offline integrato.",
  },
  {
    id: "free", label: "AI online gratis (predefinita, usa Internet)", shortLabel: "AI gratis online",
    baseUrl: "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1", defaultModel: "Rotazione automatica gratuita",
    modelSuggestions: [], needsKey: false,
    keyHint: "Nessuna chiave, nessun account, nessuna carta: ma richiede Internet e i messaggi della chat vengono inviati su Internet.",
    hint: "La scelta predefinita: nessuna chiave e nessun account. Con il consenso di un adulto, solo il messaggio corrente minimizzato e il contesto minimo di gioco vanno ai servizi gratuiti online: prima OVHcloud (Europa), poi Kilo Gateway. Nome, ID, ricordi e storico restano sul dispositivo. Se non c'è Internet o i servizi sono occupati risponde il cervello offline sul PC.",
  },
  {
    id: "gemini", label: "Google Gemini (usa Internet)", shortLabel: "Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", defaultModel: "gemini-3.5-flash-lite",
    modelSuggestions: ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.1-flash-lite"], needsKey: true,
    keyHint: "Chiave gratuita su Google AI Studio (basta un account Google, senza carta di credito sul piano gratuito). Invia i messaggi ai server di Google.",
    keyUrl: "https://aistudio.google.com/app/apikey",
    hint: "Usa i server di Google su Internet: i messaggi scritti nella chat vengono inviati a Google. Se non risponde, risponde il cervello offline integrato sul PC.",
  },
  {
    id: "groq", label: "Groq (usa Internet)", shortLabel: "Groq",
    baseUrl: "https://api.groq.com/openai/v1", defaultModel: "openai/gpt-oss-20b",
    modelSuggestions: ["openai/gpt-oss-20b", "openai/gpt-oss-120b", "qwen/qwen3.8-27b"], needsKey: true,
    keyHint: "Chiave gratuita da console.groq.com (piano Free). Invia i messaggi ai server di Groq su Internet.",
    keyUrl: "https://console.groq.com/keys",
    hint: "Risposte molto veloci dai server di Groq su Internet: i messaggi della chat vengono inviati su Internet. Se non risponde, risponde il cervello offline integrato.",
  },
  {
    id: "custom", label: "Endpoint personalizzato (avanzato)", shortLabel: "Personalizzato",
    baseUrl: "http://127.0.0.1:11434/v1", defaultModel: "llama3.2", modelSuggestions: [], needsKey: false,
    keyHint: "Base URL del servizio (protocollo OpenAI /chat/completions): se punti a un indirizzo Internet i messaggi andranno su Internet.",
    hint: "Per adulti smanettoni: qualsiasi servizio compatibile con OpenAI Chat Completions. Può puntare al computer di casa (es. 127.0.0.1) oppure a un server remoto — controlla sempre dove mandi i messaggi.",
  },
];

/** Dove finiscono scelta e chiave: un file privato sul PC, oppure il browser nella demo online. */
const SAVED_WHERE = __NINA_DEMO__ ? "in questo browser" : "sul PC";

function DemoSection() {
  return (
    <section data-testid="demo-panel" aria-label="Demo online" className="mt-5 rounded-3xl border-2 border-emerald-100 bg-white p-4 shadow-sm">
      <h3 className="font-display text-[17px] font-extrabold text-[#33202e]">Questa è la demo online</h3>
      <p className="mt-0.5 text-[12.5px] font-medium leading-snug text-[#6c4b5f]">
        Nomi, ricordi e progressi restano salvati solo in questo browser, e si perdono se cancelli i dati del sito.
      </p>
      <BrowserBackupPanel />
    </section>
  );
}

export function AiSection() {
  const aiStatusQuery = useQuery({
    queryKey: ["ai-status"],
    queryFn: async (): Promise<AiStatusInfo> => {
      const res = await fetch("/api/ai-status", { cache: "no-store", headers: { "x-nina-client": "1" } });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return (await res.json()) as AiStatusInfo;
    },
  });
  const aiStatus = aiStatusQuery.data;
  const aiUpdatedAt = aiStatus?.updatedAt ?? 0;

  const [aiProviderDraft, setAiProviderDraft] = useState<AiProviderKey>("free");
  const [aiModelDraft, setAiModelDraft] = useState("");
  const [aiBaseUrlDraft, setAiBaseUrlDraft] = useState("");
  const [aiKeyDraft, setAiKeyDraft] = useState("");
  const [aiModelsList, setAiModelsList] = useState<string[]>([]);
  const [aiFeedback, setAiFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const [aiBusy, setAiBusy] = useState<"" | "save" | "test" | "models">("");
  const [aiConsentChecked, setAiConsentChecked] = useState(false);

  useEffect(() => {
    if (!aiStatus) return;
    setAiProviderDraft(aiStatus.provider || "free");
    setAiModelDraft(aiStatus.model || "");
    setAiBaseUrlDraft(aiStatus.baseUrl || "");
    setAiKeyDraft("");
    setAiConsentChecked(false);
  }, [aiUpdatedAt, aiStatus?.provider]); // eslint-disable-line react-hooks/exhaustive-deps

  const chooseAiProviderPreset = (p: AiProviderPresetInfo) => {
    setAiProviderDraft(p.id);
    setAiModelDraft(p.defaultModel);
    setAiBaseUrlDraft(p.baseUrl);
    setAiKeyDraft("");
    setAiModelsList([]);
    setAiFeedback(null);
    setAiConsentChecked(false);
  };

  const configuredBaseUrlFor = (provider: AiProviderKey): string => {
    if (provider === aiProviderDraft && aiBaseUrlDraft.trim()) return aiBaseUrlDraft.trim();
    return aiStatus?.providers.find((p) => p.id === provider)?.baseUrl ||
      FALLBACK_AI_PRESETS.find((p) => p.id === provider)?.baseUrl || "";
  };
  const consentNeededFor = (provider: AiProviderKey, baseUrl: string): boolean =>
    externalConsentRequired(provider, baseUrl) &&
    (provider !== aiStatus?.provider || baseUrl !== aiStatus?.baseUrl || !aiStatus?.externalAuthorized);

  const saveAiSettings = async (override?: Record<string, unknown>) => {
    if (aiBusy) return;
    const targetProvider = (override?.provider !== undefined
      ? String(override.provider)
      : override?.clearKey
        ? aiStatus?.provider ?? "free"
        : aiProviderDraft) as AiProviderKey;
    const targetBaseUrl = configuredBaseUrlFor(targetProvider);
    const needsConsent = !override?.clearKey && consentNeededFor(targetProvider, targetBaseUrl);
    if (needsConsent && !aiConsentChecked) {
      setAiFeedback({ ok: false, text: "Prima leggi l'informativa, conferma di essere un adulto e dai il consenso per usare questo servizio su Internet." });
      return;
    }
    setAiBusy("save");
    setAiFeedback(null);
    try {
      const baseBody: Record<string, unknown> = aiProviderDraft === "offline"
        ? { provider: "offline" }
        : aiProviderDraft === "free"
          ? { provider: "free", apiKey: "" }
          : {
              provider: aiProviderDraft,
              model: aiModelDraft.trim(),
              baseUrl: aiBaseUrlDraft.trim(),
              ...(aiKeyDraft.trim() ? { apiKey: aiKeyDraft.trim() } : {}),
            };
      const body: Record<string, unknown> = override ?? {
        ...baseBody,
        ...(needsConsent ? {
          privacy: {
            action: "grant",
            provider: aiProviderDraft,
            baseUrl: targetBaseUrl,
            informativeVersion: AI_PRIVACY_INFORMATIVE_VERSION,
            parentalConfirmation: true,
          },
        } : {}),
      };
      const r = await postAiJson("/api/ai-settings", body);
      if (!r.ok || r.data.ok === false) {
        setAiFeedback({ ok: false, text: String(r.data.message || "Impostazioni AI non salvate. Riprova.") });
      } else {
        const warn = typeof r.data.warning === "string" ? ` (${r.data.warning})` : "";
        setAiFeedback({
          ok: !warn,
          text: aiProviderDraft === "offline" && !override
            ? "Salvato: la chat usa il motore offline integrato, senza internet e senza chiavi."
            : aiProviderDraft === "free" && !override
            ? "Salvato con il tuo consenso: la chat prova i modelli online gratuiti (usa Internet). Se in quel momento non rispondono, risponde il motore offline."
            : override && override.clearKey
              ? `Chiave API cancellata: non è più salvata ${SAVED_WHERE}.`
              : `Impostazioni AI salvate ${SAVED_WHERE}.${warn}`,
        });
        setAiKeyDraft("");
        await aiStatusQuery.refetch();
      }
    } catch {
      setAiFeedback({ ok: false, text: "Non riesco a salvare le impostazioni AI. Riprova." });
    } finally {
      setAiBusy("");
    }
  };

  const testAiConnection = async () => {
    if (aiBusy) return;
    if (consentNeededFor(aiProviderDraft, configuredBaseUrlFor(aiProviderDraft))) {
      setAiFeedback({ ok: false, text: "Salva prima il consenso nell'area AI: la prova non può inviare dati senza autorizzazione." });
      return;
    }
    setAiBusy("test");
    setAiFeedback(null);
    try {
      const r = await postAiJson("/api/ai-test", {
        provider: aiProviderDraft,
        model: aiModelDraft.trim(),
        baseUrl: aiBaseUrlDraft.trim(),
        ...(aiKeyDraft.trim() ? { apiKey: aiKeyDraft.trim() } : {}),
      });
      setAiFeedback({
        ok: Boolean(r.data.ok),
        text: cleanChatText(String(r.data.message || (r.data.ok ? "Connessione riuscita." : "Connessione non riuscita."))),
      });
    } catch {
      setAiFeedback({ ok: false, text: "Prova non riuscita. Riprova tra poco." });
    } finally {
      setAiBusy("");
    }
  };

  const fetchAiModels = async () => {
    if (aiBusy) return;
    if (consentNeededFor(aiProviderDraft, configuredBaseUrlFor(aiProviderDraft))) {
      setAiFeedback({ ok: false, text: "Salva prima il consenso: l'elenco modelli non può essere richiesto a un servizio non autorizzato." });
      return;
    }
    setAiBusy("models");
    setAiFeedback(null);
    try {
      const r = await postAiJson("/api/ai-models", {
        provider: aiProviderDraft,
        baseUrl: aiBaseUrlDraft.trim(),
        ...(aiKeyDraft.trim() ? { apiKey: aiKeyDraft.trim() } : {}),
      });
      if (r.data.ok && Array.isArray(r.data.models)) {
        const list = (r.data.models as unknown[]).map((m) => String(m)).filter(Boolean);
        setAiModelsList(list.slice(0, 40));
        setAiFeedback({ ok: true, text: `Trovati ${list.length} modelli disponibili per questa chiave: toccane uno per sceglierlo.` });
      } else {
        setAiModelsList([]);
        setAiFeedback({ ok: false, text: cleanChatText(String(r.data.message || "Elenco modelli non disponibile: puoi scrivere il nome a mano.")) });
      }
    } catch {
      setAiFeedback({ ok: false, text: "Non riesco a leggere i modelli dal provider: puoi comunque scriverlo a mano." });
    } finally {
      setAiBusy("");
    }
  };

  const revokeAiConsent = async () => {
    if (aiBusy || !aiStatus) return;
    setAiBusy("save");
    setAiFeedback(null);
    try {
      const r = await postAiJson("/api/ai-settings", {
        provider: aiStatus.provider,
        privacy: { action: "revoke" },
      });
      if (!r.ok || r.data.ok === false) throw new Error("revoca non riuscita");
      setAiFeedback({ ok: true, text: "Consenso revocato. D'ora in poi le richieste successive usano il motore locale." });
      await aiStatusQuery.refetch();
    } catch {
      setAiFeedback({ ok: false, text: "Non riesco a revocare il consenso. Riprova." });
    } finally {
      setAiBusy("");
    }
  };

  // Preset ordinati: prima la predefinita (AI gratuita), subito dopo l'alternativa senza Internet.
  const rawPresets = aiStatus?.providers?.length ? aiStatus.providers : FALLBACK_AI_PRESETS;
  const byId = new Map<AiProviderKey, AiProviderPresetInfo>();
  for (const fp of FALLBACK_AI_PRESETS) byId.set(fp.id, fp);
  for (const p of rawPresets) {
    const prev = byId.get(p.id);
    byId.set(p.id, { ...byId.get(p.id)!, ...p, label: p.label || prev?.label || p.shortLabel, hint: p.hint || prev?.hint || "" });
  }
  const aiPresetsForUi = AI_PRESET_ORDER.map((id) => byId.get(id)!).filter(Boolean);
  const selectedAiPreset = aiPresetsForUi.find((x) => x.id === aiProviderDraft) || aiPresetsForUi[0]!;
  /* Il consenso serve anche al provider già salvato se manca, è revocato o l'endpoint è cambiato. */
  const isOnlineCloudDraft = consentNeededFor(aiProviderDraft, configuredBaseUrlFor(aiProviderDraft));
  const saveDisabled = Boolean(aiBusy) || (isOnlineCloudDraft && !aiConsentChecked);

  return (
    <section id="ai-online-panel" data-testid="ai-settings-panel" aria-label="Motore AI della chat" className="mt-5 rounded-3xl border-2 border-emerald-100 bg-white p-4 shadow-sm">
      <div>
        <h3 className="font-display text-[17px] font-extrabold text-[#33202e]">Motore AI della chat</h3>
        <p className="mt-0.5 text-[12.5px] font-medium leading-snug text-[#6c4b5f]">
          La scelta predefinita è l'AI gratuita online, ma senza un consenso attivo un adulto la chat usa il motore locale.
          I messaggi non viaggiano su Internet senza autorizzazione. Per esempio con bambine e bambini puoi scegliere subito il motore offline.
        </p>
      </div>

      <div data-testid="ai-offline-recommended" className="mt-3 rounded-2xl bg-emerald-50 px-3.5 py-2.5 ring-1 ring-emerald-200">
        <p className="font-display text-[13.5px] font-extrabold text-emerald-900">Per la massima riservatezza: {AI_OFFLINE_TAGLINE}</p>
        <p className="mt-0.5 text-[12px] font-medium leading-snug text-emerald-950">
          Il motore offline non manda niente a servizi esterni ed è sempre pronto: quando l'AI gratuita è occupata risponde lui da solo.
        </p>
      </div>

      <div className="mt-3 rounded-2xl bg-[#fff5fa] px-3 py-2.5 text-[12.5px] font-semibold text-[#5c3650]">
        {aiStatus ? (
          <>
            <p>
              Motore salvato ora:{" "}
              <b className="font-extrabold text-[#33202e]">
                {aiStatus.provider === "offline" ? "Motore offline integrato" : aiStatus.provider === "free" ? "AI gratis online (usa Internet)" : aiStatus.provider === "ollama" ? "Ollama (sul tuo PC)" : `${providerShortName(aiStatus.provider)} (${aiStatus.model || "modello predefinito"})`}
              </b>
            </p>
            <p className="mt-0.5 text-[11.5px] font-medium text-[#8a6a7d]">
              {aiStatus.provider === "offline"
                ? __NINA_DEMO__ ? "Attivo in questa pagina: i messaggi non escono dal browser." : "Attivo sul tuo computer: non è un errore né un ripiego, funziona senza internet."
                : aiStatus.provider === "free"
                  ? aiStatus.externalAuthorized
                    ? "Consenso attivo: usa Internet (servizi gratuiti senza chiave). Se sono occupati, risponde il motore offline."
                    : "Preferenza online salvata, ma il consenso non è attivo: in questa chat risponde il motore locale."
                  : aiStatus.provider === "ollama"
                    ? "Usa Ollama sul tuo computer (non invia messaggi su Internet). Se Ollama non è avviato, risponde il motore offline."
                    : !aiStatus.externalAuthorized
                      ? "Il consenso o la configurazione non è attivo: intanto risponde il motore locale."
                      : aiStatus.onlineConfigured
                        ? aiStatus.needsKey ? `Chiave salvata ${SAVED_WHERE} (••••••••). Usa Internet.` : "Pronto all'uso su Internet (non richiede chiave)."
                        : "Online configurato ma manca la chiave API: intanto risponde il motore offline."}
            </p>
            {aiStatus.lastEngine && (
              <p className="mt-1 border-t border-pink-200/60 pt-1 text-[11.5px] font-bold text-[#5c3650]" data-testid="last-engine-status">
                Ultimo messaggio in chat:{" "}
                {aiStatus.lastEngine.fallback
                  ? "cervello offline integrato (ripiego automatico perché il servizio online non ha risposto)"
                  : aiStatus.lastEngine.online
                    ? `AI online (${aiStatus.lastEngine.label || aiStatus.provider})`
                    : "motore offline integrato"}
              </p>
            )}
          </>
        ) : (
          <p className="animate-pulse">Lettura impostazioni AI in corso…</p>
        )}
      </div>

      {aiStatus && (
        <div data-testid="ai-privacy-status" className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-[12px] leading-snug text-slate-700" aria-live="polite">
          <p className="font-bold">Informativa privacy versione {AI_PRIVACY_INFORMATIVE_VERSION}</p>
          <p className="mt-1">
            {aiStatus.externalAuthorized
              ? "Il consenso attivo autorizza solo il provider e l'endpoint salvati; i messaggi non vengono usati per analytics."
              : "Nessun trasferimento esterno è autorizzato in questa configurazione: la chat usa il motore locale."}
          </p>
          {aiStatus.privacy?.consent && (
            <button type="button" data-testid="ai-revoke-consent" onClick={() => void revokeAiConsent()} disabled={Boolean(aiBusy)} className="mt-2 rounded-full bg-white px-3 py-2 font-display text-[12px] font-extrabold text-rose-700 ring-1 ring-rose-200 disabled:opacity-50">
              Revoca consenso e passa al motore locale
            </button>
          )}
        </div>
      )}

      <div role="radiogroup" aria-label="Scegli il motore AI" className="mt-3 grid grid-cols-1 gap-1.5 min-[380px]:grid-cols-2">
        {aiPresetsForUi.map((p) => {
          const active = aiProviderDraft === p.id;
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              data-testid={`ai-preset-${p.id}`}
              disabled={__NINA_DEMO__ && p.needsKey}
              aria-checked={active}
              aria-label={`Scegli motore: ${p.shortLabel}`}
              onClick={() => chooseAiProviderPreset(p)}
              className={`rounded-2xl border-2 px-3 py-2 text-left font-display text-[13px] font-extrabold transition ${active ? "border-emerald-600 bg-emerald-50 text-emerald-900" : "border-pink-100 bg-white text-[#4b2b3e] hover:border-pink-300"}`}
            >
              {p.id === "offline" ? "🌿 Motore offline" : p.shortLabel}
            </button>
          );
        })}
      </div>

      <p data-testid="ai-preset-hint" className="mt-2.5 text-[12px] leading-snug text-[#7c586d]">{selectedAiPreset.hint}</p>

      {aiProviderDraft === "ollama" && (
        <div className="mt-3 rounded-2xl border border-sky-200 bg-sky-50/80 p-3 text-[12px] leading-snug text-sky-950">
          <p className="font-bold" data-testid="ollama-local-hint">{OLLAMA_HONEST_TAGLINE}</p>
          <p className="mt-1">
            Installa Ollama da <b>ollama.com</b>, apri il Terminale ed esegui <code className="rounded bg-white/80 px-1 font-mono">ollama pull {selectedAiPreset.defaultModel || "llama3.2"}</code>. Lascia Ollama aperto mentre giochi: nessun messaggio esce dal PC.
          </p>
          {__NINA_DEMO__ && (
            <p className="mt-1">
              Dalla demo serve anche il permesso per questo sito: avvia Ollama con la variabile <code className="rounded bg-white/80 px-1 font-mono">OLLAMA_ORIGINS={window.location.origin}</code> e, se il browser chiede di accedere ai dispositivi locali, accetta. Con Safari può non funzionare.
            </p>
          )}
        </div>
      )}

      {aiProviderDraft === "free" && (
        <div className="mt-3 space-y-2 rounded-2xl border-2 border-amber-200 bg-amber-50/70 p-3.5 text-[12.5px] leading-snug text-amber-950">
          <p className="font-display text-[14px] font-extrabold">Gratis online (senza chiave), ma usa Internet</p>
          <ul className="list-disc space-y-1 pl-4">
            <li>Non serve incollare chiavi né creare un account.</li>
            <li>Con il consenso attivo viene inviato solo il messaggio corrente minimizzato e il contesto minimo di gioco; nome, ID, ricordi e storico restano sul dispositivo.</li>
            <li>Il secondo servizio della rotazione (Kilo) può registrare i testi e usarli per migliorare i modelli: non scrivere dati privati.</li>
            <li>Se in quel momento i servizi gratuiti sono occupati, risponde il motore offline integrato.</li>
          </ul>
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="button" disabled={Boolean(aiBusy)} onClick={() => void testAiConnection()} className="rounded-full bg-sky-600 px-4 py-2 font-display text-[13px] font-extrabold text-white shadow active:scale-95 disabled:opacity-50">
              {aiBusy === "test" ? "Sto provando…" : "Prova connessione gratis"}
            </button>
          </div>
        </div>
      )}

      {isOnlineCloudDraft && (
        <div data-testid="ai-online-consent" data-provider={aiProviderDraft} role="group" aria-label="Consenso all'invio dei messaggi su Internet" className="mt-3 rounded-2xl border-2 border-amber-300 bg-[#fffbeb] p-3.5 text-[#572d12]">
          <p className="text-[13px] font-bold leading-snug">
            Questo motore usa un servizio su Internet: i messaggi scritti nella chat e il contesto minimo usato per rispondere potranno essere inviati a {selectedAiPreset.shortLabel}. Informativa versione {AI_PRIVACY_INFORMATIVE_VERSION}. Vuoi continuare?
          </p>
          <p className="mt-1 text-[12px] leading-snug">Non inviare nomi reali, contatti, posizione o altri dati privati. La revoca blocca subito le richieste successive e usa il motore locale.</p>
          <label className="mt-2.5 flex cursor-pointer items-start gap-2.5 rounded-xl bg-white/80 px-3 py-2 text-[12.5px] font-extrabold">
            <input
              type="checkbox"
              data-testid="ai-consent-checkbox"
              checked={aiConsentChecked}
              onChange={(e) => setAiConsentChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
            />
            <span>Confermo di essere un adulto, ho letto l'informativa e autorizzo {selectedAiPreset.shortLabel}</span>
          </label>
        </div>
      )}

      {aiProviderDraft !== "offline" && aiProviderDraft !== "free" && (
        <div className="mt-3 space-y-3">
          <div>
            <label htmlFor="ai-model-input" className="block font-display text-[13.5px] font-extrabold text-[#33202e]">Nome del modello</label>
            <p className="text-[11.5px] text-[#8a6a7d]">Puoi sceglierlo dai suggerimenti oppure scriverlo a mano.</p>
            <input
              id="ai-model-input"
              aria-label="Nome del modello AI"
              value={aiModelDraft}
              onChange={(e) => setAiModelDraft(e.target.value)}
              placeholder={selectedAiPreset.defaultModel}
              autoComplete="off"
              spellCheck={false}
              className="mt-1 w-full rounded-2xl border-2 border-[var(--border)] bg-[#fffaff] px-3.5 py-2 font-mono text-[13px] font-semibold text-[#33202e] outline-none focus:border-[var(--shell)]"
            />
            {selectedAiPreset.modelSuggestions.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5" aria-label="Modelli suggeriti">
                {selectedAiPreset.modelSuggestions.map((m) => (
                  <button key={m} type="button" onClick={() => setAiModelDraft(m)}
                    className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-bold transition ${aiModelDraft === m ? "bg-pink-600 text-white" : "bg-pink-100 text-pink-800 hover:bg-pink-200"}`}>
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="ai-baseurl-input" className="block font-display text-[13.5px] font-extrabold text-[#33202e]">Indirizzo base (Base URL)</label>
            <input
              id="ai-baseurl-input"
              aria-label="Indirizzo base del servizio AI"
              value={aiBaseUrlDraft}
              onChange={(e) => setAiBaseUrlDraft(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              className="mt-1 w-full rounded-2xl border-2 border-[var(--border)] bg-[#fffaff] px-3.5 py-2 font-mono text-[12px] font-medium text-[#33202e] outline-none focus:border-[var(--shell)]"
            />
          </div>

          {__NINA_DEMO__ && (selectedAiPreset.needsKey || aiProviderDraft === "custom") && (
            <p className="rounded-2xl bg-slate-50 p-3 text-[12px] font-semibold text-slate-700">
              Nella demo non salvo né accetto chiavi API. I provider che le richiedono si configurano solo lato server; qui puoi usare l'AI gratuita o un motore locale.
            </p>
          )}
          {!__NINA_DEMO__ && (selectedAiPreset.needsKey || aiProviderDraft === "custom") && (
            <div>
              <label htmlFor="ai-key-input" className="block font-display text-[13.5px] font-extrabold text-[#33202e]">Chiave API</label>
              <p className="text-[11.5px] leading-snug text-[#7c586d]">
                {selectedAiPreset.keyHint}{" "}
                <b>
                  {aiStatus?.provider === aiProviderDraft && aiStatus?.hasKey
                    ? `Chiave già salvata ${SAVED_WHERE} (••••••••): lascia vuoto questo campo per tenerla.`
                    : "Nessuna chiave salvata per questo provider."}
                </b>
              </p>
              <input
                id="ai-key-input"
                type="password"
                aria-label="Chiave API del motore online"
                autoComplete="off"
                spellCheck={false}
                value={aiKeyDraft}
                onChange={(e) => setAiKeyDraft(e.target.value)}
                placeholder={aiStatus?.provider === aiProviderDraft && aiStatus?.hasKey ? `•••••••• (già salvata ${SAVED_WHERE})` : "Incolla la chiave API qui…"}
                className="mt-1.5 w-full rounded-2xl border-2 border-[var(--border)] bg-[#fffaff] px-3.5 py-2 font-mono text-[13px] text-[#33202e] outline-none focus:border-[var(--shell)]"
              />
              <p className="mt-1 text-[11px] text-[#8a6a7d]">
                {__NINA_DEMO__
                  ? "Resta salvata solo in questo browser e viene inviata solo al servizio scelto, mai a noi. Su un computer condiviso cancellala quando hai finito."
                  : "Per privacy non viene mai mostrata intera e non viene salvata nel browser (localStorage), ma solo in un file privato del PC."}
              </p>
              {selectedAiPreset.keyUrl && (
                <a href={selectedAiPreset.keyUrl} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-block font-display text-[12.5px] font-extrabold text-[#0284c7] underline">
                  {aiProviderDraft === "ollama" ? "Scarica Ollama per PC (ollama.com) ↗" : `Crea la chiave gratuita su ${selectedAiPreset.shortLabel} ↗`}
                </a>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={Boolean(aiBusy)} onClick={() => void testAiConnection()} className="rounded-full bg-sky-600 px-4 py-2 font-display text-[13px] font-extrabold text-white shadow active:scale-95 disabled:opacity-50">
              {aiBusy === "test" ? "Sto provando…" : "Prova connessione"}
            </button>
            <button type="button" disabled={Boolean(aiBusy)} onClick={() => void fetchAiModels()} className="rounded-full bg-slate-700 px-4 py-2 font-display text-[13px] font-extrabold text-white shadow active:scale-95 disabled:opacity-50">
              {aiBusy === "models" ? "Carico…" : "Elenco modelli dal vivo"}
            </button>
          </div>

          {aiModelsList.length > 0 && (
            <div className="max-h-32 overflow-y-auto rounded-2xl bg-slate-50 p-2">
              <p className="mb-1.5 text-[11px] font-bold text-slate-600">Modelli disponibili con la tua chiave (tocca per usarlo):</p>
              <div className="flex flex-wrap gap-1">
                {aiModelsList.map((m) => (
                  <button key={m} type="button" onClick={() => setAiModelDraft(m)} className="rounded-full bg-white px-2 py-0.5 font-mono text-[10.5px] font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200 hover:bg-pink-50">
                    {m}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          data-testid="ai-save-button"
          disabled={saveDisabled}
          onClick={() => void saveAiSettings()}
          className="rounded-full bg-emerald-700 px-5 py-2.5 font-display text-[14px] font-extrabold text-white shadow active:scale-95 disabled:opacity-50"
        >
          {aiBusy === "save" ? "Salvataggio…" : aiProviderDraft === "offline" ? "Attiva il motore offline" : aiProviderDraft === "free" ? "Attiva l'AI gratis online" : "Salva e usa questo motore"}
        </button>
        {aiProviderDraft !== "offline" && (
          <button
            type="button"
            disabled={Boolean(aiBusy)}
            onClick={() => void saveAiSettings({ provider: "offline" })}
            className="rounded-full bg-[var(--shell)] px-4 py-2.5 font-display text-[13px] font-extrabold text-white shadow active:scale-95 disabled:opacity-50"
          >
            Torna al motore offline (senza internet)
          </button>
        )}
        {aiStatus?.hasKey && (
          <button
            type="button"
            disabled={Boolean(aiBusy)}
            onClick={() => void saveAiSettings({ clearKey: true })}
            className="rounded-full bg-rose-100 px-4 py-2.5 font-display text-[13px] font-extrabold text-rose-700 active:scale-95 disabled:opacity-50"
          >
            Cancella chiave salvata
          </button>
        )}
      </div>
      {isOnlineCloudDraft && !aiConsentChecked && (
        <p className="mt-1.5 text-[11.5px] font-semibold text-amber-900">Per attivare questo motore online serve prima la spunta di consenso qui sopra.</p>
      )}

      {aiFeedback && (
        <p role="status" className={`mt-3 rounded-2xl px-3.5 py-2.5 text-[12.5px] font-semibold leading-snug ${aiFeedback.ok ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>
          {aiFeedback.text}
        </p>
      )}
    </section>
  );
}

/* ---------------- SettingsPanel principale ---------------- */
export interface SettingsPanelProps {
  charDef: CharacterSummaryMeta;
  characterUi: CharacterId;
  characterCards: CharacterCardMeta[];
  petNamesUi: Record<CharacterId, string>;
  switchCharacter: (id: CharacterId) => void;
  petNameDrafts: Record<CharacterId, string>;
  setPetNameDrafts: Dispatch<SetStateAction<Record<CharacterId, string>>>;
  petNameErrors: Partial<Record<CharacterId, string>>;
  setPetNameErrors: Dispatch<SetStateAction<Partial<Record<CharacterId, string>>>>;
  submitPetName: (id: CharacterId) => void;
  savePetName: PendingFlag;
  resetNames: MutateFlag;
  state: PetState | null | undefined;
  confirmClearMem: boolean;
  setConfirmClearMem: (value: boolean) => void;
  clearMemory: MutateFlag;
  ringUi: boolean;
  toggleRing: (enabled: boolean) => void;
  ringStyleUi: RingStyleId;
  chooseRingStyle: (style: RingStyleId) => void;
  emotionUi: string;
  energyUi: number | null | undefined;
  petIdleImg: string;
  onUseBondGift: (gift: BondGiftId) => void;
  onTryBelly: () => void;
  specialToyActive: boolean;
  onChooseSpecialToy: (active: boolean) => void;
  /** giochi vinti prima dei premi, che restano aperti */
  keptGames: readonly string[];
  loanGame: string | null;
  /** in questa stanza i cuscini a terra ci sono */
  cushions: boolean;
  profiles: ProfilesSectionProps;
  traits: TraitsSectionProps;
  onClose: () => void;
  onResetDay: () => void | Promise<void>;
  resetDayPending: boolean;
  confirmResetDay: boolean;
  setConfirmResetDay: (value: boolean) => void;
  confirmReset: boolean;
  setConfirmReset: (value: boolean) => void;
  reset: MutateFlag;
  soundOn: boolean;
  toggleSound: () => void;
  vibrationOn: boolean;
  toggleVibration: () => void;
  onRepeatFirstMinute: () => void;
  settingsNotice: string;
  version: string;
  downloadSources: () => void | Promise<void>;
}

export default function SettingsPanel(props: SettingsPanelProps) {
  const {
    characterUi, charDef, petNamesUi, onClose, onResetDay, resetDayPending, confirmResetDay, setConfirmResetDay,
    confirmReset, setConfirmReset, reset, soundOn, toggleSound, vibrationOn, toggleVibration, onRepeatFirstMinute, settingsNotice, version, downloadSources,
  } = props;
  const profilesProps = props.profiles;
  const traitsProps = props.traits;
  const {
    draftTraits, setDraftTraits, draftSize, setDraftSize, queueSaveCharacter,
    nameDraft, setNameDraft, setNameError, nameError, submitName, saveName,
  } = traitsProps;
  return (
    <section data-ui aria-label={`Impostazioni di ${charDef.name}`} className="pet-full-panel pet-settings-panel absolute inset-0 z-30 flex flex-col bg-[#fff7fb]">
      <header className="pet-panel-header flex items-center gap-2 bg-[var(--shell)] px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white">
        <GearIcon className="h-6 w-6" />
        <div className="flex-1">
          <h2 className="font-display text-lg font-extrabold leading-none">Impostazioni</h2>
          <p className="mt-0.5 text-[12px] font-medium text-white/90">Persone che giocano, peluche, carattere e ricordi</p>
          <p className="mt-1 text-[11px] font-bold text-white/90" data-testid="app-version">Versione {version}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Chiudi le impostazioni" className="flex h-10 w-10 items-center justify-center rounded-full bg-black/25 font-display text-lg font-extrabold active:scale-95">✕</button>
      </header>
      <div className="flex-1 overflow-y-auto touch-pan-y px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]" style={{ touchAction: "pan-y pinch-zoom" }}>
        <ProfilesSection {...profilesProps} />
        <CharacterSection
          charDef={charDef} characterUi={characterUi} characterCards={props.characterCards} petNamesUi={petNamesUi}
          switchCharacter={props.switchCharacter} petNameDrafts={props.petNameDrafts} setPetNameDrafts={props.setPetNameDrafts}
          petNameErrors={props.petNameErrors} setPetNameErrors={props.setPetNameErrors} submitPetName={props.submitPetName}
          savePetName={props.savePetName} resetNames={props.resetNames} state={props.state}
          confirmClearMem={props.confirmClearMem} setConfirmClearMem={props.setConfirmClearMem} clearMemory={props.clearMemory}
          ringUi={props.ringUi} toggleRing={props.toggleRing} ringStyleUi={props.ringStyleUi} chooseRingStyle={props.chooseRingStyle}
          emotionUi={props.emotionUi} energyUi={props.energyUi} petIdleImg={props.petIdleImg}
          onUseBondGift={props.onUseBondGift} onTryBelly={props.onTryBelly} specialToyActive={props.specialToyActive} onChooseSpecialToy={props.onChooseSpecialToy} keptGames={props.keptGames} loanGame={props.loanGame} cushions={props.cushions}
        >
          <TraitsSection
            charDef={charDef} characterUi={traitsProps.characterUi} draftTraits={draftTraits} setDraftTraits={setDraftTraits}
            draftSize={draftSize} setDraftSize={setDraftSize} queueSaveCharacter={queueSaveCharacter}
            nameDraft={nameDraft} setNameDraft={setNameDraft} setNameError={setNameError} nameError={nameError}
            submitName={submitName} saveName={saveName}
          />
        </CharacterSection>
        {__NINA_DEMO__ && <DemoSection />}
        <AiSection />

        <section aria-label="Ricomincia la giornata" className="mt-7 rounded-3xl bg-white p-4 shadow-sm ring-2 ring-emerald-100" data-testid="reset-day-section">
          <h3 className="font-display text-[16px] font-extrabold text-[#33202e]">Ricomincia la giornata</h3>
          <p className="mt-1 text-[12.5px] font-medium leading-snug text-[#8a6a7d]">
            Ricomincia la giornata con lo stesso peluche ({petNamesUi[characterUi] || charDef.name} resta {charDef.masc ? "lui" : "lei"}, con gli stessi nomi, tratti, ricordi e Legame conquistato): riparte solo il conto delle pappe, coccole, giochi e nanne di oggi. Il motore AI non cambia.
          </p>
          {!confirmResetDay ? (
            <button type="button" data-testid="open-reset-day-btn" onClick={() => setConfirmResetDay(true)} className="mt-3 w-full rounded-full bg-emerald-50 py-2.5 font-display text-[14px] font-extrabold text-emerald-800 ring-1 ring-emerald-200 active:scale-95">
              Ricomincia la giornata
            </button>
          ) : (
            <div className="mt-3 rounded-2xl bg-emerald-50 p-3 ring-1 ring-emerald-200">
              <p className="text-[13px] font-bold leading-snug text-emerald-900">Confermi di ricominciare la giornata di questo profilo senza perdere peluche, nomi, ricordi e Amicizia?</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button type="button" data-testid="confirm-reset-day-yes" onClick={() => { setConfirmResetDay(false); void onResetDay(); }} disabled={resetDayPending} className="flex-1 rounded-full bg-emerald-600 px-4 py-2.5 font-display text-[13.5px] font-extrabold text-white shadow active:scale-95 disabled:opacity-50">
                  {resetDayPending ? "Un attimo…" : "Sì, ricomincia la giornata"}
                </button>
                <button type="button" onClick={() => setConfirmResetDay(false)} className="rounded-full bg-white px-4 py-2.5 font-display text-[13px] font-bold text-[#5c3650] active:scale-95">Annulla</button>
              </div>
            </div>
          )}
        </section>

                    <section aria-label="Ricomincia da capo questo profilo" className="mt-7 rounded-3xl bg-white p-4 shadow-sm ring-2 ring-rose-100" data-testid="reset-section">
                      <h3 className="font-display text-[16px] font-extrabold text-[#33202e]">Ricomincia da capo</h3>
                      <p className="mt-1 text-[12.5px] font-medium leading-snug text-[#8a6a7d]">
                        Ripulisce SOLO questo profilo: dimentica il tuo nome, i ricordi e la chat e ti ripropone il primo incontro con la scelta di Nina, Buddy o Cookie. Gli altri profili e la scelta del motore della chat nelle Impostazioni non vengono toccati.</p>
                      {!confirmReset ? (
                        <button type="button" data-testid="open-reset-btn" onClick={() => setConfirmReset(true)} className="mt-3 w-full rounded-full bg-rose-50 py-2.5 font-display text-[14px] font-extrabold text-rose-700 ring-1 ring-rose-200 active:scale-95">
                          Ricomincia da capo…
                        </button>
                      ) : (
                        <div className="mt-3 rounded-2xl bg-rose-50 p-3">
                          <p className="text-[13px] font-bold leading-snug text-rose-800">Confermi di cancellare nome e ricordi di questo profilo e ricominciare da zero?</p>
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            <button type="button" data-testid="confirm-reset-yes" onClick={() => { setConfirmReset(false); reset.mutate(); }} disabled={reset.isPending} className="flex-1 rounded-full bg-rose-600 px-4 py-2.5 font-display text-[13.5px] font-extrabold text-white shadow active:scale-95 disabled:opacity-50">
                              {reset.isPending ? "Sto azzerando…" : "Sì, ricomincia da capo"}
                            </button>
                            <button type="button" onClick={() => setConfirmReset(false)} className="rounded-full bg-white px-4 py-2.5 font-display text-[13px] font-bold text-[#5c3650] active:scale-95">Annulla</button>
                          </div>
                        </div>
                      )}
                    </section>

                    <div className="mt-7 flex items-center justify-between gap-3 rounded-3xl bg-white p-4 shadow-sm">
                      <div>
                        <p className="font-display text-[15px] font-extrabold text-[#33202e]">Suoni</p>
                        <p className="text-[12.5px] font-medium text-[#8a6a7d]">{characterUi === "cookie" ? "Squittii dolci, fusa e saltelli" : charDef.masc ? "Abbaiate, scodinzolii e saltelli" : "Miagolii, fusa e saltelli"}</p>
                      </div>
                      <button type="button" onClick={toggleSound} aria-pressed={soundOn} aria-label={soundOn ? "Spegni i suoni" : "Accendi i suoni"}
                        className={`rounded-full px-5 py-2.5 font-display text-[14px] font-extrabold text-white shadow active:scale-95 ${soundOn ? "bg-emerald-500" : "bg-black/35"}`}>
                        {soundOn ? "Accesi" : "Spenti"}
                      </button>
                    </div>

                    <section aria-label="Primo minuto e vibrazione" className="mt-4 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-pink-100">
                      <h3 className="font-display text-[15px] font-extrabold text-[#33202e]">Primo minuto e feedback</h3>
                      <p className="mt-1 text-[12.5px] font-medium leading-snug text-[#8a6a7d]">Una carezza guidata e una partita a Pallina, senza chat. Puoi ripetere la prova quando vuoi.</p>
                      <button type="button" data-testid="repeat-first-minute" onClick={onRepeatFirstMinute} className="mt-3 min-h-11 w-full rounded-full bg-pink-100 px-4 py-2 font-display text-[13px] font-extrabold text-pink-900 active:scale-95">Ripeti il primo minuto</button>
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-display text-[14px] font-extrabold text-[#33202e]">Vibrazione</p>
                          <p className="text-[12px] font-medium leading-snug text-[#8a6a7d]">Solo se il browser la supporta; niente dati inviati.</p>
                        </div>
                        <button type="button" data-testid="toggle-vibration" onClick={toggleVibration} aria-pressed={vibrationOn} aria-label={vibrationOn ? "Disattiva la vibrazione" : "Attiva la vibrazione"}
                          className={`shrink-0 rounded-full px-5 py-2.5 font-display text-[14px] font-extrabold text-white shadow active:scale-95 ${vibrationOn ? "bg-emerald-500" : "bg-black/35"}`}>
                          {vibrationOn ? "Attiva" : "Spenta"}
                        </button>
                      </div>
                    </section>

                    <div className="mt-3"><SoundCredits /></div>

                    {settingsNotice && <p role="status" className="mt-6 rounded-2xl bg-emerald-50 px-4 py-2.5 text-[13.5px] font-semibold text-emerald-700">{settingsNotice}</p>}
                    <div className="mt-7 border-t border-pink-100 pt-4 text-center">
                      <p className="text-[12px] font-bold text-[#8a6a7d]">{petNamesUi.nina}, {petNamesUi.buddy} &amp; {petNamesUi.cookie}</p>
                      <p data-testid="project-credit" className="mt-1 text-[12px] font-semibold leading-snug text-[#6d4a5e]">
                        Ideato e diretto da <b className="font-extrabold">Clelia</b><br />
                        Realizzato da tmpalexts · © 2026 Clelia<br />
                        <a href="mailto:tmpalexts@gmail.com" className="inline-flex min-h-11 items-center underline decoration-pink-200 underline-offset-4">tmpalexts@gmail.com</a>
                      </p>
                      <p className="text-[12px] font-medium leading-snug text-[#8a6a7d]">Gratis per uso personale, a scuola e senza scopo di lucro. Non si può vendere (licenza PolyForm Noncommercial 1.0.0).</p>
                      <button
                        type="button"
                        onClick={() => { void downloadSources(); }}
                        aria-label={`Scarica i sorgenti di ${petNamesUi.nina}, ${petNamesUi.buddy} e ${petNamesUi.cookie} in formato zip`}
                        className="mt-2 inline-block rounded-full px-4 py-2 text-[12px] font-semibold text-[#8a6a7d] underline decoration-pink-200 underline-offset-4"
                      >
                        Scarica il codice sorgente (.zip, per sviluppatori)
                      </button>
                    </div>
      </div>
    </section>
  );
}
