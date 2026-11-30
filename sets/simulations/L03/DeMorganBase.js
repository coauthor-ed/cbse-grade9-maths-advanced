/**
 * DeMorganBase - the shared body of the De Morgan scenes: L03 DeMorganScene-union, -intersection and
 * L09 DeMorganScene-l09. Two small Venns: the left is the law's left side as one shading; the right builds
 * the other side from the stripes of A' and B'. Slide together carries the right picture onto the left, and
 * the learner sees the two shaded parts sit on each other before any word says they match.
 *
 * A subclass's configure() returns:
 *   chips    { [mask]: [labels] } or a function     the numbers; mask 1 A only, 2 B only, 3 both, 0 outside
 *   chipKey  () => string                           changes when the chips change
 *   result   "(A|B)'"                               the shaded set: both sides of the law, as an expression
 *   rightTone, keep ('cross' | 'all')               'cross': keep where the stripes meet; 'all': keep both
 *   inner    'A&B' (optional)                       a set the left side passes through on its way
 *   tap      [chips]                                TapLight chips; targets: left, inner, ap, bp, right
 *   beats    [{ title, left, right, hero, slide, lit, capL, capR }]
 *     left   'none' | 'inner' | 'result'
 *     right  'none' | 'stripes' | 'result'
 *     hero   the result's chips grow
 *     slide  'button' shows Slide together; 'done' lands slid (it plays on arrival unless the learner did it)
 *     lit    a chip id to preset on that beat
 *   law      { left, right }, list ()                the card after the slide
 *   extraHead()                                     more buttons for the head row
 * Everything shown comes from the beat and the chips, never from walking the beats.
 *
 * Base chain: extends SvgScene
 */
import { SvgScene, chip, cushionCircle } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, ringsSvg, regionColor, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { ease } from 'simulations/base/kit/SimAnim.js';
import { tapLight } from 'simulations/base/kit/TapLight.js';
import { esc } from 'simulations/base/SimUi.js';
import { groupEdgeSvg, hatchDefs, DIM_READ } from './VennRegionsBase.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const SLIDE_S = 0.75;
export const RESULT = 3;     // the shaded set has one colour on both sides of the law
const GAP = 12;
const CAP_H = 38;
const HATCH = { gap: 20, w: 2.5, alpha: 0.42 };   // A' and B' while they are built: quiet, wide, flat
const KEPT = { gap: 22, w: 2, alpha: 0.18 };      // the kept set, on both panels
const f1 = (v) => (Math.round(v * 10) / 10).toString();
const AP = "A'", BP = "B'";

const DM_CSS = `
.dm-sym { font-family: 'Sim Math', var(--sim-font), sans-serif; font-weight: 800; }
.dm-cap { font-size: var(--sim-text-lg); white-space: nowrap; }
.dm-right-over { position: absolute; left: 0; top: 0; width: 0; height: 0; pointer-events: none; }
.dm-go { min-height: 44px; padding: 8px 18px; font: 800 var(--sim-text-md)/1.1 var(--sim-font); color: var(--sim-label);
  background: color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface)); cursor: pointer;
  border: calc(2px * var(--look-rim)) solid var(--sim-accent); border-radius: var(--look-pill);
  box-shadow: 0 calc(3px * var(--look-lip)) 0 color-mix(in oklab, var(--sim-accent) 62%, var(--sim-bg-deep)); }
.dm-go:active { transform: translateY(calc(2px * var(--look-lip))); }
.dm-go:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.dm-card { position: absolute; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: var(--sim-space-2); padding: var(--sim-space-3); text-align: center; color: var(--sim-label);
  background: var(--sim-bg-surface); border: calc(2.5px * var(--look-rim)) solid var(--sim-stroke); border-radius: var(--sim-radius-md);
  box-shadow: 0 calc(5px * var(--look-lip)) 0 var(--sim-stroke); }
.dm-card b { font-family: 'Sim Math', var(--sim-font-display, var(--sim-font)), sans-serif; font-size: 40px; line-height: 1.15; }
.dm-card i { font: 700 var(--sim-text-lg)/1 var(--sim-font); color: var(--sim-label-muted); }
.dm-card span { font-family: var(--sim-font-display, var(--sim-font)); font-size: 24px; font-weight: 600; }
.dm-card--fresh { animation: dm-arrive 0.42s var(--look-spring) both; }
.dm-fade { animation: dm-fade 0.5s ease both; animation-delay: var(--d, 0s); }
.dm-pop { transform-box: fill-box; transform-origin: center; animation: dm-pop 0.46s var(--look-spring) both; }
@keyframes dm-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes dm-pop { from { transform: scale(0.72); } to { transform: none; } }
@keyframes dm-arrive { from { transform: scale(0.9); opacity: 0; } to { transform: none; opacity: 1; } }
`;

