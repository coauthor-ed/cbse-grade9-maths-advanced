// ShuffleGrowthKit.js - shared kit for the L03 shuffle-growth scenes (SVG data scenes).
// The playlist strip, the order-count odometer and the per-step factor bars. Pure markup and
// maths helpers: no scene state lives here. The odometer shows the number of distinct play
// orders of the songs currently on the strip; orderCount(0) is the one empty order, which the
// backward scene needs and the forward scene (whose first beat is an empty strip) does not use.
import { cushionRect, fill, tone } from 'simulations/base/kit/SimSvg.js';
import { fmtNum } from 'simulations/base/kit/SimText.js';
import { tabularSvg } from 'simulations/base/kit/SimMorphSvg.js';
import { ease } from 'simulations/base/kit/SimAnim.js';

export const MAX_SONGS = 10;

// Play orders of 1, 2, ... 10 songs.
export const ORDER_COUNTS = [1, 2, 6, 24, 120, 720, 5040, 40320, 362880, 3628800];

// Play orders of n songs. n = 0 is the single empty order, so a walk down ends on 1.
export function orderCount(n) {
  if (n <= 0) return 1;
  return ORDER_COUNTS[Math.min(n, ORDER_COUNTS.length) - 1];
}

// The value the odometer shows t seconds into a roll of dur seconds: it lands exactly on `to`.
export function rollValue(from, to, t, dur) {
  const p = dur > 0 ? Math.max(0, Math.min(1, t / dur)) : 1;
  if (p >= 1) return to;
  return Math.round(from + (to - from) * ease.inOutCubic(p));
}

// Chip geometry of one strip row: the chip width is fixed by the room for the whole playlist,
// so the strip never reflows as songs are added or taken away.
export function stripGeom(o = {}) {
  const max = o.max ?? MAX_SONGS;
  const gap = o.gap ?? 8;
  const w = o.w ?? 0;
  const cw = o.chipW ?? Math.max(26, (w - gap * (max - 1)) / max);
  const total = cw * max + gap * (max - 1);
  const x0 = o.x ?? (w ? (w - total) / 2 : 0);
  return { max, gap, chipW: cw, x0, total };
}

// A tiny drawn quaver: a note needs no font glyph.
function noteGlyph(cx, cy, s, col) {
  return `<ellipse cx="${(cx - 2.4 * s).toFixed(1)}" cy="${cy.toFixed(1)}" rx="${(3.4 * s).toFixed(1)}" ry="${(2.6 * s).toFixed(1)}" ${fill(col)}/>`
    + `<rect x="${(cx + 0.4 * s).toFixed(1)}" y="${(cy - 8.5 * s).toFixed(1)}" width="${(1.3 * s).toFixed(1)}" height="${(8.5 * s).toFixed(1)}" rx="${(0.6 * s).toFixed(1)}" ${fill(col)}/>`;
}

// The first n song chips of the playlist. o: { x, y, w, h, gap, max, tone }.
export function songStrip(n, o = {}) {
  const g = stripGeom(o);
  const h = o.h ?? 34;
  const y = o.y ?? 0;
  const t = o.tone ?? 1;
  const count = Math.max(0, Math.min(g.max, Math.trunc(n)));
  let svg = '';
  const chips = [];
  for (let i = 0; i < count; i++) {
    const x = g.x0 + i * (g.chipW + g.gap);
    svg += cushionRect(x, y, g.chipW, h, 8, tone(t), { lift: 3, gloss: false });
    const ink = `var(--sim-ink-on-${t})`;
    if (g.chipW >= 46) {
      svg += noteGlyph(x + 16, y + h / 2, 0.85, ink);
      svg += `<text x="${(x + g.chipW - 9).toFixed(1)}" y="${(y + h / 2 + 1).toFixed(1)}" text-anchor="end" dominant-baseline="central" style="fill:${ink};font:700 17px var(--sim-font)">${i + 1}</text>`;
    } else {
      svg += `<text x="${(x + g.chipW / 2).toFixed(1)}" y="${(y + h / 2 + 1).toFixed(1)}" text-anchor="middle" dominant-baseline="central" style="fill:${ink};font:700 15px var(--sim-font)">${i + 1}</text>`;
    }
    chips.push({ x, y, w: g.chipW, h, i });
  }
  return { svg, chips, geom: g };
}

// One bar over each song: its height is that step's factor, not a running total.
// o: { chips, baseline, maxH, maxFactor, barW, tone }
export function bars(factors, o = {}) {
  const chips = o.chips ?? [];
  const base = o.baseline ?? 0;
  const maxH = o.maxH ?? 110;
  const maxF = o.maxFactor ?? MAX_SONGS;
  const t = o.tone ?? 3;
  const bw = o.barW ?? Math.max(9, Math.min(26, (chips[0]?.w ?? 24) - 20));
  let svg = '';
  factors.forEach((f, i) => {
    const c = chips[i];
    if (!c) return;
    const h = Math.max(5, (maxH * f) / maxF);
    const x = c.x + (c.w - bw) / 2;
    svg += cushionRect(x, base - h, bw, h, 5, tone(t), { lift: 2, gloss: false });
    svg += `<text x="${(c.x + c.w / 2).toFixed(1)}" y="${(base - h - 7).toFixed(1)}" text-anchor="middle" style="fill:var(--sim-label-muted);font:700 14px var(--sim-font)">${f}</text>`;
  });
  return svg;
}

// The odometer: a grouped count on the live layer that rolls from `from` to `to`.
// t is the clock time in seconds, dur the length of the roll.
export function rollOdometer(live, key, from, to, t, dur, o = {}) {
  const v = rollValue(from, to, t, dur);
  tabularSvg(live, key, fmtNum(v), o.x, o.y, o);
  return { value: v, done: rollValue(from, to, t, dur) === to };
}
