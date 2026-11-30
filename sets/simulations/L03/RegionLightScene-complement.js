/**
 * RegionLightScene-complement - blk-l03-s03 (The Complement Needs a Box / U Is Your Class / U Is Your
 * School). One ring inside a box the learner switches between two settings: a class of 30 with 16 boys,
 * then a school of 200 with 104 boys, 94 girls and 2 adults. Ring A now holds every boy in the school.
 * Chips A and A' light their region and step the other people back. A' takes the stripes it has in every
 * scene of the module.
 *
 * The box U grows when the switch moves to the school. The three counts live in a card beside the box (under it in
 * portrait), so no number sits on a figure. The switch sits inside the scene, in the title row.
 *
 * Base chain: extends SvgScene, via ./VennRegionsBase.js
 */
import { chip } from 'simulations/base/kit/SimSvg.js';
import { iconSvg } from 'simulations/base/kit/SimIcons.js';
import { countSvg } from 'simulations/base/kit/SimMorphSvg.js';
import { VennRegionsBase } from './VennRegionsBase.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const SETTINGS = {
  class: { u: 'Your class', boys: 16, girls: 14, adults: 0 },
  school: { u: 'Your school', boys: 104, girls: 94, adults: 2 },
};
const ADULTS = ['teacher', 'watchman'];
const TONE = { boy: 1, girl: 4, adult: 5 };
const ROLL = 1.1, PULSE = 0.9;
const CARD_W = 152;       // the readings card's width, landscape
const CARD_GAP = 16;      // the gap between the figure area and the card
const FRAME = 56;         // the class box's frame around the ring
const ids = (p, n) => Array.from({ length: n }, (_, i) => `${p}${i}`);
const f1 = (v) => (Math.round(v * 10) / 10).toString();

/** Add data-narr to the kit-drawn box rect (the visible one, not the lip under it). */
function tagBox(svg, V, id) {
  const B = V.box;
  const open = `<rect x="${f1(B.x)}" y="${f1(B.y)}" width="${f1(B.w)}" height="${f1(B.h)}"`;
  return svg.replace(open, open.replace('<rect ', `<rect data-narr="${id}" `));
}

export class RegionLightSceneComplement extends VennRegionsBase {
  static BEAT_STEP_MAP = MAP;
  static HEIGHT = 600;
  static PORTRAIT_HEIGHT = 610;
  static ARIA_LABEL = 'A box U with one ring A holding boy figures. Everything in the box outside the ' +
    'ring is A prime. A switch changes U from your class (30 in U, 16 in A, 14 outside) to your school ' +
    '(200 in U, 104 in A, 96 outside, with a teacher and a watchman among them).';
  static CONTROLS = [];

  constructor(container, config) {
    super(container, config);
    this.set = 'class';
    this.from = { u: 0, a: 0, out: 0 };   // the numbers the count roll starts from
    this.pulse = null;
  }

  /** The figure area, the fixed ring and the readings card, for this stage size. */
  layout(st) {
    const cardW = Math.max(120, Math.min(CARD_W, st.W - 300));
    const cardX = st.W - 16 - cardW;
    const area = st.portrait
      ? { x: 8, y: 8, w: st.W - 16, h: st.H - 124 }
      : { x: 16, y: 8, w: cardX - 16 - CARD_GAP, h: st.H - 16 };
    const r = Math.round(Math.min(area.w, area.h) * 0.3);
    const cx = Math.round(area.x + area.w / 2), cy = Math.round(area.y + area.h / 2);
    const side = 2 * (r + FRAME);
    let col;
    if (st.portrait) {
      const top = area.y + area.h + 10, h = Math.max(90, st.H - top - 10);
      const rows = [Math.round(top + h * 0.18), Math.round(top + h * 0.5), Math.round(top + h * 0.82)];
      const tagX = Math.round(st.W * 0.37), numRight = Math.round(st.W * 0.71);
      col = { tagX, numRight, rows, card: { x: tagX - 40, y: top, w: numRight + 16 - tagX + 40, h } };
    } else {
      const rows = [cy - 90, cy, cy + 90];
      col = {
        tagX: cardX + 30, numRight: cardX + cardW - 14, rows,
        card: { x: cardX, y: rows[0] - 30, w: cardW, h: (rows[2] + 26) - (rows[0] - 30) },
      };
    }
    return {
      area, ring: { cx, cy, r }, col,
      classBox: { x: cx - side / 2, y: cy - side / 2, w: side, h: side },
      schoolBox: area,
    };
  }

  /**
   * The size of one mark. The ring keeps its size at both settings (the slide: the same ring sits in a
   * much bigger box), so the class setting cannot have a smaller ring; instead the marks are drawn
   * bigger there, so 30 people fill the class box and the 16 boys fill the ring instead of leaving it
   * an empty circle. At the school setting they stay small, so 200 of them read as a crowd.
   */
  classMarkR() {
    const R = this.layout(this.sv).ring.r;
    return Math.max(12, Math.min(24, Math.round(R * 0.18)));
  }

