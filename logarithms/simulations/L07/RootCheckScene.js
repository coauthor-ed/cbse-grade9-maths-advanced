/**
 * RootCheckScene - log_2 x + log_2(x-2) = 3: the algebra gives two roots, 4 and -2; only 4 passes the check
 * in the first line. blk-l07-s02 (poe-predict, simulation.role "setup") and blk-l07-s03 (3 beats).
 * Setup (this.hostRole === 'setup', whatever the step): the first line and two candidate chips, 4 and -2, in the
 * same idle style; no working, no ruler, no values, no marks (the predict prompt must not leak its answer).
 * s03 beat 0: four working lines write in (line1 line2 line3 roots); the two root chips pop under the first line.
 * Beat 1: the times-2 ruler (steps -1..4) with its hatched "no place" box (zone); at x = 4 the numbers inside,
 * 4 and 2, drop under the first line and land on steps 2 and 1 (root-good); at x = -2 the first number inside is
 * -2: it falls into the box, "not defined". Beat 2: check in the first line: 4 kept, -2 struck and named
 * "extraneous root" (root-bad); final line x = 4.
 * Layout: landscape (side panel): card over lines on the left, ruler (steps 0..3) over check rows on the right;
 * portrait: card, lines, ruler (steps -1..4), check rows top to bottom. The stage height is fixed (the tallest beat),
 * so a beat only adds and nothing moves. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, workingLines, equationCard, insideCheck, logRuler } from '../shared/LogCast.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const EQ = 'log_2 {{x}} + log_2({{x-2}}) = 3';
const LINES = [
  { math: 'log_2[x(x-2)] = 3', why: 'multiply the numbers inside' },
  { math: 'x(x-2) = 2^3 = 8', why: 'power form' },
  { math: 'x^2 - 2x - 8 = 0, (x-4)(x+2) = 0', why: 'factorise' },
  { math: 'x = 4 or x = -2', why: 'each factor equal to 0' },
];
const LINE_IDS = ['line1', 'line2', 'line3', 'roots'];
const CHECKS = [
  { label: 'x = 4:', math: 'log_2 4 + log_2 2 = 2 + 1 = 3', mark: 'ok' },
  { label: 'x = -2:', math: 'extraneous root', mark: 'bad', why: 'not defined' },
];
const CHECK_IDS = ['', 'root-bad'];

export class RootCheckScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP, 1: [[{ idx: 0, dwellMs: null }]] };
  static WIDTH = 910;
  static HEIGHT = 414;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 860;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'The equation log base 2 of x plus log base 2 of x minus 2 equals 3, with two candidate roots, 4 and minus 2. Four numbered working lines lead to x equals 4 or x equals minus 2. On a times-2 ruler with steps minus 1 to 4, at x equals 4 the numbers inside, 4 and 2, land on steps 2 and 1. At x equals minus 2 the number inside is minus 2, which falls into the hatched no place box: not defined. The check in the first line keeps x equals 4 and strikes out minus 2 as an extraneous root.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS; }

  get _setupMount() { return this.hostRole === 'setup'; }

  _layout(st) {
    const P = st.portrait, W = st.W, size = P ? 19 : 22;
    // Setup (poe-predict host, scaled by width): the card grows with WIDTH so it renders as large as it did at 680.
    const cardSize = P ? 20 : this._setupMount ? Math.round(26 * W / 680) : 26;
    // the kicker scales with the card in setup, so it too reads 14 px at the host's width scale (about 0.76 at 1280x720)
    const kickerSize = !P && this._setupMount ? Math.round(17 * W / 680) : undefined;
    const card = equationCard(W / 2, 4, EQ, { rows: [{ root: 'x = 4' }, { root: 'x = -2' }], size: cardSize, kickerSize });
    if (!P && !this._setupMount) {
      // Landscape (content-block side panel, about 2.2:1, read at about 0.85 at 1280x720): card over the working lines
      // in a left column; the ruler over the check rows in a right column. Each beat fills its own region.
      const H = 414, colW = 470, lx = 10, lw = colW;
      const linesH = workingLines(lx, 0, lw, LINES, { size }).height;
      const rx = colW + 26, rw = W - rx - 10;
      return { P, W, H, size, cardSize, cardH: card.height, cx: lx + colW / 2, linesY: Math.round((4 + card.height + H - linesH) / 2),
        lx, lw, rRect: { x: rx, w: rw }, kMin: 0, kMax: 3, rulerY: 128, cx2: rx, cw: rw, checksY: 222, stack: false, ckSize: 20, labelSize: 22, bottom: H, kickerSize };
    }
    const linesY = 4 + card.height + (P ? 14 : 18);
    const lw = P ? W - 8 : Math.min(W - 40, 600);
    const lx = (W - lw) / 2;
    const linesH = workingLines(lx, linesY, lw, LINES, { size }).height;
    const rulerY = linesY + linesH + (P ? 124 : 96);   // marker chips ride above the track
    const checksY = rulerY + (P ? 100 : 104);          // under the box words ("no place", "not defined")
    const checksH = workingLines(lx, checksY, lw, [], { size, checks: CHECKS, final: 'x = 4' }).height;
    return { P, W, size, cardSize, cardH: card.height, cx: W / 2, linesY, lx, lw, rRect: { x: 0, w: W }, kMin: -1, kMax: 4, rulerY,
      cx2: lx, cw: lw, checksY, stack: undefined, ckSize: size, labelSize: 20, bottom: checksY + checksH + 14, kickerSize };
  }

  stageHeight(st) {
    const L = this._layout(st);
    return this._setupMount ? L.cardH + 12 : L.bottom;
  }

  paint(st) {
    const L = this._layout(st), fresh = this.arrivalStep();
    const setup = this._setupMount, s = setup ? 0 : this.stepIndex;
    const checked = !setup && s >= 1, judged = !setup && s >= 2;

    // Chips: roots on beat 0, -2's chip is root-bad once struck; x = 4's values are root-good.
    const rows = [
      { root: 'x = 4', state: judged ? 'kept' : 'idle', values: checked ? ['4', '2'] : null, marks: checked ? ['ok', 'ok'] : null, narr: 'roots', valueNarr: 'root-good' },
      { root: 'x = -2', state: judged ? 'out' : 'idle', values: checked ? ['-2', '-4'] : null, marks: checked ? ['bad', 'bad'] : null, narr: judged ? 'roots root-bad' : 'roots' },
    ];
    // Beat 0: the two roots pop out as chips once the last working line is in.
    const cardOver = equationCard(L.cx, 4, EQ, { rows, size: L.cardSize, kickerSize: L.kickerSize, fresh: fresh === 1 ? 0 : null,
      freshRoot: !setup && fresh === 0 ? 0 : null, rootDelay: 1.5 }).over;
    if (setup) return { svg: '', over: cardOver };

    const wl = workingLines(L.lx, L.linesY, L.lw, LINES, { size: L.size, fresh: fresh === 0 ? 0 : null, narr: LINE_IDS });
    const parts = [];
    let over = cardOver + wl.over;

    if (checked) {
      const anim = fresh === 1;
      const pr = powersRuler({ rect: { x: L.rRect.x, y: L.rulerY - 60, w: L.rRect.w, h: 120 }, at: 0.5, base: 2, kMin: L.kMin, kMax: L.kMax,
        labelSize: L.labelSize, zoneW: L.P ? 66 : 96 });
      // no 'step' word: the box words (17 px) sit where it would go
      parts.push(logRuler(pr, { lit: [1, 2], stepWord: null, narr: { zone: 'zone' } }));
      const tight = pr.x(2) - pr.x(1) < 90;   // phone: neighbouring chips would touch, so stagger the pins
      parts.push(insideCheck(pr, 4, { pop: anim ? 0.5 : undefined, lift: tight ? 82 : 46, narr: 'root-good' }));
      parts.push(insideCheck(pr, 2, { pop: anim ? 0.8 : undefined, lift: tight ? 40 : 46, narr: 'root-good' }));
      parts.push(insideCheck(pr, -2, { fall: anim, pop: anim ? 1.1 : undefined }));
    }
    if (judged) {
      const ck = workingLines(L.cx2, L.checksY, L.cw, [], {
        size: L.ckSize, stack: L.stack, checks: CHECKS, checkNarr: CHECK_IDS, checkFresh: fresh === 2 ? 0 : null, final: 'x = 4', finalFresh: fresh === 2,
      });
      over += ck.over;
    }
    const out = join(...parts);
    return { svg: out.svg, over: over + out.over };
  }
}
