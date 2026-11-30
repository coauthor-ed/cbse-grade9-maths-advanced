// FactorialTowerScene-collapse - 6! as a tower of numbered blocks; tap a lower block and
// its whole tail snaps into one ! block. Every stage of the tower is worth 720.
import { SvgScene, chip, liveChip, fill } from 'simulations/base/kit/SimSvg.js';
import { MORPH_SVG_CSS, transformTermsSvg, termsSvg } from 'simulations/base/kit/SimMorphSvg.js';
import { noteLineHtml, burst } from 'simulations/base/kit/SimLookDom.js';
import { drawTower, collapseTo, productLine, termsValue, fmtTerm } from './FactorialTowerKit.js';

const FULL = [6, 5, 4, 3, 2, 1];
const MORPH = 0.9;
const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const MUTED = 'var(--sim-label-muted)';
const inkOf = (n) => `var(--sim-series-${n}-ink)`;

const CSS = MORPH_SVG_CSS + `
.ft-hint { animation: ft-pulse 1.7s ease-in-out infinite; }
.ft-note { position: absolute; bottom: 34px; left: 0; right: 0; font-size: 15px; }
@keyframes ft-pulse { 0%, 100% { transform: translate(-50%, -50%) scale(1); } 50% { transform: translate(-50%, -50%) scale(1.06); } }
`;

function cardSvg(st) {
  const w = st.W - 4, h = st.H - 14;
  return `<rect x="2" y="9" width="${w}" height="${h}" rx="24" ${fill('color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-deep))')}/>`
    + `<rect x="2" y="2" width="${w}" height="${h}" rx="24" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`;
}

const smooth = (u) => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };
// A little overshoot, so the tower's blocks arrive with a bump.
const easeOutBack = (u) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };

// Tokens for the product line. The ids are stable, so a term that survives a
// collapse glides to its new place instead of fading out and back.
function lineTokens(terms) {
  const out = [];
  terms.forEach((f, i) => {
    if (i) out.push({ p: ' × ', id: 'op' + i, col: MUTED });
    if (typeof f === 'number') out.push({ p: String(f), id: 'n' + f, col: inkOf(1) });
    else {
      const k = parseInt(f, 10);
      out.push({ p: String(k), id: 'n' + k, col: inkOf(1) });
      out.push({ p: '!', id: 'bang', col: inkOf(3) });
    }
  });
  return out;
}