  /**
   * The marks: the class setting draws them bigger, so the ring is full of boys and the class box is
   * full of people; the school setting keeps them small, so 200 of them read as a crowd. The slot
   * radius is per region: the ring has room for big marks and the thin band outside it does not, so
   * the kit shrinks the band's marks itself.
   */
  slots(V) {
    const key = `${this.chipKey()}|${Math.round(V.box.x)},${Math.round(V.box.y)},${Math.round(V.box.w)},${Math.round(V.box.h)}`;
    if (this._mk === key) return this._ms;
    this._mk = key;
    const chips = typeof this._s.chips === 'function' ? this._s.chips() : this._s.chips;
    const r = this.set === 'class' ? this.classMarkR() : this._s.chipR;
    const map = new Map();
    for (const [ms, labels] of Object.entries(chips ?? {})) {
      const mask = Number(ms);
      const sl = V.slots(mask, labels.length, { r, gap: this._s.gap });
      labels.forEach((lb, i) => map.set(String(lb), { x: sl[i].x, y: sl[i].y, r: sl.r, mask }));
    }
    this._ms = map;
    return map;
  }

  configure() {
    const self = this;
    const ring = {
      id: 'A', label: 'A',
      get cx() { return self.layout(self.sv).ring.cx; },
      get cy() { return self.layout(self.sv).ring.cy; },
      get r() { return self.layout(self.sv).ring.r; },
    };
    return {
      rings: [ring], row: false, layers: [],
      tap: { label: 'Sets in the box', chips: [
        { id: 'a', label: 'A', say: 'set A', targets: ['A'], tone: 1 },
        { id: 'ap', label: 'A\u2032', say: 'A prime', targets: ["A'", 'hatch'], tone: 1 },
      ] },
      chips: () => {
        const s = SETTINGS[this.set];
        return { 1: ids('b', s.boys), 0: [...ids('g', s.girls), ...ADULTS.slice(0, s.adults)] };
      },
      chipKey: () => this.set,
      chipR: 9, gap: 3, regionOrder: [1, 0],
      box: (st) => { const L = this.layout(st); return this.set === 'school' ? L.schoolBox : L.classBox; },
    };
  }

  counts() {
    const s = SETTINGS[this.set];
    return { u: s.boys + s.girls + s.adults, a: s.boys, out: s.girls + s.adults };
  }

  enter(step) {
    this.pulse = null;
    this._fresh = [];
    this._popAt = null;
    // The beat decides what U is: the class on the first two beats, the school on the last.
    const target = step === 2 ? 'school' : 'class';
    this.from = this.counts();
    this.set = target;
    this.tl?.set({ lit: step >= 1 ? 'ap' : null });
    this.startPop();
  }

  async setup() {
    await super.setup();
    this.root.addEventListener('click', (e) => {
      const b = e.target.closest?.('[data-u]');
      if (b) this.pickU(b.dataset.u);
    });
  }

  pickU(v) {
    if (!SETTINGS[v] || v === this.set) return;
    this.from = this.counts();
    this.set = v;
    this.pulse = null;
    this.startPop();
  }

  pointerDown(p) {
    const m = this.spec(this.sv).regionOf(p);
    if (m == null) return false;
    // The pulse runs on the clock it finds; it never rewinds the count roll.
    this.pulse = { mask: m, at: this.clock ?? 0 };
    if (!this.isPlaying()) this.wake();
    this.repaint();
    return false;
  }

  /** A mark is a kit person glyph, drawn at the slot point the kit chose for its region. */
  itemMarkup(V, label, point) {
    const tone = label[0] === 'b' ? TONE.boy : label[0] === 'g' ? TONE.girl : TONE.adult;
    const h = Math.max(7, point.r * 2.2);
    const k = h / 48;
    const off = this.litNow().size && !this.litNow().has(point.mask);
    return `<g transform="translate(${(-24 * k).toFixed(2)} ${(-24 * k).toFixed(2)}) scale(${k.toFixed(3)})"${off ? ' opacity="0.35"' : ''}>${iconSvg('person', tone)}</g>`;
  }

  headHtml(st) {
    const b = (k, t) => `<button type="button" data-u="${k}" aria-pressed="${this.set === k}">${t}</button>`;
    return chip('U is', 0, 0, { tone: 'plain', size: 'big', static: true })
      + `<span class="rl-sw" role="group" aria-label="What U holds" data-narr="switch">${b('class', 'Your class')}${b('school', 'Your school')}</span>`;
  }

