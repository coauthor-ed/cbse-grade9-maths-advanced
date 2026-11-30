/**
 * BikeLockScene - the lesson's bike lock: a row of dial wheels, one digit (or
 * one letter) on each wheel, the setting written under the row, and the count
 * of all the settings on a card at the end of the row.
 *
 * Mounted twice: blk-l02-s04 (3 beats, stages 0-2) and blk-l02-s12 (2 beats,
 * stages 3-4). The two mounts have different beat counts and different locks,
 * so the scene reads the count the host sends, picks its own beat map, and
 * keeps the two mounts on disjoint stages.
 */
import { SvgScene, chip, cushionRect } from 'simulations/base/kit/SimSvg.js';
import { odometerSvg, countSvg, tabularSvg, MORPH_SVG_CSS } from 'simulations/base/kit/SimMorphSvg.js';
import { characterSvg, CHARACTER_CSS } from 'simulations/base/kit/KeyCharacters.js';


const MAP_S04 = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MAP_S12 = [[{ idx: 3, dwellMs: null }], [{ idx: 4, dwellMs: null }]];

// stage -> the lock on screen: how many wheels it opens with, how many it can
// grow to (the room the row keeps for them), and how many marks on each wheel.
const STAGES = {
  0: { dials: 3, max: 3, base: 10 },
  1: { dials: 3, max: 3, base: 10 },
  2: { dials: 3, max: 3, base: 26 },
  3: { dials: 6, max: 6, base: 10 },
  4: { dials: 4, max: 6, base: 10 },
};

const ROLL = 0.26;    // s for one wheel step
const SWEEP = 5;      // s for the 000 -> 999 sweep
const SLOT = 0.8;     // s for one "+1 slot" step
const MAX_SLOTS = 6;  // the s12 mount stops at six wheels

const TITLES = ['3 dials', 'roll to the end', '26 letters', '6 dials', 'one slot at a time'];
const HINTS = ['tap a wheel', 'press Roll-to-end', 'tap a wheel', 'tap a wheel', 'add a slot'];
// The notes at the foot of the stage. The landscape stage is wide, so the
// counter note fits on two lines there; the portrait stage is narrow, so the
// same sentence is cut into three short lines. The lines are placed so the
// lower-left corner stays free for the sidekick in both orientations.
const NOTES = {
  P: {
    counter: { lines: ['The counter is the total', 'number of settings, not', 'the one on the wheels.'], y: [224, 240, 256] },
    sweep: { lines: ['The sweep is sped up:', 'not one step per frame.'], y: [272, 288] },
  },
  L: {
    counter: { lines: ['The counter is the total number of settings,', 'not the one on the wheels.'], y: [190, 206] },
    sweep: { lines: ['The sweep is sped up: not one step per frame.'], y: [228] },
  },
};

export class BikeLockScene extends SvgScene {
  static BEAT_MAPS = { 3: MAP_S04, 2: MAP_S12 };
  static BEAT_STEP_MAP = MAP_S04;
  static ARIA_LABEL = 'A bike lock: a row of dial wheels, each showing one digit or one letter, the current setting written under the row and the number of settings the lock can be in on a card at the end of the row. Tapping a wheel rolls it one step.';
  static CONTROLS = [
    { type: 'button', id: 'roll', label: 'Roll-to-end' },
    { type: 'button', id: 'slot', label: '+1 slot' },
  ];

  constructor(container, config) {
    super(container, config);
    this._step = 0;
    this._mount = 0;
    this._pending = true;      // the host has not named the mount yet
    this._dials = [];
    this._base = 10;
    this._roll = null;          // { i, from, to }
    this._sweep = false;
    this._slot = null;          // { from, to }
    this._geo = null;
    this._arrive = false;       // the numbers pop in on the first paint of a stage
    this._cheer = null;         // the celebration chip's text, while it is up
  }

