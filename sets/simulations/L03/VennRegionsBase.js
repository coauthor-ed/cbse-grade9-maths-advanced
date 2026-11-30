/**
 * VennRegionsBase - the shared base of the sets bundle's shading scenes: L03 DeMorganScene-union,
 * DeMorganScene-intersection and RegionLightScene-difference, L05 ThreeRingReaderScene and
 * L09 DeMorganScene-l09. One box U, one to three rings, a chip set per region and a small layer
 * machine (layers laid down, merged, crossed, reset) with a staggered hatch wipe per layer.
 *
 * A subclass's configure() returns:
 *   rings      [{ id, label }]                     1-3 rings; the bit order is the array order (A = 1)
 *   chips      { [mask]: [labels] }                one label per chip; mask bit i = ring i, 0 = outside all.
 *                                                 May be a function (L09 swaps its chip set).
 *   chipKey    ''                                  changes when the chip set changes (slots re-lay)
 *   chipR, gap                                     slot radius and gap for V.slots
 *   layers     [{ id, label, expr, tone, hatch }]  one shade layer each; expr is an ASCII set expression
 *   mergeFrom  ['ap', 'bp']                       the layers the merge button merges (omit for no merge)
 *   mergeMode  'region' | 'cross'                 'region': one merged region; 'cross': both layers down
 *                                                 and the crossing picked out
 *   regionOrder [1, 3, 2, 0]                       mask order for the reading a test takes
 *   box        (st) => { x, y, w, h }             the U box in stage px (default: the stage minus the foot)
 *   spec       {}                                  extra vennSpec options (overlap, axis, ...)
 *   tap        { label, chips }                    a TapLight row under the figure (see below). Omit for none
 *   row        false                               no layer buttons (the default with tap)
 *
 * What is lit: a chip that is lit wins, else every layer that is down. Each lit group is drawn the same way:
 * a stronger tint of its tone, a thick outline round the group, the other regions pale, their chips
 * readable but stepped back. A flood of gold is gone: tone comes from the chip or the layer (default accent).
 * The state comes from the beat and the chips, never from having walked the beats, so a cold landing is right.
 * A TapLight chip: { id, label, say, tone, targets }. A target is one of:
 *   a set expression ("A-B", "(A|B)'")   lights those regions
 *   'm:7'                                lights that chip (the label '7') and steps the other chips back
 *   'hatch'                              draws the regions as stripes on a pale tint (A' and B' are stripes
 *                                        in every scene of the module)
 * A layer takes hatch: true for the same stripes. In a beat: this.tl.set({ lit: 'id' }), this.tl.reset().
 *
 * What this base owns: the spec (rebuilt per stage size), the chip slots, the chip marks drawn on top of
 * every hatch, the layer machine and the wipes. A subclass supplies the chip set, the layers, the per-beat
 * defaults, the prompt and anything extra (a switch, a member strip, its own buttons). It must NOT define
 * onBeatChange, re-assign this._s, or move a chip between regions by hand: a chip's region comes from
 * V.slots(mask, ...), never from a hand-placed position.
 *
 * Calls a subclass makes: down(id), putLayer(id, on), toggleLayer(id), merge(on), resetLayers(),
 *   startPop(), layerRowHtml(), litLabels(), litGroups(), litSvg(V), testState().
 * Hooks a subclass may override: configure(), beatDefault(step), headHtml(st), overHtml(st, V),
 *   onLayerButton(id), itemLook(label, point), itemMarkup(V, label, point), promptFor(step).
 */
