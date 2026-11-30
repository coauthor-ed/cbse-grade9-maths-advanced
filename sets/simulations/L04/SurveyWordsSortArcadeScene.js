import { ArcadeSortScene } from 'simulations/base/kit/ArcadeSortScene.js';
import { SURVEY_WORDS_SORT } from '../L02/SetsDeck.js';

// Survey phrases sorted into the count each one describes, conveyor-belt skin.
export class SurveyWordsSortArcadeScene extends ArcadeSortScene {
  static ARIA_LABEL = 'Survey words: each survey phrase rides a conveyor belt; tap the crate for the count it describes.';
  static CONFIG = { ...SURVEY_WORDS_SORT, title: 'Survey words', skin: 'belt', rounds: 12 };

  /**
   * The phrase is the evidence the learner sorts on, so a card shows the whole
   * phrase: three lines on the big cards, two on the small "next" chip. The
   * kit's two-line default cut the longest phrases off mid-sentence
   * ("a person in two clubs should be...", "take part in only...").
   */
  drawToken(ctx, c, item, cx, cy, w, h, o = {}) {
    const maxLines = o.maxLines === 1 ? 2 : 3;
    super.drawToken(ctx, c, item, cx, cy, w, h, { ...o, maxLines });
  }
}
