/**
 * StepLettersScene - steps written as letters (blk-l05-s04, 3 beats). log 2 = a, log 3 = b (log alone = base 10).
 * The times-10 ruler, steps 0..2 (1, 10, 100); every marker is the kit's powers-ruler pin at its (non-whole) step,
 * its number under the track and its step in letters on the chip.
 * Beat 0: 2 at step a (0.301) and 3 at step b (0.477) (mark2, mark3).
 * Beat 1: two working lines write in: log 6 = a + b, log 12 = 2a + b (product rule); 6 (0.778) and 12 (1.079)
 * drop on the ruler as their lines land (line1, line2; each marker shares its line's id).
 * Beat 2: log 1.5 = b - a (quotient rule); 1.5 drops at step 0.176 (line3, mark15).
 * No "ab" anywhere. Landscape: lines over the ruler; portrait: each long line in two numbered rows.
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, powerMarkerSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { tagTop } from 'simulations/base/kit/SimNarration.js';
import { LOG_CAST_CSS, workingLines, logRuler, logHtml } from '../shared/LogCast.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const LINES = [
  { math: 'log 6 = log(2*3) = log 2 + log 3 = a + b', why: 'product rule', narr: 'line1' },
  { math: 'log 12 = log(2*2*3) = a + a + b = 2a + b', why: 'product rule', narr: 'line2' },
  { math: 'log 1.5 = log(3/2) = log 3 - log 2 = b - a', why: 'quotient rule', narr: 'line3' },
];
// phone: each move in two numbered rows (a 40-letter line does not fit 372 px at 19 px)
const LINES_P = [
  { math: 'log 6 = log(2*3)', narr: 'line1' },
  { math: '= log 2 + log 3 = a + b', why: 'product rule', narr: 'line1' },
  { math: 'log 12 = log(2*2*3)', narr: 'line2' },
  { math: '= a + a + b = 2a + b', why: 'product rule', narr: 'line2' },
  { math: 'log 1.5 = log(3/2)', narr: 'line3' },
  { math: '= log 3 - log 2 = b - a', why: 'quotient rule', narr: 'line3' },
];
// value, chip letters, tone, focus id, first step, lift (landscape, phone), number row on the phone (0 with the
// ruler's labels, 1 under the step row), number nudge (landscape) so the 12 clears the ruler's 10
const MARKS = [
  { v: 2, t: 'a', tone: 2, narr: 'mark2', step: 0, lift: [46, 40], row: 0 },
  { v: 3, t: 'b', tone: 3, narr: 'mark3', step: 0, lift: [46, 84], row: 0 },
  { v: 6, t: 'a + b', tone: 'accent', narr: 'line1', step: 1, lift: [46, 40], row: 0, pop: 0.5 },
  { v: 12, t: '2a + b', tone: 'accent', narr: 'line2', step: 1, lift: [46, 84], row: 1, pop: 0.9, nudge: 10 },
  { v: 1.5, t: 'b - a', tone: 'accent', narr: 'mark15', step: 2, lift: [100, 128], row: 1, pop: 0.6 },
];

const SCENE_CSS = `
.sv-stage .sls-cap { position: absolute; transform: translate(-100%, -50%); font: 700 17px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
`;

export class StepLettersScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 800;
  static HEIGHT = 386;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 662;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'The times-10 ruler with steps 0, 1, 2 labelled 1, 10, 100. Log 2 is called a and log 3 is called b: 2 sits at step a, 0.301, and 3 at step b, 0.477. Working lines: log 6 equals log 2 plus log 3, which is a plus b; log 12 equals a plus a plus b, which is 2a plus b, both by the product rule; 6 and 12 sit on the ruler at those steps. Then log 1.5 equals log 3 minus log 2, which is b minus a, by the quotient rule, and 1.5 sits at step 0.176.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    if (!P) {
      const size = 22, lx = 24, lw = W - 48, linesY = 12;
      const h = workingLines(lx, linesY, lw, LINES, { size, stack: false }).height;
      const rulerY = linesY + h + 160;
      return { P, W, size, lx, lw, linesY, lines: LINES, rulerY, rect: { x: 0, w: W }, pad: 62, bottom: rulerY + 76 };
    }
    const size = 19, lx = 4, lw = W - 8, linesY = 6;
    const h = workingLines(lx, linesY, lw, LINES_P, { size, stack: true }).height;
    const rulerY = linesY + h + 198;
    return { P, W, size, lx, lw, linesY, lines: LINES_P, rulerY, rect: { x: 2, w: W - 4 }, pad: 28, bottom: rulerY + 100 };
  }

  stageHeight(st) { return this._layout(st).bottom; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    let over = '';

    // the working lines (beat 1: lines 1-2; beat 2: line 3), space reserved from the start
    if (s >= 1) {
      const perMove = L.P ? 2 : 1;
      const shown = (s >= 2 ? 3 : 2) * perMove;
      const freshFrom = fresh === 1 ? 0 : fresh === 2 ? 2 * perMove : null;
      over += workingLines(L.lx, L.linesY, L.lw, L.lines, { size: L.size, stack: L.P, shown, fresh: freshFrom }).over;
    }

    // the times-10 ruler, steps 0..2
    const pr = powersRuler({ rect: { x: L.rect.x, y: L.rulerY - 60, w: L.rect.w, h: 120 }, at: 0.5, base: 10, kMin: 0, kMax: 2,
      labelSize: L.P ? 20 : 22, zone: false, pad: L.pad });
    const ruler = logRuler(pr, { stepWord: L.P ? null : 'step' });
    const parts = [ruler];
    over += `<span class="sls-cap" style="left:${pr.x1 + 10}px;top:${L.rulerY - 34}px">times-10 ruler</span>`;

    // the markers of this beat and the earlier ones; each number sits under the track
    const ly = L.rulerY + 22 + pr.labelSize * 0.8;
    for (const m of MARKS) {
      if (s < m.step) continue;
      const anim = fresh === m.step;
      const pop = anim ? (m.pop ?? (m.v === 2 ? 0.2 : 0.5)) : undefined;
      const mk = powerMarkerSvg(pr, m.v, { text: logHtml(m.t), math: true, tone: m.tone, lift: m.lift[L.P ? 1 : 0], pop });
      const x = pr.xOf(m.v) + (L.P ? 0 : (m.nudge ?? 0));
      const y = L.P && m.row ? ly + 56 : ly;
      const col = typeof m.tone === 'number' ? `var(--sim-series-${m.tone})` : 'var(--sim-accent)';
      const num = `<g class="${anim ? 'sv-pop' : ''}" style="${anim ? `--d:${pop}s` : ''}"><text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" style="fill:${col};font-size:${pr.labelSize}px;font-weight:900">${m.v}</text></g>`;
      parts.push({ svg: tagTop(mk.svg + num, m.narr), over: tagTop(mk.over, m.narr) });
    }
    const out = join(...parts);
    return { svg: out.svg, over: over + out.over };
  }
}
