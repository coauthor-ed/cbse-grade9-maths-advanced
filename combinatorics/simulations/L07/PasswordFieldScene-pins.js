/**
 * PasswordFieldScene-pins - the L07 "which lock holds out longer" slide.
 *
 * Mounted twice: blk-l07-s01 (the beat-less predict mount - both locks drawn,
 * every count EMPTY, so the guess is not given away) and blk-l07-s02 (three
 * beats - tapping a lock posts its count).
 *
 * The counts are the slide's own: 10^12, 26^8 and 70^8. No time is shown
 * (the clock is the next slide's job) and the scene never says which lock is
 * stronger.
 *
 * Base chain: extends DomSimulation, via withPinsClock.
 * The chain is written out in the extends line and named here because the
 * check tools read the base class from these two places and do not follow a
 * local mixin (sim-layout would report "no DOM scene among 1 file(s)").
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { withClock } from 'simulations/base/kit/SimClock.js';
import { countUp } from 'simulations/base/kit/SimMorphSpec.js';
import { fmtNum } from 'simulations/base/kit/SimText.js';
import { SimMascotDom } from 'simulations/base/SimMascotDom.js';
import { SIM_LOOK_DOM_CSS, burst } from 'simulations/base/kit/SimLookDom.js';
import { iconSvg } from 'simulations/base/kit/SimIcons.js';

const EXPLAIN_BEATS = 3;
const ROLL = 1.2;              // seconds of the odometer roll

const MAP3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

// 12 slots of 10 digits, 8 slots of 26 letters, 8 slots of about 70 kinds.
const PIN_COUNT = 1000000000000;          // 10^12
const WORD_COUNT = 208827064576;          // 26^8
const WIDE_COUNT = 576480100000000;       // 70^8

// The rounded readings are the slide's own words, not a computed rounding.
const ABOUT = {
  pin: 'about 1 trillion',
  word: 'about 208 billion',
  wide: 'about 576 trillion',
};

const NOTE = 'The count is exact; the small tag beside it is the same number read in round words.';

const CSS = `
.sim-dom-root { background: var(--sim-bg-deep); }
.pf-backdrop { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; gap: var(--sim-space-3); border-radius: var(--sim-radius-lg); overflow: hidden; }
.pf-title { margin: 0; font-size: var(--sim-text-xl); line-height: 1.15; }
.pf-locks { flex: 1 1 auto; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--sim-space-3); align-content: center; align-items: start; }
.pf-lock { padding: var(--sim-space-2); display: flex; flex-direction: column; gap: var(--sim-space-2); }
.pf-head { display: flex; align-items: stretch; gap: var(--sim-space-2); min-height: 60px; }
.pf-names { display: flex; flex-direction: column; justify-content: space-between; gap: 2px; min-width: 0; }
.pf-icon { flex: 0 0 40px; width: 40px; height: 40px; display: grid; place-items: center; border-radius: var(--sim-radius-md); background: var(--sim-bg-cell); border: var(--sim-border); }
.pf-icon svg { width: 28px; height: 28px; }
.pf-name { margin: 0; font-size: var(--sim-text-lg); line-height: 1.15; }
.pf-kinds { margin: 0; font-size: var(--sim-text-sm); color: var(--sim-label-muted); }
.pf-slots { display: flex; flex-wrap: nowrap; gap: 4px; }
.pf-slot { flex: 0 0 21px; height: 30px; border: var(--sim-border); border-radius: var(--sim-radius-sm); background: var(--sim-bg-cell); }
.pf-plate { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; min-height: 58px; border-top: var(--sim-border); padding-top: var(--sim-space-2); }
.pf-count { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--sim-space-2); min-height: 28px; }
.pf-num { font-size: var(--sim-text-xl); font-weight: 800; color: var(--sim-label); white-space: nowrap; }
.pf-num:empty, .pf-about:empty { display: none; }
.pf-about { font-size: var(--sim-text-sm); }
.pf-chip { font-size: var(--sim-text-sm); font-weight: 700; padding: var(--sim-space-1) var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-pill); background: var(--sim-bg-cell); color: var(--sim-label); cursor: pointer; }
.pf-wide { grid-column: 1 / -1; padding: var(--sim-space-2); display: flex; flex-direction: row; align-items: center; gap: var(--sim-space-3); }
.pf-wide-head { display: flex; flex-direction: column; align-items: flex-start; gap: var(--sim-space-1); position: relative; }
.pf-wide-head .sl-burst { overflow: visible; }
.pf-wide-head .sl-burst__bit { width: 8px; height: 5px; }
.pf-wide .pf-plate { flex-direction: row; align-items: baseline; gap: var(--sim-space-3); min-height: 0; border-top: none; border-left: var(--sim-border); padding: 0 0 0 var(--sim-space-3); }
.pf-wide .pf-count { min-height: 0; }
.pf-foot { flex: 0 0 auto; display: flex; align-items: flex-end; gap: var(--sim-space-3); }
.pf-figure { position: relative; flex: 0 0 104px; height: 104px; }
.pf-figure .q-mascot { left: 50% !important; top: auto !important; bottom: 0 !important; transform: translateX(-50%); }
.pf-speech { flex: 1 1 auto; padding: var(--sim-space-2) var(--sim-space-3); }
.pf-hint { margin: 0; font-size: var(--sim-text-md); color: var(--sim-label); }
.css-note { background: var(--sim-bg-deep); padding: 0 var(--sim-space-4) var(--sim-space-2); }
.sim-dom-root--portrait .pf-locks { grid-template-columns: minmax(0, 1fr); }
.sim-dom-root--portrait .pf-wide { grid-column: 1; flex-direction: column; align-items: flex-start; gap: var(--sim-space-2); }
.sim-dom-root--portrait .pf-wide .pf-plate { flex-direction: column; align-items: flex-start; gap: 2px; border-left: none; padding-left: 0; }
.sim-dom-root--portrait .pf-figure { flex: 0 0 84px; height: 88px; }
`;

const withPinsClock = (Base) => withClock(withBeats(Base));

export class PasswordFieldScenePins extends withPinsClock(DomSimulation) {
  static WIDTH = 720;
  static HEIGHT = 580;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 840;
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = { 0: [[{ idx: 0, dwellMs: null }]], 3: MAP3 };
  static NOTES = [NOTE, NOTE, NOTE];
  static ARIA_LABEL = 'Two locks side by side: a phone with a twelve-digit PIN and a website with an eight-letter password, each with a row of empty slots and a count area that stays empty until the lock is tapped. Quill the penguin stands below them and reads the count as it lands.';
  static CONTROLS = [];

  async setup() {
    this._counts = { pin: null, word: null, wide: null };
    this._mount = 'setup';       // 'setup' (the predict mount) or 'explain'
    this._beat = 0;
    this._roll = null;            // the count that is rolling up now
    await super.setup();
    this.injectStyle(SimMascotDom.styles());
    this.render({ css: SIM_LOOK_DOM_CSS + CSS });
    this._build();
    this._paint();
  }

  // withBeats clamps the beat, sets this.stepIndex, then calls onStep(step, beat, count).
  onStep(step, beat, count) {
    this._endRoll();                    // a roll does not survive into the next beat
    this._mount = count === EXPLAIN_BEATS ? 'explain' : 'setup';
    this._beat = this._mount === 'explain' ? beat : 0;
    this._paint();
  }

  _build() {
    const back = document.createElement('div');
    back.className = 'sl-backdrop pf-backdrop';

    const headline = document.createElement('h2');
    headline.className = 'pf-title';
    headline.textContent = 'How many does each lock allow?';

    const locks = document.createElement('div');
    locks.className = 'pf-locks';

    this._pin = this._lock('Phone - 12-digit PIN', 12, 'pin', '12 slots of 10 choices', 'phone', 1);
    this._word = this._lock('Website - 8-letter password', 8, 'word', '8 slots of 26 choices', 'globe', 3);
    locks.append(this._pin.card, this._word.card);

    // The third count (about 70 kinds) sits under the website card, on the last beat.
    this._wideBox = document.createElement('article');
    this._wideBox.className = 'sim-card pf-wide';
    this._wideBox.id = 'pf-wide';
    this._wideBox.hidden = true;

    this._chip = document.createElement('button');
    this._chip.type = 'button';
    this._chip.className = 'pf-chip';
    this._chip.id = 'pf-chip-wide';
    this._chip.textContent = 'all 70 kinds';
    this._chip.addEventListener('click', () => { this._post('wide'); });

    // The chip carries the wider alphabet; the factor line names the count's shape.
    const wideHead = document.createElement('div');
    wideHead.className = 'pf-wide-head';
    this._wideHead = wideHead;
    const wideKinds = document.createElement('p');
    wideKinds.className = 'pf-kinds';
    wideKinds.textContent = '8 slots of 70 choices';
    wideHead.append(this._chip, wideKinds);

    this._wide = this._counter('wide');
    this._wideBox.append(wideHead, this._wide.plate);
    locks.appendChild(this._wideBox);

    // The foot: Quill reads the count out; the mounted note line follows below.
    const foot = document.createElement('div');
    foot.className = 'pf-foot';
    this._figure = document.createElement('div');
    this._figure.className = 'pf-figure';
    const speech = document.createElement('div');
    speech.className = 'sim-card pf-speech';
    this._hint = document.createElement('p');
    this._hint.className = 'pf-hint';
    speech.appendChild(this._hint);
    foot.append(this._figure, speech);

    back.append(headline, locks, foot);
    this.root.appendChild(back);
    this.quill = SimMascotDom.mount(this._figure, { x: 0, y: 0, height: 100, bubbleSide: 'right' });
  }

  /** One lock card: a title, a row of empty slots, and a count area. */
  _lock(name, slots, key, kinds, icon, tone) {
    const card = document.createElement('article');
    card.className = 'sim-card pf-lock';
    card.id = 'pf-lock-' + key;
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', name + ' - tap to post its count');

    const head = document.createElement('div');
    head.className = 'pf-head';
    const badge = document.createElement('div');
    badge.className = 'pf-icon';
    badge.setAttribute('aria-hidden', 'true');
    badge.innerHTML = iconSvg(icon, tone);
    const names = document.createElement('div');
    names.className = 'pf-names';
    const title = document.createElement('h3');
    title.className = 'sim-title pf-name';
    title.textContent = name;
    const sub = document.createElement('p');
    sub.className = 'pf-kinds';
    sub.textContent = kinds;
    names.append(title, sub);
    head.append(badge, names);

    const row = document.createElement('div');
    row.className = 'pf-slots';
    for (let i = 0; i < slots; i += 1) {
      const box = document.createElement('div');
      box.className = 'pf-slot';
      box.setAttribute('aria-hidden', 'true');
      row.appendChild(box);
    }

    const counter = this._counter(key);
    card.append(head, row, counter.plate);

    const post = () => { this._post(key); };
    card.addEventListener('click', post);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); post(); }
    });

    return { card, num: counter.num, about: counter.about, plate: counter.plate };
  }

  /** A count area: the number, and the small tag that reads it in round words. */
  _counter(key) {
    const plate = document.createElement('div');
    plate.className = 'pf-plate';
    const count = document.createElement('div');
    count.className = 'pf-count';
    const num = document.createElement('span');
    num.className = 'pf-num';
    num.id = 'pf-num-' + key;
    const about = document.createElement('span');
    about.className = 'sim-tag pf-about';
    about.id = 'pf-about-' + key;
    count.append(num);
    plate.append(count, about);
    return { plate, num, about };
  }

  /** Post one lock's count. The predict mount stays silent: the guess comes first. */
  _post(key) {
    if (this._mount !== 'explain') return;
    if (this._counts[key] != null) return;
    if (key === 'wide' && this._beat < 2) return;
    this._endRoll();
    const to = key === 'pin' ? PIN_COUNT : key === 'word' ? WORD_COUNT : WIDE_COUNT;
    this._counts[key] = to;
    this._roll = { key, to, dur: ROLL };
    this.play(ROLL);
    this._paint();
  }

  /** Land a running roll at its end value (a new tap, or a beat change). */
  _endRoll() {
    if (!this._roll) return;
    const r = this._roll;
    this._roll = null;
    const el = r.key === 'pin' ? this._pin : r.key === 'word' ? this._word : this._wide;
    el.num.textContent = fmtNum(r.to);
    el.about.textContent = ABOUT[r.key];
    // Quill reads the number out; the wide count is the climax, so it gets confetti.
    this.quill?.setExpression('happy');
    if (r.key === 'wide') burst(this._wideHead, 18);
  }

  /** The clock's frame hook: the number climbs to its value and lands exactly. */
  animate(st, t) {
    const r = this._roll;
    if (!r) return;
    if (t >= r.dur) { this._endRoll(); return; }
    const el = r.key === 'pin' ? this._pin : r.key === 'word' ? this._word : this._wide;
    const step = Math.pow(10, Math.max(0, Math.floor(Math.log10(r.to)) - 1));
    const raw = countUp(0, r.to, t, r.dur);
    el.num.textContent = fmtNum(Math.floor(raw / step) * step);
  }

  _paint() {
    if (!this._pin) return;

    for (const key of ['pin', 'word', 'wide']) {
      const el = key === 'pin' ? this._pin : key === 'word' ? this._word : this._wide;
      const n = this._counts[key];
      const rolling = !!this._roll && this._roll.key === key;
      if (n == null) { el.num.textContent = ''; el.about.textContent = ''; continue; }
      if (!rolling) el.num.textContent = fmtNum(n);
      el.about.textContent = rolling ? '' : ABOUT[key];
    }

    for (const lock of [this._pin, this._word]) {
      const posted = lock.num.textContent !== '';
      lock.card.setAttribute('aria-disabled', String(posted || this._mount !== 'explain'));
    }

    this._wideBox.hidden = !(this._mount === 'explain' && this._beat >= 2);

    const wide = this._counts.wide;
    this._hint.textContent = this._mount === 'setup'
      ? 'The two locks, before any count is posted.'
      : (wide != null
        ? 'The wider alphabet, counted over the same eight slots.'
        : 'Tap a lock to post the number of passwords it allows.');
  }

  testState() {
    return {
      stage: this.stepIndex ?? 0,
      picked: this._mount,
      locked: this._mount === 'setup',
      counts: {
        pin: this._counts.pin,
        word: this._counts.word,
        wide: this._counts.wide,
      },
      slots: 20,
    };
  }

  destroy() {
    this.quill?.destroy();
    this.quill = null;
    super.destroy();
  }
}
