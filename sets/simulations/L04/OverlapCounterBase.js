/**
 * OverlapCounterBase - the shared two-rings-in-a-box figure for the L04 counting scenes.
 *
 *   The base owns the picture: exact ring sizes from the counts, one disc per person (packed clear of the
 *   region's count pill), the count pills, the lit regions (LitRegions), the big worked line, the in-scene
 *   control row and the TapLight row of formula chips. A mount is a beat plan plus its own control.
 *
 *   this.setTotals({ u, a, b, bDrawn });  this.setOverlap(y);  this.setRegion(name, value | null);
 *   this.beatLit = [...]                  expressions the beat lights; the locked chip wins over it
 *   this.tl.set({ chips, lit })           the chips of a beat
 *   this.setLine(html, tone)              the worked line under the picture
 *
 *   Subclass hooks: applyBeat(step), tagsFor(step), crowdFor(name, C).
 *   Targets are expressions on ring ids A, B: 'A', 'B', 'A&B', 'A|B', 'A-B', "(A|B)'", '(A-B)|(B-A)'.
 *   Lit state comes from the beat and the chips, never from having walked the beats.
 */
import { SvgScene, chip, fill } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, vennSvg, regionColor, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { tapLight } from 'simulations/base/kit/TapLight.js';
import { litRegionsSvg, SAY_CSS } from './LitRegions.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

export const OC_REGIONS = ['outside', 'a-only', 'both', 'b-only'];
export const OC_MASK = { outside: 0, 'a-only': 1, 'b-only': 2, both: 3 };
export const OC_NAME = { 0: 'outside', 1: 'a-only', 2: 'b-only', 3: 'both' };

/** Add data-narr to the kit's ring-label chip with this text (attribute only). */
export function tagLabelChip(over, text, id) {
  const at = over.indexOf(`>${text}<`);
  if (at < 0) return over;
  const start = over.lastIndexOf('<span', at);
  if (start < 0) return over;
  return over.slice(0, start + 5) + ` data-narr="${id}"` + over.slice(start + 5);
}

/** Add data-narr to the kit's line of ring i (drawn after its lip; attribute only). */
export function tagRingLine(svg, V, i, id) {
  const R = V.rings[i], n = (v) => (Math.round(v * 10) / 10).toString();
  const open = `<circle cx="${n(R.cx)}" cy="${n(R.cy)}" r="${n(R.r)}"`;
  const at = svg.lastIndexOf(open);
  return at < 0 ? svg : `${svg.slice(0, at)}<circle data-narr="${id}"${svg.slice(at + 7)}`;
}
const PAD = 22, LAB = 36;
const PILL = { hw: 30, hh: 19 }, PILL_SM = { hw: 22, hh: 16 };

