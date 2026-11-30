/**
 * ThreeRingRegionsScene-l05 - courses/sets L05, blk-l05-s01 (the hook, three beats).
 *
 * A box U holds two overlapping rings A and B; ring C waits in a tray beside the box. The learner
 * drags (or taps) ring C into the box, which restores the third ring and its four extra rooms, then
 * taps each room once to count it: the counter chip beside the box climbs, and a tap on the counter
 * clears it. The eight rooms are named by their own chips, and the only number on screen is the
 * counter the learner ticks.
 *
 * Base: SvgScene - one labelled Venn figure with a single live number, laid out for the stage width.
 * Kit: SimVenn (vennSpec/regionOf/vennSvg) places the rings, names the room a tap lands in and draws
 * the box and ring lines; SimPick carries ring C between the tray and the box; SimSvg chip draws the
 * name chips, the ring letters and the counter.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, vennSvg, ringTone, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { simPick } from 'simulations/base/kit/SimPick.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

/** Mask bit i is ring i (A 1, B 2, C 4); the room names are the slide's own eight strings, verbatim. */
const LABELS = [
  'outside all three',
  'in A only',
  'in B only',
  'in A and B only',
  'in C only',
  'in A and C only',
  'in B and C only',
  'in all three',
];
const ROOMS_2 = [0, 1, 2, 3];
const ROOMS_3 = [0, 1, 2, 3, 4, 5, 6, 7];
const C_MASKS = [4, 5, 6, 7];

/**
 * The width cap of a name chip: wide enough for the room it names (the roomiest radius around the
 * anchor) and for its longest word, so no chip's text spills out of the chip.
 */
function chipWidth(label, room) {
  const longest = Math.max(...label.split(' ').map((w) => w.length));
  return Math.max(64, Math.min(150, Math.max(Math.round(2 * room - 24), longest * 8 + 14)));
}

const TR_CSS = `
.trr-bin { position: absolute; border-radius: var(--sim-radius-lg); }
.trr-bin.sim-pick--over { outline: 3px dashed var(--sim-accent); outline-offset: -4px; }
.trr-tray { position: absolute; box-sizing: border-box; border-radius: var(--sim-radius-lg); border: 2.5px dashed color-mix(in oklab, var(--sim-label) 34%, transparent); background: color-mix(in oklab, var(--sim-stroke) 9%, transparent); }
.trr-tray.sim-pick--over { border-color: var(--sim-accent); border-style: solid; background: color-mix(in oklab, var(--sim-accent) 12%, transparent); }
.trr-hit { position: absolute; box-sizing: border-box; transform: translate(-50%, -50%); background: transparent; border-radius: var(--sim-radius-md); }
.vn-tag { padding: 2px 6px; }
/* the token is centred with margins, never with a transform: simPick writes an inline transform while
   the token is dragged, and it would replace the centring and leave the token trailing the pointer */
.trr-ring { position: absolute; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; width: 120px; height: 120px; margin-left: -60px; margin-top: -60px; border-radius: 999px; border: 6px solid var(--sim-series-3); background: color-mix(in oklab, var(--sim-series-3) 16%, var(--sim-bg-surface)); color: var(--sim-label); font: 800 var(--sim-text-xl)/1 var(--sim-font-display, var(--sim-font)); cursor: grab; box-shadow: 0 5px 0 color-mix(in oklab, var(--sim-series-3) 45%, var(--sim-bg-deep)); }
.trr-ring--hint { animation: trr-pulse 1.5s ease-in-out infinite; }
.trr-ring--ghost { border-style: dashed; border-color: color-mix(in oklab, var(--sim-series-3) 62%, transparent); background: color-mix(in oklab, var(--sim-series-3) 8%, transparent); color: color-mix(in oklab, var(--sim-label) 76%, transparent); box-shadow: none; cursor: default; }
.trr-armed { outline: 3px solid var(--sim-accent); outline-offset: 3px; }
@keyframes trr-pulse { 50% { opacity: 0.5; } }
@media (prefers-reduced-motion: reduce) { .trr-ring--hint { animation: none; } }
.trr-count { position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; gap: var(--sim-space-2); padding: 0 14px; border: 2.5px solid var(--sim-stroke); border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); color: var(--sim-label); font: 800 var(--sim-text-2xl)/1 var(--sim-font-display, var(--sim-font)); cursor: pointer; box-shadow: 0 4px 0 var(--sim-stroke); }
.trr-count:hover { background: var(--sim-bg-deep); }
.trr-count:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.trr-count svg { width: 22px; height: 22px; flex: none; }
`;

