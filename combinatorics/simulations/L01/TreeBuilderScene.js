/**
 * TreeBuilderScene - blk-l01-s02: the outfit tree, then the rule it folds into. Six beats with the asks merged:
 *   0 the shirts branch    1 each shirt branches again, no number
 *   2 (ask) the ends lit   3 (ask) the two bunches apart   4 (ask) 2 ? 3, a 3 on each bunch
 *   5 the tree folds into two slots, = 6, and its ends stay as six small pairs
 * Three beats (no asks) are 0, 1 and 5. An ask never shows its answer.
 * Focus ids: shirts, trousers, ends, slot-0, answer. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const SHIRTS = { name: 'shirts', items: ['W', 'B'], key: 'white, blue', tone: C.TONE.option };
const TROUSERS = { name: 'trousers', items: ['K', 'G', 'N'], key: 'black, grey, navy', tone: C.TONE.group };
const M = SHIRTS.items.length, N = TROUSERS.items.length;
const GROW1 = 0, GROW2 = 1, ENDS = 2, BUNCHES = 3, JOIN = 4, FOLD = 5;
const mapOf = (list) => list.map((idx) => [{ idx, dwellMs: null }]);
const MAP = mapOf([GROW1, GROW2, ENDS, BUNCHES, JOIN, FOLD]);
const EDGE = 'color-mix(in oklab, var(--sim-label) 58%, transparent)';
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

/** The tree's places. parted: each bunch draws tighter and moves away from the other. */
function layout(F, parted = false) {
  const P = F.phone, x = P ? [28, 142, 270] : [76, 238, 404], cy = P ? 282 : 240, half = P ? 106 : 87;
  const pitch = parted ? (P ? 48 : 44) : (P ? 56 : 50), apart = parted ? (P ? 30 : 21) : 0;
  const shirts = SHIRTS.items.map((_, i) => ({ x: x[1], y: cy + (2 * i - 1) * (half + apart) }));
  const ends = shirts.map((s) => TROUSERS.items.map((_, j) => ({ x: x[2], y: s.y + (j - (N - 1) / 2) * pitch })));
  return { x, root: { x: x[0], y: cy }, shirts, ends, r1: P ? 24 : 25, r2: P ? 20 : 18 };
}

function edge(a, b, ra, rb, m, d) {
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
  const path = `M${(a.x + (dx / L) * ra).toFixed(1)} ${(a.y + (dy / L) * ra).toFixed(1)}L${(b.x - (dx / L) * rb).toFixed(1)} ${(b.y - (dy / L) * rb).toFixed(1)}`;
  return C.drawn(path, EDGE, 3.5, m, { d, dur: 0.4 });
}

