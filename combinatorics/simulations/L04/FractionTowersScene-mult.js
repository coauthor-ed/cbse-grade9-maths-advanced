// FractionTowersScene-mult - the row 1/4! + 1/5! = x/6!, then the multiply by 6!
// grows the two left cards into 6!/4! and 6!/5!, and the learner cuts each tail.
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { noteLineHtml } from 'simulations/base/kit/SimLookDom.js';
import {
  FRACTION_CSS, CARD, makeCard, growTo, cutTail, drawFractionCard, valueLine, bindRegions,
} from './FractionTowerKit.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);

const sign = (t, x, y, size, col) => `<text x="${x}" y="${y}" text-anchor="middle"`
  + ` dominant-baseline="central" style="fill:${col || 'var(--sim-label)'};`
  + `font:700 ${size}px var(--sim-font)">${t}</text>`;

// The scene's own motion: a bouncy arrival for the grown blocks, a pop for the
// reading that lands, and a small cheer from the helper. Every one of them ends,
// so the scene still parks when it is idle.
const EXTRA_CSS = `
.ft-in { animation: ft-in 0.34s cubic-bezier(.34,1.56,.64,1) both; transform-box: fill-box; transform-origin: center; }
@keyframes ft-in { from { opacity: 0; transform: translateY(-7px) scale(.86); } to { opacity: 1; transform: none; } }
.ft-pop { animation: ft-pop 0.5s cubic-bezier(.34,1.56,.64,1) both; transform-box: fill-box; transform-origin: center; }
@keyframes ft-pop { from { transform: scale(.72); } to { transform: scale(1); } }
.ft-cheer { animation: ft-cheer 0.75s ease-in-out 2 both; transform-box: fill-box; transform-origin: center bottom; }
@keyframes ft-cheer { 0%, 100% { transform: translateY(0); } 45% { transform: translateY(-11px); } }
`;

// A small helper beside the cards: flat fills in theme tokens, one darker shade, a
// face and a hand holding a block. Decorative, so the screen reader skips it.
const helper = (x, y, s, cls) => {
  const tone = 'var(--sim-series-3)';
  const dark = 'var(--sim-series-4)';
  const ink = 'var(--sim-label)';
  return `<g transform="translate(${x} ${y}) scale(${s})" aria-hidden="true"><g class="${cls || ''}">`
    + `<rect x="-16" y="-24" width="12" height="24" rx="6" style="fill:${dark}"/>`
    + `<rect x="4" y="-24" width="12" height="24" rx="6" style="fill:${dark}"/>`
    + `<rect x="-25" y="-76" width="50" height="54" rx="19" style="fill:${tone}"/>`
    + `<circle cx="0" cy="-93" r="19" style="fill:${tone}"/>`
    + `<ellipse cx="-11" cy="-90" rx="4" ry="2.6" style="fill:var(--sim-series-5);opacity:.6"/>`
    + `<ellipse cx="11" cy="-90" rx="4" ry="2.6" style="fill:var(--sim-series-5);opacity:.6"/>`
    + `<circle cx="-6" cy="-96" r="2.6" style="fill:${ink}"/>`
    + `<circle cx="7" cy="-96" r="2.6" style="fill:${ink}"/>`
    + `<path d="M-5 -88 q5 5 10 0" style="fill:none;stroke:${ink};stroke-width:2.4;stroke-linecap:round"/>`
    + `<path d="M20 -66 L33 -92" style="fill:none;stroke:${tone};stroke-width:9;stroke-linecap:round"/>`
    + `<circle cx="35" cy="-95" r="6" style="fill:${tone}"/>`
    + `<rect x="37" y="-114" width="22" height="16" rx="5" style="fill:var(--sim-series-2)"/>`
    + `</g></g>`;
};