  /**
   * The COUNT is the mount: 3 beats is blk-l02-s04 (stages 0-2), 2 beats is
   * blk-l02-s12 (stages 3-4). SvgScene's own onBeatChange clamps one
   * BEAT_STEP_MAP, so this reads the count, picks the map, and does what the
   * base class does for a step change: reset the clock, enter the stage,
   * repaint, ask the host to redraw the controls.
   */
  onBeatChange(beatIndex, beatCount) {
    const map = this.constructor.BEAT_MAPS[beatCount] ?? this.constructor.BEAT_STEP_MAP;
    const n = Number.isFinite(beatIndex) ? Math.trunc(beatIndex) : 0;
    const step = map[Math.max(0, Math.min(n, map.length - 1))][0].idx;
    const fresh = this._pending || this._mount !== beatCount;
    this._mount = beatCount;
    this._pending = false;
    if (step !== this.stepIndex || fresh) {
      this.stepIndex = step;
      this.clockReset();
      this.enter(step);
    }
    this.root.dataset.step = String(step);
    this.repaint();
    this.requestUiUpdate?.();
  }

  /** A stage lays the whole lock down: the wheels, the count, no run in flight. */
  enter(step) {
    const cfg = STAGES[step] ?? STAGES[0];
    this._step = step;
    this._base = cfg.base;
    this._dials = new Array(cfg.dials).fill(0);
    this._roll = null;
    this._sweep = false;
    this._slot = null;
    this._cheer = null;
    this._arrive = true;
    this.root?.classList.remove('bl-in');
  }

  /** The count of all the settings: how many marks, on how many wheels. */
  _total() {
    return this._base ** this._dials.length;
  }

  /** The mark a wheel carries: a digit, or a letter when the wheels carry letters. */
  _char(v) {
    return this._base === 26 ? String.fromCharCode(65 + v) : String(v);
  }

  /** The mark on wheel i. */
  _mark(i) {
    return this._char(this._dials[i] ?? 0);
  }

  /** The setting under the row: "0 - 0 - 0", or "A - A - A". */
  _setting() {
    return this._dials.map((_v, i) => this._mark(i)).join(' - ');
  }

  css() {
    // MORPH_SVG_CSS is the kit's own sheet for the odometer cells. Without it
    // a cell has no height and no overflow clip, so a wheel shows the old mark
    // and the new mark side by side ("00") and never rolls. The kit's cell is
    // 1ch wide, which would clip the wide letters, so it is widened here.
    // CHARACTER_CSS is the sidekick's own sheet: the kit paints a flat
    // two-tone critter from theme tokens, so it reads in both themes.
    return `${MORPH_SVG_CSS}${CHARACTER_CSS}
.sv-odo-cell { width: 1.3em; }
.bl-buddy .ek-av { width: var(--bl-size, 70px); height: var(--bl-size, 70px); }
.bl-spark { opacity: 0; transform-box: fill-box; transform-origin: center; }
.bl-in .sv-live-over .sv-num:not(.sv-measure) { animation: bl-pop .5s cubic-bezier(.34, 1.45, .64, 1) both; }
.bl-arrive .bl-hop { animation: bl-in .55s cubic-bezier(.34, 1.45, .64, 1) both; }
.bl-slot { animation: bl-pop .5s cubic-bezier(.34, 1.45, .64, 1) both; }
.bl-cheer .bl-hop { animation: bl-hop .8s ease-out; }
.bl-cheer .bl-spark { animation: bl-spark .9s ease-out both; animation-delay: var(--d, 0s); }
@keyframes bl-pop { from { opacity: 0; translate: 0 -12px; } to { opacity: 1; translate: 0 0; } }
@keyframes bl-in { from { opacity: 0; transform: translate(-18px, 12px) scale(.72); } to { opacity: 1; transform: none; } }
@keyframes bl-hop { 0% { transform: translateY(0); } 30% { transform: translateY(-12px); } 62% { transform: translateY(0); } 82% { transform: translateY(-4px); } 100% { transform: translateY(0); } }
@keyframes bl-spark { 0% { opacity: 0; transform: scale(.3) rotate(-25deg); } 40% { opacity: 1; transform: scale(1.15) rotate(8deg); } 100% { opacity: 0; transform: scale(.9) rotate(0deg); } }`;
  }

  stageHeight(st) { return st.portrait ? 300 : 240; }