export class OverlapCounterBase extends SvgScene {
  static BEAT_STEP_MAP = [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'Two overlapping rings inside a box: one disc per person, a count on every region, chips that light each formula.';
  static CONTROLS = [];
  static TL_LABEL = 'Formulas';

  tl = tapLight({ label: this.constructor.TL_LABEL, chips: [], onChange: () => this.onChipChange() });

  constructor(...args) {
    super(...args);
    this._s = {
      u: null, a: null, b: null, bDrawn: null, outside: null, y: 0, grow: 0, pins: {},
      aLabel: 'A', bLabel: 'B', dotR: 6, dotGap: 2, tags: OC_REGIONS, lineHtml: '', lineTone: '',
    };
    this.beatLit = [];
  }

  // ---- what the question gives -------------------------------------------------
  setTotals({ u = null, a = null, b = null, outside = null, bDrawn = null } = {}) {
    Object.assign(this._s, { u, a, b, outside, bDrawn: bDrawn ?? b });
    return this;
  }
  setOverlap(y) { this._s.y = Number(y); this._vk = null; return this; }
  overlapY() { return this._s.y; }
  setRegion(name, value) {
    if (value === undefined) delete this._s.pins[name]; else this._s.pins[name] = value;
    return this;
  }
  setBoxGrow(on) { this._s.grow = on ? 10 : 0; return this; }
  setLook(o = {}) { Object.assign(this._s, o); this._vk = null; return this; }

  // ---- the arithmetic, in one place ---------------------------------------------
  regionCounts() {
    const s = this._s;
    const u = s.u == null ? null : s.u + s.grow;
    const both = s.y;
    const aOnly = s.a == null ? null : s.a - s.y;
    let bOnly = s.b == null ? null : s.b - s.y;
    let union = null;
    if (s.outside != null && u != null) union = u - (s.outside + s.grow);
    else if (s.a != null && s.b != null) union = s.a + s.b - s.y;
    if (bOnly == null && union != null && aOnly != null) bOnly = union - aOnly - both;
    let outside = s.outside == null ? null : s.outside + s.grow;
    if (outside == null && u != null && union != null) outside = u - union;
    return { u, a: s.a, b: s.b, 'a-only': aOnly, both, 'b-only': bOnly, union, outside };
  }
  regionValue(name, C = this.regionCounts()) {
    const s = this._s;
    return Object.prototype.hasOwnProperty.call(s.pins, name) ? s.pins[name] : C[name];
  }

  // ---- beats -------------------------------------------------------------------
  applyBeat() {}
  enter(step) {
    this.applyBeat(step);
    this._vk = null;
    this.repaint();
  }
  onChipChange() { this.repaint(); }

  async setup() {
    await super.setup();
    this.root.classList.add('say-side');
    this._line = document.createElement('div');
    this._line.className = 'say-line';
    this.root.appendChild(this._line);
    this._ctl = document.createElement('div');
    this._ctl.className = 'say-ctl';
    this.root.appendChild(this._ctl);
    this.mountControls?.(this._ctl);
    this._tlBox = document.createElement('div');
    this._tlBox.className = 'say-tl';
    this.root.appendChild(this._tlBox);
    this.tl.mount(this._tlBox, this);
    this.enter(this.stepIndex ?? 0);
  }

  destroy() { this.tl.destroy(); super.destroy(); }

  css() { return PHONE_TARGETS + VENN_CSS + SAY_CSS; }
  stageHeight(st) { return st.portrait ? 290 : 352; }

  setLine(html, tone = '') {
    const s = this._s;
    s.lineHtml = html; s.lineTone = tone;
    if (!this._line) return;
    if (this._line.innerHTML !== html) this._line.innerHTML = html;
    if (tone) this._line.dataset.tone = tone; else delete this._line.dataset.tone;
  }

  // ---- the figure -------------------------------------------------------------
  /** The radius the width allows: side by side, at no overlap, both rings must fit. */
  spec(st) {
    const s = this._s, key = `${st.W}|${st.H}|${s.y}|${s.a}|${s.bDrawn}`;
    if (this._vk === key) return this._v;
    this._vk = key;
    const box = { x: 8, y: 6, w: st.W - 16, h: st.H - 16 };
    const iw = box.w - 2 * PAD, ih = box.h - 2 * PAD - LAB;
    const q = Math.sqrt(s.bDrawn / s.a);
    const RA = Math.min(ih / 2, iw / (2 * (1 + q)) * 0.98, iw / 2);
    const RB = RA * q, d = this.gap(RA, RB);
    const cx = box.x + box.w / 2 + (RB - RA) / 2, cy = box.y + PAD + LAB + ih / 2 - 2;
    this._v = vennSpec({ box, rings: [
      { id: 'A', label: s.aLabel, cx: cx - d / 2, cy, r: RA, labelDeg: -128 },
      { id: 'B', label: s.bLabel, cx: cx + d / 2, cy, r: RB, labelDeg: -52 },
    ] });
    // A ring label is a wide pill: keep it inside the box at every overlap.
    for (const r of this._v.rings) {
      const half = (8.6 * r.label.length + 44) / 2;
      r.labelAt = { x: Math.max(box.x + half + 2, Math.min(box.x + box.w - half - 2, r.labelAt.x)), y: r.labelAt.y };
    }
    return this._v;
  }

  /** The centre distance whose shared lens holds y of the smaller ring. */
  gap(RA, RB) {
    const s = this._s, max = Math.min(s.a, s.bDrawn), y = Math.max(0, Math.min(max, s.y));
    if (y <= 0) return RA + RB;
    if (y >= max) return Math.abs(RA - RB);
    const want = (y / max) * Math.PI * Math.min(RA, RB) ** 2;
    let lo = Math.abs(RA - RB), hi = RA + RB;
    for (let i = 0; i < 26; i++) {
      const m = (lo + hi) / 2;
      if (this.lens(m, RA, RB) > want) lo = m; else hi = m;
    }
    return (lo + hi) / 2;
  }
  lens(d, RA, RB) {
    if (d >= RA + RB) return 0;
    if (d <= Math.abs(RA - RB)) return Math.PI * Math.min(RA, RB) ** 2;
    const c = (x) => Math.max(-1, Math.min(1, x));
    const t1 = RA * RA * Math.acos(c((d * d + RA * RA - RB * RB) / (2 * d * RA)));
    const t2 = RB * RB * Math.acos(c((d * d + RB * RB - RA * RA) / (2 * d * RB)));
    return t1 + t2 - 0.5 * Math.sqrt(Math.max(0, (-d + RA + RB) * (d + RA - RB) * (d - RA + RB) * (d + RA + RB)));
  }

  /** The masks lit now: the locked or previewed chip, else what the beat lit. */
  litMasks(V) {
    const on = this.tl.any() ? this.tl.lit() : this.beatLit;
    const out = new Set();
    for (const e of on) for (const m of V.exprMask(e)) if (V.region(m)) out.add(m);
    return [...out];
  }

  paint(st) {
    const s = this._s, V = this.spec(st), C = this.regionCounts();
    const o = { boxLabel: s.uText ?? 'U' };
    o.ringCounts = { ...(s.a != null ? { A: s.a } : {}), ...(s.b != null ? { B: s.b } : {}) };
    const counts = {};
    for (const n of s.tags) {
      const pinned = Object.prototype.hasOwnProperty.call(s.pins, n);
      const v = this.regionValue(n, C), mk = OC_MASK[n];
      if (!V.region(mk) || (v == null && !pinned) || (typeof v === 'number' && v < 0)) continue;
      counts[mk] = v == null ? '?' : v;
    }
    o.counts = counts;
    const out = vennSvg(V, o);
    out.svg += litRegionsSvg(V, this.litMasks(V));
    out.svg += this.chipsSvg(V, C);
    // The lens pill gets the small size when the big one is wider than the lens.
    const reg = V.region(3);
    if (reg && reg.bbox.w < PILL.hw * 2 && counts[3] != null) {
      const n = String(counts[3]);
      const big = chip(n, reg.anchor.x, reg.anchor.y, { tone: 'plain', size: 'big', cls: 'vn-count' });
      out.over = out.over.replace(big, chip(n, reg.anchor.x, reg.anchor.y, { tone: 'plain', cls: 'vn-count' }));
    }
    const head = this.headText();
    if (head) out.head = chip(head, 0, 0, { tone: 'plain', size: 'big', static: true });
    return out;
  }

  headText() { return ''; }

  /** One disc per person, packed clear of the region's count pill. */
  chipsSvg(V, C) {
    const s = this._s;
    let g = '';
    for (const n of OC_REGIONS) {
      const c = this.crowdFor(n, C), mk = OC_MASK[n];
      if (!(c > 0) || !V.region(mk)) continue;
      const col = regionColor(V, {}, mk) ?? 'var(--sim-label-muted)';
      for (const p of this.crowd(V, mk, c)) g += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.r.toFixed(1)}" ${fill(col)}/>`;
    }
    return g;
  }
  crowdFor(name, C) { const v = this.regionValue(name, C); return typeof v === 'number' ? v : 0; }

