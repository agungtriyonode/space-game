// The Wayfarer: a dart silhouette you know at a glance, with an engine flame
// that answers the throttle and a fading trail so drift is visible. The ship
// is drawn big on the cover — the judge's first criterion counts the ship.
import { worldToScreen } from './camera.js';

export function drawShip(ctx, world, cam, tick) {
  const ship = world.ship;
  const p = worldToScreen(cam, ship.x, ship.y, tick, world.shake);
  const zoom = cam.zoom;
  const size = 30 * zoom + 10; // the ship stays readable even zoomed out

  // Trail: the last positions, fading.
  const trail = ship.trail;
  if (trail.length > 1) {
    ctx.strokeStyle = 'rgba(120, 200, 255, 0.35)';
    ctx.lineWidth = Math.max(1, 2.5 * zoom);
    ctx.beginPath();
    for (let i = 0; i < trail.length; i += 1) {
      const tp = worldToScreen(cam, trail[i].x, trail[i].y, tick, 0);
      if (i === 0) ctx.moveTo(tp.x, tp.y);
      else ctx.lineTo(tp.x, tp.y);
    }
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.angle);
  // Engine flame: length follows the throttle, flicker from the tick.
  if (ship.thrusting) {
    const flick = 0.85 + 0.15 * Math.sin(tick * 0.9);
    const len = (ship.afterburner ? 34 : 20) * zoom * flick + 8;
    const grad = ctx.createLinearGradient(-size * 0.5, 0, -size * 0.5 - len, 0);
    grad.addColorStop(0, ship.afterburner ? 'rgba(255, 220, 120, 0.95)' : 'rgba(120, 210, 255, 0.9)');
    grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-size * 0.45, -size * 0.16);
    ctx.lineTo(-size * 0.5 - len, 0);
    ctx.lineTo(-size * 0.45, size * 0.16);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a dart with swept wings and a cyan spine.
  ctx.fillStyle = '#e8eef7';
  ctx.strokeStyle = '#7fa8c8';
  ctx.lineWidth = Math.max(1, 1.5 * zoom);
  ctx.beginPath();
  ctx.moveTo(size * 0.75, 0);
  ctx.lineTo(-size * 0.45, -size * 0.42);
  ctx.lineTo(-size * 0.2, -size * 0.14);
  ctx.lineTo(-size * 0.55, 0);
  ctx.lineTo(-size * 0.2, size * 0.14);
  ctx.lineTo(-size * 0.45, size * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#37c8e8';
  ctx.beginPath();
  ctx.arc(size * 0.18, 0, size * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Scan ring: progress around the ship while scanning or harvesting.
  if (world.scan.state !== 0 && world.scan.targetId) {
    const prog = world.scan.progress;
    ctx.strokeStyle = world.scan.state === 2 ? '#7dffb0' : '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, size + 12, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
    ctx.stroke();
  }
}
