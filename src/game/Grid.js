// Each listed heat visits a different ground before the final at level 100.
export const FIVE_JODI_LEVELS = [5, 10, 19, 28, 37, 46, 55, 64, 73, 82, 91, 100];
export const MAX_TEAMS = 5;

export function getGridLanes(rivalCount) {
  // Team zero is the player. The narrowest road allows ±6.55m at the axle.
  if (rivalCount === 4) return [0, -3.2, 3.2, -6.4, 6.4];
  if (rivalCount === 3) return [-1.75, 1.75, -5.25, 5.25];
  return [0, -4.6, 4.6];
}
