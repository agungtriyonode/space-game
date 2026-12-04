// Small vector and scalar helpers. Everything here is pure and allocation-light:
// the hot path reuses scratch objects instead of creating vectors per step.
export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function dist(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

export function len(x, y) {
  return Math.sqrt(x * x + y * y);
}

/** Distance from point (px, py) to the segment (ax, ay)-(bx, by). */
export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  let t = l2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / l2;
  t = clamp(t, 0, 1);
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return { d: dist(px, py, cx, cy), cx, cy, t };
}

/** Angle of (x, y) in radians. */
export function angleOf(x, y) {
  return Math.atan2(y, x);
}
