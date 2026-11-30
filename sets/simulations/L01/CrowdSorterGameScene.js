/**
 * CrowdSorterGameScene - the L01 "sort the crowd" mini-game (blk-l01-s06, mini-game@1).
 * Three rounds of identical tokens and a two-ring Venn board. The clues name four counts that must hold at once
 * (in the box, left ring, right ring, neither) and never name the overlap: the only way to meet the ring clues
 * with the fixed number of tokens is to put some in both rings. Round 3 adds a neither clue, so the outside tokens
 * must come out of the ring sum first.
 * Tokens are identical, so the learner never carries one: tap a region to add a token, or use the four rows of
 * minus and plus buttons (the keyboard path). Each clue shows its live count and ticks when it is true.
 *
 * Base chain: extends DomSimulation, via GameBoard
 */
import { GameBoard, mountGame, finishGame, onTap } from 'simulations/base/kit/GameFrame.js';
import { vennSpec, ringsSvg } from 'simulations/base/kit/SimVenn.js';
import { burst } from 'simulations/base/kit/SimLookDom.js';

// [slide] clues: tokens in the box (u), left ring, right ring, in neither.
const ROUNDS = [
  { u: 10, left: 6, right: 5, neither: 0 },
  { u: 14, left: 9, right: 8, neither: 0 },
  { u: 12, left: 7, right: 6, neither: 2 },
];
// Derived per round: both = left + right - (u - neither). r1: 1 -> 5/1/4/0, r2: 3 -> 6/3/5/0, r3: 3 -> 4/3/3/2.
const VW = 440, VH = 250;
const V = vennSpec({
  box: { x: 3, y: 3, w: VW - 6, h: VH - 6, rx: 16 },
  rings: [{ id: 'L', label: 'left ring', cx: 170, cy: 118, r: 96 }, { id: 'R', label: 'right ring', cx: 270, cy: 118, r: 96 }],
});
const REGIONS = [
  ['only-left', 1, 'only left', 1],
  ['both', 3, 'both', 5],
  ['only-right', 2, 'only right', 4],
  ['neither', 0, 'neither', 3],
];
const BY_MASK = new Map(REGIONS.map(([id, m]) => [m, id]));

const CSS = `
.gm.cg { background: var(--sim-bg-deep); border-radius: 14px; }
.cg .cg-board { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 460px; gap: 14px; }
.cg .cg-left { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.cg .cg-clues { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.cg .cg-clue { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; padding: 4px 10px; background: var(--sim-bg-surface);
  border: calc(2px * var(--look-rim)) solid var(--sim-stroke); border-radius: var(--sim-radius-md); font: 700 15px/1.2 var(--sim-font); color: var(--sim-label); }
.cg .cg-clue b { font: 700 20px/1.1 var(--sim-font-display, var(--sim-font)); white-space: nowrap; }
.cg .cg-clue[data-ok="1"] { border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface)); }
.cg .cg-rows { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 10px; }
.cg .cg-row { display: grid; grid-template-columns: 44px minmax(0, 1fr) 44px; gap: 4px; align-items: center; }
.cg .cg-row .tap { min-width: 44px; min-height: 44px; padding: 0; font-size: 22px; font-weight: 800; }
.cg .cg-row span { text-align: center; font: 700 15px/1.1 var(--sim-font); color: var(--sim-label); }
.cg .cg-row b { display: block; margin-top: 3px; font: 700 20px/1 var(--sim-font-display, var(--sim-font)); }
.cg .cg-foot { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.cg .cg-foot .tap { min-height: 46px; padding: 4px 14px; font-size: 16px; }
.cg .cg-msg { margin: 0; flex: 1 1 140px; min-height: 20px; font: 700 15px/1.2 var(--sim-font); color: var(--sim-label); }
.cg .cg-msg[data-ok="1"] { color: var(--sim-good); }
.cg .cg-svg { display: block; width: 100%; height: auto; touch-action: manipulation; }
.cg .cg-hit { fill: transparent; cursor: pointer; }
.cg .cg-svg[data-won="1"] .cg-box { stroke: var(--sim-good); stroke-width: 4; }
.sim-dom-root--portrait .cg .cg-board { display: flex; flex-direction: column; gap: 8px; }
`;

export class CrowdSorterGameScene extends GameBoard {
  static ARIA_LABEL = 'A sorting game: identical tokens go into the four regions of a two-ring diagram until all the clue counts hold. '
    + 'The clues never name the overlap, so the ring counts force some tokens into both rings. Three rounds.';
  static OBJECTIVE = { prompt: { en: 'Place the tokens in the four regions until every count is true.' } };

  _round = 0;
  _won = ROUNDS.map(() => false);
  _c = { 'only-left': 0, both: 0, 'only-right': 0, neither: 0 };
  _msg = '';

