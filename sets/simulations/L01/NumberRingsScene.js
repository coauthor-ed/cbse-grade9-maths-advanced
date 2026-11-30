/**
 * NumberRingsScene - the kit Venn with number chips (sets L01, blk-l01-s05 "Numbers in Rings").
 *   beat 0: twelve chips in a tray; tap one (or Sort the rest) and it flies to the region the two rules give it
 *   beat 1: every chip placed; the ring chips tick up to 6 and 4; the sum line reads 6 + 4 = 10
 *   beat 2: the four outside chips dim; 8 inside
 *   beat 3: 6 and 12 pulse in the overlap; the line becomes 6 + 4 - 2 = 8, each term in its ring's tone.
 *           This is the first sight of the formula, with no n( ) yet.
 * Chips from beat 1: even ring, multiple-of-3 ring, overlap. Every count is tallied from the placed chips.
 *
 * Base chain: extends SvgScene
 */
import { SvgScene, chip, liveChip, cushionCircle, fill } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, vennSvg, regionColor, ringTone, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { flyTo, flyMany, flying } from 'simulations/base/kit/SimFlySvg.js';
import { termsSvg, transformTermsSvg, MORPH_SVG_CSS } from 'simulations/base/kit/SimMorphSvg.js';
import { countUp } from 'simulations/base/kit/SimMorphSpec.js';
import { indicateSvg, tintCss, INDICATE_S } from 'simulations/base/kit/SimFocusSvg.js';
import { tapLight } from 'simulations/base/kit/TapLight.js';
import { groupSvg, groupEdgeSvg } from '../L03/VennRegionsBase.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const NUMS = Array.from({ length: 12 }, (_, i) => i + 1);
const R = 17;
const maskOfN = (k) => (k % 2 === 0 ? 1 : 0) | (k % 3 === 0 ? 2 : 0);
const MAP = [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]);
const HEADS = ['Sort 1 to 12', 'Add the rings', 'Count what is there', 'Counted twice'];
const T1 = 'var(--sim-series-1-ink)', T4 = 'var(--sim-series-4-ink)', T5 = 'var(--sim-series-5-ink)';
const EQ_A = [{ p: '6', id: 'six', col: T1 }, { p: ' + ', id: 'plus' }, { p: '4', id: 'four', col: T4 }, { p: ' = ', id: 'eq' }, { p: '10', id: 'ten' }];
const EQ_B = [{ p: '6', id: 'six', col: T1 }, { p: ' + ', id: 'plus' }, { p: '4', id: 'four', col: T4 }, { p: ' \u2212 ', id: 'minus' }, { p: '2', id: 'two', col: T5 }, { p: ' = ', id: 'eq' }, { p: '8', id: 'eight' }];
const CHIPS = [
  { id: 'even', label: 'even ring', targets: ['A'], tone: 1 },
  { id: 'three', label: 'multiple-of-3 ring', targets: ['B'], tone: 4 },
  { id: 'both', label: 'overlap', targets: ['A&B'], tone: 5 },
];
const seg = (t, a, len) => Math.max(0, Math.min(1, (t - a) / len));

