// Text helpers: one font stack, one place. The game loads no font files —
// canvas system fonts only — so nothing here can ever make a network request.
export const FONT_UI = '600 13px "Segoe UI", system-ui, sans-serif';
export const FONT_UI_SM = '600 11px "Segoe UI", system-ui, sans-serif';
export const FONT_BIG = '800 44px "Segoe UI", system-ui, sans-serif';
export const FONT_TITLE = '800 64px "Segoe UI", system-ui, sans-serif';
export const FONT_MONO = '600 12px ui-monospace, "Cascadia Mono", Consolas, monospace';
export const FONT_MONO_BIG = '700 16px ui-monospace, "Cascadia Mono", Consolas, monospace';

export function text(ctx, str, x, y, font, color, align) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

export function textWidth(ctx, str, font) {
  ctx.font = font;
  return ctx.measureText(str).width;
}

/** Word-wrap a string to maxWidth; returns the lines. */
export function wrapText(ctx, str, font, maxWidth) {
  ctx.font = font;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line === '' ? w : `${line} ${w}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}
