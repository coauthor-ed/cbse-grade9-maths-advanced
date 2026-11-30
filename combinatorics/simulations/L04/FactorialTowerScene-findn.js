// FactorialTowerScene-findn - n!/(n - 2)! = 42 as two chip-towers that share one (n - 2)! block.
// Drag that shared block off and the top tower keeps n and n - 1; then try the next-door pairs.
import { SvgScene, chip, fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { noteLineHtml } from 'simulations/base/kit/SimLookDom.js';
import { drawTower, productLine } from '../L03/FactorialTowerKit.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const TARGET = 42;
const PAIRS = [['3 × 4', 12], ['4 × 5', 20], ['5 × 6', 30], ['6 × 7', 42], ['7 × 8', 56]];
const WIN = 3;                 // the index of the 6 x 7 pair: the one that lands on 42
const TAIL = '(n - 2)!';

/**
 * The tick is a SHAPE, not a character: the stage font has no U+2713, so a '✓' in
 * the row rendered as an empty tofu box in both themes (look pass 3). The path is
 * drawn in gold, beside the winning product, so the win reads in one glance.
 * u is the unit: the mark is 0.75 of the numeral's size.
 */
function tickPath(x, baseY, fs) {
  const u = fs * 0.75;
  const p = (n) => (n * u).toFixed(1);
  return `<path d="M0 ${p(0.42)} L${p(0.24)} ${p(0.66)} L${p(0.70)} ${p(0.04)}"`
    + ` fill="none" stroke="var(--sim-gold)" stroke-width="${p(0.25)}" stroke-linecap="round" stroke-linejoin="round"`
    + ` transform="translate(${x.toFixed(1)} ${(baseY - fs * 0.72).toFixed(1)})"/>`;
}

const CSS = `
.fn-note { position: absolute; bottom: 6px; left: 0; right: 0; }
/* the hint pulses a halo, never its own opacity: the text must stay legible */
.fn-hint { animation: fn-pulse 1.6s ease-in-out infinite; }
/* the target 42 is the one number the whole lesson is about: it reads big */
.fn-target.sv-chip--big { font-size: 30px; padding: 6px 18px; }
@keyframes fn-pulse {
  0%, 100% { box-shadow: 0 3px 0 color-mix(in oklab, var(--c) 62%, black), 0 0 0 3px color-mix(in oklab, var(--c) 45%, transparent); }
  50% { box-shadow: 0 3px 0 color-mix(in oklab, var(--c) 62%, black), 0 0 0 11px color-mix(in oklab, var(--c) 6%, transparent); }
}
`;

export class FactorialTowerSceneFindn extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'The fraction n factorial over n minus 2 factorial as two chip-towers that share one block. Drag the shared block off both towers and the top keeps n and n minus 1; then try the next-door pairs: 3 times 4, 4 times 5, 5 times 6, 6 times 7, 7 times 8.';

  _cut = false;      // the shared (n - 2)! block has been dragged off both towers
  _pick = -1;        // the trial pair whose product is on the card
  _found = false;    // the 6 x 7 pair has been tried: the tops are 7 and 6
  _hold = false;     // a drag of the shared block is in flight (NOT _drag: the base owns that)
  _g = null;

  css() { return CSS; }
  stageHeight(st) { return st.portrait ? 430 : 400; }

  enter(step) {
    this._hold = false;                    // a drag never survives a beat change
    if (step >= 2) this._cut = true;      // by the pairs the tail has gone
  }

  // -- Layout --------------------------------------------------------------------------

  layout(st) {
    const P = st.portrait, W = st.W;
    const bw = P ? 104 : 160;
    const x0 = P ? 26 : 60;
    const BH = P ? 34 : 44;              // block height
    const GAP = P ? 5 : 6;               // gap between blocks
    const barY = P ? 190 : 206;          // the bar never moves: the towers rest on it
    const botY = barY + 6;               // the bottom tower's block
    const chipW = P ? 60 : 96;
    const chipGap = P ? 8 : 10;
    const rowW = 5 * chipW + 4 * chipGap;
    const rowX = Math.round((W - rowW) / 2);
    const rowY = P ? 330 : 292;
    const rowH = P ? 32 : 36;
    return {
      P, W, bw, x0, BH, GAP, barY, botY, chipW, chipGap, rowX, rowY, rowH,
      labelX: x0 + bw / 2, labelY: P ? 40 : 30,      // the fraction's name, over its own figure
      tgtX: P ? 210 : 290, tgtY: barY,               // the target chip, at the bar's end
      lineX: P ? W / 2 : 490, lineY: P ? 258 : 150,  // the hint, then the product line
    };
  }

  _towers(g) {
    const factors = this._cut
      ? (this._found ? [7, 6] : [{ label: 'n' }, { label: 'n - 1' }])
      : [{ label: 'n' }, { label: 'n - 1' }, { label: TAIL, fact: true }];
    const yTop = g.barY - factors.length * (g.BH + g.GAP) + g.GAP;   // the tower rests on the bar
    const top = drawTower(
      factors,
      // the found tops take the winner tone (amber, as the picked trial chip does):
      // the answer is LIT, not just relabelled - the celebration is the found state.
      // Only once the tail is gone: a tapped pair must not light the symbolic tops.
      { x: g.x0, y: yTop, w: g.bw, bh: g.BH, gap: g.GAP, region: 'top-', tone: (this._cut && this._found) ? 2 : 1 },
    );
    const bot = drawTower(
      this._cut ? [] : [{ label: TAIL, fact: true }],
      { x: g.x0, y: g.botY, w: g.bw, bh: g.BH, gap: g.GAP, region: 'bot-' },
    );
    return { top, bot };
  }

  _chipRects(g) {
    return PAIRS.map((_, i) => ({ x: g.rowX + i * (g.chipW + g.chipGap), y: g.rowY, w: g.chipW, h: g.rowH }));
  }

  _hitPair(p, g) {
    return this._chipRects(g).findIndex((r) => p.x >= r.x - 4 && p.x <= r.x + r.w + 4 && p.y >= r.y - 6 && p.y <= r.y + r.h + 6);
  }

  /** The shared (n - 2)! block, in either tower - the only thing that can be dragged off. */
  _tailBlocks(g) {
    const { top, bot } = this._towers(g);
    return [...top.blocks, ...bot.blocks].filter((b) => b.label === TAIL);
  }

  _hitTail(p, g) {
    return this._tailBlocks(g).some((b) => p.x >= b.x - 6 && p.x <= b.x + b.w + 6 && p.y >= b.y - 6 && p.y <= b.y + b.h + 6);
  }

  // -- Pointer --------------------------------------------------------------------------

  pointerDown(p) {
    const g = this._g;
    if (!g) return false;
    const i = this._hitPair(p, g);
    if (i >= 0) {
      this._pick = i;
      if (i === WIN) this._found = true;
      this.repaint();
      return true;
    }
    if (!this._cut && this._hitTail(p, g)) {
      this._hold = true;
      return true;
    }
    return false;
  }

  pointerMove() {
    if (!this._hold) return false;
    return true;                    // keep the glow alive while the block is held
  }

  pointerUp() {
    if (!this._hold) return false;
    this._hold = false;
    this._cut = true;              // the shared block leaves both towers at once
    this.repaint();
    return true;
  }

  /** The shared block's centre, in stage px, so a test can press it. */
  _tailPoint() {
    const g = this._g ?? this.layout({ W: 680, portrait: false });
    const b = this._tailBlocks(g)[0];
    return b ? { x: b.x + b.w / 2, y: b.y + b.h / 2 } : { x: 0, y: 0 };
  }

  // -- Painting -------------------------------------------------------------------------

  _towersSvg(g) {
    const { top, bot } = this._towers(g);
    let svg = `<rect x="${g.x0 - 14}" y="${g.barY}" width="${g.bw + 28}" height="5" rx="2.5" ${fill('var(--sim-label)')}/>`;
    svg += top.svg + bot.svg;
    if (this._hold) {              // the shared block glows on both towers while it is held
      const glow = (b) => `<rect x="${b.x - 3}" y="${b.y - 3}" width="${b.w + 6}" height="${b.h + 6}" rx="10" ${stroke('var(--sim-accent)', 3)}/>`;
      svg += this._tailBlocks(g).map(glow).join('');
    }
    return svg;
  }

  _rowSvg(g) {
    const fL = g.P ? 16 : 19;          // the pair label
    const fP = g.P ? 18 : 21;          // the product under the picked chip
    let svg = '';
    this._chipRects(g).forEach((r, i) => {
      const on = this._pick === i;
      svg += `<g data-region="trial-${i}">`
        + `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="10" ${fill(on ? 'var(--sim-series-2)' : 'var(--sim-bg-surface)', on ? '' : 'stroke:var(--sim-stroke);stroke-width:2')}/>`
        + `<text x="${r.x + r.w / 2}" y="${r.y + r.h / 2 + 1}" text-anchor="middle" dominant-baseline="central" style="fill:${on ? 'var(--sim-ink-on-2, var(--sim-bg-deep))' : 'var(--sim-label)'};font:700 ${fL}px var(--sim-font)">${esc(PAIRS[i][0])}</text>`
        + '</g>';
      if (on) {
        const win = i === WIN;
        const fs = win ? fP + 4 : fP;          // the winning product is the loudest number in the row
        // the number and its tick are nudged either side of the chip's centre, so the
        // pair reads as one mark under the 6 x 7 chip and stays inside the chip column
        const cx = r.x + r.w / 2;
        const nx = win ? cx - 12 : cx;
        svg += `<text data-region="prod-${i}" x="${nx}" y="${r.y + r.h + 20}" text-anchor="middle" style="fill:${win ? 'var(--sim-gold)' : 'var(--sim-label)'};font:${win ? 800 : 700} ${fs}px var(--sim-font)">${PAIRS[i][1]}</text>`;
        if (win) {   // the pair that lands on 42 gets a tick: the win is unmistakable
          svg += tickPath(cx + 14, r.y + r.h + 20, fs);
        }
      }
    });
    return svg;
  }

  paint(st) {
    const g = this._g = this.layout(st);
    const svg = this._towersSvg(g) + this._rowSvg(g);
    // the fraction's name rides directly above its own figure, so it labels what it names
    let over = chip('n!/(n - 2)!', g.labelX, g.labelY, { tone: 'plain', size: 'md', cls: 'fn-label' });
    over += chip(String(TARGET), g.tgtX, g.tgtY, { tone: 'gold', size: 'big', cls: 'fn-target' });
    if (this._cut) {
      over += chip(productLine(['n', '(n - 1)'], { equals: TARGET }), g.lineX, g.lineY, { tone: 1, size: 'big', cls: 'fn-line' });
    } else {
      over += chip('Drag the (n - 2)! block off', g.lineX, g.lineY, { tone: 2, size: g.P ? 'sm' : 'md', cls: 'fn-hint' });
    }
    over += noteLineHtml([{ text: 'The towers carry symbols, not numbers; the prose reads the answer.' }])
      .replace('sl-note-line', 'sl-note-line fn-note');
    return { svg, over, head: '' };
  }

  testState() {
    const g = this._g ?? this.layout({ W: 680, portrait: false });
    const { top, bot } = this._towers(g);
    return {
      stage: this.stepIndex,
      cut: this._cut,
      pick: this._pick,
      found: this._found,
      top: top.blocks.map((b) => b.label).join('-'),
      bottom: bot.blocks.map((b) => b.label).join('-'),
      line: this._cut ? productLine(['n', '(n - 1)'], { equals: TARGET }) : '',
      shown: this._pick >= 0 ? String(PAIRS[this._pick][1]) : '',
      tail: this._tailPoint(),
    };
  }
}
