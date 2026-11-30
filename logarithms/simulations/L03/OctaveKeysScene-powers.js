/**
 * OctaveKeysScene-powers - blk-l03-s06 (2 beats). Eight octaves of a simplified keyboard; each tinted C key is
 * labelled with its frequency (32 ... 4096 Hz), and a "x2" hop runs from each C key to the next one up.
 * Beat 0: the C keys and their frequency labels (ckeys); the x2 hops between neighbours.
 * Beat 1: under the keys, the times-2 ruler: a track with one tick under each C key and the step row 5 ... 12.
 *         The 256 Hz key sits at step 8: its key, label and step light, with the chip "2^8 = 256" (key256).
 * A press on a key dips it (no sound, no loop). Colours are tokens (key whites and blacks are resolved from
 * theme tokens: a piano is white and black in both themes). ASCII only.
 */
import { SvgScene, chip, fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, hopSvg, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { readSimColors } from 'simulations/base/SimTheme.js';
import { COLOR_TOKEN_MAP, lighten, darken } from 'simulations/base/kit/SimLook.js';
import { LOG_CAST_CSS, logRuler } from '../shared/LogCast.js';
import { tagFirst } from 'simulations/base/kit/SimNarration.js';

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);
const POW = [5, 6, 7, 8, 9, 10, 11, 12];
const HZ = POW.map((p) => 2 ** p);
const N = POW.length;
const BLACK_AFTER = new Set([0, 1, 3, 4, 5]);
const SPOT = 3;   // the 256 Hz key, step 8
const TIMES = String.fromCharCode(215);
const f1 = (v) => v.toFixed(1);

const CSS = `
.okp-key--down { animation: okp-dip 0.35s ease; transform-box: fill-box; transform-origin: 50% 0%; }
@keyframes okp-dip { 40% { transform: scaleY(0.95); } }
.sv-stage .sv-chip.sv-chip--sm { font-size: 18px; }
.okp-cap { position: absolute; transform: translateY(-50%); font: 800 18px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.okp-ruler { position: absolute; transform: translateY(-50%); font: 700 20px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap; }
.okp-ruler small { font: 800 17px var(--sim-font); color: var(--sim-label-muted); margin-left: 8px; }
.okp-spot { font-size: 22px; }
.okp-spot .sim-sup { font-size: max(17px, 0.7em); }
.sv-stage .okp-in { animation: okp-in 0.45s ease both; animation-delay: var(--d, 0s); }
@keyframes okp-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .sv-stage .okp-in, .okp-key--down { animation: none; } }
`;

