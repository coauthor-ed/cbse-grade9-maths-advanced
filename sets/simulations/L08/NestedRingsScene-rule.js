/**
 * NestedRingsScene-rule - sets L08 blk-l08-s08. A picture and a rule side by side.
 *   b0 a picture of one example: numbers in two rings in U.
 *   b1 place a member x with a tap on a region, tap a chip, and read the two tests for x.
 *   b2 two chips, one region: the picture agrees, and the rule proof waits for L09.
 * Taps on a region go from figure to symbol; chips go from symbol to figure.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, vennSvg, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { tapLight } from 'simulations/base/kit/TapLight.js';
import { IN, CUP, CAP, RB_CSS, litPath } from './RingsInBoxBase.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const NOT_IN = `<span class="tl-not">${IN}</span>`;
const MEMBERS = { 1: [1, 2], 3: [3], 2: [4], 0: [5, 6] };
const inA = (m) => !!(m & 1), inB = (m) => !!(m & 2);
const OPS = {
  a: { label: `x ${IN} A`, say: 'x is in A', expr: 'A', tone: 1, of: inA },
  b: { label: `x ${IN} B`, say: 'x is in B', expr: 'B', tone: 4, of: inB },
  u: { label: `x ${IN} A ${CUP} B`, say: 'x is in A union B', expr: 'A|B', tone: 5, of: (m) => inA(m) || inB(m) },
  i: { label: `x ${IN} A ${CAP} B`, say: 'x is in A intersection B', expr: 'A&B', tone: 5, of: (m) => inA(m) && inB(m) },
  c: { label: `x ${IN} A'`, say: 'x is in the complement of A', expr: "A'", tone: 1, of: (m) => !inA(m) },
  p: { label: `(A ${CUP} B)'`, say: 'the complement of A union B', expr: "(A|B)'", tone: 5, of: (m) => m === 0 },
  q: { label: `A' ${CAP} B'`, say: 'A complement intersection B complement', expr: "(A|B)'", tone: 5, of: (m) => m === 0 },
};
const chipsOf = (ids) => ids.map((id) => ({ id, label: OPS[id].label, say: OPS[id].say, targets: [OPS[id].expr], tone: OPS[id].tone }));
const STAGES = [
  { head: 'A picture shows one example', ids: [], lit: null },
  { head: 'Tap a region to place x', ids: ['a', 'b', 'u', 'i', 'c'], lit: 'u' },
  { head: 'Two names, one region', ids: ['p', 'q'], lit: 'p' },
];

export class NestedRingsSceneRule extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 530;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 560;
  static BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'Two rings A and B in a box U. A tap on a region places a member x; chips of notation light a region and the two tests for x are read below.';
  static CONTROLS = [];

  tl = tapLight({ label: 'Membership tests', chips: [], onChange: () => this.repaint() });

  css() { return PHONE_TARGETS + VENN_CSS + RB_CSS + '.nr-hit { cursor: pointer; }'; }
  stageHeight(st) { return st.portrait ? 340 : 372; }

  async setup() { this._x = 1; await super.setup(); this.tl.mount(this.root, this); this.repaint(); }
  destroy() { this.tl.destroy(); super.destroy(); }

  enter(step) {
    const S = STAGES[step];
    this._x = 1;
    this.tl.set({ chips: chipsOf(S.ids), lit: S.lit, disabled: false });
  }

  spec(st) {
    return vennSpec({ box: { x: 2, y: 2, w: st.W - 4, h: st.H - 48, rx: 16 }, rings: [{ id: 'A', label: 'A' }, { id: 'B', label: 'B' }], overlap: 0.36, labelRoom: 26, axis: 'x' });
  }

  pointerDown(p) {
    if ((this.stepIndex ?? 0) === 0) return false;
    const m = this.spec(this.sv).regionOf(p);
    if (m != null && m !== this._x) { this._x = m; this.repaint(); }
    return false;
  }

  paint(st) {
    const step = this.stepIndex ?? 0, S = STAGES[step], V = this.spec(st), c = this.tl.chip(), op = OPS[c?.id];
    const v = vennSvg(V, { boxLabel: 'U', tint: 0.1 });
    const svg = v.svg + (op ? litPath(V.regionPath([...V.masks(op.expr)]), op.tone) : '');
    let over = v.over;
    if (step === 0) {
      for (const m of [0, 1, 2, 3]) {
        const list = MEMBERS[m], sl = V.slots(m, list.length, { r: 18, gap: 14 });
        list.forEach((n, i) => { over += chip(String(n), sl[i].x, sl[i].y, { tone: 'plain' }); });
      }
    } else {
      const a = V.region(this._x).anchor;
      over += chip('x', a.x, a.y, { tone: 'accent', size: 'big' });
      const yes = (b) => (b ? IN : NOT_IN);
      const line = step === 1
        ? `x ${yes(inA(this._x))} A &nbsp;&nbsp; x ${yes(inB(this._x))} B`
        : (op ? `x ${yes(op.of(this._x))} ${op.label}` : '');
      over += `<div class="rb-read" style="top:${st.H - 40}px">${line}</div>`;
    }
    return { svg, over, head: chip(S.head, 0, 0, { tone: 'plain', size: 'big', static: true }) };
  }

  testState() { return { stage: this.stepIndex ?? 0, x: this._x, lit: this.tl.lit().join(',') }; }
}
