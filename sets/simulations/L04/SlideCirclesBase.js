/**
 * SlideCirclesBase - the shared frame for the two-ring slide circles: a universal box U
 * holding ring A fixed against the left wall and ring B sliding along a horizontal track,
 * with the four region counts live to the drag. Used by SlideCirclesScene (the floor),
 * SlideCirclesScene-max (the ceiling) and OverlapLimitsGameScene (three rounds of both
 * walls). `y` is always the overlap in PEOPLE, never a pixel.
 *
 *   setRings({ boxU, aLabel, bLabel, aCount, bCount, outside, y, labels, dots })
 *     bCount omitted -> the round's second ring count is unknown: `outside` (the fixed
 *     "neither" count) is given instead, ring B is drawn at the size it takes at the
 *     largest overlap (the union) and its own count is never shown.
 *   slideB(y)            set the overlap y (people, clamped and rounded) and repaint
 *   overlapY()           the overlap now, in people
 *   setDragBounds(minY, maxY)
 *   regionTags()         [a-only, both, b-only, outside] - mask order 1, 3, 2, 0
 *   setLabels('symbolic' | 'numeric')
 *   inRingsChip()        { text, tone } for the chip beside the box
 *   lightRegion(nameOrMask)   tap a region to light it
 *   setWallMessage(text) text, or (side, attemptY) => text, for the wall chip
 *
 * The drawn lens is area-honest inside the overlap: its area is
 * pi * min(rA, rB)^2 * y / maxY, so it grows with y and fills the smaller ring exactly at
 * the largest overlap. The crescents and the outside are schematic (a circle cannot be 70%
 * of a rectangle); the chip and tag numbers are the round's own people counts.
 */
import { SvgScene, chip, fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, vennSvg, regionColor, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const PI = Math.PI;
const DOT_R = 7;
const SIGNS = ['x', 'a - y', 'b - y', 'y'];

// area of the lens two circles of r1, r2 leave between them at centre distance d
function lensArea(r1, r2, d) {
  if (d >= r1 + r2) return 0;
  if (d <= Math.abs(r1 - r2)) return PI * Math.min(r1, r2) ** 2;
  const a1 = Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1));
  const a2 = Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
  return r1 * r1 * (a1 - Math.sin(2 * a1) / 2) + r2 * r2 * (a2 - Math.sin(2 * a2) / 2);
}

// the centre distance whose lens area is `area` (the lens shrinks as the circles part)
function distForLens(r1, r2, area) {
  let lo = Math.abs(r1 - r2), hi = r1 + r2;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2;
    if (lensArea(r1, r2, m) > area) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}

export class SlideCirclesBase extends SvgScene {
  css() { return PHONE_TARGETS + VENN_CSS; }

  // ---------- the round's own data ----------------------------------------

  setRings(o) {
    const s = this._s ?? (this._s = {});
    const bKnown = o.bCount != null;
    const outside = bKnown ? null : (o.outside ?? 0);
    const minY = bKnown ? Math.max(0, o.aCount + o.bCount - o.boxU) : 0;
    const maxY = bKnown ? Math.min(o.aCount, o.bCount) : o.aCount;
    Object.assign(s, {
      boxU: o.boxU,
      aLabel: o.aLabel,
      bLabel: o.bLabel,
      aCount: o.aCount,
      bCount: bKnown ? o.bCount : null,
      bKnown,
      outside,
      bDrawn: bKnown ? o.bCount : o.boxU - outside, // union: B's size at the largest overlap
      minY,
      maxY,
      labels: o.labels ?? 'numeric',
      dots: o.dots ?? false,
      y: Math.round(Math.max(minY, Math.min(maxY, o.y ?? maxY))),
    });
    this._wallSide = null;
    this._tryY = null;
    this.lit = null;
    this._fk = null;
    return this;
  }

  setLabels(mode) { this._s.labels = mode; this._fk = null; return this; }

