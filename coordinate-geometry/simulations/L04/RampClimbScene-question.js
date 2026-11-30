/**
 * RampClimbScene-question - predict setup for blk-l04-s02 "Which line is steeper?" (role setup, one view).
 * SvgScene + kit SimPlaneSvg + shared/CoordCast. Plane 0..10 by 0..6 (equal units).
 *   Line P from (0, 0) to (8, 4) (series-1), line Q from (6, 2) to (8, 4) (series-2), the same width and dots.
 *   Each line has an across brace and an up brace in its own tone, numbered from its drawn ends (P: 8, 4;
 *   Q: 2, 2). No ratio, no slope, no triangle tint, nothing that hints which line is steeper.
 * Frame: a short wide frame for the predict host (about 696 x 236 at 1280); portrait 380 wide for a phone.
 * data-narr: lineP lineQ (each: the line, its name and its two braces). Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, COORD_CAST_CSS, planeFor, plane, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }]];
// The two lines; brace places are in data units (across: the y of the brace; up: the x of the brace).
const LINES = {
  P: { from: [0, 0], to: [8, 4], tone: TONE.line1, nameAt: [2.6, 2.05], acrossY: 4.75, acrossDir: 1, upX: 9.35, upDir: 1 },
  Q: { from: [6, 2], to: [8, 4], tone: TONE.line2, nameAt: [7.55, 2.55], acrossY: 1.55, acrossDir: -1, upX: 8.45, upDir: 1 },
};
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const col = (t) => `var(--sim-series-${t})`;
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;

/** A curly brace from px a to px b (horizontal or vertical); s = +1 / -1: the side its middle points to. */
function bracePath(a, b, s, h = 11) {
  const hz = Math.abs(b.y - a.y) < 1e-6;
  if (hz) {
    const [x1, x2] = a.x < b.x ? [a.x, b.x] : [b.x, a.x], y = a.y, m = (x1 + x2) / 2, q = y + s * h / 2, e = y + s * h;
    return `M${n1(x1)} ${n1(y)}Q${n1(x1)} ${n1(q)} ${n1(x1 + h)} ${n1(q)}L${n1(m - h)} ${n1(q)}Q${n1(m)} ${n1(q)} ${n1(m)} ${n1(e)}`
      + `Q${n1(m)} ${n1(q)} ${n1(m + h)} ${n1(q)}L${n1(x2 - h)} ${n1(q)}Q${n1(x2)} ${n1(q)} ${n1(x2)} ${n1(y)}`;
  }
  const [y1, y2] = a.y < b.y ? [a.y, b.y] : [b.y, a.y], x = a.x, m = (y1 + y2) / 2, q = x + s * h / 2, e = x + s * h;
  return `M${n1(x)} ${n1(y1)}Q${n1(q)} ${n1(y1)} ${n1(q)} ${n1(y1 + h)}L${n1(q)} ${n1(m - h)}Q${n1(q)} ${n1(m)} ${n1(e)} ${n1(m)}`
    + `Q${n1(q)} ${n1(m)} ${n1(q)} ${n1(m + h)}L${n1(q)} ${n1(y2 - h)}Q${n1(q)} ${n1(y2)} ${n1(x)} ${n1(y2)}`;
}

function text(x, y, s, size, fill, anchor = 'middle') {
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}" style="fill:${fill};font-size:${size}px;font-weight:800;stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round">${s}</text>`;
}

export class RampClimbSceneQuestion extends SvgScene {
  static WIDTH = 460;
  static HEIGHT = 300;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 300;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 1: MAP };
  static ARIA_LABEL = 'Graph paper, x from 0 to 10, y from 0 to 6. Line P goes from (0, 0) to (8, 4): a brace marks 8 units across and another 4 units up. Line Q goes from (6, 2) to (8, 4): 2 units across and 2 units up. The two lines meet at (8, 4). Which line is steeper?';

  css() { return COORD_CAST_CSS; }

  stageHeight() { return 276; }

  frame(st) { return planeFor(st, [0, 10], [0, 6], { h: 276, ph: 276, labelEvery: 2 }); }

  /** One line: the segment, its end dots, its name, its across and up braces (numbers from the drawn ends). */
  line(f, name, L) {
    const a = f.toPx(...L.from), b = f.toPx(...L.to), c = col(L.tone), k = ink(L.tone), T = f.text;
    let svg = `<path d="M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}" style="fill:none;stroke:${c};stroke-width:6;stroke-linecap:round"/>`;
    for (const p of [a, b]) svg += `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="7" style="fill:${c};stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
    const nm = f.toPx(...L.nameAt), ns = T.label + 4;
    svg += text(nm.x, nm.y + ns * 0.36, name, ns, k);
    const run = L.to[0] - L.from[0], rise = L.to[1] - L.from[1];
    // Across brace: under or over the run, the number beyond its middle.
    const h0 = f.toPx(L.from[0], L.acrossY), h1 = f.toPx(L.to[0], L.acrossY), s = -L.acrossDir;   // +1 data up = -1 px
    svg += `<path d="${bracePath(h0, h1, s)}" style="fill:none;stroke:${c};stroke-width:3;stroke-linecap:round;stroke-linejoin:round"/>`;
    const ly = h0.y + s * (11 + 6) + (s > 0 ? T.label * 0.78 : -4);
    svg += text((h0.x + h1.x) / 2, ly, fmtCoord(run), T.label, k);
    // Up brace: beside the rise, the number to its right.
    const v0 = f.toPx(L.upX, L.from[1]), v1 = f.toPx(L.upX, L.to[1]);
    svg += `<path d="${bracePath(v0, v1, L.upDir)}" style="fill:none;stroke:${c};stroke-width:3;stroke-linecap:round;stroke-linejoin:round"/>`;
    svg += text(v0.x + 11 + 5, (v0.y + v1.y) / 2 + T.label * 0.36, fmtCoord(rise), T.label, k, 'start');
    return narr(`line${name}`, svg);
  }

  paint(st) {
    const f = this.frame(st);
    let svg = plane(f);
    svg += this.line(f, 'P', LINES.P);
    svg += this.line(f, 'Q', LINES.Q);
    return { svg };
  }

  testState() {
    const m = (L) => (L.to[1] - L.from[1]) / (L.to[0] - L.from[0]);
    return { mP: m(LINES.P), mQ: m(LINES.Q), steeper: m(LINES.Q) > m(LINES.P) ? 'Q' : 'P' };
  }
}
