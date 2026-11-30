/**
 * SquadBuilderGameScene - the L08 "field every squad" mini-game (blk-l08-s07, mini-game@1).
 *
 * A squad board: a strip across the top showing the squad picked so far, a tray of the round's player
 * chips, three buttons (Build squad / Clear shelf / Double it) and a shelf of every squad built, one
 * tile per squad, with the round's target beside it.
 *
 * Round 1: three players, 8 squads - the empty squad and the full one among them. The 8th distinct
 * tile unlocks "Double it" and opens round 2: the tray gains the fourth player and the shelf keeps its
 * 8 tiles, so 8 more squads are needed. "Double it" adds that fourth player to every tile at once, the
 * doubling the slide's last step is about; the 16th tile ends the game.
 *
 * A squad is a SET: a different order is the same squad and is refused with the words "already on the
 * shelf". The order a tile prints is always the tray order, so a learner's own squad looks the same
 * every time. Tiles carry names only - never a number.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { esc, simRecord } from 'simulations/base/SimUi.js';
import { SIM_LOOK_DOM_CSS, burst } from 'simulations/base/kit/SimLookDom.js';

// The two rounds [stub]: 3 players -> 2^3 = 8 squads, then 4 players -> 2^4 = 16 [derived].
const ROUNDS = [
  { players: ['Tara', 'Rohan', 'Meera'], target: 8 },
  { players: ['Tara', 'Rohan', 'Meera', 'Dev'], target: 16 },
];
const EXTRA = ROUNDS[1].players[3];      // the player round 2 adds
const REFUSED = 'already on the shelf';

const key = (names) => [...names].sort().join('|');

const CSS = SIM_LOOK_DOM_CSS + `
.sq { display: flex; flex-direction: column; gap: var(--sim-space-3); padding: var(--sim-space-4); box-sizing: border-box; width: 100%; }
.sq__head { display: flex; align-items: center; justify-content: space-between; gap: var(--sim-space-3); flex-wrap: wrap; }
.sq__title { margin: 0; font: 800 var(--sim-text-lg)/1.2 var(--sim-font-display); color: var(--sim-label); }
.sq__cols { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--sim-space-3); align-items: start; }
.sq__left { display: flex; flex-direction: column; gap: var(--sim-space-2); min-width: 0; }
.sq__label { font: 700 var(--sim-text-sm)/1.2 var(--sim-font); color: var(--sim-label-muted); }
.sq__card { display: flex; flex-direction: column; gap: var(--sim-space-2); padding: var(--sim-card-pad); min-width: 0; }
.sq__chips { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); align-items: center; min-height: 44px; }
.sq__cdrop { font: 700 var(--sim-text-sm)/1 var(--sim-font); color: var(--sim-label-muted); border: 2px dashed var(--sim-stroke);
  border-radius: var(--sim-radius-pill); padding: 9px 16px; }
.sq__chip { font: 700 var(--sim-text-md)/1 var(--sim-font); color: var(--sim-label); background: var(--sim-bg-surface);
  border: var(--sim-border) solid var(--sim-stroke); border-radius: var(--sim-radius-pill); padding: 9px 10px; cursor: pointer;
  transition: border-color .2s ease, background .2s ease, transform .2s ease; }
.sq__chip, .sq__btn { min-height: 44px; }
.sq__chip[data-on] { background: color-mix(in oklab, var(--sim-series-1) 18%, var(--sim-bg-surface)); border-color: var(--sim-series-1); transform: translateY(-2px); }
.sq__btns { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); }
.sq__btn { font: 800 var(--sim-text-sm)/1 var(--sim-font); color: var(--sim-label); background: var(--sim-bg-surface);
  border: var(--sim-border) solid var(--sim-stroke); border-radius: var(--sim-radius-md); padding: 10px 15px; cursor: pointer; }
.sq__btn--go { border-color: var(--sim-accent); color: var(--sim-accent); }
.sq__btn:disabled { color: var(--sim-label-muted); border-color: var(--sim-track); cursor: default; opacity: .7; }
.sq__msg { margin: 0; min-height: 20px; font: 700 var(--sim-text-sm)/1.3 var(--sim-font); color: var(--sim-label); }
.sq__msg[data-warn] { color: var(--sim-warning); }
.sq__msg[data-ok] { color: var(--sim-good); }
.sq__shelfcard { display: flex; flex-direction: column; gap: var(--sim-space-2); padding: var(--sim-card-pad); min-width: 0; }
.sq__shelfhead { display: flex; align-items: center; justify-content: space-between; gap: var(--sim-space-2); flex-wrap: wrap; }
.sq__target { font: 800 var(--sim-text-md)/1.2 var(--sim-font-display); color: var(--sim-label); }
.sq__n { font: 800 var(--sim-text-sm)/1 var(--sim-font); color: var(--sim-label-muted); background: var(--sim-bg-cell);
  border-radius: var(--sim-radius-pill); padding: 5px 11px; }
.sq__shelf { display: flex; flex-direction: column; gap: var(--sim-space-1); max-height: 248px; overflow-y: auto; padding-right: 4px; }
.sq__tile { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; border: var(--sim-border) solid var(--sim-stroke);
  border-radius: var(--sim-radius-md); padding: 6px 8px; background: var(--sim-bg-cell); }
.sq__name { font: 700 var(--sim-text-sm)/1 var(--sim-font); color: var(--sim-label); background: var(--sim-bg-surface);
  border: 2px solid var(--sim-track); border-radius: var(--sim-radius-pill); padding: 5px 10px; }
.sq__none { font: 700 var(--sim-text-sm)/1 var(--sim-font); color: var(--sim-label-muted); }
.sq__empty { font: 700 var(--sim-text-sm)/1.2 var(--sim-font); color: var(--sim-label-muted); }
/* Portrait: one column and the board fills the frame, so no band sits under the note line.
   The shelf window takes the slack (it scrolls), the note line stays at the foot of the frame.
   The card's min-height keeps the shelf readable even if the frame cannot be filled. */
