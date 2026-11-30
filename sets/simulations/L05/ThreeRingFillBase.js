/**
 * ThreeRingFillBase - the shared figure of L05's two worked fills: three rings in a box, ring totals on the
 * ring labels, region counts that appear only when the text has placed them, lit regions, a big worked line,
 * in-scene controls and the three formula chips.
 *
 * A mount says, per beat: shown(step) the masks that show a count, lit(step) the masks lit, line(step, v).
 * values() gives every region's count. The formula chips run on times(id): how often the sum so far counts
 * each region, so the bracket can be seen doing its work.
 * Base class: SvgScene.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, vennSvg, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { tapLight } from 'simulations/base/kit/TapLight.js';
import { litRegionsSvg, SAY_CSS } from '../L04/LitRegions.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const MAP = [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]);
export const MASKS = [1, 2, 4, 3, 5, 6, 7, 0];
export const PAIRS = [3, 5, 6];
export const SINGLES = [1, 2, 4];
const FILL_CSS = `
.tr-new { animation: tr-pop .42s cubic-bezier(.2, 1.5, .4, 1) both; }
@keyframes tr-pop { from { transform: translate(-50%, -50%) scale(.4); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .tr-new { animation: none; } }
`;
/** How many times each kind of region is counted after each chip: single, pair, middle. */
export const TIMES = { sum: { 1: 1, 2: 2, 3: 3 }, bracket: { 1: 1, 2: 1, 3: 0 }, triple: { 1: 1, 2: 1, 3: 1 } };

export class ThreeRingFillBase extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static CONTROLS = [];
  static RINGS = [];
  static COUNT = { a: 0, b: 0, c: 0, mid: 0, base: 0 };

  tl = tapLight({ label: 'Parts of the formula', chips: [], onChange: () => this.onChip() });
  _dial = { ab: 0, bc: 0, ac: 0 };

  css() { return PHONE_TARGETS + VENN_CSS + SAY_CSS + FILL_CSS + (this.moreCss?.() ?? ''); }
  stageHeight(st) { return st.portrait ? 336 : 352; }

  async setup() {
    await super.setup();
    this.root.classList.add('say-side');
    for (const [k, c] of [['_line', 'say-line'], ['_ctl', 'say-ctl']]) {
      this[k] = document.createElement('div');
      this[k].className = c;
      this.root.appendChild(this[k]);
    }
    this.mountControls?.(this._ctl);
    this._tlBox = document.createElement('div');
    this._tlBox.className = 'say-tl';
    this.root.appendChild(this._tlBox);
    this.tl.mount(this._tlBox, this);
    this.enter(this.stepIndex ?? 0);
    this.repaint();
  }
  destroy() { this.tl.destroy(); super.destroy(); }

  enter(step) {
    this._fresh = true;
    this.beat?.(step);
    if (this._tlBox) this._tlBox.hidden = !this.chipsAt(step);
    this.tl.set({ chips: this.chipsAt(step) ?? [], lit: null });
    this.after(0.6, () => { this._fresh = false; });
  }
  chipsAt() { return null; }
  lit() { return []; }
  shown() { return []; }
  line() { return ''; }
  headText() { return ''; }
  onChip() { this.repaint(); }

  /** Every region's count, from the card and the pair numbers. */
  values() {
    const C = this.constructor.COUNT, d = this._dial;
    const r = { 3: d.ab, 5: d.ac, 6: d.bc, 7: C.mid };
    r[1] = C.a - d.ab - d.ac - C.mid;
    r[2] = C.b - d.ab - d.bc - C.mid;
    r[4] = C.c - d.ac - d.bc - C.mid;
    const inside = [1, 2, 4, 3, 5, 6, 7].reduce((s, m) => s + r[m], 0);
    r[0] = C.base - inside;
    return { ...r, inside, pairs: d.ab + d.ac + d.bc, singles: r[1] + r[2] + r[4] };
  }

  spec(st) {
    const key = `${st.W}|${st.H}`;
    if (this._vk === key) return this._v;
    const box = { x: 8, y: 6, w: st.W - 16, h: st.H - 14 };
    this._v = vennSpec({ box, rings: this.constructor.RINGS, overlap: 0.42, pad: 14, labelRoom: 30 });
    this._vk = key;
    return this._v;
  }

  litNow() {
    const c = this.tl.chip();
    return c ? c.targets.map(Number) : this.lit(this.stepIndex ?? 0);
  }
  /** Counts to show, by mask: a number, or a string like 'x2'. */
  pills(step, v) {
    const out = {};
    for (const m of this.shown(step)) out[m] = v[m];
    return out;
  }

  paint(st) {
    const C = this.constructor, V = this.spec(st), v = this.values(), step = this.stepIndex ?? 0, n = C.COUNT;
    const out = vennSvg(V, { boxLabel: 'U', ringCounts: this.ringCounts(step) });
    out.svg += litRegionsSvg(V, this.litNow());
    const p = this.pills(step, v);
    for (const m of Object.keys(p)) {
      const reg = V.region(Number(m));
      if (reg) out.over += chip(String(p[m]), reg.anchor.x, reg.anchor.y, { tone: 'plain', size: reg.anchor.room < 24 ? undefined : 'big', cls: `vn-count${this._fresh ? ' tr-new' : ''}` });
    }
    if (this._line) this._line.innerHTML = this.line(step, v);
    this.afterPaint?.(step, v, st);
    return { svg: out.svg, over: out.over, head: chip(this.headText(step), 0, 0, { tone: 'plain', size: 'big', static: true }) };
  }
  ringCounts() { const n = this.constructor.COUNT; return { A: n.a, B: n.b, C: n.c }; }
}