  /** The count column: the three tags beside the three rolling numbers. */
  overHtml(st, V) {
    const L = this.layout(st), r = L.col.rows;
    return chip('U', L.col.tagX, r[0], { tone: 'plain' })
      + chip('A', L.col.tagX, r[1], { tone: 1 })
      + chip('A\u2032', L.col.tagX, r[2], { tone: 1, cls: 'rl-ap' })
      + (this.set === 'school' ? chip('teacher, watchman', V.box.x + V.box.w - 84, V.box.y + 22, { tone: TONE.adult, size: 'sm' }) : '');
  }

  /** The picture: the base's diagram, plus the readings card the three counts sit on. */
  paint(st) {
    const out = super.paint(st);
    out.svg = tagBox(out.svg, this.spec(st), 'box');
    out.svg += this.cardSvg(st);
    return out;
  }

  /**
   * The readings card: one panel under the three tags and their rolling numbers, so the readings read
   * as a card of figures instead of loose numbers at the edge. It is painted with the rest of the
   * picture, below the live layer, so the counts roll on top of it.
   */
  cardSvg(st) {
    const c = this.layout(st).col.card, r = 16;
    return `<rect x="${c.x}" y="${c.y + 5}" width="${c.w}" height="${c.h}" rx="${r}" style="fill:var(--sim-stroke)"/>`
      + `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="${r}"`
      + ' style="fill:color-mix(in oklab, var(--sim-bg-surface) 78%, var(--sim-bg-deep));stroke:var(--sim-stroke);stroke-width:2"/>';
  }

  css() { return `${super.css()}
.rl-sw { display: inline-flex; border: calc(2px * var(--look-rim)) solid var(--sim-stroke); border-radius: var(--look-pill); overflow: hidden; }
.rl-sw button { min-height: 44px; padding: 6px 14px; border: 0; background: var(--sim-bg-surface); color: var(--sim-label); font: 800 var(--sim-text-md)/1.1 var(--sim-font); cursor: pointer; }
.rl-sw button[aria-pressed="true"] { background: color-mix(in oklab, var(--sim-accent) 26%, var(--sim-bg-surface)); }
.rl-sw button:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: -3px; }
`; }

  stageHeight(st) { return st.portrait ? 420 : 430; }

  animate(st, t) {
    super.animate(st, t);   // the marks arrive staggered while _popAt is set
    const V = this.spec(st), live = this.live, c = this.counts(), L = this.layout(st);
    const sty = { align: 'right', size: 26, col: 'var(--sim-label)' };
    countSvg(live, 'cu', this.from.u, c.u, t, ROLL, L.col.numRight, L.col.rows[0] + 12, sty);
    countSvg(live, 'ca', this.from.a, c.a, t, ROLL, L.col.numRight, L.col.rows[1] + 12, sty);
    countSvg(live, 'co', this.from.out, c.out, t, ROLL, L.col.numRight, L.col.rows[2] + 12, sty);
    // The roll is over: the numbers on screen are the origin of the next roll.
    if ((t ?? 0) >= ROLL) this.from = c;
    // A tapped region, and the A' tag on beat 1, get one short pulse: a soft wash over the region.
    const p = this.pulse;
    if (!p) { this.popApTag(0); return; }
    const pt = (t ?? 0) - p.at;
    if (pt < 0 || pt >= PULSE) { this.popApTag(0); return; }
    const u = pt / PULSE;
    const reg = V.region(p.mask);
    if (reg) {
      const e = live.shape('pulse', 'path');
      live.attrs(e, { d: reg.path, 'fill-rule': 'evenodd' });
      live.css(e, { fill: 'var(--sim-accent)', opacity: (0.26 * Math.sin(Math.PI * u)).toFixed(3) });
    }
    if (p.mask === 0) this.popApTag(Math.sin(Math.PI * u));
    live.more();
  }

  /** The A' tag in the count column pops with the pulse over the outside region. */
  popApTag(k) {
    const el = this.root?.querySelector?.('.rl-ap');
    if (!el) return;
    el.style.scale = k > 0.001 ? (1 + 0.32 * k).toFixed(3) : '';
  }

  testState() {
    const s = SETTINGS[this.set], V = this.spec(this.sv);
    const inside = [...this.slots(V)].filter(([, p]) => p.mask === 1).map(([lb]) => lb);
    const out = [...this.slots(V)].filter(([, p]) => p.mask === 0).map(([lb]) => lb);
    const text = (this.root?.textContent ?? '').replace(/\s+/g, ' ');
    return {
      stage: this.stepIndex, u: s.u, inU: s.boys + s.girls + s.adults, inA: s.boys, outside: out.length,
      girls: out.filter((x) => x[0] === 'g').length, adults: out.filter((x) => x[0] !== 'g').length,
      inRing: inside.length, diff: s.boys + s.girls + s.adults - s.boys - out.length,
      hasTag: text.includes("A'"), hasEquals: text.includes('='), text,
    };
  }
}
