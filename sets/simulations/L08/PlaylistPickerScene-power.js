/**
 * PlaylistPickerScene-power - blk-l08-s05 (courses/sets, L08). The shelf is the hero. A tile shows one slot
 * per song, full when the song is in and hollow when it is out, so a tile is a row of in-or-out choices.
 *   b0 all eight tiles, sorted 1-3-3-1 by size.
 *   b1 D = {a, b}: its four subsets are the members of P(D). {a} is a tile, the letter a is not.
 *   b2 a fourth song: each tile comes back without it and with it, 8 + 8 = 16.
 *   b3 the count for 3, 4, 10 and 100 songs. 100 is the case no picture can hold.
 *   b4 A = {0, 1, 2}: seven proper subsets and A itself.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { tapLight } from 'simulations/base/kit/TapLight.js';
import { supHtml } from 'simulations/base/kit/SimText.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const IN = '∈', NOTIN = '∉', EMPTY = '∅';
const NOT_IN = `<span class="tl-not">${IN}</span>`;
const SONGS = [{ k: 'M', n: 'Monsoon', t: 1 }, { k: 'E', n: 'Ember', t: 2 }, { k: 'C', n: 'Comet', t: 3 }, { k: 'N', n: 'Nimbus', t: 5 }];

/** Every subset of n items as bit masks, smallest first, stable inside a size. */
function bySize(n) {
  const out = [];
  for (let k = 0; k <= n; k++) for (let m = 0; m < (1 << n); m++) if (m.toString(2).split('1').length - 1 === k) out.push(m);
  return out;
}
const STAGES = [
  { head: 'Every playlist of three songs', chips: [], lit: null },
  { head: 'The members of P(D) are sets', chips: [
    { id: 'set', label: `{a} ${IN} P(D)`, say: 'the set holding a is an element of P of D', targets: ['a'], tone: 3 },
    { id: 'let', label: `a ${NOTIN} P(D)`, say: 'the letter a is not an element of P of D', targets: ['letter'], tone: 5 },
  ], lit: 'set' },
  { head: 'One more song doubles the shelf', chips: [], lit: null },
  { head: 'The count for any number of songs', chips: [3, 4, 10, 100].map((p) => ({ id: `p${p}`, label: `${p} songs`, targets: [`p${p}`], tone: 1 })), lit: 'p10' },
  { head: 'All but one are proper subsets', chips: [
    { id: 'proper', label: '7 proper subsets', targets: ['proper'], tone: 3 },
    { id: 'whole', label: 'A itself', targets: ['whole'], tone: 5 },
  ], lit: 'proper' },
];

