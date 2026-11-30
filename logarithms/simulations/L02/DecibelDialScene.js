/**
 * DecibelDialScene - blk-l02-s04 (3 beats). A speaker sends out a fan of 15 equally spaced arcs, one for each
 * 10 dB from 0 to 140 dB; a dial arm lights every arc up to its level. The quantity is intensity.
 * Beat 0: arm at the 0 arc, "the faintest sound you can hear" (faintest); arcs 1..3 lit as 3 steps and the chip
 * "1000 x as intense = 3 steps".
 * Beat 1: the arm sweeps to 30 dB (db30: the 30 arc and its label); card "1 bel = 10 dB, 3 bels = 30 dB".
 * Beat 2: the arm sweeps to 140 dB, "10^14 x the faintest" (db140); two bands only, the ones the text names:
 * 85 dB and above (band85) and 120 dB and above (band120). The dial is live in this beat only: drag the dot along
 * the arm (snaps to 10 dB).
 * Numbers sit only on the dB values the beats name. Timers only (no frame loop). Colours are tokens only. ASCII only.
 */
import { SvgScene, chip, fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { na, tagFirst } from 'simulations/base/kit/SimNarration.js';
import { LOG_CAST_CSS, logHtml } from '../shared/LogCast.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const ARCS = 15;                       // 0, 10, ..., 140 dB
const MAX_DB = 140;
const D2R = Math.PI / 180;
const ARC_TONE = 4;

/** "10^k x the faintest" for a level in dB (k = dB / 10). */
const timesHtml = (db) => (db === 0 ? 'the faintest sound' : logHtml(`10^{${db / 10}} * the faintest`));

const CSS = LOG_CAST_CSS + `
.sv-stage .sv-chip:not(.sv-chip--big) { font-size: 18px; }
.sv-stage .sv-chip--big { font-size: 24px; }
.dd-lab { position: absolute; transform: translate(-50%, -50%); white-space: nowrap; font: 800 18px var(--sim-font); color: var(--sim-label); }
.dd-lab--muted { color: var(--sim-label-muted); font-weight: 700; }
.dd-card { position: absolute; padding: 10px 16px 12px; border-radius: 16px; background: var(--sim-bg-surface);
  border: 2.5px solid color-mix(in oklab, var(--sim-label) 22%, transparent); box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-label) 14%, transparent); }
.dd-card__k { display: block; font: 800 17px var(--sim-font); letter-spacing: 0.06em; text-transform: uppercase; color: var(--sim-label-muted); margin-bottom: 4px; }
.dd-card__r { display: block; font: 600 22px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); line-height: 1.35; white-space: nowrap; }
.dd-band { position: absolute; display: flex; gap: 10px; align-items: flex-start; width: var(--w); font: 700 18px var(--sim-font); color: var(--sim-label); line-height: 1.25; }
.dd-band b { font-weight: 800; }
.dd-band i { flex: none; width: 22px; height: 22px; border-radius: 6px; margin-top: 1px; background: color-mix(in oklab, var(--c) 30%, transparent); border: 2.5px solid var(--c); }
`;

export class DecibelDialScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 860;
  static HEIGHT = 410;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 600;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'A speaker sends out a fan of 15 equally spaced arcs, one for each 10 decibels from 0 to 140 dB, and a dial arm lights the arcs up to its level. The first arc is the faintest sound you can hear. 1000 times as intense is 3 steps. One bel is 10 dB, so 3 bels is 30 dB. The top of the dial, 140 dB, is 10 to the power 14 times the faintest sound. Sounds of 85 dB and above can harm hearing over a long time; 120 dB and above hurts the ears.';

  constructor(container, config) {
    super(container, config);
    this._db = 0;
    this._sweepTo = null;
    this._dialHeld = false;
  }

  css() { return CSS; }

  enter(step) {
    this._sweepTo = null; this._dialHeld = false;
    this._db = step === 0 ? 0 : step === 1 ? 0 : 30;
    if (step === 1) this._sweep(30);
    if (step === 2) this._sweep(MAX_DB);
  }

  /** Scripted sweep: one 10 dB arc per tick; after() drops it on a step change. */
  _sweep(to) {
    this._sweepTo = to;
    const n = Math.max(1, Math.round(Math.abs(to - this._db) / 10));
    const dt = Math.min(0.32, Math.max(0.1, 1.3 / n));
    const tick = () => {
      if (this._sweepTo == null) return;
      if (this._db === this._sweepTo) { this._sweepTo = null; this.repaint(); return; }
      const dir = this._db < this._sweepTo ? 1 : -1;
      this._db += dir * 10;
      this.repaint();
      this.after(dt, tick);
    };
    this.after(0.35, tick);
  }

  busy() { return this._sweepTo != null || super.busy(); }

  testState() { return { stage: this.stepIndex, db: this._db, sweeping: this._sweepTo != null, live: this.stepIndex === 2 }; }

  stageHeight(st) { return st.portrait ? 576 : 410; }

  /** Fan geometry. */
  geo(st) {
    const P = !!st.portrait;
    const ox = P ? 52 : 80, oy = P ? 200 : 214;
    const rMax = P ? 272 : 430, th = (P ? 25 : 22) * D2R, r0 = P ? 34 : 40;
    const dr = (rMax - r0) / (ARCS - 1);
    return { P, ox, oy, rMax, th, r0, dr, r: (db) => r0 + (db / 10) * dr, colX: P ? 16 : 528, colW: P ? st.W - 32 : st.W - 528 - 16, colY: P ? 392 : 0 };
  }

  /** The arc of radius r as a path (top to bottom). */
  _arcD(g, r) {
    const c = Math.cos(g.th), s = Math.sin(g.th);
    return `M${(g.ox + r * c).toFixed(1)} ${(g.oy - r * s).toFixed(1)} A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(g.ox + r * c).toFixed(1)} ${(g.oy + r * s).toFixed(1)}`;
  }

  /** An annular band from dB a to dB b, as a filled path. */
  _bandD(g, a, b) {
    const c = Math.cos(g.th + 0.03), s = Math.sin(g.th + 0.03), r1 = g.r(a), r2 = g.r(b) + 8;
    const P = (r, sy) => `${(g.ox + r * c).toFixed(1)} ${(g.oy + sy * r * s).toFixed(1)}`;
    return `M${P(r1, -1)} A${r1.toFixed(1)} ${r1.toFixed(1)} 0 0 1 ${P(r1, 1)} L${P(r2, 1)} A${r2.toFixed(1)} ${r2.toFixed(1)} 0 0 0 ${P(r2, -1)} Z`;
  }

  /** Where the label of the arc at db sits: just above the fan's top edge. */
  _labAt(g, db, out = 22) {
    const r = g.r(db), c = Math.cos(g.th), s = Math.sin(g.th);
    return { x: g.ox + r * c - s * out, y: g.oy - r * s - c * out };
  }

  pointerDown(p) {
    if (this.stepIndex !== 2 || this._sweepTo != null) return false;
    const g = this.geo(this.sv);
    if (Math.abs(p.y - g.oy) > 40 || p.x < g.ox - 20 || p.x > g.ox + g.rMax + 30) return false;
    this._dialHeld = true; this._fromX(p.x, g);
    return true;
  }
  pointerMove(p) { if (this._dialHeld) this._fromX(p.x, this.geo(this.sv)); return false; }
  pointerUp() { this._dialHeld = false; }
  _fromX(x, g) {
    const db = Math.max(0, Math.min(MAX_DB, Math.round(((x - g.ox - g.r0) / g.dr)) * 10));
    if (db !== this._db) { this._db = db; this.repaint(); }
  }

  paint(st) {
    const g = this.geo(st), s = this.stepIndex, fresh = this.arrivalStep(), db = this._db;
    const cos = Math.cos(g.th), sin = Math.sin(g.th);
    let svg = '', over = '';

    // bands (beat 2): 85 dB and above, 120 dB and above
    if (s === 2) {
      const pop = fresh === 2;
      svg += `<path data-narr="band85"${pop ? ' class="sv-pop" style="--d:1.6s"' : ''} d="${this._bandD(g, 85, 140)}" ${fill('color-mix(in oklab, var(--sim-warning) 22%, transparent)', 'stroke:var(--sim-warning);stroke-width:2.5')}/>`;
      svg += `<path data-narr="band120"${pop ? ' class="sv-pop" style="--d:1.9s"' : ''} d="${this._bandD(g, 120, 140)}" ${fill('color-mix(in oklab, var(--sim-bad) 26%, transparent)', 'stroke:var(--sim-bad);stroke-width:2.5')}/>`;
    }
    // speaker: box + cone, facing right
    const sx = g.ox;
    svg += `<rect x="${sx - 50}" y="${g.oy - 22}" width="24" height="44" rx="6" ${fill('var(--sim-shape-alt)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`;
    svg += `<path d="M${sx - 26} ${g.oy - 15} L${sx - 4} ${g.oy - 38} L${sx - 4} ${g.oy + 38} L${sx - 26} ${g.oy + 15} Z" ${fill('var(--sim-shape)', 'stroke:var(--sim-stroke);stroke-width:2;stroke-linejoin:round')}/>`;
    // the fan's edges
    svg += `<line x1="${g.ox}" y1="${g.oy}" x2="${(g.ox + g.rMax * cos).toFixed(1)}" y2="${(g.oy - g.rMax * sin).toFixed(1)}" ${stroke('var(--sim-label-muted)', 2, 'stroke-dasharray:6 6')}/>`;
    svg += `<line x1="${g.ox}" y1="${g.oy}" x2="${(g.ox + g.rMax * cos).toFixed(1)}" y2="${(g.oy + g.rMax * sin).toFixed(1)}" ${stroke('var(--sim-label-muted)', 2, 'stroke-dasharray:6 6')}/>`;
    // the arcs: lit up to the arm (beat 0: the faintest and the 3 steps above it)
    const litTo = s === 0 ? 30 : db;
    for (let i = 0; i < ARCS; i++) {
      const d = i * 10, lit = d <= litTo;
      const id = d === 0 ? 'faintest' : d === 30 ? 'db30' : d === 140 ? 'db140' : '';
      const col = d === 0 ? 'var(--sim-accent)' : lit ? `var(--sim-series-${ARC_TONE})` : 'var(--sim-track)';
      svg += `<path${na(id)} d="${this._arcD(g, g.r(d))}" ${stroke(col, lit ? 6 : 4)}/>`;
    }

    // labels on the named arcs
    const lab = (d, text, id, cls = '', out = 22) => { const p = this._labAt(g, d, out); return `<span${na(id)} class="dd-lab${cls}" style="left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px">${text}</span>`; };
    if (s === 0) {
      // the faintest sound: a leader from its arc up to the words
      const p = this._labAt(g, 0, 8), tx = g.P ? 150 : 210, ty = g.P ? 26 : 30;
      svg += `<path data-narr="faintest" d="M${p.x.toFixed(1)} ${p.y.toFixed(1)} L${(tx - 40).toFixed(1)} ${ty + 16}" ${stroke('var(--sim-accent)', 2.5)}/>`;
      over += tagFirst(chip('the faintest sound you can hear', tx, ty, { tone: 'accent', cls: fresh === 0 ? 'sv-pop' : '', delay: fresh === 0 ? 0.2 : undefined }), 'faintest');
      // the 3 steps above it
      [10, 20, 30].forEach((d, i) => { over += lab(d, String(i + 1), '', ' dd-lab--muted'); });
    } else {
      over += lab(0, '0', 'faintest', ' dd-lab--muted');
      over += lab(30, '30 dB', 'db30');
    }
    if (s === 2) {
      over += lab(85, '85', 'band85', ' dd-lab--muted');
      over += lab(120, '120', 'band120', ' dd-lab--muted');
      over += lab(140, '140 dB', 'db140', '', g.P ? 46 : 22);   // phone: a row further out, clear of the 120
    }

    // the arm and its dot (live in beat 2)
    const kx = g.ox + g.r(s === 0 ? 0 : db);
    svg += `<line x1="${g.ox}" y1="${g.oy}" x2="${kx.toFixed(1)}" y2="${g.oy}" ${stroke('var(--sim-accent)', 6)}/>`;
    svg += `<circle cx="${g.ox}" cy="${g.oy}" r="10" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-accent);stroke-width:3')}/>`;
    svg += `<circle${s === 2 ? ' class="sv-drag"' : ''} cx="${kx.toFixed(1)}" cy="${g.oy}" r="${s === 2 ? 14 : 11}" ${fill('var(--sim-accent)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`;
    if (s === 2 && this._sweepTo == null) over += `<span class="dd-lab dd-lab--muted" style="left:${Math.min(st.W - 28, kx).toFixed(1)}px;top:${g.oy + 34}px">drag</span>`;

    // the right column (phone: under the fan)
    const cx = g.colX, cy = g.colY, cw = g.colW, mid = cx + cw / 2;
    // landscape: the column's items sit around the fan's centre line; phone: from the top of the space under the fan
    const y0 = g.P ? cy : g.oy - (s === 2 ? 150 : s === 1 ? 104 : 0);
    if (s <= 1) {
      over += chip(logHtml('1000 * as intense = 3 steps'), mid, y0 + 20, { tone: ARC_TONE, size: 'big', math: true, cls: fresh === 0 ? 'sv-pop' : '', delay: fresh === 0 ? 0.6 : undefined });
    }
    if (s === 1) {
      const pop = fresh === 1;
      over += `<div data-narr="db30" class="dd-card${pop ? ' sv-pop' : ''}" style="left:${(mid - 115).toFixed(1)}px;top:${y0 + (g.P ? 58 : 66)}px;width:230px${pop ? ';--d:1.6s' : ''}">`
        + '<span class="dd-card__k">bels and decibels</span><span class="dd-card__r">1 bel = 10 dB</span><span class="dd-card__r">3 bels = 30 dB</span></div>';
    }
    if (s === 2) {
      if (g.P) over += tagFirst(chip(`${db} dB = ${timesHtml(db)}`, mid, y0 + 20, { tone: 'accent', size: 'big', math: true }), 'db140');
      else {
        over += tagFirst(chip(`${db} dB`, mid, y0 + 18, { tone: 'plain', size: 'big' }), 'db140');
        over += tagFirst(chip(timesHtml(db), mid, y0 + 64, { tone: 'accent', size: 'big', math: true }), 'db140');
      }
      const by = y0 + (g.P ? 62 : 118), bw = Math.min(cw, 320), bx = mid - bw / 2;
      over += `<div data-narr="band85" class="dd-band${fresh === 2 ? ' sv-pop' : ''}" style="left:${bx.toFixed(1)}px;top:${by}px;--w:${bw}px;--c:var(--sim-warning);--d:1.6s"><i></i><span><b>85 dB and above:</b> can harm hearing over a long time</span></div>`;
      over += `<div data-narr="band120" class="dd-band${fresh === 2 ? ' sv-pop' : ''}" style="left:${bx.toFixed(1)}px;top:${by + (g.P ? 56 : 66)}px;--w:${bw}px;--c:var(--sim-bad);--d:1.9s"><i></i><span><b>120 dB and above:</b> hurts the ears</span></div>`;
    }
    return { svg, over };
  }
}
