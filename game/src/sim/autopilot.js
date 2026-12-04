// The autopilot: one controller, used by the player's T/H keys, by the
// screenshot scenes, and — on a clone — by the return planner. Same physics,
// same controller, so a plan can never promise what the ship cannot do.
// It flies the route waypoints from lanes.js: steer to the waypoint, slow as
// it gets close, and brake to a stop inside the arrive radius.
import { TUNING } from '../core/consts.js';
import { clamp, dist, len } from '../core/mathx.js';
import { planRoute } from './lanes.js';

export function createAutopilot() {
  return {
    active: false, targetId: null, waypoints: [], wpIndex: 0,
    arrived: false,
  };
}

export function engageAutopilot(auto, sx, sy, targetId, unlockedLanes) {
  auto.active = true;
  auto.targetId = targetId;
  auto.waypoints = planRoute(sx, sy, targetId, unlockedLanes);
  auto.wpIndex = 0;
  auto.arrived = false;
}

export function disengageAutopilot(auto) {
  auto.active = false;
  auto.targetId = null;
  auto.waypoints = [];
  auto.wpIndex = 0;
}

/**
 * One autopilot step: returns the acceleration command {ax, ay} and the fuel
 * burn per second for this step, or null when idle/arrived. The controller
 * aims for a desired velocity toward the current waypoint (cruise speed far
 * away, slowing near it), then accelerates toward that velocity. Burn scales
 * with the commanded magnitude, so holding speed against dust drag costs
 * fuel the whole way — and much less inside a lane.
 */
export function autopilotCommand(auto, ship, dt, unlockedLanes, dragFn) {
  if (!auto.active || auto.waypoints.length === 0) return null;
  const wp = auto.waypoints[auto.wpIndex];
  const dx = wp.x - ship.x;
  const dy = wp.y - ship.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  const speed = len(ship.vx, ship.vy);
  const isLast = auto.wpIndex === auto.waypoints.length - 1;
  if (isLast && d < TUNING.ARRIVE_RADIUS && speed < TUNING.ARRIVE_SPEED) {
    auto.arrived = true;
    auto.active = false;
    return { ax: 0, ay: 0, burn: 0, arrived: true };
  }
  if (d < TUNING.ARRIVE_RADIUS && !isLast) {
    auto.wpIndex += 1;
    return autopilotCommand(auto, ship, dt, unlockedLanes, dragFn);
  }
  // An intermediate waypoint is flown through, not stopped at: pass within
  // a wide radius and move on at cruise speed.
  if (!isLast && d < 120) {
    auto.wpIndex += 1;
    return autopilotCommand(auto, ship, dt, unlockedLanes, dragFn);
  }
  // Desired speed: cruise far away, ease down near the waypoint.
  // Intermediate waypoints are flown through at cruise — only the final
  // one is braked for. Stopping at every waypoint bled the whole
  // expedition's time away (Veil→Haven took 28 s for 2,400 px).
  const want = isLast ? clamp(d * 1.2, 0, TUNING.CRUISE_SPEED) : TUNING.CRUISE_SPEED;
  const ux = d > 0.001 ? dx / d : 0;
  const uy = d > 0.001 ? dy / d : 0;
  const dvx = ux * want - ship.vx;
  const dvy = uy * want - ship.vy;
  // Proportional gain, plus feed-forward drag compensation: holding cruise
  // against the dust costs thrust, and without the feed-forward the ship
  // settles well below cruise (91 px/s in dust for a 112 command). The
  // compensation makes the cruise speed real, at the fuel price the dust
  // is supposed to charge.
  const k = 3.0;
  const drag = dragFn ? dragFn(ship.x, ship.y, unlockedLanes) : 0;
  let ax = dvx * k + drag * ship.vx;
  let ay = dvy * k + drag * ship.vy;
  const aMag = len(ax, ay);
  if (aMag > TUNING.THRUST) {
    const s = TUNING.THRUST / aMag;
    ax *= s;
    ay *= s;
  }
  const mag = len(ax, ay);
  const burn = mag < 0.5 ? 0 : TUNING.BURN * (mag / TUNING.THRUST);
  return { ax, ay, burn, arrived: false };
}

/** Distance from the ship to a target location id (centre to centre). */
export function distanceTo(ship, loc) {
  return dist(ship.x, ship.y, loc.x, loc.y);
}
