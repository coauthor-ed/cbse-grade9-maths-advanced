// FactorialTowerScene-divide - x! = 120 walked DOWN: each tap divides the running value by the
// next whole number and adds one line to a ladder, until the division stops landing whole.
// A thin variant over FactorialTowerKit.js (productLine only; no towers are drawn here).
import { SvgScene, chip, fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { noteLineHtml } from 'simulations/base/kit/SimLookDom.js';
import { productLine } from '../L03/FactorialTowerKit.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const PITCH = 34;              // ladder row spacing, in stage px
const ROWS = 5;                // content lines the card reserves: four clean lines and the stop sign
const MARK = 70;               // room between the failed line and its 'does not divide' mark

const CSS = `
.fd-note { position: absolute; bottom: 6px; left: 0; right: 0; }
.fd-hint { animation: fd-pulse 1.6s ease-in-out infinite; }
/* the hint pulses but never fades to paper: it has to be readable in the light theme */
@keyframes fd-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.72; } }
.sv-chip.fd-value { font-size: 40px; font-weight: 800; padding: 6px 18px; }
`;

export class FactorialTowerSceneDivide extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'A ladder card beside a running value chip. Pressing Divide divides the value by the next whole number and adds a line: 120 over 2 is 60, 60 over 3 is 20, 20 over 4 is 5, 5 over 5 is 1, and one more tap tries 1 over 6, which does not land. A second card starts from the un-squared tower 24 times 24 equals 576.';
  static CONTROLS = [
    { type: 'button', id: 'divide', label: 'Divide' },
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  _case = 'a';
  _value = 120;
  _div = 2;          // the next whole number to divide by
  _lines = [];        // { text, failed }
  _stopped = false;   // the failed line is on the card; the walk is over

  css() { return CSS; }
  stageHeight(st) { return st.portrait ? 400 : 320; }

  enter(step) {
    if (step === 2) { this._case = 'b'; this._reset(); }   // the 576 card takes the label slot
    else if (this._case !== 'a') { this._case = 'a'; this._reset(); }
  }

  _reset() {
    this._value = this._case === 'b' ? 24 : 120;
    this._div = 2;
    this._lines = [];
    this._stopped = false;
  }

  // -- The walk -------------------------------------------------------------------------

  _divide() {
    if (this._stopped) return;
    const q = this._value / this._div;
    if (Number.isInteger(q) && q >= 1) {
      this._lines.push({ text: productLine([this._value, this._div], { join: ' / ', equals: q }), failed: false });
      this._value = q;
      this._div += 1;
    } else {
      this._lines.push({ text: productLine([this._value, this._div], { join: ' / ' }), failed: true });
      this._stopped = true;
    }
    this.repaint();
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------------

  isControlDisabled(id) {
    if (id === 'replay') return this._lines.length === 0;
    return false;
  }

  onControlChange(id) {
    if (this.isControlDisabled(id)) return;
    if (id === 'divide') this._divide();
    else if (id === 'replay') { this._reset(); this.repaint(); this.requestUiUpdate?.(); }
  }

  // -- Layout --------------------------------------------------------------------------

  layout(st) {
    const P = st.portrait, W = st.W;
    const cardX = P ? 16 : 250;
    const cardW = P ? W - 32 : W - 250 - 24;
    const pitch = P ? 28 : PITCH;   // portrait rows are tighter: the card must clear the foot note
    const cardY = P ? 150 : 40;
    const cardH = 56 + (ROWS - 1) * pitch + (P ? 14 : 34);
    const g = {
      P, W, cardX, cardW, cardY, cardH, pitch,
      labX: cardX + 20, labY: cardY + 30,
      rowY: cardY + 56,
    };
    if (P) {
      // portrait: the two readings sit in small side cards side by side, above the ladder
      const pw = Math.floor((W - 32 - 12) / 2);
      const px2 = 16 + pw + 12;
      g.panels = [{ x: 16, w: pw, y: 16, h: 96 }, { x: px2, w: pw, y: 16, h: 96 }];
      g.valCap = { x: 16 + pw / 2, y: 41 };
      g.valPos = { x: 16 + pw / 2, y: 79 };
      g.nextCap = { x: px2 + pw / 2, y: 41 };
      g.nextPos = { x: px2 + pw / 2, y: 79 };
      g.hint = { x: W / 2, y: 136 };
    } else {
      // landscape: one value card on the left, the next divisor under a rule
      g.panels = [{ x: 16, w: 216, y: 48, h: 188 }];
      g.valCap = { x: 124, y: 74 };
      g.valPos = { x: 124, y: 118 };
      g.rule = { x1: 36, x2: 212, y: 168 };
      g.nextCap = { x: 124, y: 192 };
      g.nextPos = { x: 124, y: 216 };
      g.hint = { x: 124, y: 264 };
    }
    return g;
  }

  _label() {
    return this._case === 'b' ? '(x!)<tspan baseline-shift="super" font-size="14px">2</tspan> = 576' : 'x! = 120';
  }

  cardSvg(g) {
    let svg = `<rect x="${g.cardX + 3}" y="${g.cardY + 10}" width="${g.cardW}" height="${g.cardH}" rx="18" ${fill('color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-deep))')}/>`;
    svg += `<rect x="${g.cardX}" y="${g.cardY + 3}" width="${g.cardW}" height="${g.cardH}" rx="18" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`;
    svg += `<text x="${g.labX}" y="${g.labY}" style="fill:var(--sim-label);font:800 20px var(--sim-font)">${this._label()}</text>`;
    let y = g.rowY;
    if (this._case === 'b') {
      svg += `<text x="${g.labX}" y="${y}" style="fill:var(--sim-label);font:700 19px var(--sim-font)">${esc('24 × 24 = 576')}</text>`;
      y += g.pitch;
    }
    // the rungs still to be walked: faint dashes, so the card reads as a ladder, not a blank box
    const off = this._case === 'b' ? 1 : 0;
    const filled = new Set(this._lines.map((_, i) => i + off));
    for (let s = 0; s < ROWS; s++) {
      if (this._case === 'b' && s === 0) continue;
      if (filled.has(s)) continue;
      const gy = g.rowY + s * g.pitch;
      svg += `<line x1="${g.labX}" y1="${gy - 5}" x2="${g.labX + 28}" y2="${gy - 5}" ${stroke('var(--sim-label-muted)', 3, 'opacity:0.4;stroke-dasharray:5 7')}/>`;
    }
    this._lines.forEach((ln, i) => {
      const ly = y + i * g.pitch;
      const col = ln.failed ? 'var(--sim-label-muted)' : 'var(--sim-label)';
      svg += `<line x1="${g.labX}" y1="${ly - 5}" x2="${g.labX + 28}" y2="${ly - 5}" ${stroke(ln.failed ? 'var(--sim-label-muted)' : 'var(--sim-accent)', 3, 'stroke-linecap:round')}/>`;
      svg += `<text x="${g.labX + 38}" y="${ly}" style="fill:${col};font:700 19px var(--sim-font)">${esc(ln.text)}</text>`;
      if (ln.failed) {
        svg += `<text x="${g.labX + 38 + MARK}" y="${ly}" style="fill:var(--sim-label-muted);font:700 15px var(--sim-font)">does not divide</text>`;
      }
    });
    return svg;
  }

  paint(st) {
    const g = this._g = this.layout(st);
    let svg = '';
    for (const p of g.panels) {
      svg += `<rect x="${p.x + 3}" y="${p.y + 8}" width="${p.w}" height="${p.h}" rx="18" ${fill('color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-deep))')}/>`;
      svg += `<rect x="${p.x}" y="${p.y + 3}" width="${p.w}" height="${p.h}" rx="18" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`;
    }
    svg += this.cardSvg(g);
    if (g.rule) {
      svg += `<line x1="${g.rule.x1}" y1="${g.rule.y}" x2="${g.rule.x2}" y2="${g.rule.y}" ${stroke('var(--sim-label-muted)', 2, 'opacity:0.5')}/>`;
    }
    svg += `<text x="${g.valCap.x}" y="${g.valCap.y}" text-anchor="middle" style="fill:var(--sim-label-muted);font:700 14px var(--sim-font)">value</text>`;
    svg += `<text x="${g.nextCap.x}" y="${g.nextCap.y}" text-anchor="middle" style="fill:var(--sim-label-muted);font:700 14px var(--sim-font)">next divisor</text>`;
    let over = chip(String(this._value), g.valPos.x, g.valPos.y, { tone: 'gold', size: 'big', cls: 'fd-value' });
    over += chip(this._stopped ? '—' : String(this._div), g.nextPos.x, g.nextPos.y, { tone: this._stopped ? 'plain' : 'accent', cls: 'fd-next' });
    if (this._lines.length === 0) {
      over += chip('Press Divide', g.hint.x, g.hint.y, { tone: 'gold', size: g.P ? 'sm' : 'big', cls: 'fd-hint' });
    }
    over += noteLineHtml([{ text: 'The ladder shows the walk; the prose reads the last divisor.' }])
      .replace('sl-note-line', 'sl-note-line fd-note');
    return { svg, over, head: chip('Walking the tower down', 0, 0, { tone: 'plain', static: true }) };
  }

  testState() {
    return {
      stage: this.stepIndex,
      case: this._case,
      value: this._value,
      next: this._div,
      ladder: this._lines.map((l) => l.text).join(' | '),
      failed: this._lines.some((l) => l.failed),
    };
  }
}
