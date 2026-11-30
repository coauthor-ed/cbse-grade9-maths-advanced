/**
 * FilterMatchGameScene - L02 s06 (blk-l02-s06, mini-game@1).
 * The canteen menu, now scoring. Each of four rounds marks a target list on the menu with a dashed outline; the
 * learner picks two of the four tags and OR or AND, and the round clears only when the lit tiles are exactly the
 * outlined ones: the same items, not the same count. Rounds 1-3 are intersections (round 2 flips the price tag,
 * round 3 keeps one item). Round 4's two tags never meet, so AND is empty and only the union reaches the target.
 * No timer. checkObjective stays null until all four rounds are cleared.
 *
 * The 12 items are MenuFilterScene's: keep the two in step.
 *
 * Base chain: extends DomSimulation, via GameBoard
 */
import { GameBoard, mountGame, finishGame, onTap } from 'simulations/base/kit/GameFrame.js';
import { burst } from 'simulations/base/kit/SimLookDom.js';

const RS = '\u20b9';
const ITEMS = [
  { id: 'poha', name: 'Poha', price: 20, veg: true, chicken: false },
  { id: 'chai', name: 'Masala chai', price: 10, veg: true, chicken: false },
  { id: 'veg-sandwich', name: 'Veg sandwich', price: 25, veg: true, chicken: false },
  { id: 'samosa', name: 'Samosa', price: 35, veg: true, chicken: false },
  { id: 'veg-roll', name: 'Veg roll', price: 40, veg: true, chicken: false },
  { id: 'aloo-paratha', name: 'Aloo paratha', price: 45, veg: true, chicken: false },
  { id: 'veg-dosa', name: 'Veg dosa', price: 50, veg: true, chicken: false },
  { id: 'egg-sandwich', name: 'Egg sandwich', price: 25, veg: false, chicken: false },
  { id: 'egg-noodles', name: 'Egg noodles', price: 28, veg: false, chicken: false },
  { id: 'egg-curry', name: 'Egg curry', price: 20, veg: false, chicken: false },
  { id: 'chicken-roll', name: 'Chicken roll', price: 55, veg: false, chicken: true },
  { id: 'fish-cutlet', name: 'Fish cutlet', price: 45, veg: false, chicken: false },
];
const TAGS = [
  { id: 'veg', label: 'Veg', keeps: (it) => it.veg },
  { id: 'under30', label: `Under ${RS}30`, keeps: (it) => it.price < 30 },
  { id: 'over30', label: `${RS}30 and above`, keeps: (it) => it.price >= 30 },
  { id: 'chicken', label: 'Contains chicken', keeps: (it) => it.chicken },
];
// R1 veg AND under30; R2 veg AND over30; R3 chicken AND over30; R4 veg OR chicken (disjoint tags: AND reads 0).
const ROUNDS = [
  { target: ['poha', 'chai', 'veg-sandwich'] },
  { target: ['samosa', 'veg-roll', 'aloo-paratha', 'veg-dosa'] },
  { target: ['chicken-roll'] },
  { target: ['poha', 'chai', 'veg-sandwich', 'samosa', 'veg-roll', 'aloo-paratha', 'veg-dosa', 'chicken-roll'] },
];

