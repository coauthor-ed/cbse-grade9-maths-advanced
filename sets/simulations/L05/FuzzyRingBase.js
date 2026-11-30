/**
 * FuzzyRingBase - one ring, eight classmates, two judges (L05 s07, L06 s01). The ring is the hero: classmates both
 * judges put in stand inside, classmates both leave out stand outside, and the ones they disagree about stand ON
 * the ring line. A person never changes the ring: the people are one persistent layer, so they glide between views.
 * A mount gives NAMES, JUDGES (two names), IN (two arrays of indices), LABEL, HEADS, and may override viewState().
 * Base class: SvgScene.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, vennSvg, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { flowChoiceHtml, bindFlow } from 'simulations/base/kit/SimFlowDom.js';
import { esc } from 'simulations/base/SimUi.js';
import { SAY_CSS, setChoice } from '../L04/LitRegions.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const CSS = `
.svs-host { position: relative; }
.fz-layer { position: absolute; inset: 0; pointer-events: none; }
.fz-p { position: absolute; left: 0; top: 0; width: 76px; margin: -28px 0 0 -38px; display: flex; flex-direction: column; align-items: center; gap: 1px;
  transition: transform .55s cubic-bezier(.2, 1.3, .4, 1), opacity .3s; color: var(--sim-label); }
.fz-p svg { width: 24px; height: 24px; display: block; }
.fz-n { font: 800 var(--sim-text-sm)/1.2 var(--sim-font); padding: 1px 8px; background: var(--sim-bg-surface); border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-pill); white-space: nowrap; }
.fz-who { font: 700 var(--sim-text-sm)/1.1 var(--sim-font); color: var(--sim-label); background: var(--sim-bg-surface); border-radius: 6px; padding: 0 4px; white-space: nowrap; }
.fz-p[data-on="1"] .fz-n { border-color: var(--sim-warning); border-width: 3px; }
.fz-p[data-dim="1"] { opacity: 0.4; }
@media (prefers-reduced-motion: reduce) { .fz-p { transition: none; } }
`;
const BUST = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="6" r="4.4" fill="currentColor"/><path d="M1.8 20 A8.2 8.2 0 0 1 18.2 20 Z" fill="currentColor"/></svg>';

const f1 = (v) => (Math.round(v * 10) / 10).toString();

/** Add data-narr to the kit-drawn ring circle (the main one, drawn after the lip; attribute only). */
function tagRing(svg, V, id) {
  const R = V.rings[0];
  const open = `<circle cx="${f1(R.cx)}" cy="${f1(R.cy)}" r="${f1(R.r)}"`;
  const at = svg.lastIndexOf(open);
  if (at < 0) return svg;
  return svg.slice(0, at) + `<circle data-narr="${id}"${open.slice(7)}` + svg.slice(at + open.length);
}

/** Add data-narr to the kit's ring-label chip with this text (attribute only). */
function tagLabelChip(over, text, id) {
  const at = over.indexOf(`>${text}<`);
  if (at < 0) return over;
  const start = over.lastIndexOf('<span', at);
  if (start < 0) return over;
  return over.slice(0, start + 5) + ` data-narr="${id}"` + over.slice(start + 5);
}

export class FuzzyRingBase extends SvgScene {
  static CONTROLS = [];
  static HEIGHT = 444;
  static PORTRAIT_HEIGHT = 570;
  static NAMES = [];
  static JUDGES = ['', ''];
  static IN = [[], []];
  static LABEL = '';

  css() { return PHONE_TARGETS + VENN_CSS + SAY_CSS + CSS; }
  stageHeight(st) { return st.portrait ? 360 : 362; }

  async setup() {
    this._view = 'both';
    this._rule = false;
    await super.setup();
    this.root.classList.add('say-side');
    const C = this.constructor, host = this.sv.wrap.parentNode;
    this._layer = document.createElement('div');
    this._layer.className = 'fz-layer';
    this._people = C.NAMES.map((n) => {
      const e = document.createElement('div');
      e.className = 'fz-p';
      e.innerHTML = BUST;
      for (const c of ['fz-n', 'fz-who']) { const s = document.createElement('span'); s.className = c; e.appendChild(s); }
      this._layer.appendChild(e);
      return e;
    });
    host.appendChild(this._layer);
    this._line = document.createElement('div');
    this._line.className = 'say-line';
    this.root.appendChild(this._line);
    this._ctl = document.createElement('div');
    this._ctl.className = 'say-ctl';
    this._ctl.innerHTML = flowChoiceHtml({ action: 'view', label: 'Whose list', value: 'both',
      options: [{ value: '0', label: C.JUDGES[0] }, { value: '1', label: C.JUDGES[1] }, { value: 'both', label: 'Both' }] }) + (this.moreControls?.() ?? '');
    this.root.appendChild(this._ctl);
    bindFlow(this.root, { action: (a, v) => { this.onAction(a, v); } });
    this.enter(this.stepIndex ?? 0);
    this.repaint();
  }