import { SvgScene, chip, cushionCircle } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { vennSpec, vennSvg, ringsSvg, regionSweepSvg, regionColor, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { ease, pop } from 'simulations/base/kit/SimAnim.js';
import { spotlight } from 'simulations/base/kit/SimFocusSvg.js';
import { tapLight } from 'simulations/base/kit/TapLight.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const SWEEP = 1.0;      // one hatch wipe
const LAG = 0.3;        // between two wipes in the same play
const START = 0.12;
const TAIL = 0.2;
const POP_AT = 0.15;    // the chips' arrival
const POP_LAG = 0.05;
export const MERGE = '@merge';      // the queue entry for a merged region
export const CROSS = '@cross';      // the queue entry for the crossing of the two layers
const DIM = 'color-mix(in oklab, var(--sim-label) 40%, transparent)';
const seg = (t, a, len) => Math.max(0, Math.min(1, (t - a) / len));
const f1 = (v) => (Math.round(v * 10) / 10).toString();

/** The style a subclass returns from itemLook to dim a chip that is not part of the answer. */
export const DIMMED = { edge: DIM, ink: DIM };
/** A chip outside what is lit: stepped back, and the digit still reads (4.6:1 in the light theme). */
export const DIM_READ = {
  edge: 'color-mix(in oklab, var(--sim-label) 34%, transparent)',
  ink: 'color-mix(in oklab, var(--sim-label) 62%, transparent)',
};

const toneCol = (t) => (typeof t === 'number' ? `var(--sim-series-${t})` : `var(--sim-${t})`);
const toneInk = (t) => (typeof t === 'number' ? `var(--sim-series-${t}-ink)` : `var(--sim-${t})`);
const arcD = (a) => {
  const P = { x: a.cx + Math.cos(a.a0) * a.r, y: a.cy + Math.sin(a.a0) * a.r };
  const sweep = a.ccw ? 0 : 1, span = Math.abs(a.a1 - a.a0);
  if (span > Math.PI * 2 - 1e-6) {
    const H = { x: a.cx - Math.cos(a.a0) * a.r, y: a.cy - Math.sin(a.a0) * a.r };
    return `M${f1(P.x)} ${f1(P.y)}A${f1(a.r)} ${f1(a.r)} 0 1 ${sweep} ${f1(H.x)} ${f1(H.y)}A${f1(a.r)} ${f1(a.r)} 0 1 ${sweep} ${f1(P.x)} ${f1(P.y)}`;
  }
  const Q = { x: a.cx + Math.cos(a.a1) * a.r, y: a.cy + Math.sin(a.a1) * a.r };
  return `M${f1(P.x)} ${f1(P.y)}A${f1(a.r)} ${f1(a.r)} 0 ${span > Math.PI ? 1 : 0} ${sweep} ${f1(Q.x)} ${f1(Q.y)}`;
};

/** The outline of a group of regions: every arc with a lit region on one side only, plus the box edge
 *  when the outside is lit. The kit's region paths would also stroke the lines inside the group. */
export function litEdge(V, masks) {
  const on = V.masks(masks);
  let d = '';
  for (const m of on) {
    for (const loop of V.loops(m)) {
      for (const seg of loop) {
        if (seg.rect) {
          const { x, y, w, h } = seg.rect, q = Math.min(seg.rect.rx ?? 0, w / 2, h / 2);
          d += `M${f1(x + q)} ${f1(y)}H${f1(x + w - q)}A${q} ${q} 0 0 1 ${f1(x + w)} ${f1(y + q)}V${f1(y + h - q)}A${q} ${q} 0 0 1 ${f1(x + w - q)} ${f1(y + h)}H${f1(x + q)}A${q} ${q} 0 0 1 ${f1(x)} ${f1(y + h - q)}V${f1(y + q)}A${q} ${q} 0 0 1 ${f1(x + q)} ${f1(y)}Z`;
          continue;
        }
        const ring = V.rings.find((r) => Math.abs(r.cx - seg.cx) < 0.01 && Math.abs(r.cy - seg.cy) < 0.01 && Math.abs(r.r - seg.r) < 0.01);
        if (ring && on.has(m ^ ring.bit)) continue;
        d += arcD(seg);
      }
    }
  }
  return d;
}

/** Stripes for a hatched group: one pattern per call site id. Flat, no glow. */
export function hatchDefs(id, tone, angle, o = {}) {
  return `<defs><pattern id="${id}" width="${o.gap ?? 12}" height="${o.gap ?? 12}" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})">`
    + `<line x1="6" y1="0" x2="6" y2="${o.gap ?? 12}" style="stroke:${toneCol(tone)};stroke-width:${o.w ?? 3.5};stroke-opacity:${o.alpha ?? 0.7}"/></pattern></defs>`;
}

/** One lit group as SVG: the tint or the stripes, then the outline. */
export function groupSvg(V, g, key = 'vr') {
  const d = V.regionPath(g.masks);
  if (!d) return '';
  const c = toneCol(g.tone);
  let s = `<path d="${d}" fill-rule="evenodd" style="fill:color-mix(in oklab, ${c} ${g.hatch ? 12 : 34}%, transparent)"/>`;
  if (g.hatch) {
    const id = `${key}-h${String(g.tone)}`;
    s += hatchDefs(id, g.tone, g.angle ?? 45) + `<path d="${d}" fill-rule="evenodd" style="fill:url(#${id})"/>`;
  }
  return s;
}

/** The outline of a lit group, drawn after the ring lines so it sits on top of them. */
export function groupEdgeSvg(V, g) {
  const e = litEdge(V, g.masks);
  return e ? `<path d="${e}" style="fill:none;stroke:${toneInk(g.tone)};stroke-width:6;stroke-linecap:round;stroke-linejoin:round"/>` : '';
}

const VN_BASE_CSS = `
.vn-row { position: absolute; inset: auto 0 6px 0; display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; pointer-events: auto; }
.vn-btn { font: 700 var(--sim-text-md)/1.25 var(--sim-font, sans-serif); color: var(--sim-label); background: var(--sim-bg-surface);
  border: 2px solid var(--sim-stroke); border-radius: 999px; padding: 8px 15px; min-height: 40px; cursor: pointer; }
.vn-btn[aria-pressed="true"] { background: var(--sim-accent); color: var(--sim-ink-on-accent, var(--sim-bg-deep)); border-color: var(--sim-accent); }
.vn-btn:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.vn-btn--sym { font-family: var(--sim-font); }
`;

export class VennRegionsBase extends SvgScene {
  static BEAT_STEP_MAP = [{ idx: 0, dwellMs: null }];
  static ARIA_LABEL = 'A Venn diagram in a box U with number chips in its regions. Buttons under the box lay a set down over the region it selects.';
  static CONTROLS = [];
  static HEIGHT = 540;
  static PORTRAIT_HEIGHT = 540;

  css() { return PHONE_TARGETS + VENN_CSS + VN_BASE_CSS; }
  stageHeight(st) { return st.portrait ? 540 : 430; }

  /** Subclass hook: the whole layout config (see the header). */
  configure() { return {}; }

  async setup() {
    this._s = { chipR: 16, gap: 6, layers: [], chips: {}, ...this.configure() };
    if (this._s.tap) {
      this.tl = tapLight({ label: this._s.tap.label, chips: this._s.tap.chips, onChange: () => this.repaint() });
      this._s.row ??= false;
    }
    this._down = new Set();
    this._fresh = [];
    this._merged = false;
    this._crossed = false;
    this._popAt = null;
    await super.setup();
    this.tl?.mount(this.root, this);
    // One delegated handler for the whole button row: the overlay is re-rendered on every repaint.
    this.root.addEventListener('click', (e) => {
      const b = e.target.closest?.('[data-layer]');
      if (b && this.root.contains(b)) this.onLayerButton(b.dataset.layer);
    });
  }

  destroy() { this.tl?.destroy(); super.destroy(); }

  // ---- beats -------------------------------------------------------------------------------

  enter(step) {
    this._fresh = [];
    this.beatDefault(step);
    if (step === 0 || this._s.popEveryBeat) this.startPop();
    else this.refresh();
  }

  /** Subclass hook: the layers this beat starts with, laid down without lifting the learner's own. */
  beatDefault(step) {}

  /** The chips arrive staggered, on the live layer; the settled paint takes over when it ends. */
  startPop() {
    this._popAt = 0;
    this._popLag = Math.min(POP_LAG, 1.2 / Math.max(1, this.popCount()));
    const len = POP_AT + this.popCount() * this._popLag + 0.6;
    this.repaint();
    this.play(len);
    this.after(len - 0.05, () => { this._popAt = null; this.refresh(); });
  }

  popCount() { return this.slots(this.spec(this.sv)).size; }

  // ---- the layer machine -------------------------------------------------------------------

  layer(id) { return (this._s.layers ?? []).find((l) => l.id === id); }

  down(id) { this._down.add(id); if (!this._fresh.includes(id)) this._fresh.push(id); return this; }

  lift(id) { this._down.delete(id); this._fresh = this._fresh.filter((x) => x !== id); return this; }

  liftAll() { for (const id of [...this._down]) this.lift(id); this._merged = false; this._crossed = false; return this; }

  putLayer(id, on) {
    if (!this.layer(id)) return;
    this._merged = false;
    if (on) this.down(id); else this.lift(id);
    this.refresh();
  }

  toggleLayer(id) { this.putLayer(id, !this._down.has(id)); }

  /** "Keep both": the two hatch layers as one merged region, or (mergeMode 'cross') both down with the
   *  crossing picked out. */
  merge(on) {
    const from = this._s.mergeFrom;
    if (!from?.length) return;
    if (!on) {
      this._merged = false;
      this._crossed = false;
      this._fresh = this._fresh.filter((x) => x !== MERGE && x !== CROSS);
      this.refresh();
      return;
    }
    this._down = new Set(from);
    if (this._s.mergeMode === 'cross') { this._merged = false; this._crossed = true; this._fresh = [CROSS]; }
    else { this._crossed = false; this._merged = true; this._fresh = [...from.filter((id) => !this._fresh.includes(id)), MERGE]; }
    this.refresh();
  }

  resetLayers() { this._down = new Set(); this._fresh = []; this._merged = false; this._crossed = false; }

  /** Repaint and run the clock for the wipes queued in _fresh. Nothing fresh: no clock at all. */
  refresh() {
    const n = this._fresh.length;
    this.repaint();
    if (!n) return;
    const len = START + (n - 1) * LAG + SWEEP + TAIL;
    this.play(len);
    this.after(len - 0.05, () => { this._fresh = []; this.repaint(); });
  }

  // ---- masks -------------------------------------------------------------------------------

  masksOf(id) { const l = this.layer(id); return l ? [...this.spec(this.sv).exprMask(l.expr)] : []; }

  unionOf(ids) {
    const V = this.spec(this.sv), s = new Set();
    for (const id of ids) for (const m of V.exprMask(this.layer(id)?.expr ?? '')) s.add(m);
    return s;
  }

  intersectOf(ids) {
    const sets = (ids ?? []).map((id) => this.masksOf(id));
    return sets.length ? sets.reduce((a, b) => a.filter((m) => b.includes(m))) : [];
  }

  /** What is down, settled: the state a test reads, independent of any wipe in flight. */
  litMasks() { return this.unionOf(this._s.mergeFrom && this._merged ? this._s.mergeFrom : [...this._down]); }

  litLabels() {
    const V = this.spec(this.sv), on = this.litMasks();
    return [...this.slots(V)].filter(([, p]) => on.has(p.mask)).map(([lb]) => lb);
  }

  /** What the settled paint shades: every layer down except the ones whose wipe is still in flight. */
  paintMasks() {
    if (!this.isPlaying()) return this.litMasks();
    if (this._fresh.includes(MERGE)) return new Set();
    return this.unionOf([...this._down].filter((id) => !this._fresh.includes(id)));
  }

  // ---- what is lit -------------------------------------------------------------------------

  /** Lit groups, settled: [{ masks: Set, tone, hatch }]. A lit chip wins; else the layers that are down. */
  litGroups() {
    const V = this.spec(this.sv);
    if (this.tl?.any()) {
      const ts = this.tl.lit(), masks = new Set();
      for (const t of ts) if (t !== 'hatch' && !t.startsWith('m:')) for (const m of V.exprMask(t)) masks.add(m);
      return masks.size ? [{ masks, tone: this.tl.chip()?.tone ?? 'accent', hatch: ts.includes('hatch') }] : [];
    }
    const fresh = this.isPlaying() ? this._fresh : [];
    return [...this._down].filter((id) => !fresh.includes(id)).map((id) => {
      const l = this.layer(id);
      return { masks: new Set(this.masksOf(id)), tone: l?.tone ?? this._s.shadeTone ?? 'accent', hatch: l?.hatch === true };
    });
  }

  /** Every region lit now, whatever group it is in. */
  litNow() {
    const s = new Set();
    for (const g of this.litGroups()) for (const m of g.masks) s.add(m);
    return s;
  }

  /** Member labels a chip lights ('m:7' gives '7'). */
  litMembers() { return (this.tl?.lit() ?? []).filter((t) => t.startsWith('m:')).map((t) => t.slice(2)); }

  /** The lit groups' art, with the ring lines over the tints and the outlines over the ring lines. */
  litSvg(V) {
    const gs = this.litGroups();
    if (!gs.length) return '';
    return gs.map((g, i) => groupSvg(V, g, `vr${i}`)).join('') + ringsSvg(V, {}) + gs.map((g) => groupEdgeSvg(V, g)).join('');
  }

  // ---- the figure --------------------------------------------------------------------------

  spec(st) {
    const key = `${this.chipKey()}|${st.W}|${st.H}`;
    if (this._vk === key) return this._v;
    this._vk = key;
    const foot = this._s.row === false ? 16 : (st.portrait ? 126 : 78);
    const box = this._s.box ? this._s.box(st) : { x: 8, y: 8, w: st.W - 16, h: st.H - foot };
    this._v = vennSpec({ box, rings: this._s.rings, ...(this._s.spec ?? {}) });
    return this._v;
  }

  /** What the chip set keys on: a plain string, or a function for a set the learner swaps. */
  chipKey() { return typeof this._s.chipKey === 'function' ? this._s.chipKey() : (this._s.chipKey ?? ''); }

  /** label -> slot point, one entry per chip. The region comes from the mask, never from a position. */
  slots(V) {
    const key = `${this.chipKey()}|${f1(V.box.x)},${f1(V.box.y)},${f1(V.box.w)},${f1(V.box.h)}`;
    if (this._sk === key) return this._slots;
    this._sk = key;
    const chips = typeof this._s.chips === 'function' ? this._s.chips() : this._s.chips;
    const map = new Map();
    for (const [ms, labels] of Object.entries(chips ?? {})) {
      const mask = Number(ms);
      const sl = V.slots(mask, labels.length, { r: this._s.chipR, gap: this._s.gap });
      labels.forEach((lb, i) => map.set(String(lb), { x: sl[i].x, y: sl[i].y, r: sl.r, mask }));
    }
    this._slots = map;
    return map;
  }

  /** A subclass's look for one chip. The default steps back what is not lit. */
  itemLook(label, point) {
    const ms = this.litMembers();
    if (ms.length) return ms.includes(String(label)) ? { edge: 'var(--sim-label)', k: 1.25 } : DIM_READ;
    const on = this.litNow();
    if (!on.size) return null;
    return on.has(point.mask) ? null : DIM_READ;
  }

  /** The mark for one item, centred on (0, 0). */
  itemMarkup(V, label, point) {
    const s = this.itemLook(label, point) ?? {};
    const rr = Math.max(8, point.r) * (s.k ?? 1);
    return cushionCircle(0, 0, rr, 'var(--sim-bg-surface)', { lift: 2, gloss: false })
      + `<circle r="${f1(rr - 1.5)}" fill="none" style="stroke:${s.edge ?? regionColor(V, {}, point.mask) ?? 'var(--sim-stroke)'}" stroke-width="3"/>`
      + `<text y="${f1(rr * 0.36)}" text-anchor="middle" style="fill:${s.ink ?? 'var(--sim-label)'};font-size:${Math.round(rr * 0.95)}px">${esc(String(label))}</text>`;
  }

  itemMarks(V) {
    let s = '';
    for (const [lb, p] of this.slots(V)) s += `<g transform="translate(${f1(p.x)} ${f1(p.y)})">${this.itemMarkup(V, lb, p)}</g>`;
    return s;
  }

  paint(st) {
    const V = this.spec(st);
    const extra = typeof this._s.venn === 'function' ? this._s.venn(this) : (this._s.venn ?? {});
    const any = this.litNow().size > 0;
    const out = vennSvg(V, { tint: any ? 0.08 : 0.16, ...extra, boxLabel: this._s.boxLabel ?? 'U' });
    return {
      svg: out.svg + this.litSvg(V) + (this._popAt == null ? this.itemMarks(V) : ''),
      over: out.over + this.overHtml(st, V) + this.layerRowHtml(),
      head: this.headHtml(st),
    };
  }

  headHtml(st) { return chip(this.promptFor(this.stepIndex) ?? '', 0, 0, { tone: 'plain', size: 'big', static: true }); }
  promptFor(step) { return this._s.prompts?.[step] ?? ''; }
  overHtml(st, V) { return ''; }

  animate(st, t) {
    const V = this.spec(st), live = this.live;
    if (this._popAt != null) {
      let i = 0;
      for (const [lb, p] of this.slots(V)) {
        const pr = pop(t - this._popAt - i * (this._popLag ?? POP_LAG)), sc = pr ? pr.scale : 0;
        const g = live.shape(`c${lb}`, 'g', { html: this.itemMarkup(V, lb, p) });
        live.attrs(g, { transform: `translate(${f1(p.x)} ${f1(p.y)}) scale(${Math.max(0.001, sc).toFixed(3)})` });
        i++;
      }
    }
    if (!this.isPlaying() || !this._fresh.length) return;
    const angle = st.portrait ? 90 : 0;
    this._fresh.forEach((id, i) => {
      const u = ease.smooth(seg(t, START + i * LAG, SWEEP));
      if (u <= 0) return;
      if (id === MERGE) {
        if (this._s.mergeMode !== 'cross') regionSweepSvg(live, 'mg', V, this.unionOf(this._s.mergeFrom), u, { tone: this._s.mergeTone ?? 'accent', angle });
        return;
      }
      if (id === CROSS) {
        const d = V.regionPath(this.intersectOf(this._s.mergeFrom));
        if (d) spotlight(live, 'cr', d, 0.5, { edge: 'var(--sim-accent)' });
        return;
      }
      const l = this.layer(id);
      if (l) regionSweepSvg(live, id, V, this.masksOf(id), u, { tone: l.tone ?? this._s.shadeTone ?? 'accent', hatch: l.hatch === true, angle });
    });
  }

  // ---- the buttons -------------------------------------------------------------------------

  btn(id, label, on, sym) {
    return `<button type="button" class="vn-btn${sym ? ' vn-btn--sym' : ''}" data-layer="${id}" aria-pressed="${on ? 'true' : 'false'}">${esc(label)}</button>`;
  }

  layerRowHtml() {
    if (this._s.row === false) return '';
    const out = (this._s.layers ?? []).map((l) => this.btn(l.id, l.label, this._down.has(l.id), l.sym));
    if (this._s.mergeFrom?.length) out.push(this.btn(MERGE, this._s.mergeLabel ?? 'Keep both', this._merged || this._crossed));
    for (const b of this._s.extraButtons ?? []) out.push(this.btn(b.id, b.label, !!b.down?.(this)));
    out.push(this.btn('reset', this._s.resetLabel ?? 'Reset', false));
    return `<div class="vn-row">${out.join('')}</div>`;
  }

  onLayerButton(id) {
    if (id === 'reset') { this.resetLayers(); this.refresh(); return; }
    if (id === MERGE) { this.merge(!this._merged && !this._crossed); return; }
    this.toggleLayer(id);
  }

  // ---- tests -------------------------------------------------------------------------------

  /** The reading a test takes: per-region chips, the lit set, the layer state. */
  testState() {
    const V = this.spec(this.sv);
    const order = this._s.regionOrder ?? Object.keys(this._s.chips ?? {}).map(Number).sort((a, b) => a - b);
    const chips = typeof this._s.chips === 'function' ? this._s.chips() : this._s.chips;
    const byRegion = order.filter((m) => chips?.[m]?.length).map((m) => (chips[m] ?? []).join(',')).join('|');
    const lit = this.litLabels();
    return {
      stage: this.stepIndex, down: [...this._down].join(','), merged: this._merged, crossed: this._crossed,
      byRegion, total: this.slots(V).size, lit: lit.join(','), litCount: lit.length,
      text: (this.root?.textContent ?? '').replace(/\s+/g, ' '),
    };
  }
}