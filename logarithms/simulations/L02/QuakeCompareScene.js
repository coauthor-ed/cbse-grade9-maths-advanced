/**
 * QuakeCompareScene - L02 blk-l02-s02 (explain, 3 beats). Two seismograph strips, magnitude 5 above and magnitude 7
 * below; the height of each trace is its amplitude.
 * Beat 0: the magnitude 5 trace draws, small, with its amplitude arrow and "10^5 x a fixed small shaking" (trace5);
 * then the magnitude 7 trace draws, 100 times taller: it runs off its strip, clipped, with a "x100 taller" mark and
 * "10^7 x a fixed small shaking" (trace7).
 * Beat 1: a bracket between the two traces: "2 steps", one x10 for each step (gap).
 * Beat 2: the chip "x100 = 10^2" and the line "log 100 = 2" (chip).
 * Owner of the strips: QuakeCompareScene-setup and QuakeCompareScene-explore import the helpers below
 * (qcStrip, qcPen, qcTrace, qcSide, QC_CSS); helper names are lower case so the loader still picks this class.
 * Words: amplitude, shaking, stronger. No frame loop (CSS draw-on). Colours are tokens only. ASCII only.
 */
import { SvgScene, chip, fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { na, tagTop } from 'simulations/base/kit/SimNarration.js';
import { LOG_CAST_CSS, logHtml } from '../shared/LogCast.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const NPTS = 240;
const CYCLES = 15;
export const QC_TONE = { small: 4, big: 1 };
const TIMES = '\u00d7';

/** Seismogram envelope over u in 0..1: quiet, sharp onset at 0.15, peak at 0.25, slow decay. */
function envelope(u) {
  if (u < 0.15) return 0.05;
  if (u < 0.25) return 0.05 + 0.95 * ((u - 0.15) / 0.1);
  return Math.exp(-(u - 0.25) * 3.0);
}

/** A trace from x0 to x1 about baseline yc, peak amp px, clamped to +-lim (a big quake runs off the strip). */
export function qcTrace(x0, x1, yc, amp, lim) {
  let d = '';
  let clipped = false;
  for (let i = 0; i < NPTS; i++) {
    const u = i / (NPTS - 1), x = x0 + u * (x1 - x0);
    let v = amp * envelope(u) * Math.sin(2 * Math.PI * CYCLES * u);
    if (Math.abs(v) > lim) { v = Math.sign(v) * lim; clipped = true; }
    d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(yc - v).toFixed(1)}`;
  }
  return { d, clipped, peakX: x0 + 0.25 * (x1 - x0) };
}

/** The paper strip: rim, 1 cm grid, dashed baseline. r = { x, y, w, h }. */
export function qcStrip(r, narr) {
  let svg = `<g${na(narr)}><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="10" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2.5')}/>`;
  for (let x = r.x + 30; x < r.x + r.w - 4; x += 30) svg += `<line x1="${x}" y1="${r.y + 3}" x2="${x}" y2="${r.y + r.h - 3}" ${stroke('var(--sim-track)', 1.5)}/>`;
  svg += `<line x1="${r.x + 6}" y1="${r.y + r.h / 2}" x2="${r.x + r.w - 6}" y2="${r.y + r.h / 2}" ${stroke('var(--sim-label-muted)', 1.5, 'stroke-dasharray:4 7')}/></g>`;
  return svg;
}

/** A pen resting on the baseline at the strip's left end (setup: nothing drawn yet). */
export function qcPen(r) {
  const x = r.x + 26, yc = r.y + r.h / 2;
  return `<rect x="${x - 4}" y="${r.y + 6}" width="8" height="${r.h / 2 - 12}" rx="4" ${fill('var(--sim-track)')}/>`
    + `<rect x="${x - 15}" y="${yc - 34}" width="30" height="20" rx="6" ${fill('var(--sim-label-muted)', 'stroke:var(--sim-label);stroke-width:2')}/>`
    + `<path d="M${x - 6} ${yc - 14}L${x} ${yc - 3}L${x + 6} ${yc - 14}Z" ${fill('var(--sim-label)')}/>`
    + `<circle cx="${x}" cy="${yc}" r="4" ${fill('var(--sim-label)')}/>`;
}

/** The trace path as svg; draw: animate it on (o.dur, o.delay seconds), else drawn. */
export function qcPath(T, tone, o = {}) {
  const anim = o.draw ? ` class="sv-draw" pathLength="1"` : '';
  const st = o.draw ? `--len:1;--dur:${o.dur ?? 1.2}s;--d:${o.delay ?? 0}s;` : '';
  return `<path${na(o.narr)}${anim} d="${T.d}" style="${st}fill:none;stroke:var(--sim-series-${tone});stroke-width:2.5;stroke-linejoin:round"/>`;
}

/** "10^k x a fixed small shaking", as overlay HTML at (x, y), left aligned (y = the line's middle). */
export function qcSide(k, x, y, o = {}) {
  const cls = o.pop ? ' sv-pop' : '';
  return `<span${na(o.narr)} class="qc-side${cls}" style="left:${x}px;top:${y}px${o.pop ? `;--d:${o.pop}s` : ''}">10<sup>${k}</sup> ${TIMES} ${o.short ? 'the fixed shaking' : 'a fixed small shaking'}</span>`;
}

export const QC_CSS = LOG_CAST_CSS + `
.sv-stage .sv-chip:not(.sv-chip--big) { font-size: 18px; }
.sv-stage .sv-chip--big { font-size: 24px; }
.qc-side { position: absolute; transform: translateY(-50%); white-space: nowrap; font: 700 19px var(--sim-font); color: var(--sim-label-muted); }
.qc-side sup { font-size: 17px; line-height: 0; vertical-align: 0.45em; }
.qc-up { position: absolute; transform: translate(-50%, -50%); width: 0; height: 0; }
`;

export class QuakeCompareScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 860;
  static HEIGHT = 434;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 604;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'Two seismograph strips. The magnitude 5 quake draws a small wavy trace; its height, the amplitude, is 10 to the power 5 times a fixed small shaking. The magnitude 7 quake draws a trace 100 times taller, 10 to the power 7 times the fixed shaking, which runs off its strip. A bracket between them counts 2 steps, times 10 and times 10. A chip reads times 100 equals 10 squared, and log 100 equals 2.';

  css() { return QC_CSS; }

  stageHeight(st) { return st.portrait ? 580 : 410; }

  _geo(st) {
    const P = st.portrait, W = st.W;
    if (P) {
      const x = 10, w = W - 120;
      return { P, W, s5: { x, y: 70, w, h: 120 }, s7: { x, y: 284, w, h: 140 }, h5: 24, h7: 238, side5: 52, side7: 266, sideX: x + 2,
        colX: W - 58, rowY: 476 };
    }
    const x = 20, w = 580;
    return { P, W, s5: { x, y: 46, w, h: 100 }, s7: { x, y: 214, w, h: 128 }, h5: 24, h7: 188, sideX: 172, side5: 24, side7: 188,
      colX: 700, rowY: null };
  }

  testState() { return { stage: this.stepIndex, ratio: 100, steps: this.stepIndex >= 1 ? 2 : 0, chip: this.stepIndex >= 2 ? 'x100 = 10^2' : null }; }

  paint(st) {
    const G = this._geo(st), s = this.stepIndex, fresh = this.arrivalStep();
    const { s5, s7 } = G;
    const y5 = s5.y + s5.h / 2, y7 = s7.y + s7.h / 2;
    const T5 = qcTrace(s5.x + 10, s5.x + s5.w - 10, y5, 12, s5.h / 2 - 4);
    const T7 = qcTrace(s7.x + 10, s7.x + s7.w - 10, y7, 1200, s7.h / 2 - 4);
    const a0 = fresh === 0;
    let svg = qcStrip(s5) + qcStrip(s7);
    svg += qcPath(T5, QC_TONE.small, { draw: a0, dur: 1.1, delay: 0.2, narr: 'trace5' });
    svg += qcPath(T7, QC_TONE.big, { draw: a0, dur: 1.1, delay: 1.5, narr: 'trace7' });
    let over = '';
    over += `${tagTop(chip('magnitude 5', s5.x, G.h5, { tone: QC_TONE.small, align: 'left' }), 'trace5')}`;
    over += `${tagTop(chip('magnitude 7', s7.x, G.h7, { tone: QC_TONE.big, align: 'left' }), 'trace7')}`;
    over += qcSide(5, G.sideX, G.side5, { narr: 'trace5', short: G.P }) + qcSide(7, G.sideX, G.side7, { narr: 'trace7', short: G.P, pop: a0 ? 1.4 : 0 });

    // The amplitude arrow on the small trace: baseline to peak, with its word.
    const ax = T5.peakX + 7, top = y5 - 12;
    svg += `<g${na('trace5')}${a0 ? ' class="sv-pop" style="--d:1.2s"' : ''}><path d="M${ax} ${y5}V${top}M${ax - 5} ${top + 6}L${ax} ${top}L${ax + 5} ${top + 6}" ${stroke('var(--sim-label)', 2.5)}/></g>`;
    over += `${tagTop(chip('amplitude', ax + 16, y5 - 30, { tone: 'plain', align: 'left', cls: a0 ? 'sv-pop' : '', delay: a0 ? 1.2 : undefined }), 'trace5')}`;

    // The big trace leaves its strip: arrows up off the top edge and the "x100 taller" mark.
    let ups = '';
    for (const u of G.P ? [0.5, 0.58, 0.66] : [0.62, 0.67, 0.72]) {
      const x = s7.x + 10 + u * (s7.w - 20);
      ups += `<path d="M${x} ${s7.y + 2}V${s7.y - 11}M${x - 6} ${s7.y - 5}L${x} ${s7.y - 11}L${x + 6} ${s7.y - 5}" ${stroke(`var(--sim-series-${QC_TONE.big})`, 3)}/>`;
    }
    svg += `<g${na('trace7')}${a0 ? ' class="sv-pop" style="--d:2.4s"' : ''}>${ups}</g>`;
    const tx = G.P ? s7.x + s7.w : s7.x + s7.w;
    over += `${tagTop(chip(`${TIMES}100 taller`, tx, G.P ? s7.y + s7.h + 18 : G.h7, { tone: QC_TONE.big, align: 'right', cls: a0 ? 'sv-pop' : '', delay: a0 ? 2.5 : undefined }), 'trace7')}`;

    if (s >= 1) {
      // The gap: a bracket from the small trace's baseline to the big one's, one x10 per step.
      const bx = s5.x + s5.w + 14, f1 = fresh === 1;
      const mid = (y5 + y7) / 2;
      svg += `<g${na('gap')}${f1 ? ' class="sv-pop" style="--d:0.1s"' : ''}><path d="M${bx - 10} ${y5}H${bx}V${y7}H${bx - 10}M${bx} ${mid}H${bx + 8}" ${stroke('var(--sim-accent)', 4)}/>`
        + `<circle cx="${bx}" cy="${mid}" r="5" ${fill('var(--sim-accent)')}/></g>`;
      const cx = G.colX;
      over += tagTop(chip(`${TIMES}10`, cx, (y5 + mid) / 2, { tone: 'accent', cls: f1 ? 'sv-pop' : '', delay: f1 ? 0.35 : undefined })
        + chip('2 steps', cx, mid, { tone: 'plain', size: G.P ? undefined : 'big', cls: f1 ? 'sv-pop' : '', delay: f1 ? 0.2 : undefined })
        + chip(`${TIMES}10`, cx, (mid + y7) / 2, { tone: 'accent', cls: f1 ? 'sv-pop' : '', delay: f1 ? 0.55 : undefined }), 'gap');
    }
    if (s >= 2) {
      const f2 = fresh === 2;
      const c1 = chip(logHtml('*100 = 10^2'), G.P ? G.W / 2 : G.colX + 30, G.P ? G.rowY + 24 : 352, { tone: 'accent', size: 'big', math: true, cls: f2 ? 'sv-pop' : '', delay: f2 ? 0.1 : undefined });
      const c2 = chip(logHtml('log 100 = 2'), G.P ? G.W / 2 : G.colX + 30, G.P ? G.rowY + 76 : 392, { tone: 'plain', math: true, cls: f2 ? 'sv-pop' : '', delay: f2 ? 0.45 : undefined });
      over += tagTop(c1 + c2, 'chip');
    }
    return { svg, over };
  }
}
