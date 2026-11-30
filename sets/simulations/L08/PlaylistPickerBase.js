/**
 * PlaylistPickerBase - the music app of courses/sets:
 *   L07/PlaylistPickerScene       (blk-l07-s08, the hook: two beats)
 *   L08/PlaylistPickerScene-build (blk-l08-s01, saving, the refused order, the full shelf)
 * Three song tiles that switch in and out, a playlist strip written as a set, Save and Clear, and a shelf
 * of saved tiles. A set keeps its members and forgets their order, so a save that differs only in order
 * is refused and the tile already on the shelf lights. Every paint comes from { on, tiles, refused }.
 * A scene sets HEADS (the short title per step), SHOW_COUNT, and the hooks seed(step), onSaved(), onRefused().
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

export const SONGS = [
  { id: 'm', name: 'Monsoon', tone: 1 },
  { id: 'e', name: 'Ember', tone: 2 },
  { id: 'c', name: 'Comet', tone: 3 },
];
export const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

/** The eighth note on a song tile (no kit part draws one). */
const NOTE = '<svg class="pp-note" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
  + '<path d="M9.2 16.8V5.4l8.6-1.7v11.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
  + '<ellipse cx="6.6" cy="17.4" rx="2.8" ry="2.3" fill="currentColor"/><ellipse cx="15.2" cy="15.2" rx="2.8" ry="2.3" fill="currentColor"/></svg>';

