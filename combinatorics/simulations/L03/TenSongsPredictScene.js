/**
 * TenSongsPredictScene - blk-l03-s02, the predict setup: a playlist of ten songs, shuffled.
 * The ten song tokens A-J arrive in order and shuffle once (the cast re-sort); a tap shuffles them again.
 * One state for every beat the host sends. It never counts: no slot, product, strip, bar or size of the answer.
 * Focus id: all. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const SONGS = 'ABCDEFGHIJ'.split('');
// The order a cold landing shows: fixed, so every landing looks the same.
const FIRST = ['D', 'H', 'A', 'J', 'C', 'F', 'I', 'B', 'G', 'E'];
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

function reshuffle(list) {
  let out = list;
  while (out.join('') === list.join('')) {
    out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
  }
  return out;
}

export class TenSongsPredictScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  // One step: a setup host that sends its last beat lands on it too.
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static ARIA_LABEL = 'Ten songs A to J in a playlist, shuffled into a new order. Tap to shuffle them again.';

  css() { return C.COUNT_CAST_CSS; }

  // The figure is one or two rows: a shorter stage, the row centred in it.
  stageHeight(st) { return st.portrait ? 300 : 220; }

  applyCue() {}

  cueReset() {}

  pointerDown() {
    const now = this._songOrder ?? FIRST;
    this._songBefore = now;
    this._songOrder = reshuffle(now);
    C.replay(this);
    return false;
  }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), P = F.phone;
    const now = this._songOrder ?? FIRST, before = this._songBefore ?? SONGS;
    const per = P ? 5 : SONGS.length, r = P ? 31 : 22, gap = P ? 14 : 8, rowGap = 26;
    const H = this.stageHeight(st), rows = Math.ceil(SONGS.length / per), h = rows * 2 * r + (rows - 1) * rowGap;
    const y0 = (H - h) / 2;
    const at = (i) => {
      const k = Math.floor(i / per);
      return { x: C.rowXs(F.cx, per, 2 * r, gap)[i % per], y: y0 + r + k * (2 * r + rowGap) };
    };
    let svg = '';
    for (let k = 0; k < rows; k++) {
      const items = now.slice(k * per, (k + 1) * per);
      const fromPts = items.map((v) => at(before.indexOf(v)));
      svg += C.row(F.cx, y0 + k * (2 * r + rowGap), items, { f: F, r, gap, tone: C.TONE.option, fromPts, dur: 0.8, m }).svg;
    }
    return { svg: named('all', svg) };
  }

  testState() { return { step: this.stepIndex, order: (this._songOrder ?? FIRST).join('') }; }
}
