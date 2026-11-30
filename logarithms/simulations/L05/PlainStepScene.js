/**
 * PlainStepScene - a plain number is a step too (blk-l05-s05, 2 beats). log alone = base 10; log 2 = a.
 * The times-10 ruler, steps 0..3 (1, 10, 100, 1000). A whole step's number is lit on the ruler and its chip
 * ("1 = log 10") hangs under the step row; a number between steps is a kit pin with its chip above.
 * Beat 0: 10 lit at step 1, chip "1 = log 10" (mark10); line 1: log 5 = log(10/2) = log 10 - log 2 = 1 - a
 * (line1); 5 drops at step 0.699 with "1 - a = 0.699" (shares line1).
 * Beat 1: 100 lit at step 2, chip "2 = log 100" (mark100); line 2: 2 + log 3 = log 100 + log 3 (line2);
 * line 3: = log(100 x 3) = log 300 (line3); 300 drops at step 2.477 with "2 + log 3" (shares line3).
 * Landscape: lines over the ruler; portrait: line 1 in two numbered rows. Colours are tokens only. ASCII only.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, powerMarkerSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { tagTop } from 'simulations/base/kit/SimNarration.js';
import { LOG_CAST_CSS, workingLines, logRuler, logHtml } from '../shared/LogCast.js';

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);
const LINES = [
  { math: 'log 5 = log(10/2) = log 10 - log 2 = 1 - a', why: 'quotient rule', narr: 'line1' },
  { math: '2 + log 3 = log 100 + log 3', why: 'write 2 as log 100', narr: 'line2' },
  { math: '= log(100*3) = log 300', why: 'product rule', narr: 'line3' },
];
const LINES_P = [
  { math: 'log 5 = log(10/2)', narr: 'line1' },
  { math: '= log 10 - log 2 = 1 - a', why: 'quotient rule', narr: 'line1' },
  LINES[1], LINES[2],
];
// whole steps: lit label + chip under the step row
const WHOLE = [{ k: 1, t: '1 = log 10', narr: 'mark10', step: 0 }, { k: 2, t: '2 = log 100', narr: 'mark100', step: 1 }];
// between steps: a pin, its number under the track, its chip above
// nudge (phone): the number steps clear of the lit box next to it
const BETWEEN = [{ v: 5, t: '1 - a = 0.699', narr: 'line1', step: 0, pop: 0.9, nudge: -6 }, { v: 300, t: '2 + log 3', narr: 'line3', step: 1, pop: 1.2, nudge: 2 }];

const SCENE_CSS = `
.sv-stage .pss-cap { position: absolute; transform: translate(0, -50%); font: 700 17px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.sv-stage .pss-chip { font-size: 18px; }
`;

export class PlainStepScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static WIDTH = 800;
  static HEIGHT = 376;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 500;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'The times-10 ruler with steps 0 to 3 labelled 1, 10, 100, 1000. 10 sits at step 1, so 1 equals log 10. Working line: log 5 equals log 10 over 2, which is log 10 minus log 2, which is 1 minus a; 5 sits at step 0.699. Then 100 sits at step 2, so 2 equals log 100. Working lines: 2 plus log 3 equals log 100 plus log 3, which is log of 100 times 3, which is log 300; 300 sits at step 2 plus log 3, 2.477.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    const lines = P ? LINES_P : LINES, size = P ? 19 : 22, lx = P ? 4 : 24, lw = P ? W - 8 : W - 48, linesY = P ? 6 : 12;
    const h = workingLines(lx, linesY, lw, lines, { size, stack: P }).height;
    const rulerY = linesY + h + (P ? 112 : 116);
    return { P, W, size, lx, lw, linesY, lines, rulerY, rect: P ? { x: 2, w: W - 4 } : { x: 0, w: W }, pad: P ? 28 : 62,
      bottom: Math.max(P ? 490 : 0, rulerY + (P ? 164 : 128)) };
  }

  stageHeight(st) { return this._layout(st).bottom; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    let over = '';

    const shown = s >= 1 ? L.lines.length : L.lines.length - 2;
    const freshFrom = fresh === 0 ? 0 : fresh === 1 ? L.lines.length - 2 : null;
    over += workingLines(L.lx, L.linesY, L.lw, L.lines, { size: L.size, stack: L.P, shown, fresh: freshFrom }).over;

    const pr = powersRuler({ rect: { x: L.rect.x, y: L.rulerY - 60, w: L.rect.w, h: 120 }, at: 0.5, base: 10, kMin: 0, kMax: 3,
      labelSize: L.P ? 20 : 22, zone: false, pad: L.pad });
    const lit = WHOLE.filter((m) => s >= m.step).map((m) => m.k);
    const steps = {};
    for (const m of WHOLE) if (s >= m.step) steps[m.k] = m.narr;
    const parts = [logRuler(pr, { lit, stepWord: L.P ? null : 'step', narr: { steps } })];
    // landscape: the caption sits over the start of the track (the pins stand further right); phone: no room
    if (!L.P) over += `<span class="pss-cap" style="left:${pr.x0 - 14}px;top:${L.rulerY - 32}px">times-10 ruler</span>`;

    const ly = L.rulerY + 22 + pr.labelSize * 0.8;
    for (const m of WHOLE) {
      if (s < m.step) continue;
      const anim = fresh === m.step;
      over += tagTop(chip(m.t, pr.x(m.k), ly + 62 + (L.P && m.k === 2 ? 36 : 0), { tone: 'accent', cls: `pss-chip${anim ? ' sv-pop' : ''}`, delay: anim ? 0.2 : undefined }), m.narr);
    }
    for (const m of BETWEEN) {
      if (s < m.step) continue;
      const anim = fresh === m.step, pop = anim ? m.pop : undefined;
      const mk = powerMarkerSvg(pr, m.v, { text: logHtml(m.t), math: true, tone: 2, lift: L.P ? 40 : 46, pop });
      const num = `<g class="${anim ? 'sv-pop' : ''}" style="${anim ? `--d:${pop}s` : ''}"><text x="${(pr.xOf(m.v) + (L.P ? m.nudge : 0)).toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" style="fill:var(--sim-series-2);font-size:${L.P ? 18 : pr.labelSize}px;font-weight:900">${m.v}</text></g>`;
      parts.push({ svg: tagTop(mk.svg + num, m.narr), over: tagTop(mk.over, m.narr) });
    }
    const out = join(...parts);
    return { svg: out.svg, over: over + out.over };
  }
}