export const PP_CSS = `
.pp { display: flex; flex-direction: column; gap: var(--sim-space-2); padding: var(--sim-space-2) var(--sim-space-3) var(--sim-space-3); box-sizing: border-box; }
.pp-head { text-align: center; font: 700 var(--sim-text-xl)/1.15 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); min-height: 28px; }
.pp-strip { display: flex; align-items: center; justify-content: center; min-height: 58px; padding: var(--sim-space-2) var(--sim-space-3); box-sizing: border-box; text-align: center;
  border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); border: calc(3px * var(--look-rim)) solid var(--sim-stroke);
  box-shadow: 0 calc(4px * var(--look-lip)) 0 var(--sim-stroke); font: 700 var(--sim-text-xl)/1.15 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.pp-songs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--sim-space-2); }
.pp-song { --pp-c: var(--sim-stroke); appearance: none; margin: 0; display: flex; flex-direction: column; align-items: center; gap: 2px; min-height: 92px; padding: var(--sim-space-2) 4px; cursor: pointer; box-sizing: border-box;
  border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); color: var(--sim-label); border: calc(2.5px * var(--look-rim)) solid var(--pp-c);
  box-shadow: 0 calc(4px * var(--look-lip)) 0 var(--pp-c); transition: transform 0.12s var(--look-spring), background-color 0.12s ease; }
.pp-song[aria-pressed="true"] { background: color-mix(in oklab, var(--pp-c) 30%, var(--sim-bg-surface)); transform: translateY(calc(3px * var(--look-lip))); box-shadow: 0 calc(1px * var(--look-lip)) 0 var(--pp-c); }
.pp-note { width: 26px; height: 26px; color: var(--pp-c); }
.pp-name { font: 700 var(--sim-text-lg)/1.1 var(--sim-font-display, var(--sim-font)); }
.pp-word { font: 800 var(--sim-text-sm)/1.1 var(--sim-font); color: var(--sim-label-muted); }
.pp-song[aria-pressed="true"] .pp-word { color: var(--sim-label); }
.pp-actions { display: flex; justify-content: center; align-items: center; gap: var(--sim-space-3); flex-wrap: wrap; }
.pp-btn { appearance: none; min-height: 46px; min-width: 96px; padding: 6px 18px; cursor: pointer; border-radius: var(--look-pill); background: var(--sim-bg-surface); color: var(--sim-label);
  border: calc(2.5px * var(--look-rim)) solid var(--sim-stroke); box-shadow: 0 calc(3px * var(--look-lip)) 0 var(--sim-stroke); font: 700 var(--sim-text-lg)/1.1 var(--sim-font-display, var(--sim-font)); }
.pp-btn--go { background: var(--primary-color, var(--sim-accent)); border-color: var(--primary-color, var(--sim-accent)); color: var(--sim-ink-on-accent);
  box-shadow: 0 calc(3px * var(--look-lip)) 0 color-mix(in oklab, var(--primary-color, var(--sim-accent)) 62%, black); }
.pp-btn:active, .pp-song:active { transform: translateY(calc(2px * var(--look-lip))); }
.pp-song:focus-visible, .pp-btn:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.pp-shelf { display: flex; flex-direction: column; gap: var(--sim-space-1); padding: var(--sim-space-2) var(--sim-space-3); min-height: 142px; box-sizing: border-box; border-radius: var(--sim-radius-md);
  background: color-mix(in oklab, var(--sim-series-2) 12%, var(--sim-bg-surface)); border: calc(2.5px * var(--look-rim)) solid color-mix(in oklab, var(--sim-series-2) 50%, var(--sim-stroke)); }
.pp-shelfhead { display: flex; justify-content: space-between; align-items: baseline; gap: var(--sim-space-2); font: 700 var(--sim-text-md)/1.2 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.pp-refused { color: var(--sim-label); font: 800 var(--sim-text-md)/1.2 var(--sim-font); animation: pp-pop 0.36s var(--look-spring) both; }
.pp-tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--sim-space-1); }
.pp-tile { display: flex; align-items: center; justify-content: center; min-height: 58px; padding: 2px 4px; box-sizing: border-box; text-align: center; border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-surface); border: calc(2px * var(--look-rim)) solid var(--sim-stroke); color: var(--sim-label); font: 700 var(--sim-text-sm)/1.1 var(--sim-font); overflow-wrap: anywhere; }
.pp-tile--lit { border-color: var(--sim-label); border-width: 3px; background: color-mix(in oklab, var(--sim-series-2) 26%, var(--sim-bg-surface)); }
.pp-tile--new { animation: pp-pop 0.36s var(--look-spring) both; }
.pp-empty { color: var(--sim-label-muted); font: 700 var(--sim-text-md)/1.2 var(--sim-font); align-self: center; margin: auto; }
@keyframes pp-pop { from { opacity: 0; scale: 0.6; } to { opacity: 1; scale: 1; } }
.sim-dom-root--portrait .pp { padding: var(--sim-space-2); }
.sim-dom-root--portrait .pp-head, .sim-dom-root--portrait .pp-strip { font-size: var(--sim-text-lg); }
.sim-dom-root--portrait .pp-song { min-height: 84px; }
@media (prefers-reduced-motion: reduce) { .pp-tile--new, .pp-refused { animation: none; } .pp-song { transition: none; } }
`;

const nameOf = (id) => SONGS.find((s) => s.id === id)?.name ?? id;

export class PlaylistPickerBase extends withBeats(DomSimulation) {
  static WIDTH = 620;
  static HEIGHT = 460;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 560;
  static FIT = true;
  static ARIA_LABEL = 'A music app: three song tiles that switch in and out, a playlist written as a set, Save and Clear, and a shelf of saved playlists.';
  static CONTROLS = [];
  static HEADS = [];
  static SHOW_COUNT = false;

