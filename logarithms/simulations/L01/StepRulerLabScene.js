/**
 * StepRulerLabScene - Companion SvgScene for logarithms L01 Socratic episode.
 * Animates sequential x10 hop arcs + counter progression, and provides a draggable
 * cushioned marker along both the times-10 ruler and the equal-addition linear ruler
 * (adapted from PopulationRulerScene). Matches StepRulerScene + LogCast visual system.
 * Colours are tokens only. ASCII only.
 */
import { SvgScene, chip, cushionCircle } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, markerSvg, hopSvg, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, logRuler } from '../shared/LogCast.js';
import { esc } from 'simulations/base/SimUi.js';

const TIMES = String.fromCharCode(215);
const LABELS = ['1', '10', '100', '1,000', '10,000', '1,00,000', '10,00,000'];
const STEP_VALUES = ['Start (1)', 'Step 1', 'Step 3', 'All steps'];
const VIEWS = ['ruler', 'linear-vs-log', 'one-step-check', 'count-steps', 'transfer-dish'];
const MAX_VAL = 1000000;

const STEP_OBS = {
  'Start (1)': 'Ruler reset to the two endpoints: 1 at step 0 and 10,00,000 at step 6.',
  'Step 1': 'Moved 1 step right: 1 times 10 equals 10 on step 1, not 1,000.',
  'Step 3': 'Stepped times 10 three times (1, 10, 100, 1,000): 1,000 lands on step 3, right in the middle.',
  'All steps': 'Revealed all six times-10 steps: 1, 10, 100, 1,000, 10,000, 1,00,000, and 10,00,000.',
};

const REPLAY_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" style="fill:none;stroke:currentColor;stroke-width:2.8;stroke-linecap:round"/><path d="M19.8 3.8v4.8h-4.8" style="fill:none;stroke:currentColor;stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round"/></svg>';

function normStep(v) {
  const s = String(v ?? '').trim();
  return STEP_VALUES.includes(s) ? s : 'Start (1)';
}

