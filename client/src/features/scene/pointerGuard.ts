// Regola pura del multi-touch: la scena segue un dito alla volta.

/**
 * Decide se un nuovo tocco può prendere il controllo della scena mentre un altro dito è già attivo.
 * Un secondo dito viene ignorato. Un puntatore primario viene invece accettato: se è primario non ci
 * sono altri dita sullo schermo, quindi quello registrato è rimasto appeso (evento di rilascio perso).
 */
export function acceptsPointerDown(
  active: { id: number; down: boolean } | null,
  pointerId: number,
  isPrimary: boolean,
): boolean {
  if (!active || !active.down || active.id === pointerId) return true;
  return isPrimary;
}
