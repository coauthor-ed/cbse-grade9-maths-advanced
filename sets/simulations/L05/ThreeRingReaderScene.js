/**
 * ThreeRingReaderScene - L05 s05 (Ex 1.3 Q5). One box, three rings, twelve numbers. Notation chips light the
 * regions of an expression and its numbers; the worked line lists the members. Each beat offers the chips its
 * sentence uses and lights the part it names, so landing on any beat is right.
 *   beat 0  A', B'
 *   beat 1  (A n B)' lit; A' u B' lights the same regions; A' n B' is the wrong reading
 *   beat 2  A n B n C = {5}
 *   beat 3  A, B u C, then A n (B u C) = {4, 5, 8}
 * Built on SvgScene and TapLight. It no longer uses VennRegionsBase: one lit state from beat + chips, no layers.
 * Base class: SvgScene.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, vennSvg, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { tapLight } from 'simulations/base/kit/TapLight.js';
import { litRegionsSvg, SAY_CSS } from '../L04/LitRegions.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const MAP = [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]);
const INT = '\u2229', UNI = '\u222a', P = '\u2032';
const MEMBERS = { 1: [1, 11], 2: [2], 4: [6, 9], 3: [4], 5: [8], 6: [3], 7: [5], 0: [7, 10, 13] };
const c = (id, label, expr, say, tone) => ({ id, label, say, targets: [expr], tone });
const CH = {
  ap: c('ap', `A${P}`, "A'", 'A complement', 1),
  bp: c('bp', `B${P}`, "B'", 'B complement', 4),
  abp: c('abp', `(A ${INT} B)${P}`, "(A&B)'", 'A intersection B, complement'),
  aub: c('aub', `A${P} ${UNI} B${P}`, "A'|B'", 'A complement union B complement'),
  anb: c('anb', `A${P} ${INT} B${P}`, "A'&B'", 'A complement intersection B complement'),
  ab: c('ab', `A ${INT} B`, 'A&B', 'A intersection B'),
  bc: c('bc', `B ${INT} C`, 'B&C', 'B intersection C'),
  abc: c('abc', `A ${INT} B ${INT} C`, 'A&B&C', 'A intersection B intersection C'),
  a: c('a', 'A', 'A', 'A', 1),
  buc: c('buc', `B ${UNI} C`, 'B|C', 'B union C'),
  anbuc: c('anbuc', `A ${INT} (B ${UNI} C)`, 'A&(B|C)', 'A intersection, B union C'),
};
const BEATS = [
  { chips: ['ap', 'bp'], lit: null, head: 'One picture, twelve numbers' },
  { chips: ['ap', 'bp', 'abp', 'aub', 'anb'], lit: 'abp', head: 'Not in both' },
  { chips: ['ab', 'bc', 'abc'], lit: 'abc', head: 'The middle number' },
  { chips: ['a', 'buc', 'anbuc'], lit: 'anbuc', head: 'A first, then B or C' },
];

export class ThreeRingReaderScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static CONTROLS = [];
  static HEIGHT = 430;
  static PORTRAIT_HEIGHT = 590;
  static ARIA_LABEL = 'A box U holding three overlapping rings A, B and C with twelve numbers in eight regions. Notation chips light the regions of an expression and the line lists its members.';

  tl = tapLight({ label: 'Set expressions', chips: [], onChange: (lit, ch) => this.onChip(ch) });

  css() { return PHONE_TARGETS + VENN_CSS + SAY_CSS + '.trr-dim { opacity: 0.45; } .say-line { font-size: var(--sim-text-xl); }'; }
  stageHeight(st) { return st.portrait ? 390 : 352; }

  async setup() {
    await super.setup();
    this.root.classList.add('say-side');
    this._line = document.createElement('div');
    this._line.className = 'say-line';
    this.root.appendChild(this._line);
    this._tlBox = document.createElement('div');
    this._tlBox.className = 'say-tl';
    this.root.appendChild(this._tlBox);
    this.tl.mount(this._tlBox, this);
    this.enter(this.stepIndex ?? 0);
    this.repaint();
  }
  destroy() { this.tl.destroy(); super.destroy(); }

  enter(step) {
    const b = BEATS[step];
    this.tl.set({ chips: b.chips.map((k) => CH[k]), lit: b.lit ? [b.lit] : null });
  }

  /** The find: the learner has tapped both sides of the law and seen them light the same regions. */
  onChip(ch) {
    this.repaint();
    if (this.stepIndex !== 1 || !ch) return;
    this._seen = this._seen ?? new Set(['abp']);
    this._seen.add(ch.id);
    if (this._seen.has('aub') && !this._found) { this._found = true; const a = this.spec(this.sv).region(0).anchor; this.celebrate(a.x, a.y); }
  }

  spec(st) {
    const key = `${st.W}|${st.H}`;
    if (this._vk === key) return this._v;
    const box = { x: 8, y: 6, w: st.W - 16, h: st.H - 14 };
    this._v = vennSpec({ box, rings: [{ id: 'A', label: 'A' }, { id: 'B', label: 'B' }, { id: 'C', label: 'C' }], overlap: 0.42, pad: 12, labelRoom: 24 });
    this._vk = key;
    return this._v;
  }

  litMasks(V) {
    const out = new Set();
    for (const e of this.tl.lit()) for (const m of V.exprMask(e)) if (V.region(m)) out.add(m);
    return out;
  }

  members(lit) { return Object.keys(MEMBERS).filter((m) => lit.has(Number(m))).flatMap((m) => MEMBERS[m]).sort((a, b) => a - b); }

  paint(st) {
    const V = this.spec(st), lit = this.litMasks(V), step = this.stepIndex ?? 0;
    const out = vennSvg(V, { boxLabel: 'U' });
    out.svg += litRegionsSvg(V, [...lit]);
    for (const m of Object.keys(MEMBERS)) {
      const mk = Number(m), nums = MEMBERS[m];
      const pts = V.slots(mk, nums.length, mk ? { r: 16, gap: 8 } : { r: 16, gap: 8, from: { x: V.box.x + 34, y: V.box.y + V.box.h - 62 } });
      pts.forEach((p, i) => {
        out.over += chip(String(nums[i]), p.x, p.y, { tone: 'plain', cls: `vn-count${lit.size && !lit.has(mk) ? ' trr-dim' : ''}` });
      });
    }
    const ch = this.tl.chip();
    if (this._line) {
      this._line.textContent = ch ? `${ch.label} = {${this.members(lit).join(', ')}}` : 'tap a set';
    }
    return { svg: out.svg, over: out.over, head: chip(BEATS[step].head, 0, 0, { tone: 'plain', size: 'big', static: true }) };
  }

  pointerDown() { return false; }

  testState() { const V = this.spec(this.sv); return { stage: this.stepIndex, lit: this.tl.lit(), members: this.members(this.litMasks(V)).join(',') }; }
}