  onAction(a, v) {
    if (a === 'view') { this._view = v; setChoice(this.root, 'view', v); this.repaint(); }
  }

  enter(step) { this._view = 'both'; if (this._ctl) setChoice(this.root, 'view', 'both'); this.beat?.(step); }

  /** Which set each judge's list holds right now. */
  lists() { return this.constructor.IN.map((a) => new Set(a)); }

  spec(st) {
    const key = `${st.W}|${st.H}|${this.labelNow()}`;
    if (this._vk === key) return this._v;
    const box = { x: 8, y: 6, w: st.W - 16, h: st.H - 14 };
    const r = Math.min(box.h / 2 - 26, box.w / 2 - 34);
    this._v = vennSpec({ box, rings: [{ id: 'A', label: this.labelNow(), cx: st.W / 2, cy: box.y + box.h / 2 + 12, r, labelDeg: -90 }] });
    this._vk = key;
    return this._v;
  }

  labelNow() { return this.constructor.LABEL; }

  /** Where each person stands in the current view, and who is in dispute. */
  placements(V) {
    const C = this.constructor, [a, b] = this.lists(), n = C.NAMES.length;
    const pick = this._view === 'both' ? null : (this._view === '0' ? a : b);
    const inside = [], outside = [], line = [];
    for (let i = 0; i < n; i++) {
      if (pick) (pick.has(i) ? inside : outside).push(i);
      else if (a.has(i) && b.has(i)) inside.push(i);
      else if (!a.has(i) && !b.has(i)) outside.push(i);
      else line.push(i);
    }
    const r = 34, R = V.rings[0], pos = new Array(n);
    const inPts = inside.length ? V.slots(1, inside.length, { r, gap: 4, from: line.length ? { x: R.cx - R.r * 0.22, y: R.cy } : undefined }) : [];
    inside.forEach((p, i) => { pos[p] = inPts[i]; });
    const B = V.box, wide = B.w > B.h * 1.3;
    const corners = [[B.x + 50, B.y + B.h - 34], [B.x + B.w - 50, B.y + B.h - 34], [B.x + B.w - 50, B.y + 44], [B.x + 50, B.y + 78]];
    outside.forEach((p, i) => {
      if (wide) pos[p] = { x: R.cx - R.r - 62, y: R.cy + (i - (outside.length - 1) / 2) * 64 };
      else pos[p] = { x: corners[i % 4][0], y: corners[i % 4][1] };
    });
    line.forEach((p, i) => {
      const t = (line.length === 1 ? 0 : (i / (line.length - 1) - 0.5) * 1.35);
      pos[p] = { x: R.cx + R.r * Math.cos(t), y: R.cy + R.r * Math.sin(t) };
    });
    return { pos, line: new Set(line), a, b };
  }

  paint(st) {
    const C = this.constructor, V = this.spec(st), step = this.stepIndex ?? 0;
    const out = vennSvg(V, { boxLabel: 'U', tint: 0.12 });
    const svg = tagRing(out.svg, V, 'ring');
    const over = tagLabelChip(out.over, this.labelNow(), 'label');
    const P = this.placements(V), lit = this.litDisputed(step) && this._view === 'both';
    if (this._people) {
      this._people.forEach((e, i) => {
        const p = P.pos[i];
        e.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
        const dis = P.line.has(i);
        e.dataset.on = dis ? '1' : '';
        e.dataset.dim = lit && !dis ? '1' : '';
        const n = e.querySelector('.fz-n'), w = e.querySelector('.fz-who');
        if (n) n.textContent = this.nameOf(i);
        if (w) { w.hidden = !dis; if (dis) w.textContent = `in: ${C.JUDGES[P.a.has(i) ? 0 : 1]}`; }
      });
    }
    if (this._line) {
      const [t, tone] = this.lineFor(step, P);
      this._line.innerHTML = t;
      if (tone) this._line.dataset.tone = tone; else delete this._line.dataset.tone;
    }
    return { svg, over, head: chip(C.HEADS[step] ?? '', 0, 0, { tone: 'plain', size: 'big', static: true }) };
  }

  nameOf(i) { return this.constructor.NAMES[i]; }
  litDisputed() { return false; }
  lineFor(step, P) {
    if (this._view !== 'both') return [`${esc(this.constructor.JUDGES[Number(this._view)])} puts ${this.lists()[Number(this._view)].size} in the ring`];
    return [`The two lists differ on ${P.line.size} of ${this.constructor.NAMES.length}`];
  }

  testState() { const P = this.placements(this.spec(this.sv)); return { stage: this.stepIndex, view: this._view, disputed: P.line.size }; }
}
