/**
 * VolunteerTallyScene-labelled - blk-l03-s08, "The 120 Volunteers Again" (courses/sets, L03).
 *
 * The same 120 volunteers as a field of 120 small figures - one bust each, head and shoulders -
 * with the language ring and the maths ring drawn over them and every region named: "L - M",
 * "L \u2229 M", "M - L" and "outside both rings".
 * Last beat: ten more figures stand outside the rings and the box holds 130, as its sentence says.
 * No region carries a number - the counts are the next lesson's work. The learner can tap a region
 * tag: it pulses once and the other three dim. Nothing is computed, nothing is answered.
 *
 * Subclass of the shared VolunteerTallyBase (same chip row, dot field and note line): it overrides
 * only the hooks and never onBeatChange, and mutates this._s only through Object.assign.
 * Base chain: extends DomSimulation, via ../L01/VolunteerTallyBase.js
 * (that file wraps it as withClock(DomSimulation)).
 */
import { VolunteerTallyBase, FIELD_W, FIELD_H, fieldLayout, LANG_COUNT, MATHS_COUNT, VOLUNTEERS } from '../L01/VolunteerTallyBase.js';
import { esc } from 'simulations/base/SimUi.js';

/** The four region names, in field px. The names are the stub's, exactly; no number goes on a tag.
 *  The outside name has no x/y: it sits in the top-right corner, the one place that is empty in
 *  every region in both orientations. */
const REGIONS = [
  { id: 'lminus', name: 'L - M', x: 185, y: 60, d: 0 },
  { id: 'lens', name: 'L \u2229 M', x: 309, y: 90, d: 0.08 },
  { id: 'mminus', name: 'M - L', x: 450, y: 80, d: 0.16 },
  { id: 'outside', name: 'outside both rings', x: null, y: null, d: 0.24 },
];

const DESK = 10;        // the people who only ran the desk, in the last beat's sentence
const FIELD_R = 16;     // room a figure needs clear of a ring

/** Spots for the ten desk figures: the bottom right of the box, outside both rings. */
function deskSpots(V) {
  const out = [], clear = (x, y) => V.rings.every((r) => Math.hypot(x - r.cx, y - r.cy) > r.r + FIELD_R);
  for (let y = FIELD_H - 14; y > 120 && out.length < DESK; y -= 17) {
    for (let x = FIELD_W - 16; x > FIELD_W - 130 && out.length < DESK; x -= 19) if (clear(x, y)) out.push({ x, y });
  }
  return out;
}

const pct = (v, span) => `${((v / span) * 100).toFixed(2)}%`;

/** The crowd: one small bust per volunteer, sized to the field's own dot pitch.
 *  The helper's slot packing puts the marks 17 field px apart across and 14.7 down, so a
 *  figure of about 0.72 of the closest spacing clears its neighbours with a visible gap. */
function bustMetrics(dots) {
  let min = Infinity;
  for (let i = 0; i < dots.length; i++) {
    for (let j = i + 1; j < dots.length; j++) {
      const d = Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y);
      if (d < min) min = d;
    }
  }
  const h = Math.max(8, Math.min(12, (Number.isFinite(min) ? min : 15) * 0.72));
  return {
    h,
    hr: h * 0.215,        // head radius
    cy: -h * 0.405,       // head centre, above the mark
    bw: h * 0.39,         // shoulder half width
    by: h * 0.38,         // shoulder baseline, below the mark
  };
}

