/**
 * PostsCloseScene - blk-l05-s07 (close): the club's three posts, then the posts gone.
 *   0 three members fly from the club of 12 into three places under the post tags; 12 x 11 x 10 = 1,320, small;
 *     then the three post tags fall away and the members stay
 * Focus ids: cards, posts. Nothing here answers Lesson 6: no division, no pile, no second count.
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import * as C from '../shared/CountCast.js';

const CLUB = 'ABCDEFGHIJKL'.split(''), N = CLUB.length, POSTS = ['President', 'Vice-President', 'Secretary'], R = POSTS.length;
const MAP = [[{ idx: 0, dwellMs: null }]];
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;

export class PostsCloseScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 1: MAP };
  static ARIA_LABEL = 'A club of 12 members. Three of them fill the posts President, Vice-President and Secretary: 12 times 11 times 10 is 1320 ways. Then the post tags fall away and the three members stay. Tap to play it again.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  pointerDown() { C.replay(this); return false; }

  paint(st) {
    const F = C.frame(st), m = C.moment(this);
    const h = this._posts(F, null, 0).h;
    return { svg: this._posts(F, m, Math.max(0, (F.H - h) / 2)).svg };
  }

  _posts(F, m, y0) {
    const P = F.phone, cx = F.cx, picked = CLUB.slice(0, R);
    const club = C.options(cx, y0, CLUB.map((v) => ({ v, out: picked.includes(v) })), { f: F, r: P ? 19 : 18, cols: P ? 6 : 12 });
    const size = P ? 74 : 92, gap = P ? 60 : 62, xs = C.rowXs(cx, R, size, gap);
    // The post tags, as large as fits their column, with a slim pad so no two meet.
    const pitch = size + gap, pad = 0.6, longest = Math.max(...POSTS.map((p) => textWidth(p, 1)));
    const ts = Math.max(17, Math.min(F.label, (pitch - 10) / (longest + pad)));
    const th = ts * 1.7, tagY = club.box.y + club.box.h + (P ? 30 : 26) + th / 2;
    // The members land first; the tags then pop above them, so no token flies through a word.
    const tagD = 0.95, fallD = 2.0;
    const tags = POSTS.map((p, i) => {
      const tg = C.tag(xs[i], tagY, p, { size: ts, w: textWidth(p, ts) + ts * pad, tone: C.TONE.group, lit: true }).svg;
      // They fall straight down and fade far back: no tilt, so no tag lands over another.
      return C.fallAway(C.pop(tg, m, { d: tagD + i * 0.08 }), m, { d: fallD + i * 0.1, drop: 24, rot: 0, keep: 0.2 });
    }).join('');
    const counts = C.fallingFrom(N, R), total = C.times(counts);
    const spec = picked.map((v, i) => ({ v, count: counts[i], was: i ? counts.slice(0, i) : undefined }));
    const so = { f: F, size, gap, from: picked.map((v) => club.at(v)), m, d: 0.15, lag: 0.15 };
    // Factors once: the counts dim once the line below has taken them. The counted copy lies under the members
    // drawn without counts, which cover all of it but the counts.
    const slots = C.slots(cx, tagY + th / 2 + (P ? 40 : 38), spec.map((s) => ({ ...s, narr: '' })), so);
    const members = C.slots(cx, tagY + th / 2 + (P ? 40 : 38), spec.map(({ count, was, ...s }) => s), so);
    // A small line; the total arrives with its "=", never as a running number.
    const ms = P ? 24 : 26, big = P ? 30 : 32, eqw = ms * 1.3, top = slots.box.y + slots.box.h + (P ? 20 : 14), base = top + big * 0.84;
    const pw = C.product(0, 0, counts, { f: F, size: ms, value: false }).box.w, tw = textWidth(C.fmtIN(total), big);
    const x0 = cx - (pw + eqw + tw) / 2;
    const prod = C.product(x0 + pw / 2, base - ms * 0.84, counts, { f: F, size: ms, value: false, from: slots.countPts, m, d: 1.05, narr: null });
    const sum = C.label(x0 + pw + eqw / 2, base, '=', { size: ms, tone: 'muted' }) + C.label(x0 + pw + eqw + tw / 2, base, C.fmtIN(total), { size: big, num: true });
    const line = { svg: prod.svg + C.appear(sum, m, { d: 1.7 }), box: { y: top, h: big * 1.1 } };
    const svg = club.svg + named('posts', tags) + named('cards', C.dimTo(slots.svg, m, { d: 2.05, dur: 0.35 }) + members.svg + line.svg);
    return { svg, h: line.box.y + line.box.h - y0 };
  }

  testState() { return { step: this.stepIndex, ways: C.nPr(N, R) }; }
}
