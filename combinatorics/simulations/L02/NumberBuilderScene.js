/**
 * NumberBuilderScene - the L02 place-value slot builder.
 * Mounted three times, memory-less each time: blk-l02-s07 (4 beats), blk-l02-s08
 * (2 beats) and blk-l02-s09 (3 beats). The scene reads its mount from the beat
 * count the host passes on (4 / 2 / 3 - the stub's "Beat maps:" line).
 *
 * A row of place-value slots. Each slot shows a count chip - the number of
 * choices that slot had when the learner filled it - and the digit placed in
 * it. The learner taps a slot, then a key in that slot's palette; the count
 * chips and the product line follow live. The fill order is what the lesson
 * is about, so it is remembered: a chip counts the digits left when that slot
 * was reached, never its own digit.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';

const MUL = '×';

const MAP4 = [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]);
const MAP2 = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);
const MAP3 = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);

const NOTE = 'A chip counts the digits still free, not the digit placed.';

// The builder: a flat figure with a face, a hard hat and a card, so the board
// has a character next to the count instead of a bare void.
const HERO_SVG = `
<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <path class="nb-hat" d="M13 27a19 19 0 0 1 38 0z"/>
  <rect class="nb-hat-brim" x="9" y="26" width="46" height="6" rx="3"/>
  <circle class="nb-face" cx="32" cy="37" r="12"/>
  <circle class="nb-eye" cx="27.5" cy="35.5" r="1.8"/>
  <circle class="nb-eye" cx="36.5" cy="35.5" r="1.8"/>
  <path class="nb-mouth" d="M27 41q5 4.5 10 0" fill="none" stroke-width="2" stroke-linecap="round"/>
  <path class="nb-shirt" d="M19 63q1-14 13-14t13 14z"/>
  <path class="nb-shirt-fold" d="M31 49q4 4 7 8" fill="none" stroke-width="2.5" stroke-linecap="round"/>
  <path class="nb-arm" d="M43 52l7 3" fill="none" stroke-width="6" stroke-linecap="round"/>
  <rect class="nb-card" x="44" y="37" width="19" height="24" rx="3" stroke-width="2"/>
  <text class="nb-card-mark" x="53.5" y="54" font-size="14" font-weight="700" text-anchor="middle">?</text>
</svg>`;

const MOUNTS = {
  4: {
    id: 's07',
    digits: [1, 2, 3, 4, 6],
    slots: [{ place: 'Hundreds', leading: true }, { place: 'Tens' }, { place: 'Units', even: true }],
    repeats: (step) => step >= 3,
    hints: ['fill hundreds, then tens', 'watch the units chip', 'units slot first', 'repeats allowed'],
    target: (step) => (step === 2 ? 36 : null),
  },
  2: {
    id: 's08',
    digits: [2, 3, 4, 5, 6, 7],
    slots: [
      { place: 'Thousands', leading: true, fixed: 2 },
      { place: 'Hundreds', leading: true },
      { place: 'Tens' },
      { place: 'Units' },
    ],
    repeats: () => false,
    hints: ['one slot is decided', 'fill the three free slots'],
    target: () => 60,
  },
  3: {
    id: 's09',
    digits: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    slots: [{ place: 'Hundreds', leading: true }, { place: 'Tens' }, { place: 'Units' }],
    fixedAt: ['Units', 'Tens', 'Hundreds'],
    repeats: () => true,
    target: () => null,
    hints: ['9 in the units', '9 in the tens', '9 in the hundreds'],
  },
};

const CSS = `
.nb-wrap { display: flex; flex-direction: column; gap: var(--sim-space-3); background-image: radial-gradient(760px 300px at 10% -12%, color-mix(in srgb, var(--sim-accent) 16%, transparent), transparent 62%), radial-gradient(circle at 1px 1px, color-mix(in srgb, var(--sim-stroke) 24%, transparent) 1px, transparent 1px); background-size: 100% 100%, 26px 26px; }
.sim-dom-root:not(.sim-dom-root--portrait) .nb-wrap { min-height: 348px; justify-content: space-between; }
.nb-head { display: flex; align-items: center; justify-content: space-between; gap: var(--sim-space-2); flex-wrap: wrap; }
.nb-head-right { display: flex; align-items: center; gap: var(--sim-space-2); }
.nb-slots { display: flex; gap: var(--sim-space-2); align-items: flex-start; }
.nb-slot { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-1); flex: 1 1 0; min-width: 0; padding: var(--sim-space-2); }
.nb-slot--active { flex: 1.7 1 0; }
.nb-slot.nb-slot--active { border-color: var(--sim-accent); }
.nb-place { font-size: var(--sim-text-sm); font-weight: 700; color: var(--sim-label-muted); }
.sim-tag.nb-count { font-size: var(--sim-text-lg); }
.nb-digit { display: flex; align-items: center; justify-content: center; width: 100%; min-height: 54px; font-size: var(--sim-text-2xl); cursor: pointer; }
.nb-slot .nb-digit { color: var(--sim-label); background: var(--sim-bg-cell); font-weight: 700; }
.nb-slot.nb-slot--active .nb-digit { border-color: var(--sim-accent); }
.nb-digit--empty { border-style: dashed; }
.nb-palette { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: var(--sim-space-1); width: 100%; }
.nb-key { font-size: var(--sim-text-sm); padding: var(--sim-space-1) 0; border: var(--sim-border); border-radius: var(--sim-radius-sm); background: var(--sim-bg-cell); color: var(--sim-label); cursor: pointer; }
.nb-key--fixed { grid-column: 1 / -1; cursor: default; font-weight: 700; text-align: center; }
.nb-clear { font-size: var(--sim-text-sm); padding: var(--sim-space-1) var(--sim-space-2); border: var(--sim-border); border-radius: var(--sim-radius-sm); background: var(--sim-bg-cell); color: var(--sim-label); cursor: pointer; }
.nb-clear-slot { align-self: center; }
.sim-card.nb-product { position: relative; font-size: var(--sim-text-2xl); font-weight: 800; text-align: center; padding: var(--sim-space-2); border-color: var(--sim-accent); }
.nb-product-text { display: inline-block; }
.nb-tick { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; margin-left: var(--sim-space-2); border-radius: 50%; background: var(--sim-success); color: var(--sim-bg-deep); font-size: var(--sim-text-sm); font-weight: 800; vertical-align: middle; visibility: hidden; }
.nb-tick--in { animation: nb-pop 460ms cubic-bezier(.34, 1.56, .64, 1) both; }
@keyframes nb-pop { 0% { transform: scale(.4); opacity: 0; } 70% { transform: scale(1.15); } 100% { transform: scale(1); opacity: 1; } }
.sim-card.nb-product.nb-product--hit { border-color: var(--sim-success); box-shadow: 0 0 0 2px color-mix(in srgb, var(--sim-success) 30%, transparent), 0 0 24px color-mix(in srgb, var(--sim-success) 26%, transparent); }
.nb-hero { flex: 0 0 auto; width: 44px; height: 44px; }
.nb-hero svg { width: 100%; height: 100%; display: block; }
.nb-hat { fill: var(--sim-series-2); }
.nb-hat-brim { fill: color-mix(in srgb, var(--sim-series-2) 62%, var(--sim-bg-deep)); }
.nb-face { fill: color-mix(in srgb, var(--sim-series-8) 45%, var(--sim-bg-deep)); }
.nb-eye { fill: var(--sim-label); }
.nb-mouth { stroke: var(--sim-label); }
.nb-shirt { fill: var(--sim-series-4); }
.nb-shirt-fold { stroke: color-mix(in srgb, var(--sim-series-4) 68%, var(--sim-bg-deep)); }
.nb-arm { stroke: var(--sim-series-4); }
.nb-card { fill: var(--sim-label); stroke: var(--sim-accent); }
.nb-card-mark { fill: var(--sim-bg-deep); }
.sim-dom-root--portrait .nb-slots { flex-direction: column; }
.sim-dom-root--portrait .nb-slot { width: 100%; }
.sim-dom-root--portrait .nb-hero { width: 30px; height: 30px; }
.sim-dom-root--portrait .nb-digit { min-height: 48px; }
`;

export class NumberBuilderScene extends withBeats(DomSimulation) {
  static WIDTH = 640;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 880;
  static BEAT_MAPS = { 4: MAP4, 2: MAP2, 3: MAP3 };
  static BEAT_STEP_MAP = MAP4;
  static NOTES = [NOTE, NOTE, NOTE, NOTE];
  static ARIA_LABEL = 'Place-value number builder: a row of hundreds, tens and units slots, each with a count chip of the choices it still has and the digit placed in it, a palette of the digits still free under the selected slot, and a product line multiplying the count chips.';
  static CONTROLS = [];

  async setup() {
    this._mount = null;
    this._slots = [];
    this._digits = [];
    this._repeats = false;
    this._fills = [];
    this._order = [];
    this._active = 0;
    await super.setup();
    this.render({ css: CSS });
    this._build();
    this._applyConfig(this.stepIndex ?? 0, 4);
    this._paint();
  }

  // withBeats clamps the beat, sets this.stepIndex, then calls onStep(step, beat, count).
  onStep(step, beat, count) {
    this._applyConfig(step, count);
    this._paint();
  }

  _build() {
    const wrap = document.createElement('div');
    wrap.className = 'nb-wrap';

    const head = document.createElement('div');
    head.className = 'nb-head';
    const title = document.createElement('h3');
    title.className = 'sim-title';
    title.textContent = 'Number slots';
    this._heroEl = document.createElement('div');
    this._heroEl.className = 'nb-hero';
    this._heroEl.setAttribute('aria-hidden', 'true');
    this._heroEl.innerHTML = HERO_SVG;
    const right = document.createElement('div');
    right.className = 'nb-head-right';
    this._hintEl = document.createElement('span');
    this._hintEl.className = 'sim-tag sim-tag--accent';
    this._clearAllBtn = document.createElement('button');
    this._clearAllBtn.type = 'button';
    this._clearAllBtn.className = 'nb-clear nb-clear-all';
    this._clearAllBtn.textContent = 'Clear all';
    this._clearAllBtn.addEventListener('click', () => { this._clearAll(); });
    right.appendChild(this._hintEl);
    right.appendChild(this._clearAllBtn);
    head.appendChild(this._heroEl);
    head.appendChild(title);
    head.appendChild(right);
    wrap.appendChild(head);

    this._slotsEl = document.createElement('div');
    this._slotsEl.className = 'nb-slots';
    wrap.appendChild(this._slotsEl);

    const prod = document.createElement('div');
    prod.className = 'sim-card nb-product';
    this._productEl = document.createElement('span');
    this._productEl.className = 'nb-product-text';
    this._prodText = document.createElement('span');
    this._prodText.className = 'nb-product-value';
    this._tickEl = document.createElement('span');
    this._tickEl.className = 'nb-tick';
    this._tickEl.textContent = '✓';
    this._tickEl.setAttribute('aria-hidden', 'true');
    this._productEl.appendChild(this._prodText);
    this._productEl.appendChild(this._tickEl);
    prod.appendChild(this._productEl);
    this._prodCard = prod;
    wrap.appendChild(prod);

    this.root.appendChild(wrap);
  }

  // The mount comes from the beat count; the fixed slot (if any) from the step.
  _applyConfig(step, count) {
    const mount = MOUNTS[count] ?? MOUNTS[4];
    const slots = mount.slots.map((s) => ({ ...s }));
    if (mount.fixedAt) {
      const place = mount.fixedAt[Math.min(step, mount.fixedAt.length - 1)];
      for (const s of slots) if (s.place === place) s.fixed = 9;
    }
    const fixedIdx = slots.findIndex((s) => s.fixed != null);
    const fresh = !this._mount || this._mount.id !== mount.id;
    this._mount = mount;
    this._slots = slots;
    this._digits = mount.digits.slice();
    this._repeats = !!mount.repeats(step);
    this._step = step;
    if (fresh) {
      this._fills = slots.map((s) => (s.fixed != null ? s.fixed : null));
      this._order = fixedIdx >= 0 ? [fixedIdx] : [];
    } else {
      // A fixed digit that moves to another slot leaves its old slot empty.
      const prevFixed = this._fixedIdx;
      const fills = this._fills.map((v, i) => {
        if (slots[i].fixed != null) return slots[i].fixed;
        if (i === prevFixed && prevFixed !== fixedIdx) return null;
        return v;
      });
      const order = this._order.filter((j) => fills[j] != null);
      if (fixedIdx >= 0 && !order.includes(fixedIdx)) order.unshift(fixedIdx);
      this._fills = fills;
      this._order = order;
    }
    if (this._active >= slots.length) this._active = 0;
    if (slots[this._active] && slots[this._active].fixed != null) {
      const alt = slots.findIndex((s) => s.fixed == null);
      if (alt >= 0) this._active = alt;
    }
    if (this._hintEl) this._hintEl.textContent = mount.hints[Math.min(step, mount.hints.length - 1)] ?? '';
    this._fixedIdx = fixedIdx;
  }

  // The digits this slot may take: never 0 in a leading slot, only even digits
  // in an even-only slot.
  _allowed(i) {
    const slot = this._slots[i];
    return this._digits.filter((d) => (!slot.leading || d !== 0) && (!slot.even || d % 2 === 0));
  }

  // Digits used by the slots filled before this one in the learner's fill order.
  _usedBefore(i) {
    const used = new Set();
    const pos = this._order.indexOf(i);
    this._order.forEach((j, k) => {
      if (pos >= 0 && k >= pos) return;
      const d = this._fills[j];
      if (d != null) used.add(d);
    });
    return used;
  }

  // Digits used by any other filled slot.
  _usedByOthers(i) {
    const used = new Set();
    this._fills.forEach((d, j) => {
      if (j !== i && d != null) used.add(d);
    });
    return used;
  }

  // The count chip: how many choices this slot had (or still has, if it is empty).
  _chip(i) {
    const slot = this._slots[i];
    if (!slot) return 0;
    if (slot.fixed != null) return 1;
    const allowed = this._allowed(i);
    if (this._repeats) return allowed.length;
    const used = this._usedBefore(i);
    return allowed.filter((d) => !used.has(d)).length;
  }

  // The palette: the digits the learner may still put in this slot.
  _palette(i) {
    const slot = this._slots[i];
    if (!slot) return [];
    if (slot.fixed != null) return [slot.fixed];
    const allowed = this._allowed(i);
    if (this._repeats) return allowed;
    const used = this._usedByOthers(i);
    return allowed.filter((d) => !used.has(d));
  }

  _product() {
    return this._slots.reduce((acc, _s, i) => acc * this._chip(i), 1);
  }

  // The counts of the free slots in the order the learner filled them, with a
  // fixed slot keeping its place in the row. That is the order the slides
  // write their products in: 3 x 4 x 3 when the fussy units slot is filled
  // first, 1 x 5 x 4 x 3 on the s08 mount and 9 x 10 x 1, 9 x 1 x 10,
  // 1 x 10 x 10 as the 9 walks on the s09 mount.
  _factorOrder() {
    const free = [];
    this._order.forEach((i) => {
      const s = this._slots[i];
      if (s && s.fixed == null && this._fills[i] != null) free.push(i);
    });
    for (let i = 0; i < this._slots.length; i++) {
      const s = this._slots[i];
      if (s && s.fixed == null && this._fills[i] == null) free.push(i);
    }
    const order = [];
    let k = 0;
    this._slots.forEach((s, i) => {
      if (s.fixed != null) { order.push(i); return; }
      if (k < free.length) order.push(free[k++]);
    });
    return order;
  }

  // A count is not settled while the slot is empty and its choices still
  // depend on which digits the other slots took - that is the fussy slot,
  // the one the slide writes as "5 x 4 x ?".
  _unsettled(i) {
    if (this._fills[i] != null) return false;
    if (this._repeats) return false;
    return this._allowed(i).length !== this._digits.length;
  }

  _productText() {
    const parts = this._factorOrder().map((i) => (this._unsettled(i) ? '?' : String(this._chip(i))));
    const body = parts.join(' ' + MUL + ' ');
    return parts.some((p) => p === '?') ? body : body + ' = ' + this._product();
  }

  _select(i) {
    this._active = i;
    this._paint();
  }

  _place(i, d) {
    const slot = this._slots[i];
    if (!slot || slot.fixed != null) return;
    if (!this._palette(i).includes(d)) return;
    if (this._fills[i] == null) this._order.push(i);
    this._fills[i] = d;
    this._active = i;
    this._paint();
  }

  _clearSlot(i) {
    if (!this._slots[i] || this._slots[i].fixed != null) return;
    this._fills[i] = null;
    this._order = this._order.filter((j) => j !== i);
    this._paint();
  }

  _clearAll() {
    this._fills = this._slots.map((s) => (s.fixed != null ? s.fixed : null));
    this._order = [];
    this._slots.forEach((s, i) => { if (s.fixed != null) this._order.push(i); });
    this._paint();
  }

  _paint() {
    if (!this._slotsEl) return;
    this._slotsEl.replaceChildren();
    this._slots.forEach((slot, i) => {
      const card = document.createElement('div');
      card.className = 'sim-card nb-slot' + (i === this._active ? ' nb-slot--active' : '');

      const place = document.createElement('span');
      place.className = 'nb-place';
      place.textContent = slot.place;

      const count = document.createElement('span');
      count.className = 'sim-tag nb-count';
      count.textContent = String(this._chip(i));

      const digit = document.createElement('button');
      digit.type = 'button';
      digit.className = 'sim-card nb-digit' + (this._fills[i] == null ? ' nb-digit--empty' : '');
      digit.textContent = this._fills[i] == null ? '' : String(this._fills[i]);
      digit.dataset.slot = slot.place;
      digit.setAttribute('aria-label', this._fills[i] == null
        ? slot.place + ' slot, empty'
        : slot.place + ' slot, ' + this._fills[i]);
      digit.addEventListener('click', () => { this._select(i); });

      card.appendChild(place);
      card.appendChild(count);
      card.appendChild(digit);

      const pal = this._palette(i);
      if (pal.length && (i === this._active || slot.fixed != null)) {
        const palEl = document.createElement('div');
        palEl.className = 'nb-palette';
        // Six keys in a five-column grid leave the sixth key alone on a
        // second row: the palette gets as many columns as it has keys, up to
        // six, and stays at five columns for the ten-digit palette.
        palEl.style.gridTemplateColumns = 'repeat(' + (pal.length <= 6 ? pal.length : 5) + ', minmax(0, 1fr))';
        for (const d of pal) {
          if (slot.fixed != null) {
            const key = document.createElement('span');
            key.className = 'nb-key nb-key--fixed';
            key.textContent = String(d);
            palEl.appendChild(key);
          } else {
            const key = document.createElement('button');
            key.type = 'button';
            key.className = 'nb-key';
            key.textContent = String(d);
            key.dataset.slot = slot.place;
            key.dataset.key = String(d);
            key.setAttribute('aria-label', 'put ' + d + ' in the ' + slot.place.toLowerCase() + ' place');
            key.addEventListener('click', () => { this._place(i, d); });
            palEl.appendChild(key);
          }
        }
        card.appendChild(palEl);
        if (slot.fixed == null && this._fills[i] != null) {
          const clr = document.createElement('button');
          clr.type = 'button';
          clr.className = 'nb-clear nb-clear-slot';
          clr.textContent = 'Clear this slot';
          clr.addEventListener('click', () => { this._clearSlot(i); });
          card.appendChild(clr);
        }
      }
      this._slotsEl.appendChild(card);
    });
    if (this._productEl) {
      // textContent writes; nodeValue is a no-op on an Element and left the
      // product card an empty box.
      this._prodText.textContent = this._productText();
      const target = this._mount && this._mount.target ? this._mount.target(this._step) : null;
      const hit = target != null && this._product() === target;
      this._tickEl.classList.toggle('nb-tick--in', hit);
      this._tickEl.style.visibility = hit ? 'visible' : 'hidden';
      this._prodCard.classList.toggle('nb-product--hit', hit);
    }
  }

  testState() {
    return {
      stage: this.stepIndex ?? 0,
      mount: this._mount ? this._mount.id : '',
      chips: this._slots.map((_s, i) => this._chip(i)),
      palettes: this._slots.map((_s, i) => this._palette(i)),
      product: this._product(),
      fills: this._fills.map((v) => (v == null ? null : v)),
    };
  }
}
