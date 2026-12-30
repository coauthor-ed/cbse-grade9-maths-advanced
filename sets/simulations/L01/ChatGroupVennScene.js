/**
 * ChatGroupVennScene - blk-l01-s03 (legacy 3-beat drag Venn) & blk-l01-s02-socratic (episode mode).
 * In episode mode, learners test candidate overlap counts (0, 1, 2, 5 in both chats) for a
 * 10-student class (6 cricket, 5 quiz) inside a live SimVenn diagram, seeing immediately why
 * 0 gives 11 students (too many), 5 gives 6 students (4 left out), and only 1 matches all 10.
 */
import { SvgScene, chip, liveChip, fill } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, vennSvg, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { flyMany, flying } from 'simulations/base/kit/SimFlySvg.js';
import { MORPH_SVG_CSS } from 'simulations/base/kit/SimMorphSvg.js';
import { simPick } from 'simulations/base/kit/SimPick.js';
import { burst } from 'simulations/base/kit/SimLookDom.js';
import { tagEach, tagFirst } from 'simulations/base/kit/SimNarration.js';
import { esc } from 'simulations/base/SimUi.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const PROMPTS = ['Put everyone in the box', 'Sort by chats', 'A Venn diagram'];
const STUDENTS = [
  { id: 's1', name: 'Aarav', chats: 'cricket', home: 'only' },
  { id: 's2', name: 'Meera', chats: 'quiz', home: 'quiz' },
  { id: 's3', name: 'Vihaan', chats: 'cricket', home: 'only' },
  { id: 's4', name: 'Ananya', chats: 'quiz', home: 'quiz' },
  { id: 's5', name: 'Tara', chats: 'cricket, quiz', home: 'both' },
  { id: 's6', name: 'Kabir', chats: 'cricket', home: 'only' },
  { id: 's7', name: 'Ishita', chats: 'quiz', home: 'quiz' },
  { id: 's8', name: 'Rohan', chats: 'cricket', home: 'only' },
  { id: 's9', name: 'Zoya', chats: 'quiz', home: 'quiz' },
  { id: 's10', name: 'Dev', chats: 'cricket', home: 'only' },
];
const BY_ID = Object.fromEntries(STUDENTS.map((s) => [s.id, s]));
const BIT = { only: 1, both: 3, quiz: 2 };
const NAME = { only: 'only cricket', both: 'both', quiz: 'only quiz' };
const KEYS = ['only', 'both', 'quiz'];
const CAP = Object.fromEntries(KEYS.map((k) => [k, STUDENTS.filter((s) => s.home === k).length]));
const FACE_TONE = { only: 1, both: 5, quiz: 4, neutral: 2, out: 3 };
const FLY = { lag: 0.09, dur: 2.6 };

const OVERLAP_VALUES = ['0 in both', '1 in both', '2 in both', '5 in both'];
const EP_CRICKET = ['s1', 's3', 's6', 's8', 's10', 's5'];
const EP_QUIZ = ['s2', 's4', 's7', 's9'];
const OVERLAP_OBS = {
  '0 in both': 'With 0 in both: 6 only cricket + 0 both + 5 only quiz = 11 students, one more than the 10-student class.',
  '1 in both': 'With 1 in both: 5 only cricket + 1 both + 4 only quiz = 10 students, matching every student in the class.',
  '2 in both': 'With 2 in both: 4 only cricket + 2 both + 3 only quiz = 9 students, leaving 1 classmate outside both chats.',
  '5 in both': 'With 5 in both: 1 only cricket + 5 both + 0 only quiz = 6 students, leaving 4 classmates outside both chats.',
};

function parseOverlap(v) {
  const m = String(v ?? '').match(/\d+/);
  const n = m ? Number(m[0]) : 0;
  return [0, 1, 2, 5].includes(n) ? n : 0;
}

function normalizeOverlap(v) {
  return `${parseOverlap(v)} in both`;
}

