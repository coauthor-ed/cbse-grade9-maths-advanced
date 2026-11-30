/**
 * DetourOrderScene - blk-l06-d1: suppose the count with order is right.
 *   0 ABC and BAC sit side by side in that count, as committee 1 and committee 2 (the learner's supposition)
 *   1 the ask: the two cards lit with a question mark, the rest dim. No merge, no sign, no verdict.
 * Focus ids: card-abc, card-bac. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const N = 12, TWO = [['A', 'B', 'C'], ['B', 'A', 'C']], R = TWO[0].length;
const MAP = [0, 1].map((idx) => [{ idx, dwellMs: null }]);

export class DetourOrderScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static ARIA_LABEL = 'Two cards, ABC and BAC, side by side in your count. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), P = F.phone, ask = this.stepIndex === 1;
    const total = C.nPr(N, R);
    const hero = C.hero(F.cx, P ? 6 : 16, total, { f: F, size: P ? 60 : 68, label: 'your count', dim: ask, narr: 'count' });
    const pts = P ? [{ x: F.cx, y: 168 }, { x: F.cx, y: 310 }] : [{ x: F.cx - 148, y: 206 }, { x: F.cx + 148, y: 206 }];
    // They come out from under the count, never across it.
    const out = { x: F.cx, y: hero.box.y + hero.box.h + 50 };
    const cards = TWO.map((items, i) => {
      const p = pts[i], d = 0.15 + i * 0.5;
      const k = C.card(p.x, p.y, items, { r: P ? 28 : 29, lit: ask });
      let one = ask
        ? C.pop(k.svg, m, { d: 0.1 + i * 0.15 })
        : C.appear(C.fly(k.svg, out, p, m, { d, arc: 0 }), m, { d, dur: 0.2 });
      if (!ask) one += C.appear(C.tag(p.x, k.box.y + k.box.h + (P ? 24 : 34), `committee ${i + 1}`, { size: F.label, tone: C.TONE.filled }).svg, m, { d: d + 0.6 });
      return `<g data-narr="card-${items.join('').toLowerCase()}">${one}</g>`;
    }).join('');
    const rest = C.more(F.cx, P ? 420 : 346, total - TWO.length, { f: F }).svg;
    const mark = ask
      ? C.pop(C.label(F.cx, (pts[0].y + pts[1].y) / 2 + 22, '?', { size: 64, weight: 800, col: 'var(--sim-accent)' }), m, { d: 0.5 })
      : '';
    return { svg: hero.svg + cards + mark + (ask ? `<g style="opacity:0.38">${rest}</g>` : C.appear(rest, m, { d: 1.5 })) };
  }

  testState() { return { step: this.stepIndex, cards: TWO.length }; }
}