  /** Where everything sits, for the stage size we have. */
  geo(st) {
    const P = !!st.portrait, W = st.W, H = st.H;
    const cfg = STAGES[this._step] ?? STAGES[0];
    const wheelW = P ? 40 : 54, wheelH = P ? 48 : 62, gap = P ? 8 : 12;
    const cardW = P ? 170 : 150, cardH = P ? 56 : 62;
    // The row is laid out for the wheels the stage can grow to, so a wheel
    // joining later takes the empty slot instead of moving the whole row.
    const rowW = cfg.max * wheelW + (cfg.max - 1) * gap;
    const groupW = P ? rowW : rowW + 18 + cardW;
    const gx = (W - groupW) / 2;
    const bodyY = P ? 30 : 44, bodyH = P ? 76 : 100;
    const wheelY = bodyY + (P ? 12 : 14);
    const slots = [];
    for (let i = 0; i < cfg.max; i += 1) {
      const x = gx + i * (wheelW + gap);
      slots.push({ x, y: wheelY, w: wheelW, h: wheelH, cx: x + wheelW / 2 });
    }
    const cardY = P ? bodyY + bodyH + 30 : wheelY;
    const cardX = P ? (W - cardW) / 2 : gx + rowW + 18;
    return {
      P, W, H, slots,
      rowCx: gx + rowW / 2,          // the centre of the wheel row: the readout sits under it
      bodyX: gx - 16, bodyY, bodyW: groupW + 32, bodyH,
      card: { x: cardX, y: cardY, w: cardW, h: cardH, cx: cardX + cardW / 2 },
      dialSize: P ? 30 : 34,
      readoutY: bodyY + bodyH + (P ? 18 : 30),
      readoutSize: P ? 19 : 21,
      cardLabelY: cardY + 20,
      cardValueY: cardY + cardH - 12,
      valueSize: P ? 24 : 25,
      noteY: H - (P ? 40 : 34),
      note2Y: H - (P ? 20 : 12),
      // The sidekick stands in the free lower-left corner: the band under the
      // lock body, to the left of the centred notes, is the one place free on
      // every stage in both orientations. x, y are the top-left of its box;
      // the sparks are fractions of the box from that corner.
      critter: P
        ? { size: 50, x: 8, y: 186, spark: [[0.18, 0.16, 5], [0.82, 0.12, 4], [0.52, -0.04, 4.5]] }
        : { size: 70, x: 16, y: 156, spark: [[0.16, 0.18, 6], [0.84, 0.14, 5], [0.54, -0.04, 5]] },
    };
  }

  /** The lock body and its shackle; the wheels and the card sit on it. */
  _bodySvg(g) {
    const x = g.bodyX, y = g.bodyY, w = g.bodyW, h = g.bodyH;
    const cx = x + w / 2, r = 26;
    let s = `<path d="M ${cx - r} ${y} L ${cx - r} ${y - 8} A ${r} ${r} 0 0 1 ${cx + r} ${y - 8} L ${cx + r} ${y}"`
      + ` style="fill:none;stroke:var(--sim-stroke);stroke-width:7;stroke-linecap:round"/>`;
    s += cushionRect(x, y, w, h, 18, 'var(--sim-bg-surface)', { lift: 4, gloss: false });
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18"`
      + ` style="fill:none;stroke:var(--sim-stroke);stroke-width:2"/>`;
    return s;
  }

  /**
   * The sidekick: a small critter in the free lower-left corner, beside the
   * lock. It comes in with the stage and hops when the count is found.
   */
  _sidekickSvg(g, arrive) {
    const c = g.critter;
    const cls = ['bl-buddy', arrive ? 'bl-arrive' : '', this._cheer ? 'bl-cheer' : ''].filter(Boolean).join(' ');
    let s = `<g class="${cls}" style="--bl-size:${c.size}px" transform="translate(${c.x},${c.y})">`;
    s += `<g class="bl-hop">${characterSvg('critter', 3, c.size)}</g>`;
    c.spark.forEach((sp, i) => {
      s += `<circle class="bl-spark" cx="${(sp[0] * c.size).toFixed(1)}" cy="${(sp[1] * c.size).toFixed(1)}" r="${sp[2]}"`
        + ` style="--d:${(i * 0.13).toFixed(2)}s" fill="var(--sim-accent)"/>`;
    });
    return s + '</g>';
  }

