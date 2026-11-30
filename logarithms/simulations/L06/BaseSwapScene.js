/**
 * BaseSwapScene - change of base (blk-l06-n01, 3 beats).
 * Beat 0: the times-4 ruler (steps 0..3: 1, 4, 16, 64) above the times-2 ruler (steps 0..5: 1, 2, 4, 8, 16, 32),
 *   aligned at 1 on one shared scale, so one step of the times-4 ruler is two steps of the times-2 ruler (brace).
 *   32 is lit at step 5 below (ruler2) and marked at step 5/2 above, a dashed line joining the two; the chip
 *   "log_4 32 = 5/2" (ruler4).
 * Beat 1: the book's proof, numbered lines (p1, p2, p3), and the rule card "log_a M = log_b M / log_b a: the log of
 *   the old base goes in the bottom" (p3).
 * Beat 2: two flat calculator keys, log (base 10) and ln (base e, 2 < e < 3) (ln), and the line
 *   log_2 7 = log 7 / log 2 = 0.845 / 0.301 = 2.81 (approximately).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, powerMarkerSvg, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { tagFirst, tagTop } from 'simulations/base/kit/SimNarration.js';
import { LOG_CAST_CSS, workingLines, logRuler, logHtml } from '../shared/LogCast.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const TIMES = '\u00d7';
const PROOF = [
  { math: 'x = log_a M', why: 'name the log x' },
  { math: 'a^x = M', why: 'log form to power form' },
  { math: 'log_b a^x = log_b M', why: 'log base b of both sides' },
  { math: 'x log_b a = log_b M', why: 'power rule' },
  { math: 'x = log_b M / log_b a', why: 'divide by log base b of a' },
];
const PROOF_IDS = ['p1', 'p1', 'p2', 'p3', 'p3'];

const SCENE_CSS = `
.bs-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.bs-cap { position: absolute; transform: translate(-100%, -50%); font: 800 18px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.bs-cap--p { transform: translate(0, -50%); }
.sv-stage .bs-big { font-size: 24px; padding: 4px 16px; }
.sv-stage .bs-word { font-size: 18px; }
.bs-frac { display: inline-flex; flex-direction: column; align-items: center; vertical-align: middle; margin: 0 0.2em; line-height: 1.15; }
.bs-frac > span + span { border-top: 3px solid currentColor; padding-top: 2px; }
.bs-card { position: absolute; transform: translateX(-50%); padding: 8px 20px 12px; border-radius: 16px; background: var(--sim-bg-surface); text-align: center;
  border: 2.5px solid var(--sim-accent); box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-accent) 45%, transparent); color: var(--sim-label); }
.bs-kick { display: block; font: 800 17px var(--sim-font); letter-spacing: 0.06em; text-transform: uppercase; color: var(--sim-label-muted); margin-bottom: 4px; }
.bs-eq { font: 600 var(--bs-size, 26px) var(--sim-font-display, var(--sim-font)); white-space: nowrap; }
.bs-eq sub { font-size: max(17px, 0.62em); line-height: 0; vertical-align: -0.32em; }
.bs-eq sup { font-size: max(17px, 0.66em); line-height: 0; vertical-align: 0.5em; }
.bs-eq i { font-style: italic; }
.bs-say { display: block; margin-top: 6px; font: 700 18px var(--sim-font); color: var(--sim-label-muted); }
.bs-key { position: absolute; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 8px; }
.bs-key__cap { width: 104px; height: 74px; border-radius: 16px; display: flex; align-items: center; justify-content: center;
  background: var(--sim-bg-surface); border: 3px solid color-mix(in oklab, var(--sim-label) 40%, transparent);
  box-shadow: 0 6px 0 color-mix(in oklab, var(--sim-label) 30%, transparent); font: 700 34px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.bs-key--ln .bs-key__cap { border-color: var(--sim-accent); box-shadow: 0 6px 0 color-mix(in oklab, var(--sim-accent) 55%, transparent); }
.bs-key__say { font: 700 18px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.sv-stage .bs-in { animation: bs-in 0.45s ease both; animation-delay: var(--d, 0s); }
@keyframes bs-in { from { opacity: 0; translate: 0 -6px; } to { opacity: 1; translate: 0 0; } }
@media (prefers-reduced-motion: reduce) { .sv-stage .bs-in { animation: none; } }
`;

const frac = (n, d) => `<span class="bs-frac"><span>${logHtml(n)}</span><span>${logHtml(d)}</span></span>`;

export class BaseSwapScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 860;
  static HEIGHT = 400;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'A times-4 ruler, steps 0 to 3 over 1, 4, 16, 64, sits above a times-2 ruler, steps 0 to 5 over 1, 2, 4, 8, 16, 32, on one scale, so one step of the times-4 ruler is two steps of the times-2 ruler. '
    + '32 sits at step 5 below and at step 5 over 2 above, so log base 4 of 32 is 5 over 2. Then the proof of change of base in five lines, and the rule: log base a of M equals log base b of M over log base b of a. '
    + 'Last, a calculator log key (base 10) and ln key (base e), and log base 2 of 7 equals log 7 over log 2, 0.845 over 0.301, about 2.81.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    if (!P) return { P, W, H: 400, rx: 150, span: W - 150 - 26, y4: 136, y2: 300, ls: 24, braceY: 214, logX: 360, logY: 40, lineSize: 22, cardSize: 26 };
    return { P, W, H: 520, rx: 2, span: W - 4, y4: 168, y2: 372, ls: 21, braceY: 272, logX: W / 2, logY: 28, lineSize: 19, cardSize: 22 };
  }

  stageHeight(st) { return this._layout(st).H; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    if (s === 1) return this._proof(L, fresh === 1);
    if (s === 2) return this._keys(L, fresh === 2);
    return this._rulers(L, fresh === 0);
  }

  _rulers(L, anim) {
    const pad = 34, u = (L.span - 2 * pad) / 6;
    // One scale: the times-4 ruler's step is two steps of the times-2 ruler.
    const pr4 = powersRuler({ rect: { x: L.rx, y: L.y4 - 60, w: 6 * u + 2 * pad, h: 120 }, at: 0.5, pad, base: 4, kMin: 0, kMax: 3, zone: false, labelSize: L.ls, steps: 'above' });
    const pr2 = powersRuler({ rect: { x: L.rx, y: L.y2 - 60, w: 5 * u + 2 * pad, h: 120 }, at: 0.5, pad, base: 2, kMin: 0, kMax: 5, zone: false, labelSize: L.ls, steps: 'below' });
    const r4 = logRuler(pr4, { lit: [] }), r2 = logRuler(pr2, { lit: [5], narr: { steps: { 5: 'ruler2' } } });
    const D = (d, h) => (anim ? `<div class="bs-grp bs-in" style="--d:${d}s">${h}</div>` : h);
    const Ds = (d, h) => (anim ? `<g class="bs-in" style="--d:${d}s">${h}</g>` : h);
    let svg = `<g data-narr="ruler4">${r4.svg}</g><g data-narr="ruler2">${r2.svg}</g>`, over = tagTop(r4.over, 'ruler4') + tagTop(r2.over, 'ruler2');
    // Captions: at the left of each track (landscape), under each ruler's numbers (portrait).
    const cap = (txt, pr, id) => (L.P
      ? `<span data-narr="${id}" class="bs-cap bs-cap--p" style="left:6px;top:${pr === pr4 ? pr.y + 64 : pr.y + 94}px">${txt}</span>`
      : `<span data-narr="${id}" class="bs-cap" style="left:${L.rx - 10}px;top:${pr.y}px">${txt}</span>`);
    over += cap('times-4 ruler', pr4, 'ruler4') + cap('times-2 ruler', pr2, 'ruler2');

    // The brace: one step of x4 (0..1 above) = two steps of x2 (0..2 below).
    const xa = pr4.x(0), xb = pr4.x(1), by = L.braceY;
    svg += Ds(0.5, `<path data-narr="ruler4" d="M${xa} ${by - 12}Q${xa} ${by} ${xa + 12} ${by}L${xb - 12} ${by}Q${xb} ${by} ${xb} ${by - 12}" style="fill:none;stroke:var(--sim-accent);stroke-width:4;stroke-linecap:round"/>`
      + `<path data-narr="ruler4" d="M${pr2.x(1)} ${by + 4}V${pr2.y - 14}" style="fill:none;stroke:var(--sim-accent);stroke-width:2.5;stroke-dasharray:5 6"/>`);
    over += D(0.5, tagFirst(chip(`1 step of ${TIMES}4 = 2 steps of ${TIMES}2`, L.P ? L.W / 2 : (xa + xb) / 2 + 110, by + 24, { tone: 'accent', cls: 'bs-word' }), 'ruler4'));

    // 32: step 5 below, step 5/2 above, joined by a dashed line.
    const x32 = pr2.x(5);
    svg += Ds(0.9, `<line data-narr="ruler4" x1="${x32}" y1="${pr4.y + 10}" x2="${x32}" y2="${pr2.y - 10}" style="stroke:var(--sim-series-3);stroke-width:3;stroke-dasharray:7 6"/>`);
    const m = powerMarkerSvg(pr4, 32, { text: logHtml('32 at step 5/2'), math: true, tone: 3, lift: 50, pop: anim ? 0.9 : undefined });
    svg += tagTop(m.svg, 'ruler4');
    over += tagTop(m.over, 'ruler4');
    over += D(1.3, tagFirst(chip(logHtml('log_4 32 = 5/2'), L.logX, L.logY, { tone: 'accent', math: true, cls: 'bs-big' }), 'ruler4'));
    return { svg, over };
  }

  _proof(L, anim) {
    const lw = L.P ? L.W - 8 : 660, lx = (L.W - lw) / 2;
    const wl = workingLines(lx, 10, lw, PROOF, { size: L.lineSize, narr: PROOF_IDS, fresh: anim ? 0 : null });
    const cy = 10 + wl.height + (L.P ? 14 : 16);
    const card = `<div data-narr="p3" class="bs-card${anim ? ' lc-in' : ''}" style="left:${L.W / 2}px;top:${cy}px;--bs-size:${L.cardSize}px;--d:1.9s;${L.P ? `width:${L.W - 40}px` : ''}">`
      + '<span class="bs-kick">change of base</span>'
      + `<span class="bs-eq">${logHtml('log_a M =')}${frac('log_b M', 'log_b a')}</span>`
      + `<span class="bs-say"${L.P ? ' style="white-space:normal"' : ''}>the log of the old base goes in the bottom</span></div>`;
    return { svg: '', over: wl.over + card };
  }

  _keys(L, anim) {
    const ky = L.P ? 40 : 34, kx = L.P ? [L.W / 2 - 90, L.W / 2 + 90] : [L.W / 2 - 150, L.W / 2 + 150];
    const key = (cls, face, say, id, d) => `<div data-narr="${id}" class="bs-key ${cls}${anim ? ' lc-in' : ''}" style="left:${kx[cls === 'bs-key--ln' ? 1 : 0]}px;top:${ky}px;--d:${d}s">`
      + `<span class="bs-key__cap">${face}</span><span class="bs-key__say">${say}</span></div>`;
    let over = key('bs-key--log', 'log', 'base 10', 'logkey', 0.2) + key('bs-key--ln', 'ln', 'base e, 2 &lt; e &lt; 3', 'ln', 0.5);
    const lineY = L.P ? 210 : 200;
    const eq = L.P
      ? `${logHtml('log_2 7 =')}${frac('log 7', 'log 2')}<br><span style="display:inline-block;margin-top:14px">=${frac('0.845', '0.301')}\u2248 2.81</span>`
      : `${logHtml('log_2 7 =')}${frac('log 7', 'log 2')}=${frac('0.845', '0.301')}\u2248 2.81`;
    over += `<div data-narr="logkey" class="bs-card${anim ? ' lc-in' : ''}" style="left:${L.W / 2}px;top:${lineY}px;--bs-size:${L.cardSize + (L.P ? 2 : 8)}px;--d:0.9s;${L.P ? `width:${L.W - 40}px;` : ''}border-color:color-mix(in oklab, var(--sim-label) 22%, transparent);box-shadow:0 4px 0 color-mix(in oklab, var(--sim-label) 14%, transparent)">`
      + `<span class="bs-kick">on a calculator</span><span class="bs-eq">${eq}</span></div>`;
    return { svg: '', over };
  }
}
