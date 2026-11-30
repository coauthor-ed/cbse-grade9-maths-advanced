/**
 * KeepTogetherScene - blk-l05-s05: four friends in a row, A and B kept together. Beats s1, a1, s2, a2, s3.
 *   0 (s1) A and B join into one block; the three units are ringed; 3! = 6
 *   1 (a1) the same, at rest (ask: why 3 units?)
 *   2 (s2) under it, the same row with A and B swapped inside the block; 3! x 2! = 12
 *   3 (a2) the same, at rest (ask: why times 2!?)
 *   4 (s3) a bar of all 24 rows; the 12 together rows fall out of it as a second bar, a ghost left behind; 24 - 12 = 12 apart
 * Focus ids: group, units, inside, answer, all-rows, together, apart. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import * as C from '../shared/CountCast.js';

const FOUR = ['A', 'B', 'C', 'D'], PAIR = FOUR.slice(0, 2), REST = FOUR.slice(2);
const UNITS = 1 + REST.length, INSIDE = PAIR.length;
const ROWS = C.fact(UNITS) * C.fact(INSIDE), ALL = C.fact(FOUR.length), APART = ALL - ROWS;
const MAP = [0, 1, 2, 3, 4].map((idx) => [{ idx, dwellMs: null }]);
const MUL = String.fromCharCode(0xd7), MINUS = String.fromCharCode(0x2212);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

export class KeepTogetherScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 5: MAP, 3: [MAP[0], MAP[2], MAP[4]] };
  static ARIA_LABEL = 'Four friends A, B, C and D. A and B join into one block, so there are 3 units: 3 factorial is 6. A and B can swap inside the block: 12 rows. Of all 24 rows, 12 keep A and B apart. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), i = this.stepIndex;
    // An ask beat shows the step before it, at rest: nothing new, no answer.
    const m = i === 1 || i === 3 ? null : C.moment(this);
    const draw = [this._join, this._join, this._inside, this._inside, this._apart][i];
    const h = draw.call(this, F, null, 0).h;
    return { svg: draw.call(this, F, m, Math.max(0, (F.H - h) / 2)).svg };
  }

  // A line that ends on "=" with the hero after it; the hero carries the id.
  _equals(F, y, text, value, o) {
    const ts = o.ts ?? F.math, hs = o.hs, lw = textWidth(text, ts), hw = textWidth(String(value), hs), gap = 14;
    const x0 = F.cx - (lw + gap + hw) / 2;
    const line = C.label(x0, y + hs * 0.84, text, { size: ts, anchor: 'start', num: true });
    const hero = C.hero(x0 + lw + gap + hw / 2, y, value, { f: F, size: hs, narr: o.narr, label: o.label });
    return { svg: C.appear(line, o.m, { d: o.d }) + C.appear(hero.svg, o.m, { d: o.d + 0.2 }), box: hero.box };
  }

  _join(F, m, y0) {
    // Phone: at r 33 the ringed row already spans the frame, so the units grow by height instead:
    // larger unit numbers and a larger "3! = 6", spaced to fill the stage; paint centres the whole.
    const P = F.phone, r = P ? 33 : 44;
    const row = C.block(F.cx, y0 + 8, [PAIR, ...REST], { f: F, r, join: true, m });
    // Each unit ringed as one: the block, C, D.
    const rings = row.boxes.map((b, k) => C.ring(b, { pad: P ? 8 : 10, tone: C.TONE.group, m, d: 0.85 + k * 0.15 }).svg).join('');
    const nums = row.boxes.map((b, k) => C.appear(C.label(b.x + b.w / 2, b.y + b.h + (P ? 50 : 42), String(k + 1), { size: P ? 32 : F.text + 4, tone: 'muted', num: true }), m, { d: 0.95 + k * 0.15 })).join('');
    const fy = row.box.y + row.box.h + (P ? 170 : 112);
    const line = C.formula(F.cx, fy, `${UNITS}! = ${C.fact(UNITS)}`, { size: P ? 72 : 56 });
    const svg = row.svg + named('units', rings + nums) + C.appear(line.svg, m, { d: 1.55 });
    return { svg, h: line.bottom - y0 };
  }

  _inside(F, m, y0) {
    const P = F.phone, r = P ? 28 : 34, gap = P ? 34 : 26;
    const top = C.block(F.cx, y0 + 6, [PAIR, ...REST], { f: F, r });
    const low = C.block(F.cx, top.box.y + top.box.h + gap, [PAIR.slice().reverse(), ...REST], { f: F, r, swap: true, m, narr: 'inside' });
    // The two orders inside the block, side by side in words.
    const tagY = low.box.y + low.box.h + (P ? 30 : 26);
    const pairWord = `${PAIR.join('')} or ${PAIR.slice().reverse().join('')}`;
    const bb = low.boxes[0], tg = C.tag(bb.x + bb.w / 2, tagY, pairWord, { size: F.text, tone: C.TONE.joined, lit: true });
    const eq = this._equals(F, tg.box.y + tg.box.h + (P ? 22 : 18), `${UNITS}! ${MUL} ${INSIDE}! =`, ROWS, {
      hs: P ? 64 : 70, narr: 'answer', m, d: 1.0,
    });
    const svg = C.appear(top.svg, m, { d: 0, dur: 0.2 }) + low.svg + C.appear(tg.svg, m, { d: 0.75 }) + eq.svg;
    return { svg, h: eq.box.y + eq.box.h - y0 };
  }

  _apart(F, m, y0) {
    const P = F.phone, W = F.W - 24, cx = F.cx;
    // All 24 rows as one bar; the 12 together rows are its right part and drop out of it.
    const all = C.bars(cx, y0, [{ label: `all ${ALL} rows`, value: APART, from: ALL, text: ' ', tone: C.TONE.option, narr: 'all-rows' }], {
      f: F, w: W, max: ALL, m, d: 0.75,
    });
    const barY = (b) => b.y + F.label + 12;
    const gy = P ? 34 : 28, y1 = all.box.y + all.box.h + gy, half = W * (ROWS / ALL);
    const tog = C.bars(cx - W / 2 + (W - half) + half / 2, y1, [{ label: `${ROWS} together`, value: ROWS, text: ' ', tone: C.TONE.joined, narr: 'together' }], {
      f: F, w: half, max: ROWS,
    });
    const drop = { x: tog.box.x + tog.box.w / 2, y: barY(all.box) - barY(tog.box) + tog.box.y + tog.box.h / 2 };
    const fell = C.fly(tog.svg, drop, { x: tog.box.x + tog.box.w / 2, y: tog.box.y + tog.box.h / 2 }, m, { d: 0.75, dur: 0.6, arc: 0 });
    const eq = this._equals(F, tog.box.y + tog.box.h + (P ? 40 : 30), `${ALL} ${MINUS} ${ROWS} =`, APART, {
      hs: P ? 64 : 72, narr: 'apart', label: 'rows apart', m, d: 1.5,
    });
    return { svg: all.svg + fell + eq.svg, h: eq.box.y + eq.box.h - y0 };
  }

  testState() { return { step: this.stepIndex, rows: ROWS, all: ALL, apart: APART }; }
}
