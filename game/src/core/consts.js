// WAYFARER: THE LAST RETURN — tuning constants. One place holds every number the
// designers (Yuuki + Mecha) locked, so balance lives here and nowhere else.
export const TUNING = {
  // Ship physics (px, seconds, fuel units).
  THRUST: 60, // px/s^2, normal thrust
  AFTERBURNER_THRUST: 108, // px/s^2
  DRAG_DUST: 0.5, // /s, drag of the dust field (fuel cost grows with distance)
  DRAG_LANE: 0.2, // /s, drag inside an unlocked lane corridor
  BURN: 3.0, // fuel/s at full normal thrust, scaled by input magnitude
  BURN_AFTERBURNER: 6.0, // fuel/s at full afterburner, scaled by input magnitude
  MAX_SPEED: 120, // px/s
  // Resources.
  FUEL_MAX: 100,
  HULL_MAX: 100,
  TIME_WINDOW: 100, // seconds: the solar storm closes Haven
  // Return Window reserves: OPEN needs both.
  RESERVE_FUEL: 0.15, // 15% of the fuel the return itself costs
  RESERVE_TIME: 10, // seconds, 10% of the 100 s window
  // Scan / harvest.
  SCAN_RANGE: 200, // px beyond a body's radius
  SCAN_MAX_SPEED: 40, // px/s: must be nearly still to scan
  // Docking.
  DOCK_RADIUS: 70, // px from Haven centre
  DOCK_MAX_SPEED: 30, // px/s
  DOCK_TIME: 1.5, // seconds the visible docking sequence takes
  // Autopilot.
  CRUISE_SPEED: 112, // px/s — near the 120 cap, so long legs stay fast
  ARRIVE_RADIUS: 60, // px: close enough to call a waypoint reached
  ARRIVE_SPEED: 25, // px/s
  // Hazards.
  DEBRIS_HIT_HULL: 6, // hull lost per ring-debris impact
  DEBRIS_INVULN: 1.0, // seconds of grace after a hit
  VEIL_RADIATION: 2.0, // hull/s while scanning the Veil
  // Return planner.
  PLAN_MAX_STEPS: 3000, // 50 s of simulated flight at 60 Hz
  PLAN_HZ: 10, // recompute the displayed plan this often in live play
  // Scores (normalised 0-100): data 40, fuel 25, time 20, hull 15.
  SCORE_DATA_MAX: 115, // 10 + 25 + 20 + 60, every discovery
  SCORE_W_DATA: 40,
  SCORE_W_FUEL: 25,
  SCORE_W_TIME: 20,
  SCORE_W_HULL: 15,
};

export const STEP = 1 / 60; // fixed simulation step, seconds
export const WORLD_SEED = 20261204; // fixed map seed: every run is the same world
