/**
 * GPChipsFormsScene - L01 s06 (2 beat(s)). The board is GPChipsBase.js (MODE 'forms'); see its header for what each beat shows.
 * Colours are tokens only (ProgKit). ASCII only.
 */
import { GPChipsBase } from './GPChipsBase.js';

const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];

export class GPChipsFormsScene extends GPChipsBase {
  static MODE = 'forms';
  static PORTRAIT_HEIGHT = 330;
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 2: MAIN };
  static ARIA_LABEL = 'Multiply top and bottom by -1: a(1 - r^n) over (1 - r) equals a(r^n - 1) over (r - 1); use this form when r > 1. When r = 1 every term is a: 5 + 5 + 5 + 5 = 4 x 5 = 20, and S n = n a.';
}
