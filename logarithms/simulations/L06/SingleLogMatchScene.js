import { ArcadeMatchScene } from 'simulations/base/kit/ArcadeMatchScene.js';
import { SINGLE_LOG_PAIRS } from '../L04/LogarithmsDeck.js';
import { drawFigure, figureFor } from 'simulations/base/kit/SimFigure.js';

const FLOOR = 14;

/**
 * One log at a time: match each log expression to the single log it becomes. Bubbles skin.
 *
 * Text floor (14 px rendered). The canvas (680 x 520 design) shows about 456 px wide at 1280x720 and about
 * 328 px at 390, so a design px renders at 0.48-0.67. Two overrides keep every text at 14 px or more:
 *   phoneUi(): the kit's big-text layout, for any canvas shown under about 544 px wide (this host sits at 1.49).
 *   uiPx(): every size the kit asks for reaches FLOOR px on screen (a margin covers the bubbles' bob scale).
 */
export class SingleLogMatchScene extends ArcadeMatchScene {
  static CONTINUOUS = false;
  static ARIA_LABEL = 'One log at a time: a log expression waits at the bottom; pop the bubble holding the single logarithm it becomes.';
  static CONFIG = { ...SINGLE_LOG_PAIRS, title: 'One log at a time', ask: 'Tap the single log it becomes', skin: 'bubbles', rounds: 12, lives: 3 };

  /** The kit's big-text layout, for any canvas shown under about 544 px wide. */
  phoneUi() { return this._scr >= 1.25; }

  /** Every kit size reaches FLOOR px on screen (a margin covers the bubbles' bob scale). */
  uiPx(design, n = 13) {
    return Math.max(super.uiPx(design, Math.max(n, FLOOR)), Math.ceil((FLOOR + 0.6) * (this._scr || 1)));
  }

  /**
   * The round with a classmate in it: a student at the left, below the bubble lanes, watching the
   * bubbles go by. Only in the wide layout: the big-text layout's prompt card spans the whole bottom.
   */
  drawPlay(ctx, c, t) {
    super.drawPlay(ctx, c, t);
    if (this.phoneUi()) return;
    const spec = figureFor(this, { role: 'student', pose: 'point', i: 1, x: 64, y: 506, height: 128, facing: 1, look: { t } });
    drawFigure(ctx, c, spec, spec.look);
  }
}
