/**
 * MenuFilterScene - courses/sets L02, one scene on five mounts (blk-l02-s01 setup, s02, s03, s05, s07).
 * A canteen menu of 12 tiles beside a real Venn diagram. A chip lights a set: its region in the rings and its
 * tiles on the menu, so the list and the picture are one thing. Chips start as filter words and become
 * letters on the beat that names them (A, B, A union B, A intersection B).
 *
 * Base chain: extends SvgScene. The tiles are a persistent DOM grid beside the stage, so a change of chip fades
 * them one after another; the rings repaint with the stage. See MenuFilterScene.design.md.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, vennSvg, ringsSvg, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { tapLight } from 'simulations/base/kit/TapLight.js';
import { ease } from 'simulations/base/kit/SimAnim.js';
import { esc } from 'simulations/base/SimUi.js';
import { tagEl, tagFirst } from 'simulations/base/kit/SimNarration.js';
import { groupSvg, groupEdgeSvg } from '../L03/VennRegionsBase.js';
import { PHONE_TARGETS } from './PhoneTargets.js';

const RS = '\u20b9', UN = '\u222a', IN = '\u2229';
const APART_S = 0.6;

/** The 12 canteen items: name, price, veg, chicken. Under 30 is read from the price. */
const ITEMS = [
  ['poha', 20, 1, 0], ['masala chai', 10, 1, 0], ['veg sandwich', 25, 1, 0], ['samosa', 35, 1, 0],
  ['veg roll', 40, 1, 0], ['aloo paratha', 45, 1, 0], ['veg dosa', 50, 1, 0], ['egg sandwich', 25, 0, 0],
  ['egg noodles', 28, 0, 0], ['egg curry', 20, 0, 0], ['chicken roll', 55, 0, 1], ['fish cutlet', 45, 0, 0],
].map(([name, price, veg, chicken]) => ({ name, price, veg: !!veg, chicken: !!chicken }));

const TARGET = ['samosa', 'veg roll', 'aloo paratha', 'veg dosa'];
const TARGET_IDS = ['target-0', 'target-1', 'target-2', 'target-3'];

/** Every chip the five mounts use. Targets are set expressions on rings A and B. */
const C = {
  veg: { id: 'veg', label: 'Veg', targets: ['A'], tone: 1 },
  cheap: { id: 'cheap', label: `Under ${RS}30`, targets: ['B'], tone: 4 },
  or: { id: 'or', label: `Veg OR under ${RS}30`, targets: ['A|B'], tone: 3 },
  and: { id: 'and', label: `Veg AND under ${RS}30`, targets: ['A&B'], tone: 5 },
  shared: { id: 'shared', label: 'With both tags', targets: ['A&B'], tone: 5 },
  a: { id: 'a', label: 'A', say: 'set A, the veg items', targets: ['A'], tone: 1 },
  b: { id: 'b', label: 'B', say: 'set B', targets: ['B'], tone: 4 },
  u: { id: 'u', label: `A ${UN} B`, say: 'A union B', targets: ['A|B'], tone: 3 },
  i: { id: 'i', label: `A ${IN} B`, say: 'A intersection B', targets: ['A&B'], tone: 5 },
  chick: { id: 'chick', label: 'Contains chicken', targets: ['B'], tone: 4 },
  vc: { id: 'vc', label: 'Veg AND chicken', targets: ['A&B'], tone: 5 },
  over: { id: 'over', label: `${RS}30 and above`, targets: ["B'"], tone: 2 },
  vo: { id: 'vo', label: `Veg AND ${RS}30 and above`, targets: ['A-B'], tone: 1 },
  not: { id: 'not', label: `Veg and not under ${RS}30`, targets: ['A-B'], tone: 1 },
};

const VC = ['Veg', `Under ${RS}30`], VH = ['Veg', 'Chicken'];
const LET = (w) => [`A: ${w[0].toLowerCase()}`, `B: ${w[1].toLowerCase()}`];

