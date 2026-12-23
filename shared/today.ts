// «Oggi» per chi gioca: il giorno del calendario, nell'ora del suo dispositivo. Serve a quello che capita una volta al giorno.
export function dayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
