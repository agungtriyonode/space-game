// The ship: one body in the dust field. Thrust, drag, burn and the speed cap
// live here and nowhere else — the autopilot and the return planner both steer
// through this same step, so a plan can never promise what the ship cannot do.
import { TUNING } from '../core/consts.js';
import { distToSegment, len } from '../core/mathx.js';

export function createShip() {
  return {
    x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: TUNING.FUEL_MAX, hull: TUNING.HULL_MAX,
    thrusting: false, afterburner: false, thrustMag: 0,
    invuln: 0, trail: [],
  };
}

export function resetShip(ship, x, y) {
  ship.x = x;
  ship.y = y;
  ship.vx = 0;
  ship.vy = 0;
  ship.angle = -Math.PI / 2;
  ship.fuel = TUNING.FUEL_MAX;
  ship.hull = TUNING.HULL_MAX;
  ship.thrusting = false;
  ship.afterburner = false;
  ship.thrustMag = 0;
  ship.invuln = 0;
  ship.trail.length = 0;
}

/**
 * One physics step. `accel` is the commanded acceleration vector {x, y} in
 * px/s^2 (already clamped to thrust or afterburner limits by the caller);
 * `burn` is the fuel that command costs per second. Drag always applies.
 * Returns the fuel actually burned this step.
 */
export function stepShip(ship, dt, accel, burn, drag) {
  ship.thrusting = burn > 0 && ship.fuel > 0;
  ship.thrustMag = burn > 0 ? 1 : 0;
  if (ship.thrusting) {
    ship.vx += accel.x * dt;
    ship.vy += accel.y * dt;
  }
  // Dust (or lane) drag: exponential decay, so coasting bleeds speed and
  // distance always costs fuel — the whole point of the dust field.
  const decay = Math.exp(-drag * dt);
  ship.vx *= decay;
  ship.vy *= decay;
  const speed = len(ship.vx, ship.vy);
  if (speed > TUNING.MAX_SPEED) {
    const s = TUNING.MAX_SPEED / speed;
    ship.vx *= s;
    ship.vy *= s;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (speed > 5) ship.angle = Math.atan2(ship.vy, ship.vx);
  if (ship.invuln > 0) ship.invuln = Math.max(0, ship.invuln - dt);
  // Burn fuel only while thrusting; an empty tank means no thrust at all.
  let used = 0;
  if (ship.thrusting) {
    used = Math.min(ship.fuel, burn * dt);
    ship.fuel -= used;
  }
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 42) ship.trail.shift();
  return used;
}

/** True when the ship is inside a lane corridor (within halfWidth). */
export function inLane(x, y, lane, endpoints) {
  const a = endpoints[lane.from];
  const b = endpoints[lane.to];
  const hit = distToSegment(x, y, a.x, a.y, b.x, b.y);
  return hit.d <= lane.halfWidth ? hit : null;
}

export function speedOf(ship) {
  return len(ship.vx, ship.vy);
}
