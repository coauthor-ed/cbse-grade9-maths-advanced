/**
 * SumTrapScene - there is no rule for the log of a sum or a difference (blk-l04-n02, 2 beats).
 * The times-2 ruler, steps 0..6 on top, numbers 1..64 below, in the same place in both beats.
 * Beat 0: 8 lights at step 3, with a run of 3 steps from 1 (n8); a second run of 3 steps lands on 64 at step 6,
 *         reading "8 x 8 = 64" and "step 3 + 3 = 6" (n64); 16 lights at step 4, reading "8 + 8 = 16, step 4" (n16),
 *         a different place. Card: log_2(8 + 8) = 4, log_2 8 + log_2 8 = 6.
 * Beat 1: 8 stays lit at step 3 (the start); 4 lights at step 2, reading "8 - 4 = 4, step 2" (n4); a run of 2 steps
 *         back from step 3 lands on 2 at step 1, reading "8 / 4 = 2, step 3 - 2 = 1" (n2).
 *         Card: log_2(8 - 4) = 2, log_2 8 - log_2 4 = 1.
 * Colours are tokens only. ASCII only.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, hopSvg, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, logRuler, logHtml } from '../shared/LogCast.js';
import { tagFirst } from 'simulations/base/kit/SimNarration.js';

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);
const TIMES = String.fromCharCode(215);
const DIV = String.fromCharCode(247);
const MINUS = String.fromCharCode(8722);
const RUN = 2;   // series tone of the step runs

const SCENE_CSS = `
.sv-stage .sv-chip.st-chip { font-size: 19px; padding: 3px 12px; }
.sv-stage .st-fade { animation: st-fade 0.4s ease both; animation-delay: var(--d, 0s); }
@keyframes st-fade { from { opacity: 0; } to { opacity: 1; } }
.st-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.st-cap { position: absolute; transform: translate(-100%, -50%); font: 800 18px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.st-read { position: absolute; transform: translateX(-50%); text-align: center; white-space: nowrap; padding: 2px 12px 4px; border-radius: 12px;
  background: color-mix(in oklab, var(--c) 16%, var(--sim-bg-surface)); border: 2.5px solid var(--c);
  box-shadow: 0 3px 0 color-mix(in oklab, var(--c) 45%, transparent);
  font: 700 21px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); line-height: 1.2; }
.st-read small { display: block; font: 800 17px var(--sim-font); color: var(--sim-label-muted); }
.st-card { text-align: center; }
.st-eq { font: 600 var(--lc-size) var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: pre; line-height: 1.5; }
`;

export class SumTrapScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static WIDTH = 800;
  static HEIGHT = 410;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 500;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'The times-2 ruler with steps 0 to 6 on top and the numbers 1 to 64 below. 8 sits at step 3. Adding the steps, 3 plus 3 is 6, lands on 64, which is 8 times 8. But 8 plus 8 is 16, which sits at step 4, a different place: log base 2 of 8 plus 8 is 4, while log base 2 of 8 plus log base 2 of 8 is 6. Then 8 minus 4 is 4, at step 2. But step 3 minus 2 is step 1, the number 2, which is 8 divided by 4.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    if (!P) return { P, W, rect: { x: 40, w: W - 40 }, pad: 64, rY: 252, ls: 20, sl: 20, lift: 44, size: 23, cardY: 8, rows: [14, 60] };
    return { P, W, rect: { x: 0, w: W }, pad: 26, rY: 300, ls: 19, sl: 19, lift: 34, size: 20, cardY: 8, rows: [20, 76] };
  }

  stageHeight(st) { return st.portrait ? 500 : 410; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    const anim = fresh === s;
    const pr = powersRuler({ rect: { x: L.rect.x, y: L.rY - 60, w: L.rect.w, h: 120 }, at: 0.5, base: 2, kMin: 0, kMax: 6,
      zone: false, steps: false, pad: L.pad, labelSize: L.ls });
    const rowY = L.rY - 36, numY = L.rY + 22 + L.ls * 0.8;
    const fade = (d) => (anim ? ` class="st-fade" style="--d:${d}s"` : '');
    const fadeDiv = (html, d) => (anim ? `<div class="st-grp st-fade" style="--d:${d}s">${html}</div>` : html);
    // Ids per step for this beat: 8 (step 3) is n8 in beat 0 and the untagged start in beat 1.
    const ids = s === 0 ? { 3: 'n8', 6: 'n64', 4: 'n16' } : { 3: '', 2: 'n4', 1: 'n2' };
    const lit = Object.keys(ids).map(Number);
    let svg = '', over = '';

    const r = logRuler(pr, { steps: false, lit, narr: { steps: Object.fromEntries(Object.entries(ids).filter(([, v]) => v)) }, arrows: true });
    let steps = '';
    for (let k = 0; k <= 6; k++) {
      const on = lit.includes(k), id = ids[k];
      const t = `<text x="${pr.x(k)}" y="${rowY}" text-anchor="middle" style="fill:${on ? 'var(--sim-accent)' : 'var(--sim-label-muted)'};font-size:${on ? L.sl + 4 : L.sl}px;font-weight:800">${k}</text>`;
      steps += id ? `<g data-narr="${id}">${t}</g>` : t;
    }
    svg += r.svg + steps;
    over += r.over;
    if (!L.P) {
      const cx = pr.x0 - 26;
      over += `<span class="st-cap" style="left:${cx}px;top:${rowY - 7}px">step</span>`
        + `<span class="st-cap" style="left:${cx}px;top:${L.rY + 22 + L.ls * 0.45}px">number</span>`;
    }

    // A run of steps over the step row, with its chip.
    const hopNl = { x: pr.x, y: rowY - 22 };
    const run = (a, b, id, text, d) => {
      const h = hopSvg(hopNl, a, b, { tone: RUN, lift: L.lift });
      svg += `<g data-narr="${id}"><g${fade(d)}>${h.svg}</g></g>`;
      over += fadeDiv(tagFirst(chip(text, (pr.x(a) + pr.x(b)) / 2, hopNl.y - 8 - L.lift - 22, { tone: RUN, cls: 'st-chip' }), id), d + 0.2);
    };
    // A reading under the number row, on row 0 or 1, with a leader up to its number.
    const read = (k, id, top, sub, tone, row, d) => {
      const y = numY + L.rows[row];
      const x = Math.max(L.P ? 70 : 100, Math.min(L.W - (L.P ? 70 : 90), pr.x(k)));
      svg += `<g data-narr="${id}"><path d="M${pr.x(k)} ${numY + 8}L${pr.x(k)} ${y + 2}"${fade(d)} style="fill:none;stroke:var(--sim-${tone});stroke-width:3;stroke-linecap:round"/></g>`;
      over += fadeDiv(`<div class="st-read" data-narr="${id}" style="left:${x}px;top:${y}px;--c:var(--sim-${tone})">${top}<small>${sub}</small></div>`, d);
    };
    const cardSrc = s === 0
      ? (L.P ? ['log_2(8 + 8) = 4', 'log_2 8 + log_2 8 = 6'] : ['log_2(8 + 8) = 4      log_2 8 + log_2 8 = 6'])
      : (L.P ? ['log_2(8 - 4) = 2', 'log_2 8 - log_2 4 = 1'] : ['log_2(8 - 4) = 2      log_2 8 - log_2 4 = 1']);

    if (s === 0) {
      run(0, 3, 'n8', '3 steps', 0.2);
      run(3, 6, 'n64', '3 + 3 = 6', 0.9);
      read(6, 'n64', `8 ${TIMES} 8 = 64`, 'step 6', 'good', 0, 1.3);
      read(4, 'n16', '8 + 8 = 16', 'step 4', 'warning', 1, 2.0);
    } else {
      read(2, 'n4', `8 ${MINUS} 4 = 4`, 'step 2', 'warning', 1, 0.3);
      run(3, 1, 'n2', `3 ${MINUS} 2 = 1`, 1.0);
      read(1, 'n2', `8 ${DIV} 4 = 2`, 'step 1', 'good', 0, 1.5);
    }
    over += `<div class="lc-card st-card${anim ? ' lc-in' : ''}" style="left:${L.W / 2}px;top:${L.cardY}px;--lc-size:${L.size}px;--d:${s === 0 ? 2.5 : 1.9}s">`
      + cardSrc.map((l) => `<div class="st-eq">${logHtml(l)}</div>`).join('') + '</div>';
    return { svg, over };
  }
}
