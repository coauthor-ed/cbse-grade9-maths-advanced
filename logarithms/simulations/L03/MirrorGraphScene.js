/**
 * MirrorGraphScene - blk-l03-n02 (2 beats): the times-2 ruler plotted as points; y = 2^x and y = log_2 x are
 * mirror images in the line y = x. A square plot, -1 .. 9 on both axes at one scale (kit SimPlotSvg frame:
 * plotFrame, plotPanelSvg, toScreen), axes through the origin, flat grid paper.
 * Beat 0: y = 2^x through (0,1), (1,2), (2,4), (3,8): the step, then the number (exp); y = log_2 x through
 *         (1,0), (2,1), (4,2), (8,3): the number, then the step (log). Each curve has a card that lists its points.
 *         The log curve stays right of the y-axis: it leaves the plot at the bottom edge, never touching x = 0.
 * Beat 1: the dashed line y = x (mirror); the pair (3,8) and (8,3) joined by a dotted segment that crosses
 *         y = x at a right angle (pair).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { plotFrame, plotPanelSvg, toScreen } from 'simulations/base/kit/SimPlotSvg.js';

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);
const LO = -1, HI = 9;
const EXP_PTS = [[0, 1], [1, 2], [2, 4], [3, 8]];
const LOG_PTS = [[1, 0], [2, 1], [4, 2], [8, 3]];
const EXP_T = 1, LOG_T = 3;   // series tones
const col = (t) => `var(--sim-series-${t})`;
const f1 = (v) => v.toFixed(1);
const pt = (p) => `(${p[0]}, ${p[1]})`;

const CSS = `
.mg-card { position: absolute; padding: 8px 16px 10px; border-radius: 16px; background: var(--sim-bg-surface);
  border: 2.5px solid var(--c); box-shadow: 0 4px 0 color-mix(in oklab, var(--c) 45%, black); }
.mg-card h4 { margin: 0; font: 700 24px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap; }
.mg-card h4 .mg-key { display: inline-block; width: 26px; height: 6px; border-radius: 3px; background: var(--c); vertical-align: 6px; margin-right: 10px; }
.mg-card h4.mg-dash .mg-key { background: none; border-top: 4px dashed var(--c); height: 0; }
.mg-pts { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 4px; font: 700 20px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap; }
.mg-pts span { padding: 0 6px; border-radius: 8px; background: color-mix(in oklab, var(--c) 14%, transparent); }
.mg-pts .mg-on { background: color-mix(in oklab, var(--sim-accent) 26%, transparent); box-shadow: inset 0 0 0 2px var(--sim-accent); }
.mg-sub { display: block; margin-top: 4px; font: 800 17px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.mg-lab { position: absolute; transform: translate(-50%, -50%); white-space: nowrap; font: 700 22px var(--sim-font-display, var(--sim-font)); color: var(--c);
  padding: 0 6px; border-radius: 8px; background: color-mix(in oklab, var(--sim-bg-surface) 80%, transparent); }
.mg-lab sub, .mg-card sub { font-size: max(17px, 0.7em); line-height: 0; vertical-align: -0.3em; }
.mg-lab sup, .mg-card sup { font-size: max(17px, 0.7em); line-height: 0; vertical-align: 0.5em; }
.mg-tag { position: absolute; transform: translate(-50%, -50%); white-space: nowrap; padding: 1px 9px; border-radius: 999px; font: 700 19px var(--sim-font-display, var(--sim-font));
  color: var(--sim-label); background: var(--sim-bg-surface); border: 2.5px solid var(--sim-accent); box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-accent) 55%, black); }
.sv-stage .mg-in { animation: mg-in 0.45s ease both; animation-delay: var(--d, 0s); }
@keyframes mg-in { from { opacity: 0; translate: 0 6px; } to { opacity: 1; translate: 0 0; } }
@media (prefers-reduced-motion: reduce) { .sv-stage .mg-in { animation: none; } }
`;

export class MirrorGraphScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static WIDTH = 800;
  static HEIGHT = 404;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 664;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'A square graph from minus 1 to 9 on both axes. The curve y equals 2 to the x passes through (0, 1), (1, 2), (2, 4) and (3, 8): the step, then the number. '
    + 'The curve y equals log base 2 of x passes through (1, 0), (2, 1), (4, 2) and (8, 3): the number, then the step; it stays right of the y-axis. '
    + 'Then the dashed line y equals x appears, and the points (3, 8) and (8, 3) are joined by a dotted segment that crosses y equals x at a right angle: the two curves are mirror images in that line.';

  css() { return CSS; }

  stageHeight(st) { return st.portrait ? 664 : 404; }

  testState() { return { stage: this.stepIndex, exp: EXP_PTS, log: LOG_PTS, mirror: this.stepIndex >= 1, pair: this.stepIndex >= 1 ? [[3, 8], [8, 3]] : null }; }

  /** The square plot: side S, top-left (x0, y0). chartFrame reserves 54 left, 18 right, 18 top, 38 bottom. */
  _frame(st) {
    const P = st.portrait;
    const x0 = P ? 26 : 22, S = P ? Math.min(330, st.W - x0 - 18) : 368, y0 = P ? 12 : 16;
    const rect = { x: x0 - 54, y: y0 - 18, w: S + 72, h: S + 56 };
    const ticks = Array.from({ length: HI - LO + 1 }, (_, i) => LO + i);
    const f = plotFrame(rect, { x: { min: LO, max: HI, ticks }, y: { min: LO, max: HI, ticks } });
    return { P, S, x0, y0, f };
  }

  paint(st) {
    const { P, S, x0, y0, f } = this._frame(st), s = this.stepIndex, fresh = this.arrivalStep();
    const X = f.px, Y = f.py, u = S / (HI - LO);
    let svg = '', over = '';

    // Paper: the plot panel and a flat grid, one line per unit.
    svg += plotPanelSvg({ rect: { x: x0 - 8, y: y0 - 8, w: S + 16, h: S + 16 } });
    let grid = '';
    for (let v = LO; v <= HI; v++) grid += `M${f1(X(v))} ${f1(y0)}V${f1(y0 + S)}M${f1(x0)} ${f1(Y(v))}H${f1(x0 + S)}`;
    svg += `<path d="${grid}" style="fill:none;stroke:color-mix(in oklab, var(--sim-label) 13%, transparent);stroke-width:1.5"/>`;
    // Axes through the origin, arrowheads at 9, numbers 1 .. 8 (every unit), the letters x and y.
    const ox = X(0), oy = Y(0), ax = 'var(--sim-label)';
    svg += `<path d="M${f1(x0)} ${f1(oy)}H${f1(x0 + S - 2)}M${f1(ox)} ${f1(y0 + S)}V${f1(y0 + 2)}" style="fill:none;stroke:${ax};stroke-width:3;stroke-linecap:round"/>`
      + `<path d="M${f1(x0 + S + 4)} ${f1(oy)}l-13 -7v14z M${f1(ox)} ${f1(y0 - 4)}l-7 13h14z" style="fill:${ax}"/>`;
    let nums = '';
    for (let v = 1; v <= 8; v++) {
      nums += `<text x="${f1(X(v))}" y="${f1(oy + 22)}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:18px">${v}</text>`
        + `<text x="${f1(ox - 9)}" y="${f1(Y(v) + 6)}" text-anchor="end" style="fill:var(--sim-label-muted);font-size:18px">${v}</text>`;
    }
    nums += `<text x="${f1(ox - 9)}" y="${f1(oy + 22)}" text-anchor="end" style="fill:var(--sim-label-muted);font-size:18px">0</text>`
      + `<text x="${f1(x0 + S - 6)}" y="${f1(oy - 12)}" text-anchor="middle" style="fill:${ax};font-size:20px;font-style:italic">x</text>`
      + `<text x="${f1(ox + 16)}" y="${f1(y0 + 14)}" text-anchor="middle" style="fill:${ax};font-size:20px;font-style:italic">y</text>`;
    svg += nums;

    // The two curves, sampled inside the plot: y = 2^x for x in -1 .. log2 9; y = log2 x for x in 1/2 .. 9.
    const expData = [], logData = [];
    for (let i = 0; i <= 60; i++) { const x = LO + (Math.log2(HI) - LO) * (i / 60); expData.push([x, 2 ** x]); }
    for (let i = 0; i <= 60; i++) { const x = 0.5 * (HI / 0.5) ** (i / 60); logData.push([x, Math.log2(x)]); }
    const path = (data) => toScreen(f, data).map((q, i) => `${i ? 'L' : 'M'}${f1(q[0])} ${f1(q[1])}`).join('');
    const a0 = fresh === 0;
    const curve = (data, t, d) => {
      const c = col(t), dd = path(data), a = a0 ? ' pathLength="1" class="sv-draw"' : '', v = a0 ? `--len:1;--dur:1.1s;--d:${d}s;` : '';
      return `<path d="${dd}" transform="translate(0 3)"${a} style="${v}fill:none;stroke:color-mix(in oklab, ${c} 55%, black);stroke-width:6;stroke-linecap:round;opacity:0.5"/>`
        + `<path d="${dd}"${a} style="${v}fill:none;stroke:${c};stroke-width:6;stroke-linecap:round;stroke-linejoin:round"/>`;
    };
    const dots = (pts, t, d) => pts.map((p, i) => `<g${a0 ? ` class="sv-pop" style="--d:${(d + 0.15 * i).toFixed(2)}s"` : ''}>`
      + `<circle cx="${f1(X(p[0]))}" cy="${f1(Y(p[1]))}" r="8" style="fill:${col(t)};stroke:var(--sim-bg-surface);stroke-width:3"/></g>`).join('');
    // Beat 1: the mirror line under the curves.
    if (s >= 1) {
      const a1 = fresh === 1;
      svg += `<g data-narr="mirror"${a1 ? ' class="mg-in" style="--d:0.2s"' : ''}><path d="M${f1(X(LO))} ${f1(Y(LO))}L${f1(X(HI))} ${f1(Y(HI))}" `
        + 'style="fill:none;stroke:var(--sim-label);stroke-width:3.5;stroke-dasharray:12 9;stroke-linecap:round"/></g>';
    }
    svg += `<g data-narr="exp">${curve(expData, EXP_T, 0.2)}${dots(EXP_PTS, EXP_T, 0.9)}</g>`
      + `<g data-narr="log">${curve(logData, LOG_T, 1.4)}${dots(LOG_PTS, LOG_T, 2.1)}</g>`;
    // Curve labels on the paper.
    const inA = (d) => (a0 ? ` mg-in" style="--d:${d}s;` : '" style="');
    over += `<span data-narr="exp" class="mg-lab${inA(1.2)}--c:${col(EXP_T)};left:${f1(X(1.25))}px;top:${f1(Y(6.6))}px">y = 2<sup>x</sup></span>`
      + `<span data-narr="log" class="mg-lab${inA(2.4)}--c:${col(LOG_T)};left:${f1(X(6.6))}px;top:${f1(Y(1.35))}px">y = log<sub>2</sub> x</span>`;

    if (s >= 1) {
      const a1 = fresh === 1, A = [X(3), Y(8)], Bp = [X(8), Y(3)], M = [X(5.5), Y(5.5)];
      const k = 12 / Math.SQRT2;   // the right-angle mark at the crossing, legs along y = x and along the segment
      const sq = `M${f1(M[0] - k)} ${f1(M[1] - k)}L${f1(M[0])} ${f1(M[1] - 2 * k)}L${f1(M[0] + k)} ${f1(M[1] - k)}`;
      svg += `<g data-narr="pair"${a1 ? ' class="mg-in" style="--d:1.0s"' : ''}>`
        + `<path d="M${f1(A[0])} ${f1(A[1])}L${f1(Bp[0])} ${f1(Bp[1])}" style="fill:none;stroke:var(--sim-accent);stroke-width:3.5;stroke-dasharray:2 8;stroke-linecap:round"/>`
        + `<path d="${sq}" style="fill:none;stroke:var(--sim-accent);stroke-width:2.5"/>`
        + `<circle cx="${f1(A[0])}" cy="${f1(A[1])}" r="14" style="fill:none;stroke:var(--sim-accent);stroke-width:3"/>`
        + `<circle cx="${f1(Bp[0])}" cy="${f1(Bp[1])}" r="14" style="fill:none;stroke:var(--sim-accent);stroke-width:3"/></g>`;
      const d = a1 ? ' mg-in' : '';
      over += `<span data-narr="pair" class="mg-tag${d}" style="left:${f1(A[0] + 50)}px;top:${f1(A[1])}px;--d:1.2s">(3, 8)</span>`
        + `<span data-narr="pair" class="mg-tag${d}" style="left:${f1(Bp[0] - 4)}px;top:${f1(Bp[1] - 36)}px;--d:1.2s">(8, 3)</span>`
        + `<span data-narr="mirror" class="mg-lab${d}" style="--c:var(--sim-label);left:${f1(X(7.4))}px;top:${f1(Y(8.6))}px;--d:0.6s">y = x</span>`;
    }

    // The cards: each curve's points, in the ruler's words (beside the plot; phone: under it).
    const on = (p) => (s >= 1 && ((p[0] === 3 && p[1] === 8) || (p[0] === 8 && p[1] === 3)) ? ' class="mg-on"' : '');
    const card = (narr, t, head, pts, sub, x, y, w, d, dash) => `<div data-narr="${narr}" class="mg-card${a0 || (d != null && fresh === 1) ? ' mg-in' : ''}" style="--c:${t};left:${x}px;top:${y}px;width:${w}px;--d:${d ?? 0}s">`
      + `<h4${dash ? ' class="mg-dash"' : ''}><span class="mg-key"></span>${head}</h4>`
      + (pts ? `<div class="mg-pts">${pts.map((p) => `<span${on(p)}>${pt(p)}</span>`).join('')}</div>` : '')
      + `<span class="mg-sub">${sub}</span></div>`;
    const cx = P ? 14 : x0 + S + 34, cw = P ? st.W - 28 : st.W - (x0 + S + 34) - 16;
    const cy = P ? y0 + S + 22 : 18, gap = P ? 104 : 120;
    over += card('exp', col(EXP_T), 'y = 2<sup>x</sup>', EXP_PTS, 'the step, then the number', cx, cy, cw, a0 ? 0.5 : null)
      + card('log', col(LOG_T), 'y = log<sub>2</sub> x', LOG_PTS, 'the number, then the step', cx, cy + gap, cw, a0 ? 1.7 : null);
    if (s >= 1) over += card('mirror', 'var(--sim-label)', 'y = x', null, 'the mirror: swap the two numbers', cx, cy + 2 * gap, cw, 0.4, true);
    return { svg, over };
  }
}