/** One row per step: chips in the row, chip lit on arrival, ring words, pair, what the figure shows. */
const STEP = [
  { title: 'The app', chips: ['veg', 'cheap'], lit: null, rings: VC, pair: 'cheap' },                                                  // 0 s01
  { title: 'OR', chips: ['veg', 'cheap', 'or'], lit: 'or', rings: VC, pair: 'cheap', read: '10 of 12' },                               // 1 s02 b0
  { title: 'Counted twice', chips: ['veg', 'cheap', 'or', 'shared'], lit: 'shared', rings: VC, pair: 'cheap', counts: true, read: '7 + 6 = 13' }, // 2
  { title: 'Union', chips: ['a', 'b', 'u'], lit: 'u', rings: LET(VC), pair: 'cheap', counts: true, read: `A ${UN} B: 10` },            // 3
  { title: 'AND', chips: ['veg', 'cheap', 'or', 'and'], lit: 'and', rings: VC, pair: 'cheap', read: '3 of 12' },                       // 4 s03 b0
  { title: 'Intersection', chips: ['a', 'b', 'u', 'i'], lit: 'i', rings: LET(VC), pair: 'cheap', counts: true, read: `A ${IN} B: 3` }, // 5
  { title: 'Veg AND chicken', chips: ['veg', 'chick', 'vc'], lit: 'vc', rings: VH, pair: 'chicken', read: '0 of 12' },                 // 6 s05 b0
  { title: 'Disjoint', chips: ['a', 'b', 'i'], lit: null, rings: LET(VH), pair: 'chicken', apart: true, counts: true, read: 'no overlap' }, // 7
  { title: 'Zero in common', chips: ['a', 'b', 'i'], lit: 'i', rings: LET(VH), pair: 'chicken', apart: true, counts: true, read: `n(A ${IN} B) = 0` }, // 8
  { title: 'OR just adds', chips: ['a', 'b', 'i', 'u'], lit: 'u', rings: LET(VH), pair: 'chicken', apart: true, counts: true, read: '7 + 1 = 8' }, // 9
  { title: 'The target', chips: ['veg', 'cheap', 'over', 'vo'], lit: 'vo', rings: VC, pair: 'cheap', target: true, read: '4 items' },  // 10 s07 b0
  { title: 'Try OR', chips: ['veg', 'cheap', 'or', 'and'], lit: 'or', rings: VC, pair: 'cheap', target: true, read: '10, not 4' },     // 11
  { title: 'Try AND', chips: ['veg', 'cheap', 'or', 'and'], lit: 'and', rings: VC, pair: 'cheap', target: true, read: '3, not 4' },    // 12
  { title: 'One at a time', chips: ['veg', 'cheap', 'or', 'and'], lit: 'veg', rings: VC, pair: 'cheap', target: true, read: '7 or 6, not 4' }, // 13
  { title: 'Leave things out', chips: ['veg', 'cheap', 'not'], lit: 'not', rings: VC, pair: 'cheap', target: true, read: '4 items' },  // 14
];

const seq = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => [{ idx: a + i, dwellMs: null }]);
const MAP_SETUP = seq(0, 0), MAP_S02 = seq(1, 3), MAP_S03 = seq(4, 5), MAP_S05 = seq(6, 9), MAP_S07 = seq(10, 14);

const CSS = `
.svs { display: grid; gap: var(--sim-space-2); grid-template-columns: minmax(0, 340fr) minmax(0, 296fr);
  grid-template-areas: "head head" "host menu" "chips chips"; align-items: stretch; }
.svs-head { grid-area: head; }
.svs-host { grid-area: host; min-width: 0; }
.tl-row { grid-area: chips; }
.mf-menu { grid-area: menu; display: grid; gap: 6px; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: 1fr; min-width: 0; }
.sim-dom-root--portrait.svs, .sim-dom-root--portrait .svs { grid-template-columns: minmax(0, 1fr); grid-template-areas: "head" "host" "menu" "chips"; }
.sim-dom-root--portrait .mf-menu { grid-template-columns: repeat(3, minmax(0, 1fr)); }
/* The predict card holds the setup at 274 px: larger words so the menu reads at that scale. */
.sim-dom-root--portrait[data-step="0"] .mf-t b, .sim-dom-root--portrait[data-step="0"] .mf-t i { font-size: 18px; }
.sim-dom-root--portrait.sim-dom-root--portrait[data-step="0"] .tl-chip { min-height: 62px; min-width: 62px; }
.sim-dom-root:not(.sim-dom-root--portrait)[data-step="0"] .tl-chip { min-height: 56px; min-width: 56px; }
.mf-t { --c: var(--sim-stroke); display: flex; flex-direction: column; gap: 2px; justify-content: center; min-width: 0; min-height: 44px; padding: 3px 6px; text-align: center;
  background: var(--sim-bg-surface); border: calc(2px * var(--look-rim)) solid color-mix(in oklab, var(--sim-stroke) 60%, transparent); border-radius: var(--sim-radius-sm, 10px);
  transition: background-color 0.24s ease, border-color 0.24s ease; transition-delay: calc(var(--i) * 28ms); }
.mf-t b { font: 800 14px/1.1 var(--sim-font); color: var(--sim-label); }
.mf-t i { font: 700 14px/1.1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label-muted); }
.mf-t[data-lit="1"] { border-color: var(--c); background: color-mix(in oklab, var(--c) 26%, var(--sim-bg-surface));
  box-shadow: 0 calc(3px * var(--look-lip)) 0 color-mix(in oklab, var(--c) 62%, var(--sim-bg-deep)); }
.mf-t[data-lit="1"] i { color: var(--sim-label); }
.mf-t[data-lit="0"] b, .mf-t[data-lit="0"] i { color: color-mix(in oklab, var(--sim-label) 62%, transparent); }
.mf-t[data-target="1"] { outline: 3px dashed var(--sim-series-3-ink); outline-offset: 1px; }
.mf-read { font: 700 26px/1.1 'Sim Math', var(--sim-font-display, var(--sim-font)), sans-serif; color: var(--sim-label); white-space: nowrap; animation: mf-pop 0.4s var(--look-spring) both; }
@keyframes mf-pop { from { transform: scale(0.8); } to { transform: none; } }
@media (prefers-reduced-motion: reduce) { .mf-t { transition: none; } .mf-read { animation: none; } }
`;

