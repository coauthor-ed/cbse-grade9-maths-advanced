// ClubElectionScene - the hook board: 12 member chips drag onto the three post cards
// (President, Vice-President, Secretary); Swap trades two holders and the result card
// reads "a different result". NO count anywhere - the hook question stays open.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { simField, simTag, esc } from 'simulations/base/SimUi.js';
import { simPick } from 'simulations/base/kit/SimPick.js';
import { MEMBERS, POSTS, postCardHtml, CLUB_KIT_CSS } from './ClubKit.js';

const TRADE_MS = 600;

// A flat face per member, so the roster is a list of people and the learner watches
// faces move between the posts. The face rides INSIDE the chip, so it follows the
// person, not the post.
const FACES = [
  { hair: '<ellipse cx="20" cy="18" rx="13" ry="13.5"/>', extra: '' },
  { hair: '<ellipse cx="20" cy="18" rx="13" ry="13.5"/>', extra: '<circle cx="20" cy="4" r="5.5"/>' },
  { hair: '<ellipse cx="20" cy="18" rx="13" ry="13.5"/>', extra: '<ellipse cx="35" cy="21" rx="4.5" ry="6"/>' },
  { hair: '<path d="M7 19a13 13 0 0 1 26 0z"/>', extra: '<circle cx="20" cy="7" r="5"/>' },
  { hair: '<path d="M7 20a13 12 0 0 1 26 0z"/>', extra: '' },
  { hair: '<ellipse cx="20" cy="18" rx="12.5" ry="12"/>', extra: '<ellipse cx="6" cy="24" rx="4" ry="5.5"/>' },
];
const SKINS = ['var(--ck-skin)', 'var(--ck-skin-2)', 'var(--ck-skin-3)'];
const HAIRS = ['var(--ck-hair)', 'var(--ck-hair-2)', 'var(--ck-hair-3)'];

function faceHtml(i) {
  const f = FACES[i % FACES.length];
  return '<svg class="ck-face" viewBox="0 0 40 40" width="26" height="26" aria-hidden="true">' +
    '<g fill="' + HAIRS[(i >> 1) % HAIRS.length] + '">' + f.hair + f.extra + '</g>' +
    '<circle cx="20" cy="22" r="10" fill="' + SKINS[i % SKINS.length] + '"/>' +
    '<circle cx="16.4" cy="21.5" r="1.4" fill="var(--sim-label)"/>' +
    '<circle cx="23.6" cy="21.5" r="1.4" fill="var(--sim-label)"/>' +
    '<path d="M16.8 26.2Q20 28.8 23.2 26.2" fill="none" stroke="var(--sim-label)" stroke-width="1.4" stroke-linecap="round"/>' +
    '</svg>';
}

// A six-dot grip on the roster plates: it says "this one can be picked up".
function gripHtml() {
  let dots = '';
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) {
      dots += '<circle cx="' + (3 + c * 5) + '" cy="' + (3 + r * 5) + '" r="1.6"/>';
    }
  }
  return '<svg class="ck-grip" viewBox="0 0 11 13" width="11" height="13" fill="var(--sim-label-muted)" aria-hidden="true">' + dots + '</svg>';
}

// One member: face, name and grip, always together.
function memberChipHtml(name, i) {
  return '<span class="ck-chip ck-chip--person" data-item="' + esc(name) + '" data-chip="' + esc(name) + '">' +
    faceHtml(i) + '<span class="ck-name">' + esc(name) + '</span>' + gripHtml() + '</span>';
}

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // drag members onto the posts
  [{ idx: 1, dwellMs: null }], // swap two holders
];

