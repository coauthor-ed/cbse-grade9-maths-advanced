/**
 * TagOverlapScene - blk-l01-s06: two groups that share two snacks.
 *   0 a sweep through each ring leaves a count mark on each snack in it: two marks on D and on E, 5 + 4
 *   1 one mark falls from each of those two and leaves a dashed ghost: 5 + 4 - 2 = the count, shown once
 * Focus ids: set-a, set-b, both, answer. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import { vennSpec, vennSvg, ringsSvg } from 'simulations/base/kit/SimVenn.js';
import * as C from '../shared/CountCast.js';

const VEG = ['A', 'B', 'C', 'D', 'E'], CHEAP = ['D', 'E', 'F', 'G'];
const SETS = [
  { id: 'set-a', name: 'veg', items: VEG, tone: C.TONE.option },
  { id: 'set-b', name: 'under \u20b930', items: CHEAP, tone: C.TONE.group },
];
const ALL = [...new Set([...VEG, ...CHEAP])], SHARED = VEG.filter((v) => CHEAP.includes(v));
const SUM = VEG.length + CHEAP.length;
const TWICE = 0, ONCE = 1;
const MAP = [TWICE, ONCE].map((idx) => [{ idx, dwellMs: null }]);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

/** The rings and the seven places, the same on both beats. */
function layout(F) {
  const P = F.phone, X = F.cx, y = P ? 180 : 164, R = P ? 106 : 124, half = P ? 66 : 80;
  const rel = P
    ? { A: [-84, -58], B: [-134, 0], C: [-84, 58], D: [0, -37], E: [0, 37], F: [106, -40], G: [106, 40] }
    : { A: [-106, -66], B: [-160, 0], C: [-106, 66], D: [0, -44], E: [0, 44], F: [128, -47], G: [128, 47] };
  const at = Object.fromEntries(ALL.map((v) => [v, { x: X + rel[v][0], y: y + rel[v][1] }]));
  const rings = SETS.map((s, i) => ({ id: s.id, cx: X + (2 * i - 1) * half, cy: y, r: R }));
  return { P, R, y, rings, at, r: P ? 22 : 25, V: vennSpec({ box: { x: 0, y: 0, w: F.W, h: F.H }, rings }) };
}

/** A count mark: the ring's own colour with a tick, on the rim of the token on that ring's side. */
function mark(p, r, i, tone) {
  const x = p.x + (2 * i - 1) * r * 0.82, y = p.y - r * 0.66;
  const tick = C.drawn(`M${(x - 4).toFixed(1)} ${y.toFixed(1)}L${(x - 1).toFixed(1)} ${(y + 3.5).toFixed(1)}L${(x + 4.5).toFixed(1)} ${(y - 3.5).toFixed(1)}`, 'var(--sim-bg-surface)', 2.6, null);
  return C.token(x, y, '', { r: 10, tone }).svg + tick;
}

/** Where a mark was taken away: a dashed rim in the ink of the number that is taken away. */
function ghost(p, r, i) {
  const x = p.x + (2 * i - 1) * r * 0.82, y = p.y - r * 0.66;
  return C.ring({ x: x - 10, y: y - 10, w: 20, h: 20 }, { pad: 0, round: 10, tone: 'label', dashed: true }).svg;
}

