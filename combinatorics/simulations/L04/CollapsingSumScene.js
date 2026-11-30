/**
 * CollapsingSumScene - blk-l04-s05: 1 x 1! + 2 x 2! + 3 x 3! = 4! - 1!.
 *   0 three term cards; 2 x 2! rewrites itself to 3! - 2! (kit transformTermsSvg), the other two dim
 *   1 1 x 1! becomes 2! - 1! and 3 x 3! becomes 4! - 3!, one after the other
 *   2 the three differences fly into one line; each middle pair (+2!, -2!) and (+3!, -3!) is linked and falls
 *     away together, leaving a ghost; 4! - 1! = 23 lands as the hero
 * Focus ids: term-0, term-1, term-2, pairs, answer. Colours are tokens only. ASCII only.
 * The morphing text is on the live layer (animate), its clock is the cast moment (wall time, never rAF time).
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import { MORPH_SVG_CSS, transformTermsSvg } from 'simulations/base/kit/SimMorphSvg.js';
import * as C from '../shared/CountCast.js';

const KS = [1, 2, 3];
const LAST = KS.length + 1;
const ANSWER = KS.reduce((a, k) => a + k * C.fact(k), 0);
const MAP = [0, 1, 2].map((idx) => [{ idx, dwellMs: null }]);
const MUL = String.fromCharCode(0xd7), MINUS = String.fromCharCode(0x2212);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;
const DUR = 0.75;
// When each card's rewrite starts, per step (seconds into the step's motion); null = it does not move.
const WHEN = [[null, 0.3, null], [0.2, null, 0.95]];

/** The term k x k! and the difference (k+1)! - k! it becomes; k! keeps its id so it glides. */
const termOf = (k) => [{ p: String(k), id: 'k' }, { p: ` ${MUL} `, id: 'x' }, { p: `${k}!`, id: 'f' }];
const diffOf = (k) => [{ p: `${k + 1}!`, id: 'g' }, { p: ` ${MINUS} `, id: 'm' }, { p: `${k}!`, id: 'f' }];

