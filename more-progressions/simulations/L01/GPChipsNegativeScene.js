/**
 * GPChipsNegativeScene - L01 s08 (2 beat(s)). The board is GPChipsBase.js (MODE 'neg'); see its header for what each beat shows.
 * Colours are tokens only (ProgKit). ASCII only.
 */
import { GPChipsBase } from './GPChipsBase.js';

const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];

export class GPChipsNegativeScene extends GPChipsBase {
  static MODE = 'neg';
  static PORTRAIT_HEIGHT = 330;
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 2: MAIN };
  static ARIA_LABEL = 'The series 6 - 3 + 3/2 - ... has a = 6 and r = -1/2, so S n = 4[1 - (-1/2)^n]. Three terms: running totals 6, 3, 4.5, and 4(1 + 1/8) = 4.5 too.';
}
