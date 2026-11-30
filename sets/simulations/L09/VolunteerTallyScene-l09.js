/**
 * VolunteerTallyScene-l09 - blk-l09-s06, "Back to the 120 Volunteers" (courses/sets, L09).
 *
 * The chapter's volunteer drive, counted a second time with the two sets written as rules: two
 * paper sign-up sheets titled "L = {x : x teaches a language}" and "M = {x : x teaches maths}",
 * a big Count button on each, the 120-volunteer chip above them and the 120-dot field below with
 * three region tags. Beat 1 tallies any sheet the learner has not counted yet; beat 2 counts the
 * overlap up to 18, the two regions L only and M only up to 74 and 28, lights the three regions and shows the
 * strip "120 = 92 + 46 - 18".
 *
 * Subclass of the shared helper VolunteerTallyBase (L01's, imported from ../L01 and not edited):
 * it overrides only the hooks, never onBeatChange, and mutates this._s only through Object.assign.
 * Base chain: extends DomSimulation, via ../L01/VolunteerTallyBase.js
 * (that file wraps it as withClock(DomSimulation)).
 */
import { VolunteerTallyBase, VOLUNTEERS, LANG_COUNT, MATHS_COUNT, fieldLayout } from '../L01/VolunteerTallyBase.js';
import { countSvg } from 'simulations/base/kit/SimMorphSvg.js';
import { esc } from 'simulations/base/SimUi.js';

const TALLY_DUR = 1.5;    // one sheet's tally, 0 to its number [stub]
const LENS_DUR = 0.9;     // the overlap tag counts up first [stub recipe]
const CRES_L_DUR = 1.4;   // the language crescent
const CRES_M_DUR = 0.7;   // the maths crescent
const REVEAL_DUR = 1.6;   // the whole beat-2 reveal

const LENS_N = 18;        // 92 + 46 - 120 [derived]
const CRES_L_N = 74;      // 92 - 18 [derived]
const CRES_M_N = 28;      // 46 - 18 [derived]
const STRIP = '120 = 92 + 46 - 18';   // the one line the strip may show [derived]

const SHEETS = [
  { id: 'lang', title: 'L = {x : x teaches a language}', n: LANG_COUNT, tone: 1 },
  { id: 'maths', title: 'M = {x : x teaches maths}', n: MATHS_COUNT, tone: 4 },
];
const REGIONS = [
  { key: 'cresL', label: 'language only', n: CRES_L_N, dur: CRES_L_DUR, tone: 'var(--sim-series-1)' },
  { key: 'lens', label: 'both', n: LENS_N, dur: LENS_DUR, tone: 'both' },
  { key: 'cresM', label: 'maths only', n: CRES_M_N, dur: CRES_M_DUR, tone: 'var(--sim-series-4)' },
];
const BARS = [72, 54, 84, 46];   // grey bars, widths only: they stand for unnamed names

/** The crowd: one small bust per volunteer (head and shoulders), sized to the field's own dot
 *  pitch, so the 120 marks stay the helper's and only the mark changes - a person, not a bead. */
function bustMetrics(dots) {
  let min = Infinity;
  for (let i = 0; i < dots.length; i++) {
    for (let j = i + 1; j < dots.length; j++) {
      const d = Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y);
      if (d < min) min = d;
    }
  }
  const h = Math.max(8, Math.min(12, (Number.isFinite(min) ? min : 15) * 0.65));
  return {
    h,
    hr: h * 0.215,        // head radius
    cy: -h * 0.405,       // head centre, above the mark (a neck gap follows)
    bw: h * 0.39,         // shoulder half width
    by: h * 0.38,         // shoulder baseline, below the mark
  };
}

/** The 120 volunteers as busts on the helper's own dot positions, in a viewBox cropped to the
 *  marks: the crowd fills the field card instead of floating in the middle of it. */
