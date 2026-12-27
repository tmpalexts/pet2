/** Il riepilogo non promette premi per partite interrotte o non salvate. */
export function firstMinuteResult(stars: number, interrupted: boolean, recorded: boolean, petName: string) {
  if (interrupted) return { title: "Alla prossima partita!", text: "Hai fermato la partita. Puoi riprovare quando vuoi, senza fretta." };
  if (stars > 0) return {
    title: "Una bella vittoria!",
    text: `${petName} ha giocato con te. Hai ottenuto ${stars} ${stars === 1 ? "stella" : "stelle"}${recorded ? ": il risultato è nei record di questo livello." : "."}`,
  };
  return { title: "Grazie per aver giocato!", text: `Hai conosciuto il gioco con ${petName}. Se vuoi, puoi riprovare: le stelle arrivano quando vinci.` };
}