export class CollapsingSumScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'The sum 1 times 1 factorial plus 2 times 2 factorial plus 3 times 3 factorial. Each term rewrites itself as a difference of two factorials; in one line the middle factorials cancel in pairs, leaving 4 factorial minus 1 factorial = 23. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS + MORPH_SVG_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    this._cards = null;
    const out = this.stepIndex < 2 ? this._terms(F, m) : this._line(F, m);
    // Frames for the live-layer rewrite while it runs (the cast parts move by CSS on their own).
    if (m && this.stepIndex < 2 && m.t < 2) this.play(2.05 - m.t);
    return { svg: out };
  }

  /** Card centres and size: a column, big, in both orientations. */
  _layout(F) {
    const P = F.phone, w = P ? 262 : 300, size = P ? 40 : 44, h = size * 1.8, gap = P ? 44 : 30;
    const total = KS.length * h + (KS.length - 1) * gap, y0 = (F.H - total) / 2 + h / 2;
    const x = F.cx + (P ? 14 : 18);
    return { w, h, size, pts: KS.map((_, i) => ({ x, y: y0 + i * (h + gap) })), gap };
  }

  // s1 / s2: the cards; the text on them is drawn by animate (transformTermsSvg).
  _terms(F, m) {
    const L = this._layout(F), step = this.stepIndex;
    let svg = '';
    L.pts.forEach((p, i) => {
      const on = step === 1 || i === 1;
      const card = C.tag(p.x, p.y, '', { w: L.w, size: L.size, tone: C.TONE.filled, lit: on && step === 0 });
      svg += named(`term-${i}`, on ? card.svg : `<g opacity="0.38">${card.svg}</g>`);
      if (i) svg += C.label(p.x - L.w / 2 - 22, p.y - L.h / 2 - L.gap / 2 + L.size * 0.36, '+', { size: L.size, tone: 'muted' });
    });
    this._cards = { L, step, at: m ? Date.now() - m.t * 1000 : null };
    return svg;
  }

  animate() {
    const c = this._cards;
    if (!c || this.stepIndex !== c.step) return;
    const t = c.at == null ? Infinity : (Date.now() - c.at) / 1000;
    c.L.pts.forEach((p, i) => {
      const k = KS[i], start = WHEN[c.step][i];
      const done = c.step === 1 || i === 1;
      // Step 0: term-1 rewrites, the dim two stay as terms. Step 1: term-1 rests rewritten, the other two rewrite.
      const u = !done ? 0 : start == null ? 1 : Math.max(0, Math.min(1, (t - start) / DUR));
      transformTermsSvg(this.live, `t${i}`, termOf(k), diffOf(k), p.x, p.y + c.L.size * 0.36, u, {
        size: c.L.size, align: 'center', alpha: done ? 1 : 0.38,
      });
    });
  }

  // s3: one line of differences; the pairs are linked, then fall away together; the hero lands.
  _line(F, m) {
    const P = F.phone, L = this._layout(F), size = P ? 34 : 32;
    // Phone: two rows (the first two cards, then the third under the second), so the text stays big.
    const w = P ? 152 : 150, gap = P ? 26 : 36, per = P ? 2 : 3, total = per * w + (per - 1) * gap;
    const y = P ? 132 : 150, rowGap = 108, ys = KS.map((_, i) => y + (i >= per ? rowGap : 0));
    const xs = KS.map((_, i) => F.cx - total / 2 + w / 2 + (i >= per ? per - 1 : i) * (w + gap));
    // Each card: its two pieces, (k+1)! on the left and - k! on the right.
    const lx = (i) => xs[i] - size * 0.72, rx = (i) => xs[i] + size * 1.3;
    const PAIR_D = [0.95, 1.45];
    const isAway = (i, side) => (side === 'L' && i < KS.length - 1) || (side === 'R' && i > 0);
    const pairD = (i, side) => PAIR_D[side === 'L' ? i : i - 1];
    let cards = '', pieces = '', pairs = '';
    KS.forEach((k, i) => {
      const yi = ys[i], wrap = i >= per && (i - 1) < per;
      const card = C.tag(xs[i], yi, '', { w, size, tone: C.TONE.filled }).svg;
      cards += C.fly(card, L.pts[i], { x: xs[i], y: yi }, m, { d: 0.1 + i * 0.12, dur: 0.6 });
      const plusX = wrap ? xs[i] - w / 2 - gap / 2 - 4 : (xs[i - 1] + xs[i]) / 2;
      if (i) cards += C.appear(C.label(plusX, yi + size * 0.36, '+', { size, tone: 'muted' }), m, { d: 0.75 });
      const base = yi + size * 0.36;
      const left = C.label(xs[i] - size * 0.14, base, `${k + 1}!`, { size, num: true, anchor: 'end' });
      const right = C.label(xs[i] + size * 0.06, base, `${MINUS} ${k}!`, { size, num: true, anchor: 'start' });
      for (const [side, s] of [['L', left], ['R', right]]) {
        const piece = C.appear(s, m, { d: 0.55 + i * 0.12 });
        if (isAway(i, side)) pairs += C.fallAway(piece, m, { d: pairD(i, side), drop: 5, keep: 0.3 });
        else pieces += piece;
      }
    });
    // The links: pair 2! above the line, pair 3! below it; each stops short of its pieces.
    const top = y - size * 0.4 - 10, low = y + size * 0.36 + 15, bend = size * 1.6;
    const above = `M${lx(0)} ${top}C${lx(0)} ${top - bend} ${rx(1)} ${top - bend} ${rx(1)} ${top}`;
    // On a phone the third card is a row down: the 3! link runs from under the second card to the top of the third.
    const top2 = ys[2] - size * 0.4 - 10, mid = (low + top2) / 2;
    const below = ys[2] === y ? `M${lx(1)} ${low}C${lx(1)} ${low + bend} ${rx(2)} ${low + bend} ${rx(2)} ${low}`
      : `M${lx(1)} ${low}C${lx(1)} ${mid} ${rx(2)} ${mid} ${rx(2)} ${top2}`;
    const links = C.drawn(above, 'var(--sim-accent)', 3, m, { d: 0.85, dur: 0.4 }) + C.drawn(below, 'var(--sim-accent)', 3, m, { d: 1.35, dur: 0.4 });
    const heroY = ys[2] + (P ? 110 : 108), heroSize = P ? 84 : 92;
    const hero = C.hero(F.cx + (P ? 64 : 72), heroY, ANSWER, { f: F, size: heroSize });
    const line = C.label(hero.box.x - 16, heroY + heroSize * 0.78, `${LAST}! ${MINUS} 1! =`, { size: P ? 32 : 36, anchor: 'end', num: true });
    return cards + pieces + named('pairs', links + pairs) + C.appear(line, m, { d: 1.95 }) + named('answer', C.pop(hero.svg, m, { d: 2.1 }));
  }

  testState() {
    return { step: this.stepIndex, answer: this.stepIndex === 2 ? ANSWER : null, check: C.fact(LAST) - C.fact(1) };
  }
}