/** The law's symbols are the same in both directions: the mask set of an expression on a spec. */
const maskList = (V, expr) => [...V.exprMask(expr)];

export class DeMorganBase extends SvgScene {
  static CONTROLS = [];
  static HEIGHT = 520;
  static PORTRAIT_HEIGHT = 670;
  static LAYOUT = 'fit';

  css() { return PHONE_TARGETS + VENN_CSS + DM_CSS; }
  stageHeight(st) { return st.portrait ? 2 * (CAP_H + 187) + 8 : CAP_H + 322; }

  configure() { return {}; }

  async setup() {
    this._c = this.configure();
    this.tl = tapLight({ label: 'Light a set on the figure', chips: this._c.tap, onChange: () => this.repaint() });
    this._slid = false;       // the right picture sits on the left one
    this._sliding = false;    // the slide is running now
    this._fresh = null;       // what arrives on this paint: 'stripes', 'hero', 'card'
    await super.setup();
    this.tl.mount(this.root, this);
    this.root.addEventListener('click', (e) => {
      const b = e.target.closest?.('[data-dm]');
      if (b && this.root.contains(b)) this.onAct(b.dataset.dm);
    });
    this.enter(this.stepIndex ?? 0);
    this.repaint();
  }

  destroy() { this.tl?.destroy(); super.destroy(); }

  beat() { return this._c.beats[this.stepIndex ?? 0] ?? this._c.beats[0]; }

  enter(step) {
    if (!this.tl || !this._c) return;
    const b = this._c.beats[step] ?? this._c.beats[0];
    this.tl.set({ lit: b.lit ?? null });
    const wasSlid = this._slid;
    this._sliding = false;
    this._slid = b.slide === 'done';
    this._fresh = b.right === 'stripes' ? 'stripes' : b.hero ? 'hero' : null;
    if (b.slide === 'done') {
      if (wasSlid) { this._fresh = null; return; }
      this.runSlide(false);
    }
  }

  // ---- actions ---------------------------------------------------------------------------------

  onAct(id) {
    if (id === 'slide' && !this._slid) { this.tl.reset(); this.runSlide(true); }
  }

  /** The right picture moves onto the left one. By the learner: the find. On arrival: just the motion. */
  runSlide(found) {
    this._slid = true;
    this._sliding = true;
    this._fresh = null;
    this.repaint();
    this.play(SLIDE_S);
    this.after(SLIDE_S, () => {
      this._sliding = false;
      this._fresh = 'card';
      this.repaint();
      if (found) {
        const L = this.lay(this.sv), a = L.left.anchor;
        this.celebrate(a.x, a.y);
      }
      this.after(0.5, () => { this._fresh = null; });
    });
  }

  // ---- layout ----------------------------------------------------------------------------------

  /** The two panels and their specs, rebuilt when the stage size changes. */
  lay(st) {
    const key = `${st.W}|${st.H}`;
    if (this._lk === key) return this._l;
    this._lk = key;
    const P = st.portrait, W = st.W, H = st.H;
    const pw = P ? W - 4 : (W - GAP) / 2, ph = P ? (H - 8) / 2 - CAP_H : H - CAP_H;
    const at = (x, y) => ({ x, y: y + CAP_H, w: pw, h: ph, rx: 18 });
    const boxL = at(2, 2), boxR = P ? at(2, 8 + CAP_H + ph) : at(2 + pw + GAP, 2);
    const mk = (box) => vennSpec({
      box, pad: 12, labelRoom: 0, overlap: 0.34, axis: 'x', labelGap: 18,
      rings: [{ id: 'A', label: 'A', labelDeg: P ? 180 : -128 }, { id: 'B', label: 'B', labelDeg: P ? 0 : -52 }],
    });
    const VL = mk(boxL), VR = mk(boxR);
    this._l = { left: { V: VL, box: boxL, anchor: { x: boxL.x + pw / 2, y: boxL.y + ph / 2 } }, right: { V: VR, box: boxR }, dx: boxL.x - boxR.x, dy: boxL.y - boxR.y };
    this._sk = null;
    return this._l;
  }

