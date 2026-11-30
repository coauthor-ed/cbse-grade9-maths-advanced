/**
 * RegionPainterGameScene - the Paint the Region mini-game (blk-l03-s07, mini-game@1).
 * A box U holds rings A and B and eight dots: 2 only in A, 1 in both, 2 only in B, 3 outside. Each round marks one
 * region with a dashed outline; the learner taps tiles to build a set expression and taps Run. The round clears only
 * when the lit regions are exactly the target, so a label cannot be guessed. Round 4 (everything in U) is A union A'
 * (or B union B'). Round 5 is A' intersection B': the tray has no brackets, so (A union B)' cannot be typed; the win
 * line names it as the other way to say it. Unlimited tries, no timer.
 *
 * Base chain: extends DomSimulation, via GameBoard
 */
import { GameBoard, mountGame, finishGame, onTap } from 'simulations/base/kit/GameFrame.js';
import { vennSpec, ringsSvg, regionColor, VENN_UNION, VENN_INTER, VENN_MINUS, VENN_PRIME } from 'simulations/base/kit/SimVenn.js';
import { burst } from 'simulations/base/kit/SimLookDom.js';
import { litEdge, groupSvg, groupEdgeSvg } from './VennRegionsBase.js';

const DOTS = [1, 1, 3, 2, 2, 0, 0, 0];
const TILES = [
  { k: 'A', label: 'A', say: 'tile A' },
  { k: 'B', label: 'B', say: 'tile B' },
  { k: 'U', label: VENN_UNION, say: 'tile union' },
  { k: 'I', label: VENN_INTER, say: 'tile intersection' },
  { k: 'M', label: VENN_MINUS, say: 'tile difference' },
  { k: 'P', label: VENN_PRIME, say: 'tile complement' },
];
const TILE = new Map(TILES.map((t) => [t.k, t]));
const CONNECT = { U: '|', I: '&', M: '-' };
const MAX_TILES = 5, MAX_CONNECTS = 2;
const ROUNDS = [
  { words: 'only in A', masks: [1] },
  { words: 'only in B', masks: [2] },
  { words: 'in both', masks: [3] },
  { words: 'everything in U', masks: [0, 1, 2, 3] },
  { words: 'outside both', masks: [0] },
];
const VW = 440, VH = 240;
const V = vennSpec({ box: { x: 4, y: 4, w: VW - 8, h: VH - 8, rx: 16 }, rings: [{ id: 'A' }, { id: 'B' }], pad: 12, labelRoom: 0, overlap: 0.36, axis: 'x' });
const POS = [];
{
  const by = new Map();
  DOTS.forEach((m, i) => by.set(m, [...(by.get(m) ?? []), i]));
  for (const [m, idx] of by) {
    const sl = V.slots(m, idx.length, { r: 12, gap: 6 });
    idx.forEach((i, j) => { POS[i] = { x: sl[j].x, y: sl[j].y, r: sl.r }; });
  }
}

const CSS = `
.gm.rp { background: var(--sim-bg-deep); border-radius: 14px; }
.rp .rp-board { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 460px minmax(0, 1fr); gap: 14px; }
.rp .rp-svg { display: block; width: 100%; height: auto; }
.rp .rp-right { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.rp .rp-strip { display: flex; align-items: center; justify-content: center; gap: 4px; min-height: 52px; padding: 2px 8px; background: var(--sim-bg-surface);
  border: calc(2px * var(--look-rim)) solid var(--sim-stroke); border-radius: var(--sim-radius-md); font: 800 26px/1 'Sim Math', var(--sim-font-display, var(--sim-font)), sans-serif; color: var(--sim-label); }
.rp .rp-strip i { font: 700 15px/1.2 var(--sim-font); color: var(--sim-label-muted); }
.rp .rp-tiles { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px; }
.rp .rp-tiles .tap { min-height: 52px; min-width: 44px; padding: 0; font: 800 24px/1 'Sim Math', var(--sim-font), sans-serif; }
.rp .rp-acts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.rp .rp-acts .tap { min-height: 48px; padding: 0 6px; font-size: 16px; font-weight: 800; }
.rp .rp-acts .rp-run { background: color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface)); border-color: var(--sim-accent); }
.rp .tap:disabled { opacity: 0.45; cursor: default; }
.rp .rp-say { margin: 0; min-height: 40px; font: 700 15px/1.25 'Sim Math', var(--sim-font), sans-serif; color: var(--sim-label); }
.rp .rp-say[data-ok="1"] { color: var(--sim-good); }
.sim-dom-root--portrait .rp .rp-board { display: flex; flex-direction: column; gap: 8px; }
`;

