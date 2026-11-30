/**
 * ReadBothWaysScene - read the times-2 ruler forwards and backwards (blk-l06-s07, 2 beats).
 * The times-2 ruler, steps 0..5 (labels 1, 2, 4, 8, 16, 32), with its own step row above the track and the
 * captions "step" and "number" at the left of the two rows.
 * Beat 0 (n32): 32 lit with its step 5; an arrow from the number 32 up through the track to step 5, the chip
 *   "number -> step" and the chip "log_2 32 = 5".
 * Beat 1: the first line, log_2(x + 1) = 3, with the number inside tinted (card); step 3 lit, an arrow from step 3
 *   down to the number row, the chip "step -> number", and the chip "x + 1" hovering over step 3 with no value
 *   (step3). No solving lines: L07 solves it.
 * Colours are tokens only. ASCII only.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { tagFirst } from 'simulations/base/kit/SimNarration.js';
import { LOG_CAST_CSS, LOG_TONE, equationCard, logRuler, logHtml } from '../shared/LogCast.js';

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);
const ARROW = '\u2192';
const EQ = 'log_2({{x+1}}) = 3';

const SCENE_CSS = `
.rb-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.rb-cap { position: absolute; transform: translate(-100%, -50%); font: 800 18px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.sv-stage .rb-big { font-size: 26px; padding: 4px 16px; }
.sv-stage .rb-word { font-size: 18px; }
.sv-stage .rb-in { animation: rb-in 0.45s ease both; animation-delay: var(--d, 0s); }
@keyframes rb-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .sv-stage .rb-in { animation: none; } }
`;

export class ReadBothWaysScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static WIDTH = 860;
  static HEIGHT = 400;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'The times-2 ruler with steps 0 to 5 over the numbers 1, 2, 4, 8, 16 and 32. Read forwards, the number 32 sits at step 5, so log base 2 of 32 is 5. '
    + 'Then the first line, log base 2 of x plus 1 equals 3, gives the step and hides the number: the chip x plus 1 hovers over step 3, with an arrow from the step back to the number row.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    if (!P) return { P, W, H: 400, cardSize: 28, rx: 92, rw: W - 150, rY: 262, ls: 24, ns: 24, sumX: W - 150, sumY: 120, wordDy: [72, 72], hoverY: 160 };
    return { P, W, H: 520, cardSize: 23, rx: 74, rw: W - 74, rY: 330, ls: 21, ns: 21, sumX: W - 92, sumY: 144, wordDy: [116, 74], hoverY: 228 };
  }

  stageHeight(st) { return this._layout(st).H; }

  /** An arrow from (x, y0) to (x, y1), accent, head at y1. */
  _arrow(x, y0, y1, narr) {
    const dir = Math.sign(y1 - y0), h = 13;
    return `<g data-narr="${narr}"><line x1="${x}" y1="${y0}" x2="${x}" y2="${y1 - dir * h}" style="stroke:var(--sim-accent);stroke-width:4.5;stroke-linecap:round"/>`
      + `<path d="M${x} ${y1}l-9 ${-dir * h}h18z" style="fill:var(--sim-accent)"/></g>`;
  }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    const pr = powersRuler({ rect: { x: L.rx, y: L.rY - 60, w: L.rw, h: 120 }, at: 0.5, base: 2, kMin: 0, kMax: 5, zone: false, labelSize: L.ls, steps: false });
    const ruler = logRuler(pr, { lit: [5], narr: { steps: { 5: 'n32' } } });
    const parts = [ruler];
    let over = '';
    const y = pr.y, stepY = y - 38, numY = y + 22 + L.ls * 0.45;

    // The step row (own size, above the track); the lit step gets an accent underlay.
    const litStep = { 5: 'n32' };
    if (s >= 1) litStep[3] = 'step3';
    let svg = '';
    for (let k = 0; k <= 5; k++) {
      const x = pr.x(k), id = litStep[k];
      if (id) svg += `<rect data-narr="${id}" x="${(x - 19).toFixed(1)}" y="${(stepY - L.ns * 0.85).toFixed(1)}" width="38" height="${L.ns + 12}" rx="10"`
        + ' style="fill:color-mix(in oklab, var(--sim-accent) 24%, transparent);stroke:var(--sim-accent);stroke-width:2.5"/>';
      svg += `<text${id ? ` data-narr="${id}"` : ''} x="${x}" y="${stepY}" text-anchor="middle" style="fill:var(--sim-label);font-size:${L.ns}px">${k}</text>`;
    }
    over += `<span class="rb-cap" style="left:${pr.x0 - 20}px;top:${stepY - L.ns * 0.3}px">step</span>`
      + `<span class="rb-cap" style="left:${pr.x0 - 20}px;top:${numY}px">number</span>`;

    // Beat 0: forwards, number -> step, at 32.
    const a0 = fresh === 0, wrap = (h, d, on) => (on ? `<div class="rb-grp rb-in" style="--d:${d}s">${h}</div>` : h);
    const wrapS = (h, d, on) => (on ? `<g class="rb-in" style="--d:${d}s">${h}</g>` : h);
    const x5 = pr.x(5);
    svg += wrapS(this._arrow(x5 + (L.P ? 22 : 36), y + 34, stepY - 6, 'n32'), 0.3, a0);
    over += wrap(tagFirst(chip(`number ${ARROW} step`, Math.min(x5, L.W - 80), y + L.wordDy[0], { tone: 'accent', cls: 'rb-word' }), 'n32'), 0.6, a0);
    over += wrap(tagFirst(chip(logHtml('log_2 32 = 5'), L.sumX, L.sumY, { tone: 'accent', math: true, cls: 'rb-big' }), 'n32'), 0.9, a0);

    if (s >= 1) {
      const a1 = fresh === 1, x3 = pr.x(3);
      over += equationCard(L.P ? L.W / 2 : L.W / 2 - 120, 6, EQ, { size: L.cardSize, narr: 'card', fresh: null }).over;
      // step -> number: from step 3 down through the track to the number row (no value is read here).
      svg += wrapS(this._arrow(x3 - (L.P ? 20 : 34), stepY - 6, y + 34, 'step3'), 0.5, a1);
      over += wrap(tagFirst(chip(`step ${ARROW} number`, x3, y + L.wordDy[1], { tone: 'accent', cls: 'rb-word' }), 'step3'), 0.8, a1);
      // The number inside hovers over step 3, with a dashed lead down to the step.
      svg += wrapS(`<line data-narr="step3" x1="${x3}" y1="${L.hoverY + 22}" x2="${x3}" y2="${stepY - L.ns - 4}" style="stroke:var(--sim-series-${LOG_TONE.inside});stroke-width:3;stroke-dasharray:6 6"/>`, 1.1, a1);
      over += wrap(tagFirst(chip(logHtml('x + 1'), x3, L.hoverY, { tone: LOG_TONE.inside, math: true, cls: 'rb-big' }), 'step3'), 1.1, a1);
    }
    const out = join(...parts);
    return { svg: out.svg + svg, over: out.over + over };
  }
}