  /** label -> point, per panel, keyed on the chip set. */
  points(V, side) {
    const k = `${side}|${this._c.chipKey?.() ?? ''}|${this._lk}`;
    this._pts ??= new Map();
    if (this._pts.has(k)) return this._pts.get(k);
    const chips = typeof this._c.chips === 'function' ? this._c.chips() : this._c.chips, map = new Map();
    for (const [ms, labels] of Object.entries(chips)) {
      const mask = Number(ms), sl = V.slots(mask, labels.length, { r: (this._c.chipR ?? 16) + (this.sv?.portrait ? 0 : 3), gap: this._c.gap ?? 6 });
      labels.forEach((lb, i) => { if (sl[i]) map.set(String(lb), { x: sl[i].x, y: sl[i].y, r: sl.r, mask }); });
    }
    this._pts.set(k, map);
    return map;
  }

  // ---- what each panel shows -------------------------------------------------------------------

  /** What each side draws now: a lit chip wins; else the beat. */
  view() {
    const b = this.beat(), c = this.tl?.chip()?.id ?? null, T = this.tl?.lit() ?? [];
    const v = { left: b.left, right: b.right, keepHero: !!b.hero, chip: c };
    if (T.includes('left')) return { ...v, left: 'result', right: 'none', only: 'left', keepHero: false };
    if (T.includes('inner')) return { ...v, left: 'inner', right: 'none', only: 'left', keepHero: false };
    if (T.includes('ap')) return { ...v, left: 'none', right: 'ap', only: 'right', keepHero: false };
    if (T.includes('bp')) return { ...v, left: 'none', right: 'bp', only: 'right', keepHero: false };
    if (T.includes('right')) return { ...v, left: 'none', right: 'result', only: 'right', keepHero: true };
    return v;
  }

  markup(V, label, p, look) {
    const r = Math.max(13, p.r) * (look.k ?? 1);
    const edge = look.edge ?? regionColor(V, {}, p.mask) ?? 'var(--sim-stroke)';
    return cushionCircle(0, 0, r, 'var(--sim-bg-surface)', { lift: 2, gloss: false })
      + `<circle r="${f1(r - 1.5)}" fill="none" style="stroke:${edge}" stroke-width="3"/>`
      + `<text y="${f1(Math.max(15, r * 0.95) * 0.36)}" text-anchor="middle" style="fill:${look.ink ?? 'var(--sim-label)'};font-size:${Math.round(Math.max(15, r * 0.95))}px">${esc(String(label))}</text>`;
  }

  marks(V, side, on, hero) {
    let s = '';
    for (const [lb, p] of this.points(V, side)) {
      const isOn = on.has(p.mask), look = !on.size ? {} : isOn ? { k: hero ? 1.28 : 1 } : DIM_READ;
      const body = this.markup(V, lb, p, look);
      s += `<g transform="translate(${f1(p.x)} ${f1(p.y)})">${hero && isOn && this._fresh === 'hero' ? `<g class="dm-pop">${body}</g>` : body}</g>`;
    }
    return s;
  }

  tint(V, masks, tone, pct) {
    const d = V.regionPath(masks);
    return d ? `<path d="${d}" fill-rule="evenodd" style="fill:color-mix(in oklab, ${typeof tone === 'number' ? `var(--sim-series-${tone})` : `var(--sim-${tone})`} ${pct}%, transparent)"/>` : '';
  }

  /** One set of stripes on the masks given; opacity o. */
  stripes(V, side, id, masks, o = 1, cls = '') {
    const d = V.regionPath(masks);
    if (!d) return '';
    const tone = id === 'ap' ? 1 : 4, angle = id === 'ap' ? 45 : -45, pid = `dm-${side}-${id}-${Math.round(o * 100)}`;
    return `<g${cls ? ` class="${cls}"` : ''}${id === 'bp' && cls ? ' style="--d:0.55s"' : ''}>${hatchDefs(pid, tone, angle, HATCH)}`
      + `<path d="${d}" fill-rule="evenodd" style="fill:url(#${pid});opacity:${o}"/></g>`;
  }

