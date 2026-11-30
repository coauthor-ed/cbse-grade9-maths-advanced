import { ArcadeSortScene } from 'simulations/base/kit/ArcadeSortScene.js';
import { SLOPE_TYPE_DECK } from '../L03/GridDashDeck.js';

// Four kinds of slope: lines ride the belt into the crate they belong in.
export class SlopeTypeSortScene extends ArcadeSortScene {
  static ARIA_LABEL = 'Sort the slopes: lines come one at a time; tap the bin for the slope of each line: positive, negative, zero or undefined.';
  static CONFIG = {
    ...SLOPE_TYPE_DECK,
    title: 'Sort the Slopes',
    how: 'Tap the bin for the slope of each line before it drops off the end.',
    skin: 'belt',
    rounds: 12,
  };

  /**
   * The menu shows one line from three different bins. The deck's first
   * items are all positive slopes, which would hint at an answer before the run.
   */
  menuSample() {
    const seen = new Set();
    const out = [];
    for (const it of this.cfg.items || []) {
      const g = [].concat(it.is || [])[0];
      if (!g || seen.has(g)) continue;
      seen.add(g);
      out.push(it);
      if (out.length === 3) break;
    }
    return out;
  }

  // The mix-up card is translucent, so the belt item showed through it and landed
  // on the evidence line. While the card is up the tokens are hidden; the card
  // itself names the line, so nothing is lost.
  // The engine's small "next" chip (the one token drawn with a single line) is
  // 172 px wide and its face disc took a third of that, so a long line was cut
  // mid-number: "(2, 0) to (5,...". Without the face the whole name fits on one
  // line, and the preview no longer wears the live item's face.
  drawToken(ctx, c, item, cx, cy, w, h, o = {}) {
    if (this.phase === 'why') return;
    // No face on any token: the one-world rule is no faces on lines.
    super.drawToken(ctx, c, item, cx, cy, w, h, { ...o, face: false });
  }
}
