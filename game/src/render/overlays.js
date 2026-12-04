// The screens around the flight: title, briefing, pause, debrief, and the
// death-cam. The debrief and the death-cam are the record of the expedition —
// the score breakdown, the cause, the place, and the last decision that led
// there. Nothing here hides a failure behind a generic "game over".
import { LOCATIONS } from '../sim/mapdata.js';
import { text, wrapText, FONT_TITLE, FONT_BIG, FONT_UI, FONT_UI_SM, FONT_MONO } from './text.js';

function dim(ctx, viewW, viewH, alpha) {
  ctx.fillStyle = `rgba(3, 6, 12, ${alpha})`;
  ctx.fillRect(0, 0, viewW, viewH);
}

function panel(ctx, x, y, w, h, stroke) {
  ctx.fillStyle = 'rgba(4, 12, 22, 0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = stroke || '#4a6a8a';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
}

export function drawTitle(ctx, viewW, viewH, best) {
  dim(ctx, viewW, viewH, 0.45);
  text(ctx, 'WAYFARER', viewW / 2, viewH / 2 - 96, FONT_TITLE, '#e8f4ff', 'center');
  text(ctx, 'T H E   L A S T   R E T U R N', viewW / 2, viewH / 2 - 58, FONT_UI, '#9fe8ff', 'center');
  const lines = wrapText(ctx, 'How far do you dare to go — and can you make it back? Five worlds. One hundred seconds of storm. Every discovery spends the fuel you need to come home.', FONT_UI, 640);
  for (let i = 0; i < lines.length; i += 1) {
    text(ctx, lines[i], viewW / 2, viewH / 2 - 8 + i * 20, FONT_UI, '#cfe0f2', 'center');
  }
  text(ctx, 'WASD THRUST  ·  SPACE AFTERBURNER  ·  E SCAN  ·  CLICK A WORLD TO FLY THERE', viewW / 2, viewH / 2 + 62, FONT_UI_SM, '#8fa8c8', 'center');
  text(ctx, 'T AUTOPILOT  ·  H FLY HOME  ·  R RESTART  ·  P PAUSE', viewW / 2, viewH / 2 + 84, FONT_UI_SM, '#8fa8c8', 'center');
  const blink = Math.floor(Date.now() / 500) % 2 === 0;
  if (blink) text(ctx, 'PRESS ENTER TO BEGIN', viewW / 2, viewH / 2 + 132, FONT_UI, '#ffd166', 'center');
  if (best > 0) text(ctx, `BEST EXPEDITION: ${best}`, viewW / 2, viewH / 2 + 164, FONT_UI_SM, '#8fa8c8', 'center');
}

export function drawBriefing(ctx, viewW, viewH) {
  dim(ctx, viewW, viewH, 0.55);
  const w = 680;
  const x = (viewW - w) / 2;
  const y = viewH / 2 - 190;
  panel(ctx, x, y, w, 330, '#ffd166');
  text(ctx, 'EXPEDITION BRIEFING — WAYFARER-1', x + w / 2, y + 34, FONT_UI, '#ffd166', 'center');
  const body = [
    'Haven Station has 100 seconds before the solar storm seals it.',
    'Survey Cinder, Vesper, Morrow and the Veil. Bring the data home.',
    '',
    'CINDER opens the Haven–Vesper ion lane. VESPER reveals the Veil.',
    'MORROW hides cryo-fuel — a detour, not a stop on the way.',
    'THE VEIL holds 60 data — and radiation that eats your hull.',
    '',
    'The RETURN WINDOW is a live simulation of your trip home.',
    'OPEN means margin. TIGHT means you will make it — barely.',
    'CLOSED means you already cannot. Decide before it says so.',
    '',
    'Fuel 0 is not the end: if your momentum can still carry you',
    'to the dock, you live. If it cannot, you drift. Forever.',
  ];
  for (let i = 0; i < body.length; i += 1) {
    text(ctx, body[i], x + w / 2, y + 66 + i * 19, FONT_UI_SM, '#e8f4ff', 'center');
  }
  const blink = Math.floor(Date.now() / 500) % 2 === 0;
  if (blink) text(ctx, 'PRESS ENTER TO DEPART', viewW / 2, y + 330 - 24, FONT_UI, '#ffd166', 'center');
}

export function drawPaused(ctx, viewW, viewH) {
  dim(ctx, viewW, viewH, 0.6);
  text(ctx, 'PAUSED', viewW / 2, viewH / 2 - 10, FONT_BIG, '#e8f4ff', 'center');
  text(ctx, 'P OR ESC TO RESUME  ·  R TO RESTART THE EXPEDITION', viewW / 2, viewH / 2 + 26, FONT_UI_SM, '#8fa8c8', 'center');
}

export function drawRestartConfirm(ctx, viewW, viewH) {
  const w = 420;
  const h = 110;
  const x = (viewW - w) / 2;
  const y = viewH / 2 - h / 2;
  panel(ctx, x, y, w, h, '#ffd166');
  text(ctx, 'RESTART THE EXPEDITION?', x + w / 2, y + 34, FONT_UI, '#ffd166', 'center');
  text(ctx, 'Your current run will be lost. Press R again to confirm.', x + w / 2, y + 60, FONT_UI_SM, '#e8f4ff', 'center');
  text(ctx, 'Any other key cancels.', x + w / 2, y + 82, FONT_UI_SM, '#8fa8c8', 'center');
}

