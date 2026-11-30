/**
 * MethodRouteScene - blk-l07-s01: the three questions that sort every count, drawn big.
 *   0 (s1) question 1 "Does order matter?" with the swap test drawn small (A B swap to B A); its "no" end lands: nCr
 *   1 (a1) the same at rest; the "yes" branch is still undrawn
 *   2 (s2) the "yes" branch grows (lit) to question 2 "May things repeat?"; its "yes" end lands: n^r
 *   3 (a2) the same at rest, nothing new
 *   4 (s3) the "no" branch grows (lit) to question 3 "All or some?"; two ends land: n! and nPr
 *   5 (a3) the same at rest, nothing new
 *   6 (s4) the whole route, all four ends; question 1 ringed (lit)
 * Focus ids: q-1, q-2, q-3, end-c, end-r, end-n, end-p. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import * as C from '../shared/CountCast.js';

const S1 = 0, A1 = 1, S2 = 2, A2 = 3, S3 = 4, A3 = 5, S4 = 6;
const mapOf = (list) => list.map((idx) => [{ idx, dwellMs: null }]);
const MAP = mapOf([S1, A1, S2, A2, S3, A3, S4]);
// How much of the route each beat shows, and which question arrives on it.
const UPTO = [1, 1, 2, 2, 3, 3, 3];
const FRESH = { [S1]: 1, [S2]: 2, [S3]: 3 };
const PAIR = ['A', 'B'];
const shift = (dy, svg) => `<g transform="translate(0 ${Math.round(dy)})">${svg}</g>`;

export class MethodRouteScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 4: mapOf([S1, S2, S3, S4]), 7: MAP };
  static ARIA_LABEL = 'A route of three questions. Does order matter? If not, select: nCr. If it does, may things repeat? If yes, n to the power r. If not, all or some? All: n factorial. Some: nPr. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), b = this.stepIndex, m = FRESH[b] || b === S4 ? C.moment(this) : null;
    const fig = this._figure(F, m, b);
    return { svg: shift((F.H - fig.h) / 2 - fig.y, fig.svg) };
  }

  // The route's own geometry (as questions() lays it out), so the branch, the ring and the swap test can sit on it.
  _geo(F) {
    const P = F.phone, W = P ? 372 : 470, size = P ? 20 : 28;
    const qw = Math.max(textWidth('Does order matter?', size) + 28, W * 0.42), h = size * 2.3, dy = h + (P ? 44 : 30);
    return { W, size, h, dy, qw, qx: F.cx - W / 2 + qw / 2 + 2 };
  }

  _figure(F, m, b) {
    const g = this._geo(F), upto = UPTO[b], fresh = FRESH[b] ?? (b === S4 ? true : 0);
    const rf = { ...F, small: g.size };
    const route = C.questions(F.cx, 0, { f: rf, w: g.W, upto, fresh: fresh || undefined, m: fresh ? m : null });
    let svg = route.svg, bottom = route.box.y + route.box.h;
    // The branch that leads to the new question is lit: it is the way the slide just took.
    const lit = b === S2 || b === A2 ? 1 : b === S3 || b === A3 ? 2 : 0;
    if (lit) {
      const top = g.h / 2 + (lit - 1) * g.dy;
      const d = `M${g.qx} ${top + g.h / 2 + 4}V${top + g.dy - g.h / 2 - 3}`;
      svg += C.drawn(d, 'var(--sim-accent)', 5, FRESH[b] ? m : null, { d: 0.05, dur: 0.4 });
    }
    if (b === S1 || b === A1) {
      const s = this._swap(F, g, b === S1 ? m : null);
      svg += s.svg;
      bottom = Math.max(bottom, s.bottom);
    }
    if (b === S4) {
      const box = { x: g.qx - g.qw / 2, y: 0, w: g.qw, h: g.h + 4 };
      svg += C.ring(box, { pad: F.phone ? 6 : 8, tone: 'accent', m, d: 2.0 }).svg;
    }
    return { svg, y: 0, h: bottom };
  }

  // The swap test under question 1 (tokens 1.5x the base size): A B change places to B A.
  // The tag sits clear of the tokens: its top is the token bottom + F.text * 0.6.
  _swap(F, g, m) {
    const P = F.phone, r = P ? 36 : 39, y = g.h + 34, x = g.qx, th = F.small * 1.7;
    const now = C.row(x, y, [...PAIR].reverse(), { f: F, r, gap: r * 0.8, from: PAIR, tone: C.TONE.filled, m, d: 0.9, dur: 0.7 });
    const ty = now.box.y + now.box.h + F.text * 0.6 + th / 2;
    const tg = C.tag(x, ty, 'swap two', { size: F.small, tone: C.TONE.group });
    return { svg: C.appear(now.svg + tg.svg, m, { d: 0.6 }), bottom: ty + th / 2 };
  }

  testState() { return { step: this.stepIndex, upto: UPTO[this.stepIndex] ?? 0 }; }
}