export class FractionTowersSceneMult extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Three fraction cards: one over four factorial, one over five factorial, and x over six factorial. The two left cards grow into six factorial over four factorial and six factorial over five factorial, and each is cut tail by tail: the first keeps 6 times 5, which is 30, the second keeps 6, and the value line reads 30 + 6 = 36.';

  _cut = { c1: false, c2: false };
  _grown = false;
  _growAnim = false;
  _g = null;

  css() {
    return FRACTION_CSS + EXTRA_CSS
      // The kit dims the cancelled blocks to 0.32; in the light theme that leaves
      // pale blocks whose factor digits cannot be read. Keep them legible.
      + '.ft-cards g[opacity="0.32"] { opacity: 0.6; }';
  }

  stageHeight() { return 420; }

  async setup() {
    await super.setup();
    this.sv.wrap.addEventListener('click', (e) => this._onClick(e));
  }

  repaint() {
    super.repaint();
    bindRegions(this.sv?.wrap);
  }

  enter(step) {
    if (step === 0) {
      this._cut = { c1: false, c2: false };
      this._grown = false;
    } else if (step === 1) {
      this._cut = { c1: false, c2: false };
      this._grown = true;
      this._growAnim = true;
    } else if (step === 2) {
      this._cut = { c1: true, c2: true };
      this._grown = true;
    }
  }

  geo(st) {
    const bw = st.portrait ? 58 : 64;
    const cardW = bw + 2 * CARD.padX;
    const gapX = st.portrait ? 26 : 34;
    const total = 3 * cardW + 2 * gapX;
    return {
      W: st.W,
      portrait: st.portrait,
      bw,
      cardW,
      gapX,
      x0: Math.round((st.W - total) / 2),
      cardY: 40,
      // Portrait has less room under the row: the foot note wraps to two lines
      // there, so the blocks are a little shorter and the value chips and the
      // totals line sit closer, clear of the note.
      bh: st.portrait ? 18 : 20,
      gap: 2,
      fontSize: st.portrait ? 15 : 16,
      chipW: 64,
    };
  }

  // The three cards: 1/4! + 1/5! = x/6!, then 6!/4! + 6!/5! = x.
  _cards() {
    const c1 = makeCard({ top: [1], bottom: [4, 3, 2, 1], region: 'c1' });
    const c2 = makeCard({ top: [1], bottom: [5, 4, 3, 2, 1], region: 'c2' });
    const cx = makeCard({ top: [{ text: 'x' }], bottom: [6, 5, 4, 3, 2, 1], region: 'cx' });
    const cards = this._grown
      ? [growTo(c1, 6), growTo(c2, 6), makeCard({ top: [{ text: 'x' }], bottom: [], plain: true, region: 'cx' })]
      : [c1, c2, cx];
    return [
      this._cut.c1 ? cutTail(cards[0]) : cards[0],
      this._cut.c2 ? cutTail(cards[1]) : cards[1],
      cards[2],
    ];
  }

  _onClick(e) {
    const el = e.target && e.target.closest ? e.target.closest('[data-region]') : null;
    if (!el) return;
    const region = el.getAttribute('data-region') || '';
    const id = region.split('-blk-')[0];
    if (this.stepIndex !== 1) return;
    if (id === 'c1') this._cut.c1 = true;
    else if (id === 'c2') this._cut.c2 = true;
    else return;
    this.repaint();
  }

  paint(st) {
    const g = this._g = this.geo(st);
    const growAnim = this._growAnim;
    this._growAnim = false;
    const cards = this._cards();
    const xs = [g.x0, g.x0 + g.cardW + g.gapX, g.x0 + 2 * (g.cardW + g.gapX)];
    const base = (i) => ({
      x: xs[i],
      w: g.cardW,
      bh: g.bh,
      gap: g.gap,
      blockW: g.bw,
      fontSize: g.fontSize,
      grow: growAnim && i < 2,
    });
    const r0 = drawFractionCard(cards[0], { ...base(0), y: g.cardY });
    const r1 = drawFractionCard(cards[1], { ...base(1), y: g.cardY });
    // The right card rides the row's bar line, so "= x" reads as one line with
    // the two fractions. In beat 0 it is the third fraction (x over 6!), so its
    // bar lines up with the other two (its x is one block tall, like their 1).
    const xText = { textH: g.bh, textSize: 18 };
    const r2 = cards[2].plain
      ? drawFractionCard(cards[2], {
        ...base(2),
        ...xText,
        x: xs[2] + (g.cardW - g.chipW) / 2,
        w: g.chipW,
        y: r0.barY + 2 - (CARD.padY + g.bh / 2),
      })
      : drawFractionCard(cards[2], { ...base(2), ...xText, y: g.cardY });
    const drawn = [r0, r1, r2];
    const rowH = Math.max(r0.h, r1.h, r2.h);
    let svg = `<g class="ft-cards">${drawn.map((r) => r.svg).join('')}</g>`;
    const signY = r0.barY + 2;
    svg += sign('+', xs[0] + g.cardW + g.gapX / 2, signY, 26);
    svg += sign('=', xs[1] + g.cardW + g.gapX / 2, signY, 26);

    const chipY = g.cardY + rowH + (st.portrait ? 16 : 18);
    let over = '';
    cards.forEach((c, i) => {
      if (c.cut) over += chip(String(c.value), drawn[i].valueX, chipY, { tone: 'gold' });
    });
    if (this._cut.c1 && this._cut.c2) {
      svg += `<g class="ft-pop">`
        + valueLine([30, 6], 36, { x: g.W / 2, y: chipY + (st.portrait ? 36 : 42), size: 30 }).svg + '</g>';
    }
    // The helper stands in the empty left margin: a face, and a hand on a block.
    if (!st.portrait) {
      svg += helper(68, 372, 1, this._cut.c1 && this._cut.c2 ? 'ft-cheer' : '');
    }
    const hint = this._cut.c1 && this._cut.c2
      ? 'Both cards are cut'
      : (this._cut.c1 || this._cut.c2 ? 'Tap the other card' : 'Tap a card to cut its tail');
    if (this.stepIndex === 1) {
      over += chip(hint, g.W / 2, 22, { tone: 2, cls: 'ft-hint' });
    }
    const note = (this._cut.c1 || this._cut.c2)
      ? 'The struck blocks are what was cancelled; the value is what is left.'
      : 'The row grows to 6!, then the shared blocks get struck.';
    over += noteLineHtml([{ text: note }]).replace('sl-note-line', 'sl-note-line ft-note');
    const head = this.stepIndex === 0 ? '1/4! + 1/5! = x/6!' : '6!/4! + 6!/5! = x';
    return { svg, over, head: chip(head, 0, 0, { tone: 'plain', static: true }) };
  }

  testState() {
    const g = this._g || this.geo({ W: 680, portrait: false });
    const cut = this._cut;
    return {
      stage: this.stepIndex,
      grown: this._grown,
      cut1: cut.c1,
      cut2: cut.c2,
      values: [cut.c1 ? 30 : '', cut.c2 ? 6 : ''].join(','),
      line: cut.c1 && cut.c2 ? '30 + 6 = 36' : '',
      top1: cut.c1 ? '6-5' : (this._grown ? '6-5-4-3-2-1' : '1'),
      top2: cut.c2 ? '6' : (this._grown ? '6-5-4-3-2-1' : '1'),
      card1: { x: g.x0, y: g.cardY, w: g.cardW, h: 200 },
    };
  }
}