export class ThreeRingRegionsSceneL05 extends SvgScene {
  static BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
  static WIDTH = 680;
  static HEIGHT = 492;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 540;
  static CONTROLS = [];
  static ARIA_LABEL = 'A box U holds two overlapping rings, A and B; a third ring, C, waits in a tray. ' +
    'Drag ring C into the box to add its regions, then tap each region once to count it; a tap on the ' +
    'counter chip beside the box clears the count.';

  constructor(container, config) {
    super(container, config);
    this.pick = null;
    this._hasC = false;
    this._counted = new Set();
    this._tap = null;
    this._armed = false;
    this._press = false;
    this._onItem = false;
    this._onReset = false;
    this._onBin = false;
    this._vk = '';
    this._v = null;
  }

  css() { return PHONE_TARGETS + VENN_CSS + TR_CSS; }
  stageHeight(st) { return st.portrait ? this.constructor.PORTRAIT_HEIGHT : 460; }

  async setup() {
    await super.setup();
    // A capture-phase pointerdown records what the press began on: the pick handle, the counter or a bin.
    this._itemDown = (e) => {
      const t = e.target;
      this._onItem = !!t?.closest?.('[data-item]');
      this._onReset = !!t?.closest?.('[data-reset]');
      this._onBin = !!t?.closest?.('[data-bin]');
    };
    this.sv.wrap.addEventListener('pointerdown', this._itemDown, true);
    // The keyboard path (Enter on the focused counter) and a click-only tool arrive as a click;
    // a pointer tap is handled on release, so the click that follows it is ignored.
    this._rootClick = (e) => {
      if (this._press) { this._press = false; return; }
      const t = e.target;
      const near = (sel) => t?.closest?.(sel);
      if (near('[data-reset]')) { this._clearCount(); return; }
      if (near('[data-item]')) { this._armed = !this._armed; this.repaint(); return; }
      if (this._armed) {
        const bin = near('[data-bin]');
        const target = bin ? bin.dataset.bin : this._targetAt(this.sv.point(e));
        if (target) { this._setC(target === 'box'); this._armed = false; this.repaint(); }
        return;
      }
      const reg = near('[data-region]');
      if (reg) {
        const m = Number(String(reg.dataset.region).replace(/^m/, ''));
        if (Number.isInteger(m)) this._countMask(m);
      }
    };
    this.root.addEventListener('click', this._rootClick);
    this.pick = simPick(this.root, {
      items: '[data-item]',
      targets: '[data-bin]',
      targetAt: (pt) => this._dropTargetAt(pt),
      onDrop: (id, bin) => this._setC(bin === 'box'),
    });
  }

  destroy() {
    this.sv?.wrap?.removeEventListener('pointerdown', this._itemDown, true);
    this.root?.removeEventListener('click', this._rootClick);
    this.pick?.destroy?.();
    this.pick = null;
    super.destroy();
  }

  /** Beats 0 and 1 mount on the two-ring picture with a clear count; beat 2 keeps the learner's count. */
  enter(step) {
    this._tap = null;
    this._armed = false;
    this._press = false;
    this._onItem = false;
    this._onReset = false;
    this._onBin = false;
    if (step === 2) { this._hasC = true; return; }
    this._hasC = false;
    this._counted = new Set();
  }

  /** The rooms the current picture has: the two-ring picture owns masks 0-3 only. */
  _masks() { return this._hasC ? ROOMS_3 : ROOMS_2; }

  _countMask(mask) {
    if (this._counted.has(mask)) return;
    this._counted.add(mask);
    this.repaint();
  }

  _clearCount() {
    if (!this._counted.size) return;
    this._counted = new Set();
    this.repaint();
  }

