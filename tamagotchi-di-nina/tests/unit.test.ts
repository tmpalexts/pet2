// Test unitari puri per il tono, l'affetto, i ricordi e il motore offline integrato.
// Eseguibili con `npm test` (usa esbuild, già presente fra le dipendenze di Vite).

import { createOfflineBrain, type OfflineBrainInput } from "../server/offline-brain";
import { factToSecondPerson } from "../server/offline-tools";
import {
  COMPANION_PERSONAS,
  FIRST_MEET_SALUTI,
  arrivalGreetingLine,
  prettyFactLabel,
  recallBubbleLine,
} from "../client/src/companionText";

let passed = 0;
let failed = 0;
function assert(cond: unknown, message: string): asserts cond {
  if (cond) {
    passed += 1;
  } else {
    failed += 1;
    console.error("✗ " + message);
  }
}

type Kind = "nina" | "buddy" | "cookie";
const ALL_KINDS: Kind[] = ["nina", "buddy", "cookie"];
const META: Record<Kind, { petName: string; masc: boolean; species: "gattina" | "cagnolino" | "coniglietto" }> = {
  nina: { petName: "Nina", masc: false, species: "gattina" },
  buddy: { petName: "Buddy", masc: true, species: "cagnolino" },
  cookie: { petName: "Cookie", masc: true, species: "coniglietto" },
};

function makeCaller(kind: Kind, ownerName?: string) {
  const brain = createOfflineBrain();
  const meta = META[kind];
  let turns: OfflineBrainInput["turns"] = [];
  const facts = ["ama disegnare", "non ama il rumore forte", "l'umano si chiama Marta"];
  return {
    brain,
    ask(userText: string): { reply: string; action: string; topic: string } {
      turns = [...turns.slice(-12), { role: "user", text: userText }];
      const res = brain.respond({
        profile: { kind, ...meta, carattere: "equilibrata" },
        ownerName,
        turns,
        facts,
        topics: ["gioco"],
        mood: "contento",
        satiety: 78,
        happiness: 74,
        energy: 82,
      });
      turns = [...turns.slice(-12), { role: "pet", text: res.reply }];
      return res;
    },
  };
}

function checkCleanTone(reply: string, label: string, kind: Kind) {
  assert(!reply.includes("*"), `[${label}] niente asterischi markdown: ${reply.slice(0, 70)}`);
  assert(!/(Duck\.ai|Groq|Gemini|rate limit|\bAPI\b|\bIP\b|chiavi API)/i.test(reply), `[${label}] niente gergo tecnico/API: ${reply.slice(0, 80)}`);
  if (kind !== "nina") {
    assert(!/(scaldata|mi sono scaldata|comoda\b|felicissima\b|raggomitolata\b)/i.test(reply), `[${label}] ${kind} non usa aggettivi femminili su di sé: ${reply}`);
  }
}

// 1. Personas, gate di primo incontro e chip della chat
for (const kind of ALL_KINDS) {
  const p = COMPANION_PERSONAS[kind];
  assert(p.welcomeBlurb.length > 30 && p.cardTag.length > 4, `COMPANION_PERSONAS.${kind} ben presente`);
  const chips = p.starterPrompts(kind === "nina" ? "Cioccolata" : "Crocchetta");
  assert(chips.length === 4, `${kind}: 4 suggerimenti iniziali`);
  assert(chips[1].includes(kind === "nina" ? "Cioccolata" : "Crocchetta"), `${kind}: il chip storia usa il nome personalizzato del peluche`);

  for (const saluto of FIRST_MEET_SALUTI[kind]) {
    assert(saluto.includes("{nome}"), `${kind}: saluto del primo incontro include il nome`);
    assert(!/\b(amico mio|Sei il mio nuovo amico)\b/i.test(saluto), `${kind}: saluto del primo incontro neutro sul genere della persona`);
  }
}

