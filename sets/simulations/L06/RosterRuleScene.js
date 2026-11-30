/**
 * RosterRuleScene - L06 s05: one set in two writings. beat 0 V in roster form; beat 1 the rule, read aloud; beat 2 a
 * toggle between {5, 7, 9, 11} and its rule. Tapping a candidate runs it through the rule; 3 and b fail on purpose.
 * Base chain: extends DomSimulation, via ./RosterRuleBase.js
 */
import { RosterRuleBase, BAR } from './RosterRuleBase.js';

const LE = '\u2264', OK = 'yes', NO = 'no';
const VOWEL = ['a', 'e', 'o', 'u'].map((v) => ({ id: v, label: v, say: `letter ${v}`, test: `${v} is a vowel: it is in the set`, pass: true }));
const LETTERS = [...VOWEL, { id: 'b', label: 'b', say: 'letter b', test: 'b is not a vowel: it stays out', pass: false }];
const ODD = (n, odd, lo, hi) => ({ id: `n${n}`, label: String(n), say: `number ${n}`, pass: odd && lo && hi,
  test: `${n}: odd ${odd ? OK : NO}, 3 < ${n} ${lo ? OK : NO}, ${n} ${LE} 11 ${hi ? OK : NO}` });
const NUMS = [ODD(3, true, false, true), ODD(5, true, true, true), ODD(7, true, true, true), ODD(8, false, true, true), ODD(11, true, true, true), ODD(13, true, true, false)];
const BAR_N = BAR.replace('<span ', '<span data-narr="bar" ');
const RULE = `{x${BAR_N}x is an odd natural number, 3 &lt; x ${LE} 11}`;

export class RosterRuleScene extends RosterRuleBase {
  static BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'A card showing one set in two writings: the roster form and the rule. Candidates can be tapped to run them through the rule.';
  static BEATS = [
    { head: 'Roster form', cards: [{ html: 'V = {a, e, i, o, u}', tag: 'every element, listed' }], chips: LETTERS, line: 'tap a letter' },
    { head: 'Set-builder form', cards: [{ html: `{x${BAR_N}x is a vowel of the English alphabet}`, long: true, tag: 'the bar reads: such that' }], chips: LETTERS, line: 'tap a letter' },
    { head: 'One set, two ways', cases: [{ value: 'rule', label: 'rule' }, { value: 'list', label: 'list' }],
      casesCards: { rule: [{ html: RULE, long: true, tag: 'set-builder form' }], list: [{ html: '{5, 7, 9, 11}', tag: 'roster form' }] },
      chips: NUMS, casesChips: { rule: NUMS, list: NUMS }, casesLine: { rule: 'test a number', list: 'test a number' } },
  ];
}
