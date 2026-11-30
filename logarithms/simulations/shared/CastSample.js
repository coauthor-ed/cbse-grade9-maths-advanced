/**
 * CastSample - sample board for the course cast LogCast + the kit powers ruler (3 beats).
 * log_2 x + log_2(x-2) = 3. Beat 0: the first line with two candidate roots (nothing checked) and five
 * working lines writing in. Beat 1: each root goes into the numbers inside; at x = 4 they are 4 and 2 and land
 * on steps 2 and 1 of the times-2 ruler (steps -1..5); at x = -2 the first number inside is -2, which falls into
 * the "no place" box. Beat 2: the check rows, -2 struck out, x = 4 kept. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, workingLines, equationCard, insideCheck, logRuler } from './LogCast.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const EQ = 'log_2 {{x}} + log_2({{x-2}}) = 3';
const LINES = [
  { math: 'log_2[x(x-2)] = 3', why: 'product rule' },
  { math: 'x(x-2) = 2^3 = 8', why: 'log form to power form' },
  { math: 'x^2 - 2x - 8 = 0', why: 'take 8 from both sides' },
  { math: '(x-4)(x+2) = 0', why: 'factorise' },
  { math: 'x = 4 or x = -2', why: 'each factor equal to 0' },
];
const CHECKS = [
  { label: 'x = 4:', math: 'log_2 4 + log_2 2 = 2 + 1 = 3', mark: 'ok' },
  { label: 'x = -2:', math: 'log_2(-2) is not defined', mark: 'bad' },
];

export class CastSample extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 680;
  static HEIGHT = 796;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 1010;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'The equation log base 2 of x plus log base 2 of x minus 2 equals 3, with two candidate roots, 4 and minus 2, and five numbered working lines. A times-2 ruler with steps minus 1 to 5 reads one half, 1, 2, 4, 8, 16, 32. At x equals 4 the numbers inside, 4 and 2, land on steps 2 and 1. At x equals minus 2 the number inside is minus 2, which falls into the hatched no place box left of the ruler. The check rows keep x equals 4 and strike out minus 2.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS; }


  _layout(st) {
    const P = st.portrait, W = st.W;
    const card = { y: 4, size: P ? 21 : 26 };
    const linesY = P ? 172 : 180;
    const lw = P ? W - 8 : Math.min(W - 40, 600);
    return { P, W, card, linesY, lx: (W - lw) / 2, lw, size: P ? 19 : 22 };
  }

  stageHeight(st) { return this._rulerY(st) + 110; }

  /** The ruler sits under the tallest state of the lines (beat 2), so it never moves between beats. */
  _rulerY(st) {
    const L = this._layout(st);
    return L.linesY + workingLines(L.lx, L.linesY, L.lw, LINES, { size: L.size, checks: CHECKS, final: 'x = 4' }).height + 92;
  }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    const checked = s >= 1;
    const rows = [
      { root: 'x = 4', state: s >= 2 ? 'kept' : 'idle', values: checked ? ['4', '2'] : null, marks: checked ? ['ok', 'ok'] : null },
      { root: 'x = -2', state: s >= 2 ? 'out' : 'idle', values: checked ? ['-2', '-4'] : null, marks: checked ? ['bad', 'bad'] : null },
    ];
    const card = equationCard(L.W / 2, L.card.y, EQ, { rows, size: L.card.size, fresh: fresh === 1 ? 0 : null });
    const wl = workingLines(L.lx, L.linesY, L.lw, LINES, {
      size: L.size, fresh: fresh === 0 ? 0 : null,
      checks: s >= 2 ? CHECKS : [], checkFresh: fresh === 2 ? 0 : null,
      final: s >= 2 ? 'x = 4' : null, finalFresh: fresh === 2,
    });
    const lineY = this._rulerY(st);
    const pr = powersRuler({ rect: { x: 0, y: lineY - 60, w: L.W, h: 120 }, at: 0.5, base: 2, kMin: -1, kMax: 5, labelSize: L.P ? 18 : 20, zoneW: L.P ? 66 : 96 });
    const parts = [logRuler(pr, { lit: checked ? [1, 2] : [], stepWord: L.P ? null : 'step' })];
    if (checked) {
      const anim = fresh === 1;
      const tight = pr.x(2) - pr.x(1) < 90;   // phone: neighbouring chips would touch, so stagger the pins
      parts.push(insideCheck(pr, 4, { pop: anim ? 0.5 : undefined, lift: tight ? 82 : 46 }));
      parts.push(insideCheck(pr, 2, { pop: anim ? 0.8 : undefined, lift: tight ? 40 : 46 }));
      parts.push(insideCheck(pr, -2, { fall: anim, pop: anim ? 1.1 : undefined }));
    }
    const out = join(...parts);
    return { svg: out.svg, over: card.over + wl.over + out.over };
  }
}
