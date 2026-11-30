// ClubElectionScene-committee - closing hook: the same three members fill the three posts
// in all 3! = 6 orders, and every order lands on the ONE committee card. Dragging is
// forbidden here (only Next order); the collapse is a state flip, not a timer run.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { simField, simTag, esc } from 'simulations/base/SimUi.js';
import { burst } from 'simulations/base/kit/SimLookDom.js';
import { POSTS, permutations, postCardHtml, CLUB_KIT_CSS } from './ClubKit.js';

const NAMES = ['Aarav', 'Bhavna', 'Chirag'];
const ORDERS = permutations(NAMES); // 6 [derived]
const COMMITTEE = NAMES.slice();    // the card shows the set, in one fixed order

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // cycle the six orders
  [{ idx: 1, dwellMs: null }], // collapsed end state
];

const NOTE_OPEN = 'Six orders of the same three names, one Next order press at a time.';
const NOTE_CLOSED = 'All six orders land on one committee card; the posts and the order strip fold away.';

// A small flat bust for each member, so the learner watches three people move between
// the posts instead of only reading names. The face travels with the person, not the post.
// The cap of hair is a wider ellipse UNDER the head, so a band of hair shows on top;
// each member's extra hair is drawn OVER the head, so the three silhouettes differ at a
// glance: short crop, long side locks, a side quiff.
const FACES = [
  { extra: '' },
  { extra: '<ellipse cx="5.6" cy="22.5" rx="3.4" ry="6.6"/><ellipse cx="34.4" cy="22.5" rx="3.4" ry="6.6"/>' },
  { extra: '<ellipse cx="27.6" cy="4" rx="4.6" ry="2.4" transform="rotate(-20 27.6 4)"/>' },
];
function faceHtml(name) {
  const v = FACES[Math.max(0, NAMES.indexOf(name)) % FACES.length];
  return '<svg class="ck-face" viewBox="0 0 40 40" width="36" height="36" aria-hidden="true">' +
    '<path d="M3 40c0-8.8 7.6-13.5 17-13.5S37 31.2 37 40z" fill="var(--ck-shirt)"/>' +
    '<ellipse cx="20" cy="14.6" rx="13.6" ry="13.2" fill="var(--ck-hair)"/>' +
    '<circle cx="20" cy="17.4" r="12.4" fill="var(--ck-skin)"/>' +
    '<g fill="var(--ck-hair)">' + v.extra + '</g>' +
    '<circle cx="15.8" cy="16.6" r="1.9" fill="var(--sim-label)"/>' +
    '<circle cx="24.2" cy="16.6" r="1.9" fill="var(--sim-label)"/>' +
    '<path d="M16.4 22.6Q20 25.8 23.6 22.6" fill="none" stroke="var(--sim-label)" stroke-width="1.7" stroke-linecap="round"/>' +
    '</svg>';
}

// One person: the face and the name sit in the SAME chip, so the face belongs to the name.
function personHtml(name) {
  const i = Math.max(0, NAMES.indexOf(name));
  return '<span class="ck-chip ck-chip--person ck-person--' + i + '" data-chip="' + esc(name) + '">' +
    faceHtml(name) + '<span class="ck-person-name">' + esc(name) + '</span></span>';
}

// An empty seat on the waiting committee card: three places, drawn as dashed busts.
function seatHtml() {
  return '<span class="ck-seat" aria-hidden="true"><svg viewBox="0 0 40 40" width="34" height="34">' +
    '<circle cx="20" cy="15" r="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="4 4"/>' +
    '<path d="M5 40c0-7.6 6.7-12 15-12s15 4.4 15 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="4 4"/>' +
    '</svg></span>';
}

