/**
 * VolunteerTallyScene-return - blk-l01-s07, "Back to the 120" (courses/sets, L01).
 *
 * The same 120 volunteers as a field of 120 unnamed dots in one card. Beat 0 the dots alone; beat 1
 * two rings draw on over them (92 on the language sheet, 46 on the maths sheet) and the overlap takes the
 * reasoned 18: 138 - 120. Beat 2 keeps the picture and the two phrases ask what comes next. Tapping
 * inside a ring lights its members; tapping in the overlap pulses the 18.
 *
 * Subclass of the shared VolunteerTallyBase (same panels, a ring layer on top): it overrides only the
 * hooks and never onBeatChange, and mutates this._s only through Object.assign.
 * Base chain: extends DomSimulation, via ./VolunteerTallyBase.js
 * (that file wraps it as withClock(DomSimulation)).
 */
import { VolunteerTallyBase, FIELD_W, fieldLayout } from './VolunteerTallyBase.js';
import { circleD, drawOnCircle } from 'simulations/base/kit/SimDrawOnSvg.js';
import { spotlight, indicateSvg, focusK } from 'simulations/base/kit/SimFocusSvg.js';
import { liveChip } from 'simulations/base/kit/SimSvg.js';

const OVERLAP = 18;      // 138 - 120 [slide]
const RING_DRAW = 1.3;   // both rings draw on
const LENS_AFTER = 0.8;  // the 18 starts fading in this long into the ring draw
const LENS_IN = 0.5;     // how long the 18 takes to appear
const SPOT_RAMP = 0.4;   // the spotlight's dim ramps in over this
const PULSE_AT = 0.2;    // beat 2: the 18 pulses once, then holds
const PULSE_LEN = 0.6;

const clamp01 = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : v);

export class VolunteerTallySceneReturn extends VolunteerTallyBase {
  static WIDTH = 660;
  static HEIGHT = 480;  // the tallest interaction state measures 461px; 480 also matches the base, so the two mounts keep one panel size
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 570;
  static BEAT_STEP_MAP = [
    [{ idx: 0, dwellMs: null }],  // the 120 dots, no rings
    [{ idx: 1, dwellMs: null }],  // the rings draw on, the 18 appears
    [{ idx: 2, dwellMs: null }],  // the 18 pulses once and is held
  ];
  static ARIA_LABEL = 'The same 120 volunteers as dots; two rings appear over them and the overlap reads 18.';
  static CONTROLS = [];

  headHtml() { return this.volunteersChip() + this.ringChips(); }

  extraCss() {
    return `
.vt-field[data-lit="none"][data-rings="1"] .vt-dot[data-m="1"] { fill: var(--sim-series-1); }
.vt-field[data-lit="none"][data-rings="1"] .vt-dot[data-m="2"] { fill: var(--sim-series-4); }
.vt-field[data-lit="none"][data-rings="1"] .vt-dot[data-m="3"] { fill: var(--sim-series-5); }
`;
  }

  bodyHtml() { return `<div class="sim-card vt-fieldbox" data-zone="field">${this.dotFieldSvg()}</div>`; }

  noteRows() { return [{ text: 'One dot, one volunteer. Rings not to scale.' }]; }

  wire() {
    this._f = fieldLayout();
    this._els.field = this.root.querySelector('.vt-field');
    if (this._els.field && this._els.field.addEventListener) {
      this._els.field.addEventListener('click', (e) => this._tap(e));
    }
    this.root.querySelectorAll('[data-ringbtn]').forEach((b) => {
      b.addEventListener('click', () => this._light(b.getAttribute('data-ringbtn')));
    });
  }

  testState() {
    const lens = this.live && this.live.get ? this.live.get('lens') : null;
    return {
      stage: this.stepIndex ?? 0,
      lit: this._s.lit ?? null,
      ringsDrawn: !!this._s.ringsDone,
      lensShown: !!this._s.lensShown,
      lensText: lens ? (lens.textContent || '').trim() : '',
      pulseDone: !!this._s.pulseDone,
      dots: this.root.querySelectorAll('.vt-dot').length,
    };
  }

