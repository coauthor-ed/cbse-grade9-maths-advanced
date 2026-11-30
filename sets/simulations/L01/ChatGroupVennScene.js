/**
 * ChatGroupVennScene - blk-l01-s03 (The Box / Two Rings / A Venn Diagram). Ten classmate chips wait
 * in a tray below a big box U. Beat 0: drag everyone into the box and watch the bare count climb.
 * Beat 1: two overlapping rings appear and each chip moves to the region its chats name - only
 * cricket, both, only quiz - with the counts updating live; a chip let go in the wrong region
 * bounces home with a nudge. Beat 2: whatever is still in the tray flies to its region, and the
 * picture gets its name: a Venn diagram.
 * The drawing is kit SimVenn on an SvgScene; the chips are HTML on the overlay so simPick can carry
 * them, and each region gets a bin laid out over the kit's slot cluster.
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
// The face's fill echoes the chat the student is in (the rings' own tones), so the class reads as
// people, not pills, without a new label anywhere: flat fill, one darker cushion shade, two eyes, a smile.
const FACE_TONE = { only: 1, both: 5, quiz: 4 };
const FLY = { lag: 0.09, dur: 2.6 };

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
`;

export class ChatGroupVennScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Ten classmate chips and a box U. Drag every chip into the box, then into the ' +
    'overlapping cricket and quiz rings: five only in the cricket ring, one in both, four only in the ' +
    'quiz ring. The counts update as each chip lands, and the finished picture is a Venn diagram.';
  static CONTROLS = [];
  static HEIGHT = 560;

  constructor(container, config) {
    super(container, config);
    this.where = {};
    this.flying = new Set();
    this.nudge = false;
    this._cheered = false;
  }

  css() { return PHONE_TARGETS + VENN_CSS + MORPH_SVG_CSS + CSS; }
  stageHeight(st) { return st.portrait ? 520 : 470; }

  async setup() {
    await super.setup();
    this.pick = simPick(this.root, {
      items: '[data-item]', targets: '[data-bin]', settle: 'spring',
      targetAt: (pt) => this.targetAt(pt),
      canDrop: (id, bin) => this.canDrop(id, bin),
      onDrop: (id, bin) => this.dropped(id, bin),
    });
  }

  destroy() { this.pick?.destroy?.(); super.destroy(); }

  busy() { return super.busy() || !!this.pick?.settling; }

  enter(step) {
    this.nudge = false;
    if (step === 1) { this.where = {}; this.flying = new Set(); this._cheered = false; }
    if (step === 2) this.autoPlace();
    if (step === 2) this.play(FLY.dur);
  }

  /** Beat 2: whatever is still in the tray flies to the region its chats name. */
  autoPlace() {
    this.flying = new Set();
    const left = STUDENTS.filter((s) => this.where[s.id] !== s.home);
    for (const s of left) { this.where[s.id] = s.home; this.flying.add(s.id); }
    if (left.length) this.repaint();
  }

  // -- input ----------------------------------------------------------------
  /** The drop point as stage px, or null when the stage maths is not available. */
  stagePt(pt) {
    const svg = this.sv?.wrap?.querySelector('.sv-main');
    const m = svg?.getScreenCTM?.();
    if (!m || typeof DOMPoint !== 'function') return null;
    return new DOMPoint(pt.clientX, pt.clientY).matrixTransform(m.inverse());
  }

  /** Which bin a point names: the box at beat 0, a region (or outside both rings) after it. */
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
  /** The tray's real height: the chips' measured widths decide how many rows flex-wrap needs. */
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

  spec(st) {
    const key = `${st.W}|${st.H}`;
    if (this._vk === key) return this._v;
    this._vk = key;
    this._v = vennSpec({
      box: this.boxRect(st), axis: 'x',
      rings: [{ id: 'A', label: 'Cricket chat' }, { id: 'B', label: 'Quiz chat' }],
      overlap: st.portrait ? 0.28 : 0.22,
    });
    return this._v;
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

  /** The bin div for a region: the region's bbox under its caption chip, so the two never overlap. */
  binRect(V, mask) {
    const b = V.region(mask).bbox;
    const inset = mask === 3 ? 0 : 34;   // the two side regions keep their names clear of the overlap
    return { x: b.x + 3 + (mask === 2 ? inset : 0), y: b.y + 27, w: b.w - 6 - inset, h: b.h - 31 };
  }

  bin(id, r, inner, cls = '') {
    return `<div class="cv-bin sv-hit${cls ? ` ${cls}` : ''}" data-bin="${id}" style="transform:translate(${r.x.toFixed(1)}px,${r.y.toFixed(1)}px);width:${r.w.toFixed(1)}px;height:${r.h.toFixed(1)}px">${inner}</div>`;
  }

  /** A 20 px flat face for a tray chip: eyes and a smile in one dark ink mixed from its own fill. */
  faceHtml(s) {
    const f = `var(--sim-series-${FACE_TONE[s.home]})`;
    return `<span class="cv-face" style="--cv-f:${f};--cv-hair:color-mix(in oklab, ${f} 55%, var(--sim-strata-6));`
      + `--cv-ink:var(--sim-strata-6)"></span>`;
  }

  /** The chip's inside. The tray form is a person (face + name + chats); the placed form is a name pill. */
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

  paint(st) {
    const step = this.stepIndex, t = this.tally();
    let svg = '', over = '';
    let head = chip(PROMPTS[step] ?? '', 0, 0, { tone: 'plain', size: 'big', static: true });
    if (this.nudge) head += chip("check this student's chats", 0, 0, { tone: 'gold', size: 'big', static: true });
    if (step === 0) {
      const B = this.boxRect(st);
      svg = `<rect x="${B.x}" y="${B.y + 6}" width="${B.w}" height="${B.h}" rx="18" ${fill('color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-deep))')}/>`
        + `<rect x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}" rx="18" data-narr="box" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2.5')}/>`;
      over += chip('U', B.x + 26, B.y + 24, { tone: 'plain', size: 'big' });
      over += chip(String(t.box), B.x + B.w - 42, B.y + 24, { tone: 'accent', size: 'big', cls: 'vn-count' });
      over += this.bin('box', { x: B.x + 12, y: B.y + 48, w: B.w - 24, h: B.h - 60 },
        this.chipsIn('box').map((s) => this.chipEl(s, false)).join(''));
    } else {
      const V = this.spec(st);
      const out = vennSvg(V, { boxLabel: 'U', labels: false });
      const rc = out.svg.split('<circle').length - 1;   // the last two circles are the ring lines
      svg = tagEach(out.svg, 'circle', [...Array(Math.max(0, rc - 2)).fill(''), 'ring-a', 'ring-b']);
      over = out.over;
      // Ring names as a legend row on the box's top strip, in the rings' own tones: on a narrow stage
      // the kit's on-ring chips run off the frame and sit where the region captions have to go.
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
    if (this.stepIndex !== 2) return;
    const live = this.live, V = this.spec(st);
    // The leftover chips fly home.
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
