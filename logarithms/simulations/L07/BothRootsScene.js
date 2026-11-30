/**
 * BothRootsScene - log_2(x^2+2x) = 3: both roots, 2 and -4, stand (blk-l07-s04, 2 beats).
 * Beat 0: the first line with two root chips, x = 2 and x = -4, in the same neutral root style (no hint of a
 * verdict); four working lines write in; line 4 and the chips are 'roots'.
 * Beat 1: each root drops into the number inside, x^2+2x: at x = 2 it is 4+4 = 8 (root-a), at x = -4 it is
 * 16-8 = 8 (root-b); both chips get a tick. On the times-2 ruler (steps 0..4) both 8s land on step 3, whose
 * label 8 lights (step3): one pin, two chips, two ticks.
 * Layout: landscape (side panel): card over lines on the left, the ruler on the right; portrait: card, lines, ruler top
 * to bottom. The stage height is fixed (the tallest beat). No "no place" box:
 * the slide's point is that nothing falls. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, workingLines, equationCard, insideCheck, logRuler } from '../shared/LogCast.js';

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);
const EQ = 'log_2({{x^2+2x}}) = 3';
const LINES = [
  { math: 'x^2+2x = 2^3 = 8', why: 'power form' },
  { math: 'x^2+2x-8 = 0', why: 'take 8 from both sides' },
  { math: '(x+4)(x-2) = 0', why: 'factorise' },
  { math: 'x = 2 or x = -4', why: 'each factor equal to 0' },
];
const LINE_IDS = ['', '', '', 'roots'];

export class BothRootsScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static WIDTH = 860;
  static HEIGHT = 410;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 680;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'The equation log base 2 of x squared plus 2x equals 3, with two roots in the same style, x equals 2 and x equals minus 4, and four numbered working lines that lead to them. Put into the number inside, x equals 2 gives 4 plus 4, which is 8, and x equals minus 4 gives 16 minus 8, which is also 8. On a times-2 ruler with steps 0 to 4, both 8s land on step 3. Both roots stand.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS; }

  _rows(s) {
    const on = s >= 1;
    return [
      { root: 'x = 2', state: on ? 'kept' : 'idle', values: on ? ['4+4 = 8'] : null, marks: on ? ['ok'] : null, narr: on ? 'roots root-a' : 'roots', valueNarr: 'root-a' },
      { root: 'x = -4', state: on ? 'kept' : 'idle', values: on ? ['16-8 = 8'] : null, marks: on ? ['ok'] : null, narr: on ? 'roots root-b' : 'roots', valueNarr: 'root-b' },
    ];
  }

  _layout(st) {
    const P = st.portrait, W = st.W, size = P ? 19 : 22, cardSize = P ? 22 : 26;
    if (!P) {
      // Landscape (content-block side panel, 2.1:1, read at about 0.85 at 1280x720): card over the working lines in a
      // left column, the ruler on the right (its two stacked chips need the height).
      const H = 410, colW = 470, lx = 10, lw = colW;
      const cardH = equationCard(lx + colW / 2, 4, EQ, { rows: this._rows(1), size: cardSize }).height;
      const linesH = workingLines(lx, 0, lw, LINES, { size }).height;
      const rx = colW + 24;
      return { P, W, size, cardSize, cx: lx + colW / 2, linesY: Math.round((4 + cardH + H - linesH) / 2), lx, lw,
        rRect: { x: rx + 50, w: W - rx - 50 - 4 }, rulerY: 292, labelSize: 24, bottom: H };
    }
    const cardH = equationCard(W / 2, 4, EQ, { rows: this._rows(1), size: cardSize }).height;
    const linesY = 4 + cardH + (P ? 14 : 18);
    const lw = P ? W - 8 : Math.min(W - 40, 600), lx = (W - lw) / 2;
    const linesH = workingLines(lx, linesY, lw, LINES, { size }).height;
    const rulerY = linesY + linesH + 168;   // two chips stack above the one pin
    return { P, W, size, cardSize, cx: W / 2, linesY, lx, lw, rRect: { x: 0, w: W }, rulerY, labelSize: 21, bottom: rulerY + 76 + 10 };
  }

  stageHeight(st) { return this._layout(st).bottom; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    const on = s >= 1;

    // beat 1: both rows' values pop in, one row after the other
    let over = equationCard(L.cx, 4, EQ, { rows: this._rows(s), size: L.cardSize, fresh: fresh === 1 ? 0 : null }).over;
    over += workingLines(L.lx, L.linesY, L.lw, LINES, { size: L.size, fresh: fresh === 0 ? 0 : null, narr: LINE_IDS }).over;

    const parts = [];
    if (on) {
      const anim = fresh === 1;
      const pr = powersRuler({ rect: { x: L.rRect.x, y: L.rulerY - 60, w: L.rRect.w, h: 120 }, at: 0.5, base: 2, kMin: 0, kMax: 4,
        labelSize: L.labelSize, zone: false });
      const ruler = logRuler(pr, { stepWord: L.P ? null : 'step' });
      parts.push(ruler);
      const lab = ruler.at.label[3], size = pr.labelSize, bw = size * 0.62 + 30, bh = size + 16;
      const pop = anim ? ' class="sv-pop"' : '', popD = anim ? '--d:1.4s;' : '';
      parts.unshift({ svg: `<rect data-narr="step3"${pop} x="${(lab.x - bw / 2).toFixed(1)}" y="${(lab.y - bh / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="10"`
        + ` style="${popD}fill:color-mix(in oklab, var(--sim-accent) 24%, transparent);stroke:var(--sim-accent);stroke-width:2.5"/>`, over: '' });
      // One pin at step 3, two chips: the longer stem (x = -4) first, so the x = 2 ball sits on top of it.
      parts.push(insideCheck(pr, 8, { math: 'x = -4: 8', lift: 118, pop: anim ? 1.1 : undefined, narr: 'root-b' }));
      parts.push(insideCheck(pr, 8, { math: 'x = 2: 8', lift: 46, pop: anim ? 0.6 : undefined, narr: 'root-a' }));
    }
    const out = join(...parts);
    return { svg: out.svg, over: over + out.over };
  }
}
