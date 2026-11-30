/**
 * PinLettersPredictScene - blk-l07-s03, the predict setup: 12 digit places or 8 small-letter places.
 * Two groups of empty places: 12 for digits and 8 for small letters (one row each at landscape; 2x6 and 2x4 on phone).
 * A few sample characters drift into places and the last ones drift out. One state for every beat the host sends.
 * It never counts: no number of options under a place, no 10 or 26, no bar, no total.
 * Tap: the next few samples drift in (explore only). Focus ids: row-0, row-1. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const GROUPS = [
  { title: '12 digits', n: 12, per: 6, key: 'd', narr: 'row-0' },
  { title: '8 small letters', n: 8, per: 4, key: 'l', narr: 'row-1' },
];
// Sample characters by place: never a full password, only a hint of what goes in a place.
const SAMPLES = [
  { d: { 2: '7', 9: '3' }, l: { 1: 'k', 6: 'q' } },
  { d: { 4: '1', 7: '9' }, l: { 3: 'a', 5: 'z' } },
  { d: { 0: '5', 11: '0' }, l: { 2: 'm', 4: 'k' } },
];
const shift = (dy, svg) => `<g transform="translate(0 ${Math.round(dy)})">${svg}</g>`;

export class PinLettersPredictScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  // One step: a setup host that sends its last beat lands on it too.
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static ARIA_LABEL = 'Two kinds of password: 12 places for digits and 8 places for small letters. A few sample characters drift in and out of the places. Tap to see other samples.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() {
    this._sample = ((this._sample ?? 0) + 1) % SAMPLES.length;
    C.replay(this);
    return false;
  }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), P = F.phone, H = this.stageHeight(st);
    const k = this._sample ?? 0, now = SAMPLES[k], before = SAMPLES[(k + SAMPLES.length - 1) % SAMPLES.length];
    // Landscape (art7 C7-7): one row of 12 and one row of 8, 12 x 36 + 11 x 5 = 487 of 528. Phone keeps 2x6 / 2x4.
    const size = P ? 52 : 36, gap = P ? 6 : 5, ls = P ? 22 : 28, rowGap = 10, groupGap = P ? 56 : 76;
    let y = 0, svg = '';
    GROUPS.forEach((G, gi) => {
      const title = C.label(F.cx, y + ls, G.title, { size: ls }), per = P ? G.per : G.n;
      let top = y + ls * 1.5, rows = '', drift = '';
      for (let r = 0; r * per < G.n; r++) {
        const idx = Array.from({ length: Math.min(per, G.n - r * per) }, (_, i) => r * per + i);
        const xs = C.rowXs(F.cx, idx.length, size, gap), cy = top + size / 2;
        const s = C.slots(F.cx, top, idx.map(() => ({})), { f: F, size, gap, ids: `${G.key}${r}` });
        // Each sample drifts in flat along its own row from the side, never across a title.
        idx.forEach((i, j) => {
          if (now[G.key][i] == null) return;
          const t = C.token(xs[j], cy, now[G.key][i], { r: size * 0.37, tone: C.TONE.filled }).svg;
          const from = { x: F.cx + (j < idx.length / 2 ? -1 : 1) * (F.W / 2 - size * 0.4), y: cy };
          drift += C.fly(t, from, { x: xs[j], y: cy }, m, { d: 0.9 + gi * 0.45 + r * 0.2, dur: 0.7, arc: 0 });
        });
        rows += s.svg;
        // The last samples drift out of their places (only in motion: at rest the place is just empty).
        idx.forEach((i, j) => {
          if (before[G.key][i] == null || now[G.key][i] != null || !m) return;
          const t = C.token(xs[j], cy, before[G.key][i], { r: size * 0.37, tone: C.TONE.filled }).svg;
          drift += C.vanish(t, m, { d: 0.55 + gi * 0.2, dur: 0.5, dy: 0, dx: (j < idx.length / 2 ? -1 : 1) * size * 1.6 });
        });
        top += size + rowGap;
      }
      svg += `<g data-narr="${G.narr}">${C.appear(title + rows, this._sample == null ? m : null, { d: 0.1 + gi * 0.25 })}</g>` + drift;
      y = top - rowGap + groupGap;
    });
    const h = y - groupGap;
    return { svg: shift((H - h) / 2, svg) };
  }

  testState() { return { step: this.stepIndex, places: GROUPS.map((G) => G.n), sample: this._sample ?? 0 }; }
}
