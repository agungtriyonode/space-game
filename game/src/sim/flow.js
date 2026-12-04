// Flow: the expedition's states and how it ends. Win = Veil scanned and
// docked at Haven before the storm closes. The three failures read the way
// Yuuki defined them: ADRIFT is fuel 0 AND no coast home (momentum still
// gets its chance), LOST is the storm closing outside Haven, BREAKUP is
// hull 0. The death-cam names the cause, the place, and the last decision.
import { TUNING } from '../core/consts.js';
import { dist } from '../core/mathx.js';
import { LOCATIONS } from './mapdata.js';
import { coastCanDock } from './returnplan.js';

export const FLOW_TITLE = 'title';
export const FLOW_BRIEFING = 'briefing';
export const FLOW_FLY = 'fly';
export const FLOW_PAUSED = 'paused';
export const FLOW_VICTORY = 'victory';
export const FLOW_RETURNED = 'returned'; // docked early, Veil unscanned
export const FLOW_ADRIFT = 'adrift';
export const FLOW_LOST = 'lost';
export const FLOW_BREAKUP = 'breakup';

export function createFlow() {
  return {
    state: FLOW_TITLE,
    lastDecision: 'Departed Haven with a full tank.',
    deathCam: null, // {cause, title, detail, location, fuel, time, distance, decision}
    adriftCheckAt: 0, // tick of the next coast check while fuel is 0
    dockedEarly: false,
  };
}

export function noteDecision(flow, text) {
  flow.lastDecision = text;
}

function nearestPlace(x, y) {
  let best = null;
  let bestD = Infinity;
  for (const id of Object.keys(LOCATIONS)) {
    const loc = LOCATIONS[id];
    const d = dist(x, y, loc.x, loc.y);
    if (d < bestD) {
      bestD = d;
      best = loc;
    }
  }
  return { place: best, distance: bestD };
}

function buildDeathCam(flow, ship, timeLeft, cause, title, detail) {
  const near = nearestPlace(ship.x, ship.y);
  const havenD = dist(ship.x, ship.y, LOCATIONS.haven.x, LOCATIONS.haven.y);
  flow.deathCam = {
    cause, title, detail,
    location: `${near.place.name} — ${near.distance.toFixed(0)} px away`,
    fuel: ship.fuel, time: Math.max(0, timeLeft),
    distance: havenD, decision: flow.lastDecision,
  };
}

export function failAdrift(flow, ship, timeLeft) {
  buildDeathCam(flow, ship, timeLeft, 'ADRIFT', 'ADRIFT — PROPULSION LOST',
    'Fuel exhausted before docking. Your return trajectory cannot reach Haven.');
  flow.state = FLOW_ADRIFT;
}

export function failLost(flow, ship, timeLeft) {
  buildDeathCam(flow, ship, timeLeft, 'LOST', 'LOST — THE STORM CLOSED HAVEN',
    'The solar storm sealed Haven while you were still out there.');
  flow.state = FLOW_LOST;
}

export function failBreakup(flow, ship, timeLeft) {
  buildDeathCam(flow, ship, timeLeft, 'BREAKUP', 'BREAKUP — HULL FAILURE',
    'The hull gave out. The Wayfarer came apart in the dust.');
  flow.state = FLOW_BREAKUP;
}

/**
 * Failure watch, run once per tick while flying. Returns the new flow state
 * when something ends the expedition, else null. Fuel 0 is checked against
 * the coast: while the ship can still drift home, it lives.
 */
export function checkFailures(flow, world, tick) {
  const ship = world.ship;
  if (world.dock.docking || world.dock.done) return null;
  if (ship.hull <= 0) {
    failBreakup(flow, ship, world.timeLeft);
    return flow.state;
  }
  if (world.timeLeft <= 0) {
    failLost(flow, ship, world.timeLeft);
    return flow.state;
  }
  if (ship.fuel <= 0 && tick >= flow.adriftCheckAt) {
    flow.adriftCheckAt = tick + 30; // re-check twice a second while drifting
    if (!coastCanDock(world)) {
      failAdrift(flow, ship, world.timeLeft);
      return flow.state;
    }
  }
  return null;
}

export function isEndState(state) {
  return (
    state === FLOW_VICTORY || state === FLOW_RETURNED ||
    state === FLOW_ADRIFT || state === FLOW_LOST || state === FLOW_BREAKUP
  );
}

export function isFlying(state) {
  return state === FLOW_FLY;
}

export function fuelReserveNote() {
  return `Keep ${Math.round(TUNING.RESERVE_FUEL * 100)}% fuel and ${TUNING.RESERVE_TIME}s in hand, or the window closes on you.`;
}
