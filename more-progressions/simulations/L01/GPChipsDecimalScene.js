/**
 * GPChipsDecimalScene - L01 s09 (1 beat(s)). The board is GPChipsBase.js (MODE 'dec'); see its header for what each beat shows.
 * Colours are tokens only (ProgKit). ASCII only.
 */
import { GPChipsBase } from './GPChipsBase.js';

const MAIN = [[{ idx: 0, dwellMs: null }]];

export class GPChipsDecimalScene extends GPChipsBase {
  static MODE = 'dec';
  static PORTRAIT_HEIGHT = 350;
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 1: MAIN };
  static ARIA_LABEL = 'The series 0.4 + 0.12 + 0.036 + ... has a = 0.4 and r = 0.3. Two terms: 0.4 + 0.12 = 0.52, shown on a bar from 0 to 1.';
}