  /** The shaded set, the same art on both panels so the match can be judged: one flat tint, two quiet lines. */
  keptArt(V, side, masks) {
    const d = V.regionPath(masks);
    if (!d) return '';
    const line = (a) => { const id = `dm-${side}-kept-${a}`; return hatchDefs(id, RESULT, a, KEPT) + `<path d="${d}" fill-rule="evenodd" style="fill:url(#${id})"/>`; };
    return this.tint(V, masks, RESULT, 26) + line(45) + line(-45);
  }

  panelBack(box, narr) {
    const a = narr ? ` data-narr="${narr}"` : '';
    return `<rect x="${f1(box.x)}" y="${f1(box.y + 5)}" width="${f1(box.w)}" height="${f1(box.h)}" rx="${box.rx}" style="fill:color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-deep))"/>`
      + `<rect x="${f1(box.x)}" y="${f1(box.y)}" width="${f1(box.w)}" height="${f1(box.h)}" rx="${box.rx}"${a} style="fill:var(--sim-bg-surface);stroke:var(--sim-stroke);stroke-width:2.5"/>`;
  }

  ringBase(V, on) {
    let s = '';
    for (const r of V.rings) {
      const t = r.id === 'A' ? 1 : 4;
      s += `<circle cx="${f1(r.cx)}" cy="${f1(r.cy)}" r="${f1(r.r)}" style="fill:color-mix(in oklab, var(--sim-series-${t}) ${on ? 5 : 12}%, transparent)"/>`;
    }
    return s;
  }

  /** The left panel's art: one tint with its outline. */
  leftArt(V, what) {
    const c = this._c, masks = what === 'inner' ? maskList(V, c.inner) : what === 'result' ? maskList(V, c.result) : [];
    const tone = what === 'inner' ? c.innerTone ?? 5 : RESULT;
    const art = !masks.length ? '' : what === 'result' ? this.keptArt(V, 'L', masks) : this.tint(V, masks, tone, 30);
    return { art, edge: masks.length ? groupEdgeSvg(V, { masks: new Set(masks), tone }) : '', on: new Set(masks) };
  }

  /** The right panel's art. stripes: A' then B'. result: the kept set as on the left panel, the rest faint, one outline. */
  rightArt(V, what, side, moving) {
    const c = this._c, R = maskList(V, c.result), Rs = new Set(R), ap = maskList(V, AP), bp = maskList(V, BP);
    const fade = this._fresh === 'stripes' ? 'dm-fade' : '';
    if (what === 'none') return { art: '', edge: '', on: new Set() };
    if (what === 'ap') return { art: this.tint(V, ap, 1, 10) + this.stripes(V, side, 'ap', ap), edge: groupEdgeSvg(V, { masks: new Set(ap), tone: 1 }), on: new Set(ap) };
    if (what === 'bp') return { art: this.tint(V, bp, 4, 10) + this.stripes(V, side, 'bp', bp), edge: groupEdgeSvg(V, { masks: new Set(bp), tone: 4 }), on: new Set(bp) };
    if (what === 'stripes') return { art: this.stripes(V, side, 'ap', ap, 1, fade) + this.stripes(V, side, 'bp', bp, 1, fade), edge: '', on: new Set() };
    // result
    if (moving) return { art: this.tint(V, R, RESULT, 12), edge: groupEdgeSvg(V, { masks: Rs, tone: RESULT }), on: Rs };   // it lands on the left picture's shading
    const outA = ap.filter((m) => !Rs.has(m)), outB = bp.filter((m) => !Rs.has(m));
    const art = this.keptArt(V, side, R) + this.stripes(V, side, 'ap', outA, 0.3) + this.stripes(V, side, 'bp', outB, 0.3);
    return { art, edge: groupEdgeSvg(V, { masks: Rs, tone: RESULT }), on: Rs };
  }

  // ---- paint -----------------------------------------------------------------------------------

  capChip(text, box, o = {}) {
    return chip(`<span class="dm-sym">${esc(text)}</span>`, box.x + box.w / 2, box.y - CAP_H / 2 + 1, { tone: 'plain', size: 'big', math: true, cls: 'dm-cap', ...o });
  }