const CSS = CLUB_KIT_CSS + `
/* A framed board, not a bare panel: the two columns sit on one tinted surface. */
.ck-board { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.06fr); gap: var(--sim-space-4); align-items: stretch;
  padding: var(--sim-space-3); border: 1px solid var(--sim-border); border-radius: var(--sim-radius-lg);
  background: color-mix(in oklab, var(--sim-accent) 7%, var(--sim-bg-deep));
  --ck-skin: color-mix(in oklab, var(--sim-accent) 58%, var(--sim-bg-surface));
  --ck-skin-2: color-mix(in oklab, var(--sim-accent) 38%, var(--sim-bg-surface));
  --ck-skin-3: color-mix(in oklab, var(--sim-gold) 30%, var(--sim-bg-surface));
  --ck-hair: color-mix(in oklab, var(--sim-accent) 24%, var(--sim-bg-deep));
  --ck-hair-2: color-mix(in oklab, var(--sim-bg-deep) 55%, var(--sim-accent));
  --ck-hair-3: color-mix(in oklab, var(--sim-gold) 26%, var(--sim-bg-deep));
}
/* The roster fills the whole left column, so the board has no empty band. */
.ck-members { display: flex; flex-direction: column; }
.ck-pool { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; align-content: space-between; flex: 1; min-height: 496px; }
.ck-chip--person { width: 100%; justify-content: flex-start; gap: var(--sim-space-2); }
.ck-name { font-weight: 600; }
.ck-face { flex: 0 0 auto; }
.ck-grip { margin-left: auto; flex: 0 0 auto; }
.ck-main { display: flex; flex-direction: column; gap: var(--sim-space-3); }
.ck-posts { display: grid; grid-template-rows: repeat(3, minmax(0, 1fr)); gap: var(--sim-space-3); flex: 1; }
.ck-post { display: flex; flex-direction: column; }
.ck-post .ck-slot { flex: 1; min-height: 38px; }
.ck-post .ck-slot .ck-chip--person { width: auto; }
.ck-post .ck-slot .ck-grip { display: none; }
/* An empty post slot is dashed, the same "nobody here yet" language the result card
   uses for its "?" fields - and it prints no count. */
.ck-post .ck-slot:empty { border-style: dashed; }
/* The result reads as three ROWS - one per post: the post name on the left, the
   holder on the right. A 3-across strip broke "President" and "Secretary" mid-word
   in both themes, and worse in portrait where the three columns are narrower. */
.ck-fields { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; }
.ck-result { padding: var(--sim-space-2); }
.ck-fields .sim-field { flex-direction: row; align-items: center; justify-content: space-between; gap: var(--sim-space-2); min-height: 32px; }
.ck-fields .sim-field__label { min-width: 0; font-size: var(--sim-text-md); overflow-wrap: normal; word-break: normal; }
.ck-fields .sim-field__value { text-align: right; font-weight: 700; font-size: var(--sim-text-lg); }
.ck-difftag { min-height: 28px; display: flex; align-items: center; }
.ck-difftag .sim-tag { font-size: var(--sim-text-lg); animation: ck-pop 0.45s ease; }
/* The post names and the card titles carry the scene, but the kit's 22px title is
   more than a row label needs: 18px keeps the hierarchy and gives the board its
   height back. */
.ck-post .sim-title, .ck-result .sim-title { font-size: var(--sim-text-lg); }
.ck-result--on { border-color: var(--sim-accent); }
.ck-swapbtn { font-size: var(--sim-text-md); padding: var(--sim-space-2) var(--sim-space-4); }
/* The 860px board is scaled down to the host panel, so the kit-floor 14px note lands
   near 10px on screen: lift it to --sim-text-lg for legibility. */
.sl-note-line { font-size: var(--sim-text-lg); }
.ck-trading { animation: ck-trade 0.55s ease; }
@keyframes ck-trade { 0% { transform: none; } 40% { transform: translateY(-10px); } 100% { transform: none; } }
@keyframes ck-pop { from { transform: scale(0.85); opacity: 0.2; } }
.sim-dom-root--portrait .ck-board { grid-template-columns: minmax(0, 1fr); }
.sim-dom-root--portrait .ck-pool { grid-template-columns: repeat(2, minmax(0, 1fr)); min-height: 280px; }
`;

export class ClubElectionScene extends withBeats(DomSimulation) {
  static WIDTH = 860;
  static HEIGHT = 720;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 1132;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static NOTES = [
    'Drag members onto the three post cards until each post has a holder.',
    'Swap trades two holders; the result card reads a different result.',
  ];
  static ARIA_LABEL = 'A club election board: member chips drag onto the President, Vice-President and Secretary cards; Swap trades two holders and the result card names them.';
  static CONTROLS = [];

  async setup() {
    this._holders = {};
    this._swapped = false;
    this._fxTkn = 0;
    await super.setup();
    this.render({
      css: CSS,
      html: '<div class="ck-board">' +
        '<div class="sim-card ck-members"><h3 class="sim-title">Club members</h3>' +
        '<div class="ck-pool">' + MEMBERS.map((m, i) => memberChipHtml(m, i)).join('') + '</div></div>' +
        '<div class="ck-main"><div class="ck-posts">' + POSTS.map((p) => postCardHtml(p)).join('') + '</div>' +
        '<div class="sim-card ck-result"><h3 class="sim-title">Result</h3>' +
        '<div class="ck-fields"></div><div class="ck-difftag"></div></div>' +
        '<div class="ck-actions"><button type="button" class="ck-btn ck-btn--accent ck-swapbtn">Swap</button></div>' +
        '</div></div>',
    });
    this._poolEl = this.root?.querySelector('.ck-pool') || null;
    this._postsEl = this.root?.querySelector('.ck-posts') || null;
    this._fieldsEl = this.root?.querySelector('.ck-fields') || null;
    this._diffEl = this.root?.querySelector('.ck-difftag') || null;
    this._resultEl = this.root?.querySelector('.ck-result') || null;
    this._swapBtn = this.root?.querySelector('.ck-swapbtn') || null;
    if (this._swapBtn) this._swapBtn.addEventListener('click', () => this._swap());
    this._pick = simPick(this.root, {
      items: '.ck-chip[data-item]',
      targets: '.ck-post',
      track: true,
      onDrop: (id, bin, el, tgt) => this._place(id, bin, el, tgt),
    });
    this.onStep(this.stepIndex);
  }

