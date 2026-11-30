/**
 * RingRelationsScene - sets L08 blk-l08-s02b (new). Students think every Venn diagram is two crossing
 * rings. The members decide: tap numbers in or out of A and B, and the rings spring to Overlap, Disjoint,
 * Subset or Equal, with a live A n B and a live subset test that names the member that fails.
 * Four named cases sit in a row, and the case the members make lights by itself. Equal is one ring.
 * Each beat loads the case its sentence names. The learner's own first build of a case is a find.
 */
import { SvgScene, liveChip, mountEl, tone } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { flyTo, flyChip } from 'simulations/base/kit/SimFlySvg.js';
import { burst } from 'simulations/base/kit/SimLookDom.js';
import { TAP_LIGHT_CSS } from 'simulations/base/kit/TapLight.js';
import { SUB, CAP, EMPTY, NOT_SUB, RB_CSS } from './RingsInBoxBase.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const NUMS = [1, 2, 3, 4, 5, 6];
const CASES = [
  { id: 'overlap', label: 'Overlap', a: [1, 2, 3], b: [3, 4, 5] },
  { id: 'disjoint', label: 'Disjoint', a: [1, 2], b: [4, 5] },
  { id: 'subset', label: 'Subset', a: [2, 3], b: [1, 2, 3, 4] },
  { id: 'equal', label: 'Equal', a: [1, 2, 3], b: [1, 2, 3] },
];
const ANY = 'var(--sim-series-5)';

/** The case two sets make. An empty set is a subset of the other and disjoint from it: Subset wins. */
function relationOf(a, b) {
  const both = a.filter((x) => b.includes(x));
  if (a.length === b.length && both.length === a.length) return 'equal';
  if (both.length === a.length || both.length === b.length) return 'subset';
  return both.length ? 'overlap' : 'disjoint';
}
const setText = (s) => (s.length ? `{${[...s].sort((x, y) => x - y).join(', ')}}` : EMPTY);

const CSS = `
.rr-ctrl { display: flex; flex-direction: column; gap: var(--sim-space-1); margin-top: var(--sim-space-1); }
.rr-cases { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--sim-space-1); }
.rr-case { appearance: none; min-height: 46px; padding: 2px; cursor: pointer; border-radius: var(--look-pill); background: var(--sim-bg-surface); color: var(--sim-label);
  border: calc(2.5px * var(--look-rim)) solid var(--sim-stroke); box-shadow: 0 calc(3px * var(--look-lip)) 0 var(--sim-stroke); font: 700 var(--sim-text-md)/1.1 var(--sim-font-display, var(--sim-font)); }
.rr-case[aria-pressed="true"] { background: color-mix(in oklab, var(--sim-series-5) 26%, var(--sim-bg-surface)); border-color: var(--sim-series-5); box-shadow: 0 calc(1px * var(--look-lip)) 0 var(--sim-series-5); transform: translateY(calc(2px * var(--look-lip))); }
.rr-row { display: grid; grid-template-columns: 34px repeat(6, minmax(0, 1fr)); gap: var(--sim-space-1); align-items: center; }
.rr-name { font: 700 var(--sim-text-xl)/1 var(--sim-font-display, var(--sim-font)); color: var(--rr-i); text-align: center; }
.rr-n { appearance: none; min-height: 44px; padding: 0; cursor: pointer; border-radius: var(--sim-radius-sm); background: var(--sim-bg-surface); color: var(--sim-label);
  border: calc(2.5px * var(--look-rim)) solid var(--rr-c); font: 700 var(--sim-text-lg)/1 var(--sim-font-display, var(--sim-font)); }
.rr-n[aria-pressed="true"] { background: var(--rr-c); color: var(--rr-on); }
.rr-case:focus-visible, .rr-n:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.sim-dom-root--portrait .rr-case { font-size: var(--sim-text-sm); }
`;