const EXTRA_CSS = `
.vt-stage { position: relative; }
.vt-fieldbox { position: relative; }
.vt-rings { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.vt-ring { fill: none; stroke-width: 5; opacity: 0; stroke-dasharray: var(--len); stroke-dashoffset: 0;
  transition: opacity .35s ease; }
.vt-ring[data-ring="L"] { stroke: var(--sim-series-1); }
.vt-ring[data-ring="M"] { stroke: var(--sim-series-4); }
.vt-stage:not([data-stage="0"]) .vt-ring { opacity: 1; animation: vt-draw .9s ease forwards; animation-delay: var(--d, 0s); }
@keyframes vt-draw { from { stroke-dashoffset: var(--len); } to { stroke-dashoffset: 0; } }
.vt-regiontag { --tx: -50%; --ty: -50%; position: absolute; transform: translate(var(--tx), var(--ty));
  white-space: nowrap; cursor: pointer; font-family: inherit; opacity: 0; transition: opacity .3s ease; }
.vt-regiontag[data-region="outside"] { --tx: 0%; --ty: 0%; right: 0; top: 0;
  font-size: var(--sim-text-sm); padding: 4px 10px; }
.sim-dom-root--portrait .vt-regiontag[data-region="outside"] { writing-mode: vertical-rl; padding: 6px 4px; }
/* Portrait: the field is a narrow column, so the chips are compact (the text stays at the
   14px floor) and the two crescent labels sit in the middle of their own crescent, where
   the ring strokes cannot run under them. The lens label stays at the top of the lens. */
.sim-dom-root--portrait .vt-regiontag { padding: 2px 4px; }
.sim-dom-root--portrait .vt-regiontag[data-region="lminus"] { left: 33.87% !important; }
.sim-dom-root--portrait .vt-regiontag[data-region="mminus"] { left: 68.55% !important; }
.vt-stage:not([data-stage="0"]) .vt-regiontag { opacity: 1; animation: vt-pop .5s cubic-bezier(.2, 1.4, .4, 1);
  animation-delay: var(--d, 0s); }
.vt-stage[data-spot] .vt-regiontag { opacity: .36; }
.vt-stage[data-spot] .vt-regiontag.vt-lit { opacity: 1; border-color: var(--sim-accent); }
.vt-stage .vt-regiontag.vt-pulse { animation: vt-pulse .6s ease; }
.vt-vol-head { fill: var(--vt-crowd-soft); }
.vt-vol-body { fill: var(--vt-crowd); }
@keyframes vt-pop { from { transform: translate(var(--tx), var(--ty)) scale(.6); } to { transform: translate(var(--tx), var(--ty)) scale(1); } }
@keyframes vt-pulse { 0% { transform: translate(var(--tx), var(--ty)) scale(1); } 45% { transform: translate(var(--tx), var(--ty)) scale(1.14); } 100% { transform: translate(var(--tx), var(--ty)) scale(1); } }
.vt-chip .vt-swatch { display: inline-block; vertical-align: -2px; margin-right: 6px; }
.vt-field { --vt-crowd: color-mix(in oklab, var(--sim-label) 58%, var(--sim-bg-surface));
  --vt-crowd-soft: color-mix(in oklab, var(--sim-label) 46%, var(--sim-bg-surface)); }
.vt-reset { cursor: pointer; font-family: inherit; margin-left: auto; }
.vt-desk { --vt-crowd: var(--sim-series-3); --vt-crowd-soft: var(--sim-series-3-ink); opacity: 0; }
.vt-stage[data-stage="2"] .vt-desk { opacity: 1; animation: vt-arrive .5s cubic-bezier(.2, 1.4, .4, 1) both; transform-box: fill-box; transform-origin: center; }
@keyframes vt-arrive { from { opacity: 0; transform: scale(.5); } to { opacity: 1; transform: none; } }
.vt-desknote { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: var(--sim-space-2); font: 800 var(--sim-text-lg)/1.2 var(--sim-font); color: var(--sim-label); }
.vt-desknote[hidden] { display: none; }
.vt-desknote i { font-style: normal; color: var(--sim-series-3-ink); }
@media (prefers-reduced-motion: reduce) { .vt-stage[data-stage="2"] .vt-desk { animation: none; } }
`;

export class VolunteerTallySceneLabelled extends VolunteerTallyBase {
  static WIDTH = 660;
  static HEIGHT = 500;  // sim-layout: the head row wraps once the Reset button arrives, so beat 1 reaches 494px
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 570;
  static BEAT_STEP_MAP = [
    [{ idx: 0, dwellMs: null }],  // the 120 dots, no rings, no region names
    [{ idx: 1, dwellMs: null }],  // the rings draw on, the four region names arrive
    [{ idx: 2, dwellMs: null }],  // the four names are held, nothing counted
  ];
  static ARIA_LABEL = 'A field of 120 volunteer dots with two rings drawn over it; every region is named: L - M, L \u2229 M, M - L and outside both rings.';
  static CONTROLS = [];

