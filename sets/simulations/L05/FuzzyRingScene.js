/**
 * FuzzyRingScene - L05 s07, the closing hook. A ring labelled students who are good at maths and two judges. Five
 * classmates are agreed; three stand on the ring line, because the label never said what it allows.
 * Beat 0: both lists, or each judge's own. Beat 1: the three disputed classmates lit.
 * Base chain: extends SvgScene, via ./FuzzyRingBase.js
 */
import { FuzzyRingBase } from './FuzzyRingBase.js';

export class FuzzyRingScene extends FuzzyRingBase {
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
  static ARIA_LABEL = 'One ring labelled students who are good at maths and eight classmates. Two judges agree about five; three classmates stand on the ring line because the judges placed them differently.';
  static NAMES = ['Asha', 'Bilal', 'Chetan', 'Divya', 'Eshan', 'Fatima', 'Gita', 'Hari'];
  static JUDGES = ['Malini', 'Nasir'];
  static IN = [[0, 1, 2, 3, 4], [0, 1, 2, 5]];
  static LABEL = 'students who are good at maths';
  static HEADS = ['Two judges, one ring', 'Who is really in?'];

  litDisputed(step) { return step === 1; }
}
