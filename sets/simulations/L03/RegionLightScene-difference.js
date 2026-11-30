/**
 * RegionLightScene-difference - blk-l03-s02 (Two Chips on One Box / Tap A - B / Tap B - A / Read the Signs Left
 * to Right). Two rings in a box with five numbers. Chips A - B and B - A light one region each, in the tone of the
 * ring it starts from. The number 2 stays dark in both, because it is in both rings. On the A - B beat two member
 * chips name 5 and 2. The membership signs wait for Lesson 6, so those chips are in words.
 *
 * Base chain: extends SvgScene, via ./VennRegionsBase.js
 */
import { chip } from 'simulations/base/kit/SimSvg.js';
import { VennRegionsBase } from './VennRegionsBase.js';

const MAP = [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]);
const P = 1, I = 3, Q = 2;
const MINUS = '\u2212';
const AMB = { id: 'amb', label: `A ${MINUS} B`, say: 'A minus B', targets: ['A-B'], tone: 1 };
const BMA = { id: 'bma', label: `B ${MINUS} A`, say: 'B minus A', targets: ['B-A'], tone: 4 };
const M5 = { id: 'm5', label: `5 is in A ${MINUS} B`, say: '5 is in A minus B', targets: ['A-B', 'm:5'], tone: 1 };
const M2 = { id: 'm2', label: `2 is not in A ${MINUS} B`, say: '2 is not in A minus B', targets: ['A-B', 'm:2'], tone: 1 };
const TITLES = ['Two chips', 'In A, not in B', 'In B, not in A', 'Two different lists'];
const LIST = { amb: `A ${MINUS} B = {5, 7}`, bma: `B ${MINUS} A = {1, 4}`, m5: `A ${MINUS} B = {5, 7}`, m2: `A ${MINUS} B = {5, 7}` };
const LAYERS = [
  { id: 'amB', label: `A ${MINUS} B`, expr: 'A-B', tone: 1 },
  { id: 'bmA', label: `B ${MINUS} A`, expr: 'B-A', tone: 4 },
];

export class RegionLightSceneDifference extends VennRegionsBase {
  static BEAT_STEP_MAP = MAP;
  static HEIGHT = 540;
  static PORTRAIT_HEIGHT = 620;
  static ARIA_LABEL = 'A box U with two overlapping rings A and B and five numbers. Chips A minus B and B minus A light one region each; '
    + 'the number 2 in the overlap stays dark in both.';

  stageHeight(st) { return st.portrait ? 390 : 390; }

  configure() {
    return {
      rings: [{ id: 'A', label: 'A', labelDeg: -128 }, { id: 'B', label: 'B', labelDeg: -52 }],
      chips: { [P]: [5, 7], [I]: [2], [Q]: [1, 4] }, regionOrder: [P, Q, I], chipR: 22, gap: 9,
      layers: LAYERS, row: false, spec: { pad: 14, labelRoom: 26, overlap: 0.4, axis: 'x' },
      tap: { label: 'Differences', chips: [AMB, BMA] },
    };
  }

  headHtml() {
    const c = this.tl?.chip(), s = this.stepIndex ?? 0;
    const read = c ? LIST[c.id] : s === 3 ? `{5, 7} and {1, 4}` : '';
    return chip(TITLES[s], 0, 0, { tone: 'plain', size: 'big', static: true })
      + (read ? `<span class="vn-read">${read}</span>` : '');
  }

  css() { return `${super.css()}
.vn-read { font: 700 24px/1.1 'Sim Math', var(--sim-font-display, var(--sim-font)), sans-serif; color: var(--sim-label); white-space: nowrap; }
`; }

  beatDefault(step) {
    this.liftAll();
    this.tl?.set({ chips: step === 1 ? [AMB, BMA, M5, M2] : [AMB, BMA], lit: step === 1 ? 'amb' : step === 2 ? 'bma' : null });
    if (step === 3) { this.down('amB'); this.down('bmA'); this._fresh = []; }
  }
}
