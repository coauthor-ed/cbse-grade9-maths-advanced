/**
 * FunctionRuleLabScene - Companion SvgScene for relations-and-functions L03 Socratic episode.
 * Lets learners inspect the squaring arrow map from A = {-2, -1, 1, 2} to B = {1, 4, 9},
 * tap individual inputs in set A to trace/animate outgoing arrows (from FunctionCheckGame),
 * toggle an extra or missing arrow to break the function live, and compare true failure cases
 * (fork vs missing input) and the club-assignment transfer diagram.
 * Built over RelCast + SimMapSvg tokens. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import {
  mapLayout,
  mapSvg,
  elId,
  arId,
  arsId,
  imagesOf,
  faults,
  fmtEl,
  SIM_MAP_CSS,
} from 'simulations/base/kit/SimMapSvg.js';
import { TONE } from '../shared/RelCast.js';
import { esc } from 'simulations/base/SimUi.js';

const MINUS = '\u2212';
const ARROW = '\u2192';
const A_MAIN = [-2, -1, 1, 2];
const B_MAIN = [1, 4, 9];
const PAIRS_MAIN = [[-2, 4], [-1, 1], [1, 1], [2, 4]];

const A_FORK = [1, 4];
const B_FORK = [-2, -1, 1, 2];
const PAIRS_FORK = [[1, -1], [1, 1], [4, -2], [4, 2]];

const A_MISS = [1, 2, 3, 4];
const B_MISS = [1, 2, 3, 4];
const PAIRS_MISS = [[2, 1], [3, 2], [4, 3]];

const A_CLUB = ['Anu', 'Dev', 'Ira', 'Raj'];
const B_CLUB = ['Art', 'Chess', 'Music'];
const PAIRS_CLUB = [['Anu', 'Art'], ['Dev', 'Chess'], ['Ira', 'Art'], ['Raj', 'Chess']];

const CHECK_VALUES = ['Overview', 'Check A', 'Shared output', 'Broken cases'];
const VIEWS = [
  'main',
  'compare-fork',
  'compare-missing',
  'sizes-ok',
  'fork-only',
  'missing-only',
  'transfer',
  'summary',
];

const CHECK_OBS = {
  Overview: 'Arrow diagram from A = {-2, -1, 1, 2} to B = {1, 4, 9} without overlays.',
  'Check A': 'Checked every element of A: -2, -1, 1, and 2 each send out exactly 1 arrow.',
  'Shared output': 'Inspected shared outputs: -2 and 2 both land on 4, and 9 in B has no incoming arrow, while every element of A still sends 1 arrow.',
  'Broken cases': 'Compared the two real failures: an element of A sending 2 arrows (fork) or sending 0 arrows (missing).',
};

const REPLAY_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" style="fill:none;stroke:currentColor;stroke-width:2.8;stroke-linecap:round"/><path d="M19.8 3.8v4.8h-4.8" style="fill:none;stroke:currentColor;stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round"/></svg>';

function normCheck(v) {
  const s = String(v ?? '').trim();
  return CHECK_VALUES.includes(s) ? s : 'Overview';
}

function normView(v) {
  const s = String(v ?? '').trim();
  return VIEWS.includes(s) ? s : 'main';
}

const SCENE_CSS = `
.frl-cap {
  position: absolute;
  transform: translateX(-50%);
  font: 800 15px/1.2 var(--sim-font);
  color: var(--sim-label-muted);
  white-space: nowrap;
  pointer-events: none;
}
.frl-cap b { color: var(--sim-label); }
.frl-badge {
  position: absolute;
  transform: translate(-50%, -50%);
  padding: 3px 11px;
  border-radius: 999px;
  background: var(--sim-bg-surface);
  border: 1.5px solid var(--sim-stroke);
  color: var(--sim-label);
  font: 800 15px/1.15 var(--sim-font);
  white-space: nowrap;
  pointer-events: none;
}
.frl-badge--good {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.frl-badge--warn {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 16%, var(--sim-bg-surface));
}
.frl-badge--accent {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface));
}
.frl-cue {
  position: absolute;
  transform: translate(-50%, -50%);
  padding: 3px 11px;
  border-radius: 999px;
  background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface));
  border: 1.5px solid var(--sim-accent);
  color: var(--sim-label);
  font: 700 15px/1.15 var(--sim-font);
  white-space: nowrap;
  pointer-events: none;
}
.frl-el-hit {
  position: absolute;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  padding: 0;
  margin: 0;
  cursor: pointer;
  background: transparent;
  border: 2.5px solid transparent;
  touch-action: manipulation;
}
.frl-el-hit:hover {
  border-color: color-mix(in oklab, var(--sim-accent) 65%, transparent);
  background: color-mix(in oklab, var(--sim-accent) 10%, transparent);
}
.frl-el-hit:focus-visible {
  outline: none;
  border-color: var(--sim-accent);
}
.frl-hit {
  position: absolute;
  border: 0;
  padding: 0;
  background: transparent;
  cursor: pointer;
  border-radius: 14px;
}
.frl-hit:hover {
  background: color-mix(in oklab, var(--sim-accent) 8%, transparent);
}
.frl-hit:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.frl-pillbtn {
  position: absolute;
  transform: translate(-50%, -50%);
  padding: 4px 11px;
  border-radius: 999px;
  background: var(--sim-bg-surface);
  border: 1.5px solid var(--sim-stroke);
  color: var(--sim-label);
  font: 700 15px/1.1 var(--sim-font);
  cursor: pointer;
  white-space: nowrap;
}
.frl-pillbtn:hover {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface));
}
.frl-pillbtn--on {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
}
.frl-pillbtn--warn {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 18%, var(--sim-bg-surface));
}
.frl-pillbtn:focus-visible {
  outline: 2.5px solid var(--sim-accent);
  outline-offset: 2px;
}
.frl-replay {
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
.frl-replay:hover {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface));
}
.frl-replay:focus-visible {
  outline: 2.5px solid var(--sim-accent);
  outline-offset: 2px;
}
`;

export class FunctionRuleLabScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 340;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 424;
  static PORTRAIT_BREAKPOINT_PX = 420;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];

  static CONTROLS = [
    {
      id: 'check',
      label: 'Inspect diagram',
      type: 'segmented',
      options: [
        { value: 'Overview', label: 'Overview' },
        { value: 'Check A', label: 'Check A' },
        { value: 'Shared output', label: 'Shared output' },
        { value: 'Broken cases', label: 'Broken cases' },
      ],
      value: 'Overview',
    },
  ];

  static EPISODE_STATES = {
    'setup-map': {
      params: { check: 'Overview', view: 'main' },
      interactiveControls: [],
      ariaLabel: 'Arrow diagram from set A = {-2, -1, 1, 2} on the left to set B = {1, 4, 9} on the right. Arrows connect -2 to 4, -1 to 1, 1 to 1, and 2 to 4. No arrow ends at 9.',
    },
    'observe-map': {
      params: { check: 'Overview', view: 'main' },
      interactiveControls: ['check'],
      observations: { check: CHECK_OBS },
      ariaLabel: 'Interactive arrow diagram from A = {-2, -1, 1, 2} to B = {1, 4, 9}. Tap elements of set A to trace outgoing arrows, toggle an extra or missing arrow to test breaking the function, or choose Check A, Shared output, and Broken cases.',
    },
    'coach-shared-output': {
      params: { check: 'Shared output', view: 'compare-fork' },
      interactiveControls: [],
      ariaLabel: 'Side-by-side comparison. Left: -2 and 2 both map to 4, so each input in A sends 1 arrow (allowed). Right: 1 maps to both -1 and 1, sending 2 arrows from one input (not a function).',
    },
    'coach-unused-b': {
      params: { check: 'Shared output', view: 'compare-missing' },
      interactiveControls: [],
      ariaLabel: 'Side-by-side comparison. Left: 9 in B receives no arrow, while every element of A sends 1 arrow (allowed). Right: 1 in A sends 0 arrows (not a function).',
    },
    'coach-sizes': {
      params: { check: 'Check A', view: 'sizes-ok' },
      interactiveControls: [],
      ariaLabel: 'Arrow diagram showing set A with 4 elements and set B with 3 elements. Each of the 4 elements in A sends out exactly 1 arrow because outputs in B can be shared.',
    },
    'coach-fork-fail': {
      params: { check: 'Broken cases', view: 'fork-only' },
      interactiveControls: [],
      ariaLabel: 'Arrow diagram from A = {1, 4} to B = {-2, -1, 1, 2} where 1 sends two arrows, one to -1 and one to 1, ringed in warning to show why a fork breaks the function rule.',
    },
    'coach-missing-fail': {
      params: { check: 'Broken cases', view: 'missing-only' },
      interactiveControls: [],
      ariaLabel: 'Arrow diagram on A = {1, 2, 3, 4} where 2 maps to 1, 3 to 2, and 4 to 3, while 1 sends no arrow, ringed in warning to show why a missing output breaks the function rule.',
    },
    'transfer-clubs': {
      params: { check: 'Overview', view: 'transfer' },
      interactiveControls: [],
      ariaLabel: 'Arrow diagram from four students {Anu, Dev, Ira, Raj} to three clubs {Art, Chess, Music}. Anu and Ira map to Art, Dev and Raj map to Chess, and Music has no incoming arrow.',
    },
    'summary-map': {
      params: { check: 'Check A', view: 'summary' },
      interactiveControls: [],
      ariaLabel: 'Summary arrow diagram from A = {-2, -1, 1, 2} to B = {1, 4, 9} with every element of A marked as sending 1 arrow.',
    },
  };

  static ARIA_LABEL = 'Interactive arrow diagram lab exploring what makes a relation from A to B a function.';

  constructor(container, opts) {
    super(container, opts);
    this._check = 'Overview';
    this._view = 'main';
    this._selectedA = null;
    this._breakMode = 'normal'; // 'normal' | 'extra' | 'missing'
    this._drawArrows = true;
    this._traceOnly = false;
  }

  css() {
    return SIM_MAP_CSS + SCENE_CSS;
  }

  stageHeight(st) {
    return st.portrait ? 400 : 316;
  }

  _guard(id) {
    if (Array.isArray(this._episodeInteractiveControls)) {
      return this._episodeInteractiveControls.includes(id);
    }
    return true;
  }

  getControlValue(id) {
    if (id === 'check') return this._check;
    return undefined;
  }

  enter() {
    this._selectedA = null;
    this._breakMode = 'normal';
    this._drawArrows = true;
    this._traceOnly = false;
  }

  applyWorldParams(p = {}) {
    const prevView = this._view;
    const prevCheck = this._check;
    if (p.check !== undefined) this._check = normCheck(p.check);
    if (p.view !== undefined) this._view = normView(p.view);
    if (this._view !== prevView || this._check !== prevCheck) {
      this._selectedA = null;
      this._breakMode = 'normal';
      this._drawArrows = true;
      this._traceOnly = false;
    }
    this.repaint();
  }

  onControlChange(id, v) {
    if (!this._applyingEpisodeState && !this._guard(id)) return;
    if (id === 'check') {
      this._check = normCheck(v);
      this._selectedA = null;
      this._breakMode = 'normal';
      this._drawArrows = true;
      this._traceOnly = false;
      this.repaint();
    }
  }

  _activePairs() {
    if (this._breakMode === 'extra') return [...PAIRS_MAIN, [1, 9]];
    if (this._breakMode === 'missing') return PAIRS_MAIN.filter(([a]) => a !== -2);
    return PAIRS_MAIN;
  }

  async setup() {
    await super.setup();
    this._onClick = (e) => {
      const rep = e.target?.closest?.('[data-replay]');
      if (rep) {
        this._drawArrows = true;
        this._traceOnly = false;
        this.repaint();
        return;
      }

      const elBtn = e.target?.closest?.('[data-el]');
      if (elBtn && this._guard('check')) {
        const raw = elBtn.getAttribute('data-el');
        const val = A_MAIN.find((x) => String(x) === raw);
        if (val !== undefined) {
          this._selectedA = this._selectedA === val ? null : val;
          this._drawArrows = true;
          this._traceOnly = this._selectedA !== null;
          if (this._check === 'Overview') {
            this._check = 'Check A';
            this.recordObservation?.('check', 'Check A');
          }
          this.repaint();
        }
        return;
      }

      const brk = e.target?.closest?.('[data-break]');
      if (brk && this._guard('check')) {
        const nextMode = brk.getAttribute('data-break');
        this._breakMode = this._breakMode === nextMode ? 'normal' : nextMode;
        this._selectedA = this._breakMode === 'extra' ? 1 : this._breakMode === 'missing' ? -2 : null;
        this._drawArrows = true;
        this._traceOnly = false;
        if (this._check === 'Overview') {
          this._check = 'Check A';
          this.recordObservation?.('check', 'Check A');
        }
        this.repaint();
        return;
      }

      const btn = e.target?.closest?.('.frl-hit[data-check]');
      if (!btn || !this._guard('check')) return;
      const next = normCheck(btn.getAttribute('data-check'));
      this.onControlChange('check', next);
      this.recordObservation?.('check', next);
    };
    this.root.addEventListener('click', this._onClick);
  }

  destroy() {
    if (this._onClick && this.root) this.root.removeEventListener('click', this._onClick);
    super.destroy();
  }

  _replayBtn(W) {
    return `<button type="button" class="frl-replay" data-replay="1" aria-label="Replay arrow trace" style="left:${W - 10}px;top:8px">${REPLAY_SVG}<span>Replay</span></button>`;
  }

  paint(st) {
    const drawFlag = this._drawArrows;
    const traceOnly = this._traceOnly;
    this._drawArrows = false;
    this._traceOnly = false;
    if (this._view === 'compare-fork') return this._paintCompare(st, 'fork', drawFlag);
    if (this._view === 'compare-missing') return this._paintCompare(st, 'missing', drawFlag);
    if (this._view === 'sizes-ok') return this._paintSizes(st, drawFlag);
    if (this._view === 'fork-only') return this._paintSingleFail(st, 'fork', drawFlag);
    if (this._view === 'missing-only') return this._paintSingleFail(st, 'missing', drawFlag);
    if (this._view === 'transfer') return this._paintTransfer(st, drawFlag);
    if (this._view === 'summary') return this._paintSummary(st, drawFlag);
    return this._paintMain(st, drawFlag, traceOnly);
  }

  _paintMain(st, drawFlag, traceOnly) {
    const P = st.portrait;
    const W = st.W;
    const H = this.stageHeight(st);
    const interactive = this._guard('check');

    if (this._check === 'Broken cases') {
      return this._paintCompare(st, 'both-fails', drawFlag);
    }

    const pairs = interactive ? this._activePairs() : PAIRS_MAIN;
    const flt = faults(A_MAIN, pairs);
    const broken = flt.manyImages.length > 0 || flt.noImage.length > 0;

    const size = P ? 23 : 25;
    const tagSize = P ? 15 : 17;
    const topPad = interactive ? (P ? 38 : 34) : (P ? 28 : 22);
    const botPad = interactive ? (P ? 96 : 76) : (P ? 76 : 56);
    const box = { x: P ? 8 : 30, y: topPad, w: W - (P ? 16 : 60), h: H - topPad - botPad };

    const tags = [];
    const ring = [];
    const warn = [];
    const lit = [];
    let focus = null;
    let fresh = undefined;
    let cap = '';

    if (this._check === 'Check A' || broken) {
      for (const a of A_MAIN) {
        const imgs = imagesOf(a, pairs);
        const id = elId('a', a);
        const bad = imgs.length !== 1;
        tags.push({
          at: id,
          text: `${imgs.length} ${imgs.length === 1 ? 'arrow' : 'arrows'}`,
          place: 'left',
          tone: bad ? TONE.warn : 'accent',
          size: tagSize,
        });
        if (bad) warn.push(id);
        else ring.push(id);
      }
      if (this._breakMode === 'extra') {
        cap = 'Broken: <b>1</b> sends <b>2 arrows</b> (fork) — not a function.';
      } else if (this._breakMode === 'missing') {
        cap = `Broken: <b>${MINUS}2</b> sends <b>0 arrows</b> (missing) — not a function.`;
      } else {
        cap = 'Every element of <b>A</b> sends out <b>1 arrow</b>.';
      }
    } else if (this._check === 'Shared output') {
      tags.push({ at: 'b-4', text: '2 land here', place: 'right', tone: 'accent', size: tagSize });
      tags.push({ at: 'b-9', text: '0 land here', place: 'right', tone: 'label-muted', size: tagSize });
      ring.push('b-4');
      cap = `<b>${MINUS}2</b> and <b>2</b> share 4; <b>9</b> is unused — each input in A still sends 1 arrow.`;
    }

    if (this._selectedA !== null) {
      const a = this._selectedA;
      const aId = elId('a', a);
      const imgs = imagesOf(a, pairs);
      lit.push(aId);
      const fList = [aId, arsId(a)];
      const freshArrows = [];
      for (const b of imgs) {
        const bId = elId('b', b);
        const arrowId = arId(a, b);
        lit.push(bId, arrowId);
        fList.push(bId, arrowId);
        freshArrows.push(arrowId);
      }
      focus = fList;
      if (traceOnly && freshArrows.length) fresh = freshArrows;
      if (imgs.length === 0) {
        cap = `<b>${fmtEl(a)}</b> ${ARROW} no arrow (0 out — breaks the function rule!)`;
      } else if (imgs.length === 1) {
        cap = `<b>${fmtEl(a)}</b> ${ARROW} <b>${fmtEl(imgs[0])}</b> (1 arrow out — OK)`;
      } else {
        cap = `<b>${fmtEl(a)}</b> ${ARROW} <b>${imgs.map(fmtEl).join(' & ')}</b> (${imgs.length} arrows out — fork breaks it!)`;
      }
    }

    const L = mapLayout(A_MAIN, B_MAIN, {
      box,
      size,
      names: ['A', 'B'],
      toneA: TONE.A,
      toneB: TONE.B,
      outerA: (this._check === 'Check A' || broken) ? (P ? 68 : 92) : 14,
      outerB: this._check === 'Shared output' ? (P ? 84 : 114) : 14,
    });

    const svg = mapSvg(L, pairs, {
      tags,
      ring,
      warn,
      lit,
      focus,
      arrowTone: TONE.arrow,
      draw: drawFlag ? 0.04 : undefined,
      each: traceOnly ? 0.24 : 0.16,
      fresh,
    });

    let over = '';
    if (interactive) {
      // Top status badge showing live function verdict
      if (broken) {
        over += `<span class="frl-badge frl-badge--warn" style="left:${W / 2 - 22}px;top:18px">Not a function</span>`;
      } else if (this._check !== 'Overview' || this._selectedA !== null) {
        over += `<span class="frl-badge frl-badge--good" style="left:${W / 2 - 22}px;top:18px">Function: every input in A sends 1 arrow</span>`;
      } else {
        over += `<span class="frl-cue" style="left:${W / 2 - 22}px;top:18px">Tap any number in A to trace its arrow</span>`;
      }

      // Per-element buttons over set A (from FunctionCheckGame)
      for (const it of L.a.items) {
        over += `<button type="button" class="frl-el-hit" data-el="${esc(String(it.v))}" aria-label="Trace arrows from ${esc(fmtEl(it.v))} in set A" style="left:${(it.x - 26).toFixed(1)}px;top:${(it.y - 26).toFixed(1)}px"></button>`;
      }
      // Tap oval B to inspect shared outputs
      const bLeft = Math.max(4, L.b.cx - L.b.rx - 10);
      const bTop = Math.max(4, L.b.cy - L.b.ry - 6);
      over += `<button type="button" class="frl-hit" data-check="Shared output" aria-label="Inspect shared outputs in set B" style="left:${bLeft.toFixed(1)}px;top:${bTop.toFixed(1)}px;width:${(L.b.rx * 2 + 20).toFixed(1)}px;height:${(L.b.ry * 2 + 12).toFixed(1)}px"></button>`;

      // Live break-the-function toggles at the bottom
      const btnY = H - 18;
      const xs = P ? [W * 0.17, W * 0.49, W * 0.82] : [188, 340, 492];
      const lblExtra = P ? '+ Extra' : '+ Extra arrow';
      const lblDrop = P ? `${MINUS} Drop` : `${MINUS} Drop arrow`;
      over += `<button type="button" class="frl-pillbtn${this._breakMode === 'normal' ? ' frl-pillbtn--on' : ''}" data-break="normal" style="left:${xs[0].toFixed(1)}px;top:${btnY}px">Normal</button>`;
      over += `<button type="button" class="frl-pillbtn${this._breakMode === 'extra' ? ' frl-pillbtn--warn' : ''}" data-break="extra" style="left:${xs[1].toFixed(1)}px;top:${btnY}px">${lblExtra}</button>`;
      over += `<button type="button" class="frl-pillbtn${this._breakMode === 'missing' ? ' frl-pillbtn--warn' : ''}" data-break="missing" style="left:${xs[2].toFixed(1)}px;top:${btnY}px">${lblDrop}</button>`;

      over += this._replayBtn(W);
    }

    if (cap) {
      over += `<span class="frl-cap" style="left:${W / 2}px;top:${interactive ? H - 54 : H - 28}px">${cap}</span>`;
    }

    return { svg, over };
  }

  _paintCompare(st, mode, drawFlag) {
    const P = st.portrait;
    const W = st.W;
    const H = this.stageHeight(st);
    const size = P ? 18 : 20;
    const tagSize = 15;

    const boxes = P
      ? [
          { x: 14, y: 38, w: W - 28, h: 146 },
          { x: 14, y: 220, w: W - 28, h: 146 },
        ]
      : [
          { x: 10, y: 42, w: W / 2 - 18, h: H - 84 },
          { x: W / 2 + 8, y: 42, w: W / 2 - 18, h: H - 84 },
        ];

    const leftCenter = boxes[0].x + boxes[0].w / 2;
    const rightCenter = boxes[1].x + boxes[1].w / 2;
    const leftTop = boxes[0].y - 18;
    const rightTop = boxes[1].y - 18;

    let svg = '';
    let over = '';

    if (mode === 'both-fails') {
      const L1 = mapLayout(A_FORK, B_FORK, { box: boxes[0], size, names: ['A', 'B'], toneA: TONE.A, toneB: TONE.B, outerA: 10, outerB: 10 });
      const L2 = mapLayout(A_MISS, B_MISS, { box: boxes[1], size, onA: true, names: ['A', 'A'], toneA: TONE.A, toneB: TONE.A, outerA: 10, outerB: 10 });
      svg += mapSvg(L1, PAIRS_FORK, {
        warn: ['a-1'],
        arrowTone: TONE.arrow,
        draw: drawFlag ? 0.04 : undefined,
        each: 0.14,
      });
      svg += mapSvg(L2, PAIRS_MISS, {
        warn: ['a-1'],
        arrowTone: TONE.arrow,
        draw: drawFlag ? 0.25 : undefined,
        each: 0.14,
      });
      over += `<span class="frl-badge frl-badge--warn" style="left:${leftCenter}px;top:${leftTop}px">Fail 1: 1 sends 2 arrows</span>`;
      over += `<span class="frl-badge frl-badge--warn" style="left:${rightCenter}px;top:${rightTop}px">Fail 2: 1 sends 0 arrows</span>`;
      over += `<span class="frl-cap" style="left:${W / 2}px;top:${H - 24}px">Real failures happen on <b>set A</b>: 2 arrows out, or 0 arrows out.</span>`;
      return { svg, over };
    }

    // Left diagram: valid squaring map
    const LLeft = mapLayout(A_MAIN, B_MAIN, {
      box: boxes[0],
      size,
      names: ['A', 'B'],
      toneA: TONE.A,
      toneB: TONE.B,
      outerA: 8,
      outerB: 8,
    });
    const leftRing = mode === 'fork' ? ['b-4'] : ['b-9'];
    svg += mapSvg(LLeft, PAIRS_MAIN, {
      ring: leftRing,
      arrowTone: TONE.arrow,
      draw: drawFlag ? 0.04 : undefined,
      each: 0.14,
    });

    if (mode === 'fork') {
      const LRight = mapLayout(A_FORK, B_FORK, {
        box: boxes[1],
        size,
        names: ['A', 'B'],
        toneA: TONE.A,
        toneB: TONE.B,
        outerA: 48,
        outerB: 8,
      });
      svg += mapSvg(LRight, PAIRS_FORK, {
        warn: ['a-1'],
        tags: [{ at: 'a-1', text: '2 out', place: 'left', tone: TONE.warn, size: tagSize }],
        arrowTone: TONE.arrow,
        draw: drawFlag ? 0.25 : undefined,
        each: 0.14,
      });
      over += `<span class="frl-badge frl-badge--good" style="left:${leftCenter}px;top:${leftTop}px">Shared output in B: OK</span>`;
      over += `<span class="frl-badge frl-badge--warn" style="left:${rightCenter}px;top:${rightTop}px">Fork from 1 in A: NOT OK</span>`;
      over += `<span class="frl-cap" style="left:${W / 2}px;top:${H - 24}px">2 arrows landing on <b>4</b> is fine; 2 arrows leaving <b>1</b> breaks it.</span>`;
    } else {
      const LRight = mapLayout(A_MISS, B_MISS, {
        box: boxes[1],
        size,
        onA: true,
        names: ['A', 'A'],
        toneA: TONE.A,
        toneB: TONE.A,
        outerA: 48,
        outerB: 8,
      });
      svg += mapSvg(LRight, PAIRS_MISS, {
        warn: ['a-1'],
        tags: [{ at: 'a-1', text: '0 out', place: 'left', tone: TONE.warn, size: tagSize }],
        arrowTone: TONE.arrow,
        draw: drawFlag ? 0.25 : undefined,
        each: 0.14,
      });
      over += `<span class="frl-badge frl-badge--good" style="left:${leftCenter}px;top:${leftTop}px">Unused 9 in B: OK</span>`;
      over += `<span class="frl-badge frl-badge--warn" style="left:${rightCenter}px;top:${rightTop}px">Unmapped 1 in A: NOT OK</span>`;
      over += `<span class="frl-cap" style="left:${W / 2}px;top:${H - 24}px">Unused in <b>B</b> is fine; unmapped in <b>A</b> breaks it.</span>`;
    }
    return { svg, over };
  }

  _paintSizes(st, drawFlag) {
    const P = st.portrait;
    const W = st.W;
    const H = this.stageHeight(st);
    const size = P ? 24 : 25;
    const tagSize = P ? 15 : 17;
    const box = { x: P ? 10 : 34, y: P ? 36 : 34, w: W - (P ? 20 : 68), h: H - (P ? 90 : 76) };
    const tags = A_MAIN.map((a) => ({
      at: elId('a', a),
      text: '1 arrow',
      place: 'left',
      tone: 'accent',
      size: tagSize,
    }));
    const ring = A_MAIN.map((a) => elId('a', a));
    const L = mapLayout(A_MAIN, B_MAIN, {
      box,
      size,
      names: ['A (4)', 'B (3)'],
      toneA: TONE.A,
      toneB: TONE.B,
      outerA: P ? 66 : 86,
      outerB: 16,
    });
    const svg = mapSvg(L, PAIRS_MAIN, {
      tags,
      ring,
      arrowTone: TONE.arrow,
      draw: drawFlag ? 0.04 : undefined,
      each: 0.16,
    });
    let over = '';
    over += `<span class="frl-badge frl-badge--good" style="left:${W / 2}px;top:18px">4 inputs can share 3 outputs: still a function</span>`;
    over += `<span class="frl-cap" style="left:${W / 2}px;top:${H - 24}px">Set sizes do not decide it — only arrows leaving <b>A</b> do.</span>`;
    return { svg, over };
  }

  _paintSingleFail(st, kind, drawFlag) {
    const P = st.portrait;
    const W = st.W;
    const H = this.stageHeight(st);
    const size = P ? 24 : 26;
    const tagSize = P ? 16 : 18;
    const box = { x: P ? 10 : 36, y: P ? 36 : 34, w: W - (P ? 20 : 72), h: H - (P ? 90 : 76) };

    if (kind === 'fork') {
      const L = mapLayout(A_FORK, B_FORK, {
        box,
        size,
        names: ['A', 'B'],
        toneA: TONE.A,
        toneB: TONE.B,
        outerA: P ? 78 : 98,
        outerB: 14,
      });
      const svg = mapSvg(L, PAIRS_FORK, {
        warn: ['a-1'],
        tags: [{ at: 'a-1', text: '2 arrows', place: 'left', tone: TONE.warn, size: tagSize }],
        arrowTone: TONE.arrow,
        draw: drawFlag ? 0.04 : undefined,
        each: 0.16,
      });
      let over = '';
      over += `<span class="frl-badge frl-badge--warn" style="left:${W / 2}px;top:18px">Not a function: 1 sends two arrows</span>`;
      over += `<span class="frl-cap" style="left:${W / 2}px;top:${H - 24}px">No element of <b>A</b> may have more than one image.</span>`;
      return { svg, over };
    }

    const L = mapLayout(A_MISS, B_MISS, {
      box,
      size,
      onA: true,
      names: ['A', 'A'],
      toneA: TONE.A,
      toneB: TONE.A,
      outerA: P ? 78 : 98,
      outerB: 14,
    });
    const svg = mapSvg(L, PAIRS_MISS, {
      warn: ['a-1'],
      tags: [{ at: 'a-1', text: '0 arrows', place: 'left', tone: TONE.warn, size: tagSize }],
      arrowTone: TONE.arrow,
      draw: drawFlag ? 0.04 : undefined,
      each: 0.16,
    });
    let over = '';
    over += `<span class="frl-badge frl-badge--warn" style="left:${W / 2}px;top:18px">Not a function: 1 sends no arrow</span>`;
    over += `<span class="frl-cap" style="left:${W / 2}px;top:${H - 24}px">Every element of <b>A</b> must have at least one image.</span>`;
    return { svg, over };
  }

  _paintTransfer(st, drawFlag) {
    const P = st.portrait;
    const W = st.W;
    const H = this.stageHeight(st);
    const size = P ? 21 : 23;
    const box = { x: P ? 10 : 32, y: P ? 34 : 28, w: W - (P ? 20 : 64), h: H - (P ? 82 : 66) };
    const L = mapLayout(A_CLUB, B_CLUB, {
      box,
      size,
      names: ['Students', 'Clubs'],
      toneA: TONE.A,
      toneB: TONE.B,
      outerA: 14,
      outerB: 14,
    });
    const svg = mapSvg(L, PAIRS_CLUB, {
      arrowTone: TONE.arrow,
      draw: drawFlag ? 0.04 : undefined,
      each: 0.16,
    });
    const over = `<span class="frl-cap" style="left:${W / 2}px;top:${H - 24}px">School club sign-up: each student picks a club.</span>`;
    return { svg, over };
  }

  _paintSummary(st, drawFlag) {
    const P = st.portrait;
    const W = st.W;
    const H = this.stageHeight(st);
    const size = P ? 24 : 25;
    const tagSize = P ? 15 : 17;
    const box = { x: P ? 10 : 34, y: P ? 34 : 30, w: W - (P ? 20 : 68), h: H - (P ? 86 : 70) };
    const tags = A_MAIN.map((a) => ({
      at: elId('a', a),
      text: '1 arrow',
      place: 'left',
      tone: 'accent',
      size: tagSize,
    }));
    const ring = A_MAIN.map((a) => elId('a', a));
    const L = mapLayout(A_MAIN, B_MAIN, {
      box,
      size,
      names: ['A', 'B'],
      toneA: TONE.A,
      toneB: TONE.B,
      outerA: P ? 66 : 86,
      outerB: 16,
    });
    const svg = mapSvg(L, PAIRS_MAIN, {
      tags,
      ring,
      arrowTone: TONE.arrow,
      draw: drawFlag ? 0.04 : undefined,
      each: 0.16,
    });
    let over = '';
    over += `<span class="frl-badge frl-badge--good" style="left:${W / 2}px;top:16px">Function: every element of A sends 1 arrow</span>`;
    over += `<span class="frl-cap" style="left:${W / 2}px;top:${H - 24}px">${esc('Never 0 arrows from A, never 2 arrows from A.')}</span>`;
    return { svg, over };
  }

  testState() {
    const pairs = this._activePairs();
    const flt = faults(A_MAIN, pairs);
    return {
      view: this._view,
      check: this._check,
      selectedA: this._selectedA,
      breakMode: this._breakMode,
      isFunction: flt.manyImages.length === 0 && flt.noImage.length === 0,
    };
  }
}
