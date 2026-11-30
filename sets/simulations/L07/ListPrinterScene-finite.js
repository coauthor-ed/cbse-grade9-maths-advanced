/**
 * ListPrinterScene-finite - blk-l07-s02, "When the Machine Stops" (courses/sets, L07).
 * A count is drawn as a tape. A tape that ends has an end cap; a tape with no end runs off the stage.
 *   b0 the class: 40 cells and an end cap.
 *   b1 cardinality: n(A) = 40 on the cap; the multiples of 5 tape runs off the stage.
 *   b2 the animals: a tape so dense its cells cannot be seen, and it still has an end cap.
 *   b3 a number line from 2 to 5 that zooms: between any two points there is another, so no next member.
 * The tapes carry no learner input; b3 has one button, Zoom in, and nothing moves until it is tapped.
 */
import { SvgScene, chip, fill, stroke, tone } from 'simulations/base/kit/SimSvg.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const IN = '\u2208';
const HEADS = ['A count that ends', 'One ends, one never ends', 'Very big, and it still ends', 'No next member'];
const ZOOM = [
  { lo: 2, hi: 5, step: 1, dp: 0, a: 3, b: 4 },
  { lo: 3, hi: 4, step: 0.1, dp: 1, a: 3.4, b: 3.5 },
  { lo: 3.4, hi: 3.5, step: 0.01, dp: 2, a: 3.41, b: 3.42 },
  { lo: 3.41, hi: 3.42, step: 0.001, dp: 3, a: 3.414, b: 3.415 },
  { lo: 3.414, hi: 3.415, step: 0.0001, dp: 4, a: 3.4142, b: 3.4143 },
];

const CSS = `
.lf-m { font-family: 'Sim Math', var(--sim-font-display, var(--sim-font)); }
.lf-big { position: absolute; transform: translate(-50%, -50%); white-space: nowrap; font: 700 var(--lf-s, 30px)/1.1 'Sim Math', var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.lf-lab { position: absolute; transform: translate(0, -50%); white-space: nowrap; font: 700 var(--sim-text-lg)/1.1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.lf-btn { position: absolute; transform: translate(-50%, -50%); pointer-events: auto; appearance: none; min-height: 46px; padding: 6px 20px; cursor: pointer; border-radius: var(--look-pill);
  background: var(--primary-color, var(--sim-accent)); color: var(--sim-ink-on-accent); border: 0; box-shadow: 0 calc(3px * var(--look-lip)) 0 color-mix(in oklab, var(--primary-color, var(--sim-accent)) 62%, black);
  font: 700 var(--sim-text-lg)/1.1 var(--sim-font-display, var(--sim-font)); white-space: nowrap; }
.lf-btn:active { transform: translate(-50%, calc(-50% + 2px)); }
.lf-btn:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.lf-pop { animation: sv-pop 0.42s var(--look-spring) both; }
.lf-tape { transform-box: fill-box; transform-origin: left center; animation: lf-run 0.8s var(--look-spring-soft) both; }
.lf-zoom { transform-box: fill-box; transform-origin: center; animation: lf-zoom 0.6s var(--look-spring-soft) both; }
@keyframes lf-run { from { transform: scaleX(0); } to { transform: none; } }
@keyframes lf-zoom { from { transform: scaleX(0.1); } to { transform: none; } }
@media (prefers-reduced-motion: reduce) { .lf-tape, .lf-zoom { animation: none; } }
`;

const fmt = (v, dp) => v.toFixed(dp);