export class NumberRingsScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Sort the numbers 1 to 12 into the rings even and multiple of 3, then add the ring counts, see that only 8 numbers sit inside the rings, and find the 2 numbers that were counted twice.';
  static CONTROLS = [];

  css() { return PHONE_TARGETS + VENN_CSS + MORPH_SVG_CSS + `
    .nr-btn { all: unset; cursor: pointer; font: inherit; color: inherit; padding: 0 2px; }
    .nr-tap { pointer-events: auto; cursor: pointer; }
    .nr-tap:hover { filter: brightness(1.07); }
    .nr-tap { padding-left: 2px; padding-right: 2px; }
    .nr-tap .nr-btn { display: inline-flex; align-items: center; justify-content: center; min-width: 38px; min-height: 40px; }
    .nr-rest { min-height: 44px; padding: 6px 16px; font: 800 var(--sim-text-md)/1.1 var(--sim-font); color: var(--sim-label); cursor: pointer;
      background: color-mix(in oklab, var(--sim-accent) 20%, var(--sim-bg-surface)); border: calc(2px * var(--look-rim)) solid var(--sim-accent); border-radius: var(--look-pill);
      box-shadow: 0 calc(3px * var(--look-lip)) 0 color-mix(in oklab, var(--sim-accent) 62%, var(--sim-bg-deep)); }`; }
  static HEIGHT = 690;
  static PORTRAIT_HEIGHT = 680;
  stageHeight(st) { return st.portrait ? 456 : 500; }

  async setup() {
    this.placed = new Map();
    this._batch = null;
        this._vk = null;
    this._v = null;
    this._L = null;
    this.tl = tapLight({ label: 'Rings', chips: [], onChange: () => this.repaint() });
    await super.setup();
    this.tl.mount(this.root, this);
    // The tray chips are real buttons on the overlay; one delegated listener handles all twelve.
    this.root.addEventListener('click', (e) => {
      const b = e.target?.closest?.('[data-chip]');
      if (b) this._tap(Number(b.dataset.chip));
      if (e.target?.closest?.('[data-sortrest]')) this._sortRest();
    });
  }

  destroy() { this.tl?.destroy(); super.destroy(); }

  // --- layout (rebuilt only when the stage size changes) ---------------------------------------
  lay(st) {
    const W = st.W, P = st.portrait;
    const cardY = P ? 322 : 372, cardH = P ? 144 : 124;
    return {
      box: { x: 8, y: 6, w: W - 16, h: cardY - 22 },
      card: { x: 8, y: cardY, w: W - 16, h: cardH },
      per: P ? 6 : 12, pitch: P ? Math.min(58, (W - 24) / 6) : Math.min(54, (W - 32) / 12),
      trayY: P ? cardY + 26 : cardY + 32, rowGap: 50,
      eqX: W / 2, eqY: P ? cardY + 66 : cardY + 62,
      cntX: W / 2, cntY: P ? cardY + 114 : cardY + 98, restY: P ? cardY + 118 : cardY + 90,
    };
  }

  _Lget() {
    const k = `${this.sv.W}|${this.sv.H}`;
    if (this._Lk !== k || !this._L) { this._L = this.lay(this.sv); this._Lk = k; this._vk = null; }
    return this._L;
  }

  spec(st) {
    if (this._v && this._vk === `${st.W}|${st.H}`) return this._v;
    const L = this._Lget();
    this._vk = `${st.W}|${st.H}`;
    this._v = vennSpec({ box: L.box, rings: [{ id: 'A', label: 'even', labelDeg: -105 }, { id: 'B', label: 'multiple of 3', labelDeg: -75 }], overlap: 0.4, axis: 'x' });
    const by = new Map();
    for (const k of NUMS) { const m = maskOfN(k); by.set(m, [...(by.get(m) ?? []), k]); }
    this._slots = new Map();
    for (const [m, ks] of by) {
      const sl = this._v.slots(m, ks.length, { r: R, gap: 8 });
      ks.forEach((k, i) => this._slots.set(k, { x: sl[i].x, y: sl[i].y, r: sl.r }));
    }
    return this._v;
  }

  _trayPos(k) {
    const L = this._Lget(), i = k - 1, row = Math.floor(i / L.per), col = i % L.per;
    return { x: this.sv.W / 2 + (col - (L.per - 1) / 2) * L.pitch, y: L.trayY + row * L.rowGap };
  }
  _slot(k) { return this._slots?.get(k) ?? this._trayPos(k); }

  tally() {
    const tl = { 0: 0, 1: 0, 2: 0, 3: 0 };
    for (const k of this.placed.keys()) tl[maskOfN(k)]++;
    return tl;
  }

  // --- state per beat ---------------------------------------------------------------------------
  enter(step) {
    this._batch = null;
        let run = 0.4;                             // a beat with nothing running still settles
    if (step === 0) this.placed = new Map();
    else {
      this.placed ??= new Map();
      const rest = NUMS.filter((k) => !this.placed.has(k));
      if (rest.length) {
        for (const k of rest) this.placed.set(k, maskOfN(k));
        this._batch = rest.map((k) => ({ key: `n${k}`, from: this._trayPos(k), to: this._slot(k) }));
        run = 0.6 + rest.length * 0.09 + 1.2;
      }
    }
    // the ring counts tick from 0.9 s to 1.95 s and the beat 3 morph runs to 1.6 s: the clock has to
    // outlast them, or the counts freeze half way (a parked loop never repaints them)
    if (step >= 1) run = Math.max(run, 2.0);
    if (step === 3) run = Math.max(run, 2.8);
    this.tl?.set({ chips: step === 0 ? [] : CHIPS, lit: step === 3 ? 'both' : null });
    this.play(run);
  }

  /** The chips a chip lights, or the inside of the rings on beat 2. */
  litNums() {
    if (this.tl?.any()) {
      const t = this.tl.chip()?.id;
      return NUMS.filter((k) => (t === 'even' ? k % 2 === 0 : t === 'three' ? k % 3 === 0 : maskOfN(k) === 3));
    }
    return (this.stepIndex ?? 0) === 2 ? NUMS.filter((k) => maskOfN(k) !== 0) : null;
  }

  _tap(k) {
    if ((this.stepIndex ?? 0) !== 0 || this.placed.has(k) || flying(this.live)) return;
    this.placed.set(k, maskOfN(k));
    this.repaint();
    this.play(1.2);
  }

  _sortRest() {
    if (flying(this.live)) return;               // a repaint mid-batch would retarget every chip
    const rest = NUMS.filter((k) => !this.placed.has(k));
    if (!rest.length) return;
    for (const k of rest) this.placed.set(k, maskOfN(k));
    this._batch = rest.map((k) => ({ key: `n${k}`, from: this._trayPos(k), to: this._slot(k) }));
    this.repaint();
    this.play(0.6 + rest.length * 0.09 + 1.2);
  }

  testState() {
    const ns = [...this.placed.keys()].sort((a, b) => a - b), tl = this.tally();
    return {
      stage: this.stepIndex ?? 0, nPlaced: this.placed.size,
      countA: tl[1] + tl[3], countB: tl[2] + tl[3], inside: tl[1] + tl[2] + tl[3],
      lens: ns.filter((k) => maskOfN(k) === 3).join(','), outside: ns.filter((k) => maskOfN(k) === 0).join(','),
    };
  }

  // --- picture -----------------------------------------------------------------------------------
  paint(st) {
    const V = this.spec(st), s = this.stepIndex ?? 0, L = this._Lget(), W = st.W;
    const lit = this.tl?.any() ? { masks: V.exprMask(this.tl.lit()[0]), tone: this.tl.chip().tone } : null;
    const out = vennSvg(V, s === 0 ? { boxLabel: false } : { boxLabel: false, labels: false, tint: lit ? 0.08 : 0.16 });
    if (lit) out.svg += groupSvg(V, lit, 'nr') + groupEdgeSvg(V, lit);
    out.svg = `<rect x="${L.card.x}" y="${L.card.y}" width="${L.card.w}" height="${L.card.h}" rx="14" ${fill('var(--sim-bg-surface)')}/>` + out.svg;
    if (s === 0) {
      out.over += NUMS.filter((k) => !this.placed.has(k))
        .map((k) => chip(`<button class="nr-btn" data-chip="${k}">${k}</button>`, this._trayPos(k).x, this._trayPos(k).y,
          { tone: 'plain', size: 'big', math: true, cls: 'nr-tap' })).join('');
      if (this.placed.size < NUMS.length) out.over += `<button type="button" class="nr-rest sv-hit" data-sortrest style="position:absolute;left:${(W / 2).toFixed(1)}px;top:${L.restY.toFixed(1)}px;transform:translate(-50%,-50%)">Sort the rest</button>`;
    }
    if (s === 3) out.over += chip('counted twice', W / 2, L.cntY, { tone: 5, size: 'big', cls: 'sv-pop', delay: 1.4 });
    return { ...out, head: chip(HEADS[s] ?? '', 0, 0, { tone: 'plain', size: 'big', static: true }) };
  }

  animate(st, t) {
    const live = this.live, s = this.stepIndex ?? 0, V = this.spec(st), L = this._Lget();
    const tl = this.tally(), lit = this.litNums();
    if (this._batch) flyMany(live, this._batch, { lag: 0.09, arc: 22 });
    const batch = this._batch ? new Set(this._batch.map((it) => it.key)) : null;
    // beat 3: one Indicate about the middle of the lens, tinting the two chips it holds
    const lens = NUMS.filter((k) => maskOfN(k) === 3).map((k) => this._slot(k));
    const lc = { x: lens.reduce((a, p) => a + p.x, 0) / (lens.length || 1), y: lens.reduce((a, p) => a + p.y, 0) / (lens.length || 1) };
    const ind = s === 3 ? indicateSvg(seg(t, 1.5, INDICATE_S), lc.x, lc.y) : null;

    for (const k of NUMS) {
      const key = `n${k}`, placed = this.placed.has(k), to = placed ? this._slot(k) : this._trayPos(k);
      // `from` is read only on a key's first pass, so every chip springs in from its tray place;
      // flyMany has already set the delays, and this same-target call must not reset them
      const pos = flyTo(live, key, this._trayPos(k), to, { arc: 18 });
      if (!placed) continue;                      // an unplaced chip is its overlay button in the tray
      let col = regionColor(V, {}, maskOfN(k)) ?? 'var(--sim-surface-raised)';
      let ink = 'var(--sim-label)';
      if (lit && !lit.includes(k)) { col = 'color-mix(in oklab, var(--sim-bg-surface) 70%, var(--sim-stroke))'; ink = 'color-mix(in oklab, var(--sim-label) 62%, transparent)'; }
      let tr = `translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)})`;
      if (ind?.transform && maskOfN(k) === 3) { col = tintCss(col, ind.k ?? 0); tr += ` ${ind.transform}`; }
      const g = live.shape(key, 'g', { html: cushionCircle(0, 0, R, col, { lift: 3, gloss: false })
        + `<text y="6" text-anchor="middle" style="fill:${ink};font-size:15px;font-weight:700">${k}</text>` });
      live.attrs(g, { transform: tr });
    }
    if (this._batch && !flying(live)) this._batch = null;

    if (s >= 1) {   // ring name + tallied count in one chip, where the kit label chip would sit
      const lab = ['even', 'multiple of 3'];
      V.rings.forEach((r, i) => {
        const n = Math.round(countUp(0, r.bit === 1 ? tl[1] + tl[3] : tl[2] + tl[3], Math.max(0, t - 0.9 - i * 0.25), 0.8));
        liveChip(live, `rc${i}`, `${lab[i]}: ${n}`, r.labelAt.x, r.labelAt.y, { tone: ringTone(V, {}, i), size: 'big' });
      });
      if (s <= 2) termsSvg(live, 'eq', EQ_A, L.eqX, L.eqY, { size: 40, align: 'center' });
      if (s === 2) liveChip(live, 'inside', `${tl[1] + tl[2] + tl[3]} inside the rings`, L.cntX, L.cntY, { tone: 'plain', size: 'big' });
    }
    if (s === 3) transformTermsSvg(live, 'eq', EQ_A, EQ_B, L.eqX, L.eqY, seg(t, 0.3, 1.1), { size: 40, align: 'center' });
  }
}
