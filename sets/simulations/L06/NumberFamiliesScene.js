/**
 * NumberFamiliesScene - L06 s04. Nested regions fill the stage: N inside W inside Z inside Q inside R, with the
 * irrationals in the part of R that Q does not reach. Tap a value: it drops into its smallest family and every
 * family that holds it lights. Chips N, W, Z, Q, R and irrational light a family and its members.
 *   beat 0 values waiting; beat 1 7, 0, -5 and 13.4 placed, chips N W Z; beat 2 all ten, chips Q R irrational.
 * Placed values come from the beat, plus what the learner adds on that beat. Base class: SvgScene.
 */
import { SvgScene, chip, fill, stroke, tone } from 'simulations/base/kit/SimSvg.js';
import { fracHtml, rootHtml } from 'simulations/base/kit/SimText.js';
import { tapLight } from 'simulations/base/kit/TapLight.js';
import { tagFirst } from 'simulations/base/kit/SimNarration.js';
import { SAY_CSS } from '../L04/LitRegions.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const MIN = '\u2212';
const FAM = [['R', 'real'], ['Q', 'rational'], ['Z', 'integers'], ['W', 'whole'], ['N', 'natural']];
const IDX = { R: 0, Q: 1, Z: 2, W: 3, N: 4 };
// id, html, text, smallest family. A value is in its family and every bigger one.
const VALUES = [
  ['m5', `${MIN}5`, `${MIN}5`, 'Z'], ['mr3', `${MIN}${rootHtml(3)}`, `${MIN}\u221a3`, 'R'], ['mh', `${MIN}${fracHtml(1, 2)}`, `${MIN}1/2`, 'Q'],
  ['z', '0', '0', 'W'], ['f25', fracHtml(2, 5), '2/5', 'Q'], ['pi', '\u03c0', 'pi', 'R'], ['d', '13.4', '13.4', 'Q'],
  ['f13', fracHtml(1, 3), '1/3', 'Q'], ['f192', fracHtml(19, 2), '19/2', 'Q'], ['s', '7', '7', 'N'],
].map(([id, html, text, fam]) => ({ id, html, text, fam }));
const HERE = ['s', 'z', 'm5', 'd'];
const ch = (id, label, say) => ({ id, label, say, targets: [id] });
const CHIPS = {
  1: [ch('N', 'N', 'N, the natural numbers'), ch('W', 'W', 'W, the whole numbers'), ch('Z', 'Z', 'Z, the integers')],
  2: [ch('Q', 'Q', 'Q, the rational numbers'), ch('R', 'R', 'R, the real numbers'), ch('irr', 'irrational', 'the irrational numbers')],
};
const HEAD = ['Five families', 'N, W and Z', 'Q, R and what is left out'];
const CSS = `
.svs.say-side:not(.sim-dom-root--portrait) > .nf-row { grid-column: 2; }
.nf-row { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; column-gap: var(--sim-space-3); }
.nf-row .tl-row { width: auto; }
.nf-tray { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--sim-space-1); }
.nf-tray[hidden] { display: none; }
.nf-v { min-width: 48px; min-height: 44px; padding: 2px 8px; font: 600 var(--sim-text-lg)/1 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); background: var(--sim-bg-surface);
  border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-md); box-shadow: 0 3px 0 var(--sim-stroke); cursor: pointer; }
.nf-v:active { transform: translateY(3px); box-shadow: none; }
.nf-dim { opacity: 0.4; }
.nf-new { animation: nf-in .42s cubic-bezier(.2, 1.5, .4, 1) both; }
@keyframes nf-in { from { transform: translate(-50%, -80%) scale(.4); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .nf-new { animation: none; } }
.sv-chip .sim-frac { font-size: 0.82em; }
`;

export class NumberFamiliesScene extends SvgScene {
  static BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
  static CONTROLS = [];
  static HEIGHT = 430;
  static PORTRAIT_HEIGHT = 580;
  static ARIA_LABEL = 'Nested regions for the number families N, W, Z, Q and R. Tap a value to drop it into its family; chips light a family and its members.';

