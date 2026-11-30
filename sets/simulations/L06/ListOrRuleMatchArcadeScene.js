import { ArcadeMatchScene } from 'simulations/base/kit/ArcadeMatchScene.js';
import { ROSTER_RULE } from '../L02/SetsDeck.js';

// A roster list matched to the set-builder rule that picks out exactly its members, range skin.
export class ListOrRuleMatchArcadeScene extends ArcadeMatchScene {
  static ARIA_LABEL = 'List or rule: a roster list waits at the counter; hit the target showing the rule that picks out exactly its members.';
  static CONFIG = { ...ROSTER_RULE, title: 'List or rule?', ask: 'Hit the rule that matches', skin: 'range', rounds: 8 };

  // The range skin prints every answer on a 132px label under its target, and the
  // kit cuts the text to "..." when it needs more than two lines. A set-builder
  // rule needs three: cut in two, "a letter of the word BANANA" and "a letter of
  // the word SWEET" read the same on the target and the round cannot be played.
  // Only the 132px label call is widened; every other text keeps the kit's fit.
  fitText(ctx, c, text, maxW, maxSize, minSize, weight = 800, display = false, maxLines = 2) {
    if (maxW === 132) maxLines = 3;
    return super.fitText(ctx, c, text, maxW, maxSize, minSize, weight, display, maxLines);
  }

  // The mix-up card's title is "Not {the rule you hit}.", and a long rule wraps
  // it to two lines, which pushes the why text down onto the "tap to go on"
  // line. A short rule still gets its own name; a long one gets a short title.
  wrongTry(info) {
    const said = String(info.said || '');
    super.wrongTry({ ...info, title: said.length <= 26 ? `Not ${said}.` : 'Not that rule.' });
  }

  // A three-line label is taller than the kit's two-line card, so lift the range
  // a little and keep the labels clear of the prompt card at the bottom.
  _pos(s) {
    const p = super._pos(s);
    return { ...p, y: p.y - 12 };
  }
}
