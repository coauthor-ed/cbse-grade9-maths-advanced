/**
 * LeftStepsScene - steps to the left of 1 on the times-10 ruler (blk-l01-s04, worked slide, 3 beats).
 * Kit powers ruler, base 10, steps -4..3 (phone -4..2), the "no place" box at its left; the working lines above it
 * keep their room (the tallest beat) from the start, so the ruler never moves.
 * Beat 0: 1 at step 0; one step left (an arc, "divide by 10") lights 0.1 at step -1 (left1), a second arc lights
 * 0.01 at step -2 (left2). Steps -3 and -4 have no label yet.
 * Beat 1: four working lines write in (line1..line4); then a 0.0001 marker lands on step -4 (step-4), which now
 * shows its label 0.0001.
 * Beat 2: a bracket under steps -4..-1, "smaller than 1: negative steps, positive numbers" (leftside); the
 * hatched box at the ruler's left appears: no place, 0 and negatives (noplace).
 * Step -3's value is never labelled (a question asks it). Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, powerMarkerSvg, hopSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, workingLines, logRuler } from '../shared/LogCast.js';
import { esc } from 'simulations/base/SimUi.js';
import { tagFirst } from 'simulations/base/kit/SimNarration.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const MINUS = String.fromCharCode(8722);
const SUP4 = String.fromCharCode(8308);
const LINES = [
  { math: 'log_10 0.0001 = log_10 1/10000', why: 'write the decimal as a fraction' },
  { math: '= log_10 1/10^4', why: '10000 is 10' + SUP4 },
  { math: '= log_10 10^{-4}', why: 'one over a power of 10 is a negative power' },
  { math: '= -4', why: 'the step is the power' },
];
// Phone: the stacked reason has about 300 px, so line 3 says the same thing in symbols.
const SUPM4 = String.fromCharCode(8315) + SUP4;
const LINES_P = LINES.map((l, i) => (i === 2 ? { ...l, why: '1/10' + SUP4 + ' is 10' + SUPM4 } : l));
const LINE_IDS = ['line1', 'line2', 'line3', 'line4'];
const VAL = { '-4': '0.0001', '-2': '0.01', '-1': '0.1', 0: '1', 1: '10', 2: '100', 3: '1,000' };

const SCENE_CSS = `
.sv-stage .sv-chip.sv-chip--sm { font-size: 17px; }
.lss-brk { position: absolute; transform: translateX(-50%); text-align: center; font: 800 17px var(--sim-font); line-height: 1.15;
  color: var(--sim-label); white-space: nowrap; }
.lss-brk--lead { color: var(--sim-accent); }
`;

export class LeftStepsScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 880;
  static HEIGHT = 410;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 580;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'A times-10 ruler with 1 at step 0. One step left divides by 10: 0.1 sits at step minus 1 and 0.01 at step minus 2. Four numbered working lines: log base 10 of 0.0001 equals log base 10 of 1 over 10000, equals log base 10 of 1 over 10 to the 4, equals log base 10 of 10 to the minus 4, equals minus 4. A marker puts 0.0001 at step minus 4. A bracket under the left side reads: smaller than 1, negative steps, positive numbers. A hatched box at the left end: 0 and negatives have no place.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    const size = P ? 19 : 21, lsize = P ? 18 : 20;
    const lw = P ? W - 8 : 700, lx = (W - lw) / 2, linesY = P ? 8 : 10;
    const h = workingLines(lx, linesY, lw, P ? LINES_P : LINES, { size }).height;
    const rulerY = P ? linesY + h + 166 : 287;
    return { P, W, size, lsize, lw, lx, linesY, rulerY, rowY: rulerY + (P ? 108 : 64), bottom: rulerY + (P ? 176 : 123) };
  }

  stageHeight(st) { return st.portrait ? this._layout(st).bottom : 410; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    const kMax = L.P ? 2 : 3;
    const pr = powersRuler({ rect: { x: 0, y: L.rulerY - 60, w: L.W, h: 120 }, at: 0.5, base: 10, kMin: -4, kMax,
      zoneW: L.P ? 66 : 96, zoneGap: L.P ? 28 : 50, pad: L.P ? 30 : 34, steps: false, labelSize: L.lsize });
    pr.ticks = pr.ticks.map((t) => ({ ...t, label: null }));
    // The box shows only once the slide names it (beat 2); its place is kept from the start.
    const box = s >= 2;
    const base = logRuler(box ? pr : { ...pr, zone: null }, { steps: false, zoneText: 'no place', zoneSub: '0 and negatives', narr: { zone: 'noplace' } });
    let svg = '', over = '';
    const boxPop = box && fresh === 2;
    svg += boxPop ? `<g class="sv-pop" style="--d:1.0s">${base.svg}</g>` : base.svg;
    over += base.over;

    // Labels: 1 and the right side always; 0.1, 0.01 lit on beat 0; step -4 is named by its marker chip; step -3 never.
    const shown = [0, 1, 2, 3, -1, -2].filter((k) => k <= kMax);
    for (const k of shown) {
      const x = pr.x(k), low = L.P && Math.abs(k) % 2 === 1;
      const by = pr.y + 22 + L.lsize * 0.8 + (low ? 30 : 0);
      const id = k === -1 ? 'left1' : k === -2 ? 'left2' : k === -4 ? 'step-4' : null;
      const lit = k === -1 || k === -2;
      const d = fresh === 0 && k === -1 ? 0.9 : fresh === 0 && k === -2 ? 1.7 : fresh === 1 && k === -4 ? 2.0 : null;
      let g = '';
      if (low) g += `<line x1="${x}" y1="${pr.y + 14}" x2="${x}" y2="${by - L.lsize - 2}" style="stroke:var(--sim-label-muted);stroke-width:2;opacity:0.6"/>`;
      if (lit) {
        const w = VAL[k].length * L.lsize * 0.6 + 18;
        g += `<rect x="${(x - w / 2).toFixed(1)}" y="${(by - L.lsize - 3).toFixed(1)}" width="${w.toFixed(1)}" height="${L.lsize + 12}" rx="9" style="fill:color-mix(in oklab, var(--sim-accent) 22%, transparent);stroke:var(--sim-accent);stroke-width:2.5"/>`;
      }
      g += `<text x="${x}" y="${by}" text-anchor="middle" style="fill:var(--sim-label);font-size:${L.lsize}px;font-weight:700">${esc(VAL[k])}</text>`;
      svg += `<g${id ? ` data-narr="${id}"` : ''}${d != null ? ` class="sv-pop" style="--d:${d}s"` : ''}>${g}</g>`;
    }

    // The step row (every step numbered; the slide reads steps -1, -2, -4 aloud).
    for (let k = -4; k <= kMax; k++) {
      svg += `<text x="${pr.x(k)}" y="${L.rowY}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:17px;font-weight:700">${k < 0 ? MINUS + -k : k}</text>`;
    }

    // One step left divides by 10: two arcs, the second higher so the chips clear.
    const a1 = hopSvg(pr, 0, -1, { tone: 'accent', text: 'divide by 10', lift: 30, draw: fresh === 0 });
    const a2 = hopSvg(pr, -1, -2, { tone: 'accent', text: 'divide by 10', lift: L.P ? 84 : 62, draw: fresh === 0 });
    const delay2 = fresh === 0 ? ` class="sv-pop" style="--d:0.9s"` : '';
    svg += `<g data-narr="left1">${a1.svg}</g><g data-narr="left2"${delay2}>${a2.svg}</g>`;
    over += tagFirst(a1.over, 'left1') + tagFirst(a2.over, 'left2');

    if (s >= 1) {
      const wl = workingLines(L.lx, L.linesY, L.lw, L.P ? LINES_P : LINES, { size: L.size, fresh: fresh === 1 ? 0 : null, narr: LINE_IDS });
      over += wl.over;
      const m = powerMarkerSvg(pr, 0.0001, { text: '0.0001', tone: 'accent', lift: L.P ? 104 : 46, pop: fresh === 1 ? 1.8 : undefined });
      svg += `<g data-narr="step-4">${m.svg}</g>`;
      over += tagFirst(m.over, 'step-4');
    }

    if (s >= 2) {
      // The bracket under steps -4..-1, below the step row, its words on two lines.
      const xa = pr.x(-4) - 14, xb = pr.x(-1) + 14, y = L.rowY + 12, pop = fresh === 2 ? ' class="sv-pop" style="--d:0.2s"' : '';
      svg += `<g data-narr="leftside"${pop}><path d="M${xa} ${y - 8}Q${xa} ${y} ${xa + 10} ${y}L${xb - 10} ${y}Q${xb} ${y} ${xb} ${y - 8}" style="fill:none;stroke:var(--sim-accent);stroke-width:4;stroke-linecap:round"/></g>`;
      const cx = Math.max(L.P ? 170 : 0, (xa + xb) / 2);
      const pc = fresh === 2 ? ' sv-pop' : '';
      over += `<div class="lss-brk lss-brk--lead${pc}" data-narr="leftside" style="left:${cx.toFixed(1)}px;top:${y + 6}px;--d:0.35s">smaller than 1:</div>`
        + `<div class="lss-brk${pc}" data-narr="leftside" style="left:${cx.toFixed(1)}px;top:${y + 27}px;--d:0.35s">negative steps, positive numbers</div>`;
    }
    return { svg, over };
  }
}