  tl = tapLight({ label: 'Number families', chips: [], onChange: () => { this._tap = null; this.repaint(); } });

  css() { return PHONE_TARGETS + SAY_CSS + CSS; }
  stageHeight(st) { return st.portrait ? 372 : 352; }

  async setup() {
    this._placed = new Set();
    this._tap = null;
    await super.setup();
    this.root.classList.add('say-side');
    this._line = document.createElement('div');
    this._line.className = 'say-line';
    this.root.appendChild(this._line);
    const row = document.createElement('div');
    row.className = 'nf-row';
    this.root.appendChild(row);
    for (const [k, c] of [['_tray', 'nf-tray'], ['_tlBox', 'say-tl']]) {
      this[k] = document.createElement('div');
      this[k].className = c;
      row.appendChild(this[k]);
    }
    this._tray.addEventListener('click', (e) => { const b = e.target.closest?.('[data-v]'); if (b) this.drop(b.dataset.v); });
    this.tl.mount(this._tlBox, this);
    this.enter(this.stepIndex ?? 0);
    this.repaint();
  }
  destroy() { this.tl.destroy(); super.destroy(); }

  enter(step) {
    this._placed = new Set(step === 0 ? [] : step === 1 ? HERE : VALUES.map((v) => v.id));
    this._tap = null;
    this.tl.set({ chips: CHIPS[step] ?? [], lit: null });
    if (this._tlBox) this._tlBox.hidden = !CHIPS[step];
    this.fillTray();
  }

  fillTray() {
    if (!this._tray) return;
    const left = VALUES.filter((v) => !this._placed.has(v.id));
    this._tray.hidden = !left.length;
    this._tray.innerHTML = left.map((v) => `<button type="button" class="nf-v" data-v="${v.id}" aria-label="${v.text}">${v.html}</button>`).join('');
  }

  drop(id) {
    this._placed.add(id);
    this._tap = id;
    this.tl.reset();
    this.fillTray();
    this.repaint();
    if (id === 'pi' && !this._found) { this._found = true; const p = this.places(this.sv).pos.pi; this.celebrate(p?.x, p?.y); }
  }

  /** The five nested rectangles and where each value sits, for this stage size. */
  places(st) {
    const key = `${st.W}|${st.H}`;
    if (this._pk === key) return this._p;
    const W = st.W, H = st.H, rects = [], pos = {};
    if (W < 500) {
      const ys = [6, 60, 170, 224, 278];
      for (let i = 0; i < 5; i++) rects.push({ x: 8 + i * 7, y: ys[i], w: W - 16 - i * 14, h: H - 8 - ys[i] - i * 8 });
      pos.pi = { x: W - 172, y: 36 }; pos.mr3 = { x: W - 88, y: 36 };
      const q = ['f13', 'f25', 'd', 'mh', 'f192'];
      q.forEach((id, i) => { pos[id] = i < 3 ? { x: W - 214 + i * 72, y: 88 } : { x: W - 178 + (i - 3) * 72, y: 134 }; });
      pos.m5 = { x: W - 92, y: 196 }; pos.z = { x: W - 92, y: 250 }; pos.s = { x: W - 92, y: 304 };
    } else {
      const xs = [8, 120, 330, 426, 516];
      for (let i = 0; i < 5; i++) rects.push({ x: xs[i], y: 6 + i * 22, w: W - 8 - xs[i] - i * 8, h: H - 12 - i * 30 });
      const mid = H / 2 + 20;
      pos.pi = { x: 68, y: mid - 40 }; pos.mr3 = { x: 68, y: mid + 40 };
      [['f13', 172, -50], ['f25', 272, -50], ['d', 222, 0], ['mh', 172, 50], ['f192', 272, 50]].forEach(([id, x, dy]) => { pos[id] = { x, y: mid + dy }; });
      pos.m5 = { x: 378, y: mid }; pos.z = { x: 471, y: mid }; pos.s = { x: (516 + W - 40) / 2, y: mid };
    }
    this._pk = key;
    this._p = { rects, pos };
    return this._p;
  }