function crowdFieldSvg() {
  const { dots } = fieldLayout();
  const m = bustMetrics(dots);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const d of dots) {
    minX = Math.min(minX, d.x); maxX = Math.max(maxX, d.x);
    minY = Math.min(minY, d.y); maxY = Math.max(maxY, d.y);
  }
  const pad = 6;
  const x0 = minX - m.bw - pad, x1 = maxX + m.bw + pad;
  const y0 = minY + m.cy - m.hr - pad, y1 = maxY + m.by + pad;
  // the overlap group carries both series colours, left half language and right half maths,
  // the same way the field runs language-only, in-both, maths-only from left to right
  const lens = dots.filter((d) => d.m === 3).sort((a, b) => (a.x - b.x) || (a.y - b.y));
  const half = Math.ceil(lens.length / 2);
  const split = new Map();
  lens.forEach((d, i) => split.set(d, i < half ? '1' : '2'));
  const people = dots.map((d) =>
    `<g class="vt-dot v9-vol" data-m="${d.m}" data-split="${split.get(d) || ''}" transform="translate(${d.x.toFixed(1)} ${d.y.toFixed(1)})">` +
    `<circle class="v9-vol-head" cx="0" cy="${m.cy.toFixed(2)}" r="${m.hr.toFixed(2)}"/>` +
    `<path class="v9-vol-body" d="M ${(-m.bw).toFixed(2)} ${m.by.toFixed(2)} ` +
    `A ${m.bw.toFixed(2)} ${m.bw.toFixed(2)} 0 0 1 ${m.bw.toFixed(2)} ${m.by.toFixed(2)} Z"/>` +
    `</g>`).join('');
  return `<svg class="vt-field" data-lit="none" viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ` +
    `${(x1 - x0).toFixed(1)} ${(y1 - y0).toFixed(1)}" role="img" ` +
    `aria-label="A field of 120 volunteer figures.">${people}</svg>`;
}

const EXTRA_CSS = `
.v9-sheets { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--sim-space-3); }
.v9-sheet { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-2); text-align: center; }
.v9-sheet h3 { margin: 0; font: 800 var(--sim-text-md)/1.3 var(--sim-font); color: var(--sim-label);
  min-height: 2.6em; display: flex; align-items: center; justify-content: center; }
.v9-bars { display: flex; flex-direction: column; gap: 5px; width: 80%; }
.v9-bar { display: block; height: 8px; border-radius: var(--sim-radius-pill);
  background: color-mix(in oklab, var(--sim-label) 16%, var(--sim-bg-surface)); }
.v9-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--sim-space-2); }
.v9-tally { font: 800 var(--sim-text-lg)/1 var(--sim-font); }
.v9-btn { padding: 10px 20px; border-radius: var(--sim-radius-pill); border: 2.5px solid var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); color: var(--sim-label);
  font: 800 var(--sim-text-sm)/1 var(--sim-font); cursor: pointer; }
.v9-regions { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--sim-space-2); }
.v9-region { cursor: default; }
.v9-val { display: inline-block; min-width: 46px; height: 26px; line-height: 26px; text-align: center; }
.v9-swatch--both { background: linear-gradient(90deg, var(--sim-series-1) 0 50%, var(--sim-series-4) 50% 100%); }
.v9-strip { font: 800 var(--sim-text-lg)/1.2 var(--sim-font); color: var(--sim-label); text-align: center; }
.v9-field { flex: 0 0 auto; }
.v9-field .vt-field { max-width: none; }
.v9-vol { --v9-c: color-mix(in oklab, var(--sim-label) 58%, var(--sim-bg-surface)); }
.v9-vol-head { fill: color-mix(in oklab, var(--v9-c) 82%, var(--sim-label)); transition: fill .25s ease; }
.v9-vol-body { fill: var(--v9-c); transition: fill .25s ease; }
.vt-field[data-regions="on"] .vt-dot[data-m="1"] { --v9-c: var(--sim-series-1); }
.vt-field[data-regions="on"] .vt-dot[data-m="2"] { --v9-c: var(--sim-series-4); }
.vt-field[data-regions="on"] .vt-dot[data-m="3"][data-split="1"] { --v9-c: var(--sim-series-1); }
.vt-field[data-regions="on"] .vt-dot[data-m="3"][data-split="2"] { --v9-c: var(--sim-series-4); }
.sim-dom-root--portrait .v9-bars { display: none; }
.sim-dom-root--portrait .v9-sheet { padding: var(--sim-space-2); }
.sim-dom-root--portrait .v9-sheet h3 { font-size: 15px; min-height: 0; }
.sim-dom-root--portrait .vt-ringchip { min-height: 40px; padding: 4px 10px; }
`;

