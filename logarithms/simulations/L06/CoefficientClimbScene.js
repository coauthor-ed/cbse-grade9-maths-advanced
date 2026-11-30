/**
 * CoefficientClimbScene - the number in front climbs into a power (blk-l06-s03, 3 beats).
 * Beat 0 (climb): 2 log_2 3 = log_2 3^2 = log_2 9, the 2 in front and the climbed 2 lit; beside it the struck ghost
 *   log_2 6 with a cross. Under it the times-2 ruler (steps 0..4): the step of 3 taken twice, end to end (two
 *   brackets "step of 3"), lands on 9 = 3 x 3, while 6 = 2 x 3 sits elsewhere (red chip).
 * Beat 1: the task card log_2 6 + log_2 12 - 2 log_2 3, then four numbered lines (line1..line4): product rule,
 *   power rule (the 2 climbs), quotient rule, log_2 8 = 3.
 * Beat 2: under the lines, the dimmed wrong-order row log_2 72 - log_2 3 = log_2 24 with a cross and the note
 *   "one more log_2 3 still to take away" (wrong).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, powerMarkerSvg, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { tagFirst, tagTop } from 'simulations/base/kit/SimNarration.js';
import { LOG_CAST_CSS, workingLines, equationCard, logRuler, logHtml, markHtml } from '../shared/LogCast.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const TIMES = '\u00d7';
const LINES = [
  { math: 'log_2 6 + log_2 12 = log_2 72', why: 'product rule' },
  { math: '2 log_2 3 = log_2 9', why: 'power rule: the 2 climbs' },
  { math: 'log_2 72 - log_2 9 = log_2 8', why: 'quotient rule' },
  { math: 'log_2 8 = 3', why: 'because 2 cubed is 8' },
];
const LINE_IDS = ['line1', 'line2', 'line3', 'line4'];
const L3 = Math.log2(3);

const SCENE_CSS = `
.cc-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.cc-rows { position: absolute; display: flex; flex-direction: column; gap: 4px; font: 600 var(--cc-size) var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.cc-row { white-space: nowrap; line-height: 1.45; }
.cc-rows sub { font-size: max(17px, 0.62em); line-height: 0; vertical-align: -0.32em; }
.cc-rows sup { font-size: max(17px, 0.66em); line-height: 0; vertical-align: 0.5em; }
.cc-rows i { font-style: italic; }
.cc-lit { padding: 0 4px; border-radius: 6px; background: color-mix(in oklab, var(--sim-accent) 24%, transparent); box-shadow: inset 0 0 0 2px var(--sim-accent); }
.sv-stage .cc-climb { display: inline-block; animation: cc-climb 0.9s cubic-bezier(0.34, 1.4, 0.64, 1) both; animation-delay: 0.6s; }
@keyframes cc-climb { from { translate: -1.6em 1.1em; opacity: 0.2; } to { translate: 0 0; opacity: 1; } }
.cc-ghost { position: absolute; transform: translate(-50%, 0); display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px 16px 10px;
  border-radius: 14px; border: 2.5px dashed var(--sim-bad); background: color-mix(in oklab, var(--sim-bad) 8%, var(--sim-bg-surface)); }
.cc-ghost__m { display: inline-flex; align-items: center; gap: 8px; font: 600 var(--cc-size) var(--sim-font-display, var(--sim-font)); color: var(--sim-label-muted); white-space: nowrap; }
.cc-ghost__m > span:first-child { text-decoration: line-through; text-decoration-thickness: 3px; text-decoration-color: var(--sim-bad); }
.cc-ghost__m sub { font-size: max(17px, 0.62em); line-height: 0; vertical-align: -0.32em; }
.cc-note { font: 700 18px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.cc-wrong { position: absolute; padding: 8px 16px 10px; border-radius: 14px; border: 2.5px dashed color-mix(in oklab, var(--sim-bad) 70%, transparent);
  background: color-mix(in oklab, var(--sim-bad) 7%, transparent); }
.cc-wrong__m { display: flex; align-items: center; gap: 10px; font: 600 var(--cc-size) var(--sim-font-display, var(--sim-font)); color: var(--sim-label-muted); white-space: nowrap; }
.cc-wrong__m sub { font-size: max(17px, 0.62em); line-height: 0; vertical-align: -0.32em; }
.cc-wrong .cc-note { margin-top: 4px; }
.cc-wrong .cc-note sub { font-size: 17px; line-height: 0; vertical-align: -0.3em; }
.sv-stage .sv-chip.cc-chip { font-size: 18px; }
.sv-stage .cc-in { animation: cc-in 0.45s ease both; animation-delay: var(--d, 0s); }
@keyframes cc-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .sv-stage .cc-in, .sv-stage .cc-climb { animation: none; } }
`;

export class CoefficientClimbScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 860;
  static HEIGHT = 400;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'Two log base 2 of 3 equals log base 2 of 3 squared, which is log base 2 of 9: the 2 in front climbs into the power. It is not log base 2 of 6, which is struck out. '
    + 'On the times-2 ruler the step of 3 taken twice, end to end, lands on 9, which is 3 times 3, not on 6. Then four numbered lines write log base 2 of 6 plus log base 2 of 12 minus 2 log base 2 of 3 as one log: log base 2 of 72, '
    + 'log base 2 of 9, log base 2 of 8, which is 3. A dimmed wrong-order row, log base 2 of 72 minus log base 2 of 3 equals log base 2 of 24, is crossed: one more log base 2 of 3 is still to take away.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    if (!P) return { P, W, H: 400, rowsX: 60, rowsY: 10, rowSize: 30, ghostX: 640, ghostY: 30, rY: 252, ls: 22, cardSize: 26, lineSize: 24, lw: 760, linesY: 112, wrongY: 290 };
    return { P, W, H: 520, rowsX: 12, rowsY: 8, rowSize: 26, ghostX: 280, ghostY: 22, rY: 356, ls: 20, cardSize: 20, lineSize: 19, lw: W - 8, linesY: 88, wrongY: 330 };
  }

  stageHeight(st) { return this._layout(st).H; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    return s === 0 ? this._climb(L, fresh === 0) : this._lines(L, s, fresh);
  }

  _climb(L, anim) {
    const D = (d, h) => (anim ? `<div class="cc-grp cc-in" style="--d:${d}s">${h}</div>` : h);
    const Ds = (d, h) => (anim ? `<g class="cc-in" style="--d:${d}s">${h}</g>` : h);
    // The derivation: three rows, the 2 in front climbs into the power.
    const two = '<span class="cc-lit">2</span>';
    let over = `<div data-narr="climb" class="cc-rows" style="left:${L.rowsX}px;top:${L.rowsY}px;--cc-size:${L.rowSize}px">`
      + `<div class="cc-row">${two} ${logHtml('log_2 3')}</div>`
      + `<div class="cc-row">= ${logHtml('log_2 3')}<sup><span class="cc-lit${anim ? ' cc-climb' : ''}">2</span></sup></div>`
      + `<div class="cc-row${anim ? ' cc-in' : ''}" style="--d:1.4s">= ${logHtml('log_2 9')}</div></div>`;
    // The ghost: not log_2 6.
    over += D(1.9, `<div data-narr="climb" class="cc-ghost" style="left:${L.ghostX}px;top:${L.ghostY}px;--cc-size:${L.rowSize}px${L.P ? ';max-width:180px' : ''}">`
      + `<span class="cc-ghost__m"><span>${logHtml('log_2 6')}</span>${markHtml('bad', 28)}</span>`
      + `<span class="cc-note"${L.P ? ' style="white-space:normal;text-align:center"' : ''}>not the step of 2 ${TIMES} 3</span></div>`);

    // The ruler: the step of 3, twice, end to end, lands on 9.
    const pr = powersRuler({ rect: { x: 10, y: L.rY - 60, w: L.W - 20, h: 120 }, at: 0.5, base: 2, kMin: 0, kMax: 4, zone: false, labelSize: L.ls });
    const ruler = logRuler(pr, { stepWord: L.P ? null : 'step' });
    let svg = ruler.svg;
    over += ruler.over;
    const tight = pr.x(1) - pr.x(0) < 120;
    const m3 = powerMarkerSvg(pr, 3, { text: '3', tone: 2, lift: 46 });
    const m9 = powerMarkerSvg(pr, 9, { text: `9 = 3 ${TIMES} 3`, tone: 'good', lift: 46, pop: anim ? 2.6 : undefined });
    const m6 = powerMarkerSvg(pr, 6, { text: `6 = 2 ${TIMES} 3`, tone: 'bad', lift: tight ? 104 : 46, pop: anim ? 3.0 : undefined });
    svg += tagTop(m3.svg, 'climb') + tagTop(m9.svg, 'climb') + tagTop(m6.svg, 'climb');
    over += tagTop(m3.over, 'climb') + tagTop(m9.over, 'climb') + tagTop(m6.over, 'climb');
    // Two brackets, end to end, each the step of 3.
    const by = pr.y + 92;
    [[0, L3, 1.8], [L3, 2 * L3, 2.2]].forEach(([a, b, d]) => {
      const xa = pr.x(a) + 3, xb = pr.x(b) - 3;
      svg += Ds(d, `<path data-narr="climb" d="M${xa} ${by - 12}Q${xa} ${by} ${xa + 10} ${by}L${xb - 10} ${by}Q${xb} ${by} ${xb} ${by - 12}" style="fill:none;stroke:var(--sim-series-2);stroke-width:4;stroke-linecap:round"/>`);
      over += D(d, tagFirst(chip('step of 3', (xa + xb) / 2, by + 20, { tone: 2, cls: 'cc-chip' }), 'climb'));
    });
    return { svg, over };
  }

  _lines(L, s, fresh) {
    const card = equationCard(L.W / 2, 4, 'log_2 6 + log_2 12 - 2 log_2 3', { size: L.cardSize, kicker: 'write as one log', args: false });
    const lx = (L.W - L.lw) / 2;
    const wl = workingLines(lx, L.linesY, L.lw, LINES, { size: L.lineSize, narr: LINE_IDS, fresh: fresh === 1 ? 0 : null });
    let over = card.over + wl.over;
    if (s >= 2) {
      const anim = fresh === 2;
      over += `<div data-narr="wrong" class="cc-wrong${anim ? ' lc-in' : ''}" style="left:${L.P ? 8 : lx + 40}px;top:${L.linesY + wl.height + (L.P ? 14 : 12)}px;--cc-size:${L.lineSize}px;--d:0.2s">`
        + `<div class="cc-wrong__m"><span>${logHtml('log_2 72 - log_2 3 = log_2 24')}</span>${markHtml('bad', 26)}</div>`
        + `<div class="cc-note">one more ${logHtml('log_2 3')} still to take away</div></div>`;
    }
    return { svg: '', over };
  }
}
