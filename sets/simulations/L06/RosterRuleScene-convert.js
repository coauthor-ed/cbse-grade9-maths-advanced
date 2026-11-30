/**
 * RosterRuleScene-convert - L06 s06. beat 0 rule to list by testing candidates; beat 1 small sets still have rules;
 * beat 2 two different rules, one set. Base chain: extends DomSimulation, via ./RosterRuleBase.js
 */
import { fracHtml, rootHtml, overbarHtml, supHtml } from 'simulations/base/kit/SimText.js';
import { RosterRuleBase, BAR } from './RosterRuleBase.js';

const LE = '\u2264', ROOT = '\u221a', SQ = '\u00b2';
const root = (n, r, ok, why) => ({ id: `r${n}`, label: String(n), say: `number ${n}`, pass: ok, test: `${ROOT}${n} ${why}` });
const ROOTS = [root(0, 0, true, '= 0: passes'), root(1, 1, true, '= 1: passes'), root(2, 0, false, 'is not whole: fails'), root(3, 0, false, 'is not whole: fails'), root(4, 2, true, '= 2: passes'), root(9, 3, true, '= 3: passes'), root(16, 4, false, `= 4, more than 3: fails`)];
const sq = (n, ok) => ({ id: `s${n}`, label: String(n).replace('-', '\u2212'), say: `number ${n}`, pass: ok, test: `${String(n).replace('-', '\u2212')} squared is ${n * n}: ${ok ? 'passes' : 'fails'}` });
const two = (n, a, b) => ({ id: `t${n}`, label: String(n), say: `number ${n}`, pass: a && b, test: a ? `${n}: passes both rules` : b ? `${n}: fails one rule` : `${n}: fails both rules` });

export class RosterRuleSceneConvert extends RosterRuleBase {
  static BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'A card with a set in set-builder form and its list; candidates can be tapped to test them.';
  static BEATS = [
    { head: 'From a rule to a list', cards: [{ html: `{x${BAR}${rootHtml('x')} is a whole number ${LE} 3}`, long: true, narr: 'rule' }, { html: '{0, 1, 4, 9}', tag: 'what passes' }], chips: ROOTS, line: 'test a candidate' },
    { head: 'From a list to a rule', cards: [
      { html: `{1, \u22121} = {x${BAR}x is an integer and ${supHtml('x', 2)} = 1}`, long: true },
      { html: `{${fracHtml(2, 3)}} = {x${BAR}x is a fraction equal to ${overbarHtml('0.', '6')}}`, long: true },
    ], chips: [sq(1, true), sq(-1, true), sq(2, false), sq(0, false)], line: 'test a candidate' },
    { head: 'Two rules, one set', cards: [
      { html: `{x${BAR}x is a prime divisor of 6}`, long: true },
      { html: `{x${BAR}x is one of the two consecutive natural numbers that are both prime}`, long: true },
    ], chips: [two(2, true, true), two(3, true, true), two(5, false, false), two(6, false, false)], line: 'both rules give {2, 3}' },
  ];
}
