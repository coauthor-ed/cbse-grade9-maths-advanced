/**
 * CanteenBoardScene - blk-l01-s01, the predict setup: the canteen's board and its three rows of dishes.
 * The learner taps one of each and the meal flies into the list; a repeat pulses the card that is there.
 * One state for every beat the host sends. It never counts: no total, no product, no places to fill.
 * Focus id: all. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { withNarrationCues } from 'simulations/base/kit/SimNarration.js';
import * as C from '../shared/CountCast.js';

const ROWS = [
  { name: 'mains', items: ['A', 'B', 'C', 'D', 'E'], tone: C.TONE.option },
  { name: 'drinks', items: ['P', 'Q', 'R', 'S'], tone: C.TONE.group },
  { name: 'sweets', items: ['X', 'Y'], tone: C.TONE.joined },
];
const SHOWN = 4, GAP_Y = 9;
const named = (id, svg) => `<g data-narr="${id}">${svg}</g>`;
/** Cards on show after n meals; from the second, "+ ? more" is one of them. */
const shownOf = (n) => (n < 2 ? n : Math.min(n, SHOWN) + 1);

export class CanteenBoardScene extends withNarrationCues(SvgScene) {
  static WIDTH = C.FRAME.WIDTH;
  static HEIGHT = C.FRAME.HEIGHT;
  static PORTRAIT_WIDTH = C.FRAME.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = C.FRAME.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static CUES = [];
  // One step: a setup host that sends its last beat lands on it too.
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static ARIA_LABEL = 'A canteen board says Over 30 meals. Three rows of lettered dishes: five mains, four drinks and two sweets. Tap one from each row to write a meal in the list.';

  css() { return C.COUNT_CAST_CSS; }

  stageHeight(st) { return C.stageHeight(st); }

  applyCue() {}

  cueReset() {}

  enter() {
    this._picks = ROWS.map(() => null);
    this._meals = [];
    this._event = null;
    this._targets = [];
  }

  pointerDown(p) {
    const i = C.hitAt((this._targets ?? []).map((t) => t.box), p, this._tap);
    if (i >= 0) this._choose(this._targets[i]);
    return false;
  }

  _choose({ row, v }) {
    const picks = this._picks.slice();
    picks[row] = v;
    if (picks.includes(null)) {
      this._picks = picks;
      this._event = { kind: 'pick' };
    } else {
      const key = picks.join(''), old = this._meals.indexOf(key);
      if (old < 0) this._meals.push(key);
      const at = old < 0 ? this._meals.length - 1 : old;
      this._event = { kind: old < 0 ? 'new' : 'again', at, picks };
      this._picks = ROWS.map(() => null);
    }
    C.replay(this);
  }

  paint(st) {
    const F = C.frame(st), m = C.moment(this), P = F.phone, r = P ? 24 : 25;
    const ev = m ? this._event : null;
    if (!this._picks) this.enter();
    this._tap = F.tap;
    this._targets = [];

    const board = C.tag(F.cx, P ? 40 : 30, 'Over 30 meals', { size: P ? 25 : 30, tone: 'label-muted', lit: true });
    const from = [];
    let body = board.svg, words = '', y = P ? 74 : 62;
    ROWS.forEach((R, i) => {
      // Side frame: the words are one column and the trays share an axis, so the two together stand centred.
      const cx = P ? F.cx : 309;
      const items = R.items.map((v) => ({ v, tone: R.tone, lit: this._picks[i] === v }));
      const tray = C.options(cx, y, items, { f: F, r, tap: true, tone: R.tone, title: P ? ' ' : null, narr: R.name });
      body += tray.svg;
      // The words are drawn last (on the phone in the room the blank title keeps), over any flight.
      words += P
        ? C.label(cx, y + 25, R.name, { size: F.small, tone: 'muted' })
        : C.label(138, y + tray.box.h / 2 + 8, R.name, { size: F.label, anchor: 'end', tone: 'muted' });
      tray.boxes.forEach((box, k) => this._targets.push({ box, row: i, v: R.items[k] }));
      if (ev?.picks) from.push(tray.at(ev.picks[i]));
      y += tray.box.h + (P ? 4 : 5);
    });

    const list = this._list(F, m, ev, from, y + (P ? 10 : 5));
    // A meal flies over every token, and only the rows' words stay above it.
    return { svg: named('all', body + list.svg + list.flights + words) };
  }