const CSS = `
.cv-bin { position: absolute; left: 0; top: 0; box-sizing: border-box; display: flex; flex-wrap: wrap; gap: 5px; align-items: center; align-content: center; justify-content: center; border-radius: 18px; }
.cv-tray { align-content: flex-end; }
.cv-bin.sim-pick--over { outline: 3px dashed var(--sim-accent); outline-offset: -4px; }
.cv-chip { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; height: 24px; padding: 0 8px; background: var(--sim-bg-surface); border: 2px solid var(--sim-stroke); border-radius: 999px; font: 800 14px/1 var(--sim-font); color: var(--sim-label); cursor: grab; box-shadow: 0 2px 0 color-mix(in oklab, var(--sim-stroke) 60%, var(--sim-bg-deep)); }
.cv-chip--tray { height: 44px; align-items: center; gap: 7px; padding: 4px 10px 4px 8px; border-radius: 14px; }
.cv-chip--tray i { font: 700 14px/1.1 var(--sim-font); font-style: normal; color: var(--sim-label-muted); }
.cv-txt { display: flex; flex-direction: column; align-items: center; gap: 2px; line-height: 1.05; }
.cv-face { position: relative; flex: none; width: 20px; height: 20px; border-radius: 999px; background: var(--cv-f); box-shadow: inset 0 -3px 0 var(--cv-hair); }
.cv-face::after { content: ''; position: absolute; inset: 0; background: radial-gradient(circle at 7px 8px, var(--cv-ink) 1.7px, transparent 2.2px), radial-gradient(circle at 13px 8px, var(--cv-ink) 1.7px, transparent 2.2px); }
.cv-face::before { content: ''; position: absolute; left: 6px; top: 11px; width: 8px; height: 4px; border: 2px solid var(--cv-ink); border-top: 0; border-radius: 0 0 10px 10px; }
.cv-ep-grid { position: absolute; left: 0; top: 0; box-sizing: border-box; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; align-content: center; justify-content: center; padding: 6px; }
.cv-ep-person { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px 4px 7px; border-radius: 999px; background: var(--sim-bg-surface); border: 2px solid var(--sim-stroke); font: 700 15px/1 var(--sim-font); color: var(--sim-label); }
.cv-ep-lens-hit { position: absolute; left: 0; top: 0; border-radius: 24px; cursor: pointer; background: transparent; border: 0; padding: 0; }
.cv-ep-lens-hit:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.cv-ep-out-zone { position: absolute; right: 14px; bottom: 12px; display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 999px; background: var(--sim-bg-surface); border: 2px dashed var(--sim-stroke); font: 700 15px/1 var(--sim-font); color: var(--sim-label); pointer-events: none; }
.cv-fly-chip { font-size: 15px !important; padding: 3px 9px !important; }
.cv-fly-chip--hit { cursor: pointer; pointer-events: auto; }
.cv-fly-chip--hit:hover { filter: brightness(1.06); }
.cv-fly-chip--extra { border-style: dashed !important; }
`;

