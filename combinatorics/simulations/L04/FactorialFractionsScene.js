/**
 * FactorialFractionsScene - blk-l04-s02: 1/3! + 1/4! = x/5!.
 *   0 the three terms; "x 5!" flies onto each one; the line below is every term times 5!, and the right side is x
 *   1 5!/3! cancels to 5 x 4 = 20, 5!/4! to 5; x = 20 + 5 = 25
 *   2 the check 1/6 + 1/24 = 5/24 and 25/120 = 5/24; the answer stays above
 * Focus ids: term-0, term-1, term-2, answer, check. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const A = 3, B = 4, Z = 5;                       // 1/A! + 1/B! = x/Z!
const FA = C.fact(A), FB = C.fact(B), FZ = C.fact(Z);
const QA = FZ / FA, QB = FZ / FB, X = QA + QB;
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const red = (p, q) => { const k = gcd(p, q); return `{${p / k}/${q / k}}`; };
const SUM = red(FB + FA, FA * FB);
const MAP = [0, 1, 2].map((idx) => [{ idx, dwellMs: null }]);
const MUL = String.fromCharCode(0xd7);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

function stack(F, hs, gap) {
  const total = hs.reduce((a, h) => a + h, 0) + (hs.length - 1) * gap;
  let y = Math.max(8, (F.H - total) / 2);
  return hs.map((h) => { const t = y; y += h + gap; return t; });
}
function line(cx, top, src, o) {
  const probe = C.formula(0, 0, src, o);
  return C.formula(cx, top - probe.top, src, o);
}
/** An equation placed by its top. */
function eqAt(F, cx, top, pieces, o) {
  const probe = C.equation(cx, 0, pieces, { f: F, ...o });
  return C.equation(cx, top - probe.box.y, pieces, { f: F, ...o });
}

