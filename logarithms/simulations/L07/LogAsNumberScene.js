/**
 * LogAsNumberScene - L07 n01 "Treat the log as one number" (3 beats).
 * (log_2 x)^2 - 3 log_2 x + 2 = 0. Beat 0: the first line with both copies of log_2 x lit as one number
 * (data-narr copies), "like y^2 - 3y + 2 = 0" under it, and line 1, the factored line (line1).
 * The times-2 ruler stands bare and unlit from beat 0 (so the lower stage is never empty).
 * Beat 1: line 2 log_2 x = 1 or 2 (line2); the ruler (ruler) lights steps 1 and 2,
 * reading 2 and 4, pins x = 2 and x = 4; line 3 x = 2^1 = 2 or x = 2^2 = 4 (line3).
 * Beat 2: the check rows under the ruler, two ticks (check), and the boxed answer.
 * The ruler lights with beat 1 (its beat's text names it first). Nothing runs (CONTINUOUS false): the
 * write-in of new lines and the pin pops are CSS, passed only on the paint that starts the beat.
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { tagTop } from 'simulations/base/kit/SimNarration.js';
import { powersRuler, powerMarkerSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, workingLines, equationCard, logRuler, logHtml } from '../shared/LogCast.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const EQ = '([[log_2 x]])^2 - 3[[log_2 x]] + 2 = 0';
const LINES = [
  { math: '(log_2 x - 1)(log_2 x - 2) = 0', why: 'factorise' },
  { math: 'log_2 x = 1 or log_2 x = 2', why: 'each factor equal to 0' },
  { math: 'x = 2^1 = 2 or x = 2^2 = 4', why: 'undo each log with a power' },
];
const LINE_IDS = ['line1', 'line2', 'line3'];
const CHECKS = [
  { label: 'x = 2:', math: 'log_2 2 = 1', why: '2 > 0, defined', mark: 'ok', narr: 'check' },
  { label: 'x = 4:', math: 'log_2 4 = 2', why: '4 > 0, defined', mark: 'ok', narr: 'check' },
];
const FINAL = 'x = 2 or x = 4';

export class LogAsNumberScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 800;
  static HEIGHT = 410;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 778;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'The equation log base 2 of x, squared, minus 3 log base 2 of x, plus 2, equals 0, with both copies of log base 2 of x lit as one number; it factorises like y squared minus 3y plus 2. Numbered lines: log base 2 of x minus 1, times log base 2 of x minus 2, equals 0; log base 2 of x equals 1 or 2; x equals 2 to the 1, which is 2, or 2 squared, which is 4. A times-2 ruler with steps 0 to 4 reads 1, 2, 4, 8, 16; steps 1 and 2 are lit and read 2 and 4. The check rows: log base 2 of 2 is 1 and log base 2 of 4 is 2, both defined, so x equals 2 or 4.';

  css() {
    return POWERS_RULER_CSS + LOG_CAST_CSS + `
.ln-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.ln-like { position: absolute; transform: translateX(-50%); white-space: nowrap; font: 700 17px var(--sim-font); color: var(--sim-label-muted); }
.ln-like .lc-m { font-size: 20px; margin-left: 6px; }
.ln-like .lc-lit { padding: 0 2px; }
`;
  }

  _layout(st) {
    const P = st.portrait, W = st.W;
    if (P) {
      const lw = W - 8;
      const size = 19;
      const card = equationCard(W / 2, 4, EQ, { size: 21 });
      const likeY = 4 + card.height + 2;
      const linesY = likeY + 40;
      const linesH = workingLines(0, 0, lw, LINES, { size }).height;
      const rulerY = linesY + linesH + 150;
      const checksY = rulerY + 86;
      const H = checksY + workingLines(0, 0, lw, [], { size, checks: CHECKS, final: FINAL }).height + 12;
      return { P, W, lw, lx: (W - lw) / 2, size, cardSize: 21, cx: W / 2, likeY, linesY, rulerY, checksY,
        rx: 0, rw: W, pad: 30, ls: 18, H };
    }
    // Landscape (side panel, height-bound): the working lines in a left column, the first line, its
    // "factorises like" and the ruler in a right column. Line rows stack their reason; the check rows
    // under them do not (short), so the whole working fits the panel's height.
    const size = 22, cardSize = 24, lx = 10, lw = 372;
    const rx = lx + lw + 16, rw = W - rx - 8, cx = rx + rw / 2;
    const linesY = 8;
    const linesH = workingLines(0, 0, lw, LINES, { size }).height;
    const checksY = linesY + linesH + 6;
    const H = checksY + workingLines(0, 0, lw, [], { size, checks: CHECKS, final: FINAL, stack: false }).height + 8;
    const card = equationCard(cx, 4, EQ, { size: cardSize });
    const likeY = 4 + card.height + 2;
    const top = likeY + 34;
    const rulerY = Math.round(top + 104 + Math.max(0, (H - top - 160) / 2));
    return { P, W, lw, lx, size, cardSize, cx, likeY, linesY, rulerY, checksY, rx, rw, pad: 34, ls: 20, H };
  }

  stageHeight(st) { return this._layout(st).H; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();

    // the first line: both copies of log_2 x lit as one number
    const card = equationCard(L.cx, 4, EQ, { size: L.cardSize, litNarr: 'copies' }).over;
    const like = `<div class="ln-like" style="left:${L.cx}px;top:${L.likeY}px">factorises like<span class="lc-m">${logHtml('[[y]]^2 - 3[[y]] + 2 = 0')}</span></div>`;

    const wl = workingLines(L.lx, L.linesY, L.lw, LINES, { size: L.size, shown: s >= 1 ? 3 : 1, fresh: fresh === 0 ? 0 : fresh === 1 ? 1 : null, narr: LINE_IDS });
    let over = card + like + wl.over;
    let svg = '';

    const pr = powersRuler({ rect: { x: L.rx, y: L.rulerY - 60, w: L.rw, h: 120 }, at: 0.5, base: 2, kMin: 0, kMax: 4, zone: false,
      pad: L.pad, labelSize: L.ls });
    if (s === 0) {
      // the bare ruler: unlit, no pins, no focus id (beat 1 names it)
      const r = logRuler(pr, { stepWord: L.P ? null : 'step' });
      svg += r.svg;
      over += r.over;
    } else {
      const anim = fresh === 1;
      const tight = pr.x(2) - pr.x(1) < 96;   // neighbouring chips would touch, so stagger the pins
      const r = join(
        logRuler(pr, { lit: [1, 2], stepWord: L.P ? null : 'step' }),
        powerMarkerSvg(pr, 2, { text: logHtml('x = 2'), math: true, tone: 'accent', pop: anim ? 0.9 : undefined, lift: tight ? 40 : 46 }),
        powerMarkerSvg(pr, 4, { text: logHtml('x = 4'), math: true, tone: 'accent', pop: anim ? 1.15 : undefined, lift: tight ? 86 : 46 }),
      );
      svg += `<g data-narr="ruler">${r.svg}</g>`;
      over += tagTop(r.over, 'ruler');
    }

    if (s >= 2) {
      const ck = workingLines(L.lx, L.checksY, L.lw, [], {
        size: L.size, checks: CHECKS, checkFresh: fresh === 2 ? 0 : null, final: FINAL, finalFresh: fresh === 2,
        stack: L.P ? undefined : false,
      });
      over += ck.over;
    }
    return { svg, over };
  }
}
