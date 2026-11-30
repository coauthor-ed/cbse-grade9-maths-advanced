/**
 * NestedRingsScene-subset - sets L08 blk-l08-s02. Book 1.7: Y is your class, X is the students of your
 * class within 5 km. Ring X sits inside ring Y, with five named students at their real distances.
 *   b0 X is a subset of Y, and the pair that separates "in" from "inside": Tara in X, {Tara} a subset of X.
 *   b1 the direction: X in Y is true; Y in X fails at Rohan.
 *   b2 proper: Rohan and Kabir are what make X a proper subset.
 *   b3 the same picture with numbers: multiples of 4 inside the even numbers.
 * The chips go from symbol to figure. A beat presets the chip its sentence names.
 */
import { SvgScene, chip, fill, stroke, tone } from 'simulations/base/kit/SimSvg.js';
import { vennSvg, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { tapLight } from 'simulations/base/kit/TapLight.js';
import { tagEach, tagFirst } from 'simulations/base/kit/SimNarration.js';
import { IN, SUB, PSUB, RB_CSS, STUDENTS, classVenn, studentSpots, litPath } from './RingsInBoxBase.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const NOT_SUB_LABEL = '\u2288';
const STAGES = [
  {
    head: 'X is a subset of Y', chips: [
      { id: 'sub', label: `X ${SUB} Y`, say: 'X is a subset of Y', targets: ['X', 'tara', 'meera', 'isha'], tone: 1 },
      { id: 'in', label: `Tara ${IN} X`, say: 'Tara is an element of X', targets: ['tara'], tone: 1 },
      { id: 'set', label: `{Tara} ${SUB} X`, say: 'the set holding Tara is a subset of X', targets: ['mini', 'tara'], tone: 1 },
    ], lit: 'sub',
    read: { sub: 'Every name in X is in Y', in: 'Tara is one member of X', set: 'A set that holds Tara sits inside X' },
  },
  {
    head: 'Watch the direction', chips: [
      { id: 'sub', label: `X ${SUB} Y`, say: 'X is a subset of Y', targets: ['X', 'tara', 'meera', 'isha'], tone: 1 },
      { id: 'not', label: `Y ${NOT_SUB_LABEL} X`, say: 'Y is not a subset of X', targets: ['Yonly', 'rohan'], tone: 4 },
    ], lit: 'not',
    read: { sub: 'Every name in X is in Y', not: 'Rohan is in Y and not in X' },
  },
  {
    head: 'A proper subset', chips: [
      { id: 'proper', label: `X ${PSUB} Y`, say: 'X is a proper subset of Y', targets: ['Yonly', 'rohan', 'kabir'], tone: 4 },
      { id: 'self', label: `Y ${SUB} Y`, say: 'Y is a subset of Y', targets: ['X', 'Yonly', 'tara', 'meera', 'isha', 'rohan', 'kabir'], tone: 4 },
    ], lit: 'proper',
    read: { proper: 'Rohan and Kabir make X and Y different', self: 'Every set is a subset of itself' },
  },
  {
    head: 'Multiples of 4 inside the evens', chips: [
      { id: 'inner', label: '4, 8, 12, ...', say: 'the multiples of 4', targets: ['X'], tone: 1 },
      { id: 'band', label: '2, 6, 10, ...', say: 'even numbers that are not multiples of 4', targets: ['Yonly'], tone: 4 },
    ], lit: 'band',
    read: { inner: 'Each of these is also even', band: 'Even, and not multiples of 4' },
  },
];
const CLASS = { X: 'X: within 5 km', Y: 'Y: your class' };
const NUMS = { X: 'multiples of 4', Y: 'even numbers' };
const INNER = [4, 8, 12], BAND = [2, 6, 10, 14];
const STUDENT_NARR = { tara: 'student-tara', meera: 'student-meera', isha: 'student-isha', rohan: 'student-rohan', kabir: 'student-kabir' };

/** Add data-narr to the kit's ring-label chip with this text (attribute only). */
function tagLabelChip(over, text, id) {
  const at = over.indexOf(`>${text}<`);
  if (at < 0) return over;
  const start = over.lastIndexOf('<span', at);
  if (start < 0) return over;
  return over.slice(0, start + 5) + ` data-narr="${id}"` + over.slice(start + 5);
}

export class NestedRingsSceneSubset extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 530;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 560;
  static BEAT_STEP_MAP = [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'Ring X inside ring Y with five named students, then multiples of 4 inside the even numbers. Chips of notation light the part of the rings they name.';
  static CONTROLS = [];

  tl = tapLight({ label: 'Claims about the two rings', chips: STAGES[0].chips, onChange: () => this.repaint() });

  css() { return PHONE_TARGETS + VENN_CSS + RB_CSS; }
  stageHeight(st) { return st.portrait ? 346 : 372; }

  async setup() { await super.setup(); this.tl.mount(this.root, this); this.repaint(); }
  destroy() { this.tl.destroy(); super.destroy(); }

  enter(step) { const S = STAGES[step]; this.tl.set({ chips: S.chips, lit: S.lit, disabled: false }); }

  paint(st) {
    const step = this.stepIndex ?? 0, S = STAGES[step], tl = this.tl, figH = st.H - 40;
    const g = classVenn(st, figH, step === 3 ? NUMS : CLASS), V = g.V;
    const v = vennSvg(V, { box: false, tones: { X: 1, Y: 4 }, tint: 0.1 });
    const rc = v.svg.split('<circle').length - 1;   // the last two circles are the ring lines
    let svg = tagEach(v.svg, 'circle', [...Array(Math.max(0, rc - 2)).fill(''), 'ring-x', 'ring-y']), over = v.over;
    over = tagLabelChip(over, V.rings[0].label, 'ring-x');
    over = tagLabelChip(over, V.rings[1].label, 'ring-y');
    if (tl.has('X')) svg += litPath(V.region(3).path, 1);
    if (tl.has('Yonly')) svg += litPath(V.region(2).path, 4);
    const put = (id, text, p, ton) => {
      const lit = tl.has(id), off = tl.off(id);
      over += `<span style="opacity:${off ? 0.35 : 1}">${tagFirst(chip(text, p.x, p.y, { tone: lit ? ton : 'plain' }), STUDENT_NARR[id] ?? '')}</span>`;
    };
    if (step === 3) {
      INNER.forEach((n, i) => { over += chip(String(n), g.inner.x, g.inner.y - 20 + i * 34, { tone: tl.has('X') ? 1 : 'plain' }); });
      BAND.forEach((n, i) => { over += chip(String(n), g.band.x + (i % 2 ? 24 : -24), g.band.y - 34 + Math.floor(i / 2) * 44, { tone: tl.has('Yonly') ? 4 : 'plain' }); });
    } else {
      const spots = studentSpots(g);
      for (const s of STUDENTS) put(s.id, s.inX ? s.name : `${s.name} ${s.km} km`, spots[s.id], s.inX ? 1 : 4);
      if (tl.has('mini')) {
        const p = spots.tara;
        svg += `<rect x="${p.x - 50}" y="${p.y - 22}" width="100" height="44" rx="22" ${fill(`color-mix(in oklab, ${tone(1)} 22%, transparent)`)}/>`
          + `<rect x="${p.x - 50}" y="${p.y - 22}" width="100" height="44" rx="22" ${stroke(tone(1), 4)}/>`;
      }
    }
    const said = S.read[tl.chip()?.id] ?? '';
    if (said) over += `<div class="rb-read rb-pop" style="top:${figH + 2}px">${said}</div>`;
    return { svg, over, head: chip(S.head, 0, 0, { tone: 'plain', size: 'big', static: true }) };
  }

  testState() { return { stage: this.stepIndex ?? 0, lit: this.tl.lit().join(',') }; }
}
