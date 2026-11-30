/**
 * ThreeRingRegionsScene - L04 s08 (blk-l04-s08), 3 beats. SvgScene + SimVenn.
 * The settled two-ring survey (Physics 70, Chemistry 60, in both 30) with a third ring waiting in a tray.
 * Beat 1 slides the third ring in; the learner can drag it back out. The rooms are the point of the slide
 * and the learner counts them by tapping, so the scene prints no room count and no number in a new room.
 * Ring centres are explicit (not the auto layout) so the two-ring survey never moves and the ring that
 * lands in the box is the same size as the one in the tray.
 */

import { SvgScene, chip, liveChip, stroke, shade, tone } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, vennSvg, ringTone, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { ease } from 'simulations/base/kit/SimAnim.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const SLIDE = 1.1;   // the ring's travel from the tray into the box
const SNAP = 0.45;   // settling after a drag
const TAP_PX = 8;    // travel that turns a tap into a drag
const GRAB_PX = 18;  // how far either side of the ring's line a grab counts
// The pair figure (30) rides high in the lens: the lens's centre is inside the third ring once it lands,
// so a chip there would read as the three-way room and the third ring's arc would cut through it.
const PAIR_LIFT = 35;

/**
 * Half-widths of the chips in design px (measured in the browser, plus a safety margin).
 * The portrait stage is narrow, so it uses the 14px chips; the landscape keeps the 16px ones.
 * Every chip is kept whole inside the frame with these numbers (see fit()).
 */
const HALF = {
  wide: { a: 72, b: 82, c: 75, count: 75, both: 34 },
  sm: { a: 60, b: 70, c: 63, count: 63, both: 28 },
};

/** All the geometry for this stage size: the U box, the three rings, the tray, the counter chip. */
function layout(st) {
  if (st.portrait) {
    const box = { x: 6, y: 10, w: Math.max(220, st.W - 12), h: 330, rx: 16 };
    const r = Math.max(60, Math.min(88, (box.w - 60) / 3));
    const gx = box.x + box.w / 2, gy = box.y + 132;
    const trayAt = { x: st.W - 100, y: 452 };
    return {
      box, r, gx, gy, sm: true,
      A: { id: 'A', label: 'Physics', cx: gx - r / 2, cy: gy, r, labelDeg: -95 },
      B: { id: 'B', label: 'Chemistry', cx: gx + r / 2, cy: gy, r, labelDeg: -64 },
      C: { id: 'C', label: 'Maths', cx: gx, cy: gy + r * 0.86, r, labelDeg: 90 },
      cAt: { x: gx, y: gy + r * 0.86 },
      trayAt,
      tray: { x: trayAt.x - r - 4, y: trayAt.y - r - 14, w: r * 2 + 8, h: r * 2 + 65 },
      trayOff: { x: 0, y: r + 26 },
      chip: { x: box.x + 63, y: trayAt.y },
    };
  }
  const colW = 240, gap = 16;
  const box = { x: 8, y: 30, w: Math.max(300, st.W - 32 - colW), h: 372, rx: 18 };
  const r = Math.min(100, (box.w - 56) / 3);
  const gx = box.x + box.w / 2, gy = box.y + 140;
  const trayAt = { x: box.x + box.w + gap + colW / 2, y: 254 };
  return {
    box, r, gx, gy, sm: false,
    A: { id: 'A', label: 'Physics', cx: gx - r / 2, cy: gy, r, labelDeg: -95 },
    B: { id: 'B', label: 'Chemistry', cx: gx + r / 2, cy: gy, r, labelDeg: -64 },
    C: { id: 'C', label: 'Maths', cx: gx, cy: gy + r * 0.86, r, labelDeg: 90 },
    cAt: { x: gx, y: gy + r * 0.86 },
    trayAt,
    tray: { x: trayAt.x - colW / 2, y: trayAt.y - r - 18, w: colW, h: r * 2 + 71 },
    trayOff: { x: 0, y: r + 26 },
    chip: { x: trayAt.x, y: 100 },
  };
}

const inRect = (r, p) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