export class ChatGroupVennScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Ten classmate chips in box U with Cricket chat (6) and Quiz chat (5). Test how many students belong in both chats to match the 10-student class.';
  static PORTRAIT_BREAKPOINT_PX = 420;
  static HEIGHT = 392;
  static CONTROLS = [
    {
      id: 'overlap',
      type: 'segmented',
      label: 'In both chats',
      options: [
        { value: '0 in both', label: '0' },
        { value: '1 in both', label: '1' },
        { value: '2 in both', label: '2' },
        { value: '5 in both', label: '5' },
      ],
      value: '0 in both',
    },
  ];

  static EPISODE_STATES = {
    'setup-class': {
      params: { mode: 'setup', overlap: '0 in both' },
      interactiveControls: [],
      ariaLabel: 'Box U holding 10 classmates. Cricket chat has 6 students, Quiz chat has 5 students, and the number in both chats is unknown.',
    },
    'test-overlap': {
      params: { mode: 'venn', overlap: '0 in both' },
      interactiveControls: ['overlap'],
      observations: { overlap: OVERLAP_OBS },
      ariaLabel: 'Interactive Venn diagram for the 10-student class. Cricket chat holds 6 and Quiz chat holds 5. Choose 0, 1, 2, or 5 in both chats to check the total headcount.',
    },
    'coach-disjoint': {
      params: { mode: 'venn', overlap: '0 in both' },
      interactiveControls: ['overlap'],
      observations: { overlap: OVERLAP_OBS },
      ariaLabel: 'Venn diagram starting at 0 in both chats, showing 6 only cricket and 5 only quiz for 11 students, one more than the 10-student class.',
    },
    'coach-nested': {
      params: { mode: 'venn', overlap: '5 in both' },
      interactiveControls: ['overlap'],
      observations: { overlap: OVERLAP_OBS },
      ariaLabel: 'Venn diagram starting at 5 in both chats, showing 1 only cricket, 5 both, 0 only quiz, and 4 classmates left outside both chats.',
    },
    'coach-need-names': {
      params: { mode: 'venn', overlap: '2 in both' },
      interactiveControls: ['overlap'],
      observations: { overlap: OVERLAP_OBS },
      ariaLabel: 'Venn diagram starting at 2 in both chats, showing 4 only cricket, 2 both, 3 only quiz (9 students) and 1 left outside. Changing the overlap changes the total.',
    },
    'summary-venn': {
      params: { mode: 'venn', overlap: '1 in both' },
      interactiveControls: [],
      ariaLabel: 'Finished Venn diagram for the 10-student class: 5 only cricket, 1 in both chats, and 4 only quiz, totaling 10 students.',
    },
    'transfer-clubs': {
      params: { mode: 'transfer', overlap: '0 in both' },
      interactiveControls: [],
      ariaLabel: 'Box U for a fresh class of 14 students. Art club has 10 students, Music club has 8 students, everyone is in at least one club, and the overlap is unknown.',
    },
    'coach-subtract': {
      params: { mode: 'example-subtract', overlap: '0 in both' },
      interactiveControls: [],
      ariaLabel: 'Example Venn diagram for a 10-student class with 8 in Cricket and 6 in Quiz: 4 only cricket, 4 in both, and 2 only quiz. 8 plus 6 is 14 names, so 4 are in both, not 8 minus 6.',
    },
  };

  constructor(container, config) {
    super(container, config);
    this.where = {};
    this.flying = new Set();
    this.nudge = false;
    this._cheered = false;
    this._epMode = null;
    this._epOverlap = 0;
    this._epOverlapVal = '0 in both';
  }

  css() { return PHONE_TARGETS + VENN_CSS + MORPH_SVG_CSS + CSS; }
  stageHeight(st) { return st.portrait ? 390 : 316; }

  _guard(id) {
    if (Array.isArray(this._episodeInteractiveControls)) {
      return this._episodeInteractiveControls.includes(id);
    }
    return true;
  }

  getControlValue(id) {
    if (id === 'overlap') return this._epOverlapVal;
    return undefined;
  }

  onControlChange(id, v) {
    if (!this._applyingEpisodeState && !this._guard(id)) return;
    if (id === 'overlap') {
      this._epOverlapVal = normalizeOverlap(v);
      this._epOverlap = parseOverlap(this._epOverlapVal);
      if (!this._epMode || this._epMode === 'setup') this._epMode = 'venn';
      this.repaint();
    }
  }

  applyWorldParams(p = {}) {
    if (p.mode != null) this._epMode = String(p.mode);
    if (p.overlap != null) {
      this._epOverlapVal = normalizeOverlap(p.overlap);
      this._epOverlap = parseOverlap(this._epOverlapVal);
    }
    this.repaint();
  }

  async setup() {
    await super.setup();
    this.pick = simPick(this.root, {
      items: '[data-item]', targets: '[data-bin]', settle: 'spring',
      targetAt: (pt) => this.targetAt(pt),
      canDrop: (id, bin) => this.canDrop(id, bin),
      onDrop: (id, bin) => this.dropped(id, bin),
    });
    this._epClick = (e) => {
      if (!this._guard('overlap')) return;
      const chipHit = e.target?.closest?.('.cv-fly-chip--hit');
      if (chipHit) {
        const reg = chipHit.dataset.epReg;
        const idx = OVERLAP_VALUES.indexOf(this._epOverlapVal);
        let nextIdx = (idx + 1) % OVERLAP_VALUES.length;
        if (reg === 'only') nextIdx = Math.min(OVERLAP_VALUES.length - 1, idx + 1);
        else if (reg === 'both' || reg === 'outside') nextIdx = Math.max(0, idx - 1);
        const next = OVERLAP_VALUES[nextIdx];
        if (next !== this._epOverlapVal) {
          this.onControlChange('overlap', next);
          this.recordObservation?.('overlap', next);
        }
        return;
      }
      const hit = e.target?.closest?.('[data-ep-tap="lens"]');
      if (!hit) return;
      const idx = OVERLAP_VALUES.indexOf(this._epOverlapVal);
      const next = OVERLAP_VALUES[(idx + 1) % OVERLAP_VALUES.length];
      this.onControlChange('overlap', next);
      this.recordObservation?.('overlap', next);
    };
    this.root.addEventListener('click', this._epClick);
  }

  destroy() {
    if (this._epClick && this.root) this.root.removeEventListener('click', this._epClick);
    this.pick?.destroy?.();
    super.destroy();
  }

  busy() { return super.busy() || !!this.pick?.settling; }

  enter(step) {
    if (this._epMode) return;
    this.nudge = false;
    if (step === 1) { this.where = {}; this.flying = new Set(); this._cheered = false; }
    if (step === 2) this.autoPlace();
    if (step === 2) this.play(FLY.dur);
  }

  autoPlace() {
    this.flying = new Set();
    const left = STUDENTS.filter((s) => this.where[s.id] !== s.home);
    for (const s of left) { this.where[s.id] = s.home; this.flying.add(s.id); }
    if (left.length) this.repaint();
  }

  // -- legacy input ---------------------------------------------------------
  stagePt(pt) {
    const svg = this.sv?.wrap?.querySelector('.sv-main');
    const m = svg?.getScreenCTM?.();
    if (!m || typeof DOMPoint !== 'function') return null;
    return new DOMPoint(pt.clientX, pt.clientY).matrixTransform(m.inverse());
  }

  targetAt(pt) {
    const p = this.stagePt(pt);
    if (!p) return undefined;
    if (this.stepIndex === 0) {
      const B = this.boxRect(this.sv);
      return p.x >= B.x && p.x <= B.x + B.w && p.y >= B.y && p.y <= B.y + B.h ? 'box' : null;
    }
    const m = this.spec(this.sv).regionOf(p);
    return m == null ? null : (KEYS.find((k) => BIT[k] === m) ?? 'outside');
  }

  canDrop(id, bin) {
    const s = BY_ID[id];
    if (!s || bin === 'tray') return true;
    if (this.stepIndex === 0) return bin === 'box';
    if (bin !== s.home) this.refuse();
    return bin === s.home;
  }

  dropped(id, bin) {
    if (bin === 'tray') delete this.where[id]; else this.where[id] = bin;
    this.nudge = false;
    const done = STUDENTS.every((s) => this.where[s.id] === s.home);
    this.repaint();
    if (done && !this._cheered) { this._cheered = true; burst(this.root, 26); }
  }

  refuse() {
    this.nudge = true;
    this.repaint();
    this.after(2.5, () => { if (this.nudge) { this.nudge = false; this.repaint(); } });
  }

  // -- layout ---------------------------------------------------------------
  trayH(st) {
    const key = Math.round(st.W);
    this._trayH = this._trayH ?? {};
    if (this._trayH[key]) return this._trayH[key];
    const w = st.W - 24, probe = document.createElement('div');
    probe.className = 'cv-chip cv-chip--tray';
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden';
    this.root.appendChild(probe);
    const cw = STUDENTS.map((s) => { probe.innerHTML = this.chipInner(s, true); return probe.offsetWidth + 5; });
    probe.remove();
    let rows = 1, x = 0;
    for (const c of cw) { if (x && x + c > w) { rows++; x = 0; } x += c; }
    return (this._trayH[key] = rows * 44 + (rows - 1) * 5 + 12);
  }

  boxRect(st) { return { x: 8, y: 8, w: st.W - 16, h: st.H - this.trayH(st) - 20 }; }
  trayRect(st) { const h = this.trayH(st); return { x: 12, y: st.H - h - 8, w: st.W - 24, h }; }

  epBoxRect(st) { return { x: 8, y: 8, w: st.W - 16, h: st.H - 16 }; }

  spec(st, fullBox = false) {
    const key = `${st.W}|${st.H}|${fullBox ? 'ep' : 'leg'}`;
    if (this._vk === key) return this._v;
    this._vk = key;
    this._v = vennSpec({
      box: fullBox ? this.epBoxRect(st) : this.boxRect(st),
      axis: 'x',
      rings: [{ id: 'A', label: 'Cricket chat' }, { id: 'B', label: 'Quiz chat' }],
      overlap: st.portrait ? 0.30 : 0.24,
    });
    return this._v;
  }

  transferSpec(st) {
    const key = `${st.W}|${st.H}|xfer`;
    if (this._xvk === key) return this._xv;
    this._xvk = key;
    this._xv = vennSpec({
      box: this.epBoxRect(st),
      axis: 'x',
      rings: [{ id: 'A', label: 'Art club' }, { id: 'B', label: 'Music club' }],
      overlap: st.portrait ? 0.30 : 0.24,
    });
    return this._xv;
  }

  epAssignments(mode, k) {
    if (mode === 'example-subtract') {
      return {
        only: ['s1', 's3', 's6', 's8'],
        both: ['s5', 's10', 's9', 's7'],
        quiz: ['s2', 's4'],
        outside: [],
      };
    }
    const both = EP_CRICKET.slice(6 - k).reverse();
    const only = EP_CRICKET.slice(0, 6 - k);
    const quizCount = Math.max(0, 5 - k);
    const quizReal = EP_QUIZ.slice(0, Math.min(EP_QUIZ.length, quizCount));
    const quiz = k === 0 ? [...quizReal, 'extra'] : quizReal;
    const outside = EP_QUIZ.slice(quizReal.length);
    return { only, both, quiz, outside };
  }

  epRegionSlots(V, regKey, count, st) {
    if (count <= 0) return [];
    if (regKey === 'outside') {
      const y = V.box.y + V.box.h - 24;
      const step = st.portrait ? 70 : 76;
      const xRight = V.box.x + V.box.w - 44;
      return Array.from({ length: count }, (_, i) => ({ x: xRight - i * step, y }));
    }
    const r = this.binRect(V, BIT[regKey]);
    const topPad = 14;
    const botPad = 12;
    const usableH = Math.max(30, r.h - topPad - botPad);
    const cols = (regKey !== 'both' && count >= 4 && r.w >= 115) ? 2 : 1;
    const rows = Math.ceil(count / cols);
    const dy = rows > 1 ? Math.min(34, usableH / (rows - 0.15)) : 0;
    const yStart = r.y + topPad + Math.max(0, (usableH - dy * (rows - 1)) / 2);
    const colW = cols === 2 ? Math.min(68, r.w * 0.48) : 0;
    const cx = r.x + r.w / 2;
    const pts = [];
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / cols);
      const col = i % cols;
      const rowCount = Math.min(cols, count - row * cols);
      const x = rowCount === 2 ? cx + (col === 0 ? -colW / 2 : colW / 2) : cx;
      const y = yStart + row * dy;
      pts.push({ x, y });
    }
    return pts;
  }

  slotsFor(V, mask) {
    const reg = V.region(mask), b = reg.bbox;
    const key = `${mask}|${this._vk}`;
    this._sk = this._sk ?? {};
    if (!this._sk[key]) {
      this._sk[key] = V.slots(mask, CAP[KEYS.find((k) => BIT[k] === mask)], {
        r: 20, gap: 6, from: { x: b.x + b.w / 2, y: b.y + b.h - 4 },
      });
    }
    return this._sk[key];
  }

  binRect(V, mask) {
    const b = V.region(mask).bbox;
    const inset = mask === 3 ? 0 : 30;
    return { x: b.x + 3 + (mask === 2 ? inset : 0), y: b.y + 27, w: Math.max(24, b.w - 6 - inset), h: Math.max(24, b.h - 31) };
  }

  bin(id, r, inner, cls = '') {
    return `<div class="cv-bin sv-hit${cls ? ` ${cls}` : ''}" data-bin="${id}" style="transform:translate(${r.x.toFixed(1)}px,${r.y.toFixed(1)}px);width:${r.w.toFixed(1)}px;height:${r.h.toFixed(1)}px">${inner}</div>`;
  }

  faceToneHtml(toneKey) {
    const f = `var(--sim-series-${FACE_TONE[toneKey] ?? 2})`;
    return `<span class="cv-face" style="--cv-f:${f};--cv-hair:color-mix(in oklab, ${f} 55%, var(--sim-strata-6));--cv-ink:var(--sim-strata-6)"></span>`;
  }

  faceHtml(s) { return this.faceToneHtml(s.home); }

  chipInner(s, inTray) {
    return (inTray ? this.faceHtml(s) : '')
      + `<span class="cv-txt"><b>${esc(s.name)}</b>${inTray ? `<i>${esc(s.chats)}</i>` : ''}</span>`;
  }

  chipEl(s, inTray) {
    return `<div class="cv-chip${inTray ? ' cv-chip--tray' : ''}" data-item="${s.id}">${this.chipInner(s, inTray)}</div>`;
  }

  chipsIn(id) {
    return STUDENTS.filter((s) => (id === 'tray' ? !this.where[s.id] : this.where[s.id] === id) && !this.flying.has(s.id));
  }

  tally() {
    const t = { 1: 0, 3: 0, 2: 0, box: 0 };
    for (const s of STUDENTS) { const b = BIT[this.where[s.id]]; if (b) t[b]++; else if (this.where[s.id] === 'box') t.box++; }
    return t;
  }

  // -- episode painters -----------------------------------------------------
  paintBoxSvg(B) {
    return `<rect x="${B.x}" y="${B.y + 5}" width="${B.w}" height="${B.h}" rx="18" ${fill('color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-deep))')}/>`
      + `<rect x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}" rx="18" data-narr="box" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2.5')}/>`;
  }

  paintEpisode(st) {
    const mode = this._epMode;
    const B = this.epBoxRect(st);

    if (mode === 'setup') {
      const svg = this.paintBoxSvg(B);
      let over = '';
      over += chip('U · 10 students', B.x + 76, B.y + 24, { tone: 'plain', size: 'sm' });
      over += chip('Cricket chat · 6', B.x + B.w * 0.34, B.y + 62, { tone: 1, size: 'sm' });
      over += chip('Quiz chat · 5', B.x + B.w * 0.68, B.y + 62, { tone: 4, size: 'sm' });
      over += chip('Both chats · ?', B.x + B.w - 72, B.y + 24, { tone: 'gold', size: 'sm' });
      const people = STUDENTS.map((s) => `<span class="cv-ep-person">${this.faceToneHtml('neutral')}${esc(s.name)}</span>`).join('');
      const gx = B.x + 14, gy = B.y + 88, gw = B.w - 28, gh = B.h - 102;
      over += `<div class="cv-ep-grid" style="transform:translate(${gx}px,${gy}px);width:${gw}px;height:${gh}px">${people}</div>`;
      const head = chip('Class of 10 · every student is in at least one chat', 0, 0, { tone: 'plain', size: 'big', static: true });
      return { svg, over, head, floor: st.H - 6 };
    }

    if (mode === 'transfer') {
      const V = this.transferSpec(st);
      const out = vennSvg(V, { boxLabel: 'U · 14', labels: false });
      let over = out.over;
      over += chip('Art club · 10', V.box.x + V.box.w * 0.30, V.box.y + 26, { tone: 1, size: 'sm' });
      over += chip('Music club · 8', V.box.x + V.box.w * 0.64, V.box.y + 26, { tone: 4, size: 'sm' });
      over += chip('All 14 in rings', V.box.x + V.box.w - 76, V.box.y + 26, { tone: 'accent', size: 'sm' });
      const b1 = V.region(1).bbox, b3 = V.region(3).bbox, b2 = V.region(2).bbox;
      over += chip('only art', b1.x + b1.w * 0.42, b1.y + b1.h * 0.52, { tone: 'plain', size: 'sm' });
      over += chip('both · ?', b3.x + b3.w / 2, b3.y + b3.h * 0.52, { tone: 'gold', size: 'big' });
      over += chip('only music', b2.x + b2.w * 0.58, b2.y + b2.h * 0.52, { tone: 'plain', size: 'sm' });
      const head = chip('Fresh class: 14 students total (10 Art, 8 Music)', 0, 0, { tone: 'plain', size: 'big', static: true });
      return { svg: out.svg, over, head, floor: st.H - 6 };
    }

    if (mode === 'example-subtract') {
      const V = this.spec(st, true);
      const out = vennSvg(V, { boxLabel: 'U', labels: false });
      let over = out.over;
      over += chip('Cricket · 8', V.box.x + V.box.w * 0.30, V.box.y + 26, { tone: 1, size: 'sm' });
      over += chip('Quiz · 6', V.box.x + V.box.w * 0.66, V.box.y + 26, { tone: 4, size: 'sm' });
      over += chip('10 total · exact', V.box.x + V.box.w - 72, V.box.y + 26, { tone: 'accent', size: 'sm' });
      const labels = { only: 'only cricket · 4', both: 'both · 4', quiz: 'only quiz · 2' };
      for (const k of KEYS) {
        const b = V.region(BIT[k]).bbox;
        over += chip(labels[k], b.x + b.w / 2, b.y + 14, { tone: k === 'both' ? 'accent' : 'plain', size: 'sm' });
      }
      const head = chip('8 + 6 = 14 names for 10 students \u2192 4 in both (not 8 - 6 = 2)', 0, 0, { tone: 'plain', size: 'big', static: true });
      return { svg: out.svg, over, head, floor: st.H - 6 };
    }

    // mode === 'venn'
    const V = this.spec(st, true);
    const out = vennSvg(V, { boxLabel: 'U', labels: false });
    let over = out.over;
    const k = this._epOverlap;
    const counts = { only: 6 - k, both: k, quiz: 5 - k };
    const total = counts.only + counts.both + counts.quiz;
    const outside = Math.max(0, 10 - total);
    const interactive = this._guard('overlap');

    over += chip('Cricket · 6', V.box.x + V.box.w * 0.30, V.box.y + 26, { tone: 1, size: 'sm' });
    over += chip('Quiz · 5', V.box.x + V.box.w * 0.63, V.box.y + 26, { tone: 4, size: 'sm' });

    const statusText = total === 10
      ? '10 in rings · exact'
      : total > 10
        ? `${total} in rings · ${total - 10} extra`
        : `${total} in rings · ${outside} left out`;
    over += chip(statusText, V.box.x + V.box.w - 82, V.box.y + 26, { tone: total === 10 ? 'accent' : 'gold', size: 'sm' });

    for (const key of KEYS) {
      const b = V.region(BIT[key]).bbox;
      over += chip(`${NAME[key]} · ${counts[key]}`, b.x + b.w / 2, b.y + 14, { tone: key === 'both' ? 'accent' : 'plain', size: 'sm' });
    }

    if (outside > 0) {
      over += `<div class="cv-ep-out-zone" style="bottom:44px">outside · ${outside}</div>`;
    }

    if (interactive) {
      const lb = V.region(3).bbox;
      over += `<button type="button" class="cv-ep-lens-hit sv-hit" data-ep-tap="lens" aria-label="Change overlap count" style="transform:translate(${lb.x.toFixed(1)}px,${lb.y.toFixed(1)}px);width:${lb.w.toFixed(1)}px;height:${lb.h.toFixed(1)}px"></button>`;
    }

    const headText = interactive
      ? 'Tap 0, 1, 2, or 5 — or tap any student chip or the overlap'
      : `Venn diagram: ${counts.only} + ${counts.both} + ${counts.quiz} = ${total} students`;
    const head = chip(headText, 0, 0, { tone: 'plain', size: 'big', static: true });
    return { svg: out.svg, over, head, floor: st.H - 6 };
  }

  paint(st) {
    if (this._epMode) return this.paintEpisode(st);
    const step = this.stepIndex, t = this.tally();
    let svg = '', over = '';
    let head = chip(PROMPTS[step] ?? '', 0, 0, { tone: 'plain', size: 'big', static: true });
    if (this.nudge) head += chip("check this student's chats", 0, 0, { tone: 'gold', size: 'big', static: true });
    if (step === 0) {
      const B = this.boxRect(st);
      svg = this.paintBoxSvg(B);
      over += chip('U', B.x + 26, B.y + 24, { tone: 'plain', size: 'big' });
      over += chip(String(t.box), B.x + B.w - 42, B.y + 24, { tone: 'accent', size: 'big', cls: 'vn-count' });
      over += this.bin('box', { x: B.x + 12, y: B.y + 48, w: B.w - 24, h: B.h - 60 },
        this.chipsIn('box').map((s) => this.chipEl(s, false)).join(''));
    } else {
      const V = this.spec(st, false);
      const out = vennSvg(V, { boxLabel: 'U', labels: false });
      const rc = out.svg.split('<circle').length - 1;
      svg = tagEach(out.svg, 'circle', [...Array(Math.max(0, rc - 2)).fill(''), 'ring-a', 'ring-b']);
      over = out.over;
      V.rings.forEach((r, i) => {
        const n = i ? t[2] + t[3] : t[1] + t[3];
        over += tagFirst(chip(esc(r.label) + `<b class="vn-n">${n}</b>`, V.box.x + V.box.w * (i ? 0.72 : 0.32), V.box.y + 30, { tone: i ? 4 : 1, math: true }), i ? 'ring-b' : 'ring-a');
      });
      for (const k of KEYS) {
        const reg = V.region(BIT[k]), b = reg.bbox;
        over += chip(`${NAME[k]} \u00b7 ${t[BIT[k]]}`, b.x + b.w / 2, b.y + 14, { tone: 'plain', size: 'sm' });
        over += this.bin(k, this.binRect(V, BIT[k]), this.chipsIn(k).map((s) => this.chipEl(s, false)).join(''));
      }
    }
    const tray = this.trayRect(st);
    over += this.bin('tray', tray, this.chipsIn('tray').map((s) => this.chipEl(s, true)).join(''), 'cv-tray');
    return { svg, over, head, floor: st.H - 6 };
  }

  animate(st) {
    if (this._epMode) {
      if (this._epMode !== 'venn' && this._epMode !== 'example-subtract') return;
      const live = this.live, V = this.spec(st, true);
      const assign = this.epAssignments(this._epMode, this._epOverlap);
      const interactive = this._epMode === 'venn' && this._guard('overlap');
      const items = [];
      const meta = [];
      const center = { x: V.box.x + V.box.w / 2, y: V.box.y + V.box.h / 2 };
      const regionTone = { only: 1, both: 5, quiz: 4, outside: 3 };
      for (const regKey of ['only', 'both', 'quiz', 'outside']) {
        const ids = assign[regKey];
        const slots = this.epRegionSlots(V, regKey, ids.length, st);
        ids.forEach((id, i) => {
          const isExtra = id === 'extra';
          const label = isExtra ? '+1 extra' : BY_ID[id].name;
          const to = slots[i] ?? center;
          items.push({ key: `ep-${id}`, from: isExtra ? center : null, to });
          meta.push({ id, label, regKey, isExtra, tone: isExtra ? 'gold' : regionTone[regKey] });
        });
      }
      const pos = flyMany(live, items, { lag: 0.03, arc: 14, preset: 'smooth' });
      meta.forEach((m, i) => {
        const p = pos[i];
        if (!p) return;
        const lift = p.moving && !p.waiting ? 1 + 0.08 * Math.sin(Math.PI * p.p) : 1;
        const cls = ['cv-fly-chip', interactive && !m.isExtra ? 'sv-hit cv-fly-chip--hit' : '', m.isExtra ? 'cv-fly-chip--extra' : ''].filter(Boolean).join(' ');
        const el = liveChip(live, `epchip-${m.id}`, m.label, p.x, p.y, { tone: m.tone, size: 'sm', cls, scale: lift });
        if (el) el.dataset.epReg = m.regKey;
      });
      return;
    }
    if (this.stepIndex !== 2) return;
    const live = this.live, V = this.spec(st, false);
    if (this.flying.size) {
      const tray = this.trayRect(st), from = { x: tray.x + tray.w / 2, y: tray.y + tray.h / 2 };
      const items = [...this.flying].map((id) => {
        const s = BY_ID[id], reg = V.region(BIT[s.home]);
        const peers = STUDENTS.filter((x) => x.home === s.home);
        const to = this.slotsFor(V, BIT[s.home])[peers.indexOf(s)] ?? reg.anchor;
        return { key: id, from, to };
      });
      const pos = flyMany(live, items, { lag: FLY.lag });
      items.forEach((it, i) => {
        if (pos[i] && pos[i].age < 0) liveChip(live, `fly${it.key}`, BY_ID[it.key].name, pos[i].x, pos[i].y, { tone: 'plain', size: 'sm' });
      });
      if (!flying(live)) { this.flying = new Set(); this.repaint(); }
    }
  }

  testState() {
    if (this._epMode) {
      const k = this._epOverlap;
      return {
        mode: this._epMode,
        overlap: k,
        overlapValue: this._epOverlapVal,
        only: 6 - k,
        both: k,
        quizOnly: 5 - k,
        sum: 11 - k,
      };
    }
    const t = this.tally();
    const text = this.root?.textContent ?? '';
    const chips = [...(this.root?.querySelectorAll?.('.sv-chip') ?? [])].map((e) => e.textContent.trim());
    return {
      stage: this.stepIndex,
      cricket: t[1] + t[3], quiz: t[2] + t[3], lens: t[3],
      only: t[1], both: t[3], quizOnly: t[2], inBox: t.box, sum: t[1] + t[3] + t[2],
      tray: STUDENTS.filter((s) => !this.where[s.id]).length,
      boxText: chips.includes('U') ? 'U' : '',
      vennWord: text.includes('Venn diagram'),
      nudge: this.nudge,
    };
  }
}
