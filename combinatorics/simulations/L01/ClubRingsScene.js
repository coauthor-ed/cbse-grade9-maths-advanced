/**
 * ClubRingsScene - blk-l01-s05: one club out of three groups with nothing in common. Four beats with the asks merged:
 *   0 three rings apart, each with its count     1 (ask) one club may be tapped and lights
 *   2 (ask) 4 ? 3 ? 2                            3 the counts fly into one sum, the two rules
 * Two beats (no asks) are 0 and 3. An ask never shows its answer.
 * Focus ids: case-0, case-1, case-2, answer, rule. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import { vennSpec, vennSvg } from 'simulations/base/kit/SimVenn.js';
import * as C from '../shared/CountCast.js';

const CLUBS = [
  { name: 'Sports', items: ['A', 'B', 'C', 'D'], tone: C.TONE.option },
  { name: 'Music', items: ['P', 'Q', 'R'], tone: C.TONE.filled },
  { name: 'Debate', items: ['X', 'Y'], tone: C.TONE.group },
];
const COUNTS = CLUBS.map((c) => c.items.length), TOTAL = COUNTS.reduce((a, b) => a + b, 0);
const RINGS = 0, ONE = 1, JOIN = 2, SUM = 3;
const mapOf = (list) => list.map((idx) => [{ idx, dwellMs: null }]);
const MAP = mapOf([RINGS, ONE, JOIN, SUM]);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

/** Where the three rings, their names and their counts stand. Small on the last beat, to leave room for the sum. */
function layout(F, small) {
  const P = F.phone, X = F.cx;
  if (small) {
    const R = P ? 54 : 64, dx = P ? 120 : 176, cy = P ? 98 : 98;
    return { R, r: P ? 18 : 21, at: CLUBS.map((_, i) => {
      const x = X + (i - 1) * dx;
      return { x, y: cy, name: { x, y: cy - R - 10 }, count: { x, y: cy + R * 0.7 } };
    }) };
  }
  if (P) {
    // Clear gaps between the rings at 390: 27 or more between the two upper strokes, wider on the diagonals.
    return { R: 76, r: 21, spread: 0.816, at: [
      { x: X - 92, y: 144, name: { x: X - 112, y: 50 }, count: { x: X - 44, y: 54 } },
      { x: X + 92, y: 144, name: { x: X + 72, y: 50 }, count: { x: X + 128, y: 54 } },
      { x: X, y: 312, name: { x: X - 20, y: 428 }, count: { x: X + 48, y: 432 } },
    ] };
  }
  return { R: 82, r: 25, spread: 0.78, at: CLUBS.map((_, i) => {
    const x = X + (i - 1) * 182;
    return { x, y: 186, name: { x, y: 88 }, count: { x, y: 340 } };
  }) };
}

/** The places of n tokens inside a ring, in reading order: 2 over 2, 1 over 2, or 2 in a line. */
function places(c, n, R, spread = 0.8) {
  const rows = { 4: [2, 2], 3: [1, 2], 2: [2] }[n], dx = R * (n === 4 ? spread : 0.84), dy = R * (n === 4 ? spread : 0.72);
  return rows.flatMap((k, i) => C.rowXs(c.x, k, dx, 0).map((x) => ({ x, y: c.y + (i - (rows.length - 1) / 2) * dy })));
}

