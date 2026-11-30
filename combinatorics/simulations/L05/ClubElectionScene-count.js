// ClubElectionScene-count - the election counted: the post-card board rebuilt as slot rows
// with count chips and a completing product line. Beat 0 the election (12, 11, 10 -> 1,320),
// beat 1 a parking row (4 cars into 6 spaces, 6, 5, 4, 3 -> 360). Slots fill themselves;
// no drag, no permutation wording, no unlisted count.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { POSTS, MEMBERS, chipHtml, postCardHtml, productLineHtml, setProduct, CLUB_KIT_CSS } from './ClubKit.js';

const FILL_MS = 700;
const ELECTION = { factors: [12, 11, 10], names: MEMBERS.slice(0, 3) };
const SPACES = 6;
const CARS = ['Car 1', 'Car 2', 'Car 3', 'Car 4'];
const PARK = { factors: [6, 5, 4, 3] };

// A small flat face per member, the house style of the sibling club scenes: the learner
// watches people take posts instead of reading names on a strip of text.
const FACES = [
  { hair: '<ellipse cx="20" cy="18.5" rx="13" ry="13.5"/>', extra: '' },
  { hair: '<ellipse cx="20" cy="18.5" rx="13" ry="13.5"/>', extra: '<circle cx="20" cy="6" r="5"/>' },
  { hair: '<ellipse cx="20" cy="18.5" rx="13" ry="13.5"/>', extra: '<ellipse cx="34" cy="22" rx="4.5" ry="6"/>' },
  { hair: '<ellipse cx="20" cy="18.5" rx="13" ry="13.5"/>', extra: '<path d="M7 15a13 12 0 0 1 26 0z"/>' },
];
function faceSvg(v, size) {
  return '<svg class="ck-face" viewBox="0 0 40 40" width="' + size + '" height="' + size + '" aria-hidden="true">' +
    '<g fill="var(--ck-hair)">' + v.hair + v.extra + '</g>' +
    '<circle cx="20" cy="21.5" r="10.5" fill="var(--ck-skin)"/>' +
    '<circle cx="16" cy="21.5" r="1.5" fill="var(--sim-label)"/>' +
    '<circle cx="24" cy="21.5" r="1.5" fill="var(--sim-label)"/>' +
    '<path d="M16.5 26.4Q20 29.6 23.5 26.4" fill="none" stroke="var(--sim-label)" stroke-width="1.5" stroke-linecap="round"/>' +
    '</svg>';
}
// A driver on a parked-car chip is the house face cropped tight and drawn larger than
// the post member faces: on the chip the head is small, so it has to fill the box.
// The chip itself carries the cell background, as the post slot does, so the face
// reads in both themes.
function driverSvg(v, size) {
  return '<svg class="ck-face ck-face--disc" viewBox="5 4 30 30" width="' + size + '" height="' + size + '" aria-hidden="true">' +
    '<g fill="var(--ck-hair)">' + v.hair + v.extra + '</g>' +
    '<circle cx="20" cy="21.5" r="11" fill="var(--ck-skin)"/>' +
    '<circle cx="15.8" cy="21.2" r="1.9" fill="var(--sim-label)"/>' +
    '<circle cx="24.2" cy="21.2" r="1.9" fill="var(--sim-label)"/>' +
    '<path d="M16 26.6Q20 30.4 24 26.6" fill="none" stroke="var(--sim-label)" stroke-width="2" stroke-linecap="round"/>' +
    '</svg>';
}
function faceHtml(name) {
  return faceSvg(FACES[Math.max(0, MEMBERS.indexOf(name)) % FACES.length], 44);
}
// A parked car is a name chip with a driver face (the note card keeps cars as chips:
// no vehicle is drawn). Four faces, so the row of four reads as four drivers.
function carChipHtml(name, i) {
  return '<span class="ck-chip ck-chip--lit ck-carchip" data-chip="' + name + '">' +
    driverSvg(FACES[i % FACES.length], 30) + '<span class="ck-carname">' + name + '</span></span>';
}
function personHtml(name, cls) {
  return '<span class="ck-person' + (cls ? ' ' + cls : '') + '">' + faceHtml(name) + chipHtml(name) + '</span>';
}

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // the election, counted
  [{ idx: 1, dwellMs: null }], // cars in a row
];

