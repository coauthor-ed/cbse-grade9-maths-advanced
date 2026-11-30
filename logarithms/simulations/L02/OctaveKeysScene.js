/**
 * OctaveKeysScene - blk-l02-s08 (3 beats). A piano strip, C to C to C (15 white keys), "on this piano's tuning".
 * Beat 0: the lower C reads 128 Hz (c128), the next C 256 Hz (c256); an arc between them: "doubled: one octave".
 * Beat 1: the third C reads 512 Hz (c512), "doubled again"; a times-2 ruler under the keys, steps 7, 8, 9
 * labelled 2^7, 2^8, 2^9 right under the three C keys (ruler2).
 * Beat 2: the same ruler laid out again from 1 (step 0) to step 9; only 1 and 2^7, 2^8, 2^9 carry values, and
 * the chip "8 = step ?" floats over steps 0..3 (ask8). No answer shown.
 * Each beat shows its content at rest; a tap on a lit C key dips it (no sound). No frame loop. Colours are
 * tokens only (the key whites and blacks are mixed from resolved tokens). ASCII only.
 */
import { SvgScene, chip, fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, powersRulerSvg, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { na, tagFirst } from 'simulations/base/kit/SimNarration.js';
import { readSimColors } from 'simulations/base/SimTheme.js';
import { COLOR_TOKEN_MAP, mix, lighten, darken, inkOn } from 'simulations/base/kit/SimLook.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const WHITE = 15;                        // C D E F G A B C D E F G A B C
const C_KEYS = [0, 7, 14];               // the three Cs
const HZ = [128, 256, 512];
const POW = [7, 8, 9];
const KEY_IDS = ['c128', 'c256', 'c512'];
const BLACK_AFTER = new Set([0, 1, 3, 4, 5]);   // C#, D#, F#, G#, A# in each octave
const KEY_TONE = 2;

const CSS = POWERS_RULER_CSS + `
.sv-stage .sv-chip:not(.sv-chip--big) { font-size: 18px; }
.sv-stage .sv-chip--big { font-size: 24px; }
.ok-key { transition: transform 0.12s ease; transform-box: fill-box; }
.ok-key--down { transform: translateY(6px); }
.ok-cap { position: absolute; transform: translate(-50%, -50%); white-space: nowrap; font: 700 17px var(--sim-font); color: var(--sim-label-muted); }
@media (prefers-reduced-motion: reduce) { .ok-key { transition: none; } }
`;

export class OctaveKeysScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 860;
  static HEIGHT = 410;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 484;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'A piano keyboard from C to C to C, on this piano\'s tuning. The lower C vibrates 128 times a second, 128 Hz; the next C 256 Hz, doubled: one octave. The third C is 512 Hz, doubled again. A times-2 ruler under the keys puts them at steps 7, 8 and 9: 2 to the 7, 2 to the 8 and 2 to the 9. Then the same ruler is drawn from 1 at step 0, and a chip asks: 8 is at which step?';

  constructor(container, config) {
    super(container, config);
    this._down = -1;
  }

  css() { return CSS; }

  enter() { this._down = -1; }

  testState() { return { stage: this.stepIndex, keys: this._shown(), ruler: this.stepIndex === 1 ? '7..9' : this.stepIndex === 2 ? '0..9' : null }; }

  /** How many C keys carry their Hz this beat. */
  _shown() { return this.stepIndex >= 1 ? 3 : 2; }

  stageHeight(st) { return st.portrait ? 460 : 410; }

  geo(st) {
    const P = !!st.portrait, left = 16, kw = (st.W - 2 * left) / WHITE;
    const top = P ? 122 : 78, kh = P ? 140 : 148;
    const hzY = top + kh + 26;
    const rulerY = P ? 364 : 318;
    return { P, left, kw, top, kh, hzY, rulerY, cx: (i) => left + (i + 0.5) * kw };
  }

  pointerDown(p) {
    const g = this.geo(this.sv);
    if (p.y < g.top || p.y > g.top + g.kh + 8) return false;
    const k = C_KEYS.indexOf(Math.floor((p.x - g.left) / g.kw));
    if (k < 0 || k >= this._shown()) return false;
    this._down = k;
    this.repaint();
    this.after(0.25, () => { this._down = -1; this.repaint(); });
    return true;
  }
  pointerMove() { return false; }
  pointerUp() {}

  /** A piano's keys are white and black in either theme, so they are mixed from the resolved theme tokens. */
  palette() {
    const c = readSimColors(this.container, COLOR_TOKEN_MAP);
    return { c, white: lighten(c.bgDeep, 0.92), black: darken(c.s5, 0.72), body: darken(c.s5, 0.5), ink: inkOn(c, c.s2) };
  }

  refreshTheme() { this.repaint(); }

  /** Arc over the keys from C key a to C key b, with its chip. */
  _arc(g, a, b, text, y, narr, pop) {
    const xa = g.cx(C_KEYS[a]), xb = g.cx(C_KEYS[b]), y0 = g.top - 16, mid = (xa + xb) / 2;
    const cls = pop != null ? ' class="sv-pop"' : '', st = pop != null ? ` style="--d:${pop}s"` : '';
    const svg = `<g${na(narr)}${cls}${st}><path d="M${xa.toFixed(1)} ${y0} Q${mid.toFixed(1)} ${y - 26} ${xb.toFixed(1)} ${y0}" ${stroke('var(--sim-series-3)', 4)}/>`
      + `<path d="M${xb.toFixed(1)} ${y0} l-3 -13 l11 7 z" ${fill('var(--sim-series-3)')}/></g>`;
    const over = tagFirst(chip(text, mid, y, { tone: 3, cls: pop != null ? 'sv-pop' : '', delay: pop ?? undefined }), narr);
    return { svg, over };
  }

  paint(st) {
    const g = this.geo(st), s = this.stepIndex, fresh = this.arrivalStep(), p = this.palette();
    const shown = this._shown();
    let svg = '', over = '';
    // the case the keys sit in
    svg += `<rect x="${(g.left - 9).toFixed(1)}" y="${(g.top - 13).toFixed(1)}" width="${(st.W - 2 * g.left + 18).toFixed(1)}" height="${(g.kh + 13).toFixed(1)}" rx="14" ${fill(p.body)}/>`;
    for (let i = 0; i < WHITE; i++) {
      const k = C_KEYS.indexOf(i), on = k >= 0 && k < shown;
      const col = on ? p.c.s2 : k >= 0 ? mix(p.c.s2, p.white, 0.7) : p.white;
      const x = g.left + i * g.kw;
      svg += `<g${on ? na(KEY_IDS[k]) : ''} class="ok-key${this._down === k && on ? ' ok-key--down' : ''}">`
        + `<rect x="${(x + 1).toFixed(1)}" y="${g.top}" width="${(g.kw - 2).toFixed(1)}" height="${g.kh}" rx="5" ${fill(col, 'stroke:var(--sim-stroke);stroke-width:1.5')}/>`
        + (k >= 0 ? `<text x="${g.cx(i).toFixed(1)}" y="${g.top + g.kh - 12}" text-anchor="middle" ${fill(on ? p.ink : 'var(--sim-label-muted)', 'font-size:18px')}>C</text>` : '')
        + '</g>';
    }
    for (let i = 0; i < WHITE - 1; i++) {
      if (!BLACK_AFTER.has(i % 7)) continue;
      const bw = g.kw * 0.6, x = g.left + (i + 1) * g.kw - bw / 2;
      svg += `<rect x="${x.toFixed(1)}" y="${g.top}" width="${bw.toFixed(1)}" height="${(g.kh * 0.58).toFixed(1)}" rx="3" ${fill(p.black)}/>`;
    }
    over += `<span class="ok-cap" style="left:${st.W / 2}px;top:${g.P ? 16 : 14}px">on this piano's tuning</span>`;

    // arcs: doubled, one octave (beat 0 on), doubled again (beat 1 on)
    // phone: the two arc chips would touch side by side, so the second sits a row lower (a flatter arc)
    const a1 = this._arc(g, 0, 1, 'doubled: one octave', g.P ? 50 : 40, '', fresh === 0 ? 0.9 : null);
    svg += a1.svg; over += a1.over;
    if (s >= 1) {
      const a2 = this._arc(g, 1, 2, 'doubled again', g.P ? 88 : 40, 'c512', fresh === 1 ? 0.5 : null);
      svg += a2.svg; over += a2.over;
    }

    // Hz chips under the lit C keys
    for (let k = 0; k < shown; k++) {
      const x = Math.max(g.P ? 42 : 50, Math.min(st.W - (g.P ? 42 : 50), g.cx(C_KEYS[k])));
      const pop = (fresh === 0 && k < 2) ? 0.15 + 0.35 * k : (fresh === 1 && k === 2) ? 0.15 : null;
      over += tagFirst(chip(`${HZ[k]} Hz`, x, g.hzY, { tone: KEY_TONE, size: 'big', cls: pop != null ? 'sv-pop' : '', delay: pop ?? undefined }), KEY_IDS[k]);
    }

    if (s === 1) {
      // the times-2 ruler, steps 7..9 right under the three C keys
      const pad = 34, x0 = g.cx(C_KEYS[0]), x2 = g.cx(C_KEYS[2]);
      const pr = powersRuler({ rect: { x: x0 - pad, y: g.rulerY - 60, w: x2 - x0 + 2 * pad, h: 120 }, at: 0.5, base: 2, kMin: 7, kMax: 9,
        labels: 'pow', zone: false, labelSize: 20, pad });
      const r = powersRulerSvg(pr, { lit: [7, 8, 9], stepNarr: { 7: 'ruler2', 8: 'ruler2', 9: 'ruler2' } });
      // dashed leaders from each key's chip down to its step
      let lead = '';
      C_KEYS.forEach((i) => { const x = g.cx(i); lead += `<path d="M${x.toFixed(1)} ${g.hzY + 22} V${g.rulerY - 10}" ${stroke('var(--sim-label-muted)', 2, 'stroke-dasharray:4 6')}/>`; });
      const pop = fresh === 1 ? ' class="sv-pop" style="--d:0.7s"' : '';
      svg += `<g data-narr="ruler2"${pop}>${lead}${r.svg}</g>`;
      over += r.over;
      over += tagFirst(chip('times-2 ruler', (x0 + g.cx(C_KEYS[1])) / 2, g.rulerY - 32, { tone: 'plain', cls: fresh === 1 ? 'sv-pop' : '', delay: fresh === 1 ? 0.8 : undefined }), 'ruler2');
    }
    if (s === 2) {
      // the same ruler from 1 (step 0) to step 9; values only at step 0 and the three keys
      const pr = powersRuler({ rect: { x: 0, y: g.rulerY - 60, w: st.W, h: 120 }, at: 0.5, base: 2, kMin: 0, kMax: 9, labels: 'pow', zone: false, labelSize: 20 });
      const keep = new Set([0, 7, 8, 9]);
      const ticks = pr.ticks.map((t) => ({ ...t, label: keep.has(t.v) ? (t.v === 0 ? '1' : pr.labelOf(t.v)) : null, step: true }));
      // phone: steps 7..9 are about 35 px apart, too close for the lit boxes
      const r = powersRulerSvg({ ...pr, ticks }, { lit: g.P ? [] : [7, 8, 9], stepNarr: { 0: 'ruler2', 7: 'ruler2', 8: 'ruler2', 9: 'ruler2' } });
      svg += `<g data-narr="ruler2">${r.svg}</g>`;
      over += r.over;
      const ax = g.P ? (pr.x(0) + pr.x(3)) / 2 + 14 : pr.x(2);   // over steps 0..3, clear of the 128 Hz chip
      over += tagFirst(chip('8 = step ?', ax, g.rulerY - (g.P ? 32 : 40), { tone: 'accent', size: 'big', cls: fresh === 2 ? 'sv-pop' : '', delay: fresh === 2 ? 0.5 : undefined }), 'ask8');
      if (!g.P) over += `<span class="ok-cap" style="left:${pr.x(8)}px;top:${g.rulerY - 34}px">the three C keys</span>`;
    }
    return { svg, over };
  }
}