export class OctaveKeysScenePowers extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static WIDTH = 800;
  static HEIGHT = 380;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 500;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'A simplified keyboard of eight octaves. Each C key is labelled with its frequency: 32, 64, 128, 256, 512, 1024, 2048 and 4096 hertz, '
    + 'and a times 2 arc runs from each C key to the next. Then a times-2 ruler appears under the keys: one tick under each C key, with the steps 5 to 12. '
    + 'The 256 hertz key sits at step 8, because 2 to the 8 is 256.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + CSS; }

  async setup() { this._down = -1; await super.setup(); }

  stageHeight(st) { return st.portrait ? 500 : 380; }

  /** Layout: a caption column on the left, then 56 white keys; C key k is centred at cx(k). */
  geo(st) {
    const P = st.portrait, W = st.W;
    const capW = P ? 58 : 72, left = capW, kw = (W - capW - (P ? 6 : 16)) / (N * 7);
    const top = P ? 96 : 86, kh = P ? 170 : 138;
    const hzY = top + kh + (P ? 26 : 30);
    const trackY = hzY + (P ? 46 : 30), stepY = trackY + 36, chipY = stepY + (P ? 50 : 44);
    return { P, W, left, kw, top, kh, hzY, trackY, stepY, chipY, cx: (k) => left + k * 7 * kw + kw / 2 };
  }

  palette() {
    const c = readSimColors(this.container, COLOR_TOKEN_MAP);
    return { c, white: lighten(c.bgDeep, 0.92), black: darken(c.s5, 0.72) };
  }

  refreshTheme() { this.repaint(); }

  pointerDown(pt) {
    const g = this.geo(this.sv);
    if (!pt || pt.y < g.top || pt.y > g.top + g.kh) return false;
    const k = Math.floor((pt.x - g.left) / (7 * g.kw));
    if (k < 0 || k >= N) return false;
    this._down = k;
    this.repaint();
    this.after(0.35, () => { this._down = -1; this.repaint(); });
    return false;
  }

  testState() { return { stage: this.stepIndex, keyLabels: HZ.slice(), steps: this.stepIndex >= 1 ? POW.slice() : [], lit: this.stepIndex >= 1 ? 256 : null }; }

  paint(st) {
    const g = this.geo(st), s = this.stepIndex ?? 0, fresh = this.arrivalStep(), p = this.palette();
    const kw = g.kw, lit = s >= 1;
    let svg = '', over = '';

    // The keyboard: a flat case with a lip, the white keys, the C keys tinted, the black keys.
    const kx0 = g.left - 6, kx1 = g.left + N * 7 * kw + 6;
    svg += `<rect x="${f1(kx0)}" y="${g.top - 12}" width="${f1(kx1 - kx0)}" height="${g.kh + 22}" rx="10" ${fill(darken(p.c.s5, 0.55))}/>`
      + `<rect x="${f1(kx0)}" y="${g.top - 14}" width="${f1(kx1 - kx0)}" height="${g.kh + 20}" rx="10" ${fill(darken(p.c.s5, 0.35))}/>`;
    let whites = '', cs = '', blacks = '';
    for (let k = 0; k < N; k++) {
      const gx = g.left + k * 7 * kw;
      for (let i = 0; i < 7; i++) {
        const x = gx + i * kw;
        if (i === 0) {
          const col = lit && k === SPOT ? p.c.accent : p.c.s2;
          const r = `<rect${this._down === k ? ' class="okp-key--down"' : ''} x="${f1(x + 0.6)}" y="${g.top}" width="${f1(kw - 1.2)}" height="${g.kh}" rx="3" ${fill(col)}/>`;
          cs += k === SPOT && lit ? `<g data-narr="key256">${r}</g>` : r;
        } else whites += `<rect x="${f1(x + 0.6)}" y="${g.top}" width="${f1(kw - 1.2)}" height="${g.kh}" rx="3" ${fill(p.white)}/>`;
      }
      for (let i = 0; i < 6; i++) {
        if (!BLACK_AFTER.has(i)) continue;
        const bw = kw * 0.62, x = gx + (i + 1) * kw - bw / 2;
        blacks += `<rect x="${f1(x)}" y="${g.top}" width="${f1(bw)}" height="${f1(g.kh * 0.6)}" rx="2" ${fill(p.black)}/>`;
      }
    }
    // Frequency labels under the C keys (phone: alternate rows, so 1024 / 2048 / 4096 never touch).
    let labs = '';
    const ls = g.P ? 18 : 21;
    for (let k = 0; k < N; k++) {
      const x = g.cx(k), y = g.hzY + (g.P && k % 2 ? 22 : 0), t = String(HZ[k]);
      if (lit && k === SPOT) {
        const w = t.length * ls * 0.62 + 16;
        labs += `<g data-narr="key256"><rect x="${f1(x - w / 2)}" y="${f1(y - ls - 2)}" width="${f1(w)}" height="${ls + 10}" rx="9" `
          + `${fill('color-mix(in oklab, var(--sim-accent) 24%, transparent)', 'stroke:var(--sim-accent);stroke-width:2.5')}/>`
          + `<text x="${f1(x)}" y="${y}" text-anchor="middle" ${fill('var(--sim-label)', `font-size:${ls}px`)}>${t}</text></g>`;
      } else labs += `<text x="${f1(x)}" y="${y}" text-anchor="middle" ${fill('var(--sim-label)', `font-size:${ls}px`)}>${t}</text>`;
    }
    svg += `<g>${whites}</g><g data-narr="ckeys">${cs}${labs}</g><g>${blacks}</g>`;
    over += `<span class="okp-cap" data-narr="ckeys" style="left:${g.P ? 4 : 10}px;top:${f1(g.hzY - ls * 0.36 + (g.P ? 11 : 0))}px">Hz</span>`
      + `<span class="okp-cap" style="left:${g.P ? 4 : 10}px;top:${f1(g.top + g.kh / 2)}px">${g.P ? 'C' : 'C keys'}</span>`;

    // x2 hops from each C key to the next one up (the frequency doubles each octave).
    const hopNl = { x: (k) => g.cx(k), y: g.top - 12 };
    for (let k = 0; k < N - 1; k++) {
      const h = hopSvg(hopNl, k, k + 1, { tone: 4, text: TIMES + '2', lift: g.P ? (k % 2 ? 46 : 18) : 24 });
      const d = fresh === 0 ? ` class="okp-in" style="--d:${(0.4 + 0.18 * k).toFixed(2)}s"` : '';
      svg += `<g${d}>${h.svg}</g>`;
      over += fresh === 0 ? `<div class="okp-in" style="position:absolute;left:0;top:0;--d:${(0.4 + 0.18 * k).toFixed(2)}s">${h.over}</div>` : h.over;
    }

    if (lit) {
      // The times-2 ruler: one tick under each C key, steps 5 ... 12 (the kit powers ruler, its labels drawn here).
      const x0 = g.cx(0), x1 = g.cx(N - 1);
      const pr = powersRuler({ rect: { x: x0, y: g.trackY - 60, w: x1 - x0, h: 120 }, at: 0.5, base: 2, kMin: 5, kMax: 12, zone: false, steps: false, pad: 0, labelSize: 20 });
      const bare = { ...pr, ticks: pr.ticks.map((t) => ({ ...t, label: null })) };
      const ruler = logRuler(bare, { steps: false });
      const fade = (d) => (fresh === 1 ? ` class="okp-in" style="--d:${d}s"` : '');
      let steps = '';
      for (let k = 0; k < N; k++) {
        const x = g.cx(k), on = k === SPOT, t = String(POW[k]);
        if (on) {
          const w = t.length * 14 + 22;
          steps += `<g data-narr="key256"><rect x="${f1(x - w / 2)}" y="${g.stepY - 22}" width="${f1(w)}" height="30" rx="9" `
            + `${fill('color-mix(in oklab, var(--sim-accent) 24%, transparent)', 'stroke:var(--sim-accent);stroke-width:2.5')}/>`
            + `<text x="${f1(x)}" y="${g.stepY}" text-anchor="middle" ${fill('var(--sim-label)', 'font-size:22px')}>${t}</text></g>`;
        } else steps += `<text x="${f1(x)}" y="${g.stepY}" text-anchor="middle" ${fill('var(--sim-label-muted)', 'font-size:20px')}>${t}</text>`;
      }
      // a thin guide from the lit key's label down to its tick
      const sx = g.cx(SPOT);
      const guide = `<path data-narr="key256" d="M${f1(sx)} ${g.hzY + 8}V${g.trackY - 8}" ${stroke('var(--sim-accent)', 2.5, 'stroke-dasharray:4 5')}/>`;
      svg += `<g${fade(0.2)}>${ruler.svg}${steps}</g><g${fade(0.9)}>${guide}</g>`;
      over += fresh === 1 ? `<div class="okp-in" style="position:absolute;left:0;top:0;--d:0.2s">${ruler.over}</div>` : ruler.over;
      over += `<span class="okp-cap${fresh === 1 ? ' okp-in' : ''}" style="left:${g.P ? 4 : 10}px;top:${f1(g.stepY - 7)}px;--d:0.2s">step</span>`;
      const spot = chip(`2<sup class="sim-sup">8</sup> = 256`, sx, g.chipY, { tone: 'accent', math: true, cls: `okp-spot${fresh === 1 ? ' sv-pop' : ''}`, delay: fresh === 1 ? 0.9 : undefined });
      over += tagFirst(spot, 'key256');
      // the ruler's name: right of the chip (phone: the row under it)
      const rx = g.P ? 10 : g.cx(5) - 20;
      over += `<span class="okp-ruler${fresh === 1 ? ' okp-in' : ''}" style="left:${f1(rx)}px;top:${f1(g.P ? g.chipY + 50 : g.chipY)}px;--d:0.5s">times-2 ruler<small>each step ${TIMES}2</small></span>`;
    }
    return { svg, over };
  }
}
