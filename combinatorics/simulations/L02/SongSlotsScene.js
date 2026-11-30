/**
 * SongSlotsScene - blk-l02-s08, the close of L02.
 *   0 ten song tokens leave the row one by one for ten slots, each count lands with its token: 10, 9, ... 1 options
 *   1 the songs step back and all ten counts are written out as the long product, which ends "= ?" (the next lesson names and works it out)
 * A host with one beat gets step 1, the whole picture. Never the value, never the short sign.
 * Focus ids: pool, slots, product. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const SONGS = Array.from({ length: 10 }, (_, i) => String.fromCharCode(65 + i));
const COUNTS = C.fallingFrom(SONGS.length, SONGS.length);
const PER = 5, TIMES = String.fromCharCode(0xd7);
const START = 0.12, LAG = 0.11, FLIGHT = 0.6;
const ROWS = [0, PER];
const MAP = [0, 1].map((idx) => [{ idx, dwellMs: null }]);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

export class SongSlotsScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 1: [MAP[1]], 2: MAP };
  static ARIA_LABEL = 'Ten lettered songs A to J fill ten slots, one each. The options under the slots fall from 10 to 1. The product of the ten options ends in a question mark. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), P = F.phone, m = C.moment(this), close = this.stepIndex >= 1;
    const G = P
      ? { r: 26, size: 60, gap: 11, num: 26, line: 118, after: 44, math: 33 }
      : { r: 25, size: 66, gap: 22, num: 28, line: 114, after: 22, math: 38 };
    const slotsH = G.line + G.size + 10 + G.num;
    const songs = (y, mo) => C.options(F.cx, y, SONGS.map((v) => ({ v, out: true })), { f: F, r: G.r, cols: PER, narr: 'pool', m: mo });
    const trayH = songs(0, null).box.h;
    const before = (F.H - (trayH + G.after + slotsH)) / 2;
    const slotsFirst = before + trayH + G.after;
    const productH = 2 * G.math * 1.4 + 22;
    const top = close ? (F.H - (slotsH + (P ? 46 : 26) + productH)) / 2 : slotsFirst;

    let svg = '', pool = null;
    if (!close) { pool = songs(before, m); svg += pool.svg; }

    const rows = ROWS.map((i0, row) => {
      let slots = '', counts = '';
      const y = top + row * G.line, five = SONGS.slice(i0, i0 + PER);
      const xs = five.map((_, j) => F.cx + (j - (PER - 1) / 2) * (G.size + G.gap));
      five.forEach((v, j) => {
        const i = i0 + j, d = START + i * LAG, base = y + G.size + 8 + G.num * 0.85;
        counts += C.pop(C.label(xs[j], base, COUNTS[i], { size: G.num, tone: C.TONE.option, num: true, weight: 800 }),
          close ? null : m, { d: d + FLIGHT, dur: 0.3 });   // with its own token
        slots += C.slots(xs[j], y, [{ v }], { f: F, size: G.size, ids: `song${i}`, m: close ? null : m, d,
          from: close ? undefined : [pool.pts[i]] }).svg;
      });
      return { counts, slots };
    });
    // Row two first, so its flights pass behind row one and its counts. On the close the counts are the evidence: they stay lit.
    const group = named('slots', close
      ? rows.map((R) => R.counts).join('') + C.dimTo(rows.map((R) => R.slots).join(''), m)
      : [...rows].reverse().map((R) => R.counts + R.slots).join(''));
    if (!close) return { svg: svg + group };

    svg += C.fly(group, { x: F.cx, y: slotsFirst }, { x: F.cx, y: top }, m, { d: 0, dur: 0.45, arc: 0 });
    const y1 = top + slotsH + (P ? 46 : 26), y2 = y1 + G.math * 1.4 + 10;
    const opt = { f: F, size: G.math, tones: Array(PER).fill(C.TONE.option) };
    const one = C.product(F.cx - G.math * 0.4, y1, COUNTS.slice(0, PER), { ...opt, value: false, answer: 'product-0' });
    const times = C.appear(C.label(one.box.x + one.box.w + G.math * 0.5, y1 + G.math * 0.84, TIMES, { size: G.math * 0.9, tone: 'muted' }), m, { d: 0.95 });
    const two = C.product(F.cx, y2, COUNTS.slice(PER), { ...opt, value: '?', answer: 'product-1' });
    return { svg: svg + named('product', C.pop(one.svg, m, { d: 0.5 }) + times + C.pop(two.svg, m, { d: 1.2 })) };
  }

  testState() {
    return { step: this.stepIndex, songs: SONGS.length, counts: COUNTS.join(' '), valueShown: false };
  }
}