export class TreeBuilderScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: mapOf([GROW1, GROW2, FOLD]), 6: MAP };
  static ARIA_LABEL = 'A tree diagram for an outfit: branches for the shirts white and blue, then branches for the trousers black, grey and navy from each shirt. On the last step it folds into two slots, with every end kept as a small pair. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), b = this.stepIndex;
    return { svg: b === FOLD ? this._fold(F, m) : this._tree(F, m, b) };
  }

  _tree(F, m, b) {
    const P = F.phone, was = layout(F), T = layout(F, b === BUNCHES);
    const head = (level, i, id) => {
      const x = T.x[i + 1], show = b <= ENDS || b === BUNCHES;
      if (!show) return '';
      const svg = C.label(x, P ? 30 : 20, level.name, { size: F.label })
        + C.label(x, P ? 55 : 47, level.key, { size: F.small, tone: 'muted' });
      return b === i ? C.appear(svg, m, { d: 0.15 }) : svg;
    };
    const grow1 = b === GROW1 ? m : null, grow2 = b === GROW2 ? m : null;
    let first = head(SHIRTS, 0) + `<circle cx="${T.root.x}" cy="${T.root.y}" r="9" style="fill:var(--sim-label)"/>`;
    T.shirts.forEach((p, i) => {
      const d = 0.2 + i * 0.35;
      let lines = edge(T.root, p, 9, T.r1, grow1, d);
      if (b === BUNCHES && m) lines = C.vanish(edge(T.root, was.shirts[i], 9, T.r1), m, { d: 0.1, dur: 0.2 }) + C.appear(lines, m, { d: 0.5, dur: 0.2 });
      let tok = C.token(p.x, p.y, SHIRTS.items[i], { r: T.r1, tone: SHIRTS.tone }).svg;
      tok = C.pop(tok, grow1, { d: d + 0.35 });
      if (b === BUNCHES) tok = C.fly(tok, was.shirts[i], p, m, { d: 0.15, dur: 0.5, arc: 0 });
      first += lines + tok;
    });
    let svg = named('shirts', first);

    if (b >= GROW2) {
      let branches = head(TROUSERS, 1), ends = '';
      T.ends.forEach((bunch, i) => bunch.forEach((p, j) => {
        const d = 0.2 + (i * N + j) * 0.17;
        let line = edge(T.shirts[i], p, T.r1, T.r2, grow2, d);
        let tok = C.token(p.x, p.y, TROUSERS.items[j], { r: T.r2, tone: TROUSERS.tone, lit: b === ENDS }).svg;
        tok = C.pop(tok, grow2, { d: d + 0.3 });
        if (b === ENDS) tok = C.pop(tok, m, { d: 0.15 + (i * N + j) * 0.12 });
        if (b === BUNCHES) {
          if (m) line = C.vanish(edge(was.shirts[i], was.ends[i][j], T.r1, T.r2), m, { d: 0.1, dur: 0.2 }) + C.appear(line, m, { d: 0.5, dur: 0.2 });
          tok = C.fly(tok, was.ends[i][j], p, m, { d: 0.15, dur: 0.5, arc: 0 });
        }
        branches += line;
        ends += tok;
      }));
      svg += named('trousers', branches + named('ends', ends));
    }

    if (b === BUNCHES) {
      svg += T.ends.map((bunch, i) => C.appear(C.ring(C.boxOf(bunch, T.r2), { pad: 9, tone: TROUSERS.tone }).svg, m, { d: 0.6 + i * 0.3 })).join('');
    }
    if (b === JOIN) {
      // The two counts stand over their levels. Every equal bunch is ringed with its own 3, never one sample.
      const base = P ? 56 : 52, size = P ? 56 : 54, pad = 8;
      svg += C.appear(C.ring(C.boxOf(T.shirts, T.r1), { pad, tone: SHIRTS.tone }).svg, m, { d: 0.15 });
      svg += C.pop(C.label(T.x[1], base, String(M), { size, num: true, tone: SHIRTS.tone }), m, { d: 0.3 });
      T.ends.forEach((bunch, i) => {
        const d = 0.6 + i * 0.3, x = T.x[2] + T.r2 + pad + (P ? 24 : 30);
        svg += C.appear(C.ring(C.boxOf(bunch, T.r2), { pad, tone: TROUSERS.tone }).svg, m, { d });
        svg += C.pop(C.label(x, bunch[1].y + 15, String(N), { size: 42, num: true, tone: TROUSERS.tone }), m, { d: d + 0.15 });
      });
      svg += C.pop(C.label(T.x[2], base, String(N), { size, num: true, tone: TROUSERS.tone }), m, { d: 1.3 });
      svg += C.pop(C.label((T.x[1] + T.x[2]) / 2, base, '?', { size, num: true, tone: 'muted' }), m, { d: 1.55 });
    }
    return svg;
  }

  _fold(F, m) {
    const P = F.phone, T = layout(F), size = P ? 92 : 96, gap = P ? 30 : 44, pr = 16;
    const levels = [SHIRTS, TROUSERS], mid = P ? 121 : 199, top = P ? 96 : 52;
    const slots = C.slots(mid, top, levels.map((L) => ({ tone: L.tone, count: L.items.length })), {
      f: F, size, gap, times: true, countSize: 48, ids: 'place',
    });
    const names = levels.map((L, i) => C.label(slots.pts[i].x, top - 10, L.name, { size: F.small, tone: 'muted' }));

    // What is left of the tree on the way: it fades, its letters fall together into one slot a level.
    let gone = T.shirts.map((p, i) => edge(T.root, p, 9, T.r1) + T.ends[i].map((q) => edge(p, q, T.r1, T.r2)).join('')).join('');
    gone = C.vanish(gone + `<circle cx="${T.root.x}" cy="${T.root.y}" r="9" style="fill:var(--sim-label)"/>`, m, { d: 0.05, dur: 0.4 });
    // A slot holds all its options, so no one letter of each level reads as the only outfit.
    const dx = P ? 18 : 19, dy = P ? 17 : 18, inner = [[[-dx, 0], [dx, 0]], [[-dx, -dy], [dx, -dy], [0, dy]]];
    const held = levels.map((L, i) => named(L.name, names[i] + L.items.map((v, j) => {
      const to = { x: slots.pts[i].x + inner[i][j][0], y: slots.pts[i].y + inner[i][j][1] };
      const tok = C.token(to.x, to.y, v, { r: P ? 15 : 16, tone: L.tone }).svg, from = i ? T.ends[0][j] : T.shirts[j];
      return named(`${L.name}-${v}`, C.fly(tok, from, to, m, { d: 0.1, dur: 0.6, arc: 0 }));
    }).join(''))).join('');

    // Each end lands as the outfit it was: a line a shirt, so the two bunches of three can still be counted.
    const card = C.cardSize([SHIRTS.items[0], TROUSERS.items[0]], { r: pr }), cols = C.rowXs(F.cx, N, card.w, P ? 18 : 24);
    const pairs = T.ends.map((bunch, i) => bunch.map((p, j) => {
      const to = { x: cols[j], y: (P ? 344 : 302) + i * 62 }, d = 0.2 + (i * N + j) * 0.07;
      const one = C.card(to.x, to.y, [{ v: SHIRTS.items[i], tone: SHIRTS.tone }, { v: TROUSERS.items[j], tone: TROUSERS.tone }], { r: pr }).svg;
      return C.appear(C.fly(one, p, to, m, { d, dur: 0.6, arc: 0 }), m, { d, dur: 0.2 });
    }).join('')).join('');
    // One number line: 2 x 3 under the slots, then = and the result, which comes once and never counts up.
    const base = slots.countPts[0].y + 0.35 * 48, eqX = mid + (P ? 137 : 154), big = P ? 92 : 96;
    const equals = C.pop(C.label(eqX, base, '=', { size: 44, num: true, tone: 'muted' }), m, { d: 1.2, dur: 0.3 });
    const hero = C.hero(eqX + (P ? 46 : 56), base - 0.84 * big, C.times([M, N]), { f: F, size: big, label: 'outfits', narr: null });
    const answer = named('answer', equals + C.pop(hero.svg, m, { d: 1.4 }));
    return gone + named('slot-0', C.appear(slots.svg, m, { d: 0.35 }) + held) + answer + pairs;
  }

  testState() { return { step: this.stepIndex, ends: this.stepIndex ? M * N : 0 }; }
}
