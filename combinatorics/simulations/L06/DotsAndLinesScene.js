/**
 * DotsAndLinesScene - blk-l06-s05: a line is a pair of points.
 *   0 the arrows AB and BA become one line, then every pair draws on in one colour and the count runs up with the lines
 *   1 the sides light up round the pentagon while the other lines dim; their number fades in beside the count
 *   2 the sides drop out, the star stays lit and the count drops to the diagonals
 * Focus ids: points, pair, lines, sides, answer. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const N = 5, R = 2, LINES = C.nCr(N, R), SIDES = N, LEFT = LINES - SIDES;
const MINUS = String.fromCharCode(0x2212);
const MAP = [0, 1, 2].map((idx) => [{ idx, dwellMs: null }]);
const colour = (tone) => `var(--sim-series-${tone})`;
// The cast tints sides and diagonals apart. Until the sides are named, every line has the one tone.
const oneTone = (svg) => svg.replaceAll(colour(C.TONE.group), colour(C.TONE.filled));

export class DotsAndLinesScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Five points A to E, the lines that join them in pairs, and a count of the lines, the sides and the diagonals. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), P = F.phone, at = this.stepIndex;
    const size = P ? 320 : 380, r = P ? 25 : 27;
    const g = { x: P ? F.cx : 180, y: P ? 0 : 36 }, col = P ? F.cx : 442;
    const o = { f: F, size, r, m }, pairs = (more) => C.pairs(g.x, g.y, N, { ...o, ...more });
    let svg;
    if (at === 0) svg = oneTone(pairs({ twin: [0, 1], draw: true }).svg);
    else if (at === 1) {
      const fig = pairs({ lit: [], m: null });
      svg = oneTone(fig.svg) + this._pentagon(fig.pts, r, m);
    } else svg = pairs({ away: 'sides' }).svg;
    const side = [this._all, this._sides, this._left][at].call(this, F, m, col);
    return { svg: svg + side };
  }

  // The neighbours join one after another, from rim to rim so the tokens keep their letters.
  _pentagon(pts, r, m) {
    const sides = pts.map((a, i) => {
      const b = pts[(i + 1) % pts.length], l = Math.hypot(b.x - a.x, b.y - a.y), k = (r + 4) / l;
      const x = (t) => (a.x + (b.x - a.x) * t).toFixed(1), y = (t) => (a.y + (b.y - a.y) * t).toFixed(1);
      return C.drawn(`M${x(k)} ${y(k)}L${x(1 - k)} ${y(1 - k)}`, colour(C.TONE.group), 7, m, { d: 0.15 + i * 0.22, dur: 0.5 });
    }).join('');
    return `<g data-narr="sides">${sides}</g>`;
  }

  _all(F, m, x) {
    const P = F.phone;
    if (P) {
      const f = C.formula(82, 420, `C(${N},${R}) =`, { size: 38, anchor: 'middle' });
      const h = C.hero(258, 330, LINES, { f: F, size: 92, label: 'lines', narr: 'total', from: 1, d: 0.75, dur: 1.2, through: C.factors(LINES - 1).reverse().slice(1), m });
      return f.svg + h.svg;
    }
    const f = C.formula(x, 122, `C(${N},${R}) =`, { size: 42, anchor: 'middle' });
    const h = C.hero(x, 182, LINES, { f: F, size: 104, label: 'lines', narr: 'total', from: 1, d: 0.75, dur: 1.2, through: C.factors(LINES - 1).reverse().slice(1), m });
    return f.svg + h.svg;
  }

  _sides(F, m, x) {
    const P = F.phone, a = P ? { x: 86, y: 408 } : { x, y: 130 }, b = P ? { x: 254, y: 408 } : { x, y: 282 };
    const total = C.label(a.x, a.y, String(LINES), { size: P ? 62 : 70, num: true, weight: 800 })
      + C.label(a.x, a.y + (P ? 42 : 44), 'lines', { size: F.label, tone: 'muted' });
    const off = C.label(b.x, b.y, `${MINUS} ${SIDES}`, { size: P ? 72 : 84, num: true, weight: 800, col: `var(--sim-series-${C.TONE.group})` })
      + C.label(b.x, b.y + (P ? 48 : 50), 'sides', { size: F.text });
    // It fades in where it stands, once the pentagon has closed.
    return total + `<g data-narr="sides">${C.appear(off, m, { d: 1.2, dur: 0.5 })}</g>`;
  }

  _left(F, m, x) {
    const P = F.phone;
    const f = C.formula(P ? 88 : x, P ? 420 : 118, `${LINES} - ${SIDES} =`, { size: P ? 38 : 40, anchor: 'middle' });
    const h = C.hero(P ? 260 : x, P ? 330 : 180, LEFT, {
      f: F, size: P ? 92 : 112, label: 'diagonals', from: LINES, d: 0.2, dur: 0.9, through: Array.from({ length: LINES - LEFT - 1 }, (_, i) => LINES - 1 - i), m,
    });
    return f.svg + h.svg;
  }

  testState() { return { step: this.stepIndex, lines: LINES, kept: this.stepIndex === 2 ? LEFT : LINES }; }
}