export class ThreeRingRegionsScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'A box U holds two survey rings, Physics 70 and Chemistry 60 with 30 in both. '
    + 'A third ring, labelled Maths and carrying no number, waits in a tray: it can be dragged into the box and back. '
    + 'Tap a region to count it and tap the counter to clear it; the scene never says how many regions there are.';
  static CONTROLS = [];
  static HEIGHT = 500;
  static PORTRAIT_HEIGHT = 650;

  css() { return VENN_CSS + '.t3r-chip { cursor: pointer; }'; }

  stageHeight(st) { return st.portrait ? 590 : 430; }

  enter(step) {
    this.count = this.count ?? 0;
    this.marked = this.marked ?? new Set();
    this.settle = this.settle ?? 'tray';
    this.pull = null;
    this._grab = false;
    this._moved = false;
    this._chip = false;
    if (step === 0) { this.settle = 'tray'; this.slide = null; this.reset(); return; }
    if (this.settle !== 'box') { this.settle = 'box'; this.slide = { from: null, dur: SLIDE }; this.reset(); this.play(SLIDE + 0.25); }
    else this.slide = null;
  }

  reset() { this.count = 0; this.marked = new Set(); }

  /** The spec for this stage size; V is the one on show (C is in the picture only once it rests in the box). */
  spec(st, L) {
    const key = `${st.W}x${st.H}`;
    if (this._vkey !== key) {
      this._vkey = key;
      this._vset = { V3: vennSpec({ box: L.box, rings: [L.A, L.B, L.C] }), V2: vennSpec({ box: L.box, rings: [L.A, L.B] }) };
    }
    const parked = this.inBox();
    return { V3: this._vset.V3, V2: this._vset.V2, V: parked ? this._vset.V3 : this._vset.V2 };
  }

  inBox() { return this.settle === 'box' && !this.slide && !this.pull; }

  progress() { return this.slide ? Math.max(0, Math.min(1, (this.clock ?? 0) / this.slide.dur)) : (this.settle === 'box' ? 1 : 0); }

  ringPos(st, L) {
    if (this.pull) return this.pull;
    const to = this.settle === 'box' ? L.cAt : L.trayAt;
    if (!this.slide) return to;
    const from = this.slide.from ?? L.trayAt, u = ease.smooth(this.progress());
    return { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u };
  }

  /** The third ring's tag rides the ring: under it in the tray, under it once it rests in the box. */
  tagPos(st, L) {
    const box = L.C;                      // the ring the spec was built with = its resting place
    const V = this.spec(st, L).V3, at = V.ring('C').labelAt;
    const off = { x: at.x - box.cx, y: at.y - box.cy };
    const u = ease.smooth(this.progress()), pos = this.ringPos(st, L);
    const H = L.sm ? HALF.sm : HALF.wide;
    const x = pos.x + L.trayOff.x + (off.x - L.trayOff.x) * u;
    return {
      x: Math.max(H.c + 6, Math.min(st.W - H.c - 6, x)),
      y: pos.y + L.trayOff.y + (off.y - L.trayOff.y) * u,
    };
  }

  /** The third ring's own colour: ringTone hands back the series number, so it has to become a CSS token. */
  ringColour(V3) {
    const raw = ringTone(V3, {}, 2);
    return typeof raw === 'number' ? tone(raw) : raw;
  }

  paint(st) {
    const L = layout(st), S = this.spec(st, L), V = S.V;
    const H = L.sm ? HALF.sm : HALF.wide;
    const size = L.sm ? 'sm' : undefined;
    // keep every chip whole inside the frame: the tag sits at the ring's edge, but never past the edge
    const fit = (x, half) => Math.max(half + 6, Math.min(st.W - half - 6, x));
    const out = vennSvg(V, { labels: false, tint: 0.24, shade: [...this.marked], shadeTone: 'gold' });
    // A and B are read off the three-ring spec so the survey's tags never move when the third ring lands
    const A = S.V3.ring('A'), B = S.V3.ring('B');
    const tag = (cls, label, n, ring, tone, half) => chip(`${label}<b class="vn-n">${n}</b>`, fit(ring.labelAt.x, half), ring.labelAt.y,
      { tone, math: true, size, cls: `t3r-tag ${cls}` });
    let over = out.over
      + tag('t3r-a', 'Physics', 70, A, ringTone(S.V3, {}, 0), H.a)
      + tag('t3r-b', 'Chemistry', 60, B, ringTone(S.V3, {}, 1), H.b)
      + chip('30', fit((A.cx + B.cx) / 2, H.both), (A.cy + B.cy) / 2 - PAIR_LIFT, { tone: 'plain', size: 'big', cls: 'vn-count t3r-both' })
      + chip(`counted: <b class="vn-n">${this.count}</b>`, fit(L.chip.x, H.count), L.chip.y, { tone: 'accent', math: true, size, cls: 't3r-chip' })
        .replace('<span', '<span role="button" title="Tap to clear the count"');
    let svg = out.svg + this.traySvg(L, st) + this.trackSvg(L);
    for (const m of this.marked) {
      const reg = V.region(m);
      if (reg) svg += `<path d="M-7 1 L-2 7 L8 -7" transform="translate(${reg.anchor.x.toFixed(1)} ${reg.anchor.y.toFixed(1)})" ${stroke('var(--sim-bg-deep)', 4)}/>`;
    }
    return { svg, over };
  }

  animate(st, t) {
    const L = layout(st);
    if (this.slide && this.progress() >= 1) { this.slide = null; this.repaint(); return; }
    const parked = this.inBox(), pos = this.ringPos(st, L);
    // ringTone gives the series number (3), not a colour: stroke() needs a CSS colour or it paints nothing
    const c = this.ringColour(this.spec(st, L).V3);
    const g = this.live.shape('cRing', 'g', { html: `<circle cy="3" r="${L.r.toFixed(1)}" ${stroke(shade(c, 50), 5, 'opacity:0.4')}/><circle r="${L.r.toFixed(1)}" ${stroke(c, 5)}/>` });
    this.live.attrs(g, { transform: `translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)})`, opacity: parked ? 0 : 1 });
    const tp = this.tagPos(st, L);
    liveChip(this.live, 'cTag', 'Maths', tp.x, tp.y, { tone: 3, size: L.sm ? 'sm' : undefined, cls: 't3r-c' });
  }

  traySvg(L, st) {
    const r = L.tray;
    const bay = `<rect x="${r.x.toFixed(0)}" y="${r.y.toFixed(0)}" width="${r.w.toFixed(0)}" height="${r.h.toFixed(0)}" rx="20" ${stroke('var(--sim-stroke)', 2.5, 'stroke-dasharray:9 8;opacity:0.55')}/>`;
    // The bay is the third ring's parking slot. While the ring is out of it, a dashed ghost of the ring
    // stands in the slot: the column then reads as "where the ring lives", not as an empty box.
    const away = !!this.pull || (this.settle === 'box' && !this.slide);
    if (!away) return bay;
    const c = this.ringColour(this.spec(st, L).V3);
    return bay + `<circle cx="${L.trayAt.x.toFixed(0)}" cy="${L.trayAt.y.toFixed(0)}" r="${L.r.toFixed(1)}" fill="none" ${stroke(c, 2.5, 'stroke-dasharray:7 9;opacity:0.5')}/>`;
  }

  /** The rail between the tray and the box, drawn in the gap only, so it never cuts a room in two. */
  trackSvg(L) {
    const s = 'stroke-dasharray:4 8;opacity:0.5';
    return L.trayAt.x > L.box.x + L.box.w
      ? `<path d="M${(L.box.x + L.box.w + 4).toFixed(0)} ${L.cAt.y.toFixed(0)} L${(L.tray.x - 4).toFixed(0)} ${L.cAt.y.toFixed(0)}" ${stroke('var(--sim-stroke)', 2, s)}/>`
      : `<path d="M${L.cAt.x.toFixed(0)} ${(L.box.y + L.box.h + 4).toFixed(0)} L${L.cAt.x.toFixed(0)} ${(L.tray.y - 4).toFixed(0)}" ${stroke('var(--sim-stroke)', 2, s)}/>`;
  }

  // ---- input: the ring's stroke is grabbed, a tap counts the room under it -------------------------
  pointerDown(p) {
    const st = this.sv, L = layout(st);
    this._p0 = { x: p.x, y: p.y };
    this._moved = false;
    this._chip = false;
    this._grab = false;
    if (this.stepIndex >= 1 && !this.slide) {
      const c = this.ringPos(st, L);
      this._grab = Math.abs(Math.hypot(p.x - c.x, p.y - c.y) - L.r) <= GRAB_PX;
    }
    if (!this._grab) {
      const H = L.sm ? HALF.sm : HALF.wide;
      this._chip = Math.abs(p.x - L.chip.x) <= H.count && Math.abs(p.y - L.chip.y) <= 26;
    }
    // never return false: SvgScene only delivers pointerMove while a press is armed
  }

  pointerMove(p) {
    if (Math.hypot(p.x - this._p0.x, p.y - this._p0.y) > TAP_PX) this._moved = true;
    if (!this._grab) return false;
    this.pull = { x: p.x, y: p.y };
    return true;
  }

  pointerUp(p) {
    const L = layout(this.sv);
    if (this._grab) {
      this._grab = false;
      this.pull = null;
      // a press on the ring's line that never moved is a tap on the room under it, not a drag
      if (this._moved) {
        this.settle = inRect(L.box, p) ? 'box' : 'tray';
        this.slide = { from: { x: p.x, y: p.y }, dur: SNAP };
        this.reset();                     // the rooms are not the same rooms after the ring moves
        this.play(SNAP + 0.2);
        return;
      }
    }
    if (this._moved) return;
    if (this._chip) { this.reset(); this.repaint(); return; }
    const m = this.spec(this.sv, L).V.regionOf(p);
    if (m == null || this.marked.has(m)) return;
    this.marked.add(m);
    this.count += 1;
    this.repaint();
  }

  testState() {
    const st = this.sv, L = layout(st), V = this.spec(st, L).V;
    return {
      stage: this.stepIndex, count: this.count, marked: this.marked.size, settled: this.settle,
      rooms: V.regions().map((g) => ({ mask: g.mask, x: Math.round(g.anchor.x), y: Math.round(g.anchor.y) })),
      chip: { x: Math.round(L.chip.x), y: Math.round(L.chip.y) },
      ring: { x: Math.round(this.ringPos(st, L).x), y: Math.round(this.ringPos(st, L).y) }, r: Math.round(L.r),
    };
  }
}
