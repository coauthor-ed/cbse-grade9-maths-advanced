/**
 * QuakeCompareScene-explore - L02 blk-l02-s03 (2 beats). Compare a magnitude 6 quake with a magnitude 2 quake.
 * Beat 0: two strips set to 6 (above) and 2 (below), their sliders parked; the bigger trace runs off its strip.
 * Three working lines write in: 10^6/10^2 = 10^(6-2) (to divide powers of 10, subtract the powers) (line1),
 * = 10^4 (line2), = 10000 (line3).
 * Beat 1: a bracket between the traces, "6 - 2 = 4 steps" (gap), and the chip "x10,000" (chip). The sliders go
 * live: each is a row of notches 1..9 beside its strip's label (drag or tap). For any pair the lines, the bracket
 * and the chip follow the same rule, bigger over smaller: 10^gap (Indian grouping on the chip).
 * Strips and helpers come from QuakeCompareScene.js. No frame loop. Colours are tokens only. ASCII only.
 */
import { SvgScene, chip, fill, stroke, cushionCircle } from 'simulations/base/kit/SimSvg.js';
import { fmtNum } from 'simulations/base/kit/SimText.js';
import { na, tagTop } from 'simulations/base/kit/SimNarration.js';
import { workingLines } from '../shared/LogCast.js';
import { qcStrip, qcTrace, qcPath, QC_CSS, QC_TONE } from './QuakeCompareScene.js';

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);
const LINE_IDS = ['line1', 'line2', 'line3'];
const TIMES = '\u00d7';
const MINUS = '\u2212';
const SMALL = 8;   // peak of the smaller trace, px

const CSS = QC_CSS + `
.sv-stage .qe-knob { font: 800 18px var(--sim-font-display, var(--sim-font)); }
.sv-stage .qe-grab { cursor: grab; touch-action: none; }
`;

