/**
 * GuessTimeScene - blk-l07-s05: how long a guessing program needs to try every password.
 *   0 a time line in days: the bar for all 26^8 passwords grows to about 2.4 days
 *   1 the time line in years: the bar for all 70^8 passwords grows to about 18 years; the days bar shrinks to a
 *     sliver, and a zoomed day ruler under the sliver keeps its 2.4 days readable
 * One small status line: one million guesses a second (assumed). Focus ids: bar-0, bar-1. Tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import * as C from '../shared/CountCast.js';

const RATE = 1e6, DAY = 86400, YEAR = 31557600; // guesses a second (assumed); seconds a day; a year of 365.25 days
const LETTERS = { n: 26, r: 8 }, MIXED = { n: 70, r: 8 };
const seconds = (k) => Math.pow(k.n, k.r) / RATE;
const DAYS = seconds(LETTERS) / DAY, YEARS = seconds(MIXED) / YEAR;
const DAY_MAX = Math.ceil(DAYS), YEAR_MAX = Math.ceil(YEARS / 5) * 5;
const daysWords = `about ${Math.round(DAYS * 10) / 10} days`, yearsWords = `about ${Math.round(YEARS)} years`;
const MILLION = ['one', 'ten', 'a hundred'][Math.round(Math.log10(RATE)) - 6] ?? '';
const STATUS = `${MILLION} million guesses a second (assumed)`;
const MAP = [0, 1].map((idx) => [{ idx, dwellMs: null }]);
const shift = (dy, svg) => `<g transform="translate(0 ${Math.round(dy)})">${svg}</g>`;
const plural = (v, one) => `${v} ${one}${v === 1 ? '' : 's'}`;

export class GuessTimeScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static ARIA_LABEL = 'At an assumed one million guesses a second, trying every password of 8 small letters takes about 2.4 days, and every password of 8 characters from about 70 kinds takes about 18 years. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), H = this.stageHeight(st), P = F.phone;
    const ss = P ? 17 : 20, status = C.label(F.cx, ss, STATUS, { size: ss, tone: 'muted' });
    const { svg, h } = [this._days, this._years][this.stepIndex].call(this, F, m, ss * 2.2);
    return { svg: shift((H - h) / 2, status + svg) };
  }

  // A ruler under a bar: a tick at each mark, a label under each (the first one bare when `bare`).
  _ruler(x, w, y, max, every, unit, o) {
    let svg = `<path d="M${x} ${y}H${x + w}" style="fill:none;stroke:var(--sim-stroke);stroke-width:2"/>`;
    for (let v = 0; v <= max; v += every) {
      const tx = x + (w * v) / max, last = v + every > max;
      svg += `<path d="M${tx} ${y - 6}V${y + 8}" style="fill:none;stroke:var(--sim-stroke);stroke-width:2"/>`;
      if ((v === 0 && o.bare) || (v % (o.labelEvery ?? every) && !last)) continue;
      const text = v === 0 ? '0' : last || !o.short ? plural(v, unit) : String(v);
      svg += C.label(tx, y + 10 + o.size, text, { size: o.size, tone: 'muted', anchor: v === 0 ? 'start' : last ? 'end' : 'middle' });
    }
    return svg;
  }

  // One bar with no cast text. The name on its own line (o.beside: right of the bar, on its line); the value at the
  // end of the bar, on its own line (o.inline: on the name's line, when both fit).
  _bar(F, x, w, y, o) {
    const P = F.phone, ns = o.ns ?? (P ? 20 : 26), ws = o.ws ?? (P ? 24 : 34), k = o.k ?? 1, bh = (P ? 24 : 30) * k;
    const L = Math.max(7, (w * o.value) / o.max);
    let svg = '', top = y;
    if (o.name && !o.beside) {
      svg += C.label(x, y + ns, o.name, { size: ns, anchor: 'start' });
      if (!o.inline) top += ns * 1.35;
    }
    if (o.words) {
      const base = o.inline ? y + Math.max(ns, ws * 0.8) : top + ws;
      svg += C.appear(C.label(x + L, base, o.words, { size: ws, anchor: 'end' }), o.m, { d: o.wd ?? 1.0, dur: 0.3 });
      top = o.inline ? base + ws * 0.4 : top + ws * 1.3;
    }
    if (o.name && o.beside) svg += C.label(x + L + 12, top + bh / 2 + ns * 0.36, o.name, { size: ns, anchor: 'start' });
    const Fb = { ...F, label: 1 };
    const b = C.bars(x + w / 2, top - 13, [{ label: ' ', value: o.value, text: ' ', from: o.from, narr: o.narr }], { f: Fb, w, max: o.max, m: o.m, d: o.d });
    // o.k: a thicker bar (the cast bar is 24 / 30 tall), stretched down from its top edge.
    const bar = k === 1 ? b.svg : `<g transform="translate(0 ${top}) scale(1 ${k}) translate(0 ${-top})">${b.svg}</g>`;
    return { svg: svg + bar, barTop: top, bottom: top + bh, len: L };
  }

  _days(F, m, y0) {
    // About 1.4x the s2 sizes, so the one bar fills the stage (the words still end at the bar's end).
    const P = F.phone, w = F.W - 16, x = 8, rs = P ? 28 : 30, gap = P ? 34 : 30;
    const bar = this._bar(F, x, w, y0 + (P ? 44 : 24), { name: '8 small letters', ns: P ? 32 : 40, ws: P ? 34 : 54, k: 1.4, value: DAYS, max: DAY_MAX, words: daysWords, from: 0, narr: 'bar-0', m, d: 0.4 });
    const ruler = this._ruler(x, w, bar.bottom + gap, DAY_MAX, 1, 'day', { size: rs, short: P });
    return { svg: bar.svg + C.appear(ruler, m, { d: 0.15 }), h: bar.bottom + gap + 10 + rs * 1.3 };
  }

  _years(F, m, y0) {
    const P = F.phone, w = F.W - 16, x = 8, rs = P ? 18 : 22;
    // The 70-kinds bar grows; the letters bar shrinks from its length on the day line to a sliver on this one.
    const big = this._bar(F, x, w, y0 + 6, { name: '8 of 70 kinds', value: YEARS, max: YEAR_MAX, words: yearsWords, inline: !P, from: 0, narr: 'bar-1', m, d: 0.8, wd: 1.5 });
    const wasLen = DAYS / DAY_MAX;
    const small = this._bar(F, x, w, big.bottom + 14, { name: '8 small letters', value: DAYS / 365.25, max: YEAR_MAX, from: wasLen * YEAR_MAX, beside: true, narr: 'bar-0', m, d: 0.15 });
    const ry = small.bottom + 18, ruler = this._ruler(x, w, ry, YEAR_MAX, 5, 'year', { size: rs, bare: true, short: true, labelEvery: P ? 10 : 5 });
    // The zoom: under the sliver, a box with the day line at full size.
    const zx = x, zy = ry + 10 + rs * 1.3 + (P ? 22 : 18), zw = P ? 250 : 300, pad = 12;
    const inner = this._bar(F, zx + pad, zw - 2 * pad, zy + pad - 4, { value: DAYS, max: DAY_MAX, words: daysWords, ws: P ? 22 : 28, from: 0, narr: 'zoom', m, d: 1.7, wd: 2.1 });
    const zr = this._ruler(zx + pad, zw - 2 * pad, inner.bottom + 14, DAY_MAX, 1, 'day', { size: P ? 17 : 18, short: true });
    const zh = inner.bottom + 14 + 10 + (P ? 17 : 18) * 1.3 + pad - zy;
    const box = `<rect x="${zx}" y="${zy}" width="${zw}" height="${zh}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-label-muted);stroke-width:2;stroke-dasharray:8 6"/>`;
    // Two thin lines from the sliver's ends to the box's top corners: down past the bare 0 tick, then out under the labels.
    const lines = C.drawn(`M${x} ${small.bottom + 2}V${zy}`, 'var(--sim-label-muted)', 2, m, { d: 1.3, dur: 0.3 })
      + C.drawn(`M${x + small.len} ${small.bottom + 2}V${ry + 14 + rs * 1.3}L${zx + zw} ${zy}`, 'var(--sim-label-muted)', 2, m, { d: 1.3, dur: 0.4 });
    const zoom = lines + C.appear(box + inner.svg + zr, m, { d: 1.55, dur: 0.35 });
    return { svg: big.svg + small.svg + C.appear(ruler, m, { d: 0.1 }) + zoom, h: zy + zh + 4 };
  }

  testState() { return { step: this.stepIndex, days: Math.round(DAYS * 10) / 10, years: Math.round(YEARS), status: STATUS, textW: textWidth(STATUS, 17) }; }
}
