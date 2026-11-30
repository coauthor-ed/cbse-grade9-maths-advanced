/**
 * PasswordBarsScene - blk-l07-s04, the explain of s03: how many passwords of each kind.
 *   0 the two rows of places, 10 under every digit place, 26 under every letter place, each with its power in words
 *   1 the rows shrink up; two true-length bars on one scale: one trillion and about 209 billion (almost 5 times)
 *   2 a third bar, 8 places of about 70 kinds, grows in; the scale changes and the first two bars shrink to slivers
 * Focus ids: row-0, row-1, bar-0, bar-1, bar-2. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import * as C from '../shared/CountCast.js';

// Each kind: n options in each of r places, repeats allowed, so n^r passwords.
const KINDS = [
  { n: 10, r: 12, per: 6, title: '12 digits', bar: '12 digits' },
  { n: 26, r: 8, per: 4, title: '8 small letters', bar: '8 letters' },
  { n: 70, r: 8, per: 8, title: '8 of 70 kinds', bar: '70 kinds' },
];
const total = (k) => Math.pow(k.n, k.r);
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** A count over a million in words: exact ("one trillion") or rounded ("about 209 billion"). */
function inWords(v) {
  for (const [unit, name] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']]) {
    if (v < unit) continue;
    const q = v / unit;
    return Number.isInteger(q) && q <= 10 ? `${NUM[q]} ${name}` : `about ${Math.round(q)} ${name}`;
  }
  return C.fmtIN(v);
}
const MAP = [0, 1, 2].map((idx) => [{ idx, dwellMs: null }]);
const shift = (dy, svg) => `<g transform="translate(0 ${Math.round(dy)})">${svg}</g>`;
const power = (k) => `${k.n}^${k.r}`;