  pillOf(V, mask) {
    if (mask === 3) { const r = V.region(3); if (r && r.bbox.w < PILL.hw * 2) return PILL_SM; }
    return PILL;
  }

  /** The n cells nearest the anchor, with the pill's cells left out; smaller discs before it gives up. */
  crowd(V, mask, n) {
    const reg = V.region(mask), s = this._s;
    if (!reg) return [];
    const tagged = s.tags.includes(OC_NAME[mask]);
    for (let tries = 0, r = s.dotR; tries < 9; tries++, r *= 0.88) {
      const cells = this.cells(V, mask, r, tagged ? this.pillOf(V, mask) : null);
      if (cells.length >= n) {
        cells.sort((p, q) => p.d - q.d || p.y - q.y || p.x - q.x);
        return cells.slice(0, n).map((c) => ({ x: c.x, y: c.y, r }));
      }
    }
    const sl = V.slots(mask, n, { r: s.dotR, gap: s.dotGap });
    return sl.map((p) => ({ x: p.x, y: p.y, r: sl.r ?? s.dotR }));
  }

  cells(V, mask, r, pill) {
    const reg = V.region(mask), b = reg.bbox, B = V.box, a = reg.anchor, gap = this._s.dotGap;
    const s = 2 * r + gap, hy = (s * Math.sqrt(3)) / 2, out = [];
    const j0 = Math.floor((b.y - a.y) / hy) - 1, j1 = Math.ceil((b.y + b.h - a.y) / hy) + 1;
    for (let j = j0; j <= j1; j++) {
      const y = a.y + j * hy, off = (j & 1) * s / 2;
      const i0 = Math.floor((b.x - a.x - off) / s) - 1, i1 = Math.ceil((b.x + b.w - a.x - off) / s) + 1;
      for (let i = i0; i <= i1; i++) {
        const x = a.x + off + i * s;
        if (V.regionOf({ x, y }) !== mask) continue;
        let c = Math.min(x - B.x, B.x + B.w - x, y - B.y, B.y + B.h - y);
        for (const q of V.rings) c = Math.min(c, Math.abs(Math.hypot(x - q.cx, y - q.cy) - q.r));
        if (c < r + 4) continue;
        if (pill) {
          const hw = pill.hw + r + 1, hh = pill.hh + r + 1, dx = (x - a.x) / hw, dy = (y - a.y) / hh;
          if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) continue;
        }
        out.push({ x, y, d: Math.hypot(x - a.x, (y - a.y) * 1.15) });
      }
    }
    return out;
  }

  /** Tap a region: figure to symbol. Lights it and names it in the line. */
  tapRegion(p) {
    const V = this.spec(this.sv), mask = V.regionOf(p);
    if (mask == null) return null;
    this.tl.reset();
    return OC_NAME[mask];
  }
}
