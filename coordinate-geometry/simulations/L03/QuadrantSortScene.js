import { ArcadeSortScene } from 'simulations/base/kit/ArcadeSortScene.js';
import { QUADRANT_SORT_DECK } from './GridDashDeck.js';

// Quadrant sign table: points fall into five bins - I, II, III, IV, or on an axis.
export class QuadrantSortScene extends ArcadeSortScene {
  static ARIA_LABEL = 'Sort the points: points fall one at a time; tap the bin for the quadrant the signs of its coordinates put it in, I, II, III or IV, or the On an axis bin when one coordinate is 0.';
  static CONFIG = {
    ...QUADRANT_SORT_DECK,
    title: 'Sort the Points',
    // The bins are the game's own labels, so the how-to names them and says
    // what the falling thing is. It does not give the sign rule away.
    how: 'Each point falls from the top. Tap its quadrant, I, II, III or IV, or On an axis.',
    skin: 'sky',
    rounds: 12,
  };

  /**
   * The menu shows one point from three different bins. The deck's first three
   * items are all quadrant I, which would hint at the answer before the run.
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

  // No face on any token (menu, belt, next chip): the one-world rule is no
  // characters on the plane. Same override as L05/SlopeTypeSortScene.js.
  drawToken(ctx, c, item, cx, cy, w, h, o = {}) {
    super.drawToken(ctx, c, item, cx, cy, w, h, { ...o, face: false });
  }
}
