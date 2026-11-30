/**
 * SurveyDetectiveGameScene - the L05 survey mini-game (blk-l05-s06, mini-game@1).
 *
 * Three rounds of a three-ring Venn in a box U. Each round prints a card of totals (the survey's
 * group sizes, its pair overlaps, sometimes the all-three count and the "none" group) and offers a
 * tray holding exactly as many number chips as there are rooms. Every pair total on the card counts
 * the people who chose all three, so the number printed for a pair is NOT the number for the
 * pair-only room: the learner has to take the middle out of each pair before a single region is right.
 * Check tests every printed total at once and lights the rooms that sit in a wrong one.
 *
 * The board is a withChallenge(SvgScene): the scene owns the rounds and the deal, and
 * `checkObjective()` returns null until all three rounds have been won, then `{ ok: true }`.
 * Rings, regions and drop hit-tests come from kit SimVenn (`vennSpec`/`regionOf`/`vennSvg`), and
 * the chips are placed with `simPick` (drag, tap-tap, keyboard) with `targetAt` decided by
 * `regionOf`; each room's bin sits on the kit's own region anchor.
 *
 * Tie level L2: the win condition IS the rule the lesson teaches (centre-out subtraction), not a
 * count of clicks. No timer, unlimited retries, no penalty.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, vennSvg, ringTone, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { simPick } from 'simulations/base/kit/SimPick.js';
import { noteLineHtml } from 'simulations/base/kit/SimLookDom.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { esc } from 'simulations/base/SimUi.js';

// The eight rooms, in a fixed reading order. Room ids are the spec masks with an 'm' prefix.
const ROOMS = [
  { id: 'm1', mask: 1, tag: 'A only' },
  { id: 'm2', mask: 2, tag: 'B only' },
  { id: 'm4', mask: 4, tag: 'C only' },
  { id: 'm3', mask: 3, tag: 'A and B' },
  { id: 'm6', mask: 6, tag: 'B and C' },
  { id: 'm5', mask: 5, tag: 'A and C' },
  { id: 'm7', mask: 7, tag: 'all three' },
  { id: 'm0', mask: 0, tag: 'none' },
];

// Which rooms a printed total is the sum of.
const PARTS = {
  total: ROOMS.map((r) => r.id),
  A: ['m1', 'm3', 'm5', 'm7'], B: ['m2', 'm3', 'm6', 'm7'], C: ['m4', 'm5', 'm6', 'm7'],
  AB: ['m3', 'm7'], BC: ['m6', 'm7'], AC: ['m5', 'm7'], ABC: ['m7'],
  two: ['m3', 'm5', 'm6'], none: ['m0'],
};

// The three rounds. rooms[roomId] is the room's own count; marks are [part, card label, printed].
const ROUNDS = [
  {
    groups: { A: 'A cricket', B: 'B chess', C: 'C drama' },
    rooms: { m1: 35, m2: 10, m4: 25, m3: 15, m6: 5, m5: 10, m7: 20, m0: 30 },
    marks: [
      ['total', 'all students', 150],
      ['A', 'cricket', 80], ['B', 'chess', 50], ['C', 'drama', 60],
      ['AB', 'cricket and chess', 35], ['BC', 'chess and drama', 25], ['AC', 'cricket and drama', 30],
      ['ABC', 'all three', 20], ['none', 'chose none', 30],
    ],
  },
  {
    groups: { A: 'A shampoo', B: 'B shampoo', C: 'C shampoo' },
    rooms: { m1: 315, m2: 170, m4: 125, m3: 20, m6: 10, m5: 15, m7: 50, m0: 295 },
    marks: [
      ['total', 'all users', 1000],
      ['A', 'shampoo A (40%)', 400], ['B', 'shampoo B (25%)', 250], ['C', 'shampoo C (20%)', 200],
      ['AB', 'A and B', 70], ['BC', 'B and C', 60], ['AC', 'A and C', 65],
      ['ABC', 'all three', 50],
    ],
  },
  {
    groups: { A: 'A cricket', B: 'B chess', C: 'C art' },
    rooms: { m1: 25, m2: 5, m4: 10, m3: 10, m6: 5, m5: 0, m7: 20, m0: 15 },
    marks: [
      ['total', 'all students', 90],
      ['A', 'cricket', 55], ['B', 'chess', 40], ['C', 'art', 35],
      ['AB', 'cricket and chess', 30], ['BC', 'chess and art', 25], ['AC', 'cricket and art', 20],
      ['two', 'exactly two', 15],
    ],
  },
];

const NOTE = 'The rings are not to scale. The tray holds one chip per region, not per total.';

const CSS = `
.sd-room { position: absolute; left: 0; top: 0; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; padding: 3px; border-radius: var(--sim-radius-md); }
.sd-room.sim-pick--over { outline: 3px dashed var(--sim-accent); outline-offset: -3px; }
.sd-tag { font: 700 var(--sim-text-sm)/1.1 var(--sim-font); color: var(--sim-label); white-space: nowrap; background: var(--sim-bg-surface); border-radius: 6px; padding: 0 4px; }
.sd-num { box-sizing: border-box; min-width: 34px; height: 28px; display: inline-flex; align-items: center; justify-content: center; padding: 0 6px; font: 800 var(--sim-text-sm)/1 var(--sim-font); color: var(--sim-label); background: var(--sim-bg-surface); border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-md); box-shadow: 0 2px 0 var(--sim-stroke); }
.sd-num--here { pointer-events: none; border-color: var(--sim-accent); }
.sd-slot { width: 34px; height: 28px; background: var(--sim-bg-surface); border: 2px dashed var(--sim-stroke); border-radius: var(--sim-radius-md); }
.sd-room[data-bad] .sd-num, .sd-room[data-bad] .sd-slot { border-color: var(--sim-bad); box-shadow: 0 0 0 3px color-mix(in oklab, var(--sim-bad) 32%, transparent); }
.sd-tray { position: absolute; left: 0; top: 0; box-sizing: border-box; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; align-content: center; justify-content: center; padding: 8px; border-radius: var(--sim-radius-lg); background: color-mix(in oklab, var(--sim-stroke) 30%, var(--sim-bg-surface)); border: 2px dashed var(--sim-track); }
.sd-tray.sim-pick--over { border-color: var(--sim-accent); border-style: solid; }
.sd-btn { font: 800 var(--sim-text-sm)/1 var(--sim-font); color: var(--sim-label); background: var(--sim-bg-surface); border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-pill); padding: 6px 14px; cursor: pointer; box-shadow: 0 3px 0 var(--sim-stroke); }
.sd-tray .sd-num { min-width: 48px; height: 44px; font-size: var(--sim-text-lg); }
.sd-btn { min-height: 44px; }
.sd-btn:hover { background: var(--sim-bg-deep); }
.sd-btn:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
`;

export class SurveyDetectiveGameScene extends withChallenge(SvgScene) {
  static WIDTH = 680;
  static HEIGHT = 540;          // the head row + the 498 px stage + the note line (sim-layout: 676)
  static PORTRAIT_WIDTH = 320;
  static PORTRAIT_HEIGHT = 856; // the head row wraps into one column (sim-layout: 848)
  static ARIA_LABEL =
    'A survey game: three overlapping rings A, B and C in a box U cut it into eight regions. Each round ' +
    'prints a card of totals and offers a tray of number chips; drag each number into the region it ' +
    'belongs to, then press Check round. Every pair total counts the people in all three rings, so the ' +
    'middle has to come out of each pair before a single region is right. Three rounds, unlimited retries.';
  static CONTROLS = [];
  static OBJECTIVE = {
    prompt: { en: 'Fill all eight regions in each round so that every total on the card is true at once.' },
  };
  static SCORING = {};

  constructor(container, config) {
    super(container, config);
    this._round = 0;
    this._won = ROUNDS.map(() => false);
    this._chips = [];
    this._where = {};        // chip id -> room id
    this._bad = new Set();   // rooms flagged by the last Check
    this._msg = '';
    this._checked = false;
    this._dropGuard = false;
    this._dealt = false;
  }

  css() { return VENN_CSS + CSS; }

  stageHeight(st) {
    const V = this.spec(st), tray = this.trayRect(st, V);
    if (!st.portrait) return V.box.y + V.box.h + 12;
    return Math.round(V.box.y + V.box.h + 8 + tray.h + 10);
  }

  async setup() {
    await super.setup();
    this.pick = simPick(this.root, {
      items: '[data-item]', targets: '[data-bin]', settle: 'spring',
      targetAt: (pt) => this.regionAt(pt),
      canDrop: (item, bin) => this._canDrop(item, bin),
      onDrop: (item, bin) => this._dropped(item, bin),
    });
    this._onClick = (e) => this._clicked(e);
    this.root.addEventListener('click', this._onClick);
  }

  destroy() {
    if (this._onClick) this.root?.removeEventListener('click', this._onClick);
    this.pick?.destroy?.();
    this.pick = null;
    super.destroy();
  }

  busy() { return super.busy() || !!this.pick?.settling; }

  enter() {
    if (this._dealt) return;
    this._dealt = true;
    this._deal();
  }

  resetChallenge() {
    super.resetChallenge();
    this._round = 0;
    this._won = ROUNDS.map(() => false);
    this._deal();
  }

  /* ---- the deal (the scene owns the rounds; withChallenge has none) ---- */

  /** Tray order is the round's room values descending, so the order itself gives nothing away. */
  _deal() {
    const r = ROUNDS[this._round];
    const vals = ROOMS.map((room) => r.rooms[room.id]).sort((a, b) => b - a);
    this._chips = vals.map((val, i) => ({ id: `i${i}`, val }));
    this._where = {};
    this._resetVerdict();
    this.repaint();
  }

  _resetVerdict() {
    this._bad = new Set();
    this._msg = '';
    this._checked = false;
  }

  /* ---- input ---- */

  /** Client point -> stage px -> room id ('m3'), 'tray', null (off the box) or undefined (no maths). */
  regionAt(pt) {
    const svg = this.sv?.wrap?.querySelector('.sv-main');
    const m = svg?.getScreenCTM?.();
    if (!m || typeof DOMPoint !== 'function') return undefined;
    const p = new DOMPoint(pt.clientX, pt.clientY).matrixTransform(m.inverse());
    const V = this.spec(this.sv);
    const tray = this.trayRect(this.sv, V);
    if (p.x >= tray.x && p.x <= tray.x + tray.w && p.y >= tray.y && p.y <= tray.y + tray.h) return 'tray';
    const mask = V.regionOf(p);
    return mask == null ? null : `m${mask}`;
  }

  _canDrop(item, bin) {
    const cur = this._where[item];
    if (this._won[this._round]) return bin === cur;
    if (bin === 'tray' || bin === cur) return true;
    return !Object.values(this._where).includes(bin);   // a room holds one chip
  }

  _dropped(item, bin) {
    if (this._won[this._round]) return;
    const cur = this._where[item];
    if (bin === 'tray' || bin === cur) delete this._where[item];
    else this._where[item] = bin;
    this._resetVerdict();
    this._dropGuard = true;
    setTimeout(() => { this._dropGuard = false; }, 0);
    this.repaint();
  }

  /** Check, and one-tap emptying of a room: a placed chip is pointer-events:none, its bin takes the tap. */
  _clicked(e) {
    const t = e.target;
    if (t?.closest?.('[data-check]')) { this._check(); return; }
    if (this.pick?.selected || this._dropGuard || this._won[this._round]) return;
    const bin = t?.closest?.('[data-bin]');
    if (!bin || bin.dataset.bin === 'tray') return;
    const id = Object.keys(this._where).find((k) => this._where[k] === bin.dataset.bin);
    if (!id) return;
    delete this._where[id];
    this._resetVerdict();
    this.repaint();
  }

  /* ---- the check ---- */

  _roomValue(roomId) {
    for (const c of this._chips) if (this._where[c.id] === roomId) return c.val;
    return 0;
  }

  _markValues() {
    const out = {};
    for (const key of Object.keys(PARTS)) out[key] = PARTS[key].reduce((s, id) => s + this._roomValue(id), 0);
    return out;
  }

  _check() {
    if (this._won[this._round]) {                       // the button now reads Next round
      if (this._round < ROUNDS.length - 1) { this._round += 1; this._deal(); }
      return;
    }
    const vals = this._markValues();
    const bad = new Set();
    let all = true, shortOfTotal = false;
    for (const [part, , target] of ROUNDS[this._round].marks) {
      if (vals[part] === target) continue;
      all = false;
      if (part === 'total') { shortOfTotal = true; continue; }   // spans all eight rooms: flag none
      for (const id of PARTS[part]) bad.add(id);
    }
    this._checked = true;
    if (all) {
      this._won[this._round] = true;
      this._bad = new Set();
      const last = this._round === ROUNDS.length - 1;
      this._msg = last ? 'all three rounds solved' : `round ${this._round + 1} solved`;
      this.repaint();
      this.celebrate();
      if (last) this.requestCheck?.();
      return;
    }
    this._bad = bad;
    this._msg = bad.size
      ? `${bad.size} ${bad.size === 1 ? 'region does' : 'regions do'} not fit the card`
      : (shortOfTotal ? 'a chip is still in the tray' : 'the card does not add up yet');
    this.repaint();
  }

  /* ---- layout ---- */

  spec(st) {
    const key = `${st.W}|${st.portrait}|${this._round}`;
    if (this._vk === key) return this._v;
    const bw = st.portrait ? st.W - 24 : Math.min(450, st.W - 190);
    const bh = st.portrait ? 430 : 360;
    this._v = vennSpec({
      box: { x: st.portrait ? Math.round((st.W - bw) / 2) : 8, y: 8, w: Math.round(bw), h: bh, rx: 16 },
      rings: Object.keys(ROUNDS[this._round].groups).map((id) => ({ id, label: ROUNDS[this._round].groups[id] })),
      overlap: 0.46, pad: 20, labelRoom: 26,
    });
    this._vk = key;
    return this._v;
  }

  trayRect(st, V) {
    if (!st.portrait) { const x = V.box.x + V.box.w + 10; return { x, y: V.box.y, w: st.W - x - 8, h: V.box.h }; }
    const perRow = Math.max(1, Math.floor((st.W - 40) / 58));
    const rows = Math.max(1, Math.ceil(this._chips.length / perRow));
    const h = rows * 50 + (rows - 1) * 8 + 16;
    return { x: 8, y: V.box.y + V.box.h + 8, w: st.W - 16, h };
  }

  /* ---- paint ---- */

  _roomHtml(V, room) {
    const reg = V.region(room.mask);
    if (!reg) return '';
    const id = Object.keys(this._where).find((k) => this._where[k] === room.id);
    const val = id ? this._chips.find((c) => c.id === id).val : null;
    const inner = `<span class="sd-tag">${esc(room.tag)}</span>`
      + (val != null
        ? `<span class="sd-num sd-num--here" data-item="${id}" data-val="${val}" aria-label="${val}, ${esc(room.tag)}">${val}</span>`
        : '<span class="sd-slot" aria-hidden="true"></span>');
    const bad = this._bad.has(room.id) ? ' data-bad' : '';
    const a = reg.anchor;
    return `<div class="sd-room sv-hit" data-bin="${room.id}"${bad} aria-label="${esc(room.tag)}" `
      + `style="left:${a.x.toFixed(1)}px;top:${a.y.toFixed(1)}px;transform:translate(-50%,-50%)">${inner}</div>`;
  }

  _trayHtml() {
    return this._chips.filter((c) => !Object.prototype.hasOwnProperty.call(this._where, c.id))
      .map((c) => `<span class="sd-num" data-item="${c.id}" data-val="${c.val}" aria-label="${c.val}" tabindex="0">${c.val}</span>`)
      .join('');
  }

  _headHtml() {
    const r = ROUNDS[this._round], vals = this._markValues();
    let h = chip(`Round ${this._round + 1} of 3`, 0, 0, { static: true, tone: 'plain' });
    for (const [part, label, target] of r.marks) {
      const tone = this._checked ? (vals[part] === target ? 'good' : 'bad') : 'plain';
      h += chip(`${label} ${target}`, 0, 0, { static: true, size: 'sm', tone, cls: 'sd-mark' });
    }
    h += `<button class="sd-btn" data-check type="button">${this._won[this._round] ? 'Next round' : 'Check round'}</button>`;
    if (this._msg) h += chip(this._msg, 0, 0, { static: true, size: 'sm', tone: this._won[this._round] ? 'good' : 'gold' });
    h += noteLineHtml([{ text: NOTE }]);
    return h;
  }

  paint(st) {
    const V = this.spec(st);
    const out = vennSvg(V, { boxLabel: 'U', labels: false });
    let over = out.over;
    // The ring legend on the box's top strip: the kit's on-ring chips collide with the room bins here.
    // In portrait the box is narrow, so the first chip starts further right: at 0.2 it sat on the
    // box's "U" badge (shoot: overlap "U" x "A cricket").
    const lx = st.portrait ? 0.30 : 0.20, ld = st.portrait ? 0.25 : 0.30;
    V.rings.forEach((ring, i) => {
      over += chip(ring.label, V.box.x + V.box.w * (lx + i * ld), V.box.y + 17, { tone: ringTone(V, {}, i), size: 'sm' });
    });
    for (const room of ROOMS) over += this._roomHtml(V, room);
    const tray = this.trayRect(st, V);
    over += `<div class="sd-tray sv-hit" data-bin="tray" aria-label="Number chips still to place" `
      + `style="left:${tray.x}px;top:${tray.y}px;width:${tray.w}px;height:${tray.h}px">${this._trayHtml()}</div>`;
    return { svg: out.svg, over, head: this._headHtml(), floor: st.H - 6 };
  }

  /* ---- the hand-over state the Tests rows read ---- */

  testState() {
    const placed = {};
    for (const room of ROOMS) placed[room.id] = this._roomValue(room.id);
    return {
      stage: this.stepIndex,
      round: this._round,
      won: [...this._won],
      where: { ...this._where },
      placed,
      tray: this._chips.filter((c) => !Object.prototype.hasOwnProperty.call(this._where, c.id)).map((c) => c.id),
      marks: this._markValues(),
      bad: [...this._bad],
      msg: this._msg,
      checked: this._checked,
      solved: this.checkObjective()?.ok === true,
      cardText: ROUNDS[this._round].marks.map(([p, , t]) => t).join(','),
      roomValues: ROOMS.map((room) => this._roomValue(room.id)).join(','),
      emptyRooms: ROOMS.filter((room) => this._roomValue(room.id) === 0 && !Object.values(this._where).includes(room.id)).length,
    };
  }

  checkObjective() {
    if (!this._won.every(Boolean)) return null;
    return { ok: true };
  }
}
