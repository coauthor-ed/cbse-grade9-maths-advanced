// FractionTowersScene-apply - the row 1/5! + 1/6! = x/7! cut tail by tail, then the
// difference card ((x + 2)! - (x + 1)!)/x! pulled apart and cancelled over x!.
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { noteLineHtml } from 'simulations/base/kit/SimLookDom.js';
import {
  FRACTION_CSS, CARD, makeCard, growTo, cutTail, drawFractionCard, valueLine, bindRegions,
} from './FractionTowerKit.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);

// The scene's own motion: a bouncy arrival for the grown blocks, a pop for the
// reading that lands, and a small cheer from the helper. Every one of them ends,
// so the scene still parks when it is idle.
const EXTRA_CSS = `
.ft-in { animation: ft-in 0.34s cubic-bezier(.34,1.56,.64,1) both; }
@keyframes ft-in { from { opacity: 0; transform: translateY(-7px) scale(.86); } to { opacity: 1; transform: none; } }
.ft-pop { animation: ft-pop 0.5s cubic-bezier(.34,1.56,.64,1) both; transform-box: fill-box; transform-origin: center; }
@keyframes ft-pop { from { transform: scale(.72); } to { transform: scale(1); } }
.ft-cheer { animation: ft-cheer 0.75s ease-in-out 2 both; transform-box: fill-box; transform-origin: center bottom; }
@keyframes ft-cheer { 0%, 100% { transform: translateY(0); } 45% { transform: translateY(-11px); } }
// The kit's hint chip pulses to half opacity, and in the light theme a half-faded
// instruction is no instruction: it breathes instead, and never drops below 0.86.
.ft-hint { animation: ft-breathe 2.1s ease-in-out infinite; }
@keyframes ft-breathe { 0%, 100% { opacity: 1; } 50% { opacity: 0.86; } }
`;

// The kit draws the struck blocks at 0.32 opacity, which leaves the cancelled
// factors unreadable in the light theme. The kit is not in this pass's write
// scope, so the scene lifts them itself; the kit should do it properly.
const legibleStruck = (svg) => svg.replaceAll('<g opacity="0.32">', '<g opacity="0.55">');

const sign = (t, x, y, size, col) => `<text x="${x}" y="${y}" text-anchor="middle"`
  + ` dominant-baseline="central" style="fill:${col || 'var(--sim-label)'};`
  + `font:700 ${size}px var(--sim-font)">${t}</text>`;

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

// A transparent hit area over a card: the learner aims at the fraction, and the bar
// and the padding around it must answer the tap too.
const hitRect = (p, region) => `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}"`
  + ` fill="transparent" pointer-events="all" data-region="${region}" style="cursor:pointer"/>`;

// One region per card: the kit's panel group carries the same name, so drop it and let
// the hit area on top of the card answer for it.
const stripRegion = (svg, region) => svg.replace(` data-region="${region}"`, '');