  /** The numbers arrive with a small ease-out-back pop. */
  _arrivePop() {
    this.root?.classList.add('bl-in');
    this.after(0.7, () => this.root?.classList.remove('bl-in'));
  }

  /** A celebration: the sidekick hops, sparks fly, a chip says what was found. */
  _celebrate(text) {
    this._cheer = text;
    this.repaint();
    this.after(2.6, () => { this._cheer = null; this.repaint(); });
  }

  paint(st) {
    const g = this.geo(st);
    this._geo = g;
    // The mount is not known yet: a plain lock with no words on it, so the
    // first frame cannot be read as the other mount's lock.
    if (this._pending) return { svg: this._bodySvg(g), head: '' };

    let svg = this._bodySvg(g);
    for (let i = 0; i < g.slots.length; i += 1) {
      const w = g.slots[i];
      if (i < this._dials.length) {
        // A wheel that has just joined the row pops in.
        const fresh = this._slot && i === this._dials.length - 1;
        svg += fresh ? '<g class="bl-slot">' : '';
        svg += cushionRect(w.x, w.y, w.w, w.h, 10, 'var(--sim-bg-surface)', { lift: 3, gloss: false });
        svg += `<rect x="${w.x}" y="${w.y}" width="${w.w}" height="${w.h}" rx="10"`
          + ` style="fill:none;stroke:var(--sim-stroke);stroke-width:2"/>`;
        svg += `<rect data-region="dial${i}" x="${w.x}" y="${w.y}" width="${w.w}" height="${w.h}" rx="10"`
          + ` style="fill:transparent"/>`;
        svg += fresh ? '</g>' : '';
      } else {
        // An empty slot: the room a wheel will take when one is added.
        svg += `<rect x="${w.x}" y="${w.y}" width="${w.w}" height="${w.h}" rx="10"`
          + ` style="fill:none;stroke:var(--sim-stroke);stroke-width:2;stroke-dasharray:5 4"/>`;
      }
    }
    const c = g.card;
    svg += cushionRect(c.x, c.y, c.w, c.h, 12, 'var(--sim-bg-deep)', { lift: 3, gloss: false });
    // The card's own edge: on the light theme the card is nearly the colour of
    // the lock body it sits on, so it needs a stroke to read as a card.
    svg += `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="12"`
      + ` style="fill:none;stroke:var(--sim-stroke);stroke-width:2"/>`;
    svg += `<text x="${c.cx}" y="${g.cardLabelY}" text-anchor="middle"`
      + ` style="fill:var(--sim-label-muted);font:700 14px var(--sim-font)">settings</text>`;

    // The notes sit at the foot of the stage, in the lines the orientation
    // allows: the landscape stage is wide, so the counter note takes two lines
    // there and three in the narrow portrait one.
    const notes = g.P ? NOTES.P : NOTES.L;
    const groups = this._step === 1 ? [notes.counter, notes.sweep] : [notes.counter];
    groups.forEach(gr => gr.lines.forEach((t, i) => {
      svg += `<text x="${(g.W / 2).toFixed(1)}" y="${gr.y[i]}" text-anchor="middle"`
        + ` style="fill:var(--sim-label-muted);font:600 15px var(--sim-font)">${t}</text>`;
    }));

    // The numbers arrive with a small ease-out-back pop, and the sidekick
    // comes in with them.
    const arrive = this._arrive;
    this._arrive = false;
    if (arrive) this._arrivePop();
    // The hint follows the state: once the sixth slot is in, "add a slot" is no
    // longer true, so the chip says the row is full.
    const hint = (this._step === 4 && this._dials.length >= MAX_SLOTS)
      ? 'all slots used' : (HINTS[this._step] ?? HINTS[0]);
    const head = chip(TITLES[this._step] ?? TITLES[0], 0, 0, { tone: 'plain', size: 'big', static: true })
      + chip(hint, 0, 0, { tone: 'accent', static: true })
      + (this._cheer ? chip(this._cheer, 0, 0, { tone: 5, size: 'big', static: true }) : '');
    return { svg: svg + this._sidekickSvg(g, arrive), head };
  }