export class RegionPainterGameScene extends GameBoard {
  static ARIA_LABEL = 'Five-round game. A box U holds rings A and B and eight dots. Each round marks a region with a dashed outline; tap tiles to build '
    + 'an expression, then Run. The round clears only when exactly the marked region lights up.';
  static OBJECTIVE = { prompt: { en: 'Build the expression that lights exactly the target region, in five rounds.' } };

  _round = 0;
  _tokens = [];
  _lit = null;
  _say = null;
  _cleared = ROUNDS.map(() => false);
  _done = false;

  async setup() {
    await super.setup();
    const tile = (t) => `<button type="button" class="tap btn" data-t="${t.k}" aria-label="${t.say}">${t.label}</button>`;
    mountGame(this, {
      css: CSS, check: false,
      html: `<div class="gm rp"><div class="gm-head"><p class="kicker" data-round></p><h2 data-words></h2></div>
<div class="rp-board"><svg class="rp-svg" data-fig viewBox="0 0 ${VW} ${VH}" role="img" aria-label="Two rings in a box with eight dots. The target region has a dashed outline."></svg>
<div class="rp-right"><div class="rp-strip" data-strip aria-live="polite"></div><div class="rp-tiles">${TILES.map(tile).join('')}</div>
<div class="rp-acts"><button type="button" class="tap btn" data-a="back">Undo</button><button type="button" class="tap btn" data-a="clear">Clear</button><button type="button" class="tap btn rp-run" data-a="run">Run</button></div>
<p class="rp-say" data-say aria-live="polite"></p></div></div></div>`,
    });
    this.root.querySelectorAll('[data-t]').forEach((b) => onTap(b, () => this.tile(b.dataset.t)));
    this.root.querySelectorAll('[data-a]').forEach((b) => onTap(b, () => this.act(b.dataset.a)));
    this.paint();
  }

  expr() { return this._tokens.map((k) => (k === 'P' ? "'" : CONNECT[k] ?? k)).join(''); }
  pretty() { return this._tokens.map((k) => (CONNECT[k] ? ` ${TILE.get(k).label} ` : TILE.get(k).label)).join(''); }
  connects() { return this._tokens.filter((k) => CONNECT[k]).length; }

  /** Operands and connecting tiles alternate, and it ends on a letter or a prime. */
  valid() {
    let want = true, any = false;
    for (const k of this._tokens) {
      if (k === 'P') { if (want) return false; continue; }
      if (CONNECT[k]) { if (want) return false; want = true; } else { if (!want) return false; want = false; }
      any = true;
    }
    return any && !want;
  }

  locked() { return !!this._cleared[this._round] || this._done; }

  tile(k) {
    if (this.locked() || this._tokens.length >= MAX_TILES) return;
    if (CONNECT[k] && this.connects() >= MAX_CONNECTS) return;
    if (k === 'P' && !this._tokens.length) return;
    this._tokens.push(k);
    this._lit = null;
    this._say = null;
    this.paint();
  }

  act(a) {
    if (a === 'run') { this.run(); return; }
    if (a === 'next') { this.next(); return; }
    if (this.locked()) return;
    if (a === 'back') this._tokens.pop();
    if (a === 'clear') this._tokens = [];
    this._lit = null;
    this._say = null;
    this.paint();
  }

  run() {
    if (this.locked() || !this.valid()) return;
    const masks = V.exprMask(this.expr()), want = ROUNDS[this._round].masks;
    const ok = want.length === masks.size && want.every((m) => masks.has(m));
    const n = DOTS.filter((m) => masks.has(m)).length;
    this._lit = masks;
    if (ok) {
      this._cleared[this._round] = true;
      if (this._round === ROUNDS.length - 1) this._done = true;
      this._say = { ok: true, text: this._done ? `All five cleared. A${VENN_PRIME} ${VENN_INTER} B${VENN_PRIME} is (A ${VENN_UNION} B)${VENN_PRIME}.` : `Cleared: ${n} dots, exactly the target.` };
      burst(this.root.querySelector('.rp-board') ?? this.root);
    } else this._say = { ok: false, text: `That lights ${n} dot${n === 1 ? '' : 's'}, not the marked region.` };
    this.paint();
    if (this._done) finishGame(this);
  }

