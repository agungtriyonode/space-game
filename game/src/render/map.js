// Map markers: location names, target rings, and the edge arrow that points
// at an off-screen target. The map never opens a second screen — the timer
// keeps running, so everything the player needs is on this one view.
import { LOCATIONS } from '../sim/mapdata.js';
import { worldToScreen } from './camera.js';
import { text, FONT_UI, FONT_UI_SM } from './text.js';

export function drawMapMarkers(ctx, world, cam, tick) {
  const discovered = world.discovery.discovered;
  for (const id of Object.keys(LOCATIONS)) {
    const loc = LOCATIONS[id];
    if (loc.hidden && !discovered.includes(id)) continue;
    const p = worldToScreen(cam, loc.x, loc.y, tick, 0);
    const r = loc.radius * cam.zoom;
    const onScreen = p.x > -60 && p.x < cam.viewW + 60 && p.y > -60 && p.y < cam.viewH + 60;
    if (!onScreen) continue;
    const isTarget = world.targetId === id;
    const scanned = world.discovery.scanned.includes(id);
    // Name plate above the body — clamped on screen, and skipped where it
    // would land on top of the HUD (the top band and the log panel).
    const label = scanned ? `${loc.name} ✓` : loc.name;
    ctx.font = FONT_UI;
    const w = ctx.measureText(label).width + 12;
    const plateY = p.y - r - 30;
    const plateX = Math.max(w / 2 + 4, Math.min(cam.viewW - w / 2 - 4, p.x));
    const inHudBand = plateY < 132;
    if (!inHudBand) {
      ctx.fillStyle = isTarget ? 'rgba(20, 60, 80, 0.85)' : 'rgba(4, 10, 18, 0.7)';
      ctx.fillRect(plateX - w / 2, plateY, w, 18);
      text(ctx, label, plateX, plateY + 13, FONT_UI, isTarget ? '#9fe8ff' : '#cfe0f2', 'center');
    }
    // Target ring.
    if (isTarget) {
      ctx.strokeStyle = '#9fe8ff';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 12 + Math.sin(tick * 0.08) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Scan hint when in range and slow.
    if (!scanned && loc.scanTime > 0) {
      const d = Math.hypot(world.ship.x - loc.x, world.ship.y - loc.y);
      const speed = Math.hypot(world.ship.vx, world.ship.vy);
      if (d <= loc.radius + 200 && speed < 40) {
        text(ctx, 'HOLD E — SCAN', p.x, p.y + r + 20, FONT_UI_SM, '#ffd166', 'center');
      }
    }
  }
  // The Veil, still unknown: a faint "?" where the signal will be — only
  // after Vesper's scan the real marker appears (drawn above).
  // Off-screen target arrow.
  if (world.targetId) {
    const loc = LOCATIONS[world.targetId];
    const p = worldToScreen(cam, loc.x, loc.y, tick, 0);
    const m = 26;
    if (p.x < m || p.x > cam.viewW - m || p.y < m || p.y > cam.viewH - m) {
      const cx = Math.max(m, Math.min(cam.viewW - m, p.x));
      const cy = Math.max(m, Math.min(cam.viewH - m, p.y));
      const ang = Math.atan2(p.y - cy, p.x - cx);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = '#9fe8ff';
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-8, -8);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      text(ctx, loc.name, cx, cy - 14, FONT_UI_SM, '#9fe8ff', 'center');
    }
  }
}
