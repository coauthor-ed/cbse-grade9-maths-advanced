/**
 * OverlapLimitsGameScene - the L04 challenge game on the shared SlideCirclesBase frame:
 * three rounds, two locks each. In every round the learner slides ring B to the smallest
 * overlap the round's totals allow and locks it, then to the largest and locks that.
 *   Round 1: n(U) 200, Maths mock 130, Science mock 120 - walls 50 and 120
 *   Round 2: n(U) 400, Maths mock 340, Science mock 300 - walls 240 and 300
 *   Round 3: n(U) 100, Maths mock 85, Science mock 75, neither at least 10 - limits 70 and 75
 * The smallest end comes from the box (the rings must fit inside it, less any fixed neither); the
 * largest is the smaller ring. Dragging hard finds neither, so the two constraints
 * have to be read off the round card - that is the win condition (tie level L3).
 * Nothing on screen ever prints a round's answer: a lock card shows only what the learner
 * locked, and its four regions.
 *
 * Base chain: extends SvgScene, via ./SlideCirclesBase.js
 */
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { chip, cardHtml } from 'simulations/base/kit/SimSvg.js';
import { vennSpec } from 'simulations/base/kit/SimVenn.js';
import { SlideCirclesBase } from './SlideCirclesBase.js';

const ROUNDS = [
  { u: 200, a: 130, b: 120 },
  { u: 400, a: 340, b: 300 },
  { u: 100, a: 85, b: 75, neither: 10 },   // at least 10 outside: 90 places in the rings, so 70 and 75
];
const L_U = 'n(U)', L_A = 'Maths mock', L_B = 'Science mock', L_OUT = 'neither';
const ENDS = ['smallest', 'largest'];
// The four region counts, in the order the lock cards list them. This is a LEGEND for the whole
// scene - the same four numbers sit on the four regions of the picture - so it is printed ONCE
// in the head row. Inside a 275 px card the long label wrapped and pushed the card over the
// next one, so the card now carries the numbers and a short label.
const REGION_KEY = 'order: Maths only / both / Science only / neither';
// Vertical pitch of the two lock cards in the reading column (card height + a clear gap).
const CARD_GAP = 102;

export class OverlapLimitsGameScene extends withChallenge(SlideCirclesBase) {
  static HEIGHT = 518;
  // The portrait head row carries the round, the three totals and the region key, and the
  // key chip wraps to two lines in the narrow portrait column: budget for that.
  static PORTRAIT_HEIGHT = 734;
  static ARIA_LABEL = 'Three-round game on two rings in a box: slide the right ring to the smallest and the largest overlap the round card allows and lock both ends in every round.';
  static OBJECTIVE = { prompt: { en: 'Lock the smallest and the largest overlap the round allows, in all three rounds.' } };
  static SCORING = { mode: 'accuracy', tolerance: 0.02, maxAttempts: Infinity };
  static CONTROLS = [];
  static PORTRAIT_WIDTH = 320;

  async setup() {
    this._deal(0);
    await super.setup();
    const row = document.createElement('div');
    row.className = 'ol-row';
    row.innerHTML = '<button type="button" class="ol-btn" data-k="lockSmall">Lock smallest</button><button type="button" class="ol-btn" data-k="lockLarge">Lock largest</button>';
    row.addEventListener('click', (e) => { const b = e.target.closest?.('[data-k]'); if (b) this.onControlChange(b.dataset.k); });
    this.root.appendChild(row);
  }

  css() {
    return super.css() + `.ol-row { display: flex; justify-content: center; gap: var(--sim-space-2); margin-top: var(--sim-space-2); }
.ol-btn { min-height: 46px; padding: 6px 16px; font: 800 var(--sim-text-md)/1 var(--sim-font); color: var(--sim-label); background: var(--sim-bg-surface); border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-pill); box-shadow: 0 3px 0 var(--sim-stroke); cursor: pointer; }
.ol-btn:active { transform: translateY(3px); box-shadow: none; }`;
  }

  // ---------- rounds ------------------------------------------------------

  // `fresh` wipes every round (a new game); otherwise only the round being dealt is
  // cleared, so the rounds already won keep their records and checkObjective() can
  // still see all six locks.
  _deal(i, fresh = false) {
    const r = ROUNDS[i];
    this._round = i;
    if (fresh || !this._locks) {
      this._locks = [[null, null], [null, null], [null, null]];
      this._won = [false, false, false];
    }
    this._locks[i] = [null, null];
    this._won[i] = false;
    this._msg = '';
    this._wait = false;
    this.setRings({
      boxU: r.u,
      aLabel: L_A,
      bLabel: L_B,
      aCount: r.a,
      bCount: r.b ?? null,
      labels: 'numeric',
      dots: false,
    });
    const s = this._s;
    if (r.neither) { s.minY = r.a + r.b - (r.u - r.neither); this._fk = null; }
    this.slideB(Math.round((s.minY + s.maxY) / 2));
  }

  _lock(k) {
    const s = this._s, y = s.y;
    const ok = y === (k === 0 ? s.minY : s.maxY);
    this._locks[this._round][k] = { y, tags: this.regionTags(), ok };
    if (this._locks[this._round].every((l) => l && l.ok)) {
      this._won[this._round] = true;
      this._msg = 'both ends locked';
      this._wait = true;
      const last = this._won.every(Boolean);
      if (last) this.celebrate?.();
      this.after(1.5, () => {
        if (last) this.requestCheck?.();
        else this._deal(this._round + 1);
        this.requestUiUpdate?.();
      });
    } else {
      this._msg = ok ? `${ENDS[k]} locked` : 'not yet';
    }
    this.repaint();
  }

