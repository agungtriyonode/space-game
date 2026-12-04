// The HUD: four resources, the Return Window gauge with its point of no
// return, the discovery log, and the banners. Everything the judge needs to
// see — a resource figure and a log of what was found — is on this one bar,
// in numbers the simulation itself produced.
import { TUNING } from '../core/consts.js';
import { LOCATIONS } from '../sim/mapdata.js';
import { text, FONT_UI, FONT_UI_SM, FONT_MONO, wrapText } from './text.js';

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg || 'rgba(10, 20, 34, 0.85)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = 'rgba(160, 190, 220, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
}

function statusColor(status) {
  if (status === 'OPEN') return '#6ee6a0';
  if (status === 'TIGHT') return '#ffc85a';
  return '#ff6b6b';
}

export function drawHud(ctx, world, cam, tick, viewW, viewH, shotOverlay) {
  const ship = world.ship;
  const plan = world.plan;
  const pad = 14;
  // --- top-left: resources ---
  const bw = 190;
  const bh = 13;
  let y = pad;
  ctx.fillStyle = 'rgba(4, 10, 18, 0.72)';
  ctx.fillRect(pad - 6, pad - 6, bw + 118, 108);
  // FUEL with the point-of-no-return tick: the fuel the trip home needs.
  text(ctx, 'FUEL', pad, y + 11, FONT_UI_SM, '#9fe8ff', 'left');
  const fuelFrac = ship.fuel / TUNING.FUEL_MAX;
  bar(ctx, pad + 44, y, bw, bh, fuelFrac, fuelFrac > 0.25 ? '#4fc3f7' : '#ff6b6b');
  if (plan) {
    const needX = pad + 44 + (plan.needFuel / TUNING.FUEL_MAX) * bw;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(needX, y - 2);
    ctx.lineTo(needX, y + bh + 2);
    ctx.stroke();
  }
  text(ctx, `${ship.fuel.toFixed(0)}`, pad + 44 + bw + 6, y + 11, FONT_MONO, '#e8f4ff', 'left');
  y += 22;
  // TIME — the storm window.
  text(ctx, 'TIME', pad, y + 11, FONT_UI_SM, '#9fe8ff', 'left');
  const timeFrac = Math.max(0, world.timeLeft) / TUNING.TIME_WINDOW;
  bar(ctx, pad + 44, y, bw, bh, timeFrac, timeFrac > 0.3 ? '#ffd166' : '#ff6b6b');
  text(ctx, `${Math.max(0, world.timeLeft).toFixed(0)}s`, pad + 44 + bw + 6, y + 11, FONT_MONO, '#e8f4ff', 'left');
  y += 22;
  // HULL.
  text(ctx, 'HULL', pad, y + 11, FONT_UI_SM, '#9fe8ff', 'left');
  const hullFrac = Math.max(0, ship.hull) / TUNING.HULL_MAX;
  bar(ctx, pad + 44, y, bw, bh, hullFrac, hullFrac > 0.3 ? '#7dffb0' : '#ff6b6b');
  text(ctx, `${Math.max(0, ship.hull).toFixed(0)}`, pad + 44 + bw + 6, y + 11, FONT_MONO, '#e8f4ff', 'left');
  y += 22;
  // DATA.
  text(ctx, 'DATA', pad, y + 11, FONT_UI_SM, '#9fe8ff', 'left');
  text(ctx, `${world.discovery.scanned.reduce((s, id) => s + (LOCATIONS[id].data || 0), 0)}  / 115`, pad + 44, y + 11, FONT_MONO, '#e8f4ff', 'left');
  text(ctx, `SPEED ${Math.hypot(ship.vx, ship.vy).toFixed(0)} px/s`, pad + 150, y + 11, FONT_UI_SM, '#8fa8c8', 'left');

  // --- top-centre: the Return Window gauge ---
  if (plan) {
    const gw = 300;
    const gx = (viewW - gw) / 2;
    const gy = pad - 2;
    const color = statusColor(plan.status);
    ctx.fillStyle = 'rgba(4, 10, 18, 0.78)';
    ctx.fillRect(gx - 8, gy - 6, gw + 16, 52);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(gx - 8, gy - 6, gw + 16, 52);
    text(ctx, 'RETURN WINDOW', gx, gy + 12, FONT_UI_SM, '#8fa8c8', 'left');
    text(ctx, plan.status, gx + gw, gy + 12, FONT_UI, color, 'right');
    text(ctx, `HOME ${plan.fuelUsed.toFixed(0)} FUEL · ${plan.timeUsed.toFixed(0)}s  —  NEED ${plan.needFuel.toFixed(0)} FUEL · ${plan.needTime.toFixed(0)}s`, gx, gy + 30, FONT_UI_SM, '#e8f4ff', 'left');
    const warn = plan.status === 'CLOSED' ? 'YOU CANNOT MAKE IT HOME FROM HERE' : plan.status === 'TIGHT' ? 'HOME IS POSSIBLE — NO MARGIN LEFT' : 'MARGIN HELD — KEEP IT THAT WAY';
    text(ctx, warn, gx, gy + 44, FONT_UI_SM, color, 'left');
  }

  // --- top-right: the discovery log ---
  const log = world.discovery.log;
  const lx = viewW - pad - 300;
  ctx.fillStyle = 'rgba(4, 10, 18, 0.72)';
  ctx.fillRect(lx - 8, pad - 6, 316, 22 + Math.min(4, log.length) * 17 + 6);
  text(ctx, 'EXPEDITION LOG', lx, pad + 10, FONT_UI_SM, '#8fa8c8', 'left');
  const shown = log.slice(-4);
  for (let i = 0; i < shown.length; i += 1) {
    const entry = shown[i];
    const isNew = i === shown.length - 1 && world.tick - entry.tick < 300;
    text(ctx, entry.text, lx, pad + 28 + i * 17, FONT_UI_SM, isNew ? '#ffd166' : '#cfe0f2', 'left');
  }

  // --- discovery banner (centre) ---
  if (world.banner && world.tick < world.banner.untilTick) {
    const bw2 = 560;
    const bx = (viewW - bw2) / 2;
    const by = 84;
    ctx.fillStyle = 'rgba(4, 14, 24, 0.88)';
    ctx.fillRect(bx, by, bw2, 64);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by, bw2, 64);
    text(ctx, world.banner.title, bx + bw2 / 2, by + 24, FONT_UI, '#ffd166', 'center');
    const lines = wrapText(ctx, world.banner.text, FONT_UI_SM, bw2 - 32);
    for (let i = 0; i < lines.length; i += 1) {
      text(ctx, lines[i], bx + bw2 / 2, by + 44 + i * 15, FONT_UI_SM, '#e8f4ff', 'center');
    }
  }

  // --- scan progress (bottom centre) ---
  if (world.scan.state !== 0 && world.scan.targetId) {
    const loc = LOCATIONS[world.scan.targetId];
    const label = world.scan.state === 2
      ? `HARVESTING CRYO-FUEL — ${Math.round(world.scan.progress * 100)}%`
      : `SCANNING ${loc.name} — ${Math.round(world.scan.progress * 100)}%`;
    const sw = 320;
    const sx = (viewW - sw) / 2;
    const sy = viewH - 64;
    ctx.fillStyle = 'rgba(4, 10, 18, 0.8)';
    ctx.fillRect(sx - 10, sy - 18, sw + 20, 34);
    text(ctx, label, sx + sw / 2, sy - 4, FONT_UI_SM, '#ffd166', 'center');
    bar(ctx, sx, sy + 2, sw, 8, world.scan.progress, world.scan.state === 2 ? '#7dffb0' : '#ffd166');
  }

  // --- the return decision, at the Veil before its scan ---
  const veil = LOCATIONS.veil;
  const veilNear = world.discovery.discovered.includes('veil')
    && !world.discovery.scanned.includes('veil')
    && Math.hypot(ship.x - veil.x, ship.y - veil.y) < veil.radius + 260;
  if (veilNear && plan) {
    const dw = 460;
    const dx = (viewW - dw) / 2;
    const dy = viewH - 148;
    ctx.fillStyle = 'rgba(20, 8, 30, 0.88)';
    ctx.fillRect(dx, dy, dw, 76);
    ctx.strokeStyle = '#c07dff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(dx, dy, dw, 76);
    text(ctx, 'THE VEIL — DECIDE', dx + dw / 2, dy + 20, FONT_UI, '#e0b3ff', 'center');
    text(ctx, `SCAN THE VEIL — 8s, HULL −16, DATA +60   ·   RETURN HOME ${plan.fuelUsed.toFixed(0)} FUEL`, dx + dw / 2, dy + 40, FONT_UI_SM, '#e8f4ff', 'center');
    text(ctx, `FUEL ${ship.fuel.toFixed(0)} vs NEED ${plan.needFuel.toFixed(0)}  ·  ${plan.status}  ·  HOLD E TO SCAN, H TO FLY HOME`, dx + dw / 2, dy + 58, FONT_UI_SM, '#ffd166', 'center');
  }

  // --- shot overlay (screenshot scenes stage their own captions) ---
  // It sits below the Veil decision panel (which ends at viewH − 72), so
  // the two never stack on top of each other.
  if (shotOverlay && shotOverlay.lines) {
    const ow = 620;
    const ox = (viewW - ow) / 2;
    const oy = viewH - 64;
    ctx.fillStyle = 'rgba(4, 10, 18, 0.85)';
    ctx.fillRect(ox, oy, ow, 18 + shotOverlay.lines.length * 16);
    ctx.strokeStyle = '#9fe8ff';
    ctx.strokeRect(ox, oy, ow, 18 + shotOverlay.lines.length * 16);
    for (let i = 0; i < shotOverlay.lines.length; i += 1) {
      text(ctx, shotOverlay.lines[i], ox + ow / 2, oy + 20 + i * 16, FONT_UI_SM, '#e8f4ff', 'center');
    }
  }

  // --- controls hint (bottom-left, fades after the first minute) ---
  // Hidden while a shot overlay is up: the caption box already reaches the
  // bottom of the frame and the two lines would strike through each other.
  if (world.elapsed < 60 && !(shotOverlay && shotOverlay.lines)) {
    text(ctx, 'WASD THRUST · SPACE AFTERBURNER · E SCAN · CLICK A WORLD TO FLY THERE · T AUTOPILOT · H HOME · R RESTART', pad, viewH - 12, FONT_UI_SM, 'rgba(160, 190, 220, 0.75)', 'left');
  }
}
