import { ArcadeSortScene } from 'simulations/base/kit/ArcadeSortScene.js';
import { itemName } from 'simulations/base/kit/ArcadeScene.js';
import { ENDLESS_OR_NOT_SORT } from '../L02/SetsDeck.js';

// Sets sorted into finite, infinite or empty, falling-into-bins skin.
export class EndlessOrNotSortArcadeScene extends ArcadeSortScene {
  static ARIA_LABEL = 'Endless or not: sets fall one at a time; tap finite, infinite or empty before they get away.';
  // fall 11 keeps the drop near seven seconds now that the card starts below
  // the "next" chip's row instead of right under the HUD.
  static CONFIG = { ...ENDLESS_OR_NOT_SORT, title: 'Endless or not?', skin: 'sky', rounds: 12, fall: 11 };

  /**
   * The set names are long ("the integers x with (x - 1)(x + 2)(x - 3) = 0"),
   * so the big card carries three lines and the small "next" chip three more:
   * no set is cut off mid-name, and the long ones read at 14-18 px, not the
   * 12 px floor. The live card (and the card that flies into its bin) is a
   * little wider so it stays the hero of the sky.
   */
  drawToken(ctx, c, item, cx, cy, w, h, o = {}) {
    // The little "next" chip: a taller card with no face disc, so a long set
    // name fits in three lines at 14-17 px instead of being cut off mid-name
    // ("the natural numbers less..."). It still sits clear of the live card.
    if (o.alpha === 0.75 && o.maxLines === 1) {
      super.drawToken(ctx, c, item, cx, cy + 2, 172, 56, { ...o, face: false, maxLines: 3 });
      return;
    }
    if (o.glow || o.mood) { w = 240; h = 76; }
    super.drawToken(ctx, c, item, cx, cy, w, h, { ...o, maxLines: o.maxLines === 1 ? 2 : 3 });
  }

  /** The menu previews the three shortest set names, so no chip is cut off. */
  menuSample() {
    const items = (this.cfg.items || []).slice()
      .sort((a, b) => itemName(a).length - itemName(b).length);
    return items.slice(0, 3);
  }

  /** The card starts below the "next" chip's row, so the two never overlap. */
  _next() {
    super._next();
    const cur = this.play && this.play.cur;
    if (cur && this.cfg.skin === 'sky') cur.y = 175;
  }

  /**
   * The "+12" chip rises from the top of the bin, where the card that is
   * landing lands too: it would sit on the card's first line. Lift it clear.
   */
  right(x, y, item) {
    super.right(x, y - 34, item);
  }
}
