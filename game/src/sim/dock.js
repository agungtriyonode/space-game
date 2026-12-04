// Docking: the visible end of an expedition. Entering Haven's radius slow
// starts a 1.5 s docking sequence — the ship eases onto the dock and the
// clamps close — and only then does the debrief open. Touching the radius
// never wins the game by itself.
import { TUNING } from '../core/consts.js';
import { dist } from '../core/mathx.js';
import { LOCATIONS } from './mapdata.js';
import { speedOf } from './ship.js';

export function createDock() {
  return { docking: false, progress: 0, done: false };
}

export function resetDock(dock) {
  dock.docking = false;
  dock.progress = 0;
  dock.done = false;
}

/**
 * One docking step. Returns 'docked' the frame the sequence finishes,
 * 'started' the frame it begins, else null. While docking, the ship is
 * eased to the dock point and the clock is held: a docking begun before
 * the storm closes still counts.
 */
export function stepDock(dock, ship, dt) {
  const haven = LOCATIONS.haven;
  const d = dist(ship.x, ship.y, haven.x, haven.y);
  if (!dock.docking) {
    if (d < TUNING.DOCK_RADIUS && speedOf(ship) < TUNING.DOCK_MAX_SPEED) {
      dock.docking = true;
      dock.progress = 0;
      return 'started';
    }
    return null;
  }
  dock.progress += dt / TUNING.DOCK_TIME;
  // Ease the ship onto the dock point (just below Haven's centre).
  const tx = haven.x;
  const ty = haven.y + 26;
  const k = Math.min(1, dt * 6);
  ship.x += (tx - ship.x) * k;
  ship.y += (ty - ship.y) * k;
  ship.vx *= 0.85;
  ship.vy *= 0.85;
  if (dock.progress >= 1) {
    dock.docking = false;
    dock.done = true;
    return 'docked';
  }
  return null;
}