  /** The scene's own stylesheet: the ring layer over the field, the four region tags on it,
   *  the draw-on and pop keyframes and the spotlight dimming. */
  extraCss() { return EXTRA_CSS; }

  headHtml() {
    return this.volunteersChip() + this.ringLabels() +
      `<button type="button" class="sim-tag vt-reset" data-reset hidden>Reset</button>`;
  }

  /** The two ring labels, as static chips: this mount's only tappable things are the region tags. */
  ringLabels() {
    return [['L', 'teach a language', LANG_COUNT, 1], ['M', 'teach maths', MATHS_COUNT, 4]].map(([id, label, n, tone]) =>
      `<span class="sim-tag vt-chip vt-ringlabel" data-ringlabel="${id}" hidden>` +
      `<i class="vt-swatch" style="--c: var(--sim-series-${tone})"></i>${esc(label)}: <b>${n}</b></span>`).join('');
  }

  bodyHtml() {
    const f = fieldLayout();
    const rings = f.V.rings.map((r) =>
      `<circle class="vt-ring" data-ring="${r.id}" cx="${r.cx.toFixed(1)}" cy="${r.cy.toFixed(1)}" r="${r.r.toFixed(1)}" ` +
      `style="--len:${(2 * Math.PI * r.r).toFixed(1)};--d:${r.id === 'M' ? '0.12s' : '0s'}"/>`).join('');
    const tags = REGIONS.map((rg) => {
      const pos = rg.x == null ? '' : `left:${pct(rg.x, FIELD_W)};top:${pct(rg.y, FIELD_H)};`;
      return `<button type="button" class="sim-tag vt-regiontag" data-region="${rg.id}" ` +
        `style="${pos}--d:${rg.d}s" disabled>${esc(rg.name)}</button>`;
    }).join('');
    return `<div class="sim-card"><div class="vt-stage" data-stage="0"><div class="vt-fieldbox">` +
      `${this.crowdFieldSvg()}<svg class="vt-rings" viewBox="0 0 ${FIELD_W} ${FIELD_H}" aria-hidden="true">${rings}</svg>` +
      `${tags}</div></div></div>` +
      `<div class="vt-desknote" data-desknote hidden><i>10 at the desk</i><span>138 \u2212 130 = 8, not 18</span></div>`;
  }

