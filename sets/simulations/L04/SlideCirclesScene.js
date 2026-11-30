/**
 * SlideCirclesScene - L04 s05: 100 students, 70 like Physics, 60 like Chemistry. Ring P stands against the left
 * wall of the box; ring C slides. The box is exactly as wide as the rings at the smallest overlap, so the wall
 * IS the limit: drag past it (y = 25) and the ring breaks through, 105 in a box of 100.
 *   beat 0  the survey at y = 45, labels 70 - y, y, 60 - y, x
 *   beat 1  drag, and named cases: 25 too far, 30 smallest, 45, 60 largest
 *   beat 2  y held at 30, the overlap lit, the wall reached
 *   beat 3  the record 70 + 60 - 100 = 30
 * SlideCirclesScene-max extends this class (HOLD_Y, HEADS, lines).
 * Base chain: extends SvgScene, via ./SlideCirclesBase.js
 */
import { chip, fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, vennSvg, regionColor } from 'simulations/base/kit/SimVenn.js';
import { tagFirst } from 'simulations/base/kit/SimNarration.js';
import { flowChoiceHtml, bindFlow } from 'simulations/base/kit/SimFlowDom.js';
import { SlideCirclesBase } from './SlideCirclesBase.js';
import { litRegionsSvg, SAY_CSS, setChoice } from './LitRegions.js';

const MAP = [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]);
const PI = Math.PI, DOT = 5.5;
const MIN = '\u2212';

export class SlideCirclesScene extends SlideCirclesBase {
  static BEAT_STEP_MAP = MAP;
  static CONTROLS = [];
  static HEIGHT = 434;
  static PORTRAIT_HEIGHT = 600;
  static ARIA_LABEL = 'Two rings in a box of 100 students: the Physics ring of 70 stands at the left wall, the Chemistry ring of 60 slides. The four regions follow it, and pulled past the right wall the rings would need 105 students.';
  static START_Y = 45;
  static HOLD_Y = 30;
  static TOO_FAR = 25;
  static HEADS = ['The survey', 'Drag the Chemistry ring', 'The smallest overlap', 'Where the 30 comes from'];
  static FIND = 30;
  static CASES = [{ value: '25', label: '25: too far' }, { value: '30', label: '30: smallest' }, { value: '45', label: '45' }, { value: '60', label: '60: largest' }];

  stageHeight(st) { return st.portrait ? 340 : 352; }
  css() { return super.css() + SAY_CSS; }

  async setup() {
    this.setRings({ boxU: 100, aLabel: 'Physics', bLabel: 'Chemistry', aCount: 70, bCount: 60, y: this.constructor.START_Y, labels: 'symbolic', dots: true });
    await super.setup();
    this.root.classList.add('say-side');
    const C = this.constructor;
    this._line = document.createElement('div');
    this._line.className = 'say-line';
    this.root.appendChild(this._line);
    this._ctl = document.createElement('div');
    this._ctl.className = 'say-ctl';
    this._ctl.innerHTML = flowChoiceHtml({ action: 'case', label: 'Named cases', options: C.CASES, value: '' }).replace('sflow-choice"', 'sflow-choice sflow-choice--2"');
    this.root.appendChild(this._ctl);
    bindFlow(this.root, { action: (a, v) => { if (a === 'case') this.place(Number(v)); } });
    this.enter(this.stepIndex ?? 0);
    this.repaint();
  }

  labelsFor(step) { return step === 0 ? 'symbolic' : 'numeric'; }

  enter(step) {
    const C = this.constructor;
    this.lit = null;
    this.setLabels(this.labelsFor(step));
    this._s.y = step >= 2 ? C.HOLD_Y : C.START_Y;
    this._fk = null;
    if (this._ctl) { this._ctl.dataset.off = step === 1 ? '' : '1'; this.sync(); }
  }

  sync() { if (this._ctl) setChoice(this.root, 'case', String(this._s.y)); }