const CSS = `
.gm.fm { background: var(--sim-bg-deep); border-radius: 14px; }
.fm .fm-board { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 14px; }
.fm .fm-left { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.fm .fm-tags { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.fm .fm-ops { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.fm .tap { min-height: 48px; padding: 4px 8px; font-size: 16px; font-weight: 800; }
.fm .tap[aria-pressed="true"] { background: color-mix(in oklab, var(--sim-accent) 26%, var(--sim-bg-surface)); border-color: var(--sim-accent); }
.fm .fm-count { font: 700 22px/1.15 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); min-height: 26px; }
.fm .fm-msg { margin: 0; min-height: 20px; font-size: 15px; font-weight: 700; color: var(--sim-good); line-height: 1.2; }
.fm .fm-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; grid-auto-rows: 1fr; min-width: 0; }
.fm .fm-t { position: relative; display: flex; flex-direction: column; gap: 2px; justify-content: center; min-width: 0; padding: 2px 6px; text-align: center; background: var(--sim-bg-surface);
  border: calc(2px * var(--look-rim)) solid color-mix(in oklab, var(--sim-stroke) 60%, transparent); border-radius: var(--sim-radius-md);
  transition: background-color 0.2s ease, border-color 0.2s ease; }
.fm .fm-t b { font: 800 14px/1.1 var(--sim-font); color: var(--sim-label); }
.fm .fm-t i { font: 700 14px/1.2 var(--sim-font-display, var(--sim-font)); color: var(--sim-label-muted); }
.fm .fm-veg { position: absolute; right: 4px; top: 4px; width: 12px; height: 12px; box-sizing: border-box; border: 2px solid var(--sim-series-3-ink); border-radius: 2px; }
.fm .fm-veg::after { content: ''; position: absolute; inset: 2px; border-radius: 50%; background: var(--sim-series-3-ink); }
.fm .fm-t[data-lit="1"] { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface)); box-shadow: 0 calc(3px * var(--look-lip)) 0 color-mix(in oklab, var(--sim-accent) 62%, var(--sim-bg-deep)); }
.fm .fm-t[data-target="1"] { outline: 3px dashed var(--sim-series-3-ink); outline-offset: 1px; }
.sim-dom-root--portrait .fm .fm-board { display: flex; flex-direction: column; gap: 8px; }
.sim-dom-root--portrait .fm .fm-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-rows: 52px; gap: 6px; }
.sim-dom-root--portrait .fm .fm-tags { gap: 6px; }
@media (prefers-reduced-motion: reduce) { .fm .fm-t { transition: none; } }
`;

export class FilterMatchGameScene extends GameBoard {
  static ARIA_LABEL = 'A canteen filter game: twelve item tiles, a target list marked with dashed outlines, four tag buttons and OR or AND. '
    + 'Pick two tags and a joiner until the lit tiles are exactly the marked ones, and clear all four rounds.';
  static OBJECTIVE = { prompt: { en: 'Pick two tag chips and OR or AND until the lit list is exactly the target list, and clear all four rounds.' } };

  _chips = [];
  _op = null;
  _round = 0;
  _cleared = ROUNDS.map(() => false);
  _done = false;

  async setup() {
    await super.setup();
    const tag = (t) => `<button type="button" class="tap btn" data-tag="${t.id}" aria-pressed="false">${t.label}</button>`;
    const tile = (it) => `<div class="fm-t" data-item="${it.id}">${it.veg ? '<span class="fm-veg" aria-hidden="true"></span>' : ''}<b>${it.name}</b><i>${RS}${it.price}</i></div>`;
    mountGame(this, {
      css: CSS, check: false,
      html: `<div class="gm fm"><div class="gm-head"><p class="kicker" data-round></p><h2>Light exactly the dashed items</h2></div>
<div class="fm-board"><div class="fm-left">
<div class="fm-tags" role="group" aria-label="Tags, pick two">${TAGS.map(tag).join('')}</div>
<div class="fm-ops" role="group" aria-label="Join the two tags"><button type="button" class="tap btn" data-op="or" aria-pressed="false">OR</button><button type="button" class="tap btn" data-op="and" aria-pressed="false">AND</button></div>
<p class="fm-count" data-count aria-live="polite"></p><p class="fm-msg" data-msg></p>
</div><div class="fm-grid">${ITEMS.map(tile).join('')}</div></div></div>`,
    });
    this.root.querySelectorAll('[data-tag]').forEach((b) => onTap(b, () => this._onChip(b.dataset.tag)));
    this.root.querySelectorAll('[data-op]').forEach((b) => onTap(b, () => this._onOp(b.dataset.op)));
    this._msg = this.root.querySelector('[data-msg]');
    this._render();
  }

