/**
 * CountingTimelineScene - blk-l07-s06: counting in India, then later work. Bridged in place onto the cast
 * (the old DomSimulation strip of s10 is gone; blk-l07-s10, unlinked, still points here).
 *   0 the history strip, its first cell lit: vikalpa / Pingala; four light and heavy syllable marks land in turn,
 *     the 1 or 0 under each.
 *   1 the second cell lit: Sushruta Samhita; six taste tokens drop into six slots, a 2 under each (in or out);
 *     2^6 = 64; the empty mix is crossed out; 64 - 1 = hero 63.
 *   2 the third and fourth cells lit: Mahavira and Bhaskara II; Pascal and Bernoulli.
 * The strip is the cast strip (op: false), one cell lit a beat, the rest at 0.38. No faces, portraits or maps.
 * Focus ids: era-0, era-1, era-2, era-3 (each on the lit era's part of the figure). Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import * as C from '../shared/CountCast.js';

const ERAS = ['Pingala', 'Sushruta', 'Mahavira', 'Bernoulli'];
const LIT = [[0], [1], [2, 3]];
const MAP = LIT.map((_, idx) => [{ idx, dwellMs: null }]);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;
const at = (y, svg) => `<g transform="translate(0 ${Math.round(y)})">${svg}</g>`;

// Pingala: a heavy syllable is a 1, a light one a 0.
const HEAVY = String.fromCharCode(0x2014), LIGHT = String.fromCharCode(0x2022), MINUS = String.fromCharCode(0x2212);
const MARKS = [1, 0, 0, 1];
// Sushruta: six tastes, each in a mix or not.
const TASTES = ['A', 'B', 'C', 'D', 'E', 'F'], WAYS = 2;
const MIXES = Math.pow(WAYS, TASTES.length), REAL = MIXES - 1;
// Later work: two people for each lit cell.
const LATER = [
  [{ name: 'Mahavira', date: '9th century' }, { name: 'Bhaskara II', date: '12th century' }],
  [{ name: 'Pascal', date: 'in Europe' }, { name: 'Bernoulli', date: '1713' }],
];

export class CountingTimelineScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'A history strip of counting in four cells: Pingala, the Sushruta Samhita, Mahavira and Bhaskara II, then Pascal and Bernoulli. One cell is lit each step: syllable marks as 1s and 0s, six tastes in or out giving 63 mixes, then the later names. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), lit = LIT[this.stepIndex] ?? LIT[0];
    const strip = this._strip(F, lit);
    const part = [this._pingala, this._tastes, this._later][this.stepIndex].call(this, F, m, strip);
    return { svg: strip.svg + part };
  }

  /** The strip: one row of four on the side, two rows of two on the phone. Returns the cell centres and bottoms. */
  _strip(F, lit) {
    const cells = ERAS.map((v, i) => ({ v, lit: lit.includes(i), dim: !lit.includes(i) }));
    if (!F.phone) {
      const h = 52, s = C.strip(F.cx, 12, cells, { f: { ...F, text: 23 }, op: false, cell: 124, gap: 10, h });
      return { svg: s.svg, pts: s.pts.map((p) => ({ x: p.x, y: p.y + h / 2 })), bottom: 12 + h };
    }
    const h = 48, rows = [cells.slice(0, 2), cells.slice(2)].map((row, k) => C.strip(F.cx, 8 + k * (h + 10), row, { f: F, op: false, cell: 160, gap: 14, h }));
    const pts = rows.flatMap((s) => s.pts.map((p) => ({ x: p.x, y: p.y + h / 2 })));
    return { svg: rows.map((s) => s.svg).join(''), pts, bottom: 8 + 2 * h + 10 };
  }

  /** Top of a block of height h, centred in the room under the strip. */
  _top(F, strip, h) {
    const room = strip.bottom + (F.phone ? 18 : 22);
    return room + Math.max(0, (F.H - 8 - room - h) / 2);
  }

  /** A line from a lit cell down to its part of the figure, stopping 8 px short of it. */
  _pin(from, x, y, m, d) {
    const mid = from.y + (y - from.y) * 0.35;
    const path = Math.abs(from.x - x) < 1 ? `M${from.x} ${from.y + 4}V${y - 8}` : `M${from.x} ${from.y + 4}V${mid}H${x}V${y - 8}`;
    return C.drawn(path, 'var(--sim-accent)', 3, m, { d, dur: 0.45 });
  }

  _pingala(F, m, strip) {
    const P = F.phone, cx = F.cx, r = P ? 34 : 36, word = P ? 42 : 50, line = P ? 20 : 26, digit = P ? 34 : 38;
    const yWord = word * 0.84, yWho = yWord + line + 22, cy = yWho + 30 + r, yDigit = cy + r + digit + 10, yKey = yDigit + line + 26;
    const h = yKey + 8, top = this._top(F, strip, h);
    const xs = C.rowXs(cx, MARKS.length, 2 * r, r * (P ? 0.55 : 0.8));
    let svg = C.appear(C.label(cx, yWord, 'vikalpa', { size: word, weight: 800 }), m, { d: 0.3 });
    svg += C.appear(C.label(cx, yWho, 'Pingala, 3rd-2nd century BCE', { size: line, tone: 'muted' }), m, { d: 0.45 });
    // The marks land in turn, then the 1 or 0 under each.
    MARKS.forEach((b, i) => {
      svg += C.pop(C.token(xs[i], cy, b ? HEAVY : LIGHT, { r, tone: b ? C.TONE.filled : C.TONE.option }).svg, m, { d: 0.7 + i * 0.18 });
      svg += C.appear(C.label(xs[i], yDigit, String(b), { size: digit, weight: 800, num: true }), m, { d: 1.35 + i * 0.12 });
    });
    svg += C.appear(C.label(cx, yKey, `heavy = 1, light = 0`, { size: line, tone: 'muted' }), m, { d: 1.95 });
    const pin = P ? '' : this._pin(strip.pts[0], cx, top, m, 0.1);
    return named('era-0', pin + at(top, svg));
  }

  _tastes(F, m, strip) {
    const P = F.phone, cx = F.cx, title = P ? 22 : 28, size = P ? 44 : 52, line = P ? 19 : 24, math = P ? 32 : 36, big = P ? 52 : 56;
    const yTitle = title * 0.84, slotTop = yTitle + (P ? 14 : 16);
    const countSize = Math.max(17, Math.min(F.text + 4, size * 0.62)), yCount = slotTop + size + 6 + countSize;
    const yIn = yCount + line + 8, yPow = yIn + math + 20, lineTop = yPow + 22;
    // Six tastes, one slot each: each is in or out, so 2 under each. They drop in in turn, a short drop clear of the title.
    const drop = (i) => ({ x: cx + (i - (TASTES.length - 1) / 2) * (size + (P ? 8 : 12)), y: slotTop + size / 2 - 16 });
    const sl = C.slots(cx, slotTop, TASTES.map((v) => ({ v, count: WAYS })), { f: F, size, gap: P ? 8 : 12, from: TASTES.map((_, i) => drop(i)), m, d: 0.5, lag: 0.1 });
    let svg = C.appear(C.label(cx, yTitle, 'Sushruta Samhita', { size: title, weight: 800 }), m, { d: 0.25 });
    svg += sl.svg + C.appear(C.label(cx, yIn, 'each: in or out', { size: line, tone: 'muted' }), m, { d: 1.2 });
    svg += C.appear(C.formula(cx, yPow, `${WAYS}^${TASTES.length} = ${MIXES}`, { size: math }).svg, m, { d: 1.45 });
    // The one mix with no taste is crossed out; what is left is the hero, after "=".
    const minus = `${MIXES} ${MINUS} 1 =`, mw = minus.length * math * 0.56, hw = big * 1.2, gap = P ? 16 : 22;
    const empty = C.card(0, 0, [], { r: P ? 16 : 18 }), ew = empty.box.w;
    const x0 = cx - (ew + gap + mw + 22 + hw) / 2, ex = x0 + ew / 2, ey = lineTop + big * 0.5;
    const card = C.card(ex, ey, [], { r: P ? 16 : 18 });
    const slash = `M${ex - ew * 0.42} ${ey + card.box.h * 0.42}L${ex + ew * 0.42} ${ey - card.box.h * 0.42}`;
    svg += C.appear(card.svg + C.label(ex, ey + card.box.h / 2 + line + 4, 'no taste', { size: line, tone: 'muted' }), m, { d: 1.6 });
    svg += C.drawn(slash, 'var(--sim-bad)', 4, m, { d: 1.72, dur: 0.35 });
    const base = lineTop + big * 0.84, xm = x0 + ew + gap + mw;
    svg += C.appear(C.label(xm, base, minus, { size: math, weight: 800, num: true, anchor: 'end' }), m, { d: 1.8 });
    const hero = C.hero(xm + 22 + hw / 2, lineTop, REAL, { f: { ...F, small: line }, size: big, w: hw + 20, label: 'mixes', narr: 'answer' });
    svg += C.pop(hero.svg, m, { d: 1.95 });
    const h = Math.max(hero.box.y + hero.box.h, ey + card.box.h / 2 + line + 8);
    const top = this._top(F, strip, h);
    const pin = P ? '' : this._pin(strip.pts[1], cx, top, m, 0.1);
    return named('era-1', pin + at(top, svg));
  }

  _later(F, m, strip) {
    const P = F.phone, size = P ? 22 : 28, date = P ? 24 : 28;
    // Phone: each column as wide as its widest tag, the two columns 20 apart and centred (Bhaskara II and Bernoulli
    // stood about 4 px apart), and the second row lower, into the band that stood empty.
    const colW = LATER.map((people) => Math.max(...people.map((p) => textWidth(p.name, size) + size * 1.2)));
    const colGap = 20, x0 = F.cx - (colW[0] + colGap + colW[1]) / 2;
    const xs = P ? [x0 + colW[0] / 2, x0 + colW[0] + colGap + colW[1] / 2] : [F.cx - 132, F.cx + 132];
    const th = size * 1.7, rowH = th + date + 16, gapRow = P ? 96 : 26, h = 2 * rowH + gapRow;
    const top = this._top(F, strip, h);
    return LATER.map((people, k) => {
      let svg = '';
      people.forEach((p, i) => {
        const y = i * (rowH + gapRow), d = 0.55 + k * 0.6 + i * 0.25;
        svg += C.pop(C.tag(xs[k], y + th / 2, p.name, { size, tone: C.TONE.filled, lit: true }).svg, m, { d });
        svg += C.appear(C.label(xs[k], y + th + 8 + date * 0.84, p.date, { size: date, tone: 'muted', num: /^\d+$/.test(p.date) }), m, { d: d + 0.15 });
      });
      return named(`era-${k + 2}`, this._pin(strip.pts[k + 2], xs[k], top, m, 0.1 + k * 0.5) + at(top, svg));
    }).join('');
  }

  testState() { return { step: this.stepIndex, lit: (LIT[this.stepIndex] ?? []).slice(), mixes: MIXES, real: REAL }; }
}