  labels(V, on) {
    let s = chip('U', V.box.x + 20, V.box.y + 20, { tone: 'plain' });
    V.rings.forEach((r) => { s += chip(r.id, r.labelAt.x, r.labelAt.y, { tone: r.id === 'A' ? 1 : 4, math: true }); });
    return s;
  }

  paint(st) {
    const L = this.lay(st), b = this.beat(), v = this.view(), c = this._c;
    const VL = L.left.V, VR = L.right.V, slid = this._slid, sliding = this._sliding;
    const hero = v.keepHero && !sliding;
    // Once slid there is one picture: a lit chip draws on it, whichever side the chip belongs to.
    const onOne = slid && !sliding && v.only === 'right';
    const la = onOne ? this.rightArt(VL, v.right, 'L', true) : this.leftArt(VL, slid && !v.only ? 'result' : v.left);
    const lit = slid || v.left !== 'none' || v.right !== 'none';

    let svg = this.panelBack(L.left.box, 'left');
    if (!slid || sliding) svg += this.panelBack(L.right.box, 'right');
    svg += this.ringBase(VL, lit) + la.art + ringsSvg(VL, {}) + la.edge;
    svg += this.marks(VL, 'L', la.on, hero && (b.left === 'result' || v.only === 'left'));
    let over = this.capChip(b.capL?.(this) ?? c.law.left, L.left.box) + this.labels(VL);

    // The right picture has no opaque fill, so it can sit on the left one and hide nothing.
    const showRight = !slid || sliding || !v.only;
    const moving = slid;
    if (showRight) {
      const ra = this.rightArt(VR, slid ? 'result' : v.right, 'R', moving);
      const atRest = slid && !sliding;
      const tr = atRest ? `translate(${f1(L.dx)} ${f1(L.dy)})` : '';
      svg += `<g class="dm-slide"${tr ? ` transform="${tr}"` : ''}>${slid ? '' : this.ringBase(VR, lit)}${ra.art}${ringsSvg(VR, {})}${ra.edge}${this.marks(VR, 'R', ra.on, hero)}</g>`;
      if (!atRest) over += `<div class="dm-right-over">${this.labels(VR)}</div>`;   // landed, the left labels say the same
      if (!slid) over += this.capChip(b.capR?.(this) ?? c.law.right, L.right.box);
    }
    if (slid && !sliding) over += this.cardHtml(L);
    return { svg, over, head: this.headHtml(b), floor: st.H - 2 };
  }

  cardHtml(L) {
    const box = L.right.box, c = this._c;
    const style = `left:${f1(box.x)}px;top:${f1(box.y - CAP_H + 4)}px;width:${f1(box.w)}px;height:${f1(box.h + CAP_H - 4)}px`;
    return `<div class="dm-card${this._fresh === 'card' ? ' dm-card--fresh' : ''}" style="${style}"><b>${esc(c.law.left)}</b><i>=</i><b>${esc(c.law.right)}</b><span>${esc(c.law.list?.(this) ?? '')}</span></div>`;
  }

  headHtml(b) {
    let h = chip(this._slid ? 'They match' : b.title ?? '', 0, 0, { tone: 'plain', size: 'big', static: true });
    if (b.slide === 'button' && !this._slid) h += `<button type="button" class="dm-go" data-dm="slide">Slide together</button>`;
    h += this.extraHead(b);
    return h;
  }

  extraHead() { return ''; }

  animate(st, t) {
    if (!this._sliding) return;
    const L = this.lay(st), u = ease.smooth(Math.min(1, t / SLIDE_S));
    const x = L.dx * u, y = L.dy * u;
    this.root.querySelector('.dm-slide')?.setAttribute('transform', `translate(${f1(x)} ${f1(y)})`);
    const o = this.root.querySelector('.dm-right-over');
    if (o) o.style.transform = `translate(${f1(x)}px,${f1(y)}px)`;
  }

  testState() {
    const v = this.view();
    return { stage: this.stepIndex, slid: this._slid, left: v.left, right: v.right, chip: v.chip, result: [...maskList(this.lay(this.sv).left.V, this._c.result)].join(',') };
  }
}