export class QuakeCompareSceneExplore extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static WIDTH = 860;
  static HEIGHT = 424;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 524;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'Two seismograph strips, magnitude 6 above and magnitude 2 below; the magnitude 6 trace runs off its strip. Working lines: 10 to the 6 over 10 to the 2 equals 10 to the power 6 minus 2, to divide powers of 10 subtract the powers; equals 10 to the 4; equals 10000. A bracket shows 6 minus 2 equals 4 steps and a chip reads times 10,000. Each strip has a slider of magnitudes 1 to 9; for any pair the chip shows 10 to the power of the gap.';

  css() { return CSS; }

  async setup() {
    this.magA = 6;      // upper strip
    this.magB = 2;      // lower strip
    this.slide = null;  // 'a' | 'b' while a slider is held
    this.shownGap = 4;  // gap last painted (the chip pops when it changes)
    await super.setup();
  }

  enter(step) {
    this.slide = null;
    if (step === 0) { this.magA = 6; this.magB = 2; }
    this.shownGap = Math.abs(this.magA - this.magB);
  }

  stageHeight(st) { return st.portrait ? 500 : 400; }

  _geo(st) {
    const P = st.portrait, W = st.W;
    if (P) {
      const x = 10, w = W - 100;
      return { P, W, lines: { x: 6, y: 6, w: W - 12, size: 20, stack: true }, why: 'to divide, subtract the powers',
        sA: { x, y: 228, w, h: 80 }, sB: { x, y: 352, w, h: 80 }, hA: 206, hB: 330, track: { x0: 160, dx: (W - 186) / 8 }, ends: false,
        bx: x + w + 14, gapAt: { x: W * 0.28, y: 470 }, chipAt: { x: W * 0.74, y: 470 }, big: false };
    }
    const x = 16, w = 534;
    return { P, W, lines: { x: 16, y: 8, w: 660, size: 22, stack: false }, why: 'to divide powers of 10, subtract the powers',
      sA: { x, y: 178, w, h: 80 }, sB: { x, y: 304, w, h: 80 }, hA: 156, hB: 282, track: { x0: 196, dx: 30 }, ends: true,
      bx: x + w + 16, gapAt: { x: 590, y: null, left: true }, chipAt: { x: 590, y: null, left: true }, big: true };
  }

  _knobX(G, m) { return G.track.x0 + (m - 1) * G.track.dx; }

  _sliderHit(G, p) {
    const x0 = G.track.x0 - 18, x1 = G.track.x0 + 8 * G.track.dx + 18;
    if (p.x < x0 || p.x > x1) return null;
    if (Math.abs(p.y - G.hA) <= 22) return 'a';
    if (Math.abs(p.y - G.hB) <= 22) return 'b';
    return null;
  }

  _setFrom(G, which, px) {
    const m = Math.max(1, Math.min(9, Math.round((px - G.track.x0) / G.track.dx) + 1));
    if (which === 'a') this.magA = m; else this.magB = m;
  }

  pointerDown(p) {
    if (this.stepIndex < 1) return false;
    const G = this._geo(this.sv), which = this._sliderHit(G, p);
    if (!which) return false;
    this.slide = which;
    this._setFrom(G, which, p.x);
    this.repaint();
    return true;
  }

  pointerMove(p) {
    if (!this.slide) return false;
    const before = this.magA * 10 + this.magB;
    this._setFrom(this._geo(this.sv), this.slide, p.x);
    return this.magA * 10 + this.magB !== before;
  }

  pointerUp() { this.slide = null; }

  testState() {
    const gap = Math.abs(this.magA - this.magB);
    return { stage: this.stepIndex, a: this.magA, b: this.magB, gap, chip: this.stepIndex >= 1 ? `x${fmtNum(10 ** gap, { indian: true })}` : null };
  }

  /** The slider beside a strip's label: a track of 9 notches and a knob showing the magnitude. */
  _slider(G, y, m, live, tone) {
    const x0 = G.track.x0, x1 = x0 + 8 * G.track.dx, kx = this._knobX(G, m);
    let svg = `<g class="${live ? 'qe-grab' : ''}" style="${live ? '' : 'opacity:0.6'}">`
      + `<rect x="${x0 - 8}" y="${y - 5}" width="${x1 - x0 + 16}" height="10" rx="5" ${fill('var(--sim-track)')}/>`;
    for (let i = 0; i < 9; i++) svg += `<circle cx="${x0 + i * G.track.dx}" cy="${y}" r="3.5" ${fill('var(--sim-label-muted)')}/>`;
    if (live) svg += `<circle cx="${kx}" cy="${y}" r="21" class="sv-breathe" ${fill(`var(--sim-series-${tone})`, 'opacity:0.22')}/>`;
    svg += cushionCircle(kx, y, 15, `var(--sim-series-${tone})`)
      + `<text class="qe-knob" x="${kx}" y="${y + 6.5}" text-anchor="middle" style="fill:var(--sim-ink-on-${tone}, var(--sim-bg-deep))">${m}</text></g>`;
    if (G.ends) {
      svg += `<text x="${x0 - 24}" y="${y + 6}" text-anchor="middle" style="font-size:17px;fill:var(--sim-label-muted)">1</text>`
        + `<text x="${x1 + 24}" y="${y + 6}" text-anchor="middle" style="font-size:17px;fill:var(--sim-label-muted)">9</text>`;
    }
    return svg;
  }

  paint(st) {
    const G = this._geo(st), s = this.stepIndex, fresh = this.arrivalStep();
    const a = this.magA, b = this.magB, hi = Math.max(a, b), lo = Math.min(a, b), gap = hi - lo, value = 10 ** gap;
    const valTxt = value < 1e5 ? String(value) : fmtNum(value, { indian: true });

    // Working lines: bigger over smaller, one move a line.
    const lines = [
      { math: `10^${hi}/10^${lo} = 10^{${hi}-${lo}}`, why: G.why },
      { math: `= 10^${gap}` },
      { math: `= ${valTxt}` },
    ];
    const wl = workingLines(G.lines.x, G.lines.y, G.lines.w, lines, { size: G.lines.size, stack: G.lines.stack, narr: LINE_IDS, fresh: fresh === 0 ? 0 : null });

    // Strips and traces: the smaller quake's trace is small, the bigger one 10^gap times taller (clipped).
    const { sA, sB } = G;
    const yA = sA.y + sA.h / 2, yB = sB.y + sB.h / 2;
    const ampA = a >= b ? SMALL * 10 ** (a - b) : SMALL, ampB = b >= a ? SMALL * 10 ** (b - a) : SMALL;
    const tA = a >= b && gap > 0 ? QC_TONE.big : QC_TONE.small, tB = b > a ? QC_TONE.big : QC_TONE.small;
    const TA = qcTrace(sA.x + 10, sA.x + sA.w - 10, yA, ampA, sA.h / 2 - 4);
    const TB = qcTrace(sB.x + 10, sB.x + sB.w - 10, yB, ampB, sB.h / 2 - 4);
    let svg = qcStrip(sA) + qcStrip(sB) + qcPath(TA, tA) + qcPath(TB, tB);
    const live = s >= 1;
    svg += this._slider(G, G.hA, a, live, tA) + this._slider(G, G.hB, b, live, tB);
    let over = wl.over;
    over += chip(`magnitude ${a}`, sA.x, G.hA, { tone: tA, align: 'left' }) + chip(`magnitude ${b}`, sB.x, G.hB, { tone: tB, align: 'left' });

    if (s >= 1) {
      const f1 = fresh === 1, pop = f1 || gap !== this.shownGap;
      const bx = G.bx, mid = (yA + yB) / 2;
      svg += `<g${na('gap')}${f1 ? ' class="sv-pop" style="--d:0.1s"' : ''}><path d="M${bx - 10} ${yA}H${bx}V${yB}H${bx - 10}M${bx} ${mid}H${bx + 8}" ${stroke('var(--sim-accent)', 4)}/>`
        + `<circle cx="${bx}" cy="${mid}" r="5" ${fill('var(--sim-accent)')}/></g>`;
      const gapTxt = `${hi} ${MINUS} ${lo} = ${gap} step${gap === 1 ? '' : 's'}`;
      const chipTxt = `${TIMES}${fmtNum(value, { indian: true })}`;
      const gp = G.P ? G.gapAt : { x: bx + 16, y: mid - 26 };
      const cp = G.P ? G.chipAt : { x: bx + 16, y: mid + 26 };
      over += `${tagTop(chip(gapTxt, gp.x, gp.y, { tone: 'plain', align: G.P ? undefined : 'left', cls: f1 ? 'sv-pop' : '', delay: f1 ? 0.2 : undefined }), 'gap')}`;
      over += `${tagTop(chip(chipTxt, cp.x, cp.y, { tone: 'accent', size: G.big ? 'big' : undefined, align: G.P ? undefined : 'left', cls: pop ? 'sv-pop' : '', delay: f1 ? 0.5 : undefined }), 'chip')}`;
      this.shownGap = gap;
    }
    return { svg, over };
  }
}