  /** The families lit now: index list, and whether the irrational band is meant. */
  lit() {
    const c = this.tl.chip();
    if (this._tap) { const f = VALUES.find((v) => v.id === this._tap).fam; return { fams: [0, 1, 2, 3, 4].filter((i) => i <= IDX[f]), irr: false, value: this._tap }; }
    if (!c) return null;
    if (c.id === 'irr') return { fams: [], irr: true };
    return { fams: [IDX[c.id]], irr: false, top: IDX[c.id] };
  }

  holds(v, L) {
    if (L.irr) return v.fam === 'R';
    if (L.value) return v.id === L.value;
    return IDX[v.fam] >= L.top;
  }

  paint(st) {
    const { rects, pos } = this.places(st), L = this.lit(), step = this.stepIndex ?? 0, c1 = tone(1);
    let svg = '', over = '';
    rects.forEach((r, i) => {
      const f = FAM[i][0], on = L && L.fams.includes(i), any = !!L;
      const strength = (on ? 30 : 0) + 8 + i * 7;
      svg += `<rect x="${r.x}" y="${r.y + 4}" width="${r.w}" height="${r.h}" rx="16" ${fill('var(--sim-stroke)')}/>`;
      svg += `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="16" ${fill(`color-mix(in oklab, ${c1} ${strength}%, var(--sim-bg-surface))`, `stroke:${on ? c1 : 'var(--sim-stroke)'};stroke-width:${on ? 6 : 3}`)}/>`;
      const lab = { x: r.x + (st.W < 500 ? 52 : 46), y: r.y + 22 };
      over += chip(`${f} ${FAM[i][1]}`, lab.x, lab.y, { tone: 'plain', cls: any && !on ? 'nf-dim' : '' });
    });
    if (L?.irr) {
      const R = rects[0], Q = rects[1];
      const b = st.W < 500 ? { x: R.x, y: R.y, w: R.w, h: Q.y - R.y } : { x: R.x, y: R.y, w: Q.x - R.x, h: R.h };
      svg += `<rect x="${b.x + 3}" y="${b.y + 3}" width="${b.w - 6}" height="${b.h - 6}" rx="14" ${stroke(c1, 6)}/>`;
    }
    for (const v of VALUES) {
      if (!this._placed.has(v.id)) continue;
      const p = pos[v.id], dim = L && !this.holds(v, L);
      over += tagFirst(chip(v.html, p.x, p.y, { tone: 'plain', size: 'big', math: true, cls: `vn-count${dim ? ' nf-dim' : ''}${this._tap === v.id ? ' nf-new' : ''}` }), v.id === 'd' ? 'value-13-4' : '');
    }
    if (this._line) {
      const t = this._tap && VALUES.find((v) => v.id === this._tap);
      const c = this.tl.chip();
      if (t) this._line.textContent = `${t.text} is in ${['R', 'Q', 'Z', 'W', 'N'].filter((f) => IDX[f] <= IDX[t.fam]).reverse().join(', ')}`;
      else if (c?.id === 'irr') this._line.textContent = 'in R, outside Q';
      else if (c) this._line.textContent = `${FAM[IDX[c.id]][1]} numbers: ${VALUES.filter((v) => this._placed.has(v.id) && IDX[v.fam] >= IDX[c.id]).length} here`;
      else this._line.textContent = step === 0 ? 'tap a value' : step === 1 ? 'tap a family' : '8 of 10 in Q, all 10 in R';
    }
    return { svg, over, head: chip(HEAD[step], 0, 0, { tone: 'plain', size: 'big', static: true }) };
  }

  pointerDown(p) {
    const { pos } = this.places(this.sv);
    for (const v of VALUES) {
      if (!this._placed.has(v.id)) continue;
      const q = pos[v.id];
      if (Math.abs(p.x - q.x) < 30 && Math.abs(p.y - q.y) < 24) { this._tap = this._tap === v.id ? null : v.id; this.tl.reset(); this.repaint(); return false; }
    }
    return false;
  }

  testState() { return { stage: this.stepIndex, placed: this._placed.size, line: this._line?.textContent ?? '' }; }
}