  /** Ring C in the box (true) or back in its tray (false); leaving drops the four three-ring rooms. */
  _setC(inBox) {
    if (this._hasC === inBox) return;
    this._hasC = inBox;
    this._armed = false;
    if (!inBox) for (const m of C_MASKS) this._counted.delete(m);
    this.repaint();
  }

  /* ---- input ---- */

  _in(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }

  /** Client point -> stage px -> 'box', 'tray' or null (off both). */
  _dropTargetAt(pt) {
    const svg = this.sv?.wrap?.querySelector('.sv-main');
    const m = svg?.getScreenCTM?.();
    if (!m || typeof DOMPoint !== 'function') return undefined;
    const p = new DOMPoint(pt.clientX, pt.clientY).matrixTransform(m.inverse());
    return this._targetAt(p);
  }

  /** The bin a stage point falls in: the tray, the box, or null. */
  _targetAt(p) {
    const L = this._layout(this.sv);
    if (this._in(p, L.tray)) return 'tray';
    if (this._in(p, L.box)) return 'box';
    return null;
  }

  pointerDown(p) {
    this._press = false;
    this._tap = { x: p.x, y: p.y, moved: false, item: this._onItem, reset: this._onReset, bin: this._onBin };
  }

  pointerMove(p) {
    if (this._tap && Math.hypot(p.x - this._tap.x, p.y - this._tap.y) > 8) this._tap.moved = true;
    return false;
  }

  pointerUp(p) {
    const tap = this._tap;
    this._tap = null;
    this._press = true;                                       // the click that follows this press is not ours to read
    if (!tap || tap.moved) return;
    if (tap.reset) { this._clearCount(); return; }             // the counter chip: back to 0
    if (tap.item) { this._armed = !this._armed; this.repaint(); return; }   // ring C: take it up or put it down
    if (this._armed) {                                        // ring C is in hand: this tap places it
      const t = this._targetAt(tap);
      if (t) { this._setC(t === 'box'); this._armed = false; this.repaint(); }
      return;                                                 // a tap with ring C in hand is never a count
    }
    const mask = this.spec(this.sv).regionOf(p);
    if (mask != null) this._countMask(mask);
  }

  /* ---- layout ---- */

  /** The box, the counter and the tray in stage px, laid out from st.W / st.H (never a fixed width). */
  _layout(st) {
    if (st.portrait) {
      const boxW = Math.max(200, st.W - 16);
      const boxH = Math.max(200, Math.min(480, st.H - 176));
      const bandY = 8 + boxH + 8;
      const half = Math.max(90, (boxW - 12) / 2);
      return {
        box: { x: 8, y: 8, w: boxW, h: boxH, rx: 16 },
        counter: { x: 8, y: bandY, w: half, h: 56 },
        tray: { x: 8 + half + 12, y: bandY, w: half, h: Math.max(80, Math.min(148, st.H - bandY - 8)) },
      };
    }
    const boxW = Math.max(220, Math.min(440, st.W - 180, st.H - 16));
    const colX = 8 + boxW + 12;
    const colW = Math.max(130, st.W - colX - 8);
    return {
      box: { x: 8, y: 8, w: boxW, h: boxW, rx: 16 },
      counter: { x: colX, y: 12, w: colW, h: 52 },
      tray: { x: colX, y: 76, w: colW, h: Math.max(90, Math.min(200, st.H - 84)) },
    };
  }

  spec(st) {
    const key = `${st.W}x${st.H}:${st.portrait}:${this._hasC}`;
    if (this._vk === key) return this._v;
    const box = this._layout(st).box;
    this._v = this._hasC
      ? vennSpec({ box, rings: [{ id: 'A' }, { id: 'B' }, { id: 'C' }], overlap: st.portrait ? 0.55 : 0.46, pad: st.portrait ? 16 : 20, labelRoom: 24 })
      : vennSpec({ box, rings: [{ id: 'A' }, { id: 'B' }], overlap: 0.34, pad: st.portrait ? 16 : 20, labelRoom: 26, axis: st.portrait ? 'y' : 'x' });
    this._vk = key;
    return this._v;
  }

  /* ---- paint ---- */

