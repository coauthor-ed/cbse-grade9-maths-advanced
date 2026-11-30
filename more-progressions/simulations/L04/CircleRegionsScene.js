/**
 * CircleRegionsScene - L04 blk-l04-s11 (2 beats). Points on a circle, every pair joined: 1, 2, 4, 8, 16 regions, then 31.
 *   b0 five small circles with 1, 2, 3, 4, 5 points, every pair joined by a chord; the regions tinted in two alternating
 *      tints so they can be counted; counts 1, 2, 4, 8, 16 under them (landscape: 'x 2' arcs under the counts, the guess).
 *   b1 the 6-point circle large with its 31 regions; '31' as the hero and '32?' struck out. A staggered table of 1, 2, 4, 8,
 *      16 down to the single 1; a dashed extra 1 in the last row builds back up: 3, 7, 15, then 31 (ringed).
 * Regions: each chord cuts the disc in two; drawing one side of every chord in one path with fill-rule evenodd tints exactly
 * the regions on an odd number of those sides, so neighbours across any chord always get the other tint (exact 2-colouring).
 * Points are placed so no three chords meet at one inside point (checked: every pair of crossings at least 0.22 radius
 * apart). ProgKit / DiffKit colours only. ASCII only.
 */
import { DiffBase } from './DiffBase.js';
import { mathText, ratioArc, roleCol } from '../shared/ProgKit.js';
import { diffTable } from '../shared/DiffKit.js';
import { shade } from 'simulations/base/kit/SimSvg.js';

const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const STEP = 0.4;
// Point angles in degrees (0 = right, 90 = down; 270 = top). General position for every n.
const ANG = {
  1: [270],
  2: [300, 140],
  3: [270, 30, 150],
  4: [280, 10, 100, 190],
  5: [274, 348, 59, 129, 200],
  6: [276, 326, 28, 79, 148, 205],
};
const REG = [1, 2, 4, 8, 16];
const n1 = (v) => (Math.round(v * 10) / 10).toString();

