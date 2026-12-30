// The first contact point is the same one used by the obstacle collision test.
export const HIT_REACH = 1.85;

export function jumpCue(racer, obstacles) {
  if (racer.isAirborne || racer.finished || racer.jumpCooldown > 0 || racer.speed < 3) return '';
  let soonest = Infinity;
  for (const obstacle of obstacles) {
    const seconds = (obstacle.raceDist - HIT_REACH - racer.distance) / racer.speed;
    if (seconds < 0.08 || seconds > 1.18 || seconds >= soonest || obstacle.resolvedBy.has(racer)) continue;
    const lane = racer.lateral + racer.lateralVel * Math.min(seconds, 0.33);
    if (Math.abs(obstacle.lateral - lane) < obstacle.halfW + 0.72) soonest = seconds;
  }
  return soonest <= 0.59 ? 'jump' : Number.isFinite(soonest) ? 'approach' : '';
}