  setDragBounds(minY, maxY) {
    const s = this._s;
    s.minY = Math.max(0, Math.round(minY));
    s.maxY = Math.round(Math.max(minY, maxY));
    this.slideB(Math.max(s.minY, Math.min(s.maxY, s.y)));
    return this;
  }

  slideB(y) {
    const s = this._s;
    s.y = Math.round(Math.max(s.minY, Math.min(s.maxY, y)));
    this._fk = null;
    if (!this.sv) return this._s.y; // before the stage exists (a round dealt in setup)
    this.repaint();
    return this.frame(this.sv).cxB;
  }

  overlapY() { return this._s.y; }

  setWallMessage(text) { this._wallMsg = text; if (this.sv) this.repaint(); return this; }

  lightRegion(name) {
    const V = this.frame(this.sv).V;
    const mask = typeof name === 'number' ? name
      : V.regions().find((r) => r.name === name || r.short === name || r.expr === name)?.mask ?? null;
    this.lit = this.lit === mask ? null : mask;
    if (this.sv) this.repaint();
  }

  // ---------- the four region counts --------------------------------------

  byMask() {
    const s = this._s, y = s.y;
    return s.bKnown
      ? { 1: s.aCount - y, 3: y, 2: s.bCount - y, 0: s.boxU - s.aCount - s.bCount + y }
      : { 1: s.aCount - y, 3: y, 2: s.boxU - s.aCount - s.outside, 0: s.outside };
  }

  regionTags() {
    const t = this.byMask();
    return [t[1], t[3], t[2], t[0]];
  }

  inRingsChip() {
    const s = this._s, held = s.bKnown ? s.aCount + s.bCount - s.y : s.boxU - s.outside;
    return {
      text: s.labels === 'symbolic'
        ? `in the rings: ${s.aCount} + ${s.bCount} \u2212 y = ${held}`
        : `in the rings: ${held}`,
      tone: held === s.boxU ? 'success' : 'plain',
    };
  }

  wallText() {
    const s = this._s, side = this._wallSide;
    if (!side) return '';
    const m = this._wallMsg;
    if (typeof m === 'function') return m(side, this._tryY ?? s.y) || '';
    if (m) return m;
    const need = s.bKnown ? s.aCount + s.bCount - (this._tryY ?? s.y) : s.boxU - s.outside;
    return need > s.boxU
      ? `would need ${need} in the rings, box has ${s.boxU}`
      : `${need} in the rings`;
  }

  wallSide() { return this._wallSide; }

  // ---------- geometry ----------------------------------------------------

  frame(st) {
    const s = this._s, P = st.portrait;
    const key = `${st.W}|${st.H}|${s.y}|${s.minY}|${s.maxY}`;
    if (this._fk === key) return this._frame;
    const top = P ? 42 : 34;
    const availH = st.H - top - (P ? 200 : 70);
    const availW = P ? st.W - 30 : st.W - 18 - 16 - 288;
    const build = (ru) => {
      const rA = ru * Math.sqrt(s.aCount / s.boxU);
      const rB = ru * Math.sqrt(s.bDrawn / s.boxU);
      const rMin = Math.min(rA, rB);
      const dAt = (y) => distForLens(rA, rB, PI * rMin * rMin * Math.max(0, Math.min(1, y / s.maxY)));
      const box = { x: 18, y: top + 4, w: rA + dAt(s.minY) + rB + 4, h: 2 * Math.max(rA, rB) + 20 };
      const cxA = box.x + rA, cy = box.y + box.h / 2;
      return { rA, rB, rMin, dAt, box, cxA, cy, cxB: cxA + dAt(s.y) };
    };
    const ru0 = Math.max(56, Math.min((availH - 20) / 1.94, availW / 2.34));
    let F = build(ru0);
    if (F.box.w > availW) F = build(ru0 * (availW / F.box.w));
    F.V = vennSpec({
      box: F.box,
      rings: [
        { id: 'A', label: s.aLabel, cx: F.cxA, cy: F.cy, r: F.rA },
        { id: 'B', label: s.bLabel, cx: F.cxB, cy: F.cy, r: F.rB },
      ],
    });
    F.W = st.W; F.H = st.H; F.portrait = P;
    this._fk = key;
    this._frame = F;
    return F;
  }