export class MenuFilterScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 470;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 660;
  static BEAT_STEP_MAP = MAP_SETUP;
  static BEAT_MAPS = { 0: MAP_SETUP, 1: MAP_SETUP, 2: MAP_S03, 3: MAP_S02, 4: MAP_S05, 5: MAP_S07 };
  static ARIA_LABEL = 'A canteen menu of 12 items beside two rings in a box. Each chip lights a set: its region in the rings and its items on the menu, with the count.';
  static CONTROLS = [];

  css() { return PHONE_TARGETS + VENN_CSS + CSS; }
  stageHeight(st) { return st.portrait ? ((this.stepIndex ?? 0) === 0 ? 160 : 214) : 320; }

  async setup() {
    this.tl = tapLight({ label: 'Filters', chips: [C.veg, C.cheap], onChange: () => this.repaint() });
    this._moving = 0;
    await super.setup();
    this._menu = document.createElement('div');
    this._menu.className = 'mf-menu';
    this._menu.innerHTML = ITEMS.map((it, i) => `<div class="mf-t" data-item="${i}" style="--i:${i}"><b>${esc(it.name)}</b><i>${RS}${it.price}</i></div>`).join('');
    this.root.appendChild(this._menu);
    this.tl.mount(this.root, this);
    tagEl(this.root.querySelector('.tl-row'), 'filters');
    this.applyStep(this.stepIndex ?? 0);
    this.repaint();
  }

  destroy() { this.tl?.destroy(); super.destroy(); }

  cfg() { return STEP[this.stepIndex ?? 0] ?? STEP[0]; }

  enter(step) {
    if (!this.tl) return;
    this.applyStep(step);
  }

  applyStep(step) {
    const s = STEP[step] ?? STEP[0], was = this._wasApart;
    this.tl.set({ chips: s.chips.map((k) => C[k]), lit: s.lit, disabled: false });
    this._wasApart = !!s.apart;
    if (s.apart && was === false) { this._moving = 1; this.play(APART_S); this.after(APART_S, () => { this._moving = 0; this.repaint(); }); }
  }

  // ---- the figure ------------------------------------------------------------------------------

  spec(st) {
    const s = this.cfg(), key = `${st.W}|${st.H}|${s.rings.join()}|${s.apart ? 1 : 0}`;
    if (this._vk === key) return this._v;
    this._vk = key;
    const box = { x: 3, y: 3, w: st.W - 6, h: st.H - 12, rx: 18 };
    const rings = [{ id: 'A', label: s.rings[0], labelDeg: -103 }, { id: 'B', label: s.rings[1], labelDeg: -72 }];
    this._v = s.apart ? this.apartSpec(box, rings) : vennSpec({ box, rings, pad: 10, labelRoom: 30, labelGap: 15, overlap: 0.38, axis: 'x' });
    return this._v;
  }

  apartSpec(box, rings) {
    const r = Math.min((box.w - 44) / 4, (box.h - 58) / 2), cy = box.y + box.h / 2 + 12, mid = box.x + box.w / 2, d = r + 10;
    return vennSpec({ box, labelGap: 15, rings: [{ ...rings[0], cx: mid - d, cy, r, labelDeg: -100 }, { ...rings[1], cx: mid + d, cy, r, labelDeg: -80 }] });
  }

  maskOf(it) {
    const other = this.cfg().pair === 'chicken' ? it.chicken : it.price < 30;
    return (it.veg ? 1 : 0) | (other ? 2 : 0);
  }

  litMasks(V) {
    const ms = new Set();
    for (const t of this.tl.lit()) for (const m of V.exprMask(t)) ms.add(m);
    return ms;
  }

  litItems(V) {
    if (!this.tl.any()) return null;
    const ms = this.litMasks(V);
    return ITEMS.filter((it) => ms.has(this.maskOf(it)));
  }

  syncMenu(V) {
    if (!this._menu) return;
    const lit = this.litItems(V), s = this.cfg();
    ITEMS.forEach((it, i) => {
      const el = this._menu.children?.[i], on = lit?.includes(it);
      if (!el) return;                       // the headless check has no HTML parser
      if (lit == null) el.removeAttribute('data-lit'); else el.dataset.lit = on ? '1' : '0';
      if (on) el.style.setProperty('--c', `var(--sim-series-${this.tl.chip()?.tone ?? 3})`);
      if (s.target && TARGET.includes(it.name)) {
        el.dataset.target = '1';
        el.setAttribute('data-narr', TARGET_IDS[TARGET.indexOf(it.name)]);
      } else {
        el.removeAttribute('data-target');
        el.setAttribute('data-narr', 'menu');
      }
    });
  }

  paint(st) {
    const V = this.spec(st), s = this.cfg();
    this.syncMenu(V);
    const counts = {};
    const tally = (m) => ITEMS.filter((it) => this.maskOf(it) === m).length;
    if (s.counts) for (const r of V.regions()) if (r.mask) counts[r.mask] = tally(r.mask);
    const ringN = this.ringCounts(s);
    const masks = this.tl.any() ? this.litMasks(V) : new Set();
    const out = vennSvg(V, { tint: masks.size ? 0.08 : 0.16, counts, ringCounts: ringN, boxLabel: 'U' });
    let svg = out.svg;
    if (this._moving) svg = svg.replace(/<circle[^>]*>/g, '');     // the rings are on the live layer while they part
    else if (masks.size) {
      const g = { masks: new Set([...masks].filter((m) => V.region(m))), tone: this.tl.chip()?.tone ?? 3 };
      if (g.masks.size) svg += tagFirst(groupSvg(V, g, 'mf'), g.masks.size === 1 && g.masks.has(3) ? 'overlap' : '') + ringsSvg(V, {}) + groupEdgeSvg(V, g);
    }
    let over = out.over;
    const lit = this.litItems(V), n = lit ? lit.length : ITEMS.length;
    over += chip(`${n} of 12`, V.box.x + V.box.w - 44, V.box.y + V.box.h - 22, { tone: 'plain', size: 'big' });
    const read = s.read ? `<span class="mf-read">${esc(s.read)}</span>` : '';
    return { svg, over, head: chip(s.title, 0, 0, { tone: 'plain', size: 'big', static: true }) + read, floor: st.H - 2 };
  }

  ringCounts(s) {
    const a = ITEMS.filter((it) => it.veg).length, b = ITEMS.filter((it) => (s.pair === 'chicken' ? it.chicken : it.price < 30)).length;
    if (!this.tl?.any() && (this.stepIndex ?? 0) === 0) return undefined;
    return { A: a, B: b };
  }

  animate(st, t) {
    if (!this._moving) return;
    const V = this.spec(st), u = ease.smooth(Math.min(1, t / APART_S));
    const W = vennSpec({ box: V.box, rings: [{ id: 'A' }, { id: 'B' }], pad: 10, labelRoom: 30, overlap: 0.38, axis: 'x' });
    V.rings.forEach((r, i) => {
      const q = W.rings[i], c = this.live.shape(`r${i}`, 'circle');
      this.live.attrs(c, { cx: q.cx + (r.cx - q.cx) * u, cy: q.cy + (r.cy - q.cy) * u, r: q.r + (r.r - q.r) * u });
      this.live.css(c, { fill: 'none', stroke: `var(--sim-series-${i ? 4 : 1})`, 'stroke-width': 5 });
    });
  }

  testState() {
    const V = this.spec(this.sv), lit = this.litItems(V);
    return {
      stage: this.stepIndex, chip: this.tl.chip()?.id ?? null, lit: lit ? lit.length : null, litNames: lit ? lit.map((i) => i.name).join(',') : '',
      regions: V.regions().map((r) => r.mask).join(','), chipsIn: this.cfg().chips.join(','),
    };
  }
}
