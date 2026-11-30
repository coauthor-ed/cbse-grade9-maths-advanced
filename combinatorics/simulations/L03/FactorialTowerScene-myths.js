// FactorialTowerScene-myths - does the ! spread across + or -? Three WHOLE towers; tap one
// and its blocks fan out while its value counts up. The sides never merge.
import { SvgScene, chip, liveChip, fill } from 'simulations/base/kit/SimSvg.js';
import { countUp } from 'simulations/base/kit/SimMorphSpec.js';
import { MORPH_SVG_CSS, tabularSvg } from 'simulations/base/kit/SimMorphSvg.js';
import { fmtNum } from 'simulations/base/kit/SimText.js';
import { noteLineHtml } from 'simulations/base/kit/SimLookDom.js';
import { drawTower, productLine, factValue } from './FactorialTowerKit.js';

const BH = 28, GAP = 4, FAN = 8;
const BASE = 330;
const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);

const CSS = MORPH_SVG_CSS + `
.ft-hint { animation: ft-pulse 1.6s ease-in-out infinite; }
.ft-note { position: absolute; bottom: 18px; left: 0; right: 0; color: var(--sim-label); }
.ft-note-p { bottom: 16px; }
@keyframes ft-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
`;

function cardSvg(st) {
  const w = st.W - 4, h = st.H - 14;
  return `<rect x="2" y="9" width="${w}" height="${h}" rx="24" ${fill('color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-deep))')}/>`
    + `<rect x="2" y="2" width="${w}" height="${h}" rx="24" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`;
}

const smooth = (u) => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };

export class FactorialTowerSceneMyths extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Three whole factorial towers: 3 factorial plus 4 factorial beside 7 factorial, then 4 factorial minus 3 factorial beside 1 factorial. Tap a tower to fan its blocks and count its value; the sides never merge.';

  _factors = [[3, 2, 1], [4, 3, 2, 1], [7, 6, 5, 4, 3, 2, 1]];
  _labels = ['3!', '4!', '7!'];
  _taps = [false, false, false];
  _sign = '+';
  _last = -1;
  _g = null;

  css() { return CSS; }
  stageHeight(st) { return st.portrait ? 430 : 430; }

  geo(st) {
    const P = st.portrait;
    // beat 1 carries far less ink (4, 3 and 1 blocks): in landscape its towers are drawn
    // bigger so the card does not read as a void. Portrait has head-room above, so beat 1
    // there uses taller blocks (same x spacing) instead of the small ones.
    const b1 = this.stepIndex === 1;
    const big = !P && b1;
    const bw = P ? 60 : (big ? 84 : 64);
    const bh = P ? (b1 ? 38 : BH) : (big ? 48 : BH);
    const xs = P ? [84, 200, 300] : (big ? [104, 244, 496] : [110, 235, 520]);
    const signX = P ? 142 : (big ? 174 : 172);
    // portrait is only 348 wide: the two comparison chips side by side need smaller type
    // and closer centres, or the right one runs past the card edge.
    const cmpL = P ? 108 : signX;
    const cmpR = P ? 268 : xs[2];
    return { W: st.W, P, bw, bh, xs, topXs: xs.map((x) => x - bw / 2), signX, base: BASE, chipY: P ? 356 : 372, cmpL, cmpR };
  }

  enter(s) {
    const b1 = s === 1;
    this._labels = b1 ? ['4!', '3!', '1!'] : ['3!', '4!', '7!'];
    this._factors = b1 ? [[4, 3, 2, 1], [3, 2, 1], [1]] : [[3, 2, 1], [4, 3, 2, 1], [7, 6, 5, 4, 3, 2, 1]];
    this._taps = [false, false, false];
    this._sign = b1 ? '\u2212' : '+';
    this._last = -1;
  }

  _tower(i, spread) {
    const g = this._g;
    const fs = this._factors[i];
    const n = fs.length;
    const h = n ? n * (g.bh + GAP + spread) - GAP - spread : 0;
    return drawTower(fs, { x: g.topXs[i], y: g.base - h, w: g.bw, bh: g.bh, gap: GAP, spread, region: 'tw-' + 'abc'[i] + '-' });
  }

  _towerAt(p) {
    const g = this._g;
    for (let i = 0; i < 3; i++) {
      const n = this._factors[i].length;
      const h = n * (g.bh + GAP) - GAP;
      if (p.x >= g.topXs[i] - 8 && p.x <= g.topXs[i] + g.bw + 8 && p.y >= g.base - h - 8 && p.y <= g.base + 8) return i;
    }
    return -1;
  }

  pointerDown(p) {
    const i = this._towerAt(p);
    if (i < 0 || this._taps[i]) return false;
    this._taps[i] = true;
    this._last = i;
    this.play(1.0);
    return true;
  }

  _leftChip() {
    const a = this._labels[0], b = this._labels[1];
    if (this._taps[0] && this._taps[1]) {
      const va = factValue(a), vb = factValue(b);
      return productLine([va, vb], { join: ` ${this._sign} `, equals: this._sign === '+' ? va + vb : va - vb });
    }
    return productLine([a, b], { join: ` ${this._sign} `, equals: '?' });
  }

  _rightChip() {
    return productLine([this._labels[2]], { equals: this._taps[2] ? factValue(this._labels[2]) : '?' });
  }

  paint(st) {
    const g = this._g = this.geo(st);
    // the hint lives on the live layer (it must vanish once every tower is tapped),
    // so only the foot note is painted here.
    const over = noteLineHtml([{ text: 'Each tower keeps its own value; the sides never merge.' }])
      .replace('sl-note-line', 'sl-note-line ft-note' + (st.portrait ? ' ft-note-p' : ''));
    const title = this.stepIndex === 1 ? '4! \u2212 3! against 1!' : '3! + 4! against 7!';
    return { svg: cardSvg(st), over, head: chip(title, 0, 0, { tone: 'plain', static: true }) };
  }

  animate(st, t) {
    const g = this._g;
    const live = this.live;
    const playing = this.isPlaying();
    if (!this._taps.every(Boolean)) liveChip(live, 'hint', 'Tap each tower', st.portrait ? 150 : 340, 40, { tone: 2, cls: 'ft-hint', size: 'big' });
    let html = '';
    for (let i = 0; i < 3; i++) {
      const animating = playing && this._last === i;
      const spread = this._taps[i] ? (animating ? FAN * smooth(t / 0.6) : FAN) : 0;
      html += this._tower(i, spread).svg;
      if (this._taps[i]) {
        const v = factValue(this._labels[i]);
        const val = animating ? countUp(0, v, t, 0.9) : v;
        const top = g.base - (this._factors[i].length * (g.bh + GAP + FAN) - GAP - FAN);
        tabularSvg(live, 'val' + i, fmtNum(Math.round(val)), g.xs[i], top - 24, { size: 24, weight: 800, align: 'center', col: 'var(--sim-label)' });
      }
    }
    live.shape('towers', 'g', { html });
    const signY = g.base - 80;
    live.shape('sign', 'g', { html: `<circle cx="${g.signX}" cy="${signY}" r="22" fill="var(--sim-label)" opacity="0.13"/>`
      + `<text x="${g.signX}" y="${signY}" text-anchor="middle" dominant-baseline="central" style="fill:var(--sim-label);font:800 38px var(--sim-font)">${this._sign}</text>` });

    const leftDone = this._taps[0] && this._taps[1];
    // portrait: the chips drop to the default type size so both fit inside the 348 card
    const lo = { tone: leftDone ? 'gold' : 'plain', size: g.P ? null : 'big' };
    if (leftDone) lo.cls = 'sv-pop';
    liveChip(live, 'lc', this._leftChip(), g.cmpL, g.chipY, lo);
    const ro = { tone: this._taps[2] ? 'gold' : 'plain', size: g.P ? null : 'big' };
    if (this._taps[2]) ro.cls = 'sv-pop';
    liveChip(live, 'rc', this._rightChip(), g.cmpR, g.chipY, ro);
  }

  testState() {
    return {
      stage: this.stepIndex,
      sign: this._sign,
      taps: this._taps.slice(),
      left: this._leftChip(),
      right: this._rightChip(),
      towers: this._labels.join('-'),
      blocks: this._factors.map((f) => f.length).join('-'),
    };
  }
}