export class FactorialFractionsScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = '1 over 3 factorial plus 1 over 4 factorial equals x over 5 factorial: every term is multiplied by 5 factorial, the right side becomes x; 5 factorial over 3 factorial cancels to 20 and 5 factorial over 4 factorial to 5, so x = 25; the check 1/6 + 1/24 = 5/24 and 25/120 = 5/24. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    return { svg: [this._clear, this._cancel, this._check][this.stepIndex].call(this, F, m) };
  }

  // s1: "x 5!" flies onto each term; the cleared line lands under, each piece out of its term.
  _clear(F, m) {
    const P = F.phone, cx = F.cx, size = P ? 40 : 46, gap = P ? 34 : 40;
    const one = [{ src: `{1/${A}!}`, narr: 'term-0' }, { src: '+' }, { src: `{1/${B}!}`, narr: 'term-1' }, { src: '=' }, { src: `{x/${Z}!}`, narr: 'term-2' }];
    const two = [{ src: `{${Z}!/${A}!}` }, { src: '+' }, { src: `{${Z}!/${B}!}` }, { src: '=' }, { src: 'x' }];
    const tagH = F.label * 1.9;
    const probe = C.equation(cx, 0, one, { f: F, size, gap });
    const [yT, y1, y2] = stack(F, [tagH, probe.box.h, probe.box.h], P ? 30 : 24);
    const L1 = eqAt(F, cx, y1, one, { size, gap });
    const src = { x: cx, y: yT - 40 };
    const tags = [0, 2, 4].map((i, k) => {
      const t = C.tag(L1.pts[i].x, yT + tagH / 2, `${MUL} ${Z}!`, { size: F.label, tone: C.TONE.joined, lit: true });
      return C.fly(t.svg, src, { x: L1.pts[i].x, y: yT + tagH / 2 }, m, { d: 0.2 + k * 0.25, dur: 0.5 });
    }).join('');
    const L2 = eqAt(F, cx, y2, two.map((p, i) => ({ ...p, from: m ? L1.pts[i] : null })), { size, gap, m, d: 1.1, lag: 0.12 });
    return L1.svg + tags + C.appear(L2.svg, m, { d: 1.1, dur: 0.3 });
  }

  // s2: each term cancels down; x = 20 + 5 = 25.
  _cancel(F, m) {
    const P = F.phone, cx = F.cx, sh = Math.max(F.r * 1.7, 40), fh = 2 * sh + 30, ls = P ? 36 : 38, hs = P ? 62 : 66;
    const tops = [C.factors(Z).slice(0, Z - A).concat(`${A}!`), C.factors(Z).slice(0, Z - B).concat(`${B}!`)];
    const vals = [QA, QB], bots = [[`${A}!`], [`${B}!`]];
    const wOf = (k) => C.stripFraction(0, 0, tops[k], bots[k], { f: F, cancel: 1 }).box.w;
    const eqW = (k) => C.formula(0, 0, `= ${vals[k]}`, { size: ls }).w + 26;
    const rows = P ? [fh, fh, hs + 6] : [fh, hs + 6];
    const ys = stack(F, rows, P ? 34 : 44);
    const place = (k, x, y) => {
      const w = wOf(k), fr = C.stripFraction(x - eqW(k) / 2, y, tops[k], bots[k], { f: F, cancel: 1, m, d: 0.3 + k * 0.5 });
      const eq = C.label(x - eqW(k) / 2 + w / 2 + 22, y + sh + 14 + ls * 0.33, `= ${vals[k]}`, { size: ls, anchor: 'start', num: true });
      return named(`term-${k}`, fr.svg + C.appear(eq, m, { d: 0.9 + k * 0.5 }));
    };
    let terms;
    if (P) terms = place(0, cx, ys[0]) + place(1, cx, ys[1]);
    else {
      const w0 = wOf(0) + eqW(0), w1 = wOf(1) + eqW(1), sp = 28, x0 = cx - (w0 + sp + w1) / 2;
      terms = place(0, x0 + w0 / 2, ys[0]) + place(1, x0 + w0 + sp + w1 / 2, ys[0]);
    }
    const hy = ys[ys.length - 1];
    const lead = `x = ${QA} + ${QB} =`, lw = C.formula(0, 0, lead, { size: ls }).w, hw = C.formula(0, 0, String(X), { size: hs }).w;
    const hx = cx + (lw + 16) / 2;
    const hero = C.hero(hx, hy, X, { f: F, size: hs });
    const ln = C.label(hx - hw / 2 - 16, hy + hs * 0.78, lead, { size: ls, anchor: 'end' });
    return terms + C.appear(ln, m, { d: 1.75 }) + named('answer', C.pop(hero.svg, m, { d: 2.0 }));
  }

  // s3: x = 25 small above; the two sides of the check meet at 5/24.
  _check(F, m) {
    const P = F.phone, cx = F.cx, hs = P ? 40 : 42, cs = P ? 38 : 44;
    const c1 = `{1/${FA}} + {1/${FB}} = ${SUM}`, c2 = `{${X}/${FZ}} = ${red(X, FZ)}`;
    const h1 = C.formula(0, 0, c1, { size: cs }).h, h2 = C.formula(0, 0, c2, { size: cs }).h;
    const [y0, y1, y2, y3] = stack(F, [hs + 6, h1, h2, F.small * 1.6], P ? 36 : 24);
    const hero = C.hero(cx, y0, `x = ${X}`, { f: F, size: hs });
    const a = line(cx, y1, c1, { size: cs }), b = line(cx, y2, c2, { size: cs });
    const tick = C.tag(cx, y3 + F.small * 0.8, 'check', { size: F.small, tone: C.TONE.filled, lit: true });
    return hero.svg + named('check', C.appear(a.svg, m, { d: 0.2 }) + C.appear(b.svg, m, { d: 0.8 }) + C.appear(tick.svg, m, { d: 1.3 }));
  }

  testState() { return { step: this.stepIndex, x: this.stepIndex > 0 ? X : null }; }
}
