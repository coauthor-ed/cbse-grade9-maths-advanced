/**
 * DecisionSlotsScene-npr - L05 blk-l05-s04: a thin variant of
 * simulations/L01/DecisionSlotsScene.js through SlotsKit. Three slots:
 * beat 0 the club's three posts from 12 people (12 x 11 x 10 = 1,320);
 * beat 1 a 3-member wing filling all 3 posts (3 x 2 x 1 = 6). Numerals only -
 * the nPr symbol and the cut-off factorial tower stay in the slide prose.
 */
import { SvgScene, chip, cushionRect, cushionCircle, fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { SlotsRow, drawProductLine, group } from '../L01/SlotsKit.js';

/**
 * The house's small child beside the card: hair, eyes, smile, body and a reaching
 * arm, one hand on the card's edge. Flat fills in the house palette, so the face
 * reads in both themes. (The kit's figure helper is canvas-only; the owner scene
 * draws this one in SVG the same way.)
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

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);

const PRESETS = [
  { labels: ['President', 'Vice-President', 'Secretary'], counts: [12, 11, 10] },
  { labels: ['Post 1', 'Post 2', 'Post 3'], counts: [3, 2, 1] },
];

const TITLES = ['One symbol, shrinking slots', 'The two edges of the rule'];

export class DecisionSlotsSceneNpr extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Post-filling slot counter: three slots with settable count chips over drawn slot boxes, and the live product on a reading card below, beside a child with a hand on it; twelve, eleven and ten for the three club posts, then three, two and one when a three-member wing fills all three posts.';
  static CONTROLS = [1, 2, 3].map((i) => ({ type: 'number', id: `slot${i}`, label: `Slot ${i}`, min: 1, max: 12, step: 1 }));

  stageHeight(st) { return st.portrait ? 430 : 320; }

  getControlValue(id) {
    const i = Number(id.slice(4)) - 1;
    return String(this.row ? this.row.counts[i] : 1);
  }

  enter(step) {
    const p = PRESETS[step] ?? PRESETS[0];
    this.row = new SlotsRow({ labels: p.labels, counts: p.counts, min: 1, max: 12 });
    this.play(0.001);
  }

  onControlChange(id, v) {
    if (!this.row) return;
    const i = Number(id.slice(4)) - 1;
    if (i < 0 || i >= this.row.n) return;
    this.row.setChip(i, Number(v));
    this.repaint();
    this.liveFrame();
  }

  /**
   * The composition the owner scene uses (L01/DecisionSlotsScene): the slot row high
   * in the stage, the product on a cushioned reading card that stands on the base
   * class's floor band, and the child with a hand on the card's left edge. The floor
   * band is what the row's lower half used to be - a bare void with nothing in it.
   */
  geo(st) {
    const portrait = !!st.portrait;
    const roomy = st.W >= 560;              // room for the child beside the card
    const floorY = this.stageHeight(st) - 24;
    const cardH = portrait ? 150 : 96;
    // Portrait (380 px): the card is narrower and stands to the right, leaving a
    // lane on its left for the child, who stands on the floor with a hand on the
    // card's edge - the owner's own composition, which the narrow column can
    // still hold. Landscape: the card is centred and the child stands in the
    // margin beside it.
    const cardW = portrait
      ? Math.min(276, st.W - 104)
      : roomy ? Math.min(520, st.W - 200) : Math.min(340, st.W - 40);
    const cardX = portrait ? st.W - 16 - cardW : (st.W - cardW) / 2;
    const childX = cardX - 80;
    const cardY = floorY - cardH;
    return {
      oy: portrait ? 70 : 26,
      cardX, cardY, cardW, cardH, floorY,
      mascot: (portrait && st.W >= 300) || roomy ? mascot(childX, floorY) : '',
    };
  }

  /**
   * Portrait only: the three role chips (President / Vice-President / Secretary)
   * are wide, and at 380 px their pill edges touched. The count chips (big,
   * coloured) and the head chip are untouched - only the plain role chips in
   * the over layer shrink, to the kit's own small size.
   */
  css() {
    return '.sim-dom-root--portrait .sv-over .sv-chip--plain { font-size: var(--sim-text-sm); padding: 2px 8px; }';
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
   * Product-line geometry. The kit draws lhs, '=' and the result as one block
   * (lhs right-aligned, result left-aligned, 16 px either side of the '='), so the
   * block is measured and centred as a block, not centred on the '=' alone. The block
   * is centred on the CARD it stands on, not on the stage. When the widest possible
   * block (three twelves and the result 1,728) does not fit the card - a narrow
   * portrait card - the kit lays it out on two lines, lhs above and '= result' below,
   * rather than scaling the text down. The decision is the same on every beat so the
   * line does not change shape from beat to beat.
   */
  lineGeo(st) {
    const g = this.geo(st);
    const size = st.portrait ? 30 : 34;
    const w = (s) => this.live.measure(s, { size, weight: 800 }).w;
    const p = this.row.product();
    const resText = p === null ? '?' : group(p);
    const widest = w('12 × 12 × 12') + 32 + w('1,728');
    const twoLine = widest > g.cardW - 24;
    const lhsW = w(this.row.lhsText());
    const resW = w(resText);
    // On ONE line the kit draws the lhs right-aligned at cx-16, the '=' centred at
    // cx and the result left-aligned at cx+16, so the block's own centre sits at
    // cx + (resW - lhsW)/2: cx has to be shifted by (lhsW - resW)/2 to centre the
    // block on the card. On TWO lines the kit centres the lhs AT cx and lays the
    // '= result' pair out from cx, so cx is already the content centre there and
    // the same shift would push the lhs off the card (it is wider than the card's
    // half). Hence the two cases get different cx.
    return {
      size, twoLine,
      cx: g.cardX + g.cardW / 2 + (twoLine ? 0 : (lhsW - resW) / 2),
      lineY: g.cardY + (twoLine ? (st.portrait ? 60 : 42) : g.cardH / 2 + 12),
    };
  }

  animate(st) {
    const l = this.lineGeo(st);
    drawProductLine(this.live, this.row, l.cx, l.lineY, { key: 'p', size: l.size, twoLine: l.twoLine });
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
