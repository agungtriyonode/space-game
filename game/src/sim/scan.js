// Scanning and harvesting. A scan needs the ship slow and close, and it takes
// real seconds off the storm window — time is the price of every discovery.
// Morrow adds a harvest step after its scan: hold E again to lift cryo-fuel.
import { TUNING } from '../core/consts.js';
import { dist } from '../core/mathx.js';
import { LOCATIONS } from './mapdata.js';
import { speedOf } from './ship.js';

export const SCAN_NONE = 0;
export const SCAN_SCANNING = 1;
export const SCAN_HARVESTING = 2;

export function createScan() {
  return {
    state: SCAN_NONE, targetId: null, progress: 0, duration: 0,
  };
}

/** Nearest scannable location in range, or null. Hidden locations don't count. */
export function scannableAt(ship, discovered, scanned) {
  if (speedOf(ship) >= TUNING.SCAN_MAX_SPEED) return null;
  for (const id of Object.keys(LOCATIONS)) {
    const loc = LOCATIONS[id];
    if (loc.scanTime <= 0) continue; // Haven has nothing to scan
    if (loc.hidden && !discovered.includes(id)) continue;
    if (scanned.includes(id)) continue;
    if (dist(ship.x, ship.y, loc.x, loc.y) <= loc.radius + TUNING.SCAN_RANGE) return loc;
  }
  return null;
}

/** Nearest location whose harvest is available (Morrow, scanned but unharvested). */
export function harvestableAt(ship, scanned, harvested) {
  if (speedOf(ship) >= TUNING.SCAN_MAX_SPEED) return null;
  const loc = LOCATIONS.morrow;
  if (!scanned.includes('morrow') || harvested.includes('morrow')) return null;
  if (dist(ship.x, ship.y, loc.x, loc.y) <= loc.radius + TUNING.SCAN_RANGE) return loc;
  return null;
}

/**
 * One scan step. `holdingE` is the E key. Returns an event string when a
 * scan or harvest completes ('scan:<id>' / 'harvest:morrow'), else null.
 * The Veil's radiation eats hull while its scan runs.
 */
export function stepScan(scan, ship, holdingE, discovered, scanned, harvested, dt) {
  if (!holdingE) {
    if (scan.state !== SCAN_NONE) {
      scan.state = SCAN_NONE;
      scan.targetId = null;
      scan.progress = 0;
    }
    return null;
  }
  if (scan.state === SCAN_NONE) {
    const harvest = harvestableAt(ship, scanned, harvested);
    if (harvest) {
      scan.state = SCAN_HARVESTING;
      scan.targetId = 'morrow';
      scan.duration = LOCATIONS.morrow.harvestTime;
      scan.progress = 0;
      return null;
    }
    const loc = scannableAt(ship, discovered, scanned);
    if (!loc) return null;
    scan.state = SCAN_SCANNING;
    scan.targetId = loc.id;
    scan.duration = loc.scanTime;
    scan.progress = 0;
    return null;
  }
  // Keep the conditions honest while the scan runs: drift out of range or
  // speed up and the scan stalls (progress holds, it does not reset).
  const loc = LOCATIONS[scan.targetId];
  const inRange = dist(ship.x, ship.y, loc.x, loc.y) <= loc.radius + TUNING.SCAN_RANGE;
  const slow = speedOf(ship) < TUNING.SCAN_MAX_SPEED;
  if (inRange && slow) {
    scan.progress += dt / scan.duration;
    if (scan.targetId === 'veil') {
      ship.hull = Math.max(0, ship.hull - TUNING.VEIL_RADIATION * dt);
    }
    if (scan.progress >= 1) {
      const done = scan.state === SCAN_HARVESTING ? 'harvest:morrow' : `scan:${scan.targetId}`;
      scan.state = SCAN_NONE;
      scan.targetId = null;
      scan.progress = 0;
      return done;
    }
  }
  return null;
}
