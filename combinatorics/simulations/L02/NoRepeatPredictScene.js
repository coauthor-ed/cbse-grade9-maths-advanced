/**
 * NoRepeatPredictScene - blk-l02-s03, the predict setup: 1123, whose two 1s break the new rule.
 * The 10,000 codes stand small as the known start. One state for every beat the host sends.
 * It never counts: no options, nothing under the slots, nothing with the size of the answer.
 * Focus id: all. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const N = 10, CODE = [1, 1, 2, 3], R = CODE.length;
const BAD = 'var(--sim-danger)';
const TWICE = CODE.map((v, i) => (CODE.indexOf(v) !== CODE.lastIndexOf(v) ? i : -1)).filter((i) => i >= 0);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

export class NoRepeatPredictScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  // One step: a setup host that sends its last beat lands on it too.
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static ARIA_LABEL = 'The code 1 1 2 3 in four slots. Its two 1s are ringed and marked not allowed. Above it, the 10,000 codes that may repeat a digit. Tap to play it again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), P = F.phone;
    const known = C.tag(F.cx, P ? 92 : 52, `${C.fmtIN(N ** R)} codes`, { size: P ? 22 : 24, tone: 'label-muted' });
    const size = P ? 72 : 108, top = P ? 172 : 124;
    const row = C.slots(F.cx, top, CODE.map((v) => ({ v })), { f: F, size, gap: P ? 18 : 22 });

    // Each 1 has its own ring: one ring round both would read as a joined block.
    const rings = TWICE.map((i, k) => {
      const p = row.pts[i], h = size / 2 + (P ? 2 : 5), c = size * 0.27, flat = h - c;
      const d = `M${p.x} ${p.y - h}h${flat}a${c} ${c} 0 0 1 ${c} ${c}v${2 * flat}a${c} ${c} 0 0 1 ${-c} ${c}`
        + `h${-2 * flat}a${c} ${c} 0 0 1 ${-c} ${-c}v${-2 * flat}a${c} ${c} 0 0 1 ${c} ${-c}Z`;
      return C.drawn(d, BAD, P ? 4 : 5, m, { d: 0.25 + k * 0.3, dur: 0.45 });
    }).join('');
    const [a, b] = TWICE.map((i) => row.pts[i].x), mid = (a + b) / 2, foot = top + size + 8;
    const join = foot + (P ? 36 : 30), cy = join + (P ? 70 : 62), r = P ? 34 : 36, k = r * 0.4;
    const link = C.drawn(`M${a} ${foot}V${join}H${b}V${foot}`, BAD, 3, m, { d: 0.9, dur: 0.4 })
      + C.drawn(`M${mid} ${join}V${cy - r}`, BAD, 3, m, { d: 1.2, dur: 0.3 });
    const cross = `<circle cx="${mid}" cy="${cy}" r="${r}" style="fill:color-mix(in srgb, ${BAD} 14%, transparent);stroke:${BAD};stroke-width:4"/>`
      + C.drawn(`M${mid - k} ${cy - k}L${mid + k} ${cy + k}M${mid + k} ${cy - k}L${mid - k} ${cy + k}`, BAD, 7, null)
      + C.label(mid + r + 14, cy + 10, 'not allowed', { size: P ? 27 : 32, anchor: 'start' });
    return { svg: named('all', known.svg + row.svg + rings + link + C.pop(cross, m, { d: 1.4 })) };
  }

  testState() { return { step: this.stepIndex, code: CODE.join('') }; }
}
