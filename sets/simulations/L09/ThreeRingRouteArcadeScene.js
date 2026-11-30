import { ArcadeRouteScene } from 'simulations/base/kit/ArcadeRouteScene.js';
import { THREE_RING_ROUTE } from '../L02/SetsDeck.js';

// Three yes/no questions about the three rings route each person to one of eight regions, rail skin.
export class ThreeRingRouteArcadeScene extends ArcadeRouteScene {
  static ARIA_LABEL = 'Three-ring route: answer three yes or no questions, cricket, quiz and science, to send each person to one of eight regions.';
  static CONFIG = {
    ...THREE_RING_ROUTE,
    title: 'Three-ring route',
    skin: 'rail',
    rounds: 12,
    // The menu must name the three questions of the key; the train and the signal show the rest.
    how: 'Three yes/no questions: cricket, quiz, science. Tap the track that answers.',
  };

  /**
   * The menu shows the three classmates by name, so the first screen a learner
   * reads is full size. The play token keeps the deck's full wording
   * ("Ira: cricket, quiz and science"), which is the question the learner answers.
   */
  menuSample() {
    return (this.cfg.items || []).slice(0, 3).map((it) => ({ ...it, name: String(it.name).split(':')[0].trim() }));
  }
}