  async setup() {
    await super.setup();
    const row = ([id, , name]) => `<div class="cg-row"><button type="button" class="tap btn" data-minus="${id}" aria-label="Take one from ${name}">\u2212</button><span>${name}<b data-n="${id}">0</b></span><button type="button" class="tap btn" data-plus="${id}" aria-label="Add one to ${name}">+</button></div>`;
    mountGame(this, {
      css: CSS, check: false,
      html: `<div class="gm cg"><div class="gm-head"><p class="kicker" data-round></p><h2>Sort the crowd</h2></div>
<div class="cg-board"><div class="cg-left"><div class="cg-clues" data-clues></div><div class="cg-rows">${REGIONS.map(row).join('')}</div>
<div class="cg-foot"><button type="button" class="tap btn" data-reset>Reset</button><button type="button" class="tap btn" data-next hidden>Next round</button><p class="cg-msg" data-msg aria-live="polite"></p></div></div>
<svg class="cg-svg" data-fig viewBox="0 0 ${VW} ${VH}" role="img" aria-label="Two rings in a box. Tap a region to add a token."></svg></div></div>`,
    });
    this.root.querySelectorAll('[data-plus]').forEach((b) => onTap(b, () => this.add(b.dataset.plus, 1)));
    this.root.querySelectorAll('[data-minus]').forEach((b) => onTap(b, () => this.add(b.dataset.minus, -1)));
    const rs = this.root.querySelector('[data-reset]'), nx = this.root.querySelector('[data-next]'), fig = this.root.querySelector('[data-fig]');
    if (rs) onTap(rs, () => this.resetRound());
    if (nx) onTap(nx, () => this.nextRound());
    fig?.addEventListener('click', (e) => {
      const m = fig.getScreenCTM?.();
      if (!m) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      const id = BY_MASK.get(V.regionOf(p));
      if (id) this.add(id, 1);
    });
    this.paint();
  }

  placed() { return Object.values(this._c).reduce((a, b) => a + b, 0); }

  add(id, d) {
    if (this._won[this._round]) return;
    const r = ROUNDS[this._round];
    if (d > 0 && this.placed() >= r.u) { this._msg = 'No tokens left: take one out first.'; this.paint(); return; }
    if (d < 0 && this._c[id] <= 0) return;
    this._c[id] += d;
    this._msg = '';
    this.judge();
  }

  judge() {
    const r = ROUNDS[this._round], c = this._c, left = c['only-left'] + c.both, right = c['only-right'] + c.both;
    if (this.placed() === r.u && left === r.left && right === r.right && c.neither === r.neither) {
      this._won[this._round] = true;
      const last = this._round === ROUNDS.length - 1;
      this._msg = `${c.both} ${c.both === 1 ? 'token' : 'tokens'} had to sit in both rings.`;
      burst(this.root.querySelector('[data-fig]')?.parentNode ?? this.root);
      this.paint();
      if (last) finishGame(this);
      return;
    }
    if (this.placed() === r.u) this._msg = 'All tokens are in the box, but a clue is not true yet.';
    this.paint();
  }

  resetRound() {
    this._won[this._round] = false;
    for (const k of Object.keys(this._c)) this._c[k] = 0;
    this._msg = '';
    this.paint();
  }

  nextRound() {
    if (!this._won[this._round] || this._round >= ROUNDS.length - 1) return;
    this._round += 1;
    for (const k of Object.keys(this._c)) this._c[k] = 0;
    this._msg = '';
    this.paint();
  }

  figSvg() {
    const B = V.box;
    let s = `<rect class="cg-box" x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}" rx="${B.rx}" style="fill:var(--sim-bg-surface);stroke:var(--sim-stroke);stroke-width:2.5"/>`;
    for (const r of V.rings) s += `<circle cx="${r.cx}" cy="${r.cy}" r="${r.r}" style="fill:color-mix(in oklab, var(--sim-series-${r.id === 'L' ? 1 : 4}) 14%, transparent)"/>`;
    s += ringsSvg(V, {});
    for (const [id, m, , tone] of REGIONS) {
      const n = this._c[id], sl = V.slots(m, n, { r: 11, gap: 4 });
      sl.forEach((p) => { s += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${sl.r.toFixed(1)}" style="fill:var(--sim-series-${tone});stroke:var(--sim-series-${tone}-ink);stroke-width:2"/>`; });
    }
    s += `<rect class="cg-hit" x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}"/>`;
    return s;
  }

  paint() {
    if (!this.root?.querySelector?.('[data-fig]')) return;      // the headless check has no HTML parser
    const r = ROUNDS[this._round], c = this._c, left = c['only-left'] + c.both, right = c['only-right'] + c.both, won = this._won[this._round];
    const clue = (name, have, want) => `<div class="cg-clue" data-ok="${have === want ? 1 : 0}"><span>${name}</span><b>${have} of ${want}</b></div>`;
    this.root.querySelector('[data-clues]').innerHTML = clue('in the box', this.placed(), r.u) + clue('left ring', left, r.left) + clue('right ring', right, r.right) + clue('neither', c.neither, r.neither);
    for (const [id] of REGIONS) this.root.querySelector(`[data-n="${id}"]`).textContent = String(c[id]);
    this.root.querySelector('[data-round]').textContent = `Round ${this._round + 1} of ${ROUNDS.length}`;
    const fig = this.root.querySelector('[data-fig]');
    fig.innerHTML = this.figSvg();
    fig.dataset.won = won ? '1' : '0';
    const msg = this.root.querySelector('[data-msg]');
    msg.textContent = this._msg;
    msg.dataset.ok = won ? '1' : '0';
    this.root.querySelector('[data-next]').hidden = !(won && this._round < ROUNDS.length - 1);
  }

  checkObjective() {
    if (!this._won.every(Boolean)) return null;
    return { ok: true };
  }

  testState() {
    const r = ROUNDS[this._round];
    return { round: this._round, won: [...this._won], counts: { ...this._c }, inBox: this.placed(), clue: { box: r.u, left: r.left, right: r.right, neither: r.neither }, msg: this._msg, solved: this.checkObjective()?.ok === true };
  }

  resetChallenge() {
    super.resetChallenge();
    this._round = 0;
    this._won = ROUNDS.map(() => false);
    for (const k of Object.keys(this._c)) this._c[k] = 0;
    this._msg = '';
    this.paint();
  }
}