  paint(st) {
    const V = this.spec(st);
    const L = this._layout(st);
    const out = vennSvg(V, { boxLabel: 'U', labels: false });
    const box = L.box, tray = L.tray, counter = L.counter;
    let over = `<div class="trr-bin sv-hit" data-bin="box" aria-label="Box U" style="left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px"></div>`;
    over += out.over;
    const masks = this._masks().filter((m) => V.region(m));
    for (const mask of masks) {
      const reg = V.region(mask);
      const mw = chipWidth(LABELS[mask], reg.anchor.room);
      over += chip(LABELS[mask], reg.anchor.x, reg.anchor.y, { tone: this._counted.has(mask) ? 'gold' : 'plain', size: 'sm', cls: 'vn-tag' })
        .replace('style="', `style="--mw:${mw}px;`);
    }
    // The hit boxes sit on the anchors; their size follows the anchor spacing so they never overlap.
    const anchors = masks.map((m) => V.region(m).anchor);
    let dmin = Infinity;
    for (let i = 0; i < anchors.length; i++) {
      for (let j = i + 1; j < anchors.length; j++) {
        dmin = Math.min(dmin, Math.hypot(anchors[i].x - anchors[j].x, anchors[i].y - anchors[j].y));
      }
    }
    const hit = Math.max(28, Math.min(60, Math.round((dmin === Infinity ? 60 : dmin) * 0.8)));
    for (const mask of masks) {
      const a = V.region(mask).anchor;
      over += `<div class="trr-hit sv-hit" data-region="m${mask}" aria-hidden="true" `
        + `style="left:${a.x}px;top:${a.y}px;width:${hit}px;height:${hit}px"></div>`;
    }
    V.rings.forEach((ring, i) => {
      const cls = ring.id === 'C' ? `sv-hit${this._armed ? ' trr-armed' : ''}` : undefined;
      let c = chip(ring.id, ring.labelAt.x, ring.labelAt.y, { tone: ringTone(V, {}, i), cls });
      if (ring.id === 'C') c = c.replace('<span ', '<span data-item="C" aria-label="Ring C" ');
      over += c;
    });
    over += `<div class="trr-tray sv-hit" data-bin="tray" aria-label="Ring C's tray" style="left:${tray.x}px;top:${tray.y}px;width:${tray.w}px;height:${tray.h}px"></div>`;
    if (!this._hasC) {
      over += `<span class="trr-ring sv-hit${this.stepIndex > 0 ? ' trr-ring--hint' : ''}${this._armed ? ' trr-armed' : ''}" data-item="C" data-narr="ring-c" aria-label="Ring C" `
        + `style="left:${tray.x + tray.w / 2}px;top:${tray.y + tray.h / 2}px">C</span>`;
    } else {
      // Ring C is in the box: its bay keeps a dashed ghost, so the bay is never a dead slab and the
      // learner can see where C goes back. A ghost, not a handle: it carries no data-item.
      over += `<span class="trr-ring trr-ring--ghost" aria-hidden="true" `
        + `style="left:${tray.x + tray.w / 2}px;top:${tray.y + tray.h / 2}px">C</span>`;
    }
    over += `<button type="button" class="trr-count sv-hit" data-reset aria-label="Reset the count" `
      + `style="left:${counter.x}px;top:${counter.y}px;width:${counter.w}px;height:${counter.h}px">`
      + `<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:var(--sim-label);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round">`
      + `<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg>`
      + `<b>${this._counted.size}</b></button>`;
    return { svg: out.svg, over, head: '' };
  }

  /* ---- the hand-over state the Tests rows read ---- */

  testState() {
    const V = this.spec(this.sv);
    const rooms = this._masks().filter((m) => V.region(m));
    const text = this.root?.textContent ?? '';
    return {
      stage: this.stepIndex,
      hasC: this._hasC,
      count: this._counted.size,
      counted: [...this._counted].sort((a, b) => a - b).join(','),
      labelCount: rooms.length,
      labels: rooms.map((m) => LABELS[m]).join('|'),
      roomCount: this.root?.querySelectorAll?.('[data-region]')?.length ?? 0,
      digits: (text.match(/\d+/g) ?? []).join(','),
      cHandle: !!this.root?.querySelector?.('[data-item="C"]'),
      trayRing: !!this.root?.querySelector?.('.trr-ring'),
    };
  }
}