export class FractionTowersSceneApply extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Two fraction card groups. First, one over five factorial plus one over six factorial equals x over seven factorial; each card is cut tail by tail, leaving 42 and 7, so the line reads 42 + 7 = 49. Then a difference card, (x plus 2) factorial minus (x plus 1) factorial over x factorial: the common (x plus 1) factorial is pulled out, the tower cancels over x factorial, and the card ends at (x plus 1) squared = 49.';

  _cutA = { a1: false, a2: false };
  _grown = false;
  _growAnim = false;
  _gb = 0;
  _g = null;

  css() { return FRACTION_CSS + EXTRA_CSS; }

  stageHeight() { return 440; }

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
      this._cutA = { a1: false, a2: false };
      this._grown = false;
    } else if (step === 1) {
      this._gb = 0;
    } else if (step === 2) {
      this._gb = 1;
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
      bh: 20,
      gap: 2,
      fontSize: 16,
    };
  }

  // The three cards of group A: 1/5! + 1/6! = x/7!, and after the multiply 7!/5! + 7!/6! = x.
  _groupA(g) {
    const a1 = makeCard({ top: [1], bottom: [5, 4, 3, 2, 1], region: 'ga1' });
    const a2 = makeCard({ top: [1], bottom: [6, 5, 4, 3, 2, 1], region: 'ga2' });
    const ax = makeCard({ top: [{ text: 'x' }], bottom: [7, 6, 5, 4, 3, 2, 1], region: 'gax' });
    const cards = this._grown
      ? [growTo(a1, 7), growTo(a2, 7), makeCard({ top: [{ text: 'x' }], bottom: [], plain: true, region: 'gax' })]
      : [a1, a2, ax];
    return [
      this._cutA.a1 ? cutTail(cards[0]) : cards[0],
      this._cutA.a2 ? cutTail(cards[1]) : cards[1],
      cards[2],
    ];
  }

  // The difference card: ((x + 2)! - (x + 1)!)/x!, then (x + 1)! x (x + 1), then cancelled.
  _groupB() {
    const top = this._gb === 0
      ? '(x + 2)! - (x + 1)!'
      : [{ text: '(x + 1)!', struck: this._gb === 2 }, { text: '× (x + 1)' }];
    const bottom = this._gb === 2 ? [{ text: 'x!', struck: true }] : 'x!';
    return makeCard({ top, bottom, region: 'gbc' });
  }

  _onClick(e) {
    const el = e.target && e.target.closest ? e.target.closest('[data-region]') : null;
    if (!el) return;
    const region = el.getAttribute('data-region') || '';
    const id = region.split('-blk-')[0];
    if (this.stepIndex === 0) {
      if (id === 'ga1' || id === 'ga2') {
        this._cutA[id === 'ga1' ? 'a1' : 'a2'] = true;
        this._grown = true;
        this._growAnim = true;
        this.repaint();
      }
      return;
    }
    if (id === 'gbc' || id === 'gbtop') {
      if (this._gb === 0) this._gb = 1;
      else if (this._gb === 1) this._gb = 2;
      else return;
      this.repaint();
    }
  }

  paint(st) {
    const g = this._g = this.geo(st);
    const growAnim = this._growAnim;
    this._growAnim = false;
    const out = this.stepIndex === 0 ? this._paintA(st, g, growAnim) : this._paintB(st, g);
    return { svg: out.svg, over: out.over, head: this._title(st) };
  }

  _title(st) {
    // After the multiply the row reads 7!/5! + 7!/6! = x, so the title follows it.
    const text = this.stepIndex !== 0
      ? '((x + 2)! - (x + 1)!) / x!'
      : (this._grown ? '7!/5! + 7!/6! = x' : '1/5! + 1/6! = x/7!');
    return chip(text, 0, 0, { tone: 'plain', static: true });
  }

  _paintA(st, g, growAnim) {
    const cards = this._groupA(g);
    const xs = [g.x0, g.x0 + g.cardW + g.gapX, g.x0 + 2 * (g.cardW + g.gapX)];
    const draw = (c, i, y) => {
      const r = drawFractionCard(c, {
        x: xs[i],
        y,
        w: g.cardW,
        bh: g.bh,
        gap: g.gap,
        blockW: g.bw,
        fontSize: g.fontSize,
        textH: g.bh,
        grow: growAnim && i < 2,
      });
      r.svg = legibleStruck(r.svg);
      return r;
    };
    const r0 = draw(cards[0], 0, g.cardY);
    const r1 = draw(cards[1], 1, g.cardY);
    const signY = r0.barY + 2;
    // The plain x card has no denominator any more, so it is lifted onto the row's
    // bar line: the equation reads across, not down.
    // The x is a letter, not a block: give it the block's optical height, so the
    // three fraction bars of the row land on one line.
    const textH = g.bh;
    const y2 = cards[2].plain ? Math.round(signY - (CARD.padY + textH / 2)) : g.cardY;
    const drawn = [r0, r1, draw(cards[2], 2, y2)];
    const rowH = Math.max(r0.h, r1.h, drawn[2].h);
    const names = ['ga1', 'ga2', 'gax'];
    let svg = drawn.map((r, i) => stripRegion(r.svg, names[i])
      + (i < 2 ? hitRect(r.panel, names[i]) : '')).join('');
    svg += sign('+', xs[0] + g.cardW + g.gapX / 2, signY, 26);
    svg += sign('=', xs[1] + g.cardW + g.gapX / 2, signY, 26);

    const chipY = g.cardY + rowH + 24;
    let over = '';
    cards.forEach((c, i) => {
      if (c.cut) over += chip(String(c.value), drawn[i].valueX, chipY, { tone: 'gold' });
    });
    const done = this._cutA.a1 && this._cutA.a2;
    if (done) {
      // The line is the payoff, so it pops in and the note steps aside for it.
      const line = valueLine([42, 7], 49, { x: g.W / 2, y: chipY + 40, size: 30 });
      svg += `<g class="ft-pop">${line.svg}</g>`;
    }
    const hint = done
      ? 'Both cards are cut'
      : (this._grown ? 'Tap the other card' : 'Tap a card: multiply by 7!');
    over += chip(hint, g.W / 2, 22, { tone: 2, cls: 'ft-hint' });
    if (!done) {
      // Before the multiply nothing is struck yet, so the note states the rule.
      const noteText = this._grown
        ? 'The struck blocks are what was cancelled; the value is what is left.'
        : 'Tap a card: the row grows to 7!, then the shared blocks get struck.';
      over += noteLineHtml([{ text: noteText }])
        .replace('sl-note-line', 'sl-note-line ft-note');
    }
    if (!st.portrait) svg += helper(78, 400, 1, done ? 'ft-cheer' : '');
    return { svg, over };
  }

  _paintB(st, g) {
    const card = this._groupB();
    const w = st.portrait ? 250 : 260;
    const rowW = w + 22 + 58;
    const x0 = Math.round((g.W - rowW) / 2);
    const y0 = 110;
    const tbH = 44;
    const r = drawFractionCard(card, {
      x: x0,
      y: y0,
      w,
      textSize: st.portrait ? 19 : 21,
      textH: tbH,
      topRegion: 'gbtop',
    });
    // The whole card is a tap target; the top keeps its own region for the factor-out.
    let svg = stripRegion(legibleStruck(r.svg), 'gbc')
      + hitRect({ x: r.panel.x, y: r.barY, w: r.panel.w, h: r.panel.y + r.panel.h - r.barY }, 'gbc');
    if (this._gb === 2) {
      // The kit draws no strike on a one-part text, so the cancelled x! is struck here.
      const cy = r.barY + CARD.bar + CARD.barGap + tbH / 2;
      svg += `<line x1="${r.cx - 14}" y1="${cy}" x2="${r.cx + 14}" y2="${cy}"`
        + ` style="stroke:var(--sim-label);stroke-width:3;stroke-linecap:round"/>`;
    }
    if (this._gb < 2) svg += sign('= 49', x0 + w + 22, r.barY + 2, 24);
    if (this._gb === 2) {
      svg += `<g class="ft-pop"><text x="${g.W / 2}" y="300" text-anchor="middle" dominant-baseline="central"`
        + ` style="fill:var(--sim-label);font:700 30px var(--sim-font)">(x + 1)`
        + `<tspan baseline-shift="super" font-size="70%">2</tspan> = 49</text></g>`;
    }
    const folded = valueLine([42, 7], 49, { x: g.W / 2, y: 26, size: 19, col: 'var(--sim-label-muted)' });
    svg += folded.svg;
    const hint = this._gb === 0
      ? 'Tap the top to pull out (x+1)!'
      : (this._gb === 1 ? 'Tap the card: cancel over x!' : 'The square is the answer');
    let over = chip(hint, g.W / 2, 70, { tone: 2, cls: 'ft-hint' });
    over += noteLineHtml([{ text: 'The two steps that solve the square stay in the prose.' }])
      .replace('sl-note-line', 'sl-note-line ft-note');
    if (!st.portrait) svg += helper(78, 400, 1, this._gb === 2 ? 'ft-cheer' : '');
    return { svg, over };
  }

  testState() {
    const g = this._g || this.geo({ W: 680, portrait: false });
    const cut = this._cutA;
    return {
      stage: this.stepIndex,
      grown: this._grown,
      cut1: cut.a1,
      cut2: cut.a2,
      values: [cut.a1 ? 42 : '', cut.a2 ? 7 : ''].join(','),
      line: cut.a1 && cut.a2 ? '42 + 7 = 49' : '',
      gb: this._gb,
      gbTop: this._gb === 0 ? '(x + 2)! - (x + 1)!' : (this._gb === 1 ? '(x + 1)! × (x + 1)' : '(x + 1)! × (x + 1)'),
      gbLine: this._gb === 2 ? '(x + 1)^2 = 49' : '',
      cardA: { x: g.x0, y: g.cardY, w: g.cardW, h: 200 },
    };
  }
}
