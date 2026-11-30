/**
 * ChatGroupVennScene-regions - blk-l01-s04 (Four Regions / Sometimes the Outside Is Not Empty / Counting with
 * n( )). The two-ring Venn with a class switch inside the scene. The class of 10 fills three regions and leaves
 * neither empty; the class of 12 holds two students outside both rings. Chips in words light a region and the
 * students standing in it; on the last beat chips written with n( ) light the box and the cricket ring.
 *
 * Base chain: extends SvgScene
 */
import { SvgScene, chip, cushionCircle } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, vennSvg, ringsSvg, regionColor, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { tapLight } from 'simulations/base/kit/TapLight.js';
import { groupSvg, groupEdgeSvg } from '../L03/VennRegionsBase.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const RINGS = [{ id: 'A', label: 'cricket', labelDeg: -112 }, { id: 'B', label: 'quiz', labelDeg: -68 }];
const ORDER = [1, 3, 2, 0];                       // only cricket, both, only quiz, neither
const CLASSES = {
  10: { n: 10, counts: { 1: 5, 3: 1, 2: 4, 0: 0 } },
  12: { n: 12, counts: { 1: 4, 3: 3, 2: 3, 0: 2 } },
};
const TITLES = ['Four regions', 'Outside the rings', 'Counting with n( )'];
const DOTS = { at: 0.12, lag: 0.05, r: 11 };
const WORDS = [
  { id: 'c', label: 'only cricket', targets: ['A-B'], tone: 1 },
  { id: 'b', label: 'both', targets: ['A&B'], tone: 5 },
  { id: 'q', label: 'only quiz', targets: ['B-A'], tone: 4 },
  { id: 'n', label: 'neither', targets: ["(A|B)'"], tone: 3 },
];
const NCHIPS = [
  { id: 'nu', label: 'n(U)', say: 'n of U, the number in the box', targets: ['U'], tone: 3 },
  { id: 'nc', label: 'n(cricket)', say: 'n of cricket, the number in the cricket ring', targets: ['A'], tone: 1 },
];
const CSS = `
.cr-sw { display: inline-flex; border: calc(2px * var(--look-rim)) solid var(--sim-stroke); border-radius: var(--look-pill); overflow: hidden; }
.cr-sw button { min-height: 44px; padding: 6px 14px; border: 0; background: var(--sim-bg-surface); color: var(--sim-label); font: 800 var(--sim-text-md)/1.1 var(--sim-font); cursor: pointer; }
.cr-sw button[aria-pressed="true"] { background: color-mix(in oklab, var(--sim-accent) 26%, var(--sim-bg-surface)); }
.cr-sw button:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: -3px; }
.cr-pop { transform-box: fill-box; transform-origin: center; animation: cr-pop 0.42s var(--look-spring) both; animation-delay: var(--d, 0s); }
@keyframes cr-pop { from { transform: scale(0); } to { transform: none; } }
`;

