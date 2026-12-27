// Frasi del peluche durante i giochi. Puro e testabile. Regole: mai colpa o rimproveri a chi gioca,
// niente aggettivi al maschile/femminile (valgono per Nina, Buddy, Cookie e per qualunque giocatore).
import type { SessionEvent, SessionId, SessionState } from "./playSession";

const POINT: Partial<Record<SessionId, string>> = {
  pallina: "Ehi, me l'hai soffiata!",
  riporto: "Ecco a te! La stella è tua: la lanci di nuovo?",
  agguato: "Acc, che scatto!",
  scatola: "Uffa, che riflessi!",
  corda: "Ehi, quanta forza!",
  farfalla: "È volata via!",
  nascondino: "Hai vinto il giro! Mi nascondi ancora?",
  acqua: "Uffa, volevo sguazzarci!",
  capricciosa: "Chi, io? Stavo solo guardando…",
};
const MISS: Partial<Record<SessionId, string>> = {
  pallina: "Troppo tardi: è mia!",
  riporto: "La stella è qui, me la rilanci?",
  agguato: "Zac! Ti ho visto!",
  scatola: "Bù! Zampata!",
  corda: "La corda è mia!",
  farfalla: "Quasi mia! Ora la lascio volare.",
  nascondino: "Riproviamo? Esco da un altro buco!",
  acqua: "Ciac ciac! Impronte dappertutto!",
};

/** Rosicchia: la frase dipende da com'è finito il giro. */
const CHEW: Record<NonNullable<SessionState["giro"]>, string> = {
  scambio: "Scambio! Questo sì che si rosicchia!",
  lasciato: "Gnam gnam, il mio osso!",
  preso: "Gnam gnam… che pantofola morbida!",
  tirato: "Ehi, questo è il mio osso!",
};

const participated = (s: Pick<SessionState, "lastInput">) => s.lastInput !== undefined;

/** Frase da dire per un evento, o null se basta l'animazione. `obj` è il nome dell'oggetto ribaltato, con l'articolo. */
export function sessionLine(id: SessionId, event: SessionEvent, sess: SessionState, obj = "tutto"): string | null {
  switch (event) {
    case "point": return (id === "rosicchia" ? CHEW[sess.giro ?? "scambio"] : POINT[id]) ?? null;
    case "miss": return (id === "rosicchia" ? CHEW[sess.giro ?? "preso"] : MISS[id]) ?? null;
    case "saved": return "Il portafortuna ti salva il cuore!";
    case "heart": return "Tre di fila: ti torna un cuore!";
    case "hide": return id === "nascondino" ? "Nascondino! Esco da un buco a caso: tocca il mio muso." : null;
    case "knock": return `Ops! Giù ${obj}…`;
    case "nothing": return "È già tutto per terra! Rimettiamo in piedi qualcosa?";
    case "bark": return "Grrr! Che tiro alla fune!";
    case "hurry": return "Mi scappa, mi scappa! Permesso!";
    case "bathroom": return "Fischietto e faccio finta di niente…";
    case "relief": return "Fiuu, che sollievo! Ci pensi tu con «Pulisci»?";
    case "grab":
      if (id === "rosicchia") return participated(sess) ? null : CHEW[sess.prop.kind === "bone" ? "lasciato" : "preso"];
      if (id === "pallina" || id === "riporto") return "Presa al volo!";
      return participated(sess) ? null : "Zac!";
    case "shoo": return "Chi, io? Passavo di qui per caso!";
    case "drop":
      return participated(sess) ? null : id === "riporto" ? "Ecco a te! La stella è tua!" : "La lascio qui, me la lanci?";
    default: return null;
  }
}

/** Frase di chiusura: chi perde non viene mai rimproverato. */
export function sessionEndLine(sess: SessionState): string {
  if (!participated(sess)) return "Che bel gioco! Vuoi provare anche tu?";
  if (sess.esito === "vinta") return "Hai vinto tu! Rivincita?";
  if (sess.esito === "persa") return "Questa è mia! Ci riproviamo?";
  return "Pari e patta! Che bel gioco.";
}