  // withBeats clamps the beat, sets this.stepIndex and root.dataset.step, then calls onStep.
  onStep(step) {
    if (step === 1) {
      // a fresh mount may land here with empty posts: top up so Swap is possible
      const pool = MEMBERS.filter((m) => !this._heldNames().includes(m));
      for (const p of POSTS) {
        if (this._holders[p]) continue;
        const next = pool.shift();
        if (!next) break;
        this._holders[p] = next;
      }
    }
    this._paint();
  }

  _heldNames() {
    return Object.keys(this._holders).map((k) => this._holders[k]);
  }

  _filled() {
    return POSTS.filter((p) => this._holders[p]);
  }

  _chipEl(id) {
    return this.root?.querySelector('[data-item="' + id + '"]') || null;
  }

  _postEl(p) {
    if (!this._postsEl) return null;
    for (const c of this._postsEl.querySelectorAll('.ck-post')) {
      if (c.dataset.bin === p) return c;
    }
    return null;
  }

  _place(id, bin, el, tgt) {
    for (const k of Object.keys(this._holders)) {
      if (this._holders[k] === id && k !== bin) delete this._holders[k];
    }
    const prev = this._holders[bin];
    if (prev && prev !== id) {
      const prevEl = this._chipEl(prev);
      if (prevEl && this._poolEl) this._poolEl.appendChild(prevEl);
      if (this._pick) this._pick.unplace(prev);
    }
    this._holders[bin] = id;
    const slot = tgt ? tgt.querySelector('.ck-slot') : null;
    if (slot && el) slot.appendChild(el);
    this._paint();
  }

  _swap() {
    const filled = this._filled();
    if (filled.length < 2) return;
    const a = filled[0];
    const b = filled[1];
    const tmp = this._holders[a];
    this._holders[a] = this._holders[b];
    this._holders[b] = tmp;
    this._swapped = true;
    this._paint();
    this._tradeFx(a, b);
  }

  _tradeFx(a, b) {
    const tkn = (this._fxTkn += 1);
    for (const p of [a, b]) {
      const el = this._chipEl(this._holders[p]);
      if (el) el.classList.add('ck-trading');
    }
    this.startDwellTimer(TRADE_MS, () => {
      if (tkn !== this._fxTkn) return;
      for (const el of (this.root ? this.root.querySelectorAll('.ck-trading') : [])) {
        el.classList.remove('ck-trading');
      }
    });
  }

  _paint() {
    for (const p of POSTS) {
      const slot = this._postEl(p)?.querySelector('.ck-slot') || null;
      const who = this._holders[p];
      const el = who ? this._chipEl(who) : null;
      if (slot && el && el.parentElement !== slot) slot.appendChild(el);
    }
    if (this._fieldsEl) {
      this._fieldsEl.innerHTML = POSTS.map((p) => simField(p, this._holders[p] || null)).join('');
    }
    if (this._diffEl) {
      // Built once, so the tag pops in the moment the swap happens and does not
      // replay on every later repaint.
      const want = this._swapped ? 'on' : 'off';
      if (this._diffEl.dataset.state !== want) {
        this._diffEl.dataset.state = want;
        this._diffEl.innerHTML = this._swapped ? simTag('a different result', { accent: true }) : '';
      }
    }
    if (this._resultEl) this._resultEl.classList.toggle('ck-result--on', !!this._swapped);
    if (this._swapBtn) this._swapBtn.disabled = this._filled().length < 2;
  }

  testState() {
    const text = this.root ? String(this.root.textContent || '') : '';
    return {
      stage: this.stepIndex,
      holders: Object.assign({}, this._holders),
      poolCount: this._poolEl ? this._poolEl.querySelectorAll('.ck-chip').length : 0,
      filled: this._filled().length,
      swapped: !!this._swapped,
      hasDigit: /\d/.test(text),
    };
  }

  destroy() {
    if (this._pick) this._pick.destroy();
    this._pick = null;
    this._poolEl = null;
    this._postsEl = null;
    this._fieldsEl = null;
    this._diffEl = null;
    this._resultEl = null;
    this._swapBtn = null;
    super.destroy();
  }
}