  // where a mount puts its own chips: a column beside the box, a stack under it in portrait
  stack(st, F) {
    return st.portrait
      ? { x: st.W / 2, y0: F.box.y + F.box.h + 40, gap: 36, width: st.W - 30, col: false }
      : { x: F.box.x + F.box.w + 16, y0: F.box.y + 6, gap: 42, width: st.W - (F.box.x + F.box.w + 16) - 18, col: true };
  }

  // ---------- pointer -----------------------------------------------------

  pointerDown(p) {
    const F = this.frame(this.sv);
    if (Math.abs(p.y - F.cy) > F.rB || p.x < F.box.x - 12 || p.x > F.box.x + F.box.w + 12) return false;
    this._drag = true;
    this._dragTo(p.x);
    return true;
  }

  pointerMove(p) {
    if (!this._drag) return false;
    this._dragTo(p.x);
    return true;
  }

  pointerUp(p) {
    if (!this._drag) return false;
    this._drag = false;
    return true;
  }

  _dragTo(x) {
    const s = this._s;
    let lo = s.minY, hi = s.maxY;
    for (let i = 0; i < 26; i++) {
      const m = (lo + hi) / 2;
      const cx = this.frame(this.sv).cxA + this.frame(this.sv).dAt(m);
      if (cx > x) lo = m; else hi = m;
    }
    const want = Math.round((lo + hi) / 2);
    if (want < s.minY) { this._wallSide = 'min'; this._tryY = want; }
    else if (want > s.maxY) { this._wallSide = 'max'; this._tryY = want; }
    else { this._wallSide = null; this._tryY = null; }
    this.slideB(want);
  }

  // ---------- drawing -----------------------------------------------------

  diagram(st) {
    const F = this.frame(st), s = this._s, V = F.V;
    const rc = s.bKnown ? { A: s.aCount, B: s.bCount } : { A: s.aCount };
    const out = vennSvg(V, { boxLabel: 'U', ringCounts: rc, focus: this.lit ?? undefined });
    let svg = out.svg;
    svg += `<line x1="${(F.box.x + 6).toFixed(1)}" y1="${F.cy.toFixed(1)}"`
      + ` x2="${(F.box.x + F.box.w - 6).toFixed(1)}" y2="${F.cy.toFixed(1)}"`
      + ` ${stroke('var(--sim-stroke)', 2, 'stroke-dasharray:5 7;opacity:0.45')}/>`;
    let over = out.over;
    const t = this.byMask();
    if (s.dots) {
      for (const m of [0, 1, 2, 3]) {
        if (!t[m] || !V.region(m)) continue;
        const slots = V.slots(m, t[m], { r: DOT_R, gap: 4 });
        const col = regionColor(V, {}, m) ?? 'var(--sim-stroke)';
        const r = slots.r ?? DOT_R;
        svg += slots.map((q) => `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${r.toFixed(1)}" ${fill(col)} opacity="0.85"/>`).join('');
      }
    }
    for (const m of [0, 1, 2, 3]) {
      const reg = V.region(m);
      const symbolic = s.labels === 'symbolic' && SIGNS[m] !== 'x' && !(m === 2 && !s.bKnown);
      const text = symbolic
        ? (m === 1 ? `${s.aCount} - y` : m === 2 ? `${s.bCount} - y` : 'y')
        : String(t[m]);
      const x = reg ? reg.anchor.x : Math.min(F.box.x + F.box.w - 30, F.cxB + F.rB + 26);
      const y = reg ? reg.anchor.y : F.cy;
      over += chip(text, x, y, { tone: m === 3 ? 'gold' : 'plain', size: 'big' });
    }
    return { svg, over, F };
  }
}