  /** The 120 volunteers: one small bust (head and shoulders) each, on the helper's own dot
   *  positions, so the 120 marks, the ring geometry and the counts are unchanged - only the
   *  mark is a person now, not a bead: the field reads as a crowd of 120 people. */
  crowdFieldSvg() {
    const { dots } = fieldLayout();
    const m = bustMetrics(dots);
    const people = dots.map((d) =>
      `<g class="vt-dot" data-m="${d.m}" transform="translate(${d.x.toFixed(1)} ${d.y.toFixed(1)})">` +
      `<circle class="vt-vol-head" cx="0" cy="${m.cy.toFixed(2)}" r="${m.hr.toFixed(2)}"/>` +
      `<path class="vt-vol-body" d="M ${(-m.bw).toFixed(2)} ${m.by.toFixed(2)} ` +
      `A ${m.bw.toFixed(2)} ${m.bw.toFixed(2)} 0 0 1 ${m.bw.toFixed(2)} ${m.by.toFixed(2)} Z"/>` +
      `</g>`).join('');
    const figure = (cls, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><g class="${cls}">` +
      `<circle class="vt-vol-head" cx="0" cy="${m.cy.toFixed(2)}" r="${m.hr.toFixed(2)}"/>` +
      `<path class="vt-vol-body" d="M ${(-m.bw).toFixed(2)} ${m.by.toFixed(2)} ` +
      `A ${m.bw.toFixed(2)} ${m.bw.toFixed(2)} 0 0 1 ${m.bw.toFixed(2)} ${m.by.toFixed(2)} Z"/></g></g>`;
    const desk = deskSpots(fieldLayout().V).map((p) => figure('vt-desk', p.x, p.y, 1.25)).join('');
    return `<svg class="vt-field" data-lit="none" viewBox="0 0 ${FIELD_W} ${FIELD_H}" role="img" ` +
      `aria-label="A field of 120 volunteer figures.">${people}${desk}</svg>`;
  }

  noteRows() {
    return [{ text: 'One figure, one volunteer. Rings not to scale.' }];
  }

  wire() {
    this._f = fieldLayout();
    this._els.stage = this.root.querySelector('.vt-stage');
    this._els.field = this.root.querySelector('.vt-field');
    this._els.tags = Array.from(this.root.querySelectorAll('[data-region]') ?? []);
    this._els.tags.forEach((el) => {
      if (el.addEventListener) el.addEventListener('click', () => this._tap(el.getAttribute('data-region')));
    });
    const reset = this.root.querySelector('[data-reset]');
    if (reset && reset.addEventListener) reset.addEventListener('click', () => this._reset());
  }

  onStep(step) {
    const b = Math.max(0, Math.min(2, step ?? 0));
    const stage = this._els.stage;
    if (stage) stage.setAttribute('data-stage', String(b));
    this.root.querySelectorAll('[data-ringlabel]')?.forEach((el) => {
      if (b >= 1) el.removeAttribute('hidden'); else el.setAttribute('hidden', '');
    });
    const total = this.root.querySelector('[data-chip="volunteers"]');
    if (total) total.innerHTML = b === 2 ? `In the box: <b>${VOLUNTEERS + DESK}</b>` : `Volunteers: <b>${VOLUNTEERS}</b>`;
    this.root.querySelector('[data-desknote]')?.toggleAttribute?.('hidden', b !== 2);
    const reset = this.root.querySelector('[data-reset]');
    if (reset) { if (b >= 1) reset.removeAttribute('hidden'); else reset.setAttribute('hidden', ''); }
    this.root.querySelectorAll('[data-region]')?.forEach((el) => {
      if (b >= 1) el.removeAttribute('disabled'); else el.setAttribute('disabled', '');
    });
    if ((this._s.beat ?? 0) !== b) {
      Object.assign(this._s, { spot: null, pulse: null });
      this._clearSpot();
    }
    Object.assign(this._s, { beat: b });
  }

  /** A tap on a region tag: it pulses once and the other three dim. Nothing is counted. */
  _tap(id) {
    if ((this._s.beat ?? 0) < 1) return;
    Object.assign(this._s, { spot: id, pulse: id });
    const stage = this._els.stage;
    if (stage) stage.setAttribute('data-spot', id);
    (this._els.tags ?? []).forEach((el) => {
      el.classList?.remove('vt-pulse', 'vt-lit');
      if (el.getAttribute('data-region') === id) {
        el.classList?.add('vt-lit');
        void el.offsetWidth;  // let the pulse run again when the same tag is tapped twice
        el.classList?.add('vt-pulse');
      }
    });
  }

  /** Reset: the pulse and the spotlight go, the names stay. */
  _reset() {
    Object.assign(this._s, { spot: null, pulse: null });
    this._clearSpot();
  }

  _clearSpot() {
    const stage = this._els.stage;
    if (stage) stage.removeAttribute('data-spot');
    (this._els.tags ?? []).forEach((el) => el.classList?.remove('vt-pulse', 'vt-lit'));
  }

  testState() {
    return {
      stage: this.stepIndex ?? 0,
      beat: this._s.beat ?? 0,
      spot: this._s.spot ?? null,
      pulse: this._s.pulse ?? null,
      tags: (this._els.tags ?? []).map((el) => (el.textContent || '').trim()),
      dots: (this.root.querySelectorAll('.vt-dot') ?? []).length,
    };
  }
}
