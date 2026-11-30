import { ArcadeMatchScene } from 'simulations/base/kit/ArcadeMatchScene.js';
import { WORDS_MATCH } from './SetsDeck.js';

// The stub plays the seven core rows in the rounds and keeps the three myths for
// the boss round, so the myths stay out of the queue and out of the bubbles
// that drift past; bossPool puts them back when the boss round starts.
const CORE = WORDS_MATCH.pairs.filter((p) => !p.myth);
const MYTHS = WORDS_MATCH.pairs.filter((p) => p.myth);

// Set symbols and filter words matched to their plain meanings, bubbles skin.
export class SetWordsMatchArcadeScene extends ArcadeMatchScene {
  static ARIA_LABEL = 'Set words match: a set symbol or filter word waits at the bottom; pop the bubble with its plain meaning as the bubbles float past.';
  static CONFIG = { ...WORDS_MATCH, pairs: CORE, title: 'Set words match', ask: 'Pop the bubble that matches', skin: 'bubbles', rounds: 12 };

  /** Core rows in the rounds, plus the three myth claims for the boss round. */
  bossPool() { return [...CORE, ...MYTHS]; }
}
