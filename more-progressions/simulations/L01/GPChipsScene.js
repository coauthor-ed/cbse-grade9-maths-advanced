/**
 * GPChipsScene - L01 s01 (3 beat(s)). The board is GPChipsBase.js (MODE 'intro'); see its header for what each beat shows.
 * Colours are tokens only (ProgKit). ASCII only.
 */
import { GPChipsBase } from './GPChipsBase.js';

const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];

export class GPChipsScene extends GPChipsBase {
  static MODE = 'intro';
  static PORTRAIT_HEIGHT = 330;
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 3: MAIN };
  static ARIA_LABEL = 'A geometric progression: 5, 15, 45, 135, each term 3 times the one before, so a = 5 and r = 3. Then 4, -2, 1, -1/2 with r = -1/2. Then 3, 6, 12 and so on: 7 steps of times 2 reach the 8th term, 3 x 2 to the 7 = 384, and t n = a r to the n - 1.';
}
