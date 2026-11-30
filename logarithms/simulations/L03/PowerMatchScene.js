/**
 * PowerMatchScene - find log_16 8 by writing both numbers as powers of 2 (blk-l03-n01, worked example, 3 beats).
 * Layout: landscape (side panel): the cards and chips in a left column, the working lines on the right;
 * portrait: top to bottom. The stage height is fixed (the tallest beat), so nothing moves between beats.
 * Beat 0: the card "log_16 8 = x", an arrow "exponential form" down to the card "16^x = 8"; then two chips,
 *         "16 = 2^4" and "8 = 2^3" (base2).
 * Beat 1: four numbered working lines write in, each with its reason (line1..line4).
 * Beat 2: the check in the first line, 16^(3/4) = (2^4)^(3/4) = 2^3 = 8, with a tick, and the boxed
 *         final line log_16 8 = 3/4 (check).
 * Fractions are inline (3/4). Colours are tokens only. ASCII only.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { LOG_CAST_CSS, workingLines, equationCard, logHtml } from '../shared/LogCast.js';
import { tagFirst } from 'simulations/base/kit/SimNarration.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const LINES = [
  { math: '16^x = 8', why: 'exponential form' },
  { math: '2^{4x} = 2^3', why: 'write 16 and 8 as powers of 2' },
  { math: '4x = 3', why: 'same base, so the powers are equal' },
  { math: 'x = 3/4', why: 'divide both sides by 4' },
];
const LINE_IDS = ['line1', 'line2', 'line3', 'line4'];
const CHECKS = [{ math: '16^{3/4} = (2^4)^{3/4} = 2^3 = 8', mark: 'ok', narr: 'check' }];
const FINAL = 'log_16 8 = 3/4';

const SCENE_CSS = `
.sv-stage .sv-chip.pm-chip { font-size: 23px; padding: 4px 14px; }
.sv-stage .pm-in { animation: pm-in 0.45s ease both; animation-delay: var(--d, 0s); }
@keyframes pm-in { from { opacity: 0; translate: 0 -6px; } to { opacity: 1; translate: 0 0; } }
.pm-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.pm-word { position: absolute; transform: translateY(-50%); font: 800 18px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.pm-head { position: absolute; transform: translateX(-50%); font: 800 18px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
`;

export class PowerMatchScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 820;
  static HEIGHT = 380;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 650;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'Find log base 16 of 8. Call it x: in exponential form, 16 to the power x equals 8. Both numbers are powers of 2: 16 is 2 to the 4, and 8 is 2 to the 3. Four numbered working lines: 16 to the x equals 8; 2 to the 4x equals 2 cubed; 4x equals 3, because the base is the same; x equals three quarters. Check in the first line: 16 to the three quarters is 2 to the 4, to the three quarters, which is 2 cubed, which is 8. So log base 16 of 8 equals three quarters.';

  css() { return LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    if (!P) {
      const colW = 300, lx = colW + 14, lw = W - lx - 6, size = 24;
      const h = workingLines(lx, 0, lw, LINES, { size, stack: false, checks: CHECKS, final: FINAL }).height;
      return { P, W, cx: colW / 2, y0: 46, cs: 32, gap: 70, size, stack: false, lx, lw, linesY: Math.max(8, Math.round((380 - h) / 2)), bottom: 380 };
    }
    const size = 19, lw = W - 8, lx = 4, linesY = 268;
    const h = workingLines(lx, linesY, lw, LINES, { size, checks: CHECKS, final: FINAL }).height;
    return { P, W, cx: W / 2, y0: 8, cs: 26, gap: 58, size, stack: true, lx, lw, linesY, bottom: linesY + h + 10 };
  }

  stageHeight(st) { return this._layout(st).bottom; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    const a0 = fresh === 0;
    let over = '', svg = '';

    // The question card, the arrow, the exponential form.
    const c1 = equationCard(L.cx, L.y0, 'log_16 8 = x', { kicker: null, size: L.cs });
    over += c1.over;
    const ay0 = L.y0 + c1.height - 10, ay1 = ay0 + L.gap - 8, ax = L.cx - 40;
    const fade = (d) => (a0 ? ` class="pm-in" style="--d:${d}s"` : '');
    svg += `<g${fade(0.5)}><path d="M${ax} ${ay0}L${ax} ${ay1 - 10}" style="fill:none;stroke:var(--sim-accent);stroke-width:4;stroke-linecap:round"/>`
      + `<path d="M${ax - 10} ${ay1 - 14}L${ax} ${ay1}L${ax + 10} ${ay1 - 14}" style="fill:none;stroke:var(--sim-accent);stroke-width:4;stroke-linecap:round;stroke-linejoin:round"/></g>`;
    over += `<span class="pm-word${a0 ? ' pm-in' : ''}" style="left:${ax + 16}px;top:${(ay0 + ay1) / 2}px;--d:0.5s">exponential form</span>`;
    const c2y = ay1 + 4;
    const c2 = equationCard(L.cx, c2y, '16^x = 8', { kicker: null, size: L.cs });
    over += a0 ? `<div class="pm-grp pm-in" style="--d:0.8s">${c2.over}</div>` : c2.over;

    // Both are powers of 2: two chips under the second card.
    const chy = c2y + c2.height + (L.P ? 16 : 22), dx = L.P ? 82 : 74;
    const ch = (src, x, d) => {
      const h = tagFirst(chip(logHtml(src), x, chy, { tone: 1, math: true, cls: 'pm-chip' }), 'base2');
      return a0 ? `<div class="pm-grp pm-in" style="--d:${d}s">${h}</div>` : h;
    };
    over += ch('16 = 2^4', L.cx - dx, 1.5) + ch('8 = 2^3', L.cx + dx, 1.9);

    if (s >= 1) {
      const wl = workingLines(L.lx, L.linesY, L.lw, LINES, {
        size: L.size, stack: L.stack, narr: LINE_IDS, fresh: fresh === 1 ? 0 : null,
        checks: s >= 2 ? CHECKS : [], checkFresh: fresh === 2 ? 0 : null,
        final: s >= 2 ? FINAL : null, finalNarr: 'check', finalFresh: fresh === 2,
      });
      over += wl.over;
    }
    return { svg, over };
  }
}
