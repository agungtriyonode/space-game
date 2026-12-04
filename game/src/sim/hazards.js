// Hazards: Vesper's ring debris and the Veil's radiation. Both are fully
// deterministic — debris orbits from the tick, so a fixed seed replays the
// same impacts; nothing here rolls dice at run time.
import { TUNING } from '../core/consts.js';
import { dist, len } from '../core/mathx.js';
import { LOCATIONS } from './mapdata.js';
import { streamFor } from '../core/rng.js';

export const DEBRIS_COUNT = 10;

export function createDebris(seed) {
  const rng = streamFor(seed, 'debris');
  const vesper = LOCATIONS.vesper;
  const chunks = [];
  for (let i = 0; i < DEBRIS_COUNT; i += 1) {
    chunks.push({
      angle: rng() * Math.PI * 2,
      radius: 96 + rng() * 44, // the ring band, just outside Vesper
      speed: (0.10 + rng() * 0.10) * (rng() < 0.5 ? 1 : -1), // rad/s, both ways
      size: 4 + rng() * 5,
      x: vesper.x, y: vesper.y,
    });
  }
  return chunks;
}

/** Advance debris one step; positions derive from the tick alone. */
export function stepDebris(debris, tick) {
  const vesper = LOCATIONS.vesper;
  for (const c of debris) {
    const a = c.angle + c.speed * (tick / 60);
    c.x = vesper.x + Math.cos(a) * c.radius;
    c.y = vesper.y + Math.sin(a) * c.radius * 0.42; // the ring is tilted
  }
}

/** Same step for a planner clone, which owns its own debris copies. */
export function stepDebrisClone(debris, tick, ship, dt) {
  stepDebris(debris, tick);
  // A clone that flies through the ring takes the same hits the real ship would.
  if (ship.invuln > 0) {
    ship.invuln = Math.max(0, ship.invuln - dt);
    return;
  }
  for (const c of debris) {
    if (dist(ship.x, ship.y, c.x, c.y) < c.size + 12) {
      ship.hull -= TUNING.DEBRIS_HIT_HULL;
      ship.invuln = TUNING.DEBRIS_INVULN;
      const d = Math.max(1, dist(ship.x, ship.y, LOCATIONS.vesper.x, LOCATIONS.vesper.y));
      const kx = (ship.x - LOCATIONS.vesper.x) / d;
      const ky = (ship.y - LOCATIONS.vesper.y) / d;
      ship.vx += kx * 30;
      ship.vy += ky * 30;
      break;
    }
  }
}

/**
 * Live debris collision check against the real ship. Returns true on a hit.
 * The knockback shoves the ship away from Vesper; the renderer's spark burst
 * and the shake read the same event.
 */
export function checkDebrisHit(debris, ship) {
  if (ship.invuln > 0) return false;
  for (const c of debris) {
    if (dist(ship.x, ship.y, c.x, c.y) < c.size + 12) {
      ship.hull -= TUNING.DEBRIS_HIT_HULL;
      ship.invuln = TUNING.DEBRIS_INVULN;
      const d = Math.max(1, dist(ship.x, ship.y, LOCATIONS.vesper.x, LOCATIONS.vesper.y));
      const kx = (ship.x - LOCATIONS.vesper.x) / d;
      const ky = (ship.y - LOCATIONS.vesper.y) / d;
      ship.vx += kx * 30;
      ship.vy += ky * 30;
      return true;
    }
  }
  return false;
}

export function speedOfShip(ship) {
  return len(ship.vx, ship.vy);
}
