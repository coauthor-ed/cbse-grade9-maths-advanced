/**
 * ListMergeScene - blk-l02-s04 (Two Lists of Numbers / Reading the Union / Round Two / One Picture, Two Answers).
 * Two lists of numbers, A and B, in one box U. Number chips wait in a tray; the learner places each one in only A,
 * only B or both. A wrong ring is refused and a chip let go outside the rings springs home. Reading beats print the
 * union and the intersection as lists: chips A union B and A intersection B light their region, and a tap on a
 * number in a printed list lights that number in the rings (roster to picture). The state comes from the beat, so a
 * reading beat is right on a cold start: anything the learner left in the tray is placed.
 *
 * Base chain: extends SvgScene
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, vennSvg, ringsSvg, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { simPick } from 'simulations/base/kit/SimPick.js';
import { tapLight } from 'simulations/base/kit/TapLight.js';
import { esc } from 'simulations/base/SimUi.js';
import { tagFirst } from 'simulations/base/kit/SimNarration.js';
import { groupSvg, groupEdgeSvg } from '../L03/VennRegionsBase.js';
import { PHONE_TARGETS } from './PhoneTargets.js';

const MAP = [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]);
const UNION = '\u222a', INTER = '\u2229';
const TITLES = ['Place the numbers', 'Read the union', 'New lists', 'One picture, two answers'];
const ROUNDS = [
  { A: [2, 3, 5, 7], B: [1, 3, 5, 9, 11] },
  { A: [2, 3, 5, 7, 9], B: [3, 5, 9, 11, 13] },
];
const KEYS = ['onlyA', 'both', 'onlyB'];
const MASK = { onlyA: 1, both: 3, onlyB: 2 };
const BY_MASK = { 1: 'onlyA', 2: 'onlyB', 3: 'both' };
const CAP = { onlyA: 'only A', both: 'both', onlyB: 'only B' };
const SLOTCAP = { onlyA: 2, both: 3, onlyB: 3 };
const CHIPS = [
  { id: 'u', label: `A ${UNION} B`, say: 'A union B', targets: ['A|B'], tone: 3 },
  { id: 'i', label: `A ${INTER} B`, say: 'A intersection B', targets: ['A&B'], tone: 5 },
];

const chipsOf = (r) => [...new Set([...r.A, ...r.B])].sort((a, b) => a - b);
const homeOf = (n, r) => (r.A.includes(n) && r.B.includes(n) ? 'both' : r.A.includes(n) ? 'onlyA' : 'onlyB');
const unionOf = (r) => chipsOf(r);
const interOf = (r) => chipsOf(r).filter((n) => homeOf(n, r) === 'both');
const fmtList = (ns) => (ns.length ? `{${ns.join(', ')}}` : '{ }');

const CSS = `
.lm-bin { position: absolute; left: 0; top: 0; box-sizing: border-box; display: flex; flex-wrap: wrap; gap: 5px; align-items: center; align-content: center; justify-content: center; border-radius: 16px; }
.lm-bin.sim-pick--over { outline: 3px dashed var(--sim-accent); outline-offset: -4px; }
.lm-bin:not(.lm-tray) .lm-chip { pointer-events: none; }
.lm-chip { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; width: 42px; height: 44px; padding: 0 4px; background: var(--sim-bg-surface);
  border: calc(2px * var(--look-rim)) solid var(--sim-stroke); border-radius: 12px; font: 800 19px/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); cursor: grab;
  box-shadow: 0 calc(3px * var(--look-lip)) 0 color-mix(in oklab, var(--sim-stroke) 60%, var(--sim-bg-deep)); }
.lm-chip--slot { position: absolute; width: 36px; height: 36px; margin: -18px 0 0 -18px; font-size: 17px; }
.lm-chip[data-dim] { color: color-mix(in oklab, var(--sim-label) 62%, transparent); border-color: color-mix(in oklab, var(--sim-stroke) 45%, transparent); }
.lm-chip[data-hot] { border-color: var(--sim-label); border-width: 4px; transform: scale(1.2); }
.lm-tray { background: var(--sim-bg-surface); box-shadow: inset 0 0 0 2px var(--sim-stroke); }
.lm-lists { position: absolute; left: 0; top: 0; box-sizing: border-box; display: flex; flex-direction: column; gap: 4px; justify-content: center; padding: 4px 10px;
  background: var(--sim-bg-surface); border: calc(2px * var(--look-rim)) solid var(--sim-stroke); border-radius: 14px; pointer-events: auto; }
.lm-line { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 1px; font: 800 var(--sim-text-lg)/1 'Sim Math', var(--sim-font), sans-serif; color: var(--sim-label); }
.lm-line[data-dim] { color: color-mix(in oklab, var(--sim-label) 62%, transparent); }
.lm-line span { padding: 0 1px; }
.lm-num { all: unset; box-sizing: border-box; min-width: 25px; min-height: 40px; display: inline-flex; align-items: center; justify-content: center; border-radius: 10px; cursor: pointer; font: 800 var(--sim-text-lg)/1 var(--sim-font-display, var(--sim-font)); }
.lm-num[aria-pressed="true"] { background: color-mix(in oklab, var(--sim-accent) 24%, var(--sim-bg-surface)); box-shadow: inset 0 0 0 2px var(--sim-accent); }
.lm-num:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 1px; }
`;

export class ListMergeScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static HEIGHT = 600;
  static PORTRAIT_HEIGHT = 660;
  static ARIA_LABEL = 'Two lists of numbers, A and B, in one box. Place each number in only A, only B or both. Then the union and '
    + 'the intersection are printed as lists: a chip lights its region, and a number in a list lights in the rings.';
  static CONTROLS = [];

  css() { return PHONE_TARGETS + VENN_CSS + CSS; }
  stageHeight(st) { return st.portrait ? 430 : 450; }

  async setup() {
    this.where = {};
    this.round = 0;
    this._found = [false, false];
    this._hot = null;
    this.tl = tapLight({ label: 'Sets', chips: [], onChange: () => { this._hot = null; this.repaint(); } });
    await super.setup();
    this.tl.mount(this.root, this);
    this.pick = simPick(this.root, {
      items: '[data-item]', targets: '[data-bin]', settle: 'spring',
      targetAt: (pt) => this.targetAt(pt),
      canDrop: (id, bin) => this.canDrop(id, bin),
      onDrop: (id, bin) => this.dropped(id, bin),
    });
    this.root.addEventListener('click', (e) => {
      const b = e.target.closest?.('[data-num]');
      if (!b) return;
      const n = Number(b.dataset.num);
      this._hot = this._hot === n ? null : n;
      this.repaint();
    });
    this.enter(this.stepIndex ?? 0);
    this.repaint();
  }

  destroy() { this.pick?.destroy?.(); this.tl?.destroy(); super.destroy(); }

  busy() { return super.busy() || !!this.pick?.settling; }

  isReading(step = this.stepIndex) { return step === 1 || step === 3; }

  enter(step) {
    if (!this.tl) return;
    const r = step >= 2 ? 1 : 0;
    if (r !== this.round) { this.round = r; this.where = {}; }
    if (step === 0 || step === 2) { if (!this.trayCount() && step !== (this._stepWas ?? -1)) this.where = {}; }
    this._hot = null;
    if (this.isReading(step)) for (const n of chipsOf(ROUNDS[r])) this.where[n] = homeOf(n, ROUNDS[r]);
    this.tl.set({ chips: this.isReading(step) ? CHIPS : [], lit: step === 1 ? 'u' : step === 3 ? 'i' : null });
    this._stepWas = step;
  }

  // -- input ----------------------------------------------------------------
  stagePt(pt) {
    const svg = this.sv?.wrap?.querySelector('.sv-main');
    const m = svg?.getScreenCTM?.();
    if (!m || typeof DOMPoint !== 'function') return null;
    return new DOMPoint(pt.clientX, pt.clientY).matrixTransform(m.inverse());
  }

  targetAt(pt) {
    const p = this.stagePt(pt);
    if (!p) return undefined;
    const m = this.spec(this.sv).regionOf(p);
    if (m == null) return undefined;
    return BY_MASK[m] ?? null;
  }

  canDrop(id, bin) {
    if (bin === 'tray') return true;
    return homeOf(Number(id), ROUNDS[this.round]) === bin;
  }

  dropped(id, bin) {
    const n = Number(id);
    if (bin === 'tray') delete this.where[n]; else this.where[n] = bin;
    this.repaint();
    if (!this.trayCount() && !this._found[this.round]) {
      this._found[this.round] = true;
      const V = this.spec(this.sv), a = V.region(3).anchor;
      this.celebrate(a.x, a.y);
    }
  }

  // -- geometry -------------------------------------------------------------
  footH(st) { return st.portrait ? 112 : 100; }
  boxRect(st) { return { x: 3, y: 3, w: st.W - 6, h: st.H - this.footH(st) - 14 }; }
  footRect(st) { const h = this.footH(st); return { x: 3, y: st.H - h - 2, w: st.W - 6, h }; }

  spec(st) {
    const key = `${st.W}|${st.H}`;
    if (this._vk === key) return this._v;
    this._vk = key;
    this._v = vennSpec({
      box: this.boxRect(st), axis: 'x', pad: 8, labelRoom: 12, overlap: 0.44, labelGap: 18,
      rings: [{ id: 'A', label: 'A', labelDeg: st.portrait ? -155 : -128 }, { id: 'B', label: 'B', labelDeg: st.portrait ? -25 : -52 }],
    });
    return this._v;
  }

  slotPoints(V, mask, count) {
    const cap = SLOTCAP[BY_MASK[mask]] ?? 3;
    const reg = V.region(mask), from = mask === 3 ? reg.anchor : { x: reg.anchor.x, y: reg.anchor.y - 8 };
    return V.slots(mask, cap, { r: 19, gap: 4, from }).slice(0, Math.max(0, count));
  }

  /** The bin div for a region: a rect round its own chip slots, so the three bins never overlap. */
  binRect(V, mask) {
    const pts = this.slotPoints(V, mask, SLOTCAP[BY_MASK[mask]]);
    const b = V.region(mask).bbox;
    if (!pts.length) return { x: b.x, y: b.y, w: b.w, h: b.h };
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    const x0 = Math.min(...xs) - 26, x1 = Math.max(...xs) + 26, y0 = Math.min(...ys) - 28, y1 = Math.max(...ys) + 28;
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  bin(id, r, inner, cls = '') {
    return `<div class="lm-bin sv-hit${cls ? ` ${cls}` : ''}" data-bin="${id}" style="transform:translate(${r.x.toFixed(1)}px,${r.y.toFixed(1)}px);width:${r.w.toFixed(1)}px;height:${r.h.toFixed(1)}px">${inner}</div>`;
  }

  chipEl(n, pos, on) {
    const style = pos ? ` style="left:${pos.x.toFixed(1)}px;top:${pos.y.toFixed(1)}px"` : '';
    const st = on === false ? ' data-dim="1"' : '';
    const hot = this._hot === n ? ' data-hot="1"' : '';
    return `<div class="lm-chip${pos ? ' lm-chip--slot' : ''}" data-item="${n}"${st}${hot}${style}>${n}</div>`;
  }

  chipsIn(key, V, rect, litMasks) {
    const R = ROUNDS[this.round];
    if (key === 'tray') return chipsOf(R).filter((n) => !this.where[n]).map((n) => this.chipEl(n)).join('');
    const mask = MASK[key], ns = chipsOf(R).filter((n) => this.where[n] === key), pts = this.slotPoints(V, mask, ns.length);
    const on = this._hot != null ? false : litMasks ? litMasks.has(mask) : undefined;
    return ns.map((n, i) => this.chipEl(n, pts[i] ? { x: pts[i].x - rect.x, y: pts[i].y - rect.y } : null, this._hot === n ? undefined : on)).join('');
  }

  trayCount() { return chipsOf(ROUNDS[this.round]).filter((n) => !this.where[n]).length; }

  counts() {
    const c = { onlyA: 0, both: 0, onlyB: 0 };
    for (const n of Object.keys(this.where)) { const k = this.where[n]; if (c[k] != null) c[k]++; }
    return c;
  }

  listHtml(st) {
    const F = this.footRect(st), R = ROUNDS[this.round], id = this.tl.chip()?.id;
    const line = (name, ns, on) => `<div class="lm-line"${on ? '' : ' data-dim="1"'}><span>${esc(name)} = {</span>${ns.map((n, i) => `<button type="button" class="lm-num" data-num="${n}" aria-pressed="${this._hot === n}" aria-label="Light ${n} in the rings">${n}</button>${i < ns.length - 1 ? '<span>,</span>' : ''}`).join('')}<span>}</span></div>`;
    return `<div class="lm-lists sv-hit" style="transform:translate(${F.x}px,${F.y}px);width:${F.w}px;height:${F.h}px">`
      + line(`A ${UNION} B`, unionOf(R), id !== 'i') + line(`A ${INTER} B`, interOf(R), id !== 'u') + '</div>';
  }

  paint(st) {
    const step = this.stepIndex ?? 0, R = ROUNDS[this.round], C = this.counts(), V = this.spec(st), reading = this.isReading(step);
    const g = this.tl?.any() ? { masks: V.exprMask(this.tl.lit()[0]), tone: this.tl.chip().tone } : null;
    let head = chip(TITLES[step] ?? '', 0, 0, { tone: 'plain', size: 'big', static: true });
    head += tagFirst(chip(`A = ${fmtList(R.A)}`, 0, 0, { tone: 1, static: true }), 'list-a');
    head += tagFirst(chip(`B = ${fmtList(R.B)}`, 0, 0, { tone: 4, static: true }), 'list-b');

    const out = vennSvg(V, { boxLabel: 'U', tint: g ? 0.08 : 0.16 });
    let svg = out.svg, over = out.over;
    if (g) svg += groupSvg(V, g, 'lm') + ringsSvg(V, {}) + groupEdgeSvg(V, g);
    for (const key of KEYS) {
      const mask = MASK[key], b = this.binRect(V, mask), pts = this.slotPoints(V, mask, SLOTCAP[key]);
      const cx = pts.length ? (Math.min(...pts.map((p) => p.x)) + Math.max(...pts.map((p) => p.x))) / 2 : V.region(mask).anchor.x;
      const top = pts.length ? Math.min(...pts.map((p) => p.y)) : V.region(mask).anchor.y;
      over += chip(`${CAP[key]}: ${C[key]}`, cx, top - 36, { tone: 'plain', size: 'sm' });
      over += this.bin(key, b, this.chipsIn(key, V, b, g?.masks));
    }
    if (reading) over += this.listHtml(st);
    else over += this.bin('tray', this.footRect(st), this.chipsIn('tray', V, this.footRect(st)), ' lm-tray');
    return { svg, over, head, floor: st.H - 1 };
  }

  testState() {
    const C = this.counts(), R = ROUNDS[this.round], u = unionOf(R), x = interOf(R);
    return {
      stage: this.stepIndex, round: this.round, onlyA: C.onlyA, both: C.both, onlyB: C.onlyB, counts: `${C.onlyA},${C.both},${C.onlyB}`,
      placed: Object.keys(this.where).length, tray: this.trayCount(), chip: this.tl.chip()?.id ?? null, hot: this._hot,
      union: u.join(','), inter: x.join(','), unionN: u.length, interN: x.length,
    };
  }
}