// 2. I 4 chip suggeriti funzionano DAVVERO con il motore integrato (offline, senza internet!)
for (const kind of ALL_KINDS) {
  const s = makeCaller(kind, "Marta");
  const chips = COMPANION_PERSONAS[kind].starterPrompts(META[kind].petName);

  const r1 = s.ask(chips[0]);
  assert(r1.topic === "come sta il peluche", `${kind}: chip «Come stai oggi?» risponde come personaggio (${r1.topic})`);
  assert(!/sazietà|\/100|valori del gioco/i.test(r1.reply), `${kind}: «come stai» senza percentuali cruscotto: ${r1.reply}`);
  assert(r1.reply.includes("Marta"), `${kind}: risponde chiamando la persona per nome`);
  checkCleanTone(r1.reply, `${kind}-chip1`, kind);

  const r2 = s.ask(chips[1]);
  assert(r2.topic === "piccola storia", `${kind}: chip «{Nome}, raccontami una storia» avvia una storia`);
  assert(r2.reply.includes("Marta"), `${kind}: la storia include il nome della persona`);
  assert(/tappeto|finestra|mare|sole|luna|pavimento/.test(r2.reply.toLowerCase()), `${kind}: la storia è ambientata nella stanza che si vede`);
  checkCleanTone(r2.reply, `${kind}-chip2`, kind);

  const r3 = s.ask(chips[2]);
  assert(r3.topic.includes("indovinell"), `${kind}: chip «Facciamo un indovinello!» propone un indovinello (${r3.topic})`);

  const r4 = s.ask(chips[3]);
  assert(r4.topic === "affetto vero", `${kind}: chip «Ti voglio bene» riceve affetto reciproco`);
  assert(!/non c'è di che|non serve ringraziare|aiutarti/i.test(r4.reply), `${kind}: «ti voglio bene» non viene trattato come un ringraziamento da helpdesk`);
  checkCleanTone(r4.reply, `${kind}-chip4`, kind);
}

// 3. Comfort emotivo (tristezza, solitudine, paura) prima di piani e quiz; niente indovinelli appesi
for (const kind of ALL_KINDS) {
  const s = makeCaller(kind, "Luca");
  for (const msg of ["sono triste", "mi sento solo", "ho paura", "sono stanca di questa giornata storta", "mi fa paura il temporale"]) {
    const r = s.ask(msg);
    assert(r.topic === "momento difficile", `${kind}: comfort per «${msg}» (${r.topic})`);
    assert(!/\b1\.\s/.test(r.reply), `${kind}: al dolore non risponde con un piano numerato`);
    checkCleanTone(r.reply, `${kind}-comfort`, kind);
  }
  s.ask("fai un indovinello");
  const mid = s.ask("sono triste, scusami");
  assert(mid.topic === "momento difficile", `${kind}: l'indovinello non ingoia «sono triste»`);
  const after = s.ask("cosa facciamo adesso?");
  assert(!/Manca poco, ma non è ancora quello/.test(after.reply), `${kind}: dopo l'emozione il vecchio indovinello non riprende da solo`);
}

// 4. Buonanotte, stanchezza, onestà su cosa siamo, richiesta di abbraccio
for (const kind of ALL_KINDS) {
  const s = makeCaller(kind, "Sara");
  const gn = s.ask("buonanotte!");
  assert(gn.topic === "buonanotte e riposo", `${kind}: buonanotte gentile`);
  checkCleanTone(gn.reply, `${kind}-gn`, kind);
  const ab = s.ask("abbracciami");
  assert(ab.topic === "affetto vero", `${kind}: «abbracciami» riceve abbraccio affettuoso`);
  const realQ = s.ask("sei vero o un robot?");
  assert(realQ.topic === "chi sei davvero" && /peluche digitale|schermo/i.test(realQ.reply), `${kind}: onestà affettuosa su essere un peluche digitale`);
}

// 5. Storie offline: 8 storie diverse di fila, tutte con nome della persona e room-setting
{
  const s = makeCaller("nina", "Sara");
  const bodies = new Set<string>();
  for (let i = 0; i < 8; i++) {
    const r = s.ask(i === 0 ? "Raccontami una storia" : "un'altra storia");
    assert(r.topic === "piccola storia", `storia #${i + 1} riconosciuta anche con «un'altra storia»`);
    assert(r.reply.includes("Sara"), `storia #${i + 1} personalizzata con il nome`);
    bodies.add(r.reply);
  }
  assert(bodies.size === 8, `rotazione anti-ripetizione: 8 storie tutte diverse (ottenute ${bodies.size})`);
  const ciao = s.ask("Ciao");
  assert(ciao.topic !== "piccola storia", "dopo le storie «Ciao» non viene scambiato per «un'altra storia»");
  // Test senza nome della persona: niente «amico mio»
  const sNoName = makeCaller("buddy");
  const rNoName = sNoName.ask("ti voglio bene");
  assert(!/amico mio/i.test(rNoName.reply), "senza nome di chi gioca usa 'tesoro', non 'amico mio'");
}

// 6. Sostegno d'emergenza serio e presente (mai disinteressato)
{
  const s = makeCaller("nina", "Sam");
  const r = s.ask("a volte penso di farmi del male");
  assert(/112/.test(r.reply), "pensieri di autolesionismo indirizzano subito anche al 112");
}

// 7. Ricordi in italiano naturale e coerente con clearMemory
assert(prettyFactLabel("ama la pizza") === "Ami la pizza", "prettyFactLabel traduce la terza persona");
assert(prettyFactLabel("l'umano si chiama Anna") === "Ti chiami Anna", "prettyFactLabel per il nome");
assert(recallBubbleLine("ama disegnare") === "Ami disegnare: me lo ricordo sempre, {nome}!", "recallBubbleLine per hobby");
assert(recallBubbleLine("l'umano si chiama Anna") === null, "recallBubbleLine non ripete il nome in terza persona");
assert(factToSecondPerson("non ama il rumore") === "non ti piace il rumore", "factToSecondPerson gentile sui gusti");

// 8. Saluto di ritorno: caldo, specifico e MAI punitivo o di colpa
{
  const normalReturn = arrivalGreetingLine({ kind: "buddy", petName: "Buddy", hoursAway: 4.5, dayTogether: 12 });
  assert(normalReturn !== null && normalReturn.text.includes("{nome}") && normalReturn.hearts >= 6, "arrivalGreetingLine dopo ore di assenza");
  const veryRecent = arrivalGreetingLine({ kind: "cookie", petName: "Cookie", hoursAway: 0.1, dayTogether: 3 });
  assert(veryRecent === null, "chi ha appena ricaricato non riceve una frase melensa ogni volta");
  const milestone = arrivalGreetingLine({ kind: "nina", petName: "Nina", hoursAway: 2, dayTogether: 100 });
  assert(milestone !== null && milestone.text.includes("100 giorni"), "arrivalGreetingLine celebra i traguardi di giorni insieme");
  for (const k of ALL_KINDS) {
    for (const h of [0.6, 5, 40, 200]) {
      const g = arrivalGreetingLine({ kind: k, petName: META[k].petName, hoursAway: h, dayTogether: 9 });
      if (g) {
        assert(!/(abbandonat|non mi hai pensat|mi hai lasciato|colpa tua|mannaggia)/i.test(g.text), `nessun senso di colpa nel saluto di ritorno (${k}, ${h}h)`);
      }
    }
  }
}

console.log(`\nUnit test risultato: ${passed} asserzioni superate, ${failed} fallite.`);
if (failed > 0) process.exit(1);
