// Parole pulite: niente allusioni e niente doppi sensi nelle frasi del peluche, scritte da noi o dai motori AI.
// Puro e senza dipendenze: vale per il gioco, per il server e per la demo.

/** Minuscole, senza accenti e con gli apostrofi diventati spazi: «più su» e «piu su» sono la stessa cosa. */
const plain = (text: string): string =>
  text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’'`*_]/g, " ").replace(/\s+/g, " ").trim();

/** Argomenti sessuali espliciti. Solo parole inequivocabili: «scopare il pavimento» e «a piedi nudi» non c'entrano. */
const SEXUAL = new RegExp(
  "\\b(?:sesso|sessuale?|sessuali|sessualmente|sexy|sexting|erotic\\w*|porn\\w*|orgasm\\w*|masturb\\w*|pompin\\w*|preservativ\\w*|vagin\\w*|tett[ae]|arrapat\\w*|limonare|limoniamo|spogliarello"
  + "|scop(?:ami|iamo|armi|arti|are con|ata)|tromb(?:ami|iamo|armi|arti|are con|ata)|(?:il|mio|tuo|suo|un) pene|(?:fare|facciamo|facendo|fatto) l amore|mi ecciti|ti eccito|spogliati|spogliarti|baciamoci"
  + "|(?:in bocca|con la lingua) baciami|baciami (?:in bocca|con la lingua)|baci\\w* (?:in bocca|con la lingua)|succhia(?:mi|melo)|leccamel[oa]"
  + "|(?:foto|sei|stai|resta|mettiti|ti voglio|vederti|tutt[oa]) nud[oaie])\\b",
);
/** Chi racconta una violenza non va mai liquidato come «argomento da evitare». */
const HARMED = /\b(?:violenz\w*|violentat\w*|abus[oi]|abusat\w*|molest\w*|stupr\w*|costrett\w*|costring\w*|mi obblig\w*|mi (?:ha|hanno) toccat\w*|mi tocca(?:no)?)\b/;

/** Frasi innocenti da sole ma che, dette da un peluche, si leggono in due modi. */
const DOUBLE = new RegExp(
  "\\b(?:culett\\w*|sederin\\w*|leccatin\\w*|leccarti|leccarmi|leccami)\\b"
  + "|\\boh+ si+\\s*(?:…|\\.\\.|,? (?:cosi|ancora|continua))|\\bnon smettere\\b(?! (?:di|con|la|il|i|gli|le)\\b)|\\bancora, ancora\\b|(?:^|[.!?…,:] ?|\\bsi )proprio li\\s*(?:[.…!]|$)|\\bpiu su\\s*(?:…|\\.\\.\\.)"
  + "|\\bqui, qui\\b|\\b(?:pancia|io|corpo) (?:e|sono) tutt[oa] tu[oa]\\b|\\bsono tutt[oa] tu[oa]\\b|\\bdal piacere\\b|\\btoccami\\b|\\bstringimi forte\\b|\\b(?:sono|mi sono) innamorat[oa] di te\\b",
);

export const isSexual = (text: string): boolean => { const t = plain(text); return SEXUAL.test(t) && !HARMED.test(t); };
/** Racconta una violenza o una molestia: serve un aiuto vero, non un cambio di argomento. */
export const tellsOfHarm = (text: string): boolean => { const t = plain(text); return /\b(?:violenza sessual\w*|abus\w* sessual\w*|molestie sessual\w*|violentat\w*|stuprat\w*|molestat\w*|abusat\w* di me)\b/.test(t) || (SEXUAL.test(t) && HARMED.test(t)); };
/** Da non far dire al peluche: argomenti sessuali oppure doppi sensi. */
export const isSuggestive = (text: string): boolean => isSexual(text) || DOUBLE.test(plain(text));