const CSS = `
.pw { display: flex; flex-direction: column; gap: var(--sim-space-2); padding: var(--sim-space-2) var(--sim-space-3) 0; box-sizing: border-box; }
.pw-head { text-align: center; font: 700 var(--sim-text-xl)/1.15 'Sim Math', var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.pw-legend { display: flex; justify-content: center; flex-wrap: wrap; gap: var(--sim-space-1) var(--sim-space-3); font: 700 var(--sim-text-md)/1.2 var(--sim-font); color: var(--sim-label); }
.pw-legend span { display: inline-flex; align-items: center; gap: 4px; }
.pw-pip { flex: none; display: inline-flex; align-items: center; justify-content: center; width: var(--pw-p, 28px); height: var(--pw-p, 28px); border-radius: 50%; box-sizing: border-box;
  font: 700 var(--pw-f, 16px)/1 var(--sim-font-display, var(--sim-font)); background: var(--c); color: var(--ci); border: calc(2px * var(--look-rim)) solid var(--c); }
.pw-pip--out { background: transparent; color: transparent; border: calc(2px * var(--look-rim)) dashed var(--sim-stroke); }
.pw-shelf { display: flex; flex-direction: column; gap: var(--sim-space-2); padding: var(--sim-space-3); border-radius: var(--sim-radius-lg); box-sizing: border-box;
  background: var(--sim-bg-surface); border: calc(3px * var(--look-rim)) solid var(--sim-stroke); box-shadow: 0 calc(4px * var(--look-lip)) 0 var(--sim-stroke); }
.pw-row { display: flex; justify-content: center; gap: var(--sim-space-2); }
.pw-tile { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-height: 46px; min-width: 62px; padding: 4px 10px; box-sizing: border-box; border-radius: var(--sim-radius-md);
  background: var(--sim-bg-cell); border: calc(2.5px * var(--look-rim)) solid var(--sim-stroke); font: 700 var(--sim-text-lg)/1 'Sim Math', var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.pw-tile--lit { background: color-mix(in oklab, var(--pw-l, var(--sim-series-3)) 28%, var(--sim-bg-surface)); border-color: var(--pw-l, var(--sim-series-3)); border-width: 3.5px; }
.pw-tile--off { opacity: 0.35; }
.pw-in .pw-tile, .pw-in .pw-pop { animation: pw-pop 0.4s var(--look-spring) both; animation-delay: var(--d, 0s); }
@keyframes pw-pop { from { opacity: 0; scale: 0.5; } to { opacity: 1; scale: 1; } }
.pw-read { text-align: center; font: 700 var(--sim-text-xl)/1.15 'Sim Math', var(--sim-font-display, var(--sim-font)); color: var(--sim-label); min-height: 28px; }
.pw-read .sim-sup, .pw-read sup { font-size: 0.76em; }
.pw-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sim-space-2); }
.pw-half { display: flex; flex-direction: column; gap: var(--sim-space-1); padding: var(--sim-space-2); border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); border: calc(3px * var(--look-rim)) solid var(--sim-stroke); }
.pw-half--with { border-color: var(--sim-series-5); }
.pw-half h3 { margin: 0; text-align: center; font: 700 var(--sim-text-md)/1.1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.pw-mini { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sim-space-1); --pw-p: 19px; }
.pw-mini .pw-tile { min-height: 32px; min-width: 0; padding: 2px; gap: 3px; border-width: 2px; }
.sim-dom-root--portrait .pw-mini { --pw-p: 15px; gap: 3px; }
.sim-dom-root--portrait .pw-mini .pw-tile { gap: 2px; }
.pw-grid { display: block; width: 100%; max-width: 300px; height: auto; margin: 0 auto; }
.pw-loose { display: flex; align-items: center; justify-content: center; gap: var(--sim-space-2); min-height: 52px; }
.sim-dom-root--portrait .pw { padding: var(--sim-space-2) var(--sim-space-2) 0; }
.sim-dom-root--portrait .pw-head, .sim-dom-root--portrait .pw-read { font-size: var(--sim-text-lg); }
@media (prefers-reduced-motion: reduce) { .pw-in .pw-tile, .pw-in .pw-pop { animation: none; } }
`;

const pip = (s, on, bare) => `<span class="pw-pip${on ? '' : ' pw-pip--out'}" style="--c:var(--sim-series-${s.t});--ci:var(--sim-ink-on-${s.t})">${on && !bare ? s.k : ''}</span>`;
const tile = (m, n, i, bare) => `<span class="pw-tile" style="--d:${(i * 0.05).toFixed(2)}s">${SONGS.slice(0, n).map((s, k) => pip(s, m & (1 << k), bare)).join('')}</span>`;
const setTile = (text, cls, i) => `<span class="pw-tile ${cls}" style="--d:${(i * 0.05).toFixed(2)}s">${text}</span>`;

/** Rows 1-3-3-1 of tiles from a list of eight masks. */
const rows8 = (list, f) => [[0], [1, 2, 3], [4, 5, 6], [7]].map((r) => `<div class="pw-row">${r.map((i) => f(list[i], i)).join('')}</div>`).join('');

function squares(p) {
  const n = 2 ** p, cols = 2 ** Math.ceil(p / 2), rows = Math.ceil(n / cols), c = 300 / cols, gap = Math.max(0.6, c * 0.14);
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = (i % cols) * c, y = Math.floor(i / cols) * c, s = (c - gap).toFixed(2);
    d += `M${x.toFixed(2)} ${y.toFixed(2)}h${s}v${s}h-${s}z`;
  }
  return `<svg class="pw-grid pw-pop" viewBox="0 0 300 ${(rows * c).toFixed(1)}" aria-hidden="true"><path d="${d}" style="fill:var(--sim-series-1)"/></svg>`;
}

export class PlaylistPickerScenePower extends withBeats(DomSimulation) {
  static WIDTH = 640;
  static HEIGHT = 485;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 560;
  static FIT = true;
  static BEAT_STEP_MAP = [0, 1, 2, 3, 4].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'A shelf of playlist tiles. Each tile shows one slot per song, full when the song is in and hollow when it is out. Chips below light tiles or choose a number of songs.';
  static CONTROLS = [];

  tl = tapLight({ label: 'Tap to light', chips: [], onChange: () => this.show(false) });