export class TagOverlapScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { [MAP.length]: MAP };
  static ARIA_LABEL = 'Two overlapping rings of lettered snacks, vegetarian and under 30 rupees, with D and E in both. A count mark is left on a snack by each ring it is in. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), L = layout(F), b = this.stepIndex;
    const tones = Object.fromEntries(SETS.map((s) => [s.id, s.tone]));
    const sweep = b === TWICE ? m : null;
    // When each ring's sweep reaches each of its snacks: from the left, the first ring and then the second.
    const order = SETS.map((s) => [...s.items].sort((p, q) => L.at[p].x - L.at[q].x || L.at[p].y - L.at[q].y));
    const when = (i, v) => (i ? 1.05 : 0.3) + order[i].indexOf(v) * 0.12;

    let svg = vennSvg(L.V, { box: false, labels: false, tones }).svg;
    svg += SETS.map((s, i) => {
      const R = L.rings[i], one = vennSpec({ box: L.V.box, rings: [R] });
      const x = R.cx + (2 * i - 1) * 8;
      return named(s.id, ringsSvg(one, { tones }) + C.label(x, L.y - L.R - 14, s.name, { size: F.label, tone: s.tone }));
    }).join('');

    const snack = (v) => {
      const p = L.at[v], shared = SHARED.includes(v);
      let tok = C.token(p.x, p.y, v, { r: L.r, tone: C.TONE.filled }).svg;
      // The pulse: the token is there all along, and its lit copy pops over it once both sweeps have passed.
      if (b === TWICE && shared) tok += C.pop(C.token(p.x, p.y, v, { r: L.r, tone: C.TONE.filled, lit: true }).svg, sweep, { d: 1.6, dur: 0.5 });
      const marks = SETS.map((s, i) => {
        if (!s.items.includes(v)) return '';
        const one = mark(p, L.r, i, s.tone);
        if (b === ONCE && i === 1 && shared) {
          const d = 0.2 + SHARED.indexOf(v) * 0.4, left = C.appear(ghost(p, L.r, i), m, { d: d + 0.15, dur: 0.3 });
          return left + (m ? C.fallAway(one, m, { d, drop: 52, dx: 26, keep: 0 }) : '');
        }
        return C.pop(one, sweep, { d: when(i, v), dur: 0.3 });
      }).join('');
      return tok + marks;
    };
    svg += ALL.filter((v) => !SHARED.includes(v)).map(snack).join('') + named('both', SHARED.map(snack).join(''));
    return { svg: svg + (b === TWICE ? this._twice(F, m, L) : this._once(F, m, L)) };
  }

  _twice(F, m, L) {
    const size = L.P ? 64 : 58, base = L.P ? 392 : 366;
    const nums = SETS.map((s, i) => {
      const n = s.items.length;
      return C.countTo(L.rings[i].cx, base, n, m, {
        size, num: true, tone: s.tone, from: 0, through: Array.from({ length: n - 1 }, (_, k) => k + 1), d: i ? 1.05 : 0.3, dur: n * 0.12,
      });
    }).join('');
    return nums + C.appear(C.label(F.cx, base, '+', { size: 40, tone: 'muted' }), m, { d: 1.45 });
  }

  _once(F, m, L) {
    const P = L.P, size = P ? 42 : 48, op = size * 0.8, base = P ? 352 : 362, gap = P ? 42 : 46;
    const start = P ? F.cx - 2.5 * gap : F.cx - 188, x = (k) => start + k * gap, was = P ? 392 : 366;
    const nums = SETS.map((s, i) => C.fly(
      C.label(x(2 * i), base, String(s.items.length), { size, num: true, tone: s.tone }),
      { x: L.rings[i].cx, y: was }, { x: x(2 * i), y: base }, m, { d: 0.1, dur: 0.5, arc: 0 },
    )).join('');
    const plus = C.appear(C.label(x(1), base, '+', { size: op, tone: 'muted' }), m, { d: 0.4 });
    const less = C.label(x(3), base, '\u2212', { size: op, tone: 'muted' }) + C.label(x(4), base, String(SHARED.length), { size, num: true });
    const eq = C.appear(C.label(x(5), base, '=', { size: op, tone: 'muted' }), m, { d: 1.25, dur: 0.3 });
    const hero = C.hero(P ? F.cx : F.cx + 136, P ? 376 : 297, ALL.length, {
      f: F, size: P ? 82 : 78, label: 'different snacks',
    });
    return nums + plus + C.pop(less, m, { d: 0.8 }) + eq + named('answer', C.pop(hero.svg, m, { d: 1.55, dur: 0.4 }));
  }

  testState() {
    const marks = SUM - (this.stepIndex === ONCE ? SHARED.length : 0);
    return { step: this.stepIndex, snacks: ALL.length, marks };
  }
}