const CSS = CLUB_KIT_CSS + `
.ck-board { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: var(--sim-space-4); align-items: start;
  --ck-skin: color-mix(in oklab, var(--sim-series-2) 70%, var(--sim-bg-surface));
  --ck-hair: color-mix(in oklab, var(--sim-series-2) 24%, var(--sim-bg-deep)); }
/* Dark hair in the light theme too: the deep bg is near-white there, so the label ink is the dark end. */
html[data-theme="light"] .ck-board { --ck-hair: color-mix(in oklab, var(--sim-series-2) 28%, var(--sim-label)); }
.ck-posts { display: grid; gap: var(--sim-space-3); }
.ck-side { display: grid; gap: var(--sim-space-3); }
.ck-strip { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); align-items: center; min-height: 34px; }
.ck-cbody { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); align-items: center; min-height: 40px; }
/* A backdrop, not a bare void: a soft clubhouse glow behind the board. */
.ck-board { background: radial-gradient(120% 95% at 50% 0%, color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface)), var(--sim-bg-surface) 68%); }
/* A person: the face sits INSIDE the name chip, so the face belongs to the name. */
.ck-chip--person { display: inline-flex; align-items: center; gap: var(--sim-space-2); padding-left: var(--sim-space-1); font-size: var(--sim-text-lg); }
.ck-face { display: block; flex: 0 0 auto; }
.ck-person--0 { --ck-shirt: color-mix(in oklab, var(--sim-series-1) 85%, var(--sim-bg-deep)); }
.ck-person--1 { --ck-shirt: color-mix(in oklab, var(--sim-series-4) 85%, var(--sim-bg-deep)); }
.ck-person--2 { --ck-shirt: color-mix(in oklab, var(--sim-series-3) 85%, var(--sim-bg-deep)); }
/* Three empty seats on the waiting committee card: the places the orders land in.
   Drawn in full label ink, not muted: on the light theme a muted dash nearly vanished. */
.ck-seat { display: inline-flex; color: var(--sim-label); }
/* The order number on each fill-order chip, so the counter "Order k of 6" points at a chip. */
.ck-strip .ck-chip--ord { gap: var(--sim-space-2); }
.ck-ord { display: inline-flex; align-items: center; justify-content: center; min-width: 1.5em; height: 1.5em;
  border-radius: var(--sim-radius-pill); background: color-mix(in oklab, var(--sim-accent) 20%, var(--sim-bg-surface));
  color: var(--sim-label); font-size: var(--sim-text-md); font-weight: 700; }
.ck-strip .ck-chip--lit .ck-ord { background: transparent; color: inherit; box-shadow: inset 0 0 0 1.5px currentColor; }
.ck-counter { font-size: var(--sim-text-lg); font-weight: 600; }
/* The order on show: one filled chip, unmistakable in both themes. */
.ck-strip .ck-chip--lit { background: var(--sim-accent); border-color: var(--sim-accent); color: var(--sim-bg-deep); font-weight: 700; }
/* The 860px board is scaled down to the host panel, so kit-floor 14px text lands near 10px
   on screen: lift the two 14px lines this scene owns to --sim-text-lg (18px) for legibility. */
.ck-committee .sim-tag { font-size: var(--sim-text-lg); }
.sl-note-line { font-size: var(--sim-text-lg); }
/* Collapsed end state: one centred hero card, no empty half-board, no void under it. */
.sim-ui[data-collapsed="1"] .ck-board { grid-template-columns: minmax(0, 1fr); min-height: 340px; align-content: center; }
.sim-ui[data-collapsed="1"] .ck-side { justify-items: center; }
.sim-ui[data-collapsed="1"] .ck-side-open { display: none; }
.sim-ui[data-collapsed="1"] .ck-committee { width: min(100%, 560px); animation: ck-pop 0.45s ease; }
.sim-ui[data-collapsed="1"] .ck-cbody { justify-content: center; gap: var(--sim-space-3); }
.sim-ui[data-collapsed="1"] .ck-chip { font-size: var(--sim-text-lg); }
@keyframes ck-pop { from { transform: scale(0.92); opacity: 0.4; } }
.sim-dom-root--portrait .ck-board { grid-template-columns: minmax(0, 1fr); }
`;

export class ClubElectionSceneCommittee extends withBeats(DomSimulation) {
  static WIDTH = 860;
  static HEIGHT = 520;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 960;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static NOTES = [
    NOTE_OPEN,
    NOTE_CLOSED,
  ];
  static ARIA_LABEL = 'Three post cards fill with Aarav, Bhavna and Chirag in all six orders, then the orders collapse onto one committee card.';
  static CONTROLS = [];