  async setup() {
    await super.setup();
    this.render({ css: PHONE_TARGETS + SIM_LOOK_DOM_CSS + CSS, rootClass: 'sl-backdrop sl-backdrop--grid', html: '<div class="pw" data-pw></div>' });
    applyToneInks(this.root);
    this.tl.mount(this.root, this);
    this.onStep(this.stepIndex ?? 0);
  }

  destroy() { this.tl.destroy(); super.destroy(); }

  onStep(step) {
    const S = STAGES[step];
    this.tl.set({ chips: S.chips, lit: S.lit, disabled: false });
    this.show(true);
  }

  figure(step) {
    const tl = this.tl;
    if (step === 0) {
      const legend = `<div class="pw-legend">${SONGS.slice(0, 3).map((s) => `<span>${pip(s, true)}${s.n}</span>`).join('')}</div>`;
      return { fig: `${legend}<div class="pw-shelf" data-narr="shelf">${rows8(bySize(3), (m, i) => tile(m, 3, i))}</div>`, read: '8 tiles: 1 + 3 + 3 + 1' };
    }
    if (step === 1) {
      const lit = tl.has('a');
      const off = tl.has('letter');
      const tiles = [[EMPTY, 0], ['{a}', 1], ['{b}', 2], ['{a, b}', 3]].map(([t, i]) => setTile(t, `${lit && i === 1 ? 'pw-tile--lit' : ''} ${off || (lit && i !== 1) ? 'pw-tile--off' : ''}`, i)).join('');
      const loose = off ? `<div class="pw-loose pw-pop"><span class="pw-tile pw-tile--lit" style="--pw-l:var(--sim-series-5)">a</span></div>` : '<div class="pw-loose"></div>';
      return { fig: `<div class="pw-shelf" data-narr="shelf"><div class="pw-row">${tiles}</div></div>${loose}`, read: off ? `a ${NOT_IN} P(D): no tile is the letter a` : `{a} ${IN} P(D): it is a tile` };
    }
    if (step === 2) {
      const list = bySize(3);
      const half = (cls, title, plus) => `<div class="pw-half ${cls}"><h3>${title}</h3><div class="pw-mini">${list.map((m, i) => tile(m + plus, 4, i + (plus ? 8 : 0), true)).join('')}</div></div>`;
      const legend = `<div class="pw-legend">${SONGS.map((s) => `<span>${pip(s, true)}${s.n}</span>`).join('')}</div>`;
      return { fig: `${legend}<div class="pw-two">${half('', 'without Nimbus', 0)}${half('pw-half--with', 'with Nimbus', 8)}</div>`, read: `8 + 8 = 16 = ${supHtml('2', 4)}` };
    }
    if (step === 3) {
      const p = Number(tl.chip()?.id?.slice(1) ?? 0);
      if (!p) return { fig: '', read: 'Tap a number of songs' };
      if (p === 100) return { fig: `<div class="pw-shelf pw-pop" data-narr="shelf"><div class="pw-row">${setTile('No picture can hold it', 'pw-tile--lit', 0)}</div></div>`, read: `${supHtml('2', 100)} has 31 digits` };
      return { fig: squares(p), read: `${supHtml('2', p)} = ${2 ** p}` };
    }
    const names = [EMPTY, '{0}', '{1}', '{2}', '{0, 1}', '{0, 2}', '{1, 2}', '{0, 1, 2}'];
    const whole = tl.has('whole'), proper = tl.has('proper');
    const f = (_m, i) => {
      const full = i === 7;
      const lit = (full && whole) || (!full && proper);
      const off = (full && proper) || (!full && whole);
      return `<span class="pw-tile ${lit ? 'pw-tile--lit' : ''} ${off ? 'pw-tile--off' : ''}" style="--d:${(i * 0.05).toFixed(2)}s;${full ? '--pw-l:var(--sim-series-5)' : ''}">${names[i]}</span>`;
    };
    return { fig: `<div class="pw-shelf" data-narr="shelf">${rows8(names, f)}</div>`, read: whole ? `A itself takes ⊆, not ⊂` : `${supHtml('2', 3)} - 1 = 7 proper subsets` };
  }

  show(arrive) {
    const host = this.root?.querySelector?.('[data-pw]');
    if (!host) return;
    const step = this.stepIndex ?? 0, S = STAGES[step], F = this.figure(step);
    host.className = `pw${arrive ? ' pw-in' : ''}`;
    host.innerHTML = `<div class="pw-head">${S.head}</div>${F.fig}<div class="pw-read">${F.read}</div>`;
    this.relayout();
  }

  testState() { return { stage: this.stepIndex ?? 0, lit: this.tl.lit().join(',') }; }
}