export class CircleRegionsScene extends DiffBase {
  static PORTRAIT_HEIGHT = 330;
  static RUN = [1.4, 0.6 + 4 * STEP + 0.6];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 2: MAIN };
  static ARIA_LABEL = 'Circles with 1, 2, 3, 4 and 5 points, every pair of points joined by a straight line. They cut the circle into 1, 2, 4, 8 and 16 regions, which looks like doubling. With 6 points there are 31 regions, not 32. The difference table of 1, 2, 4, 8, 16 ends in a row with a single 1; if that row stays 1, the table builds back up to 3, 7, 15 and 31.';

  /** One circle of radius R at (cx, cy) with n points, all chords, regions in two tints. */
  disc(cx, cy, R, n, o = {}) {
    const c = roleCol('term');
    const pt = (deg) => ({ x: cx + R * Math.cos((deg * Math.PI) / 180), y: cy + R * Math.sin((deg * Math.PI) / 180) });
    const A = ANG[n];
    let seg = '', chords = '';
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = A[i], b = A[j], p = pt(a), q = pt(b);
      chords += `M${n1(p.x)} ${n1(p.y)}L${n1(q.x)} ${n1(q.y)}`;
      // One side of the chord: from p straight to q, then along the circle from b on to a.
      let end = a;
      while (end < b) end += 360;
      seg += `M${n1(p.x)} ${n1(p.y)}L${n1(q.x)} ${n1(q.y)}`;
      const k = Math.max(6, Math.ceil((end - b) / 8));
      for (let s = 1; s <= k; s++) { const w = pt(b + ((end - b) * s) / k); seg += `L${n1(w.x)} ${n1(w.y)}`; }
      seg += 'Z';
    }
    const lw = Math.max(1.6, R * 0.025), pr = Math.max(4.5, R * 0.075);
    let svg = `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(R)}" style="fill:${c};fill-opacity:0.12;stroke:none"/>`;
    if (seg) svg += `<path d="${seg}" style="fill:${c};fill-opacity:0.42;fill-rule:evenodd;stroke:none"/>`;
    if (chords) svg += `<path d="${chords}" style="fill:none;stroke:var(--sim-label);stroke-width:${n1(lw)};stroke-linecap:round;opacity:0.7"/>`;
    svg += `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(R)}" style="fill:none;stroke:var(--sim-label);stroke-width:${n1(lw * 1.3)};opacity:0.85"/>`;
    for (const a of A) { const p = pt(a); svg += `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="${n1(pr)}" style="fill:${c};stroke:${shade(c, 58)};stroke-width:2"/>`; }
    const d = o.d;
    return { svg: d != null ? `<g class="pk-svgin" style="--d:${d.toFixed(2)}s">${svg}</g>` : svg };
  }

  /** A struck-out guess: muted text with a line through it. */
  struck(x, y, src, size, k) {
    const t = mathText(x, y, src, { size, color: 'var(--sim-label-muted)', ...k.fade(0.3) });
    const w = t.width ?? size * 1.6;
    const svg = `<path d="M${n1(x - w / 2 - 4)} ${n1(y + size * 0.12)}L${n1(x + w / 2 + 4)} ${n1(y - size * 0.12)}"${k.a ? ' class="pk-svgin" style="--d:0.5s;' : ' style="'}fill:none;stroke:var(--sim-bad);stroke-width:4;stroke-linecap:round"/>`;
    return { svg, over: t.over };
  }

  paintView(v, k) {
    const { W, P, add } = k;
    if (v === 0) {
      if (P) {
        // Phone: 3 over 2, big enough to count 16 regions.
        const R = 52, spots = [[70, 64], [195, 64], [320, 64], [96, 204], [226, 204]];
        spots.forEach(([cx, cy], i) => {
          add(this.disc(cx, cy, R, i + 1, { d: k.d(0.1 + i * 0.2) }));
          add(mathText(cx, cy + R + 28, String(REG[i]), { size: 34, tone: 'term', ...k.fade(0.3 + i * 0.2) }));
        });
        return;
      }
      const R = 48, gap = 12, x0 = (W - (5 * 2 * R + 4 * gap)) / 2, cy = 190, ty = cy + R + 44;
      const cxs = REG.map((_, i) => x0 + R + i * (2 * R + gap));
      cxs.forEach((cx, i) => {
        add(this.disc(cx, cy, R, i + 1, { d: k.d(0.1 + i * 0.2) }));
        add(mathText(cx, ty, String(REG[i]), { size: 46, tone: 'term', ...k.fade(0.3 + i * 0.2) }));
      });
      // The guess: each count looks like twice the one before.
      for (let i = 0; i < 4; i++) {
        add(ratioArc({ x: cxs[i] + 4, y: ty + 26 }, { x: cxs[i + 1] - 4, y: ty + 26 }, 'x 2', { below: true, lift: 26, draw: k.a, d: 1.1 + i * 0.05 }));
      }
      return;
    }
    // b1: the sixth case and the table.
    const rows = [[1, 2, 4, 8, 16, 31], [1, 2, 4, 8, 15], [1, 2, 4, 7], [1, 2, 3], [1, 1]];
    const extra = [[0, 5], [1, 4], [2, 3], [3, 2], [4, 1]];
    const at = { '4,1': 0, '3,2': 1, '2,3': 2, '1,4': 3, '0,5': 4 };
    const g = P
      ? { cx: 68, cy: 94, R: 56, hy: 200, hs: 50, sx: 68, sy: 256, ss: 32, tx: 156, ty: 36, size: 26, colW: 38, dy: 50 }
      : { cx: 118, cy: 176, R: 102, hy: 344, hs: 64, sx: 118, sy: 410, ss: 38, tx: 262, ty: 84, size: 30, colW: 50, dy: 60 };
    add(this.disc(g.cx, g.cy, g.R, 6, { d: k.d(0) }));
    add(mathText(g.sx, g.hy, '31', { size: g.hs, tone: 'term', ...k.fade(0.2) }));
    add(this.struck(g.sx, g.sy, '32?', g.ss, k));
    add(diffTable(rows, {
      x: g.tx, y: g.ty, size: g.size, colW: g.colW, dy: g.dy,
      extra, hero: [[0, 5]], adds: [[0, 5], [1, 4], [2, 3], [3, 2]],
      narr: (r) => (r === 4 ? 'last-row' : null),
      delay: (r, i) => { const s = at[`${r},${i}`]; return s == null ? null : k.d(0.6 + s * STEP); },
    }));
  }
}
