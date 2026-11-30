/**
 * OrderCloseScene - blk-l06-s08, the hook into the next lesson: a code of 4 letters from 26.
 *   0 a code A B B K (a repeat) with a small 26 under each; larger, the cards AB and BA come up to each other and
 *     stay two cards
 * No product, no formula, no verdict word: the next lesson answers.
 * Focus id: cards. The end state needs no history. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const LETTERS = 26, CODE = ['A', 'B', 'B', 'K'], PLACES = CODE.length;
const CARDS = [['A', 'B'], ['B', 'A']];
const NEQ = String.fromCharCode(0x2260);
const MAP = [[{ idx: 0, dwellMs: null }]];

export class OrderCloseScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { [MAP.length]: MAP };
  static ARIA_LABEL = `A code of ${PLACES} letters, ${CODE.join(' ')}, with a repeated letter and ${LETTERS} letters possible in each place. Below it the cards AB and BA move towards each other and stay two different cards. Tap to play it again.`;

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), P = F.phone, m = C.moment(this);
    // The code is the smaller part: the two cards are what the slide names.
    const size = P ? 58 : 70, r = P ? 29.5 : 36;
    const code = C.slots(F.cx, 0, CODE.map((v) => ({ v, count: LETTERS })),
      { f: F, size, gap: P ? 10 : 14, countSize: P ? 22 : 24 });
    const k = C.card(0, 0, CARDS[0], { r }).box;
    const gap = P ? 34 : 64, y = code.box.h + (P ? 80 : 56) + k.h / 2;
    // Cards this large have little room along the line, so they also rise from below.
    const side = (i) => (i ? 1 : -1);
    const at = CARDS.map((_, i) => ({ x: F.cx + side(i) * (k.w + gap) / 2, y }));
    const reach = Math.max(0, F.W / 2 - (k.w + gap) / 2 - 0.54 * k.w - 4);   // room for the cast's lift in flight
    let cards = CARDS.map((items, i) => {
      const from = { x: at[i].x + side(i) * reach, y: at[i].y + (P ? 76 : 44) };
      return C.fly(C.card(at[i].x, at[i].y, items, { r, lit: true }).svg, from, at[i], m, { d: 0.3, dur: 0.8, arc: 0 });
    }).join('');
    cards += C.pop(C.label(F.cx, y + F.math * 0.4, NEQ, { size: P ? 36 : 46, weight: 800 }), m, { d: 1.1 });
    const h = y + k.h / 2 + 6;
    return { svg: `<g transform="translate(0 ${Math.max(0, (F.H - h) / 2)})">${code.svg}<g data-narr="cards">${cards}</g></g>` };
  }

  testState() {
    return { step: this.stepIndex, places: PLACES, choices: LETTERS, code: CODE.join(''), cards: CARDS.map((c) => c.join('')), merged: false };
  }
}
