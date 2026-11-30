import { ArcadeSortScene } from 'simulations/base/kit/ArcadeSortScene.js';
import { ORDER_MATTERS } from '../L05/CombinatoricsDeck.js';

// Does the order matter here? Conveyor-belt skin. The test on every card:
// swap two in your head; if the result changes, order matters.
export class OrderMattersSortScene extends ArcadeSortScene {
  static ARIA_LABEL = 'Order matters or not: one situation at a time rides the belt. Swap two things in your head; tap the crate Order matters if that changes the result, Order doesn\'t if it does not.';
  static CONFIG = { ...ORDER_MATTERS, title: 'Order matters?', skin: 'belt', rounds: 8, how: 'Swap two in your head: does it change? Tap the crate before the belt drops it.' };

  /** The menu shows three plain names, mixed, so its order never hints at a belt. */
  menuSample() { return [{ name: 'Lines joining 6 points' }, { name: 'Play order of 8 songs' }, { name: 'A 4-person committee from 9' }]; }

  /**
   * The kit's own headline for a mix-up is "Not {said}.", and the belt is named
   * "Order doesn't", so the why card read "Not Order doesn't.". The headline is
   * the one line that names the idea, so it is said plainly here instead.
   */
  wrongTry(info) {
    const id = info.group?.id;
    if (!id) return super.wrongTry(info);
    super.wrongTry({ ...info, title: id === 'order' ? 'Order matters here.' : "Order doesn't matter here." });
  }
}