  isControlDisabled() { return this._wait; }

  // The shared frame parks ring A against the left wall of the box, so the kit's default
  // ring-label chip (label + count badge, up-left of the ring) hangs off the left edge of
  // the stage and collides with the box label "U". Ring A's name is put straight over ring
  // A instead (labelDeg -90); the rings, the box and the regions are unchanged.
  frame(st) {
    const F = super.frame(st);
    if (F._labelMoved) return F;
    F._labelMoved = true;
    const s = this._s;
    F.V = vennSpec({
      box: F.box,
      rings: [
        { id: 'A', label: s.aLabel, cx: F.cxA, cy: F.cy, r: F.rA, labelDeg: -90 },
        { id: 'B', label: s.bLabel, cx: F.cxB, cy: F.cy, r: F.rB },
      ],
    });
    // The ring-label chip is a wide pill (the ring's name and its count badge). Ring B
    // slides right, and at the smallest overlap its label hung over the box's right wall
    // and landed on the reading cards. The chip is pulled back inside the box: the pill's
    // half-width is what the shared frame's font needs for that name and badge.
    const B = F.V.rings[1];
    if (B) {
      const halfW = (12.2 * s.bLabel.length + (s.bCount != null ? 47 : 0)) / 2 + 6;
      B.labelAt = { x: Math.min(B.labelAt.x, F.box.x + F.box.w - halfW), y: B.labelAt.y };
    }
    return F;
  }

  onControlChange(id) {
    if (this.isControlDisabled(id)) return;
    if (id === 'lockSmall') this._lock(0);
    else if (id === 'lockLarge') this._lock(1);
    this.requestUiUpdate?.();
  }

  checkObjective() {
    if (!this._locks.every((r) => r[0] && r[0].ok && r[1] && r[1].ok)) return null;
    return { ok: true };
  }

  resetChallenge() {
    super.resetChallenge();
    this._deal(0, true);
    this.repaint();
  }

  testState() {
    const cur = this._locks?.[this._round] ?? [null, null];
    return {
      round: this._round,
      locks: cur.map((l) => (l == null ? 'open' : `${l.y}:${l.ok ? 'right' : 'wrong'}`)),
      card: ROUNDS.map((r) => [r.u, r.a, r.b, r.neither ?? '-'].join('/')).join(' | '),
      msg: this._msg,
      y: this._s?.y ?? 0,
      min: this._s?.minY ?? 0,
      max: this._s?.maxY ?? 0,
    };
  }

  // ---------- picture -----------------------------------------------------

  paint(st) {
    const r = ROUNDS[this._round];
    const { svg, over, F } = this.diagram(st);
    const col = this.stack(st, F);
    const cw = Math.min(288, col.width);
    const cx = col.col ? col.x : (st.W - cw) / 2;
    let o = over;
    const rows = [{ label: L_U, value: String(r.u) }, { label: L_A, value: String(r.a) }];
    rows.push({ label: L_B, value: String(r.b) });
    if (r.neither) rows.push({ label: L_OUT, value: `at least ${r.neither}` });
    // Landscape: the round card sits in the column beside the figure. Portrait: the three
    // cards do not fit under the figure, so the round's totals ride in the head row and
    // only the two lock cards stack below the box.
    const head = [];
    let y;
    if (st.portrait) {
      head.push(chip(`Round ${this._round + 1} of 3`, 0, 0, { tone: 'plain', size: 'big', static: true }));
      for (const row of rows) head.push(chip(`${row.label} ${row.value}`, 0, 0, { tone: 'plain', static: true }));
      y = F.box.y + F.box.h + 34;
    } else {
      o += cardHtml(cx, col.y0, cw, `Round ${this._round + 1} of 3`, rows);
      y = col.y0 + 122;
    }
    for (let k = 0; k < 2; k++) {
      const l = this._locks[this._round][k];
      o += cardHtml(cx, y, cw, `${ENDS[k]} - ${l == null ? 'open' : l.ok ? 'locked' : 'try again'}`, [
        { label: 'overlap', value: l == null ? '-' : String(l.y) },
        // One line only: the order of the four numbers is the legend in the head row, so the
        // card carries the numbers and a short label. A long label here wrapped and pushed
        // the card over the next one.
        // The numbers are written tight ("80/50/70/0") and never wrap: with the spaces around
        // the slashes the value was one character too wide for the card, so it broke onto a
        // second line - in portrait that second line fell off the bottom of the frame (the
        // round-2 "largest" card lost its last number) and in landscape it left an orphan
        // number on a line of its own.
        { label: 'regions', html: true, value: `<span style="white-space:nowrap">${l == null ? '-/-/-/-' : l.tags.join('/')}</span>` },
      ], { tone: l == null ? 'accent' : l.ok ? 'success' : 'error' });
      y += CARD_GAP;
    }
    o += chip(this._msg || 'drag, then lock', F.box.x + F.box.w / 2, F.box.y + F.box.h + 14, { tone: this._msg ? 'gold' : 'plain', size: 'big' });
    return {
      svg,
      over: o,
      // The head row carries the legend for the four region numbers: the same four numbers sit
      // on the four regions of the picture, and the lock cards list them in that order. It is
      // the only chip in the landscape head row - a second chip there wrapped the row to two
      // lines and pushed the panel past its static height.
      head: (st.portrait ? head.join('') : '')
        + chip(REGION_KEY, 0, 0, { tone: 'plain', static: true }),
    };
  }
}