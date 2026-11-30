/**
 * StepZeroOneScene - 1 sits at step 0 and the base at step 1, on every ruler (blk-l04-n01, 2 beats).
 * Two short rulers, one above the other: the times-3 ruler (1, 3, 9, 27) and the times-5 ruler (1, 5, 25, 125),
 * steps 0..3 on top of each, numbers below.
 * Beat 0: step 0 lights on both, chips "1 = 3^0" and "1 = 5^0"; the card "log_3 1 = 0, log_5 1 = 0" (all: step0).
 * Beat 1: step 1 lights on both, chips "3 = 3^1" and "5 = 5^1"; the card "log_3 3 = 1, log_5 5 = 1" (all: step1).
 *         The step-0 chips stay, plain.
 * Colours are tokens only. ASCII only.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, logRuler, logHtml } from '../shared/LogCast.js';
import { tagFirst } from 'simulations/base/kit/SimNarration.js';

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);

const SCENE_CSS = `
.sv-stage .sv-chip.sz-chip { font-size: 21px; padding: 4px 14px; }
.sv-stage .sv-chip.sz-chip--p { font-size: 19px; padding: 3px 9px; }
.sv-stage .sz-fade { animation: sz-fade 0.4s ease both; animation-delay: var(--d, 0s); }
@keyframes sz-fade { from { opacity: 0; } to { opacity: 1; } }
.sz-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.sz-name { position: absolute; font: 700 21px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap; line-height: 1.15; }
.sz-name small { display: block; font: 800 17px var(--sim-font); color: var(--sim-label-muted); }
.sz-card { text-align: center; }
.sz-eq { font: 600 var(--lc-size) var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: pre; line-height: 1.5; }
`;

const RULERS = [{ base: 3, name: 'times-3 ruler' }, { base: 5, name: 'times-5 ruler' }];

export class StepZeroOneScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static WIDTH = 800;
  static HEIGHT = 410;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 500;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'Two short rulers. The times-3 ruler reads 1, 3, 9, 27 at steps 0 to 3; the times-5 ruler reads 1, 5, 25, 125. First, step 0 lights on both: 1 equals 3 to the 0 and 1 equals 5 to the 0, so log base 3 of 1 is 0 and log base 5 of 1 is 0. Then step 1 lights on both: 3 equals 3 to the 1 and 5 equals 5 to the 1, so log base 3 of 3 is 1 and log base 5 of 5 is 1.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    if (!P) return { P, W, rect: { x: 180, w: W - 180 }, pad: 46, rY: [116, 290], nameX: 18, ls: 22, sl: 20, size: 25, cardY: 348 };
    return { P, W, rect: { x: 0, w: W }, pad: 40, rY: [150, 362], nameX: 14, ls: 20, sl: 19, size: 22, cardY: 428 };
  }

  stageHeight(st) { return st.portrait ? 500 : 410; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    const anim = fresh === s;
    const id = s === 0 ? 'step0' : 'step1';
    let svg = '', over = '';
    RULERS.forEach((R, i) => {
      const rY = L.rY[i], rowY = rY - 36;
      const pr = powersRuler({ rect: { x: L.rect.x, y: rY - 60, w: L.rect.w, h: 120 }, at: 0.5, base: R.base, kMin: 0, kMax: 3,
        zone: false, steps: false, pad: L.pad, labelSize: L.ls });
      const r = logRuler(pr, { steps: false, lit: [s], narr: { steps: { [s]: id } }, arrows: true });
      let steps = '';
      for (let k = 0; k <= 3; k++) {
        const lit = k === s;
        const t = `<text x="${pr.x(k)}" y="${rowY}" text-anchor="middle" style="fill:${lit ? 'var(--sim-accent)' : 'var(--sim-label-muted)'};font-size:${lit ? L.sl + 4 : L.sl}px;font-weight:800">${k}</text>`;
        steps += lit ? `<g data-narr="${id}">${t}</g>` : t;
      }
      svg += r.svg + steps;
      over += r.over;
      // The ruler's name: left of it (landscape) or above it (phone).
      const ny = L.P ? rY - 150 : rY - 40;
      over += `<span class="sz-name" style="left:${L.nameX}px;top:${ny}px">${R.name}<small>${L.P ? 'step on top, number below' : 'step / number'}</small></span>`;
      // The chips over the step row: step 0 always, step 1 from beat 1.
      const cy = rowY - 42;
      const c0 = chip(logHtml(`1 = ${R.base}^0`), pr.x(0), cy, { tone: s === 0 ? 'accent' : 'plain', math: true, cls: L.P ? 'sz-chip sz-chip--p' : 'sz-chip' });
      over += s === 0 && anim ? `<div class="sz-grp sz-fade" style="--d:${0.3 + 0.4 * i}s">${tagFirst(c0, 'step0')}</div>` : tagFirst(c0, 'step0');
      if (s >= 1) {
        const c1 = chip(logHtml(`${R.base} = ${R.base}^1`), pr.x(1), cy, { tone: 'accent', math: true, cls: L.P ? 'sz-chip sz-chip--p' : 'sz-chip' });
        over += anim ? `<div class="sz-grp sz-fade" style="--d:${0.3 + 0.4 * i}s">${tagFirst(c1, 'step1')}</div>` : tagFirst(c1, 'step1');
      }
    });
    // The card: the two logs this beat reads off.
    const src = s === 0 ? 'log_3 1 = 0      log_5 1 = 0' : 'log_3 3 = 1      log_5 5 = 1';
    const cls = `lc-card sz-card${anim ? ' lc-in' : ''}`;
    over += `<div data-narr="${id}" class="${cls}" style="left:${L.W / 2 + (L.P ? 0 : 60)}px;top:${L.cardY}px;--lc-size:${L.size}px;--d:1.1s">`
      + `<div class="sz-eq">${logHtml(src)}</div></div>`;
    return { svg, over };
  }
}