  /** What is on the live layer right now: the wheels, the setting, the count. */
  animate(st, t) {
    if (this._pending) return;
    const g = this._geo;
    if (!g) return;
    const live = this.live;
    let counted = null;              // the settings the sweep has counted past
    if (this._sweep) {
      const n = Math.min(999, Math.floor(1000 * Math.min(1, t / SWEEP)));
      this._dials = String(n).padStart(3, '0').split('').map(Number);
      counted = String(n + 1);
      if (t >= SWEEP) this._sweep = false;
    }
    for (let i = 0; i < this._dials.length; i += 1) {
      const w = g.slots[i];
      const roll = this._roll && this._roll.i === i ? this._roll : null;
      const from = roll ? roll.from : this._dials[i];
      const to = roll ? roll.to : this._dials[i];
      const p = roll ? Math.min(1, t / ROLL) : 1;
      odometerSvg(live, `d${i}`, this._char(from), this._char(to), w.cx,
        w.y + w.h / 2 + g.dialSize * 0.35, p,
        { size: g.dialSize, weight: 800, align: 'center', col: 'var(--sim-label)' });
    }
    tabularSvg(live, 'set', this._setting(), g.rowCx, g.readoutY,
      { size: g.readoutSize, weight: 700, align: 'center', col: 'var(--sim-label)' });
    if (this._slot) {
      countSvg(live, 'cnt', this._slot.from, this._slot.to, t, SLOT, g.card.cx, g.cardValueY,
        { size: g.valueSize, weight: 800, align: 'center', col: 'var(--sim-accent)' });
      if (t >= SLOT) this._slot = null;
    } else {
      tabularSvg(live, 'cnt', counted ?? String(this._total()), g.card.cx, g.cardValueY,
        { size: g.valueSize, weight: 800, align: 'center', col: 'var(--sim-accent)' });
    }
  }

  /** A wheel rolls one step when it is tapped. */
  pointerDown(p) {
    if (this._pending || this._sweep || this._slot) return false;
    const g = this._geo;
    if (!g) return false;
    for (let i = 0; i < this._dials.length; i += 1) {
      const w = g.slots[i];
      if (p.x >= w.x && p.x <= w.x + w.w && p.y >= w.y && p.y <= w.y + w.h) {
        this._rollWheel(i);
        return true;
      }
    }
    return false;
  }

  _rollWheel(i) {
    const from = this._dials[i];
    const to = (from + 1) % this._base;
    this._dials[i] = to;
    this._roll = { i, from, to };
    this.play(ROLL);
  }

  /** Roll-to-end: the wheels sweep 000 to 999 while the count climbs to 1000. */
  _startSweep() {
    if (this._sweep) return;
    this._dials = this._dials.map(() => 0);
    this._roll = null;
    this._sweep = true;
    this.play(SWEEP);
    // The count is found when the sweep reaches its end; then the sidekick hops.
    this.after(SWEEP + 0.05, () => this._celebrate('every setting counted'));
  }

  /** +1 slot: a wheel joins the row and the count is ten times what it was. */
  _addSlot() {
    if (this._slot || this._dials.length >= MAX_SLOTS) return;
    const from = this._total();
    this._dials.push(0);
    this._slot = { from, to: this._total() };
    this._arrivePop();       // the new number pops in
    this.repaint();          // the empty slot becomes a wheel
    this.play(SLOT);
    // The last slot is the count the slide names: 1,000,000 settings.
    if (this._dials.length >= MAX_SLOTS) {
      this.after(SLOT + 0.05, () => this._celebrate('a million settings'));
    }
  }

  onControlChange(id) {
    if (this.isControlHidden(id) || this.isControlDisabled(id)) return;
    if (id === 'roll') { this._startSweep(); return; }
    if (id === 'slot') { this._addSlot(); }
  }

  isControlHidden(id) {
    if (id === 'roll') return this._step !== 1;
    if (id === 'slot') return this._step !== 4;
    return false;
  }

  isControlDisabled(id) {
    if (id === 'roll') return this._sweep;
    if (id === 'slot') return !!this._slot || this._dials.length >= MAX_SLOTS;
    return false;
  }

  testState() {
    return {
      stage: this.stepIndex,
      mount: this._mount,
      wheels: this._dials.length,
      setting: this._setting(),
      counter: String(this._total()),
      letters: this._base === 26,
      running: !!(this._sweep || this._slot || this._roll),
    };
  }
}
