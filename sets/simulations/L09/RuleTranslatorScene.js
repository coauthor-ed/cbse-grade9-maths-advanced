/**
 * RuleTranslatorScene - courses/sets L09, blk-l09-s02 (7 beats) and blk-l09-s03 (4 beats), one file.
 * A small Venn beside a big four-row table. The rows are the four regions; the table shows only the
 * columns the beat needs. The Venn lights the regions where the beat's expression reads yes, and a chip
 * lights one row and its region: which region does this row mean? Every cell is computed from (in A, in B).
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { vennSpec } from 'simulations/base/kit/SimVenn.js';
import { tapLight } from 'simulations/base/kit/TapLight.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const CUP = '∪', CAP = '∩';
const ROWS = [
  { id: 'both', name: 'The overlap', mask: 3, a: true, b: true },
  { id: 'a', name: 'A only', mask: 1, a: true, b: false },
  { id: 'b', name: 'B only', mask: 2, a: false, b: true },
  { id: 'out', name: 'Outside both', mask: 0, a: false, b: false },
];
const OPS = {
  u: { label: `A ${CUP} B`, of: (a, b) => a || b },
  i: { label: `A ${CAP} B`, of: (a, b) => a && b },
  p: { label: "A'", of: (a) => !a },
  d: { label: 'A - B', of: (a, b) => a && !b },
  ai: { label: `A ${CAP} B'`, of: (a, b) => a && !b },
  up: { label: `(A ${CUP} B)'`, of: (a, b) => !(a || b) },
  pp: { label: `A' ${CAP} B'`, of: (a, b) => !a && !b },
  or: { label: 'not in A, or not in B', of: (a, b) => !a || !b, short: 'not A, or not B' },
  and: { label: 'not in A and not in B', of: (a, b) => !a && !b, short: 'not A and not B' },
};
const S7 = [
  { head: 'Four regions, four answers', ops: [], lit: null },
  { head: `A ${CUP} B: in A or in B`, ops: ['u'], lit: 'out' },
  { head: `A ${CAP} B: in A and in B`, ops: ['i'], lit: 'both' },
  { head: "A': not in A", ops: ['p'], lit: null },
  { head: 'A - B: in A, not in B', ops: ['d'], lit: 'a' },
  { head: 'The same sentence', ops: ['d', 'ai'], lit: 'a' },
  { head: 'The columns agree in all four rows', ops: ['d', 'ai'], lit: null, pair: true },
];
const S4 = [
  { head: `(A ${CUP} B)': the left side`, ops: ['up'], lit: null },
  { head: 'Two readings, one member', ops: ['or', 'and'], lit: 'a' },
  { head: 'The columns agree in all four rows', ops: ['up', 'pp'], lit: null, pair: true },
  { head: 'Every member lands in one row', ops: ['up', 'pp'], lit: null, pair: true },
];
const CHIPS = ROWS.map((r) => ({ id: r.id, label: r.name, targets: [r.id], tone: r.mask === 3 ? 5 : r.mask === 1 ? 1 : r.mask === 2 ? 4 : 3 }));
const COL_NARR = { u: 'col-u', i: 'col-i', p: 'col-p', d: 'col-d', ai: 'col-ai', up: 'col-up', pp: 'col-pp', or: 'col-or', and: 'col-and' };

const TICK = '<svg class="rt-g" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.6 8.4 6 11.8l7.4-8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const DASH = '<svg class="rt-g" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8h8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';

const CSS = `
.rt { display: flex; flex-direction: column; gap: var(--sim-space-2); padding: var(--sim-space-2) var(--sim-space-3) 0; box-sizing: border-box; }
.rt-head { text-align: center; font: 700 var(--sim-text-xl)/1.15 'Sim Math', var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.rt-body { display: grid; grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.5fr); gap: var(--sim-space-3); align-items: center; }
.rt-venn { display: block; width: 100%; height: auto; }
.rt-venn text { font: 700 18px var(--sim-font-display, var(--sim-font)); fill: var(--sim-label); }
.rt-table { width: 100%; border-collapse: separate; border-spacing: 0; background: var(--sim-bg-surface); border: calc(3px * var(--look-rim)) solid var(--sim-stroke); border-radius: var(--sim-radius-md); overflow: hidden; }
.rt-table th, .rt-table td { padding: 5px 3px; text-align: center; height: 40px; box-sizing: border-box; }
.rt-table thead th { font: 700 var(--sim-text-md)/1.1 'Sim Math', var(--sim-font-display, var(--sim-font)); color: var(--sim-label); border-bottom: calc(2px * var(--look-rim)) solid var(--sim-stroke); }
.rt-table thead th.rt-op { color: var(--sim-label); background: color-mix(in oklab, var(--sim-series-5) 16%, var(--sim-bg-surface)); }
.rt-table tbody th { text-align: left; padding-left: 8px; font: 700 var(--sim-text-md)/1.1 var(--sim-font); color: var(--sim-label); white-space: nowrap; }
.rt-table td { color: var(--sim-label-muted); }
.rt-table td.rt-yes { color: var(--sim-good); }
.rt-table td.rt-op { background: color-mix(in oklab, var(--sim-series-5) 8%, var(--sim-bg-surface)); }
.rt-table tr.rt-off > * { opacity: 0.35; }
.rt-table tr.rt-on > * { background: color-mix(in oklab, var(--rt-c) 22%, var(--sim-bg-surface)); }
.rt-table tr.rt-pair td.rt-op { background: color-mix(in oklab, var(--sim-series-3) 20%, var(--sim-bg-surface)); }
.rt-g { width: 22px; height: 22px; display: block; margin: 0 auto; }
.rt-in { animation: rt-pop 0.36s var(--look-spring) both; animation-delay: var(--d, 0s); }
@keyframes rt-pop { from { opacity: 0; scale: 0.6; } to { opacity: 1; scale: 1; } }
.sim-dom-root--portrait .rt { padding: var(--sim-space-2) var(--sim-space-2) 0; }
.sim-dom-root--portrait .rt-head { font-size: var(--sim-text-lg); }
.sim-dom-root--portrait .rt-body { grid-template-columns: minmax(0, 1fr); gap: var(--sim-space-1); }
.sim-dom-root--portrait .rt-venn { max-height: 136px; }
@media (prefers-reduced-motion: reduce) { .rt-in { animation: none; } }
`;

const V = vennSpec({ box: { x: 2, y: 2, w: 256, h: 166, rx: 12 }, pad: 8, labelRoom: 0, overlap: 0.38, axis: 'x', rings: [{ id: 'A' }, { id: 'B' }] });

export class RuleTranslatorScene extends withBeats(DomSimulation) {
  static WIDTH = 760;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 560;
  static FIT = true;
  static ARIA_LABEL = 'A small Venn diagram beside a table. The four rows are the four regions, and each column says if a member in that region is in an expression.';
  static BEAT_STEP_MAP = [0, 1, 2, 3, 4, 5, 6].map((i) => [{ idx: i, dwellMs: null }]);
  static BEAT_MAPS = {
    7: [0, 1, 2, 3, 4, 5, 6].map((i) => [{ idx: i, dwellMs: null }]),
    4: [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]),
  };
  static CONTROLS = [];

  tl = tapLight({ label: 'Regions', chips: CHIPS, onChange: () => this.show(false) });

  async setup() {
    this._mount = 7;
    await super.setup();
    this.render({ css: PHONE_TARGETS + SIM_LOOK_DOM_CSS + CSS, rootClass: 'sl-backdrop sl-backdrop--grid', html: '<div class="rt" data-rt></div>' });
    applyToneInks(this.root);
    this.tl.mount(this.root, this);
    this.onStep(this.stepIndex ?? 0, 0, this._mount);
  }

  destroy() { this.tl.destroy(); super.destroy(); }

  stage() { return (this._mount === 4 ? S4 : S7)[this.stepIndex ?? 0] ?? S7[0]; }

  onStep(step, beat, count) {
    this._mount = count === 4 ? 4 : 7;
    this.tl.set({ lit: this.stage().lit ?? null, disabled: false });
    this.show(true);
  }

  vennHtml(S, litRow) {
    const shown = S.ops.at(-1);
    const op = shown ? OPS[shown] : null;
    const yes = op ? ROWS.filter((r) => op.of(r.a, r.b)) : [];
    let s = '<rect x="2" y="2" width="256" height="166" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-stroke);stroke-width:3"/>';
    for (const r of yes) s += `<path d="${V.region(r.mask).path}" style="fill:color-mix(in oklab, var(--sim-series-5) 34%, transparent);fill-rule:evenodd"/>`;
    if (litRow) s += `<path d="${V.region(litRow.mask).path}" style="fill:none;stroke:var(--sim-label);stroke-width:5;fill-rule:evenodd"/>`;
    V.rings.forEach((r, i) => {
      const n = i ? 4 : 1;
      s += `<circle cx="${r.cx}" cy="${r.cy}" r="${r.r}" style="fill:none;stroke:var(--sim-series-${n});stroke-width:4.5"/>`;
      s += `<text x="${r.cx + (i ? 26 : -26)}" y="${r.cy - r.r + 26}" text-anchor="middle" style="fill:var(--sim-series-${n}-ink)">${r.id}</text>`;
    });
    return `<svg class="rt-venn" viewBox="0 0 260 172" role="img" aria-label="Two rings A and B in a box" data-narr="venn">${s}</svg>`;
  }

  tableHtml(S, litId, arrive) {
    const cols = S.ops.length > 0;   // Focus: columns when there are result columns, else the whole table
    const col = (id) => (cols && id ? ` data-narr="${id}"` : '');
    const heads = S.ops.map((k) => `<th class="rt-op"${col(COL_NARR[k])}>${OPS[k].short ?? OPS[k].label}</th>`).join('');
    const yn = (v, cls, d, id) => `<td class="${cls}${v ? ' rt-yes' : ''}"${col(id)}><span class="${arrive && cls ? 'rt-in' : ''}" style="display:block;--d:${d}s" aria-label="${v ? 'yes' : 'no'}">${v ? TICK : DASH}</span></td>`;
    const rows = ROWS.map((r, i) => {
      const cl = litId ? (litId === r.id ? 'rt-on' : 'rt-off') : (S.pair ? 'rt-pair' : '');
      const tone = CHIPS[i].tone;
      return `<tr class="${cl}" style="--rt-c:var(--sim-series-${tone})"><th scope="row">${r.name}</th>${yn(r.a, '', 0, 'col-a')}${yn(r.b, '', 0, 'col-b')}${S.ops.map((k) => yn(OPS[k].of(r.a, r.b), 'rt-op', (0.06 * i).toFixed(2), COL_NARR[k])).join('')}</tr>`;
    }).join('');
    return `<table class="rt-table"${cols ? '' : ' data-narr="table"'}><thead><tr><th></th><th${col('col-a')}>in A?</th><th${col('col-b')}>in B?</th>${heads}</tr></thead><tbody>${rows}</tbody></table>`;
  }

  show(arrive) {
    const host = this.root?.querySelector?.('[data-rt]');
    if (!host) return;
    const S = this.stage(), id = this.tl.chip()?.id ?? null, row = ROWS.find((r) => r.id === id) ?? null;
    host.innerHTML = `<div class="rt-head">${S.head}</div><div class="rt-body">${this.vennHtml(S, row)}${this.tableHtml(S, id, arrive)}</div>`;
    this.relayout();
  }

  testState() {
    const S = this.stage();
    return { stage: this.stepIndex ?? 0, count: this._mount, ops: S.ops.join(','), columns: S.ops.map((k) => ROWS.map((r) => (OPS[k].of(r.a, r.b) ? 'y' : 'n')).join('')).join('|') };
  }
}