export class VolunteerTallySceneL09 extends VolunteerTallyBase {
  static WIDTH = 660;
  static HEIGHT = 710;        // the tallest beat measures 701px (sim-layout); FIT sizes the frame to the content
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 680;
  static MIN_SCALE = 1;       // a board this tall reads better below the text than in a side panel
  static BEAT_STEP_MAP = [
    [{ idx: 0, dwellMs: null }],  // blank sheets, the lens still unknown
    [{ idx: 1, dwellMs: null }],  // both tallies shown
    [{ idx: 2, dwellMs: null }],  // the regions counted up, the strip on
    [{ idx: 3, dwellMs: null }],  // everything from beat 2 holds
  ];
  static ARIA_LABEL = 'Two sign-up sheets for 120 volunteers: 92 names on the language sheet, 46 on the maths sheet, 18 in both.';
  static CONTROLS = [];

  extraCss() { return EXTRA_CSS; }

  headHtml() {
    return `<span class="sim-tag vt-chip" data-chip="u">U = every volunteer: <b>${VOLUNTEERS}</b></span>`;
  }

  bodyHtml() {
    const sheet = (s) =>
      `<div class="sim-card v9-sheet" data-sheet="${s.id}" style="--c: var(--sim-series-${s.tone})">` +
      `<h3>${esc(s.title)}</h3>` +
      `<div class="v9-bars" aria-hidden="true">${BARS.map((w) => `<i class="v9-bar" style="width: ${w}%"></i>`).join('')}</div>` +
      `<div class="v9-row">` +
      `<span class="sim-tag v9-tally" data-tally="${s.id}">names: <b data-tallyval="${s.id}"></b></span>` +
      `<button type="button" class="v9-btn" data-count="${s.id}">Count</button>` +
      `</div></div>`;
    const region = (r) => {
      const c = r.tone === 'both' ? 'var(--sim-series-1)' : r.tone;
      const sw = r.tone === 'both'
        ? `<i class="vt-swatch v9-swatch--both" style="--c: ${c}"></i>`
        : `<i class="vt-swatch" style="--c: ${c}"></i>`;
      const val = r.key === 'lens' ? '?' : '';
      return `<span class="vt-ringchip v9-region" data-region="${r.key}" style="--c: ${c}">` +
        `${sw}${esc(r.label)}: <b class="v9-val" data-regionval="${r.key}">${val}</b></span>`;
    };
    return `<div class="v9-sheets">${SHEETS.map(sheet).join('')}</div>` +
      `<div class="sim-card vt-fieldbox v9-field">${crowdFieldSvg()}</div>` +
      `<div class="v9-regions">${REGIONS.map(region).join('')}</div>` +
      `<div class="sim-card sim-card--accent v9-strip" data-strip hidden></div>`;
  }

  noteRows() {
    return [{ text: 'One figure, one volunteer.' }];
  }

  wire() {
    Object.assign(this._s, {
      langAt: null, langDone: false, mathsAt: null, mathsDone: false,
      regionsAt: null, regionsDone: false, strip: false,
    });
    this._els.val = {};
    this._els.regionVal = {};
    this.root.querySelectorAll('[data-tallyval]').forEach((b) => {
      this._els.val[b.getAttribute('data-tallyval')] = b;
    });
    this.root.querySelectorAll('[data-regionval]').forEach((b) => {
      this._els.regionVal[b.getAttribute('data-regionval')] = b;
    });
    this._els.strip = this.root.querySelector('[data-strip]');
    this._els.field = this.root.querySelector('.vt-field');
    this.root.querySelectorAll('[data-count]').forEach((b) => {
      b.addEventListener('click', () => this._count(b.getAttribute('data-count')));
    });
  }

  testState() {
    return {
      stage: this.stepIndex ?? 0,
      langDone: !!this._s.langDone,
      mathsDone: !!this._s.mathsDone,
      regionsDone: !!this._s.regionsDone,
      stripShown: !!(this._els.strip && this._els.strip.getAttribute &&
        this._els.strip.getAttribute('hidden') === null),
      langText: this._els.val && this._els.val.lang ? this._els.val.lang.textContent : '',
      mathsText: this._els.val && this._els.val.maths ? this._els.val.maths.textContent : '',
      lensText: this._liveText('lens'),
      cresLText: this._liveText('cresL'),
      cresMText: this._liveText('cresM'),
    };
  }

  onStep(step) {
    const c = this.clock ?? 0;
    if (c > 0) {
      for (const k of Object.keys(this._s)) if (/At$/.test(k) && typeof this._s[k] === 'number') this._s[k] -= c;
    }
    this.clockReset();
    this._finishRuns();                       // no run is still going when a beat changes
    if (step >= 1) { this._ensureTally('lang'); this._ensureTally('maths'); }
    if (step >= 2) this._revealRegions();
    this._sync();
    const dur = this._pendingDuration();
    if (dur > 0) this._rerun(dur);
  }