  next() {
    if (!this._cleared[this._round] || this._round >= ROUNDS.length - 1) return;
    this._round += 1;
    this._tokens = [];
    this._lit = null;
    this._say = null;
    this.paint();
  }

  figSvg() {
    const B = V.box, R = ROUNDS[this._round], lit = this._lit;
    let s = `<rect x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}" rx="${B.rx}" style="fill:var(--sim-bg-surface);stroke:var(--sim-stroke);stroke-width:2.5"/>`;
    for (const r of V.rings) s += `<circle cx="${r.cx}" cy="${r.cy}" r="${r.r}" style="fill:color-mix(in oklab, var(--sim-series-${r.id === 'A' ? 1 : 4}) ${lit ? 6 : 14}%, transparent)"/>`;
    const g = lit?.size ? { masks: lit, tone: this._say?.ok ? 3 : 6 } : null;
    if (g) s += groupSvg(V, g, 'rp');
    s += ringsSvg(V, {});
    if (g) s += groupEdgeSvg(V, g);
    const e = litEdge(V, R.masks);
    if (e && !this._say?.ok) s += `<path d="${e}" style="fill:none;stroke:var(--sim-series-3-ink);stroke-width:4;stroke-dasharray:10 8;stroke-linecap:round"/>`;
    s += `<text x="${B.x + 18}" y="${B.y + 26}" style="fill:var(--sim-label);font-size:20px">U</text>`;
    for (const r of V.rings) s += `<text x="${r.cx + (r.id === 'A' ? -r.r * 0.55 : r.r * 0.55)}" y="${r.cy - r.r * 0.52}" text-anchor="middle" style="fill:var(--sim-series-${r.id === 'A' ? 1 : 4}-ink);font-size:24px">${r.id}</text>`;
    DOTS.forEach((m, i) => {
      const p = POS[i], on = lit?.has(m), c = regionColor(V, {}, m) ?? 'var(--sim-label-muted)';
      s += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.r.toFixed(1)}" style="fill:${on ? c : 'var(--sim-bg-surface)'};stroke:${c};stroke-width:3"/>`;
    });
    return s;
  }

  paint() {
    if (!this.root?.querySelector?.('[data-fig]')) return;      // the headless check has no HTML parser
    this.root.querySelector('[data-fig]').innerHTML = this.figSvg();
    this.root.querySelector('[data-round]').textContent = `Round ${this._round + 1} of ${ROUNDS.length}`;
    this.root.querySelector('[data-words]').textContent = `Light: ${ROUNDS[this._round].words}`;
    const strip = this.root.querySelector('[data-strip]');
    strip.innerHTML = this._tokens.length ? this.pretty() : '<i>Tap tiles to build an expression.</i>';
    const say = this.root.querySelector('[data-say]');
    say.textContent = this._say?.text ?? '';
    say.dataset.ok = this._say?.ok ? '1' : '0';
    const locked = this.locked();
    this.root.querySelectorAll('[data-t]').forEach((b) => {
      const k = b.dataset.t;
      b.disabled = locked || this._tokens.length >= MAX_TILES || (k === 'P' && !this._tokens.length) || (!!CONNECT[k] && this.connects() >= MAX_CONNECTS);
    });
    const [back, clear, run] = this.root.querySelectorAll('[data-a]');
    back.disabled = locked || !this._tokens.length;
    clear.disabled = locked || !this._tokens.length;
    const canNext = this._cleared[this._round] && this._round < ROUNDS.length - 1;
    run.dataset.a = canNext ? 'next' : 'run';
    run.textContent = canNext ? 'Next round' : 'Run';
    run.disabled = this._done || (!canNext && !this.valid());
  }

  checkObjective() {
    if (!this._done) return null;
    return { ok: this._cleared.every(Boolean) };
  }

  testState() {
    return {
      round: this._round, rounds: ROUNDS.length, target: ROUNDS[this._round].words, tokens: this._tokens.join(''), pretty: this.pretty(), valid: this.valid(),
      expr: this.expr(), picked: this._lit ? this._lit.size : 0, cleared: this._cleared.join(), done: this._done, solved: !!this.solved,
    };
  }

  resetChallenge() {
    super.resetChallenge();
    this._round = 0;
    this._tokens = [];
    this._lit = null;
    this._say = null;
    this._cleared = ROUNDS.map(() => false);
    this._done = false;
    this.paint();
  }
}
