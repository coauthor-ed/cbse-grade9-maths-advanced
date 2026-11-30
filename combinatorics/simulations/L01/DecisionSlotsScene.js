/**
 * DecisionSlotsScene - the lesson's slot-row scene, mounted twice:
 * blk-l01-s06 (3 beats: skeleton, two decisions, three decisions) and
 * blk-l02-s06 (2 beats: two digits from 1-5, then allow the repeat).
 * Count chips are steppers; the product line updates live. The lesson's two
 * product recipes live here: beat 1 counts the result up (countSvg), beat 2
 * morphs "12 x 10" into "3 x 2 x 4" (transformTermsSvg). Shared drawing comes
 * from SlotsKit (written by DecisionSlotsKeypadScene; do not edit it here).
 */
import { SvgScene, chip, liveChip, cushionRect, cushionCircle, fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { setTerms, countUp } from 'simulations/base/kit/SimMorphSpec.js';
import { SlotsRow, drawProductLine, MUL, group } from './SlotsKit.js';

const MAP_A = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const MAP_B = [3, 4].map((i) => [{ idx: i, dwellMs: null }]);

const PRESETS = [
  { labels: ['Slot 1', 'Slot 2'], counts: [1, 1] },
  { labels: ['1 boy', '1 girl'], counts: [12, 10] },
  { labels: ['Processor', 'Screen', 'Colour'], counts: [3, 2, 4] },
  { labels: ['Digit 1', 'Digit 2'], counts: [5, 4] },
  { labels: ['Digit 1', 'Digit 2'], counts: [5, 4] },
];

const TITLES = ['One box per decision', 'Two decisions', 'Three decisions', 'Two digits from 1 to 5', 'Set chip 2 to 5'];
/** The unit of the product per stage (one/many) and the slide's own answer: a tick when the chips reach it. */
const UNITS = [
  { one: 'way', many: 'ways' },
  { one: 'way', many: 'ways' },
  { one: 'configuration', many: 'configurations' },
  { one: 'number', many: 'numbers' },
  { one: 'number', many: 'numbers' },
];
const TARGETS = [null, 120, 24, 20, 25];
const DUR = 0.9;
/**
 * The tick is a shape, not a character: the stage font has no U+2713, so a '✓' in the
 * chip rendered as an empty box (seen in this pass's screenshots). The path inherits
 * the chip's own ink (currentColor), so it reads on the green chip in both themes.
 */
const TICK = '<svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true" focusable="false" style="vertical-align:-1px">'
  + '<path d="M2.6 7.4 L5.7 10.6 L11.4 3.9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const TA = mulTerms('12 x 10');
const termsCache = new Map();
/**
 * setTerms has no multiplication token: in '12 x 10' the 'x' arrives as a name, so the
 * morph would draw '3x2x4' - the numbers run together and the sign reads as a letter.
 * That part gets the multiplication sign with the spacing the kit's own set terms use,
 * so the morph reads '12 × 10' -> '3 × 2 × 4', the same line the static beats draw.
 */
function mulTerms(expr) {
  return setTerms(expr).map((p) => (p.p === 'x' ? { ...p, p: ` ${MUL} ` } : p));
}
/** setTerms has no '×' token, so morph term strings join counts with ' x '. */
const termsFor = (counts) => {
  const s = counts.join(' x ');
  let tm = termsCache.get(s);
  if (!tm) { tm = mulTerms(s); termsCache.set(s, tm); }
  return tm;
};

/**
 * A small child beside the reading card, one hand on its edge: hair, eyes, smile, body and a
 * reaching arm. Flat fills in the house palette, so the face reads in both themes.
 */
function mascot(x, feetY) {
  const skin = 'var(--sim-series-2)', ink = 'var(--sim-bg-deep)', shirt = 'var(--sim-series-5)';
  const hx = x + 34, hy = feetY - 78, r = 19;
  return `<g aria-hidden="true">`
    + cushionRect(x + 12, feetY - 62, 44, 62, 14, shirt)
    + `<rect x="${x + 52}" y="${feetY - 52}" width="24" height="13" rx="6" ${fill(shirt)}/>`
    + `<circle cx="${x + 80}" cy="${feetY - 45}" r="7" ${fill(skin)}/>`
    + cushionCircle(hx, hy - 7, r, ink)
    + cushionCircle(hx, hy + 1, r - 2, skin)
    + `<circle cx="${hx - 7}" cy="${hy + 2}" r="2.8" ${fill(ink)}/>`
    + `<circle cx="${hx + 7}" cy="${hy + 2}" r="2.8" ${fill(ink)}/>`
    + `<path d="M${hx - 6} ${hy + 10} q6 6 12 0" ${stroke(ink, 2.6)}/>`
    + `</g>`;
}

export class DecisionSlotsScene extends SvgScene {
  static BEAT_MAPS = { 3: MAP_A, 2: MAP_B };
  static BEAT_STEP_MAP = MAP_A;
  static ARIA_LABEL = 'Slot-row counter: settable count chips over drawn slot boxes with the product updating live on a reading card below; presets of twelve and ten, then three, two and four; a later mount uses two digit slots of five and four.';
  static CONTROLS = [1, 2, 3].map((i) => ({ type: 'number', id: `slot${i}`, label: `Slot ${i}`, min: 1, max: 12, step: 1 }));

  stageHeight(st) { return st.portrait ? 430 : 320; }

  isControlHidden(id) { return id === 'slot3' && this.stepIndex !== 2; }

  getControlValue(id) {
    const i = Number(id.slice(4)) - 1;
    return String((this.row ? this.row.counts[i] : 1) ?? 1);
  }

  /**
   * The COUNT is the mount: 3 beats is blk-l01-s06 (stages 0-2), 2 beats is blk-l02-s06
   * (stages 3-4, the digits 5 and 4).
   *
   * The base class's own onBeatChange takes only the beat and clamps it against the single
   * BEAT_STEP_MAP - the 3-beat map - so on the 2-beat mount it would run stages 0 and 1 (the
   * wrong presets: 1 x 1 and 12 x 10) and the digits the slide names would never appear.
   * This reads the count, picks the map, and does what the base class does for a step change:
   * reset the clock, enter the stage, repaint, ask the host to redraw the controls.
   */
  onBeatChange(beatIndex, beatCount) {
    const map = this.constructor.BEAT_MAPS[beatCount] ?? this.constructor.BEAT_STEP_MAP;
    const n = Number.isFinite(beatIndex) ? Math.trunc(beatIndex) : 0;
    const step = map[Math.max(0, Math.min(n, map.length - 1))][0].idx;
    if (step !== this.stepIndex) {
      this.stepIndex = step;
      this.clockReset();
      this.enter(step);
    }
    this.root.dataset.step = String(step);
    this.repaint();
    this.requestUiUpdate?.();
  }

  enter(step) {
    const p = PRESETS[step] ?? PRESETS[0];
    this.row = new SlotsRow({ labels: p.labels, counts: p.counts, min: 1, max: 12 });
    this._morphOff = false;
    this.play(step === 1 || step === 2 ? DUR : 0.001);
  }

  onControlChange(id, v) {
    if (!this.row || this.isControlHidden(id)) return;
    const i = Number(id.slice(4)) - 1;
    if (i < 0 || i >= this.row.n) return;
    this.row.setChip(i, Number(v));
    this._morphOff = true;
    this.repaint();
    this.liveFrame();
  }

  pointerDown() { this.skip(); return false; }

  /**
   * The slot row stays where it was; the product now lives on a reading card that stands on the
   * floor, which gives the answer a home and fills the lower band the row left empty.
   */
  geo(st) {
    const portrait = !!st.portrait;
    const roomy = st.W >= 560;               // room for the child beside the card
    const floorY = this.stageHeight(st) - 24;
    const cardH = portrait ? 170 : 96;
    const cardW = roomy ? Math.min(400, st.W - 220) : Math.min(340, st.W - 40);
    const cardX = (st.W - cardW) / 2;
    const cardY = floorY - cardH;
    const oy = portrait ? 60 : 8;
    return {
      oy, cardX, cardY, cardW, cardH, floorY,
      lineY: cardY + (portrait ? 72 : 42),   // baseline of the product line
      unitY: cardY + (portrait ? 122 : 72),  // the unit chip under the number
      size: portrait ? 30 : 34,
      mascot: roomy && !portrait ? mascot(cardX - 84, floorY) : '',
    };
  }

  paint(st) {
    const g = this.geo(st);
    return {
      // No backdrop here: the base class paints one under the scene layer (a scene-drawn
      // backdrop would sit in .sv-main, where its blobs are not clipped, and read as clipped).
      // The floor band is the base class's own (paint.floor), so the card stands on it.
      svg: cushionRect(g.cardX, g.cardY, g.cardW, g.cardH, 18, 'var(--sim-bg-surface)')
        + this.row.svg(st, g.oy) + g.mascot,
      over: this.row.over(st, g.oy),
      head: chip(TITLES[this.stepIndex] ?? '', 0, 0, { tone: 'plain', size: 'big', static: true }),
      floor: g.floorY,
    };
  }

  /**
   * The product line is drawn with the '=' at cx, the lhs hanging to its left and the
   * result growing to its right, so the group as a whole is not centred on cx: a long
   * lhs ('12 x 2 x 4') and a short result ('24') push it left of the card's centre,
   * into the child's hand. cx is shifted by half that imbalance so the whole line
   * sits centred on the card instead.
   */
  lineCx(st, g) {
    const p = this.row.product();
    const res = p === null ? '?' : group(p);
    const wL = this.live.measure(this.row.lhsText(), { size: g.size, weight: 800 }).w;
    const wR = this.live.measure(res, { size: g.size, weight: 800 }).w;
    return st.W / 2 - (wR - wL) / 2;
  }

  animate(st, t) {
    const g = this.geo(st), step = this.stepIndex;
    const o = { key: 'p', size: g.size };
    if (step === 1 && !this._morphOff) {
      o.count = { from: 1, t, d: DUR };
    } else if (step === 2) {
      o.terms = { A: TA, B: termsFor(this.row.counts), u: this._morphOff ? 1 : Math.min(1, t / DUR) };
      if (!this._morphOff) o.count = { from: 120, t, d: DUR };
    }
    drawProductLine(this.live, this.row, this.lineCx(st, g), g.lineY, o);
    // The unit under the number, and a tick once the chips give the slide's own answer.
    const p = this.row.product();
    const u = UNITS[step] ?? UNITS[0];
    // The tick lands WITH the number, not with the end of the clock: the count eases out, so
    // the reading reaches the answer before the intro ends (look pass 3 saw '12 x 10 = 120'
    // under a plain chip - the green tick never showed). A morph, when there is one, must be
    // finished too, so the tick never lands on a half-morphed line.
    const shown = o.count ? countUp(o.count.from, p, t, o.count.d) : p;
    const morphed = o.terms ? o.terms.u >= 1 : true;
    const ok = TARGETS[step] != null && p === TARGETS[step] && Math.round(shown) === p && morphed;
    const word = p === 1 ? u.one : u.many;
    liveChip(this.live, 'unit', ok ? `${TICK} ${word}` : word, st.W / 2, g.unitY, { tone: ok ? 'good' : 'accent', math: true });
  }

  testState() {
    return {
      stage: this.stepIndex,
      values: [...this.row.counts],
      product: this.row.product(),
      text: this.row.text(),
    };
  }
}