export class FactorialTowerSceneCollapse extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Six factorial as a tower of six numbered blocks. Tap a lower block to snap its whole tail into one factorial block: 6! = 6 times 5 factorial = 6 times 5 times 4 factorial, and every stage of the tower is worth 720.';

  _col = 0;      // 0 = the whole tower, still called 6!; k = the tail k..1 sits in one 'k!' block
  _prev = null;  // token list before the running morph
  _from = null;  // the tower's block size before the running morph
  _st = null;    // the last painted stage
  _g = null;
  _drawn = null;  // the geometry the tower was last drawn with (the hit test uses it)
  _burstAt = null;  // when the collapse celebration fires
  _burstDone = true;

  css() { return CSS; }
  stageHeight(st) { return st.portrait ? 450 : 430; }

  // The tower keeps its mass: the fewer blocks it has, the taller they get, so the
  // hero always fills the same band and the card never empties out after a collapse.
  _sizes(n, portrait) {
    const band = portrait ? 220 : 294;   // the tower's full height: 6 blocks and their gaps
    const gap = portrait ? 5 : 6;
    const bh = (band - gap * (n - 1)) / n;
    const bw = portrait ? Math.min(150, 124 + (bh - 36) * 0.5) : Math.min(190, 150 + (bh - 44) * 0.5);
    const r = portrait ? 0.583 : 0.545;  // label height as a share of the block
    return { bh, bw, gap, label: Math.min(portrait ? 40 : 46, Math.round(bh * r)) };
  }

  geo(st) {
    const s = this._sizes(this._terms().length, st.portrait);
    return {
      W: st.W, portrait: st.portrait, cx: st.W / 2,   // centred on the card
      bh: s.bh, bw: s.bw, gap: s.gap, labelSize: s.label,
      topY: st.portrait ? 16 : 20,                    // the tower hangs from the top of the card
      lineY: st.portrait ? 272 : 352,                 // baseline of the product line
      size: st.portrait ? 26 : 30,                    // the product line's font size
    };
  }

  // The tower's blocks: the tail k..1 sits in one 'k!' block. At k = 0 the whole
  // tower is still one factorial, but it is drawn out so the learner can see the
  // six factors (stub: "the tower starts as 6, 5, 4, 3, 2, 1 with the line 6!").
  _terms() { return this._col === 0 ? FULL.slice() : collapseTo(FULL, this._col); }
  // The product line: the same groups, except at the start, when the whole tower
  // is still called 6!.
  _lineTerms() { return this._col === 0 ? ['6!'] : this._terms(); }

  // The drawn tower: the same object the hit test walks, so a tap always lands
  // on the block under the finger.
  _tower(g) {
    const tw = drawTower(this._terms(), { x: g.cx - g.bw / 2, y: g.topY, w: g.bw, bh: g.bh, gap: g.gap });
    // The kit draws a 19px label; the blocks here are bigger, so the label grows with them.
    tw.svg = tw.svg.replace(/font:700 19px/g, `font:700 ${Math.round(g.labelSize)}px`);
    return tw;
  }

  _hit(p) {
    // The drawn tower and the hit test must agree: use the geometry the last
    // frame was drawn with (this._drawn), not a fresh one.
    const g = this._drawn || (this._st ? this.geo(this._st) : this._g);
    const tw = this._tower(g);
    return tw.blocks.find((b) => p.x >= b.x - 6 && p.x <= b.x + b.w + 6 && p.y >= b.y - 4 && p.y <= b.y + b.h + 4) || null;
  }

  pointerDown(p) {
    const b = this._hit(p);
    if (!b) return false;
    const prev = this._lineTerms();
    const from = this._sizes(this._terms().length, (this._st || this._g).portrait);
    if (!b.isFact) {
      if (b.value < 2 || b.value > 5) return false; // 6 stays whole; 1 has no tail to swallow
      this._col = b.value;                            // put the ! on the number that was tapped
    } else {
      // Tap a !-block: it opens one level, the ! moving down to k-1.
      this._col = parseInt(b.label, 10) - 1;
    }
    if (productLine(this._lineTerms()) === productLine(prev)) return false;
    this._prev = lineTokens(prev);
    this._from = from;          // the tower grows into (or shrinks into) its new size
    this._burstAt = MORPH;      // the celebration lands when the collapse has settled
    this._burstDone = false;
    this.play(MORPH + 0.25);
    return true;
  }

  paint(st) {
    const g = this._g = this.geo(st);
    this._st = st;
    let over = '';
    if (this.stepIndex < 2) {
      // The hint sits at the edge of the card, next to the tower, never over it -
      // level with the LOWER blocks, which are the ones the learner may tap.
      const hp = st.portrait ? { x: st.W / 2, y: 348 } : { x: 118, y: 200 };
      over += chip('Tap a lower block', hp.x, hp.y, { tone: 1, cls: 'ft-hint' });
    }
    over += noteLineHtml([{ text: 'A ! block stands for the whole tail it swallowed.' }]).replace('sl-note-line', 'sl-note-line ft-note');
    return { svg: cardSvg(st), over, head: chip('6! as a tower', 0, 0, { tone: 'plain', static: true }) };
  }

  animate(st, t) {
    // Fresh geometry every frame. this._g is the geometry of the last paint, so
    // after a collapse the tower kept the OLD block size (an empty band under
    // two small blocks) and the drawn blocks no longer matched the hit test.
    const g = this.geo(st);
    const live = this.live;
    const playing = this.isPlaying();
    // A collapse is the concept being found: a small burst when the line has settled.
    if (this._burstAt != null && !this._burstDone && t >= this._burstAt) {
      this._burstDone = true;
      burst(this.sv.wrap, 16);
    }
    const cur = lineTokens(this._lineTerms());
    // The tower's blocks grow into (or shrink into) their new size as the line morphs.
    let g2 = g;
    if (playing && this._from) {
      const e = easeOutBack(Math.min(1, t / MORPH));
      g2 = {
        ...g,
        bh: this._from.bh + (g.bh - this._from.bh) * e,
        bw: this._from.bw + (g.bw - this._from.bw) * e,
        labelSize: this._from.label + (g.labelSize - this._from.label) * e,
      };
    } else {
      this._from = null;   // the morph is over: the tower rests at its new size
    }
    this._drawn = g2;      // the geometry on screen: the hit test uses it too
    const tw = this._tower(g2);

    // The newest block (the last one) pops in as the line settles.
    const popU = playing ? smooth((t - MORPH * 0.45) / 0.4) : 1;
    const last = tw.blocks[tw.blocks.length - 1];
    const head = tw.svg.slice(0, tw.svg.lastIndexOf('<g data-region="' + last.region));
    const bx = last.x + last.w / 2, by = last.y + last.h / 2;
    const s = (0.6 + 0.4 * popU).toFixed(3);
    live.shape('tower', 'g', { html: head + `<g transform="translate(${bx} ${by}) scale(${s}) translate(${-bx} ${-by})" opacity="${Math.min(1, popU * 1.6).toFixed(3)}">${tw.svg.slice(tw.svg.lastIndexOf('<g data-region="' + last.region))}</g>` });

    // The line: morphing while a tap settles, static at rest.
    const label = productLine(this._lineTerms());
    let w = 0;
    if (playing && this._prev) {
      const u = Math.min(1, t / MORPH);
      w = transformTermsSvg(live, 'line', this._prev, cur, g.cx, g.lineY, u, { size: g.size, label }).w;
    } else {
      w = termsSvg(live, 'line', cur, g.cx, g.lineY, { size: g.size, alpha: 1, label }).w;
    }

    // The value chip sits beside the line (landscape) or under it (portrait).
    // It always reads '= 720': every stage of this tower is worth 720.
    if (g.portrait) {
      liveChip(live, 'val', '= 720', g.cx, g.lineY + 40, { tone: 'gold', size: 'big' });
    } else {
      liveChip(live, 'val', '= 720', g.cx + w / 2 + 28, g.lineY - 10, { tone: 'gold', size: 'big', align: 'left' });
    }
  }

  testState() {
    return {
      stage: this.stepIndex,
      col: this._col,
      terms: this._terms().map(fmtTerm).join('-'),
      line: productLine(this._lineTerms()),
      value: termsValue(this._lineTerms()),
    };
  }
}
