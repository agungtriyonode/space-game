// Lanes: geometry, drag lookup, and the route graph the autopilot (and the
// return planner, through the same code) flies. A lane is a straight corridor
// between two locations; inside it drag drops to lane drag, so the same
// distance costs roughly 40% less fuel — a lane must be worth steering for.
import { TUNING } from '../core/consts.js';
import { dist, distToSegment } from '../core/mathx.js';
import { LANES, LOCATIONS } from './mapdata.js';
import { inLane } from './ship.js';

export function laneEndpoints() {
  const out = {};
  for (const id of Object.keys(LOCATIONS)) {
    out[id] = { x: LOCATIONS[id].x, y: LOCATIONS[id].y };
  }
  return out;
}

/** Drag at a point: lane drag inside any unlocked corridor, dust drag elsewhere. */
export function dragAtPoint(x, y, unlockedLanes) {
  const ends = laneEndpoints();
  for (const id of unlockedLanes) {
    const lane = LANES[id];
    if (lane && inLane(x, y, lane, ends)) return TUNING.DRAG_LANE;
  }
  return TUNING.DRAG_DUST;
}

/** Is the ship inside any unlocked lane right now? Returns the lane or null. */
export function currentLane(x, y, unlockedLanes) {
  const ends = laneEndpoints();
  for (const id of unlockedLanes) {
    const lane = LANES[id];
    if (lane && inLane(x, y, lane, ends)) return lane;
  }
  return null;
}

/**
 * Route waypoints from (sx, sy) to a target location id, over the location
 * graph. Edges are direct flights (dust drag, cost = distance) and unlocked
 * lane edges (cost = distance * 0.4, because lane drag is cheaper). Dijkstra
 * over five nodes is trivial, and it makes the autopilot genuinely use a lane
 * instead of cutting the corner through the dust.
 */
export function planRoute(sx, sy, targetId, unlockedLanes) {
  const ids = Object.keys(LOCATIONS);
  const start = 'ship';
  const nodes = [start, ...ids];
  const pos = { ship: { x: sx, y: sy } };
  for (const id of ids) pos[id] = { x: LOCATIONS[id].x, y: LOCATIONS[id].y };

  const laneEdge = (a, b) => {
    for (const id of unlockedLanes) {
      const lane = LANES[id];
      if ((lane.from === a && lane.to === b) || (lane.from === b && lane.to === a)) return true;
    }
    return false;
  };
  const edgeCost = (a, b) => {
    const d = dist(pos[a].x, pos[a].y, pos[b].x, pos[b].y);
    return laneEdge(a, b) ? d * 0.4 : d;
  };

  const distTo = {};
  const prev = {};
  const done = new Set();
  for (const n of nodes) distTo[n] = Infinity;
  distTo[start] = 0;
  for (;;) {
    let best = null;
    let bestD = Infinity;
    for (const n of nodes) {
      if (!done.has(n) && distTo[n] < bestD) {
        bestD = distTo[n];
        best = n;
      }
    }
    if (best === null || best === targetId) break;
    done.add(best);
    for (const n of nodes) {
      if (n === best || done.has(n)) continue;
      const c = distTo[best] + edgeCost(best, n);
      if (c < distTo[n]) {
        distTo[n] = c;
        prev[n] = best;
      }
    }
  }
  // Walk back from the target; waypoints are location centres, in order.
  const path = [];
  let cur = targetId;
  let guard = 0;
  while (cur !== undefined && cur !== start && guard < 8) {
    path.unshift(cur);
    cur = prev[cur];
    guard += 1;
  }
  // A lane leg is flown along its corridor: insert the lane's midpoint as a
  // waypoint so the autopilot enters the corridor instead of crossing it.
  const waypoints = [];
  let from = { x: sx, y: sy };
  for (const id of path) {
    const to = pos[id];
    const lane = laneBetween(from, to, unlockedLanes);
    if (lane) {
      const mid = midpointOnLane(from, to, lane);
      if (mid) waypoints.push(mid);
    }
    waypoints.push({ x: to.x, y: to.y, id });
    from = to;
  }
  return waypoints;
}

function laneBetween(from, to, unlockedLanes) {
  for (const id of unlockedLanes) {
    const lane = LANES[id];
    const a = LOCATIONS[lane.from];
    const b = LOCATIONS[lane.to];
    const same =
      (Math.abs(from.x - a.x) < 1 && Math.abs(from.y - a.y) < 1 && Math.abs(to.x - b.x) < 1 && Math.abs(to.y - b.y) < 1) ||
      (Math.abs(from.x - b.x) < 1 && Math.abs(from.y - b.y) < 1 && Math.abs(to.x - a.x) < 1 && Math.abs(to.y - a.y) < 1);
    if (same) return lane;
  }
  return null;
}

/** The point on a lane's centre line nearest the ship: the corridor entry. */
function midpointOnLane(from, to, lane) {
  const a = LOCATIONS[lane.from];
  const b = LOCATIONS[lane.to];
  const hit = distToSegment(from.x, from.y, a.x, a.y, b.x, b.y);
  // Only insert the entry point when the ship is actually off the corridor.
  if (hit.d <= lane.halfWidth) return null;
  return { x: hit.cx, y: hit.cy };
}