export class ListPrinterSceneFinite extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 430;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 560;
  static BEAT_STEP_MAP = [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'Counts drawn as tapes: the class tape ends at 40, the multiples of 5 run off the stage, the animal tape is very long and ends. Then a number line from 2 to 5 that zooms in.';
  static CONTROLS = [];

  css() { return PHONE_TARGETS + CSS; }
  stageHeight(st) { return st.portrait ? 400 : 350; }

  async setup() {
    this._z = 0; this._zoomed = false;
    await super.setup();
    this._lfClick = (e) => { if (e.target?.closest?.('[data-zoom]')) this.zoom(); };
    this.root.addEventListener('click', this._lfClick);
  }

  destroy() { this.root?.removeEventListener?.('click', this._lfClick); super.destroy(); }

  enter(step) {
    this._z = 0;
  }

  /** One step in, or back to the start after the last. */
  zoom() {
    this._z = (this._z + 1) % ZOOM.length;
    this._zoomed = this._z > 0;
    this.repaint();
    this._zoomed = false;
  }

  /** One tape: cells from x0, an end cap, or an arrow off the stage. */
  tape(st, y, o) {
    const x0 = 12, x1 = st.W - (o.end ? 78 : 4), h = 36, dim = o.dim ? 'opacity:0.35' : '';
    let s = `<g class="${o.fresh ? 'lf-tape' : ''}" style="${dim}">`;
    const c = tone(o.tone);
    if (o.solid) {
      s += `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${h}" ${fill(`color-mix(in oklab, ${c} 34%, var(--sim-bg-surface))`)}/>`;
      let d = '';
      for (let x = x0; x < x1; x += 3) d += `M${x} ${y}v${h}`;
      s += `<path d="${d}" ${stroke(c, 1)}/>`;
    } else {
      const w = (x1 - x0) / o.cells;
      for (let i = 0; i < o.cells; i++) {
        s += `<rect x="${(x0 + i * w).toFixed(1)}" y="${y}" width="${(w - Math.min(2, w * 0.2)).toFixed(1)}" height="${h}" rx="${Math.min(4, w * 0.2).toFixed(1)}" ${fill(`color-mix(in oklab, ${c} 44%, var(--sim-bg-surface))`)}/>`;
      }
    }
    if (o.end) s += `<rect x="${x1 + 4}" y="${y - 6}" width="66" height="${h + 12}" rx="10" ${fill(c)}/>`;
    else s += `<path d="M${st.W - 26} ${y + 6}l18 ${h / 2 - 6}l-18 ${h / 2 - 6}" ${stroke(c, 5)}/>`;
    return `${s}</g>`;
  }

  paint(st) {
    const s = this.stepIndex ?? 0;
    const head = chip(HEADS[s], 0, 0, { tone: 'plain', size: 'big', static: true });
    if (s === 3) return { head, ...this.line(st) };
    let svg = '', over = '';
    const lab = (t, y, dim) => `<span class="lf-lab" style="left:12px;top:${y}px;${dim ? 'opacity:0.45' : ''}">${t}</span>`;
    const cap = (t, y, n, dim) => `<span class="lf-big" style="left:${st.W - 41}px;top:${y}px;--lf-s:${t.length > 3 ? 15 : 26}px;color:var(--sim-ink-on-${n});${dim ? 'opacity:0.45' : ''}">${t}</span>`;
    const Y = s === 0 ? [130] : st.portrait ? [60, 174, 288] : [42, 150, 258];
    if (s === 0) {
      svg += this.tape(st, Y[0], { cells: 40, tone: 1, end: true, fresh: true });
      over += lab('Students of your class', Y[0] - 24) + cap('40', Y[0] + 18, 1);
      over += `<span class="lf-big lf-pop" style="left:${st.W / 2}px;top:${Y[0] + 96}px;--lf-s:40px">finite</span>`;
    } else {
      const d1 = s === 2, d2 = s === 2;
      svg += this.tape(st, Y[0], { cells: 40, tone: 1, end: true, dim: d1 });
      over += lab('Your class', Y[0] - 22, d1) + cap('40', Y[0] + 18, 1, d1);
      svg += this.tape(st, Y[1], { cells: st.portrait ? 8 : 14, tone: 2, dim: d2, fresh: s === 1 });
      over += lab('Multiples of 5 above 20', Y[1] - 22, d2);
      if (s === 1) {
        const n = st.portrait ? 6 : 12, w = (st.W - 16) / (st.portrait ? 8 : 14);
        for (let i = 0; i < n; i++) over += `<span class="lf-big" style="left:${12 + (i + 0.45) * w}px;top:${Y[1] + 18}px;--lf-s:17px">${25 + 5 * i}</span>`;
        over += `<span class="lf-big lf-pop" style="left:${st.W / 2}px;top:${Y[1] + 66}px;--lf-s:26px">infinite: no end</span>`;
        over += `<span class="lf-big lf-pop" style="left:${st.W / 2}px;top:${Y[0] + 62}px;--lf-s:26px">finite: n(A) = 40</span>`;
        over += `<span class="lf-big lf-pop" style="left:${st.W / 2}px;top:${Y[2] + 56}px;--lf-s:22px">n({1, 2, 2}) = 2</span>`;
      } else {
        svg += this.tape(st, Y[2], { solid: true, tone: 3, end: true, fresh: true });
        over += lab('Animals on earth', Y[2] - 22) + cap('ends', Y[2] + 18, 3);
        over += `<span class="lf-big lf-pop" style="left:${st.W / 2}px;top:${Y[2] + 62}px;--lf-s:24px">finite, and very large</span>`;
      }
    }
    return { svg, over };
  }

  /** The number line, drawn for the zoom level: 11 ticks across the window, two of them lit. */
  line(st) {
    const Z = ZOOM[this._z], W = st.W, y = st.portrait ? 196 : 176, x0 = 26, x1 = W - 26;
    const X = (v) => x0 + ((v - Z.lo) / (Z.hi - Z.lo)) * (x1 - x0);
    let ticks = '';
    let svg = `<path d="M6 ${y}H${W - 6}" ${stroke('var(--sim-label)', 4)}/>`;
    let over = `<span class="lf-big" style="left:${W / 2}px;top:40px;--lf-s:${st.portrait ? 21 : 26}px">{x : x ${IN} R and 2 &lt; x &lt; 5}</span>`;
    const n = Math.round((Z.hi - Z.lo) / Z.step);
    for (let i = 0; i <= n; i++) {
      const v = Z.lo + i * Z.step, x = X(v);
      const lit = Math.abs(v - Z.a) < Z.step / 2 || Math.abs(v - Z.b) < Z.step / 2;
      ticks += `<path d="M${x.toFixed(1)} ${y - (lit ? 18 : 10)}V${y + (lit ? 18 : 10)}" ${stroke(lit ? tone(1) : 'var(--sim-label)', lit ? 6 : 3)}/>`;
    }
    svg += `<g class="${this._zoomed ? 'lf-zoom' : ''}">${ticks}</g>`;
    if (this._z === 0) {
      for (const v of [2, 5]) svg += `<circle cx="${X(v)}" cy="${y}" r="9" ${fill('var(--sim-bg-surface)')}/><circle cx="${X(v)}" cy="${y}" r="9" ${stroke('var(--sim-label)', 3)}/>`;
    }
    const mids = [X(Z.a), X(Z.b)];
    const lab = (t, x, dy) => `<span class="lf-big" style="left:${Math.max(36, Math.min(W - 36, x))}px;top:${y + dy}px;--lf-s:20px">${t}</span>`;
    over += lab(fmt(Z.lo, Z.dp), x0, 36) + lab(fmt(Z.hi, Z.dp), x1, 36);
    over += `<span class="lf-big" style="left:${(mids[0] + mids[1]) / 2}px;top:${y - 42}px;--lf-s:18px;color:var(--sim-series-1-ink)">${fmt(Z.a, Z.dp)} and ${fmt(Z.b, Z.dp)}</span>`;
    const mid = (Z.a + Z.b) / 2;
    over += `<span class="lf-big" style="left:${W / 2}px;top:${y + 82}px;--lf-s:${st.portrait ? 18 : 22}px">${fmt(mid, Z.dp + 1)} lies between them</span>`;
    const last = this._z === ZOOM.length - 1;
    over += `<button type="button" class="lf-btn" data-zoom style="left:${W / 2}px;top:${st.H - 34}px">${last ? 'It never ends: start again' : 'Zoom in between them'}</button>`;
    return { svg, over };
  }

  testState() { return { stage: this.stepIndex ?? 0, zoom: this._z }; }
}