  onStep(step) {
    this.clockReset();
    if (step < 1) {
      Object.assign(this._s, { lit: null, litAt: null, pulseAt: null, ringsAt: null, ringsDone: false, lensShown: false, pulseDone: false });
    } else if (step === 1) {
      Object.assign(this._s, { lit: null, litAt: null, pulseAt: null, ringsAt: 0, ringsDone: false, lensShown: false, pulseDone: false });
      this.play(RING_DRAW + LENS_IN + 0.4);
    } else {
      // nothing else changes here: keep the lit ring and the drawn rings, reset only the pulse
      Object.assign(this._s, { ringsAt: this._s.ringsAt ?? 0, pulseAt: PULSE_AT, pulseDone: false });
      this._rerun(PULSE_AT + PULSE_LEN + 0.3);
    }
    this._els.field?.setAttribute('data-rings', step >= 1 ? '1' : '0');
    if (step < 2) this._els.field?.setAttribute('data-lit', 'none');
    this._syncChips();
  }

  animate(st, t) {
    const step = this.stepIndex ?? 0;
    const f = this._els.field;
    if (step < 1 || !f) return;
    const live = this.live;
    const tl = st.anchor(f, 0, 0), br = st.anchor(f, 1, 1);
    const k = ((br.x - tl.x) / FIELD_W) || 1;
    const X = (x) => tl.x + x * k, Y = (y) => tl.y + y * k;
    const { V, lens } = this._f;

    // the rings draw on over the dots, then stay drawn
    const rp = this._s.ringsDone ? 1 : clamp01((t - (this._s.ringsAt ?? 0)) / RING_DRAW);
    if (rp >= 1) this._s.ringsDone = true;
    for (const id of ['L', 'M']) {
      const r = V.ring(id);
      drawOnCircle(live, `ring${id}`, X(r.cx), Y(r.cy), r.r * k, rp, { stroke: `var(--sim-series-${id === 'L' ? 1 : 4})`, lw: 5 });
    }

    // the overlap takes the reasoned 18
    const la = this._s.lensShown ? 1 : clamp01((t - (this._s.ringsAt ?? 0) - LENS_AFTER) / LENS_IN);
    if (la >= 1) this._s.lensShown = true;
    const el = liveChip(live, 'lens', String(OVERLAP), X(lens.x), Y(lens.y), { tone: 'plain', size: 'big', alpha: Math.max(0, la) });

    // beat 2: the 18 pulses once and is held
    const pu = this._s.pulseDone ? 1 : clamp01((t - (this._s.pulseAt ?? PULSE_AT)) / PULSE_LEN);
    if (pu >= 1) this._s.pulseDone = true;
    if (pu > 0 && pu < 1 && el) live.css(el, { transform: indicateSvg(pu, X(lens.x), Y(lens.y)).transform });

    // a tap rims the lit ring and dims the rest
    if (this._s.lit) {
      const r = V.ring(this._s.lit);
      spotlight(live, 'spot', circleD(X(r.cx), Y(r.cy), r.r * k), focusK(Math.max(0, t - (this._s.litAt ?? 0)), SPOT_RAMP),
        { box: { x: 0, y: 0, w: st.W, h: st.H }, dim: 0.35 });
    }
  }

  /** A tap inside the field: the overlap pulses, either ring lights up. */
  _tap(e) {
    const st = this.clockStage(), f = this._els.field;
    if (!st || !f) return;
    const tl = st.anchor(f, 0, 0), br = st.anchor(f, 1, 1);
    const k = ((br.x - tl.x) / FIELD_W) || 1;
    const p = st.point(e);
    const m = this._f.V.regionOf({ x: (p.x - tl.x) / k, y: (p.y - tl.y) / k });
    if (m === 3) this._pulse();
    else if (m === 1) this._light('L');
    else if (m === 2) this._light('M');
  }

  _light(id) {
    if ((this.stepIndex ?? 0) < 1) return;
    Object.assign(this._s, { lit: id, litAt: this.clock ?? 0 });
    const f = this._els.field;
    if (f) f.setAttribute('data-lit', id);
    this._syncChips();
    this._rerun(SPOT_RAMP + 0.3);
  }

  _pulse() {
    if ((this.stepIndex ?? 0) < 1) return;
    Object.assign(this._s, { pulseAt: this.clock ?? 0, pulseDone: false });
    this._rerun(PULSE_LEN + 0.3);
  }

  _syncChips() {
    const step = this.stepIndex ?? 0;
    this.root.querySelectorAll('[data-ringbtn]').forEach((b) => {
      const id = b.getAttribute('data-ringbtn');
      if (step < 1) b.setAttribute('hidden', '');
      else b.removeAttribute('hidden');
      b.setAttribute('aria-pressed', this._s.lit === id ? 'true' : 'false');
    });
  }
}
