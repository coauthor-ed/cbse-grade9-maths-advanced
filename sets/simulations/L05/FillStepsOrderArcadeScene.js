import { ArcadeOrderScene } from 'simulations/base/kit/ArcadeOrderScene.js';
import { FILL_STEPS_ORDER } from '../L02/SetsDeck.js';

// Solving steps of set surveys put in order, train skin.
//
// The train skin's carriage is 112 px wide and its field token 178 px, so the
// deck's full step sentences are cut to "..." on the carriage and in the field
// (and the mix-up card, whose title and answer quote the step, overflows the
// card). Each step therefore shows a short label for the same step, in the
// same order: the shared deck keeps the stub's full wording and its `why`
// evidence lines, and the short label here is only what is drawn.
const SHORT_LABEL = {
  'Put the all-three count in the middle room.': 'Fill the middle room',
  'Take the all-three count off each pair total, then fill that pair room.': 'Take middle off pairs',
  'Take the pair rooms and the middle off a ring to get its own room.': 'Take pairs, middle off',
  'Subtract everything inside the rings from everyone surveyed.': 'Everyone outside',
  'Fill the overlap with the both-count.': 'Fill the overlap',
  'Take the overlap off each ring to get its single room.': 'Overlap off a ring',
  'Subtract the rings from the size of the survey for the outside corner.': 'Outside corner',
  'Read the percentage printed on the card.': 'Read the percentage',
  'Multiply by the number surveyed and divide by 100.': 'Multiply, then / 100',
  'Write the count beside the percentage on the card.': 'Write count beside %',
  'Place the count in its room, converting the other totals the same way first.': 'Place counts in rooms',
};

const DECK = {
  ...FILL_STEPS_ORDER,
  sequences: FILL_STEPS_ORDER.sequences.map((seq) => ({
    ...seq,
    items: seq.items.map((it) => ({ ...it, name: SHORT_LABEL[it.name] || it.name })),
  })),
};

export class FillStepsOrderArcadeScene extends ArcadeOrderScene {
  static ARIA_LABEL = 'Fill steps: the steps of a survey fill float around; tap them in order to couple the train before the fuse burns out.';
  static CONFIG = { ...DECK, title: 'Fill steps in order', skin: 'train', rounds: 3 };
}
