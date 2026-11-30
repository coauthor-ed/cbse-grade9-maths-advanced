/**
 * NestedRingsScene-emptiest - sets L08 blk-l08-s04. The subset test, run on the two class rings.
 * A chip chooses the claim. The test walks through the members of the left set, one at a time, and asks
 * if each is in the right set. Y against X stops at Rohan (the case that fails); the empty set has no
 * member to walk through, so it cannot fail; X against X finds every member.
 */
import { SvgScene, chip, liveChip } from 'simulations/base/kit/SimSvg.js';
import { vennSvg, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { tapLight } from 'simulations/base/kit/TapLight.js';
import { SUB, EMPTY, RB_CSS, NOT_SUB, STUDENTS, classVenn, studentSpots, litPath } from './RingsInBoxBase.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const NOT_SUB_LABEL = '\u2288';
const STEP_S = 0.34;
const X = STUDENTS.filter((s) => s.inX);
const TESTS = {
  yx: { head: 'Any member of Y not in X?', walk: [...X, STUDENTS[3]], in: (s) => s.inX, answer: `Yes: Rohan, so Y ${NOT_SUB} X` },
  xy: { head: 'Any member of X not in Y?', walk: X, in: () => true, answer: `No, so X ${SUB} Y` },
  ex: { head: `Any member of ${EMPTY} not in X?`, walk: [], in: () => true, answer: `No member to test, so ${EMPTY} ${SUB} X` },
  xx: { head: 'Any member of X not in X?', walk: X, in: () => true, answer: `No, so X ${SUB} X` },
};
const CHIPS = [
  { id: 'yx', label: `Y ${SUB} X ?`, say: 'is Y a subset of X?', targets: ['yx'], tone: 4 },
  { id: 'xy', label: `X ${SUB} Y ?`, say: 'is X a subset of Y?', targets: ['xy'], tone: 1 },
  { id: 'ex', label: `${EMPTY} ${SUB} X ?`, say: 'is the empty set a subset of X?', targets: ['ex'], tone: 5 },
  { id: 'xx', label: `X ${SUB} X ?`, say: 'is X a subset of X?', targets: ['xx'], tone: 1 },
];
const BEAT_TEST = ['yx', 'ex', 'xx'];

export class NestedRingsSceneEmptiest extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 530;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 560;
  static BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'The subset test on two rings: a chip chooses a claim, and the test walks through the members of the left set and stops at the first one missing from the right set.';
  static CONTROLS = [];

  tl = tapLight({ label: 'Claims to test', chips: CHIPS, onChange: () => this.test() });

  css() { return PHONE_TARGETS + VENN_CSS + RB_CSS; }
  stageHeight(st) { return st.portrait ? 346 : 372; }

  async setup() { await super.setup(); this.tl.mount(this.root, this); this.test(); }
  destroy() { this.tl.destroy(); super.destroy(); }

  enter(step) { this.tl.set({ lit: BEAT_TEST[step], disabled: false }); this._ran = null; if (this.sv) this.test(); }

  /** The chosen test, read from the lit chip. A released chip leaves the rings at rest. */
  now() { return this.tl.chip()?.id ?? null; }

  test() {
    if (!this.sv) return;
    const id = this.now();
    this.repaint();
    if (id && id !== this._ran) { this._ran = id; this.play((TESTS[id].walk.length + 1) * STEP_S); } else this._ran = id;
  }

  paint(st) {
    const figH = st.H - 40, id = this.now(), T = TESTS[id];
    const g = classVenn(st, figH, { X: 'X: within 5 km', Y: 'Y: your class' });
    const v = vennSvg(g.V, { box: false, tones: { X: 1, Y: 4 }, tint: 0.1 });
    const lit = id === 'yx' ? litPath(g.V.regionPath([2, 3]), 4) : id && id !== 'ex' ? litPath(g.V.region(3).path, 1) : '';
    return { svg: v.svg + lit, over: v.over, head: chip(T?.head ?? 'Tap a claim to test it', 0, 0, { tone: 'plain', size: 'big', static: true, cls: 'rb-head' }) };
  }

  animate(st, t) {
    const figH = st.H - 40, id = this.now(), T = TESTS[id], live = this.live;
    const g = classVenn(st, figH, { X: '', Y: '' }), spots = studentSpots(g);
    const seen = T ? Math.min(T.walk.length, Math.floor(t / STEP_S) + 1) : 0;
    STUDENTS.forEach((s) => {
      const at = T ? T.walk.indexOf(s) : -1;
      const done = at >= 0 && at < seen, ok = done && T.in(s);
      const text = s.inX ? s.name : `${s.name} ${s.km} km`;
      const ton = done ? (ok ? 3 : 5) : 'plain';
      liveChip(live, `st-${s.id}`, text, spots[s.id].x, spots[s.id].y, { tone: ton, alpha: T && at < 0 ? 0.35 : 1 });
    });
    if (T && t >= T.walk.length * STEP_S) {
      const e = live.el('ans', { cls: 'rb-read rb-pop', html: T.answer });
      live.css(e, { top: `${figH + 2}px`, left: '50%' });
    }
  }

  testState() { return { stage: this.stepIndex ?? 0, test: this.now() }; }
}