export class ChatGroupVennSceneRegions extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static HEIGHT = 570;
  static PORTRAIT_HEIGHT = 600;
  static CONTROLS = [];
  static ARIA_LABEL = 'Two-ring Venn diagram in a box U with a class switch. The class of 10 holds 5 only in the cricket ring, '
    + '1 in both, 4 only in the quiz ring and 0 outside both rings; the class of 12 holds 4, 3, 3 and 2. Chips light a region and its students.';

  css() { return PHONE_TARGETS + VENN_CSS + CSS; }
  stageHeight(st) { return st.portrait ? 340 : 400; }

  async setup() {
    this.klass = '10';
    this.tl = tapLight({ label: 'Regions', chips: WORDS, onChange: () => this.repaint() });
    await super.setup();
    this.tl.mount(this.root, this);
    this.root.addEventListener('click', (e) => {
      const b = e.target.closest?.('[data-klass]');
      if (b) this.pickClass(b.dataset.klass);
    });
    this.enter(this.stepIndex ?? 0);
    this.repaint();
  }

  destroy() { this.tl?.destroy(); super.destroy(); }

  enter(step) {
    if (!this.tl) return;
    this.klass = step === 0 ? '10' : '12';
    this.tl.set({ chips: step === 2 ? NCHIPS : WORDS, lit: step === 1 ? 'n' : null });
    this.arrive();
  }

  /** The students pop in once; the settled paint draws the same dots with no animation. */
  arrive() {
    this._dots = null;
    this._fresh = true;
    this.after?.(1.2, () => { this._fresh = false; });
  }

  pickClass(k) {
    if (k === this.klass || !CLASSES[k]) return;
    this.klass = k;
    this.arrive();
    this.repaint();
  }

  spec(st) {
    const key = `${st.W}|${st.H}`;
    if (this._vk === key) return this._v;
    this._vk = key;
    this._v = vennSpec({ box: { x: 3, y: 3, w: st.W - 6, h: st.H - 12 }, rings: RINGS, pad: 12, labelRoom: 30, labelGap: 16, overlap: st.portrait ? 0.34 : 0.38, axis: 'x' });
    this._dots = null;
    return this._v;
  }

  /** One dot per student, laid out around the count, not under it. */
  slotsFor(V, m, n) {
    this._dots ??= {};
    if (!this._dots[m]) {
      const reg = V.region(m), a = reg.anchor;
      const from = m === 0 ? { x: V.box.x + V.box.w / 2, y: V.box.y + V.box.h - 24 } : { x: a.x, y: a.y + 44 };
      this._dots[m] = V.slots(m, n, { r: DOTS.r, gap: 6, from });
    }
    return this._dots[m];
  }

  dotsSvg(V, C, g) {
    let s = '', i = 0;
    for (const m of ORDER) {
      const n = C.counts[m], sl = this.slotsFor(V, m, n), c = regionColor(V, {}, m) ?? 'var(--sim-stroke)';
      for (let k = 0; k < n; k++, i++) {
        const body = cushionCircle(0, 0, sl.r, c, { lift: 3, gloss: false });
        s += `<g transform="translate(${sl[k].x.toFixed(1)} ${sl[k].y.toFixed(1)})" style="opacity:${g && !g.masks.has(m) ? 0.35 : 1}">`
          + (this._fresh ? `<g class="cr-pop" style="--d:${(DOTS.at + i * DOTS.lag).toFixed(2)}s">${body}</g>` : body) + '</g>';
      }
    }
    return s;
  }

  litGroup(V) {
    if (!this.tl?.any()) return null;
    const masks = new Set();
    for (const t of this.tl.lit()) for (const m of V.exprMask(t)) masks.add(m);
    return { masks, tone: this.tl.chip()?.tone ?? 3 };
  }

  paint(st) {
    const V = this.spec(st), C = CLASSES[this.klass], step = this.stepIndex ?? 0, g = this.litGroup(V);
    const shown = {};
    for (const m of ORDER) if (!g || g.masks.has(m)) shown[m] = C.counts[m];
    const out = vennSvg(V, { counts: shown, tint: g ? 0.08 : 0.16, boxLabel: 'U', ringCounts: { A: C.counts[1] + C.counts[3], B: C.counts[2] + C.counts[3] } });
    let svg = out.svg;
    if (g) svg += groupSvg(V, g, 'cr') + ringsSvg(V, {}) + groupEdgeSvg(V, g);
    svg += this.dotsSvg(V, C, g);
    const sw = `<span class="cr-sw" role="group" aria-label="Class" data-narr="switch">${['10', '12'].map((k) => `<button type="button" data-klass="${k}" aria-pressed="${k === this.klass}">Class of ${k}</button>`).join('')}</span>`;
    let read = '';
    const c = this.tl?.chip();
    if (c?.id === 'nu') read = `n(U) = ${C.n}`;
    if (c?.id === 'nc') read = `n(cricket) = ${C.counts[1] + C.counts[3]}`;
    const over = out.over + (read ? chip(read, st.W / 2, V.box.y + V.box.h - 24, { tone: 'plain', size: 'big' }) : '');
    return { svg, over, head: chip(TITLES[step], 0, 0, { tone: 'plain', size: 'big', static: true }) + sw, floor: st.H - 2 };
  }

  testState() {
    const C = CLASSES[this.klass];
    const counts = [...(this.root?.querySelectorAll?.('.vn-count') ?? [])].map((e) => e.textContent.trim());
    return {
      stage: this.stepIndex, klass: this.klass, chip: this.tl.chip()?.id ?? null,
      cOnly: C.counts[1], cBoth: C.counts[3], cQuiz: C.counts[2], cNeither: C.counts[0],
      sum: ORDER.reduce((a, m) => a + C.counts[m], 0), regionText: counts.join(','),
    };
  }
}
