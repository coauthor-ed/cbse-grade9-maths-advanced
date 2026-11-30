/**
 * ThreeQuestionsScene - blk-l05-s04: five friends, a scooter ride, three questions before the count.
 *   0 the route asks one question at a time; each answer lands on its branch; the path ends at nPr
 *   1 the route fades, its nPr end stays as the name; two slots fill from the tray, counts 5 and 4; 5 x 4 = 20;
 *     the slot counts then dim to 0.38 (factors once)
 *   2 the four rides with A driving land as cards, then + 16 more; 5 drivers x 4 = 20
 * Focus ids: q-1, q-2, q-3, slot-0, slot-1, answer, list, more. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import * as C from '../shared/CountCast.js';

const FIVE = ['A', 'B', 'C', 'D', 'E'], N = FIVE.length, R = 2;
const MAP = [0, 1, 2].map((idx) => [{ idx, dwellMs: null }]);
const MUL = String.fromCharCode(0xd7);
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;
// The answer each question gets, in the words of the slide.
const ANSWERS = ['yes', 'no', `${R} of ${N}`];

export class ThreeQuestionsScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Five friends A to E share a scooter ride. Three questions: order matters, no repeats, some of them. Then two seats filled 5 times 4 is 20, and the rides with A driving. Tap to play the step again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    const draw = [this._route, this._count, this._list][this.stepIndex];
    // Lay out once to measure, then centre the figure in the stage.
    const h = draw.call(this, F, null, 0).h;
    return { svg: draw.call(this, F, m, Math.max(0, (F.H - h) / 2)).svg };
  }

  _tray(F, y, out, o = {}) {
    return C.options(F.cx, y, FIVE.map((v) => ({ v, out: out.includes(v) })), { f: F, r: F.phone ? 21 : 22, cols: N, ...o });
  }

  // The route geometry the cast draws (questions()), so the answers can land on the branch words.
  _geo(F) {
    const W = Math.min(F.W, 470), size = F.small, h = size * 2.3, dy = h + 44;
    const qw = Math.max(textWidth('Does order matter?', size) + 28, W * 0.42), qx = F.cx - W / 2 + qw / 2 + 2;
    return { W, size, h, dy, qx, qw };
  }

  _routeAt(F, y, m) {
    // The phone spacing on both frames: the answer tags need the room between the questions.
    const g = this._geo(F), route = C.questions(F.cx, y, { f: { ...F, phone: true }, fresh: true, path: 'P', m });
    let svg = route.svg;
    ANSWERS.forEach((a, i) => {
      const cy = y + g.h / 2 + i * g.dy, last = i === 2;
      // The third lands just after the cast's own word some, on its branch.
      const w = textWidth(a, g.size) + g.size * 1.2, x = g.qx + (last ? 20 + textWidth('some', g.size) + 10 : 8) + w / 2;
      const ty = last ? cy + g.dy - g.size * 1.25 : cy + g.dy / 2;
      const tg = C.tag(x, ty, a, { size: g.size, tone: C.TONE.group, lit: true }).svg;
      svg += C.pop(tg, m, { d: 0.15 + i * 0.65 + 0.6 });
    });
    return { svg, box: route.box };
  }

  _route(F, m, y0) {
    const P = F.phone, tray = this._tray(F, y0, []);
    const r = this._routeAt(F, tray.box.y + tray.box.h + (P ? 26 : 18), m);
    return { svg: tray.svg + r.svg, h: r.box.y + r.box.h - y0 };
  }

  _count(F, m, y0) {
    const P = F.phone, picked = FIVE.slice(0, R), cx = F.cx;
    const tray = this._tray(F, y0, picked);
    // The route fades; its nPr end flies down to name the count at the head of the line.
    const g = this._geo(F), ry = tray.box.y + tray.box.h + (P ? 26 : 18);
    const ew = Math.min(112, g.W - g.qw - 46), endAt = { x: F.cx + g.W / 2 - ew / 2 - 2, y: ry + g.h / 2 + 3 * g.dy };
    const fade = m ? C.vanish(C.questions(F.cx, ry, { f: { ...F, phone: true }, path: 'P' }).svg, m, { d: 0, dur: 0.45 }) : '';
    const counts = C.fallingFrom(N, R), total = C.times(counts);
    const sy = tray.box.y + tray.box.h + (P ? 36 : 30), so = { f: F, size: P ? 78 : 86, gap: P ? 64 : 84 };
    const slots = C.slots(cx, sy, picked.map((v, i) => ({
      v, count: counts[i], was: i ? counts.slice(0, i) : undefined,
    })), { ...so, from: picked.map((v) => tray.at(v)), m, d: 0.55 });
    // The seat words sit below the path of the dropping count, so it never passes over them.
    const seats = ['drives', 'behind'].map((s, i) => C.tag(slots.pts[i].x, slots.box.y + slots.box.h + F.text * 1.9, s, { size: F.text, tone: C.TONE.group }).svg).join('');
    const ms = P ? 34 : 40, hs = P ? 60 : 68, eqw = ms * 1.3, ly = slots.box.y + slots.box.h + F.text * 2.85 + (P ? 34 : 26);
    const base = ly + hs * 0.84;
    const sym = C.formula(0, 0, `P(${N},${R})`, { size: ms }), pw = C.product(0, 0, counts, { f: F, size: ms, value: false }).box.w;
    const hw = textWidth(String(total), hs), x0 = cx - (sym.w + eqw + pw + eqw + hw) / 2;
    const name = C.formula(x0 + sym.w / 2, base, `P(${N},${R})`, { size: ms, tone: 'accent' });
    const eq = (x) => C.label(x + eqw / 2, base, '=', { size: ms, tone: 'muted' });
    const flown = C.fly(name.svg, endAt, name.pt, m, { d: 0.1, dur: 0.55 });
    const px = x0 + sym.w + eqw + pw / 2;
    const prod = C.product(px, base - ms * 0.84, counts, { f: F, size: ms, value: false, from: slots.countPts, m, d: slots.landed + 0.2, narr: null });
    const at = slots.landed + 0.2 + 0.25 + 0.5;
    const hero = C.hero(px + pw / 2 + eqw + hw / 2, base - hs * 0.84, total, { f: F, size: hs });
    const line = flown + C.appear(eq(x0 + sym.w), m, { d: 0.6 }) + C.appear(prod.svg, m, { d: slots.landed + 0.1, dur: 0.2 })
      + C.appear(eq(px + pw / 2) + hero.svg, m, { d: at });
    // Factors once: when the product lands the slot counts dim to 0.38 (a dim copy under full wells and tokens).
    const withCounts = C.slots(cx, sy, picked.map((v, i) => ({ v, count: counts[i] })), so);
    const bare = C.slots(cx, sy, picked.map((v) => ({ v })), so);
    const rest = C.appear(C.dimTo(withCounts.svg, m, { d: at }) + bare.svg, m, { d: at, dur: 0.05 });
    const live = C.vanish(slots.svg, m, { d: at, dur: 0.05 }) + rest;
    return { svg: tray.svg + fade + live + C.appear(seats, m, { d: 0.3 }) + line, h: hero.box.y + hero.box.h - y0 };
  }

  _list(F, m, y0) {
    const P = F.phone, cx = F.cx, total = C.nPr(N, R), driver = FIVE[0];
    const tray = C.options(F.cx, y0, FIVE.map((v) => ({ v, lit: v === driver })), { f: F, r: F.phone ? 21 : 22, cols: N });
    const rides = FIVE.slice(1).map((v) => [driver, v]);
    const grid = C.cardGrid(cx, tray.box.y + tray.box.h + (P ? 26 : 22), rides, {
      f: F, r: P ? 22 : 21, cols: P ? 2 : 4, gap: P ? 18 : 16, land: true, m, narr: 'list',
    });
    const more = C.more(cx, grid.box.y + grid.box.h + (P ? 18 : 16), total - rides.length, { f: F });
    const ly = more.box.y + more.box.h + (P ? 30 : 26);
    const line = `${N} drivers ${MUL} ${N - 1} =`, ts = F.text, hs = P ? 64 : 72;
    const lw = textWidth(line, ts), hw = textWidth(String(total), hs), gap = 14, x0 = cx - (lw + gap + hw) / 2;
    const text = C.label(x0, ly + hs * 0.84, line, { size: ts, anchor: 'start' });
    const hero = C.hero(x0 + lw + gap + hw / 2, ly, total, { f: F, size: hs, narr: 'answer' });
    const tail = C.appear(text, m, { d: 1.15 }) + hero.svg;
    return { svg: tray.svg + grid.svg + C.pop(more.svg, m, { d: 0.95 }) + tail, h: hero.box.y + hero.box.h - y0 };
  }

  testState() { return { step: this.stepIndex, total: C.nPr(N, R) }; }
}
