/**
 * Costruisce il link esterno per duck.ai con il prompt già pronto (comportamento identico alla v21):
 * duck.ai non offre un'API pubblica ufficiale e non viene incorporato, si apre in una scheda del browser.
 */
export function buildNinaChatUrl(prompt: string): string {
  return `https://duck.ai/?q=${encodeURIComponent(prompt)}`;
}