  async setup() {
    this._permIdx = 0;
    this._collapsed = false;
    await super.setup();
    this.render({ css: CSS, html: this._html() });
    this._postsEl = this.root?.querySelector('.ck-posts') || null;
    this._stripEl = this.root?.querySelector('.ck-strip') || null;
    this._committeeEl = this.root?.querySelector('.ck-committee') || null;
    this._counterEl = this.root?.querySelector('.ck-counter') || null;
    this._btn = this.root?.querySelector('.ck-next') || null;
    if (this._btn) this._btn.addEventListener('click', () => this._next());
    this.onStep(this.stepIndex);
  }

  _html() {
    const strip = '<div class="ck-strip" aria-label="the six fill orders"></div>';
    const actions = '<div class="ck-actions">' +
      '<button type="button" class="ck-btn ck-btn--accent ck-next">Next order</button>' +
      '<span class="ck-counter"></span></div>';
    const committee = '<article class="sim-card ck-committee" aria-label="committee card">' +
      '<h3 class="sim-title">Committee</h3><div class="ck-cbody"></div></article>';
    return '<div class="ck-board">' +
      '<div class="ck-posts"></div>' +
      '<div class="ck-side"><div class="ck-side-open">' + strip + actions + '</div>' + committee + '</div>' +
      '</div>';
  }

  // withBeats clamps the beat, sets this.stepIndex and root.dataset.step, then calls onStep.
  onStep(step) {
    if (step === 1) {
      this._permIdx = ORDERS.length - 1;
      this._collapsed = true;
    } else {
      this._permIdx = 0;
      this._collapsed = false;
    }
    this._sync();
  }

  _next() {
    if (this._collapsed) return;
    this._permIdx = Math.min(this._permIdx + 1, ORDERS.length - 1);
    this._sync();
    if (this._permIdx === ORDERS.length - 1) this._collapse();
  }

  _collapse() {
    this._collapsed = true;
    this._sync();
    if (this._committeeEl) burst(this._committeeEl);
  }

  _sync() {
    if (this.root) this.root.dataset.collapsed = this._collapsed ? '1' : '0';
    const order = ORDERS[this._permIdx];
    if (this._postsEl) {
      this._postsEl.innerHTML = this._collapsed ? '' :
        POSTS.map((p, i) => postCardHtml(p, { inner: personHtml(order[i]) })).join('');
    }
    if (this._stripEl) {
      this._stripEl.innerHTML = this._collapsed ? '' :
        ORDERS.map((o, i) => '<span class="ck-chip ck-chip--ord' + (i === this._permIdx ? ' ck-chip--lit' : '') +
          '" data-chip="' + esc(o.join(' \u00b7 ')) + '"><span class="ck-ord">' + (i + 1) + '</span>' +
          esc(o.join(' \u00b7 ')) + '</span>').join('');
    }
    if (this._counterEl) {
      this._counterEl.textContent = this._collapsed ? '' :
        'Order ' + (this._permIdx + 1) + ' of ' + ORDERS.length;
    }
    if (this._committeeEl) {
      const body = this._committeeEl.querySelector('.ck-cbody');
      if (body) {
        body.innerHTML = this._collapsed
          ? COMMITTEE.map((n) => personHtml(n)).join('') + simTag('one committee', { accent: true })
          : seatHtml() + seatHtml() + seatHtml() + simField('Members', null);
      }
    }
    if (this._btn) this._btn.hidden = this._collapsed;
    const note = this.root?.querySelector('.sl-note-line');
    if (note) note.textContent = this._collapsed ? NOTE_CLOSED : NOTE_OPEN;
  }

  testState() {
    const names = [];
    if (this.root) {
      for (const el of this.root.querySelectorAll('.ck-chip')) {
        for (const w of String(el.textContent || '').split(/[^A-Za-z]+/)) {
          if (/^[A-Z]/.test(w)) names.push(w);
        }
      }
    }
    return {
      stage: this.stepIndex,
      permIdx: this._permIdx,
      counterNum: this._permIdx + 1,
      collapsed: !!this._collapsed,
      orderCount: this._collapsed ? 0 : ORDERS.length,
      cardCount: this.root ? this.root.querySelectorAll('.sim-card').length : 0,
      offNames: names.filter((w) => !NAMES.includes(w)).length,
    };
  }

  destroy() {
    this._postsEl = null;
    this._stripEl = null;
    this._committeeEl = null;
    this._counterEl = null;
    this._btn = null;
    super.destroy();
  }
}