  _list(F, m, ev, from, top) {
    const r = F.phone ? 14 : 17, size = C.cardSize(ROWS.map((R) => R.items[0]), { r }), gapX = F.phone ? 10 : 16;
    const mid = top + size.h + GAP_Y / 2, n = this._meals.length, shown = shownOf(n);
    // Place i of a list of s: each line of three, and the lines together, stand centred.
    const placeIn = (s) => (i) => {
      const lines = Math.ceil(s / 3), line = Math.floor(i / 3), xs = C.rowXs(F.cx, Math.min(3, s - 3 * line), size.w, gapX);
      return { x: xs[i % 3], y: mid + (line - (lines - 1) / 2) * (size.h + GAP_Y) };
    };
    const at = placeIn(shown), before = placeIn(shownOf(n - 1));
    const grew = ev?.kind === 'new' && shownOf(n - 1) < shown;
    const itemsOf = (key) => [...key].map((v, i) => ({ v, tone: ROWS[i].tone }));
    if (!n) {
      // An empty list is one named blank: never three places, which would give the rule away.
      // It is where the first meal lands.
      const gr = F.phone ? 18 : 22, blank = [ROWS.map((R) => R.items[0])];
      const box = C.cardGrid(F.cx, mid - 1.5 * gr, blank, { f: F, r: gr, ghost: true, ids: false }).svg;
      return { flights: '', svg: box + C.label(F.cx, mid + 7, 'your list', { size: F.small, tone: 'muted' }) };
    }
    let svg = '', flights = '';
    this._meals.slice(0, SHOWN).forEach((key, i) => {
      const p = at(i), hit = ev?.picks && ev.at === i;
      let one = C.card(p.x, p.y, itemsOf(key), { r, lit: !!this._event?.picks && this._event.at === i }).svg;
      // A repeat hops in place: it never blinks out and never shows double.
      if (hit) one = ev.kind === 'new' ? C.pop(one, m, { d: 0.64 }) : C.fly(one, { x: p.x, y: p.y - 14 }, p, m, { d: 0, dur: 0.45, arc: 8 });
      else if (grew) one = C.fly(one, before(i), p, m, { d: 0, dur: 0.4, arc: 0 });
      svg += one;
    });
    if (this._meals.length > 1) {
      const p = at(Math.min(this._meals.length, SHOWN));
      let more = C.more(p.x, p.y - size.h / 2, '?', { f: F }).svg;
      if (ev?.kind === 'new' && ev.at === 1) more = C.pop(more, m, { d: 0.7 });
      else if (grew) more = C.fly(more, before(shown - 2), p, m, { d: 0, dur: 0.4, arc: 0 });
      else if (ev?.picks && ev.at >= SHOWN) more = C.fly(more, { x: p.x, y: p.y - 12 }, p, m, { d: ev.kind === 'new' ? 0.7 : 0, dur: 0.4, arc: 6 });
      svg += more;
    }
    if (ev?.kind === 'new') {
      const p = at(Math.min(ev.at, SHOWN)), x0 = p.x - size.w / 2 + r * 1.5;
      ev.picks.forEach((v, i) => {
        const to = { x: x0 + i * (2 * r + size.gap), y: p.y };
        const tok = C.vanish(C.token(to.x, to.y, v, { r, tone: ROWS[i].tone }).svg, m, { d: 0.76, dur: 0.2 });
        // Down through the trays first, then across below them: no row's word is on the way at the side frame.
        const d = i * 0.06, across = C.fly(tok, { x: from[i].x, y: 0 }, { x: to.x, y: 0 }, m, { d: d + 0.32, dur: 0.28, arc: 0 });
        flights += C.fly(across, { x: 0, y: from[i].y }, { x: 0, y: to.y }, m, { d, dur: 0.34, arc: 0 });
      });
    }
    return { svg, flights };
  }

  testState() { return { step: this.stepIndex, picked: (this._picks ?? []).filter(Boolean).length, listed: this._meals?.length ?? 0 }; }
}
