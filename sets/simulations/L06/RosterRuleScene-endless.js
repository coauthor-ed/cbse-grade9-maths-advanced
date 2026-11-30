/**
 * RosterRuleScene-endless - L06 s08. beat 0 three dots: multiples of 5 and fractions as cases; beat 1 prime and
 * composite: nothing passes; beat 2 three open questions.
 * Base chain: extends DomSimulation, via ./RosterRuleBase.js
 */
import { fracHtml } from 'simulations/base/kit/SimText.js';
import { RosterRuleBase, BAR, DOTS } from './RosterRuleBase.js';

const f = fracHtml;
const pc = (n, p) => ({ id: `p${n}`, label: String(n), say: `number ${n}`, pass: false, test: n === 1 ? '1 is neither prime nor composite' : `${n} is ${p ? 'prime, not composite' : 'composite, not prime'}: fails` });

export class RosterRuleSceneEndless extends RosterRuleBase {
  static BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'A card with an endless list written with three dots, a rule that nothing passes, and three open questions.';
  static BEATS = [
    { head: 'A list that runs on', cases: [{ value: 'five', label: 'multiples of 5' }, { value: 'frac', label: 'fractions' }],
      casesCards: {
        five: [{ html: `{5, 10, 15, 20, ${DOTS}}`, tag: 'the three dots: the same pattern carries on' }],
        frac: [{ html: `{${f(1, 2)}, ${f(2, 3)}, ${f(3, 4)}, ${f(4, 5)}, ${DOTS}}`, tag: 'still roster form' }, { html: `{x${BAR}x = ${f('n', 'n + 1')}, n a natural number}`, long: true, tag: 'set-builder form' }],
      },
      casesLine: { five: 'no last member', frac: 'no last member' } },
    { head: 'A list that never starts', cards: [{ html: `{x${BAR}x is prime and composite}`, long: true, narr: 'rule' }, { html: '{ &nbsp; &nbsp; }', tag: 'nothing to write', narr: 'empty' }], chips: [pc(1), pc(2, true), pc(3, true), pc(4, false), pc(6, false)], line: 'test any number' },
    { head: 'Three questions', cards: [
      { html: `{5, 10, 15, ${DOTS}}`, long: true, tag: 'When does a list really stop?' },
      { html: '{ &nbsp; &nbsp; }', long: true, tag: 'What is a set with nothing in it?' },
      { html: 'real numbers between 2 and 5', long: true, tag: 'Can this be listed at all?' },
    ], line: '' },
  ];
}