  animate(st, t) {
    for (const s of SHEETS) {
      const at = this._s[s.id + 'At'];
      if (at === null || at === undefined) continue;
      const el = this._els.val && this._els.val[s.id];
      if (!el) continue;
      const e = t - at;
      const v = e >= TALLY_DUR ? s.n : Math.max(0, Math.min(s.n, Math.round((e / TALLY_DUR) * s.n)));
      el.textContent = String(v);
      if (e >= TALLY_DUR) Object.assign(this._s, { [s.id + 'Done']: true });
    }
    const rat = this._s.regionsAt;
    if (rat === null || rat === undefined || !this.live) return;
    for (const r of REGIONS) {
      const el = this._els.regionVal && this._els.regionVal[r.key];
      if (!el) continue;
      const a = st.anchor(el);
      const e = Math.max(0, t - rat);
      countSvg(this.live, r.key, 0, r.n, e, r.dur, a.x, a.y + 8, { size: 22, align: 'center', col: 'var(--sim-label)' });
    }
    if (t - rat >= REVEAL_DUR) Object.assign(this._s, { regionsDone: true });
  }

  /** One tap per sheet, and a second tap re-runs that sheet's tally. */
  _count(id) {
    const s = SHEETS.find((x) => x.id === id);
    if (!s) return;
    Object.assign(this._s, { [id + 'At']: this.clock ?? 0, [id + 'Done']: false });
    const el = this._els.val && this._els.val[id];
    if (el) el.textContent = '0';
    this._rerun(TALLY_DUR);
  }

  /** A sheet that has never been counted is tallied by the beat that needs it. */
  _ensureTally(id) {
    if (this._s[id + 'At'] !== null && this._s[id + 'At'] !== undefined) return;
    const s = SHEETS.find((x) => x.id === id);
    if (!s) return;
    Object.assign(this._s, { [id + 'At']: this.clock ?? 0, [id + 'Done']: false });
    const el = this._els.val && this._els.val[id];
    if (el) el.textContent = '0';
  }

  /** The overlap and the two crescents: the counts the slide settles. */
  _revealRegions() {
    if (this._s.regionsAt === null || this._s.regionsAt === undefined) {
      Object.assign(this._s, { regionsAt: this.clock ?? 0, regionsDone: false, strip: true });
      const lens = this._els.regionVal && this._els.regionVal.lens;
      if (lens) lens.textContent = '';       // the "?" gives way to the count-up
    }
    this._sync();
  }

  /** A run still in flight when the beat changes is finished and held. */
  _finishRuns() {
    for (const s of SHEETS) {
      const at = this._s[s.id + 'At'];
      if (at === null || at === undefined || at <= -TALLY_DUR) continue;
      Object.assign(this._s, { [s.id + 'At']: -TALLY_DUR, [s.id + 'Done']: true });
      const el = this._els.val && this._els.val[s.id];
      if (el) el.textContent = String(s.n);
    }
    const rat = this._s.regionsAt;
    if (rat === null || rat === undefined || rat <= -REVEAL_DUR) return;
    Object.assign(this._s, { regionsAt: -REVEAL_DUR, regionsDone: true });
  }

  /** How long the clock still has to run for every run that is not finished. */
  _pendingDuration() {
    let d = 0;
    for (const s of SHEETS) {
      const at = this._s[s.id + 'At'];
      if (at === null || at === undefined) continue;
      d = Math.max(d, at + TALLY_DUR);
    }
    const rat = this._s.regionsAt;
    if (rat !== null && rat !== undefined) {
      d = Math.max(d, rat + REVEAL_DUR, 0.2);   // keep the live numbers drawn
    }
    return Math.max(0, d);
  }

  _sync() {
    const strip = this._els.strip;
    if (strip && strip.setAttribute) {
      if (this._s.strip) {
        if (!strip.textContent) strip.textContent = STRIP;
        strip.removeAttribute('hidden');
      } else {
        strip.setAttribute('hidden', '');
      }
    }
    const f = this._els.field;
    if (f && f.setAttribute) f.setAttribute('data-regions', this._s.strip ? 'on' : 'off');
  }

  _liveText(key) {
    const el = this.live && this.live.get ? this.live.get(key) : null;
    return el ? (el.textContent || '').trim() : '';
  }
}