.sim-dom-root--portrait .sq { padding: var(--sim-space-3); height: 100%; }
.sim-dom-root--portrait .sq__cols { display: flex; flex-direction: column; align-items: stretch; flex: 1 1 auto; min-height: 0; }
.sim-dom-root--portrait .sq__left { flex: 0 0 auto; }
.sim-dom-root--portrait .sq__shelfcard { flex: 1 1 auto; min-height: 220px; }
.sim-dom-root--portrait .sq__shelf { flex: 1 1 auto; min-height: 120px; max-height: none; }
.sim-dom-root--portrait .sq__empty { margin: auto; }
`;

export class SquadBuilderGameScene extends withChallenge(DomSimulation) {
  static WIDTH = 720;
  static HEIGHT = 500;   // the board's own height in landscape: sim-layout measures the tallest interaction
                         // state at 470 px, so the frame is trimmed to that and the note no longer floats
                         // over a dead band below it
  static PORTRAIT_WIDTH = 320;   // mini-game@1 gives a scene 320 px on a phone: scale 1, so a 44 px target is 44 px
  static PORTRAIT_HEIGHT = 840;   // the frame must budget the tallest portrait state: round 2's 4 chips,
                                  // a two-line status line and the full shelf, with the note line still inside
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static ARIA_LABEL =
    'A squad builder: pick players from the tray, build the squad onto the shelf, and fill the shelf until ' +
    'the target is met. Round 1 has three players and needs 8 squads; then a fourth player joins and 16 are needed.';
  static CONTROLS = [];
  static OBJECTIVE = { prompt: { en: 'Field every squad a three-player list can make, then clear a four-player list the same way.' } };
  static SCORING = {};

  constructor(container, config) {
    super(container, config);
    this._round = 0;
    this._won = [false, false];
    this._tiles = new Map();   // squad key -> the names in tray order
    this._strip = new Set();   // the picked names
    this._msg = '';
    this._warn = false;
    this._done = false;
  }

  async setup() {
    await super.setup();
    this.render({
      css: CSS,
      html: `<div class="sq">
        <div class="sq__head">
          <h2 class="sq__title">Build every squad</h2>
          <span data-rec></span>
        </div>
        <div class="sq__cols">
          <div class="sq__left">
            <div class="sim-card sq__card">
              <span class="sq__label">your squad</span>
              <div class="sq__chips" data-strip aria-label="The squad picked so far"></div>
            </div>
            <div class="sim-card sq__card">
              <span class="sq__label">this round's players</span>
              <div class="sq__chips" data-tray aria-label="The players this round offers"></div>
            </div>
            <div class="sq__btns">
              <button class="sq__btn sq__btn--go" type="button" data-build>Build squad</button>
              <button class="sq__btn" type="button" data-clear>Clear shelf</button>
              <button class="sq__btn" type="button" data-double disabled>Double it</button>
            </div>
            <p class="sq__msg" data-msg aria-live="polite"></p>
          </div>
          <div class="sim-card sq__shelfcard">
            <div class="sq__shelfhead">
              <span class="sq__target" data-target></span>
              <span class="sq__n" data-n></span>
            </div>
            <div class="sq__shelf" data-shelf aria-label="Every squad built so far"></div>
          </div>
        </div>
      </div>`,
    });
    this.root.addEventListener('click', (e) => this._onClick(e));
    this.paint();
  }

  // --- state ---

  _players() { return ROUNDS[this._round].players; }

  _onClick(e) {
    const t = e.target;
    const tray = t?.closest?.('[data-p]');
    if (tray) { this._toggle(ROUNDS[this._round].players.find((p) => p.toLowerCase() === tray.getAttribute('data-p'))); return; }
    const strip = t?.closest?.('[data-strip-p]');
    if (strip) { this._toggle(ROUNDS[this._round].players.find((p) => p.toLowerCase() === strip.getAttribute('data-strip-p'))); return; }
    if (t?.closest?.('[data-build]')) { this._build(); return; }
    if (t?.closest?.('[data-clear]')) { this._clear(); return; }
    if (t?.closest?.('[data-double]')) this._double();
  }

  _toggle(name) {
    if (!name) return;
    if (this._strip.has(name)) this._strip.delete(name); else this._strip.add(name);
    this.paint();
  }

  _build() {
    const names = this._players().filter((p) => this._strip.has(p));   // the strip is a set: tray order decides
    const k = key(names);
    if (this._tiles.has(k)) {
      this._msg = `That squad is ${REFUSED}.`;
      this._warn = true;
      this.paint();
      return;
    }
    this._tiles.set(k, names);
    this._strip.clear();
    this._warn = false;
    this._msg = '';
    this._afterChange();
  }

  _clear() {
    this._tiles.clear();
    this._msg = '';
    this._warn = false;
    this.paint();
  }

  /** Double it: every tile gains a partner carrying the player round 2 added. */
  _double() {
    if (!this._won[0]) return;
    let added = 0;
    for (const [, names] of [...this._tiles]) {
      const partner = [...names, EXTRA];
      const k = key(partner);
      if (!this._tiles.has(k)) { this._tiles.set(k, partner); added += 1; }
    }
    this._msg = added ? `${added} more squads joined the shelf.` : 'Every squad already has its partner.';
    this._warn = false;
    this._afterChange();
  }

  _afterChange() {
    if (!this._won[0] && this._tiles.size >= ROUNDS[0].target) {
      this._won[0] = true;
      this._round = 1;
      this._msg = `Round 1 cleared: ${ROUNDS[0].target} squads. A fourth player joins the tray.`;
    } else if (this._won[0] && !this._won[1] && this._tiles.size >= ROUNDS[1].target) {
      this._won[1] = true;
      this._msg = `All ${ROUNDS[1].target} squads are on the shelf.`;
    }
    this.paint();
    this._scrollShelf();
    if (this._won[1] && !this._done) {
      this._done = true;
      // Burst on the board, not inside the shelf: paint() rewrites the shelf's innerHTML (that would wipe
      // the burst) and the shelf's overflow clips every piece that flies out of its window.
      const board = this.root?.querySelector('.sq');
      if (board) burst(board);
      this.requestCheck?.();
    }
  }

  /** Keep the newest tile in view: the shelf scrolls, so a built squad must not stay out of sight. */
  _scrollShelf() {
    const shelf = this.root?.querySelector('[data-shelf]');
    if (!shelf) return;
    shelf.scrollTop = Number(shelf.scrollHeight) || 0;
  }

  checkObjective() {
    if (!this._won[0] || !this._won[1]) return null;   // not ready: a round is still open
    return { value: this._tiles.size, target: ROUNDS[1].target };
  }

  resetChallenge() {
    super.resetChallenge();
    this._round = 0;
    this._won = [false, false];
    this._tiles = new Map();
    this._strip = new Set();
    this._msg = '';
    this._warn = false;
    this._done = false;
    this.paint();
  }

  // --- painting ---

  paint() {
    const root = this.root;
    if (!root) return;
    const tray = root.querySelector('[data-tray]');
    if (tray) {
      tray.innerHTML = this._players().map((p) => {
        const on = this._strip.has(p);
        return `<button class="sq__chip" type="button" data-p="${esc(p.toLowerCase())}" aria-pressed="${on}"${on ? ' data-on' : ''}>${esc(p)}</button>`;
      }).join('');
    }
    const strip = root.querySelector('[data-strip]');
    if (strip) {
      const picked = this._players().filter((p) => this._strip.has(p));
      strip.innerHTML = picked.length
        ? picked.map((p) => `<button class="sq__chip" type="button" data-strip-p="${esc(p.toLowerCase())}">${esc(p)}</button>`).join('')
        : '<span class="sq__cdrop">nobody picked yet</span>';
    }
    const shelf = root.querySelector('[data-shelf]');
    if (shelf) {
      const order = this._players();
      const tiles = [...this._tiles].map(([k, names]) => {
        const shown = order.filter((p) => names.includes(p));
        const body = shown.length
          ? shown.map((p) => `<span class="sq__name">${esc(p)}</span>`).join('')
          : '<span class="sq__none">no players</span>';
        return `<div class="sq__tile" data-tile="${esc(k)}">${body}</div>`;
      });
      shelf.innerHTML = tiles.length ? tiles.join('') : '<p class="sq__empty">nothing built yet</p>';
      shelf.toggleAttribute('data-full', this._tiles.size >= ROUNDS[this._round].target);
    }
    const target = root.querySelector('[data-target]');
    if (target) target.textContent = `${ROUNDS[this._round].target} squads needed`;
    const n = root.querySelector('[data-n]');
    if (n) n.textContent = `${this._tiles.size} of ${ROUNDS[this._round].target}`;
    const rec = root.querySelector('[data-rec]');
    if (rec) rec.innerHTML = simRecord(ROUNDS.map((_, i) => `Round ${i + 1}`), this._round);
    const msg = root.querySelector('[data-msg]');
    if (msg) {
      msg.textContent = this._msg;
      msg.toggleAttribute('data-warn', this._warn);
      msg.toggleAttribute('data-ok', this._won[1]);
    }
    const dbl = root.querySelector('[data-double]');
    if (dbl) dbl.disabled = !this._won[0];
  }

  onStep() { this.paint(); }

  /** The plain object the Tests rows read. */
  testState() {
    const add = EXTRA;
    let partners = 0;
    for (const [, names] of this._tiles) {
      if (names.includes(add)) continue;
      if (this._tiles.has(key([...names, add]))) partners += 1;
    }
    return {
      stage: this.stepIndex ?? 0,
      round: this._round,
      tiles: this._tiles.size,
      tray: this._players().length,
      target: ROUNDS[this._round].target,
      strip: [...this._strip],
      won: [...this._won],
      msg: this._msg,
      doubleLive: this._won[0],
      partners,
      empty: this._tiles.has(''),
      full: this._tiles.has(key(this._players())),
      solved: this._won[0] && this._won[1],
    };
  }

  destroy() {
    this._tiles.clear();
    this._strip.clear();
    super.destroy();
  }
}