  async setup() {
    this._pp = { on: [], tiles: [], refused: false, lit: -1, fresh: -1 };
    await super.setup();
    this.render({
      css: PHONE_TARGETS + SIM_LOOK_DOM_CSS + PP_CSS, rootClass: 'sl-backdrop sl-backdrop--grid',
      html: `<div class="pp"><div class="pp-head" data-head></div><div class="pp-strip" data-strip aria-live="polite"></div>
        <div class="pp-songs" role="group" aria-label="Songs">${SONGS.map((s) => `<button type="button" class="pp-song" data-song="${s.id}" aria-pressed="false" style="--pp-c:var(--sim-series-${s.tone})">${NOTE}<span class="pp-name">${s.name}</span><span class="pp-word" data-word="${s.id}">out</span></button>`).join('')}</div>
        <div class="pp-actions"><button type="button" class="pp-btn pp-btn--go" data-save>Save</button><button type="button" class="pp-btn" data-clear>Clear</button></div>
        <section class="pp-shelf" aria-label="Shelf" data-shelf></section></div>`,
    });
    applyToneInks(this.root);
    this._ppClick = (e) => {
      const t = e.target;
      const s = t?.closest?.('[data-song]');
      if (s) { this.toggle(s.getAttribute('data-song')); return; }
      if (t?.closest?.('[data-save]')) { this.save(); return; }
      if (t?.closest?.('[data-clear]')) this.clearOn();
    };
    this.root.addEventListener('click', this._ppClick);
    this.onStep(this.stepIndex ?? 0);
  }

  destroy() { this.root?.removeEventListener?.('click', this._ppClick); super.destroy(); }

  /** What a beat puts on the app when it lands. A scene overrides this. */
  seed() {}

  onStep(step) {
    this._pp.refused = false; this._pp.lit = -1; this._pp.fresh = -1;
    this.seed(step);
    this.show();
  }

  toggle(id) {
    const p = this._pp, i = p.on.indexOf(id);
    if (i >= 0) p.on.splice(i, 1); else p.on.push(id);
    p.refused = false; p.lit = -1; p.fresh = -1;
    this.show();
  }

  clearOn() {
    const p = this._pp;
    p.on = []; p.refused = false; p.lit = -1; p.fresh = -1;
    this.show();
  }

  save() {
    const p = this._pp, at = p.tiles.findIndex((t) => sameSet(t, p.on));
    if (at >= 0) {
      const sameOrder = p.tiles[at].every((x, i) => x === p.on[i]);
      p.refused = true; p.lit = at; p.fresh = -1;
      this.show();
      this.onRefused(sameOrder, at);
      return false;
    }
    p.tiles.push([...p.on]);
    p.refused = false; p.lit = -1; p.fresh = p.tiles.length - 1;
    this.show();
    this.onSaved();
    return true;
  }

  onSaved() {}
  onRefused() {}

  tileEl(i) { return this.root?.querySelector?.(`[data-tile="${i}"]`) ?? null; }

  show() {
    const p = this._pp, C = this.constructor, root = this.root;
    const q = (s) => root?.querySelector?.(s);
    const head = q('[data-head]');
    if (head) head.textContent = this.headText();
    const strip = q('[data-strip]');
    if (strip) strip.textContent = p.on.length ? `{${p.on.map(nameOf).join(', ')}}` : '{ }';
    for (const b of root?.querySelectorAll?.('[data-song]') ?? []) {
      const id = b.getAttribute('data-song'), on = p.on.includes(id);
      b.setAttribute('aria-pressed', String(on));
      const w = q(`[data-word="${id}"]`);
      if (w) w.textContent = on ? 'in' : 'out';
    }
    const shelf = q('[data-shelf]');
    if (shelf) {
      const right = p.refused ? '<span class="pp-refused">already on the shelf</span>' : (C.SHOW_COUNT ? `<span>${p.tiles.length} saved</span>` : '');
      const tiles = p.tiles.map((t, i) => `<div class="pp-tile${i === p.lit ? ' pp-tile--lit' : ''}${i === p.fresh ? ' pp-tile--new' : ''}" data-tile="${i}">${t.length ? t.map(nameOf).join('<br>') : '{ }'}</div>`).join('');
      shelf.innerHTML = `<div class="pp-shelfhead"><span>Shelf</span>${right}</div>`
        + (p.tiles.length ? `<div class="pp-tiles">${tiles}</div>` : '<span class="pp-empty">Nothing saved yet</span>');
    }
    this.relayout();
  }

  headText() { return this.constructor.HEADS[this.stepIndex ?? 0] ?? ''; }

  testState() {
    const p = this._pp;
    return { stage: this.stepIndex ?? 0, on: p.on.join(','), tiles: p.tiles.length, refused: p.refused };
  }
}
