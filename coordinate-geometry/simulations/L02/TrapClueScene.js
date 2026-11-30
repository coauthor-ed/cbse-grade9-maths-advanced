/**
 * TrapClueScene - blk-l02-s05 "Two distances, four points" (2 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * The coordinate plane -8..8 by -6..6 (portrait -7..7; equal units), numerals I-IV muted.
 *   b0 the clue "4 from the x-axis, 7 from the y-axis" beside the plane (under it on a phone) as |y| = 4 and |x| = 7.
 *      The four points that fit it, (7, 4), (-7, 4), (-7, -4), (7, -4), each tagged, each with dashed guides to both
 *      axes (to the x-axis in the y tone, to the y-axis in the x tone) (cands). Tap a quadrant (or the arrow keys):
 *      it is tinted, its point lit, and the column shows its signs and its quadrant.
 *   b1 quadrant III tinted and its numeral lit (q3); (-7, -4) big and lit (pick); the other three dim.
 *      The column: "quadrant III", "(-, -)", the point. Every sign and quadrant is computed from the points.
 * data-narr: cands q3 pick. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { quadrantsSvg, textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const MINUS = '\u2212';
const DX = 7, DY = 4;                      // the clue: 7 from the y-axis, 4 from the x-axis
const QS = ['I', 'II', 'III', 'IV'];
const SG = { I: [1, 1], II: [-1, 1], III: [-1, -1], IV: [1, -1] };
const CANDS = QS.map((q) => ({ q, x: SG[q][0] * DX, y: SG[q][1] * DY }));
const PICK = 'III';
const NUM_AT = { I: [3, 2.8], II: [-3, 2.8], III: [-3, -2.8], IV: [3, -2.8] };
// Phone (19.5 px a unit): numerals at size 30 between the tick numbers (below the x-axis) and the guides y = -4, 4.
const NUM_AT_P = { I: [5, 3], II: [-5, 3], III: [-5, -3], IV: [5, -3] };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const col = (t) => `var(--sim-series-${t})`;
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';
const L = 'var(--sim-label)';
const MUTED = 'var(--sim-label-muted)';
const sign = (v) => (v > 0 ? '+' : v < 0 ? MINUS : '0');
const quadOf = (x, y) => (x === 0 || y === 0 ? null : x > 0 ? (y > 0 ? 'I' : 'IV') : (y > 0 ? 'II' : 'III'));

/** Text at (x, y) baseline with tspans [[text, colour]]. */
function txt(x, y, parts, size, anchor = 'middle', weight = 700) {
  const body = parts.map(([t, c]) => `<tspan style="fill:${c}">${t}</tspan>`).join('');
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}" style="font-size:${size}px;font-weight:${weight};${HALO}">${body}</text>`;
}
const signParts = (x, y) => [['(', L], [sign(x), ink(TONE.x)], [', ', L], [sign(y), ink(TONE.y)], [')', L]];

/** The pair chip "(x, y)" on a card centred at (cx, cy). */
function pairChip(cx, cy, x, y, size, o = {}) {
  const xs = fmtCoord(x), ys = fmtCoord(y);
  const w = textWidth(`(${xs}, ${ys})`, size) * 0.92 + size * 0.9, h = size * 1.55;
  return `<rect x="${n1(cx - w / 2)}" y="${n1(cy - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="14" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${o.lit ? 4 : 2.5}"/>`
    + `<text x="${n1(cx)}" y="${n1(cy + size * 0.35)}" text-anchor="middle" style="font-size:${size}px;font-weight:800"><tspan style="fill:${L}">(</tspan><tspan style="fill:${ink(TONE.x)}">${xs}</tspan><tspan style="fill:${L}">, </tspan><tspan style="fill:${ink(TONE.y)}">${ys}</tspan><tspan style="fill:${L}">)</tspan></text>`;
}

/** The dashed guides from (x, y) to both axes: down / up to the x-axis in the y tone, across to the y-axis in the x tone. */
function guides(f, x, y) {
  const p = f.toPx(x, y), fx = f.toPx(x, 0), fy = f.toPx(0, y);
  const st = (t) => `fill:none;stroke:${col(t)};stroke-width:4;stroke-dasharray:9 7;stroke-linecap:round`;
  return `<path d="M${n1(p.x)} ${n1(p.y)}L${n1(fx.x)} ${n1(fx.y)}" style="${st(TONE.y)}"/>`
    + `<path d="M${n1(p.x)} ${n1(p.y)}L${n1(fy.x)} ${n1(fy.y)}" style="${st(TONE.x)}"/>`;
}

