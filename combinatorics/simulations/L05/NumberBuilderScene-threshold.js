/**
 * NumberBuilderScene-threshold - the L05 variant of the L02 number builder.
 *
 * The same place-value slot row with per-slot digit palettes and a product
 * line, with one constraint kind added: a minimum threshold on the leading
 * (thousands) slot. The slot row, the palettes, the count chips and the
 * product line are the owner's code, unchanged - this file only adds the
 * threshold, the per-beat configs and the badge.
 *
 * A chip still counts the digits still available for that slot, so the
 * threshold only narrows the thousands slot's allowed digits: it never
 * changes what a chip means.
 *
 * Base chain: extends DomSimulation, via ../L02/NumberBuilderScene.js
 */
import { NumberBuilderScene } from '../L02/NumberBuilderScene.js';

const MAP3 = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);

const NOTE = 'A chip counts the digits still free, not the digit placed.';

// One mount, three configs: the threshold moves and repeats switch on.
const BEATS = [
  { id: 'thr0', digits: [2, 3, 5, 7, 8, 9], threshold: 7, repeats: false, badge: 'at least 7', answer: 180 },
  { id: 'thr1', digits: [2, 3, 5, 7, 8, 9], threshold: 7, repeats: true, badge: 'repeats on', answer: 648 },
  { id: 'thr2', digits: [2, 4, 6, 8, 9], threshold: 6, repeats: false, badge: 'at least 6', answer: 72 },
];

// The threshold belongs to the leading slot; the other three are free.
const SLOTS = [
  { place: 'Thousands', leading: true },
  { place: 'Hundreds' },
  { place: 'Tens' },
  { place: 'Units' },
];

export class NumberBuilderSceneThreshold extends NumberBuilderScene {
  static WIDTH = 680;
  static HEIGHT = 410;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 880;
  static BEAT_MAPS = { 3: MAP3 };
  static BEAT_STEP_MAP = MAP3;
  static NOTES = [NOTE, NOTE, NOTE];
  static ARIA_LABEL = 'Place-value number builder with a threshold on the thousands slot: a row of thousands, hundreds, tens and units slots, each with a count chip of the digits it still has, the still-available digits under the selected slot, a threshold badge on the thousands slot, and a product line multiplying the count chips.';
  static CONTROLS = [];

  async setup() {
    await super.setup();
    // The owner's hint chip is a prompt in prose; this variant carries none.
    if (this._hintEl) {
      if (typeof this._hintEl.remove === 'function') this._hintEl.remove();
      else if (this._hintEl.style) this._hintEl.style.setProperty('display', 'none');
    }
  }

  // The mount is read from the step: this scene has one mount of three
  // beats, and each beat is its own config.
  _applyConfig(step, count) {
    const base = BEATS[Math.min(step, BEATS.length - 1)];
    // A copy, so the mount's target can read this scene's row: the owner
    // asks the mount for the number that earns the tick, and the answer is
    // only right once all four slots are filled.
    const cfg = { ...base };
    cfg.target = () => {
      const fills = this._fills || [];
      return fills.length > 0 && fills.every((f) => f != null) ? base.answer : null;
    };
    const slots = SLOTS.map((s) => ({ ...s }));
    slots[0].threshold = cfg.threshold;
    const fresh = !this._mount || this._mount.id !== cfg.id;
    this._mount = cfg;
    this._slots = slots;
    this._digits = cfg.digits.slice();
    this._repeats = !!cfg.repeats;
    this._step = step;
    this._badge = cfg.badge;
    if (fresh) {
      this._fills = slots.map(() => null);
      this._order = [];
      // Each beat starts with the row empty and the leading slot active:
      // the palette under it is the threshold's set, so the threshold is
      // the first thing the learner sees and the fill order starts there.
      this._active = 0;
    } else {
      this._order = this._order.filter((j) => this._fills[j] != null);
    }
    if (this._active >= slots.length) this._active = 0;
  }

  // The owner's rule plus the threshold: a leading slot may take only the
  // digits at or above the threshold.
  _allowed(i) {
    const slot = this._slots[i];
    if (!slot) return [];
    return this._digits.filter((d) => (
      (!slot.leading || d !== 0)
      && (!slot.even || d % 2 === 0)
      && (slot.threshold == null || d >= slot.threshold)
    ));
  }

  _paint() {
    super._paint();
    // The owner writes the product line with nodeValue, which is a no-op on
    // an Element: the count never reached the screen and the product card
    // stayed an empty box. textContent writes.
    if (this._prodText) this._prodText.textContent = this._productText();
    // A six-digit palette in the owner's five-column grid leaves one key
    // alone on a second row. Six keys get six columns, so the palette reads
    // as one line of six.
    const cards = this._slotsEl ? (this._slotsEl.children || this._slotsEl.childNodes || []) : [];
    for (let c = 0; c < cards.length; c++) {
      const kids = cards[c].children || [];
      for (let k = 0; k < kids.length; k++) {
        const kid = kids[k];
        if (String(kid.className || '').indexOf('nb-palette') === -1) continue;
        if ((kid.children || []).length === 6 && kid.style) {
          kid.style.gridTemplateColumns = 'repeat(6, minmax(0, 1fr))';
        }
        break;
      }
    }
    const idx = this._slots.findIndex((s) => s.threshold != null);
    if (idx < 0 || !this._slotsEl) return;
    const kids = this._slotsEl.children || this._slotsEl.childNodes || [];
    const card = kids[idx] || null;
    if (!card) return;
    const badge = document.createElement('span');
    badge.className = 'sim-tag sim-tag--accent nb-threshold';
    badge.id = 'nb-threshold-badge';
    badge.textContent = this._badge;
    // The badge sits between the digit box and the palette. Above the place
    // name it pushed the thousands card down, so the four place names, count
    // chips and digit boxes did not line up; the counts are what the lesson
    // compares, so they have to sit on one line across the row.
    const cardKids = card.children || [];
    let anchor = null;
    for (let i = 0; i < cardKids.length; i++) {
      const k = cardKids[i];
      if (k && k.className && String(k.className).indexOf('nb-palette') !== -1) {
        anchor = k;
        break;
      }
    }
    if (anchor) card.insertBefore(badge, anchor);
    else card.appendChild(badge);
  }

  testState() {
    const base = super.testState();
    return {
      ...base,
      badge: this._badge,
      threshold: this._slots && this._slots[0] ? this._slots[0].threshold : null,
      repeats: !!this._repeats,
    };
  }
}