export class PasswordBarsScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Twelve digit places with 10 options each and eight letter places with 26 options each, then bars of one trillion, about 209 billion and about 576 trillion passwords on one scale. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), H = this.stageHeight(st);
    const { svg, h } = [this._rows, this._bars, this._bars][this.stepIndex].call(this, F, m, this.stepIndex);
    return { svg: shift((H - h) / 2, svg) };
  }

  // A power and its words: "10^12 = one trillion", centred on cx (phone) or stacked at cx (side).
  _power(F, k, cx, y, m, d) {
    const P = F.phone, fs = P ? 30 : 40, ws = P ? 22 : 28, words = inWords(total(k));
    if (!P) {
      const fm = C.formula(cx, y + fs * 0.9, power(k), { size: fs });
      const wd = C.label(cx, fm.bottom + ws * 1.25, words, { size: ws });
      return { svg: C.appear(fm.svg, m, { d }) + C.appear(wd, m, { d: d + 0.25 }), h: fm.bottom + ws * 1.5 - y };
    }
    const eq = `= ${words}`, fw = C.formula(0, 0, power(k), { size: fs }).w, tw = textWidth(eq, ws), x0 = cx - (fw + 10 + tw) / 2;
    const base = y + fs * 0.95;
    const svg = C.formula(x0, base, power(k), { size: fs, anchor: 'start' }).svg + C.label(x0 + fw + 10, base, eq, { size: ws, anchor: 'start' });
    return { svg: C.appear(svg, m, { d }), h: fs * 1.35 };
  }

  _rows(F, m) {
    const P = F.phone, size = P ? 40 : 36, gap = P ? 8 : 5, ls = P ? 22 : 26;
    // Side: the places on the left, the power beside them. Phone: the power under them.
    const left = P ? F.cx : 8 + (6 * size + 5 * gap) / 2, right = (8 + 6 * size + 5 * gap + 10 + F.W) / 2;
    let y = 0, svg = '';
    KINDS.slice(0, 2).forEach((k, gi) => {
      const d0 = 0.15 + gi * 1.0;
      let rows = C.label(left, y + ls, k.title, { size: ls }), top = y + ls * 1.45;
      for (let r = 0; r * k.per < k.r; r++) {
        const n = Math.min(k.per, k.r - r * k.per);
        const s = C.slots(left, top, Array.from({ length: n }, () => ({ count: k.n })), { f: F, size, gap, ids: `k${gi}r${r}` });
        rows += C.appear(s.svg, m, { d: d0 + r * 0.2 });
        top = s.box.y + s.box.h + 4;
      }
      svg += `<g data-narr="row-${gi}">${rows}</g>`;
      if (P) {
        const pw = this._power(F, k, F.cx, top + 2, m, d0 + 0.55);
        svg += pw.svg;
        y = top + 2 + pw.h + 26;
      } else {
        const pw = this._power(F, k, right, (y + top) / 2 - 44, m, d0 + 0.55);
        svg += pw.svg;
        y = top + 26;
      }
    });
    return { svg, h: y - 26 };
  }

  _bars(F, m, beat) {
    const P = F.phone, list = KINDS.slice(0, beat + 1), max = Math.max(...list.map(total));
    // The rows, shrunk to one thin line each, sit dim at the top; in beat 2 the third line joins them.
    const size = P ? 15 : 20, gap = P ? 3 : 4, fs = P ? 22 : 26, x0 = 8, line = size + (P ? 16 : 20);
    let svg = '', y = 0;
    list.forEach((k, i) => {
      const w = k.r * size + (k.r - 1) * gap, cx = x0 + w / 2, cy = y + size / 2;
      const s = C.slots(cx, y, Array.from({ length: k.r }, () => ({})), { f: F, size, gap, ids: `mini${i}` });
      const fm = C.formula(x0 + (12 * size + 11 * gap) + 16, cy + fs * 0.35, power(k), { size: fs, anchor: 'start' });
      let one = `<g style="opacity:0.38">${s.svg + fm.svg}</g>`;
      // Beat 1: both rows fly up from where they stood. Beat 2: only the new line pops in.
      if (beat === 1) one = C.fly(one, { x: cx, y: cy + (P ? 170 : 130) + i * 150 }, { x: cx, y: cy }, m, { d: 0.1, dur: 0.6 });
      else if (i === 2) one = C.appear(one, m, { d: 0.1 });
      svg += one;
      y += line;
    });
    y += P ? 26 : 22;
    // Bars, one linear scale. The cast bar keeps its own label; the value sits at the end of its own bar.
    const Fb = { ...F, label: P ? 20 : 26 }, Wb = F.W - 16, bx = F.cx - Wb / 2, bh = P ? 24 : 30, ws = P ? 22 : 28;
    const len = (v) => Math.max(7, (Wb * v) / max);
    const old = beat === 2 ? total(KINDS[0]) : null; // the scale the first two bars had before
    const spec = (k, i) => ({
      label: k.bar, value: total(k), text: ' ', narr: `bar-${i}`,
      from: beat === 1 ? 0 : i < 2 ? (total(k) * max) / old : 0,
    });
    const A = C.bars(F.cx, y, list.slice(0, 2).map(spec), { f: Fb, w: Wb, max, m, d: beat === 1 ? 0.6 : 0.3 });
    let boxes = A.boxes, barsSvg = A.svg;
    if (beat === 2) {
      const B3 = C.bars(F.cx, A.box.y + A.box.h + 15, [spec(KINDS[2], 2)], { f: Fb, w: Wb, max, m, d: 1.1 });
      boxes = boxes.concat(B3.boxes);
      barsSvg += B3.svg;
    }
    let vals = '';
    list.forEach((k, i) => {
      const b = boxes[i], by = b.y + Fb.label + 12, L = len(total(k)), txt = inWords(total(k)), tw = textWidth(txt, ws);
      const grown = (beat === 1 ? 0.6 + i * 0.3 : i < 2 ? 0.3 + i * 0.3 : 1.1) + 0.7;
      // Room after the bar: the words sit just past its end. No room: above the end of the bar.
      const lab = bx + L + 12 + tw <= bx + Wb
        ? C.label(bx + L + 12, by + bh / 2 + ws * 0.36, txt, { size: ws, anchor: 'start' })
        : C.label(bx + L, b.y + Fb.label, txt, { size: ws, anchor: 'end' });
      vals += C.appear(lab, m, { d: beat === 2 && i < 2 ? 1.0 : grown, dur: 0.3 });
    });
    svg += barsSvg + vals;
    y = boxes[boxes.length - 1].y + boxes[boxes.length - 1].h;
    if (beat === 1) {
      // bar-0 lit: an accent rim round it, and how many times the other fits in it.
      const b = boxes[0], by = b.y + Fb.label + 12;
      svg += C.ring({ x: bx, y: by, w: Wb, h: bh }, { tone: 'accent', pad: 5, m, d: 1.9, narr: null }).svg;
      const ratio = total(KINDS[0]) / total(KINDS[1]), k = Math.round(ratio);
      const say = `${ratio < k ? 'almost' : 'about'} ${k} times`;
      svg += C.appear(C.label(F.cx, y + (P ? 40 : 44), say, { size: P ? 26 : 32 }), m, { d: 2.0, dur: 0.3 });
      y += P ? 52 : 56;
    } else {
      // The tiny pair: one accent rim round the two slivers and their words.
      const b0 = boxes[0], b1 = boxes[1], y0 = b0.y + Fb.label + 12, y1 = b1.y + Fb.label + 12 + bh;
      const wmax = Math.max(...[0, 1].map((i) => textWidth(inWords(total(KINDS[i])), ws)));
      svg += C.ring({ x: bx, y: y0, w: 7 + 12 + wmax, h: y1 - y0 }, { tone: 'accent', pad: 6, m, d: 1.2, narr: null }).svg;
    }
    return { svg, h: y };
  }

  testState() {
    return { step: this.stepIndex, totals: KINDS.map(total), words: KINDS.map((k) => inWords(total(k))) };
  }
}