const CSS = CLUB_KIT_CSS + `
.sim-ui.ck-root {
  background:
    radial-gradient(115% 90% at 6% 0%, color-mix(in oklab, var(--sim-accent) 16%, transparent), transparent 62%),
    radial-gradient(90% 80% at 100% 100%, color-mix(in oklab, var(--sim-accent) 9%, transparent), transparent 60%),
    var(--sim-bg-deep);
}
.ck-stacker { display: grid; gap: var(--sim-space-3);
  --ck-skin: color-mix(in oklab, var(--sim-accent) 62%, var(--sim-bg-surface));
  --ck-hair: color-mix(in oklab, var(--sim-accent) 26%, var(--sim-bg-deep)); }
/* In the light theme the deep bg is near-white, so member hair is mixed with the
   dark label ink instead. */
html[data-theme="light"] .ck-stacker { --ck-hair: color-mix(in oklab, var(--sim-accent) 30%, var(--sim-label)); }
.ck-row3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--sim-space-3); }
.ck-striprow { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); align-items: center; justify-content: center; margin-bottom: var(--sim-space-3); }
.ck-park { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: var(--sim-space-2); }
.ck-space { display: grid; gap: var(--sim-space-1); justify-items: center; }
/* The 860px board is scaled down to the host panel, so kit-floor 16px text lands near 13px
   on screen: lift the lines this scene owns to --sim-text-lg (18px) for legibility. */
.ck-unit { font-size: var(--sim-text-lg); }
.sl-note-line { font-size: var(--sim-text-lg); }
.ck-chip { font-size: var(--sim-text-lg); }
.ck-park .ck-slot { width: 100%; min-height: 64px; display: flex; align-items: center; justify-content: center; border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-cell); }
.ck-person { display: inline-flex; align-items: center; gap: var(--sim-space-2); }
.ck-latest { display: inline-flex; animation: ck-pop 0.45s cubic-bezier(.34, 1.56, .64, 1); }
.ck-car { display: inline-flex; }
/* The parked chip carries a driver face: the chip grows, so it keeps its own padding. */
.ck-carchip { gap: var(--sim-space-1); padding-left: var(--sim-space-1);
  /* The chip carries the cell background, as the post slot does, so the driver face
     reads on it; the accent border still says "parked". */
  background: var(--sim-bg-cell); }
.ck-carchip .ck-face { flex: 0 0 auto; }
.ck-carname { white-space: nowrap; }
/* Portrait folds the row to three columns: the face and the label shrink so "Car 1"
   stays on one line inside a narrow space. */
.sim-dom-root--portrait .ck-carchip .ck-face { width: 24px; height: 24px; }
.sim-dom-root--portrait .ck-carchip { font-size: var(--sim-text-md); }
/* The count is the story: a lit count chip is filled, not just outlined. */
.ck-postcount .ck-chip--lit { background: var(--sim-accent); border-color: var(--sim-accent); color: var(--sim-bg-deep); font-weight: 700; }
.ck-striprow .ck-chip--lit { background: var(--sim-accent); border-color: var(--sim-accent); color: var(--sim-bg-deep); font-weight: 700; }
.ck-striprow .ck-chip:not(.ck-chip--lit) { color: var(--sim-label-muted); border-style: dashed; }
.ck-product { font-size: var(--sim-text-xl); }
.ck-total { font-size: var(--sim-text-2xl); }
/* The payoff: the finished product becomes a verdict band with a tick, not a quiet line. */
.ck-product--done { display: flex; align-items: center; gap: var(--sim-space-2); margin: 0; padding: var(--sim-space-2) var(--sim-space-3);
  border: var(--sim-border); border-color: var(--sim-accent); border-radius: var(--sim-radius-md);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
  animation: ck-pop 0.45s cubic-bezier(.34, 1.56, .64, 1); }
/* The tick is drawn in CSS: the U+2713 glyph is missing from the render font and showed
   as a tofu box in the verdict band. */
.ck-product--done::before { content: ""; flex: 0 0 auto; width: 11px; height: 11px; border: solid var(--sim-accent); border-width: 0 3px 3px 0; transform: rotate(45deg); margin: -3px var(--sim-space-2) 0 var(--sim-space-1); }
@keyframes ck-pop { from { transform: scale(0.9); opacity: 0.35; } }
.sim-dom-root--portrait .ck-row3 { grid-template-columns: minmax(0, 1fr); }
.sim-dom-root--portrait .ck-park { grid-template-columns: repeat(3, minmax(0, 1fr)); }
`;

export class ClubElectionSceneCount extends withBeats(DomSimulation) {
  static WIDTH = 860;
  static HEIGHT = 470;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 820;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static NOTES = [
    'Filling slot by slot - 0 of 3 posts filled.',
    'Filling slot by slot - 0 of 4 cars parked.',
  ];
  static ARIA_LABEL = 'The election fills its three post slots one by one, twelve then eleven then ten choices, making one thousand three hundred and twenty; then four cars fill six parking spaces, six then five then four then three choices, making three hundred and sixty.';
  static CONTROLS = [];