export function drawDebrief(ctx, world, viewW, viewH, victory) {
  dim(ctx, viewW, viewH, 0.62);
  const w = 640;
  const x = (viewW - w) / 2;
  const y = viewH / 2 - 210;
  const h = 400;
  panel(ctx, x, y, w, h, victory ? '#6ee6a0' : '#9fe8ff');
  const title = victory ? 'EXPEDITION COMPLETE — THE VEIL CAME HOME' : 'BACK AT HAVEN — BUT THE VEIL STAYS OUT THERE';
  text(ctx, title, x + w / 2, y + 36, FONT_UI, victory ? '#6ee6a0' : '#9fe8ff', 'center');
  const score = world.score;
  text(ctx, `SCORE  ${score.total} / 100`, x + w / 2, y + 78, FONT_BIG, '#e8f4ff', 'center');
  const rows = [
    ['Research data', `${score.data} / 115`, `${score.parts.data} pts`],
    ['Fuel brought home', `${world.ship.fuel.toFixed(0)} / 100`, `${score.parts.fuel} pts`],
    ['Time to spare', `${Math.max(0, world.timeLeft).toFixed(0)}s / 100s`, `${score.parts.time} pts`],
    ['Hull intact', `${Math.max(0, world.ship.hull).toFixed(0)} / 100`, `${score.parts.hull} pts`],
  ];
  for (let i = 0; i < rows.length; i += 1) {
    const ry = y + 116 + i * 26;
    text(ctx, rows[i][0], x + 40, ry, FONT_UI, '#cfe0f2', 'left');
    text(ctx, rows[i][1], x + w / 2 + 40, ry, FONT_MONO, '#e8f4ff', 'center');
    text(ctx, rows[i][2], x + w - 40, ry, FONT_MONO, '#9fe8ff', 'right');
  }
  text(ctx, 'WORLDS SURVEYED', x + 40, y + 240, FONT_UI_SM, '#8fa8c8', 'left');
  const names = world.discovery.scanned.map((id) => LOCATIONS[id].name).join('  ·  ') || '— none —';
  text(ctx, names, x + 40, y + 262, FONT_UI, '#e8f4ff', 'left');
  text(ctx, 'LANES OPENED', x + 40, y + 292, FONT_UI_SM, '#8fa8c8', 'left');
  const lanes = world.discovery.unlockedLanes.map((id) => id.toUpperCase().replace('-', ' — ')).join('  ·  ') || '— none —';
  text(ctx, lanes, x + 40, y + 314, FONT_UI, '#e8f4ff', 'left');
  text(ctx, victory ? 'The data is home. The Wayfarer flies again.' : 'The storm is over. The Veil is still waiting — fly again.', x + w / 2, y + 352, FONT_UI_SM, '#ffd166', 'center');
  const blink = Math.floor(Date.now() / 500) % 2 === 0;
  if (blink) text(ctx, 'PRESS ENTER OR R FOR A NEW EXPEDITION', viewW / 2, y + h - 18, FONT_UI_SM, '#e8f4ff', 'center');
}

export function drawDeathCam(ctx, world, viewW, viewH) {
  const dc = world.flow.deathCam;
  dim(ctx, viewW, viewH, 0.68);
  const w = 640;
  const x = (viewW - w) / 2;
  const y = viewH / 2 - 200;
  const h = 380;
  panel(ctx, x, y, w, h, '#ff6b6b');
  text(ctx, dc.title, x + w / 2, y + 38, FONT_UI, '#ff6b6b', 'center');
  const lines = wrapText(ctx, dc.detail, FONT_UI, w - 80);
  for (let i = 0; i < lines.length; i += 1) {
    text(ctx, lines[i], x + w / 2, y + 70 + i * 20, FONT_UI, '#e8f4ff', 'center');
  }
  const rows = [
    ['Last known position', dc.location],
    ['Fuel remaining', `${dc.fuel.toFixed(1)}`],
    ['Time remaining', `${dc.time.toFixed(0)}s`],
    ['Distance to Haven', `${dc.distance.toFixed(0)} px`],
    ['Last decision', dc.decision],
  ];
  for (let i = 0; i < rows.length; i += 1) {
    const ry = y + 132 + i * 28;
    text(ctx, rows[i][0], x + 40, ry, FONT_UI_SM, '#8fa8c8', 'left');
    const wrapped = wrapText(ctx, rows[i][1], FONT_UI_SM, w - 260);
    for (let j = 0; j < wrapped.length; j += 1) {
      text(ctx, wrapped[j], x + 240, ry + j * 16, FONT_UI_SM, '#e8f4ff', 'left');
    }
  }
  const blink = Math.floor(Date.now() / 500) % 2 === 0;
  if (blink) text(ctx, 'PRESS ENTER OR R TO FLY AGAIN', viewW / 2, y + h - 20, FONT_UI_SM, '#e8f4ff', 'center');
}