  /** Set the overlap by hand or by a case: the only place y changes after a beat starts. */
  place(y) {
    const C = this.constructor, s = this._s;
    if (this.stepIndex >= 2) return;
    s.y = Math.round(Math.max(C.TOO_FAR, Math.min(s.maxY, y)));
    this._fk = null;
    this.sync();
    this.repaint();
    if (s.y === C.FIND && this.stepIndex === 1 && !this._found) { this._found = true; const a = this.frame(this.sv).V.region(3)?.anchor; this.celebrate(a?.x, a?.y); }
  }

  /** The hero fills the stage: the box is the union at the smallest overlap, centred, with room for the break. */
  frame(st) {
    const s = this._s, P = st.portrait, key = `${st.W}|${st.H}|${s.y}|${s.minY}|${s.maxY}`;
    if (this._fk === key) return this._frame;
    const top = 6, lab = 36, pad = 10, br = P ? 14 : 34;
    const availH = st.H - top - 14 - lab - 2 * pad, availW = st.W - 16 - br * 2 - 2 * pad;
    const build = (ru) => {
      const rA = ru * Math.sqrt(s.aCount / s.boxU), rB = ru * Math.sqrt(s.bDrawn / s.boxU), rMin = Math.min(rA, rB);
      const dAt = (y) => {
        let lo = Math.abs(rA - rB), hi = rA + rB;
        const want = PI * rMin * rMin * Math.max(0, Math.min(1, y / s.maxY));
        for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (lensOf(rA, rB, m) > want) lo = m; else hi = m; }
        return (lo + hi) / 2;
      };
      return { rA, rB, rMin, dAt, w: rA + dAt(s.minY) + rB };
    };
    let F = build(100);
    F = build(100 * Math.min(availW / F.w, availH / (2 * Math.max(F.rA, F.rB))));
    const w = F.w + 2 * pad;
    F.box = { x: Math.max(8, (st.W - w) / 2 - (P ? 8 : 0)), y: top, w, h: 2 * Math.max(F.rA, F.rB) + 2 * pad + lab };
    F.cxA = F.box.x + pad + F.rA;
    F.cy = F.box.y + lab + pad + Math.max(F.rA, F.rB);
    F.cxB = F.cxA + F.dAt(s.y);
    F.V = vennSpec({ box: F.box, rings: [
      { id: 'A', label: s.aLabel, cx: F.cxA, cy: F.cy, r: F.rA, labelDeg: -90 },
      { id: 'B', label: s.bLabel, cx: F.cxB, cy: F.cy, r: F.rB, labelDeg: -90 },
    ] });
    F.W = st.W; F.H = st.H; F.portrait = P;
    const half = (r) => (8.6 * r.label.length + 44) / 2;
    const [a, b] = F.V.rings;
    a.labelAt = { x: F.box.x + half(a) + 46, y: F.box.y + 20 };
    b.labelAt = { x: Math.min(st.W - half(b) - 6, Math.max(a.labelAt.x + half(a) + half(b) + 8, b.cx + 20)), y: F.box.y + 20 };
    this._fk = key;
    this._frame = F;
    return F;
  }

  litNow(F) { return this.lit != null ? [this.lit] : this.beatLit(F); }
  beatLit() { return (this.stepIndex ?? 0) === 2 ? [3] : []; }

  headText() { return this.constructor.HEADS[this.stepIndex ?? 0] ?? ''; }

  lineFor() {
    const s = this._s, step = this.stepIndex ?? 0, y = s.y, held = 130 - y;
    if (step === 2) return [`70 + 60 ${MIN} y cannot pass 100`, '', 'so y cannot go below 30'];
    if (step === 3) return [`70 + 60 ${MIN} 100 = 30`, '', '0 outside the rings'];
    if (step === 0) return [`70 + 60 ${MIN} y in the rings`, '', 'y is not fixed yet'];
    if (y < s.minY) return [`70 + 60 ${MIN} ${y} = ${held}`, 'bad', `${held - 100} too many for the box`];
    return [`70 + 60 ${MIN} ${y} = ${held}`, '', `${100 - held} outside both rings`];
  }

  paint(st) {
    if (this._ctl) this._ctl.dataset.portrait = st.portrait ? '1' : '';
    const F = this.frame(st), V = F.V, s = this._s, t = this.byMask(), step = this.stepIndex ?? 0;
    const out = vennSvg(V, { boxLabel: 'U', ringCounts: { A: s.aCount, B: s.bCount } });
    out.svg += litRegionsSvg(V, this.litNow(F));
    for (const m of [0, 1, 2, 3]) {
      if (!(t[m] > 0) || !V.region(m)) continue;
      const pts = V.slots(m, t[m], { r: DOT, gap: 2 }), r = pts.r ?? DOT, col = regionColor(V, {}, m) ?? 'var(--sim-label-muted)';
      for (const q of pts) out.svg += `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${r.toFixed(1)}" ${fill(col)}/>`;
    }
    const sym = s.labels === 'symbolic';
    // Focus parts (data-narr, also for the -max subclass): 'overlap' is y, 'outside' is x.
    const text = { 1: sym ? `${s.aCount} ${MIN} y` : String(t[1]), 3: sym ? 'y' : String(t[3]), 2: sym ? `${s.bCount} ${MIN} y` : String(t[2]), 0: sym ? 'x' : String(t[0]) };
    for (const m of [1, 3, 2, 0]) {
      const reg = V.region(m);
      if (!reg || t[m] < 0) continue;
      out.over += tagFirst(chip(text[m], reg.anchor.x, reg.anchor.y, { tone: 'plain', size: reg.anchor.room < 30 ? 'sm' : 'big', cls: 'vn-count' }), m === 3 ? 'overlap' : m === 0 ? 'outside' : '');
    }
    if (s.y < s.minY) {
      const B = F.box;
      out.svg += `<path d="M${(B.x + B.w).toFixed(1)} ${(B.y + 14).toFixed(1)} V${(B.y + B.h - 14).toFixed(1)}" ${stroke('var(--sim-error)', 7)}/>`;
      out.over += chip(`${130 - s.y} in a box of 100`, B.x + B.w - 92, B.y + B.h - 22, { tone: 'bad', size: 'big' });
    }
    if (this.insideTag?.()) out.over += chip('Chemistry inside Physics', F.box.x + F.box.w / 2, F.box.y + F.box.h - 20, { tone: 'plain' });
    const [ln, tone, sub] = this.lineFor();
    if (this._line) {
      this._line.innerHTML = `${ln}<small>${sub ?? ''}</small>`;
      if (tone) this._line.dataset.tone = tone; else delete this._line.dataset.tone;
    }
    return { svg: out.svg, over: out.over, head: chip(this.headText(), 0, 0, { tone: 'plain', size: 'big', static: true }) };
  }

  // ---- input: press on the Chemistry ring drags it; a press elsewhere lights the region -----------
  pointerDown(p) {
    const F = this.frame(this.sv), step = this.stepIndex ?? 0;
    if (step <= 1 && Math.hypot(p.x - F.cxB, p.y - F.cy) <= F.rB + 12) { this._grab = p.x - F.cxB; this._dragged = false; return true; }
    const m = F.V.regionOf(p);
    if (m != null) { this.lit = this.lit === m ? null : m; this.repaint(); }
    return false;
  }

  pointerMove(p) {
    if (this._grab == null) return false;
    const F = this.frame(this.sv), s = this._s, C = this.constructor, x = p.x - this._grab;
    let lo = C.TOO_FAR, hi = s.maxY;
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (F.cxA + F.dAt(m) > x) lo = m; else hi = m; }
    const y = Math.round((lo + hi) / 2);
    if (y !== s.y) this.place(y);
    return false;
  }

  pointerUp() { this._grab = null; return true; }

  testState() {
    const s = this._s;
    return { y: s.y, min: s.minY, max: s.maxY, numbers: this.regionTags().join('/'), labels: s.labels, line: this._line?.textContent ?? '' };
  }
}

function lensOf(r1, r2, d) {
  if (d >= r1 + r2) return 0;
  if (d <= Math.abs(r1 - r2)) return PI * Math.min(r1, r2) ** 2;
  const a1 = Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1));
  const a2 = Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
  return r1 * r1 * (a1 - Math.sin(2 * a1) / 2) + r2 * r2 * (a2 - Math.sin(2 * a2) / 2);
}