  async setup() {
    this._beat = 0;
    this._fillIdx = 0;
    this._filling = false;
    this._runTkn = 0;
    await super.setup();
    this.render({
      css: CSS,
      rootClass: 'ck-root',
      html: '<div class="ck-stacker"><div class="ck-boardwrap"></div>' +
        productLineHtml() +
        '<div class="ck-actions"><button type="button" class="ck-btn ck-btn--accent ck-replay">Replay</button></div></div>',
    });
    this._boardEl = this.root?.querySelector('.ck-boardwrap') || null;
    this._productEl = this.root?.querySelector('.ck-product') || null;
    this._btn = this.root?.querySelector('.ck-replay') || null;
    if (this._btn) this._btn.addEventListener('click', () => this._startRun());
    this.onStep(this.stepIndex);
  }

  // withBeats clamps the beat, sets this.stepIndex and root.dataset.step, then calls onStep.
  onStep(step) {
    this._beat = step === 1 ? 1 : 0;
    this._startRun();
  }

  _total() {
    return (this._beat === 0 ? ELECTION : PARK).factors.length;
  }

  _startRun() {
    this._fillIdx = 0;
    this._runTkn += 1;
    this._chain(this._runTkn);
  }

  _chain(tkn) {
    if (tkn !== this._runTkn) return;
    this._filling = this._fillIdx < this._total();
    if (!this._filling) return;
    this._fillIdx += 1;
    this._paint();
    if (this._fillIdx < this._total()) this.startDwellTimer(FILL_MS, () => this._chain(tkn));
    else this._filling = false;
  }

  // The note line follows the run: it never states the product before the last fill.
  _noteText() {
    const n = this._fillIdx;
    if (this._beat === 0) {
      return n >= 3
        ? 'All three posts filled: 12 × 11 × 10 = 1,320.'
        : 'Filling slot by slot - ' + n + ' of 3 posts filled.';
    }
    return n >= 4
      ? 'All four cars parked: 6 × 5 × 4 × 3 = 360.'
      : 'Filling slot by slot - ' + n + ' of 4 cars parked.';
  }

  _paint() {
    const n = this._fillIdx;
    const done = n >= this._total();
    if (this._boardEl) {
      if (this._beat === 0) {
        this._boardEl.innerHTML = '<div class="ck-row3">' + POSTS.map((p, i) =>
          postCardHtml(p, { count: ELECTION.factors[i], inner: i < n ? personHtml(ELECTION.names[i], i === n - 1 ? 'ck-latest' : '') : '' })
        ).join('') + '</div>';
        const cards = this._boardEl.querySelectorAll('.ck-post');
        for (let i = 0; i < n && i < cards.length; i++) {
          // The count chip is the story ("one choice gone per fill"). The slot comes
          // first in the post markup, so the count chip has to be picked by its own
          // wrapper - a plain .ck-chip query finds the member chip instead.
          const count = cards[i].querySelector('.ck-postcount .ck-chip');
          if (count) count.classList.add('ck-chip--lit');
          const who = cards[i].querySelector('.ck-slot .ck-chip');
          if (who) who.classList.add('ck-chip--lit');
        }
      } else {
        this._boardEl.innerHTML =
          '<div class="ck-striprow">' + PARK.factors.map((f, i) =>
            chipHtml(String(f), { count: true, lit: i < n })
          ).join('') + '</div>' +
          '<div class="ck-park">' + Array.from({ length: SPACES }, (_, s) =>
            '<div class="ck-space"><span class="ck-unit">Space ' + (s + 1) + '</span>' +
            '<div class="ck-slot">' + (s < n ? '<span class="ck-car' + (s === n - 1 ? ' ck-latest' : '') + '">' + carChipHtml(CARS[s], s) + '</span>' : '') + '</div></div>'
          ).join('') + '</div>';
      }
    }
    setProduct(this._productEl, (this._beat === 0 ? ELECTION : PARK).factors, done);
    if (this._productEl) this._productEl.classList.toggle('ck-product--done', done);
    const note = this._wb && this._wb.note ? this._wb.note.querySelector('.sl-note-line') : null;
    if (note) note.textContent = this._noteText();
  }

  busy() {
    return !!this._filling;
  }

  testState() {
    return {
      stage: this.stepIndex,
      beat: this._beat,
      fillIdx: this._fillIdx,
      filling: !!this._filling,
      productDone: this._fillIdx >= this._total(),
    };
  }

  destroy() {
    this._boardEl = null;
    this._productEl = null;
    this._btn = null;
    super.destroy();
  }
}