export class ClubRingsScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: mapOf([RINGS, SUM]), 4: MAP };
  static ARIA_LABEL = 'Three separate rings of lettered clubs: four for sports, three for music and two for debate. When asked, tap a club to light it. On the last step the rings lead to one line of working and two rule cards.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  enter() {
    this._pick = null;
    this._targets = [];
  }

  pointerDown(p) {
    if (this.stepIndex === ONE) {
      const t = this._targets ?? [], i = C.hitAt(t.map((x) => x.box), p, this._tap);
      if (i < 0) return false;
      this._pick = t[i].v;
    }
    C.replay(this);
    return false;
  }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), b = this.stepIndex, L = layout(F, b === SUM);
    const P = F.phone, first = b === RINGS ? m : null;
    this._targets = [];
    this._tap = F.tap;
    let svg = CLUBS.map((club, i) => {
      const c = L.at[i], d = 0.15 + i * 0.6;
      const V = vennSpec({ box: { x: 0, y: 0, w: F.W, h: F.H }, rings: [{ id: club.name, cx: c.x, cy: c.y, r: L.R }] });
      let part = C.appear(vennSvg(V, { box: false, labels: false, tones: { [club.name]: club.tone } }).svg, first, { d });
      part += C.appear(C.label(c.name.x, c.name.y, club.name, { size: b === SUM ? F.small : F.label }), first, { d });
      places(c, club.items.length, L.R, L.spread).forEach((p, j) => {
        const v = club.items[j], lit = b === ONE && this._pick === v;
        const tok = C.token(p.x, p.y, v, { r: L.r, tone: club.tone }).svg;
        if (b === ONE && !this._pick) {
          // Before a tap every club offers itself alike: a dashed rim that pops in, and one pulse of halo.
          const q = L.r + 4, rim = C.ring({ x: p.x - q, y: p.y - q, w: 2 * q, h: 2 * q }, { pad: 0, round: q, tone: club.tone, dashed: true }).svg;
          part += C.pop(rim, m, { d: 0.15, dur: 0.5 });
        }
        part += C.pop(tok, first, { d: d + 0.15 + j * 0.12 });
        if (b === ONE && !this._pick && m) {
          const halo = C.pop(C.token(p.x, p.y, v, { r: L.r, tone: club.tone, ring: C.TONE.filled }).svg, m, { d: 0.3, dur: 0.5 });
          part += C.vanish(halo, m, { d: 0.9, dur: 0.4 });
        }
        // The club stays where it is and its copy in a bright halo pulses over it: a tap never blinks a club away.
        if (lit) part += C.pop(C.token(p.x, p.y, v, { r: L.r, tone: club.tone, ring: C.TONE.filled }).svg, m, { d: 0, dur: 0.45 });
        if (b === ONE) this._targets.push({ v, box: C.boxOf([p], L.r) });
      });
      if (b === RINGS || b === ONE) {
        const num = C.label(c.count.x, c.count.y, String(COUNTS[i]), { size: P ? 42 : 50, num: true, tone: club.tone });
        part += C.pop(num, first, { d: d + 0.2 + club.items.length * 0.12 });
      }
      return named(`case-${i}`, part);
    }).join('');
    if (b === JOIN) svg += this._join(F, m, L);
    if (b === SUM) svg += this._sum(F, m, L);
    return { svg };
  }

  _join(F, m, L) {
    const P = F.phone, size = P ? 54 : 60, base = P ? 488 : 350, pitch = P ? 110 : 182;
    const xs = CLUBS.map((_, i) => F.cx + (i - 1) * pitch);
    const nums = CLUBS.map((club, i) => {
      const num = C.label(xs[i], base, String(COUNTS[i]), { size, num: true, tone: club.tone });
      if (!P) return C.fly(num, L.at[i].count, { x: xs[i], y: base }, m, { d: 0.15 + i * 0.25, dur: 0.55, arc: 0 });
      // On a phone the way down crosses the rings' letters: each count leaves its name and comes up in the row.
      const was = L.at[i].count, gone = C.label(was.x, was.y, String(COUNTS[i]), { size: 42, num: true, tone: club.tone });
      return C.vanish(gone, m, { d: 0.15 + i * 0.25, dur: 0.3 }) + C.pop(num, m, { d: 0.35 + i * 0.25 });
    }).join('');
    const marks = xs.slice(1).map((x, i) => C.pop(C.label((x + xs[i]) / 2, base, '?', { size, num: true, tone: 'muted' }), m, { d: 0.85 + i * 0.25 })).join('');
    return nums + marks;
  }

  _sum(F, m, L) {
    const P = F.phone, d = 0.15, size = P ? 80 : 74;
    const cx = P ? F.cx : F.cx - 52, y = P ? 208 : 210;
    const line = C.product(cx, y, COUNTS, {
      f: F, sumOf: true, value: false, size: P ? 42 : 46, tones: CLUBS.map((c) => c.tone), from: L.at.map((a) => ({ x: a.x, y: a.y + L.R + 30 })), d, narr: 'sum', m,
    });
    const right = line.box.x + line.box.w, ex = right + (P ? 20 : 28), base = y + (P ? 42 : 46) * 0.84;
    const eq = C.appear(C.label(ex, base, '=', { size: P ? 34 : 38, tone: 'muted' }), m, { d: 1.2, dur: 0.3 });
    // No running number: the total is drawn once, after the '='.
    const hero = C.hero(P ? F.cx : ex + 66, P ? 262 : 186, TOTAL, { f: F, size });
    const top = P ? 378 : 312, w = P ? 164 : 190, dx = P ? 89 : 108;
    const rules = [['AND', 'm * n', C.TONE.option], ['OR', 'm + n', C.TONE.group]].map(([name, math, tone], i) => C.rule(F.cx + (2 * i - 1) * dx, top, { name, math }, {
      f: F, w, tone, lit: name === 'OR', pop: true, narr: null, d: 1.8 + i * 0.2, m,
    }).svg).join('');
    return line.svg + eq + named('answer', C.pop(hero.svg, m, { d: 1.5, dur: 0.4 })) + named('rule', rules);
  }

  testState() { return { step: this.stepIndex, picked: this._pick ?? null, total: this.stepIndex === SUM ? TOTAL : null }; }
}
