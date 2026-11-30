/**
 * MergeLinesScene - two logs become one, then read the number or the step (blk-l04-s05, 2 beats).
 * Beat 0: the card "log_5 50 - log_5 2 = x" and four working lines write in, one move each with its reason:
 *         log_5(50/2) = x (a1), log_5 25 = x (a2), 5^x = 25 (a3), x = 2 (a4); the check row 2 x 5^2 = 50 (a4).
 * Beat 1: the card "1 + log_2 7 = log_2 x" and three lines: log_2 2 + log_2 7 = log_2 x (b1), log_2 14 = log_2 x (b2),
 *         x = 14 (b3); a small times-2 ruler (steps 0..4) with x = 14 landing between steps 3 and 4 (b3).
 * Fractions are inline (50/2). Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, workingLines, equationCard, logRuler, insideCheck } from '../shared/LogCast.js';

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);
const TIMES = String.fromCharCode(215);
const A = {
  eq: 'log_5 50 - log_5 2 = x',
  lines: [
    { math: 'log_5(50/2) = x', why: 'quotient rule', narr: 'a1' },
    { math: 'log_5 25 = x', why: '50 / 2 = 25', narr: 'a2' },
    { math: '5^x = 25', why: 'exponential form', narr: 'a3' },
    { math: 'x = 2', why: `because 5 ${TIMES} 5 = 25`, narr: 'a4' },
  ],
  checks: [{ math: '2 * 5^2 = 2 * 25 = 50', mark: 'ok', narr: 'a4' }],
};
const B = {
  eq: '1 + log_2 7 = log_2 x',
  lines: [
    { math: 'log_2 2 + log_2 7 = log_2 x', why: 'write 1 as a log', narr: 'b1' },
    { math: 'log_2 14 = log_2 x', why: 'product rule', narr: 'b2' },
    { math: 'x = 14', why: 'same step, same number', narr: 'b3' },
  ],
};

const SCENE_CSS = `
.ml-cap { position: absolute; transform: translate(-100%, -50%); font: 800 18px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.sv-stage .ml-fade { animation: ml-fade 0.4s ease both; animation-delay: var(--d, 0s); }
@keyframes ml-fade { from { opacity: 0; } to { opacity: 1; } }
.ml-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
`;

export class MergeLinesScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static WIDTH = 800;
  static HEIGHT = 410;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'Find x when log base 5 of 50 minus log base 5 of 2 equals x. Four numbered working lines: log base 5 of 50 over 2 equals x, by the quotient rule; log base 5 of 25 equals x; 5 to the x equals 25, the exponential form; x equals 2, because 5 times 5 is 25. Check: 2 times 5 squared is 50. Then find x when 1 plus log base 2 of 7 equals log base 2 of x: write 1 as log base 2 of 2; by the product rule, log base 2 of 14 equals log base 2 of x; so x equals 14. On a small times-2 ruler, 14 lands between step 3 and step 4.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    if (!P) return { P, W, cs: 26, size: 24, lx: 40, lw: W - 80, rY: 340, rect: { x: 60, w: W - 60 }, pad: 70, ls: 20 };
    return { P, W, cs: 22, size: 20, lx: 4, lw: W - 8, rY: 440, rect: { x: 0, w: W }, pad: 30, ls: 19 };
  }

  stageHeight(st) { return st.portrait ? 520 : 410; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    const anim = fresh === s;
    const P = s === 0 ? A : B;
    const card = equationCard(L.W / 2, 6, P.eq, { kicker: 'find x', size: L.cs, args: false });
    const linesY = 6 + card.height + (L.P ? 8 : 6);
    const wl = workingLines(L.lx, linesY, L.lw, P.lines, { size: L.size, fresh: anim ? 0 : null,
      checks: P.checks ?? [], checkFresh: anim && P.checks ? 0 : null });
    let svg = '', over = card.over + wl.over;
    if (s === 1) {
      // A small times-2 ruler: 14 lands between steps 3 and 4, the same place as log_2 14.
      const pr = powersRuler({ rect: { x: L.rect.x, y: L.rY - 60, w: L.rect.w, h: 120 }, at: 0.5, base: 2, kMin: 0, kMax: 4,
        zone: false, steps: 'above', pad: L.pad, labelSize: L.ls });
      const r = logRuler(pr, { arrows: true });
      const m = insideCheck(pr, 14, { text: 'x = 14', tick: false, tone: 'accent', lift: 50, narr: 'b3', pop: anim ? 1.4 : undefined });
      svg += `<g${anim ? ' class="ml-fade" style="--d:1.2s"' : ''}>${r.svg}</g>${m.svg}`;
      let o = r.over + m.over;
      if (!L.P) {
        o += `<span class="ml-cap" style="left:${pr.x0 - 26}px;top:${pr.y - 37}px">step</span>`
          + `<span class="ml-cap" style="left:${pr.x0 - 26}px;top:${pr.y + 22 + L.ls * 0.45}px">number</span>`;
      }
      over += anim ? `<div class="ml-grp ml-fade" style="--d:1.2s">${o}</div>` : o;
    }
    return { svg, over };
  }
}