export class RingRelationsScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 540;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 560;
  static BEAT_STEP_MAP = [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'Two rings A and B with numbers in them. Number buttons put a number in or out of each set, and the rings move to show overlap, disjoint, subset or equal.';
  static CONTROLS = [];

  css() { return PHONE_TARGETS + VENN_CSS + RB_CSS + TAP_LIGHT_CSS + CSS; }
  stageHeight(st) { return st.portrait ? 300 : 300; }

  async setup() {
    this._rr = { a: [...CASES[0].a], b: [...CASES[0].b], found: new Set(), preset: true };
    await super.setup();
    const c = mountEl(this.root, 'rr-ctrl');
    const row = (id, n) => `<div class="rr-row" style="--rr-c:var(--sim-series-${n});--rr-i:var(--sim-series-${n}-ink);--rr-on:var(--sim-ink-on-${n})"><span class="rr-name">${id}</span>`
      + NUMS.map((x) => `<button type="button" class="rr-n" data-n="${id}${x}" aria-pressed="false" aria-label="${x} in ${id}">${x}</button>`).join('') + '</div>';
    c.innerHTML = `<div class="rr-cases" role="group" aria-label="Cases">${CASES.map((k) => `<button type="button" class="rr-case" data-case="${k.id}" aria-pressed="false">${k.label}</button>`).join('')}</div>${row('A', 1)}${row('B', 4)}`;
    this._ctrl = c;
    this._rrClick = (e) => {
      const k = e.target?.closest?.('[data-case]');
      if (k) { this.load(CASES.find((q) => q.id === k.getAttribute('data-case'))); return; }
      const n = e.target?.closest?.('[data-n]');
      if (n) { const s = n.getAttribute('data-n'); this.flip(s[0].toLowerCase(), Number(s.slice(1))); }
    };
    c.addEventListener('click', this._rrClick);
    this.repaint();
  }

  destroy() { this._ctrl?.removeEventListener?.('click', this._rrClick); super.destroy(); }

  enter(step) { const k = CASES[step]; this._rr.a = [...k.a]; this._rr.b = [...k.b]; this._rr.preset = true; }

  load(k) { const r = this._rr; r.a = [...k.a]; r.b = [...k.b]; r.preset = true; this.repaint(); }

  flip(side, x) {
    const r = this._rr, s = r[side], i = s.indexOf(x), was = relationOf(r.a, r.b);
    if (i >= 0) s.splice(i, 1); else s.push(x);
    r.preset = false;
    this.repaint();
    const rel = relationOf(r.a, r.b);
    if (rel !== was && !r.found.has(rel)) { r.found.add(rel); burst(this.root, 0, this.root.querySelector(`[data-case="${rel}"]`)); }
  }

  /** The rings for the current members. figure: { A: {cx, cy, r}, B: {cx, cy, r} } */
  layout(st) {
    const r = this._rr, rel = relationOf(r.a, r.b), H = st.H - 44, W = st.W, cy = H / 2 + 8;
    const R = Math.min(H * 0.46, W * 0.26);
    if (rel === 'equal') return { rel, A: { cx: W / 2, cy, r: R }, B: { cx: W / 2, cy, r: R } };
    if (rel === 'disjoint') { const d = Math.min(R * 2.3, W * 0.54); return { rel, A: { cx: W / 2 - d / 2, cy, r: R * 0.94 }, B: { cx: W / 2 + d / 2, cy, r: R * 0.94 } }; }
    if (rel === 'overlap') { const d = R * 1.12; return { rel, A: { cx: W / 2 - d / 2, cy, r: R }, B: { cx: W / 2 + d / 2, cy, r: R } }; }
    const big = H * 0.5 - 6, small = big * 0.52, inA = r.a.length <= r.b.length, cx = W / 2;
    const inner = { cx: cx - big * 0.36, cy, r: small }, outer = { cx, cy, r: big };
    return { rel, A: inA ? inner : outer, B: inA ? outer : inner };
  }

  spec(st, L) {
    return vennSpec({ box: { x: 0, y: 0, w: st.W, h: st.H - 44 }, rings: [
      { id: 'A', label: 'A', ...L.A, labelDeg: -90 }, { id: 'B', label: 'B', ...L.B, labelDeg: -90 },
    ] });
  }

  paint(st) {
    const r = this._rr, rel = relationOf(r.a, r.b), both = r.a.filter((x) => r.b.includes(x));
    for (const b of this._ctrl?.querySelectorAll?.('[data-case]') ?? []) b.setAttribute('aria-pressed', String(b.getAttribute('data-case') === rel));
    for (const b of this._ctrl?.querySelectorAll?.('[data-n]') ?? []) {
      const s = b.getAttribute('data-n');
      b.setAttribute('aria-pressed', String(r[s[0].toLowerCase()].includes(Number(s.slice(1)))));
    }
    const miss = r.a.find((x) => !r.b.includes(x)), miss2 = r.b.find((x) => !r.a.includes(x));
    let claim;
    if (rel === 'equal') claim = `A ${SUB} B and B ${SUB} A`;
    else if (miss == null) claim = `A ${SUB} B`;
    else if (miss2 == null) claim = `B ${SUB} A`;
    else claim = `A ${NOT_SUB} B: ${miss} is not in B`;
    const read = `<div class="rb-read" style="top:${st.H - 42}px">A ${CAP} B = ${setText(both)}</div>`;
    const head = `<span class="sv-chip sv-chip--static sv-chip--plain sv-chip--big rb-head">${claim}</span>`;
    return { over: read, head };
  }

  animate(st) {
    const r = this._rr, live = this.live, L = this.layout(st), one = L.rel === 'equal';
    const ring = (id, n, g) => {
      const p = flyTo(live, `ring${id}`, null, { x: g.cx, y: g.cy }, { preset: 'smooth' });
      const q = flyTo(live, `rad${id}`, null, { x: g.r, y: 0 }, { preset: 'smooth' });
      const c = live.shape(`c${id}`, 'circle');
      live.attrs(c, { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: Math.max(4, q.x).toFixed(1) });
      live.css(c, { fill: `color-mix(in oklab, ${tone(n)} 14%, transparent)`, stroke: tone(n), 'stroke-width': 5, 'stroke-dasharray': one && id === 'B' ? '16 16' : null });
      return { p, q };
    };
    const a = ring('A', 1, L.A), b = ring('B', 4, L.B);
    const moving = a.p.moving || b.p.moving || a.q.moving || b.q.moving;
    const V = this.spec(st, L);
    if (!one && !moving && (L.rel === 'overlap' || L.rel === 'subset')) {
      const path = live.shape('both', 'path');
      live.attrs(path, { d: V.regionPath([3]), 'fill-rule': 'evenodd' });
      live.css(path, { fill: `color-mix(in oklab, ${ANY} 30%, transparent)` });
    }
    const name = (id, n, g, text) => liveChip(live, `n${id}`, text, Math.max(26, Math.min(st.W - 26, g.cx)), Math.max(16, g.cy - g.r), { tone: n, cls: 'rb-head' });
    if (one) name('A', 5, L.A, 'A = B');
    else { name('A', 1, L.A, 'A'); name('B', 4, L.B, 'B'); }
    const groups = {};
    for (const x of new Set([...r.a, ...r.b])) {
      const m = (r.a.includes(x) ? 1 : 0) | (r.b.includes(x) ? 2 : 0);
      (groups[one ? 3 : m] ??= []).push(x);
    }
    for (const m of Object.keys(groups)) {
      const list = groups[m].sort((p, q) => p - q);
      const key = Number(m);
      const reg = one ? null : V.region(key);
      const spots = one ? null : [...V.slots(key, list.length, { r: 19, gap: 8 })].sort((p, q) => p.x - q.x || p.y - q.y);
      list.forEach((x, i) => {
        const to = one ? { x: st.W / 2 + (i - (list.length - 1) / 2) * 44, y: L.A.cy } : (spots?.[i] ?? reg?.anchor ?? { x: st.W / 2, y: L.A.cy });
        flyChip(live, `m${x}`, String(x), null, to, { tone: 'plain' });
      });
    }
  }

  testState() { const r = this._rr; return { stage: this.stepIndex ?? 0, rel: relationOf(r.a, r.b), a: setText(r.a), b: setText(r.b) }; }
}