function normView(v) {
  const s = String(v ?? '').trim();
  return VIEWS.includes(s) ? s : 'ruler';
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const n1 = (v) => (Math.round(v * 10) / 10).toString();

function fmtIndian(n) {
  const r = Math.round(n);
  if (r < 1000) return String(r);
  const s = String(r);
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last3}`;
}

function stepToK(step) {
  if (step === 'Step 1') return 1;
  if (step === 'Step 3') return 3;
  if (step === 'All steps') return 6;
  return 0;
}

const SCENE_CSS = `
.srl-cap {
  position: absolute;
  transform: translateX(-50%);
  font: 800 17px/1.2 var(--sim-font);
  color: var(--sim-label-muted);
  white-space: nowrap;
  pointer-events: none;
}
.srl-cap b { color: var(--sim-label); }
.srl-sub {
  position: absolute;
  transform: translateX(-50%);
  font: 700 15px/1.2 var(--sim-font);
  color: var(--sim-label-muted);
  white-space: nowrap;
  pointer-events: none;
}
.srl-tag {
  position: absolute;
  transform: translate(-50%, -50%);
  padding: 4px 11px;
  border-radius: 999px;
  background: var(--sim-bg-surface);
  border: 1.5px solid var(--sim-stroke);
  color: var(--sim-label);
  font: 800 15px/1.15 var(--sim-font);
  white-space: nowrap;
  pointer-events: none;
}
.srl-tag--accent {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface));
}
.srl-tag--good {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.srl-cue {
  position: absolute;
  transform: translate(-50%, -50%);
  padding: 4px 12px;
  border-radius: 999px;
  background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface));
  border: 1.5px solid var(--sim-accent);
  color: var(--sim-label);
  font: 700 15px/1.15 var(--sim-font);
  white-space: nowrap;
  pointer-events: none;
}
.srl-hit {
  position: absolute;
  border: 0;
  padding: 0;
  background: transparent;
  cursor: pointer;
  border-radius: 8px;
}
.srl-hit:hover {
  background: color-mix(in oklab, var(--sim-accent) 10%, transparent);
}
.srl-hit:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.srl-replay {
  position: absolute;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--sim-bg-surface);
  border: 1.5px solid var(--sim-stroke);
  color: var(--sim-label);
  font: 700 15px/1.1 var(--sim-font);
  cursor: pointer;
  transform: translate(-100%, 0);
}
.srl-replay:hover {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface));
}
.srl-replay:focus-visible {
  outline: 2.5px solid var(--sim-accent);
  outline-offset: 2px;
}
.sv-stage .sv-chip.sv-chip--sm { font-size: 15px; }
.nl-plab {
  text-anchor: middle;
  fill: var(--sim-label);
  font-family: var(--sim-font);
  font-weight: 800;
}
.nl-plab--lit {
  fill: var(--sim-accent);
}
.nl-pstep {
  text-anchor: middle;
  fill: var(--sim-label-muted);
  font-family: var(--sim-font);
  font-weight: 700;
}
`;

export class StepRulerLabScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 354;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 424;
  static PORTRAIT_BREAKPOINT_PX = 420;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];

  static CONTROLS = [
    {
      id: 'step',
      label: 'Walk the ruler',
      type: 'segmented',
      options: [
        { value: 'Start (1)', label: 'Start (1)' },
        { value: 'Step 1', label: 'Step 1' },
        { value: 'Step 3', label: 'Step 3' },
        { value: 'All steps', label: 'All steps' },
      ],
      value: 'Start (1)',
    },
  ];

  static EPISODE_STATES = {
    'setup-ruler': {
      params: { step: 'Start (1)', view: 'ruler' },
      interactiveControls: [],
      ariaLabel: 'A times-10 ruler from step 0 (labelled 1) to step 6 (labelled 10,00,000), with intermediate steps 1 through 5 blank.',
    },
    'observe-ruler': {
      params: { step: 'Start (1)', view: 'ruler' },
      interactiveControls: ['step'],
      observations: { step: STEP_OBS },
      ariaLabel: 'Interactive times-10 ruler from 1 at step 0 to 10,00,000 at step 6. Drag the marker or choose Step 1, Step 3, or All steps to watch sequential times-10 hops.',
    },
    'coach-linear': {
      params: { step: 'Step 3', view: 'linear-vs-log' },
      interactiveControls: [],
      ariaLabel: 'Side-by-side comparison of an equal-addition ruler, where 1,000 is squashed right next to 0 and 5,00,000 is in the middle, above a times-10 ruler where 1,000 sits at step 3 right in the middle. Drag either marker to compare.',
    },
    'coach-midpoint': {
      params: { step: 'All steps', view: 'linear-vs-log' },
      interactiveControls: [],
      ariaLabel: 'Comparison showing 5,00,000 at the midpoint of an equal-addition ruler versus 1,000 at step 3, the midpoint of the times-10 ruler from 1 to 10,00,000. Drag either marker to compare.',
    },
    'coach-one-step': {
      params: { step: 'Step 1', view: 'one-step-check' },
      interactiveControls: [],
      ariaLabel: 'Times-10 ruler highlighting the first three multiplications: step 0 to 1 multiplies 1 by 10 to give 10, step 1 to 2 gives 100, and step 2 to 3 gives 1,000.',
    },
    'coach-count-steps': {
      params: { step: 'All steps', view: 'count-steps' },
      interactiveControls: [],
      ariaLabel: 'Times-10 ruler showing five times-10 hops from 1 at step 0 to 1,00,000 at step 5, distinguishing 5 steps and 5 zeros from 6 digits.',
    },
    'transfer-setup': {
      params: { step: 'Start (1)', view: 'transfer-dish' },
      interactiveControls: [],
      ariaLabel: 'A times-10 bacteria scale starting at 1 at step 0 where each step to the right multiplies the count by 10, with steps 1 through 6 left unlabelled.',
    },
    'summary-ruler': {
      params: { step: 'All steps', view: 'ruler' },
      interactiveControls: [],
      ariaLabel: 'Complete times-10 ruler showing steps 0 through 6 labelled 1, 10, 100, 1,000, 10,000, 1,00,000, and 10,00,000, with 1,000 highlighted at step 3.',
    },
  };

  static ARIA_LABEL = 'Interactive times-10 ruler exploring where powers of 10 land when each step multiplies by 10.';

  constructor(container, opts) {
    super(container, opts);
    this._step = 'Start (1)';
    this._view = 'ruler';
    this._markerK = 0; // active step position (0..6) on main ruler
    this._dualK = 3; // linked log10 position (0..6) on linear-vs-log view
    this._dragMode = null; // 'main' | 'linear' | 'log' | null
    this._dragGeo = null;
    this._hopTarget = 0;
    this._hopProg = 0; // continuous 0.._hopTarget during sequential hop animation
  }

  css() {
    return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS;
  }

  stageHeight(st) {
    return st.portrait ? 400 : 330;
  }

  _guard(id) {
    if (Array.isArray(this._episodeInteractiveControls)) {
      return this._episodeInteractiveControls.includes(id);
    }
    return true;
  }

  getControlValue(id) {
    if (id === 'step') return this._step;
    return undefined;
  }

  _targetHopsForState() {
    if (this._view === 'one-step-check') return 3;
    if (this._view === 'count-steps') return 5;
    if (this._view === 'linear-vs-log') return 3;
    if (this._view === 'transfer-dish') return 1;
    return this._markerK;
  }

  _triggerHopAnim() {
    const target = this._targetHopsForState();
    this._hopTarget = target;
    if (target <= 0) {
      this._hopProg = 0;
      return;
    }
    this._hopProg = 0;
    const durSec = Math.min(1.65, 0.42 + target * 0.22);
    this.play(durSec);
  }

  enter() {
    this._dragMode = null;
    this._markerK = stepToK(this._step);
    this._dualK = 3;
    this._triggerHopAnim();
  }

  applyWorldParams(p = {}) {
    const prevView = this._view;
    const prevStep = this._step;
    if (p.step !== undefined) this._step = normStep(p.step);
    if (p.view !== undefined) this._view = normView(p.view);
    if (this._view !== prevView || this._step !== prevStep) {
      this._dragMode = null;
      this._markerK = stepToK(this._step);
      this._dualK = 3;
      this.repaint();
      this._triggerHopAnim();
      return;
    }
    this.repaint();
  }

  onControlChange(id, v) {
    if (!this._applyingEpisodeState && !this._guard(id)) return;
    if (id === 'step') {
      const next = normStep(v);
      const changed = next !== this._step;
      this._step = next;
      this._markerK = stepToK(next);
      this.repaint();
      if (changed) this._triggerHopAnim();
    }
  }

  async setup() {
    await super.setup();
    this._onClick = (e) => {
      const rep = e.target?.closest?.('[data-replay]');
      if (rep) {
        this._triggerHopAnim();
        return;
      }
      const btn = e.target?.closest?.('.srl-hit[data-step]');
      if (!btn || !this._guard('step')) return;
      const next = normStep(btn.getAttribute('data-step'));
      this.onControlChange('step', next);
      this.recordObservation?.('step', next);
    };
    this.root.addEventListener('click', this._onClick);
  }

  destroy() {
    if (this._onClick && this.root) this.root.removeEventListener('click', this._onClick);
    super.destroy();
  }

  animate(st, t) {
    if (this._hopTarget <= 0 || this._dragMode) return;
    const durSec = Math.min(1.65, 0.42 + this._hopTarget * 0.22);
    const prog = clamp(t / durSec, 0, 1) * this._hopTarget;
    if (Math.abs(prog - this._hopProg) > 0.01 || (prog >= this._hopTarget && this._hopProg < this._hopTarget)) {
      this._hopProg = prog;
      const out = this.paint(st);
      this.sv?.render(out.svg, out.over ?? '', '');
    }
  }

  pointerDown(p) {
    const g = this._dragGeo;
    if (!g) return false;
    if (g.mode === 'main' && this._guard('step')) {
      const mx = g.x0 + (this._markerK / 6) * (g.x1 - g.x0);
      if (Math.hypot(p.x - mx, p.y - g.y) <= 34 || (Math.abs(p.y - g.y) <= 28 && p.x >= g.x0 - 16 && p.x <= g.x1 + 16)) {
        this._dragMode = 'main';
        this._updateMainDrag(p.x);
        return true;
      }
    } else if (g.mode === 'dual') {
      if (Math.abs(p.y - g.topY) <= 30 && p.x >= g.x0 - 16 && p.x <= g.x1 + 16) {
        this._dragMode = 'linear';
        this._updateDualDrag(p.x, 'linear');
        return true;
      }
      if (Math.abs(p.y - g.botY) <= 32 && p.x >= g.x0 - 16 && p.x <= g.x1 + 16) {
        this._dragMode = 'log';
        this._updateDualDrag(p.x, 'log');
        return true;
      }
    }
    return false;
  }

  pointerMove(p) {
    if (!this._dragMode || !this._dragGeo) return false;
    if (this._dragMode === 'main') {
      return this._updateMainDrag(p.x);
    }
    return this._updateDualDrag(p.x, this._dragMode);
  }

  pointerUp() {
    if (!this._dragMode) return;
    const wasMain = this._dragMode === 'main';
    this._dragMode = null;
    if (wasMain) {
      const k = Math.round(this._markerK);
      this._markerK = k;
      this._hopTarget = k;
      this._hopProg = k;
      const mapped = k === 0 ? 'Start (1)' : k === 1 ? 'Step 1' : k === 3 ? 'Step 3' : k === 6 ? 'All steps' : null;
      if (mapped) {
        this._step = mapped;
        this.recordObservation?.('step', mapped);
      }
      this.repaint();
    } else {
      this.repaint();
    }
  }

  _updateMainDrag(px) {
    const g = this._dragGeo;
    const rawK = ((px - g.x0) / (g.x1 - g.x0)) * 6;
    const k = clamp(Math.round(rawK), 0, 6);
    if (k !== this._markerK) {
      this._markerK = k;
      this._hopTarget = k;
      this._hopProg = k;
      const mapped = k === 0 ? 'Start (1)' : k === 1 ? 'Step 1' : k === 3 ? 'Step 3' : k === 6 ? 'All steps' : null;
      if (mapped) {
        this._step = mapped;
        this.recordObservation?.('step', mapped);
      }
      return true;
    }
    return false;
  }

  _updateDualDrag(px, which) {
    const g = this._dragGeo;
    const frac = clamp((px - g.x0) / (g.x1 - g.x0), 0, 1);
    let nextK;
    if (which === 'log') {
      // Snap cleanly near integer steps on the times-10 ruler
      const raw = frac * 6;
      const nearest = Math.round(raw);
      nextK = Math.abs(raw - nearest) < 0.22 ? nearest : raw;
    } else {
      // Linear ruler drag: value = max(1, frac * 1,000,000) -> k = log10(val)
      const val = Math.max(1, frac * MAX_VAL);
      nextK = clamp(Math.log10(val), 0, 6);
    }
    if (Math.abs(nextK - this._dualK) > 0.015) {
      this._dualK = nextK;
      return true;
    }
    return false;
  }

  _replayBtn(W) {
    return `<button type="button" class="srl-replay" data-replay="1" aria-label="Replay times-10 hops" style="left:${W - 10}px;top:10px">${REPLAY_SVG}<span>Replay</span></button>`;
  }

  _drawSequentialHops(pr, targetHops, prog, lift, portrait) {
    let svg = '';
    let over = '';
    if (targetHops <= 0 || prog <= 0) return { svg, over };

    const fullCount = Math.floor(prog + 1e-6);
    const partial = prog - fullCount;

    for (let i = 0; i < Math.min(fullCount, targetHops); i++) {
      const h = hopSvg(pr, i, i + 1, {
        tone: 'accent',
        text: `${TIMES}10`,
        lift: portrait && i % 2 ? lift + 18 : lift,
      });
      svg += h.svg;
      over += h.over;
    }

    // Active hopping arc + bouncing ball for the in-progress hop
    if (fullCount < targetHops && partial > 0.01) {
      const i = fullCount;
      const xa = pr.x(i);
      const xb = pr.x(i + 1);
      const y = pr.y - 8;
      const arcLift = portrait && i % 2 ? lift + 18 : lift;
      const cx = (xa + xb) / 2;
      const cy = y - arcLift * 2;
      const d = `M${n1(xa)} ${n1(y)}Q${n1(cx)} ${n1(cy)} ${n1(xb)} ${n1(y)}`;
      svg += `<path d="${d}" pathLength="1" style="fill:none;stroke:var(--sim-accent);stroke-width:4.5;stroke-linecap:round;stroke-dasharray:${partial.toFixed(3)} 2"/>`;
      // Quadratic Bezier point for the hopping counter bead
      const u = partial;
      const bx = (1 - u) * (1 - u) * xa + 2 * (1 - u) * u * cx + u * u * xb;
      const by = (1 - u) * (1 - u) * y + 2 * (1 - u) * u * cy + u * u * y;
      svg += cushionCircle(bx, by, 7, 'var(--sim-accent)');
    }
    return { svg, over };
  }

  paint(st) {
    this._dragGeo = null;
    if (this._view === 'linear-vs-log') return this._paintLinearVsLog(st);
    if (this._view === 'one-step-check') return this._paintOneStepCheck(st);
    if (this._view === 'count-steps') return this._paintCountSteps(st);
    if (this._view === 'transfer-dish') return this._paintTransferDish(st);
    return this._paintMainRuler(st);
  }

  _paintMainRuler(st) {
    const P = st.portrait;
    const W = st.W;
    const pad = P ? 54 : 72;
    const rulerY = P ? 204 : 180;
    const labelSize = P ? 15 : 17;
    const stepPx = P ? 15 : 16;
    const rowY = rulerY + (P ? 88 : 66);
    const interactive = this._guard('step');

    const pr = powersRuler({
      rect: { x: 0, y: rulerY - 56, w: W, h: 112 },
      at: 0.5,
      base: 10,
      kMin: 0,
      kMax: 6,
      pad,
      zone: false,
      steps: false,
      labelSize,
      indian: true,
    });
    pr.ticks = pr.ticks.map((t) => ({ ...t, label: null }));
    const base = logRuler(pr, { steps: false });

    this._dragGeo = { mode: 'main', x0: pr.x(0), x1: pr.x(6), y: pr.y };

    let svg = base.svg;
    let over = base.over;

    const targetK = this._markerK;
    const prog = this._dragMode ? targetK : this._hopProg;
    const reachedK = Math.min(6, Math.floor(prog + 1e-6));

    // Shown tick labels: endpoints always visible, plus every step reached so far
    const shownSet = new Set([0, 6]);
    for (let k = 1; k <= reachedK; k++) shownSet.add(k);
    const shown = [...shownSet].sort((a, b) => a - b);

    over += `<span class="srl-cap" style="left:${P ? W / 2 - 22 : W / 2 - 20}px;top:${P ? 14 : 16}px">each step multiplies by <b>10</b></span>`;

    const accentK = reachedK === 3 || (this._step === 'All steps' && !this._dragMode) ? 3 : reachedK > 0 ? reachedK : -1;
    svg += this._drawLabels(pr, shown, labelSize, P, accentK);
    svg += this._drawStepRow(pr, rowY, stepPx, reachedK);

    // Sequential x10 hops
    const hops = this._drawSequentialHops(pr, targetK, prog, P ? 26 : 32, P);
    svg += hops.svg;
    over += hops.over;

    // Live marker + counter readout
    if (interactive) {
      const mx = pr.x(reachedK);
      svg += `<g class="sv-drag" aria-label="Drag marker along times-10 ruler">${cushionCircle(mx, pr.y, 11, 'var(--sim-accent)')}</g>`;
      const badgeTxt = reachedK === 0
        ? 'Step 0: 1 (drag right to multiply by 10)'
        : `${reachedK} ${reachedK === 1 ? 'hop' : 'hops'} of ${TIMES}10 = ${LABELS[reachedK]}`;
      over += `<span class="srl-tag srl-tag--accent" style="left:${W / 2}px;top:${P ? 64 : 62}px">${badgeTxt}</span>`;

      over += `<span class="srl-cue" style="left:${W / 2}px;top:${P ? 364 : 298}px">Drag the dot or tap Step 1, Step 3, or Step 6</span>`;
      const targets = [
        { k: 1, val: 'Step 1', aria: 'Jump to Step 1 (10)' },
        { k: 3, val: 'Step 3', aria: 'Jump to Step 3 (1,000)' },
        { k: 6, val: 'All steps', aria: 'Reveal all six steps up to 10,00,000' },
      ];
      for (const t of targets) {
        const cx = pr.x(t.k);
        const bw = P ? 48 : 66;
        const bh = 46;
        over += `<button type="button" class="srl-hit" data-step="${esc(t.val)}" aria-label="${esc(t.aria)}" style="left:${n1(cx - bw / 2)}px;top:${n1(rowY - 26)}px;width:${bw}px;height:${bh}px"></button>`;
      }
      if (targetK > 0) over += this._replayBtn(W);
    } else if (this._step === 'All steps') {
      // Summary view: highlight 1,000 at step 3 with sequential hops
      const m = this._marker(pr, 3, '1,000 at step 3', P ? 86 : 76, W);
      svg += m.svg;
      over += m.over;
      over += this._replayBtn(W);
    }

    return { svg, over };
  }

  _paintLinearVsLog(st) {
    const P = st.portrait;
    const W = st.W;
    const pad = P ? 54 : 72;
    const topY = P ? 104 : 92;
    const botY = P ? 286 : 234;
    const x0 = pad;
    const x1 = W - pad;
    const midX = (x0 + x1) / 2;

    const k = this._dualK;
    const val = Math.pow(10, k);
    const linX = x0 + (val / MAX_VAL) * (x1 - x0);

    let svg = '';
    let over = '';

    over += `<span class="srl-cap" style="left:${W / 2}px;top:10px">Equal-addition vs <b>times-10</b> (drag either dot)</span>`;
    over += `<span class="srl-sub" style="left:${W / 2}px;top:${topY - 46}px">Equal-addition ruler: middle is 5,00,000</span>`;

    // Top linear ruler
    svg += `<line x1="${x0}" y1="${topY}" x2="${x1}" y2="${topY}" stroke="var(--sim-stroke)" stroke-width="3.5" stroke-linecap="round"/>`;
    for (const [x, lbl] of [[x0, '0'], [midX, '5,00,000'], [x1, '10,00,000']]) {
      svg += `<line x1="${x}" y1="${topY - 9}" x2="${x}" y2="${topY + 9}" stroke="var(--sim-stroke)" stroke-width="2.5"/>`;
      svg += `<text x="${x}" y="${topY + 28}" text-anchor="middle" fill="var(--sim-label)" font-size="15" font-weight="700">${lbl}</text>`;
    }

    // Bottom times-10 ruler
    over += `<span class="srl-sub" style="left:${W / 2}px;top:${botY - 52}px">Times-10 ruler: middle (step 3) is 1,000</span>`;
    const pr = powersRuler({
      rect: { x: 0, y: botY - 40, w: W, h: 80 },
      at: 0.5,
      base: 10,
      kMin: 0,
      kMax: 6,
      pad,
      zone: false,
      steps: false,
      labelSize: 15,
      indian: true,
    });
    pr.ticks = pr.ticks.map((t) => ({ ...t, label: null }));
    const base = logRuler(pr, { steps: false });
    svg += base.svg;
    over += base.over;

    this._dragGeo = { mode: 'dual', x0, x1, topY, botY };

    const shown = this._step === 'All steps' ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 6];
    svg += this._drawLabels(pr, shown, 15, P, Math.round(k));
    svg += this._drawStepRow(pr, botY + (P ? 74 : 56), 15, Math.round(k));

    // Sequential x10 hops up to integer part of k
    const hopK = Math.min(6, Math.round(k));
    const hops = this._drawSequentialHops(pr, hopK, this._dragMode ? hopK : Math.min(hopK, this._hopProg), 22, P);
    svg += hops.svg;
    over += hops.over;

    // Linked connector line + draggable cushioned balls on BOTH rulers
    const logX = pr.x(k);
    svg += `<line x1="${n1(linX)}" y1="${topY + 11}" x2="${n1(logX)}" y2="${botY - 11}" style="stroke:var(--sim-accent);stroke-width:2;stroke-dasharray:4 4;opacity:0.65"/>`;
    svg += `<g class="sv-drag" aria-label="Drag marker on linear ruler">${cushionCircle(linX, topY, 10, 'var(--sim-bad)')}</g>`;
    svg += `<g class="sv-drag" aria-label="Drag marker on times-10 ruler">${cushionCircle(logX, botY, 10, 'var(--sim-accent)')}</g>`;

    const valLabel = fmtIndian(val);
    const linTagX = clamp(linX, x0 + 68, x1 - 68);
    over += `<span class="srl-tag" style="left:${n1(linTagX)}px;top:${topY - 22}px">${valLabel}${val <= 10000 ? ' near 0' : ''}</span>`;

    const stepStr = Math.abs(k - Math.round(k)) < 0.05 ? `step ${Math.round(k)}` : `step ${k.toFixed(1)}`;
    const logTagX = clamp(logX, x0 + 78, x1 - 78);
    over += `<span class="srl-tag srl-tag--accent" style="left:${n1(logTagX)}px;top:${botY - 30}px">${valLabel} (${stepStr})</span>`;

    return { svg, over };
  }

  _paintOneStepCheck(st) {
    const P = st.portrait;
    const W = st.W;
    const pad = P ? 54 : 72;
    const rulerY = P ? 204 : 182;

    const pr = powersRuler({
      rect: { x: 0, y: rulerY - 56, w: W, h: 112 },
      at: 0.5,
      base: 10,
      kMin: 0,
      kMax: 6,
      pad,
      zone: false,
      steps: false,
      labelSize: P ? 15 : 17,
      indian: true,
    });
    pr.ticks = pr.ticks.map((t) => ({ ...t, label: null }));
    const base = logRuler(pr, { steps: false });

    let svg = base.svg;
    let over = base.over;
    over += `<span class="srl-cap" style="left:${P ? W / 2 - 22 : W / 2 - 20}px;top:16px">Step 1 is <b>10</b> — three ${TIMES}10 hops reach 1,000</span>`;
    svg += this._drawLabels(pr, [0, 1, 2, 3, 6], P ? 15 : 17, P, 1);
    svg += this._drawStepRow(pr, rulerY + (P ? 84 : 64), 15, Math.floor(this._hopProg));

    const hops = this._drawSequentialHops(pr, 3, this._hopProg, P ? 26 : 32, P);
    svg += hops.svg;
    over += hops.over;

    const m1 = this._marker(pr, 1, `1 ${TIMES} 10 = 10`, P ? 84 : 76, W);
    svg += m1.svg;
    over += m1.over;

    over += `<span class="srl-tag srl-tag--good" style="left:${W / 2}px;top:${P ? 364 : 296}px">Step 1 = 10, Step 2 = 100, Step 3 = 1,000</span>`;
    over += this._replayBtn(W);
    return { svg, over };
  }

  _paintCountSteps(st) {
    const P = st.portrait;
    const W = st.W;
    const pad = P ? 54 : 72;
    const rulerY = P ? 204 : 182;

    const pr = powersRuler({
      rect: { x: 0, y: rulerY - 56, w: W, h: 112 },
      at: 0.5,
      base: 10,
      kMin: 0,
      kMax: 6,
      pad,
      zone: false,
      steps: false,
      labelSize: P ? 15 : 16,
      indian: true,
    });
    pr.ticks = pr.ticks.map((t) => ({ ...t, label: null }));
    const base = logRuler(pr, { steps: false });

    let svg = base.svg;
    let over = base.over;
    over += `<span class="srl-cap" style="left:${P ? W / 2 - 22 : W / 2 - 20}px;top:16px">Count the <b>${TIMES}10 hops</b> from 1, not the digits</span>`;
    svg += this._drawLabels(pr, [0, 1, 2, 3, 4, 5, 6], P ? 15 : 16, P, 5);
    svg += this._drawStepRow(pr, rulerY + (P ? 84 : 64), 15, Math.floor(this._hopProg));

    const hops = this._drawSequentialHops(pr, 5, this._hopProg, P ? 26 : 30, P);
    svg += hops.svg;
    over += hops.over;

    const m5 = this._marker(pr, 5, '5 hops = 1,00,000', P ? 84 : 76, W);
    svg += m5.svg;
    over += m5.over;

    over += `<span class="srl-tag srl-tag--accent" style="left:${W / 2}px;top:${P ? 364 : 296}px">1,00,000 has 6 digits, but 5 zeros = 5 steps from 1</span>`;
    over += this._replayBtn(W);
    return { svg, over };
  }

  _paintTransferDish(st) {
    const P = st.portrait;
    const W = st.W;
    const pad = P ? 54 : 72;
    const rulerY = P ? 200 : 176;

    const pr = powersRuler({
      rect: { x: 0, y: rulerY - 56, w: W, h: 112 },
      at: 0.5,
      base: 10,
      kMin: 0,
      kMax: 6,
      pad,
      zone: false,
      steps: false,
      labelSize: P ? 15 : 17,
      indian: true,
    });
    pr.ticks = pr.ticks.map((t) => ({ ...t, label: null }));
    const base = logRuler(pr, { steps: false });

    let svg = base.svg;
    let over = base.over;
    over += `<span class="srl-cap" style="left:${W / 2}px;top:18px">Lab dish scale: each step multiplies bacteria by <b>10</b></span>`;
    svg += this._drawLabels(pr, [0], P ? 16 : 18, P, -1);
    svg += this._drawStepRow(pr, rulerY + (P ? 76 : 60), P ? 15 : 16, 0);
    const h = hopSvg(pr, 0, 1, { tone: 'accent', text: `${TIMES}10`, lift: 30 });
    svg += h.svg;
    over += h.over;
    over += `<span class="srl-tag" style="left:${W / 2}px;top:${P ? 104 : 96}px">Target count: 1,00,000 bacteria (1 lakh)</span>`;
    return { svg, over };
  }

  _drawLabels(pr, shown, size, portrait, accentK) {
    const sz = Math.max(15, size);
    let labSvg = '';
    for (const k of shown) {
      const x = pr.x(k);
      const low = portrait && k % 2 === 1;
      const by = pr.y + 22 + sz * 0.8 + (low ? 26 : 0);
      if (low) {
        labSvg += `<line x1="${x}" y1="${pr.y + 12}" x2="${x}" y2="${by - sz - 2}" stroke="var(--sim-stroke)" stroke-width="1.2" stroke-dasharray="2 2"/>`;
      }
      const cls = k === accentK ? 'nl-plab nl-plab--lit' : 'nl-plab';
      labSvg += `<text class="${cls}" x="${x}" y="${by}" font-size="${sz}">${LABELS[k]}</text>`;
    }
    return labSvg;
  }

  _drawStepRow(pr, rowY, stepPx, litUpTo = -1) {
    const sz = Math.max(15, stepPx);
    let s = '';
    for (let k = 0; k <= 6; k++) {
      const col = k <= litUpTo && litUpTo > 0 ? 'var(--sim-accent)' : 'var(--sim-label-muted)';
      s += `<text class="nl-pstep" x="${pr.x(k)}" y="${rowY}" font-size="${sz}" style="fill:${col}">${k === 0 ? 'step 0' : String(k)}</text>`;
    }
    return s;
  }

  _marker(pr, k, text, lift, W) {
    const m = markerSvg(pr, k, { lift, tone: 'accent' });
    const half = (text.length * 15 * 0.54 + 28) / 2;
    const x = Math.max(half + 8, Math.min(W - half - 8, pr.x(k)));
    const over = chip(esc(text), x, pr.y - lift - 34, { tone: 'accent', cls: 'nl-pchip' });
    return { svg: m.svg, over };
  }

  testState() {
    return {
      view: this._view,
      step: this._step,
      markerK: this._markerK,
      dualK: Math.round(this._dualK * 10) / 10,
    };
  }
}