  _lit() {
    if (this._chips.length !== 2 || !this._op) return [];
    const [a, b] = this._chips.map((id) => TAGS.find((c) => c.id === id));
    return ITEMS.filter(this._op === 'and' ? (it) => a.keeps(it) && b.keeps(it) : (it) => a.keeps(it) || b.keeps(it));
  }

  _target() { return ROUNDS[this._round]?.target ?? []; }

  /** The whole judge: the same items, in any order, nothing extra and nothing missing. */
  _sameTarget() {
    const lit = this._lit().map((it) => it.id).sort(), want = this._target().slice().sort();
    return lit.length === want.length && lit.every((id, i) => id === want[i]);
  }

  _onChip(id) {
    if (this._done) return;
    const at = this._chips.indexOf(id);
    if (at >= 0) this._chips.splice(at, 1);
    else {
      this._chips.push(id);
      if (this._chips.length > 2) this._chips.shift();   // two tags only: the oldest falls out
    }
    this._msg.textContent = '';
    this._after();
  }

  _onOp(id) {
    if (this._done) return;
    this._op = this._op === id ? null : id;
    this._msg.textContent = '';
    this._after();
  }

  /** A tap is the only thing that can clear a round. */
  _after() {
    if (!this._done && this._lit().length > 0 && this._sameTarget()) {
      this._cleared[this._round] = true;
      burst(this.root);
      if (this._round === ROUNDS.length - 1) {
        this._done = true;
        this._msg.textContent = 'All 4 rounds cleared.';
        this._render();
        finishGame(this);
        return;
      }
      this._msg.textContent = `Round ${this._round + 1} cleared: the same items, nothing extra.`;
      this._round += 1;
      this._chips = [];
      this._op = null;
    }
    this._render();
  }

  _render() {
    if (!this.root?.querySelector?.('[data-round]')) return;      // the headless check has no HTML parser
    const ready = this._chips.length === 2 && !!this._op, lit = new Set(this._lit().map((it) => it.id)), target = new Set(this._done ? [] : this._target());
    this.root.querySelectorAll('[data-tag]').forEach((b) => b.setAttribute('aria-pressed', this._chips.includes(b.dataset.tag) ? 'true' : 'false'));
    this.root.querySelectorAll('[data-op]').forEach((b) => b.setAttribute('aria-pressed', this._op === b.dataset.op ? 'true' : 'false'));
    this.root.querySelectorAll('[data-item]').forEach((t) => {
      t.dataset.lit = lit.has(t.dataset.item) ? '1' : '0';
      t.dataset.target = target.has(t.dataset.item) ? '1' : '0';
    });
    this.root.querySelector('[data-round]').textContent = this._done ? 'All rounds cleared' : `Round ${this._round + 1} of ${ROUNDS.length}`;
    this.root.querySelector('[data-count]').textContent = this._done ? '' : !ready
      ? (this._chips.length < 2 ? `Target: ${target.size} items. Tap two tags.` : `Target: ${target.size} items. Now OR or AND.`)
      : `${lit.size} lit, target ${target.size}`;
  }

  checkObjective() {
    if (!this._done) return null;
    return { ok: this._cleared.every(Boolean) };
  }

  testState() {
    return {
      round: this._round, roundCount: ROUNDS.length, targetCount: this._target().length, chips: this._chips.slice(), op: this._op,
      litCount: this._lit().length, lit: this._lit().map((it) => it.id), target: this._target().slice(), sameSet: this._sameTarget(),
      cleared: this._cleared.slice(), solved: this._done, message: this._msg?.textContent ?? '',
    };
  }

  resetChallenge() {
    super.resetChallenge();
    this._chips = [];
    this._op = null;
    this._round = 0;
    this._cleared = ROUNDS.map(() => false);
    this._done = false;
    if (this._msg) this._msg.textContent = '';
    this._render();
  }
}