export class TrapClueScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static ARIA_LABEL = 'The coordinate plane from -8 to 8 across, with the quadrants I to IV. The clue: 4 units from the x-axis and 7 units from the y-axis. Four points fit it, one in each quadrant: (7, 4), (-7, 4), (-7, -4) and (7, -4), each with dashed lines to both axes. Tap a quadrant, or use the arrow keys, to light its point and read its signs. Then quadrant III is shaded: both signs are negative, so the point is (-7, -4).';

  async setup() {
    this.sel = null;
    await super.setup();
    if (!this.root.hasAttribute('tabindex')) this.root.setAttribute('tabindex', '0');
    this._key = (e) => {
      if (this.view !== 0) return;
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const i = this.sel ? QS.indexOf(this.sel) : (d > 0 ? -1 : 0);
      this.sel = QS[(i + d + 4) % 4];
      this.repaint();
    };
    this.root.addEventListener('keydown', this._key);
  }

  destroy() {
    this.root?.removeEventListener('keydown', this._key);
    super.destroy();
  }

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 1); }

  enter() { this.sel = null; }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, [-8, 8], st.portrait ? [-7, 7] : [-6, 6], { tick: { side: 24, phone: 22 }, labelEvery: 2, alignX: 0 });
  }

  /** A tap inside the grid picks the quadrant under it (b0 only). */
  pointerDown(p) {
    if (this.view !== 0 || !this._f) return false;
    const f = this._f;
    if (p.x < f.plot.x || p.x > f.plot.x + f.plot.w || p.y < f.plot.y || p.y > f.plot.y + f.plot.h) return false;
    const d = f.toData(p.x, p.y), q = quadOf(Math.abs(d.x) < 0.2 ? 0 : d.x, Math.abs(d.y) < 0.2 ? 0 : d.y);
    if (!q || q === this.sel) return false;
    this.sel = q;
    this.repaint();
    return true;
  }

  /** Where the column goes: beside the plane (side panel) or under it (phone). */
  slot(st, f) {
    if (st.portrait) return { cx: st.W / 2, top: f.bottom, bot: CAST_SIZE.PORTRAIT_STAGE, por: true };
    const left = f.plot.x + f.plot.w + f.arrow + 30;
    return { cx: (left + st.W) / 2, top: f.plot.y, bot: f.plot.y + f.plot.h, por: false };
  }

  paint(st) {
    const v = this.view, f = this.frame(st), por = st.portrait, T = f.text;
    this._f = f;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const q = v === 1 ? PICK : this.sel;

    // Guides meet the axes at x = -7, 7 and y = -4, 4: those tick numbers are cleared.
    let svg = plane(f, { hideNumbers: { x: [DX, -DX], y: [DY, -DY] } });
    svg += quadrantsSvg(f, { at: por ? NUM_AT_P : NUM_AT, ...(por ? { size: 30 } : {}), tint: q ? [q] : false, lit: q ? [q] : [], narr: v === 1 ? { III: 'q3' } : undefined });

    // The four candidates: guides, dot, tag. b1: the pick big and lit, the others dim.
    const place = { I: 'n', II: 'n', III: 's', IV: 's' };
    let cands = '', pick = '';
    CANDS.forEach((c, i) => {
      const isPick = v === 1 && c.q === PICK, lit = c.q === q;
      const g = guides(f, c.x, c.y) + pointChip(f, '', c.x, c.y, { place: place[c.q], r: isPick ? 13 : 10, lit, size: isPick ? T.label + 4 : T.label }).svg;
      if (isPick) pick = g;
      else cands += narr(null, g, { dim: v === 1, ...(fresh && v === 0 ? { cls: 'cc-pop', delay: 0.2 + i * 0.4 } : {}) });
    });
    if (v === 1) {
      svg += narr('cands', cands);
      svg += narr('pick', pick, pop(0.6));
    } else {
      svg += narr('cands', cands);
    }

    // The column: the clue; then the chosen quadrant, its signs and its point.
    const s = this.slot(st, f), C = CANDS.find((c) => c.q === q);
    const big = por ? 28 : 32, small = por ? 20 : 22;
    const clue = (x, y, anchor) => txt(x, y, [['|', L], ['y', ink(TONE.y)], ['| = ', L], [String(DY), ink(TONE.y)]], big, anchor, 800);
    const clue2 = (x, y, anchor) => txt(x, y, [['|', L], ['x', ink(TONE.x)], ['| = ', L], [String(DX), ink(TONE.x)]], big, anchor, 800);
    let col1 = '', col2 = '', col3 = '';
    if (por) {
      const y1 = s.top + 24, y2 = y1 + 44;
      col1 = clue(st.W * 0.27, y1, 'middle') + clue2(st.W * 0.73, y1, 'middle');
      if (C) {
        col2 = txt(st.W * 0.3, y2 + 8, [[`quadrant ${q}`, 'var(--sim-accent)']], small + 2, 'middle', 800)
          + txt(st.W * 0.72, y2 + 8, signParts(C.x, C.y), big, 'middle', 800);
        col3 = pairChip(st.W / 2, y2 + 46, C.x, C.y, 24, { lit: v === 1 });
      } else {
        col2 = txt(st.W / 2, y2 + 8, [['Tap a quadrant', MUTED]], small);
      }
    } else {
      const y1 = s.top + 30, y2 = y1 + 56, y3 = y1 + 170, y4 = y3 + 52, y5 = y4 + 62;
      col1 = txt(s.cx, y1, [['the clue', MUTED]], small) + clue(s.cx, y1 + 46, 'middle') + clue2(s.cx, y2 + 46, 'middle');
      if (C) {
        col2 = txt(s.cx, y3, [[`quadrant ${q}`, 'var(--sim-accent)']], small + 4, 'middle', 800)
          + txt(s.cx, y4, signParts(C.x, C.y), big + 2, 'middle', 800);
        col3 = pairChip(s.cx, y5, C.x, C.y, 28, { lit: v === 1 });
      } else {
        col2 = txt(s.cx, y3 + 30, [['Tap a quadrant', MUTED]], small);
      }
    }
    svg += narr(null, col1, pop(0.1));
    if (v === 1) svg += narr('q3', col2, pop(0.9)) + narr('pick', col3, pop(1.3));
    else svg += narr(null, col2 + col3);
    return { svg };
  }

  testState() {
    const q = this.view === 1 ? PICK : this.sel;
    const C = CANDS.find((c) => c.q === q);
    return {
      view: this.view,
      clue: { fromXaxis: DY, fromYaxis: DX },
      candidates: CANDS.map((c) => [c.x, c.y, quadOf(c.x, c.y), Math.abs(c.y), Math.abs(c.x)]),
      selected: q,
      point: C ? [C.x, C.y] : null,
      signs: C ? [sign(C.x), sign(C.y)] : null,
    };
  }
}
