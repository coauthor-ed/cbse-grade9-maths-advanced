/**
 * MirrorTripleScene - blk-l03-s04 "Reflection in the origin" (3 beats). SvgScene + kit SimPlaneSvg (mirrorSvg,
 * reflectPoint) + shared/CoordCast; slot helpers copied from MirrorJumpScene. Plane -5..5 by -5..5 (equal units).
 *   b0 P(4, 3), the dashed join straight through O (O ringed, equal-distance ticks), the image (-4, -3); the slot
 *      chip "(-4, -3)" under the head "origin".
 *   b1 P draggable (lattice -5..5, arrow keys too). Its three images move with it, each computed by reflectPoint:
 *      in the x-axis (tone 1), the y-axis (tone 2), the origin (tone 4), each with a thin dashed join from P.
 *      The slot holds three live chips, one per mirror, each rimmed in its image's tone.
 *   b2 P back at (4, 3), fixed. Each chip gains its rule (the golden points): "change y", "change x", "change both"
 *      (computed: which signs differ from P's).
 * data-narr: ptP through imgO images golden. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { mirrorSvg, reflectPoint, textWidth, fmtCoord, planeHit, tickBoxes } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

// Slot helpers (the same in MirrorJumpScene.js).
const PRIME = String.fromCharCode(0x2032);
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const col = (t) => `var(--sim-series-${t})`;
const ink = (t) => `var(--sim-series-${t}-ink, var(--sim-series-${t}))`;
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';
const fmt = (v) => (typeof v === 'number' ? fmtCoord(v) : v);

/** The -5..5 plane every L03 mirror scene uses (portrait: y -6..6, so the plane fills the tall frame); tick numbers 24 / 22 design px. */
function mirrorFrame(st) {
  return planeFor(st, [-5, 5], st.portrait ? [-6, 6] : [-5, 5], { alignX: 0, labelEvery: 2, tick: { side: 24, phone: 22 } });
}

/** The slot beside (landscape) or under (portrait) the plane: { cx, cy, w, h, portrait }. */
function slotOf(st, f) {
  if (st.portrait) {
    const top = f.bottom, bot = CAST_SIZE.PORTRAIT_STAGE;
    return { cx: st.W / 2, cy: top + (bot - top) * 0.4, w: st.W - 16, h: bot - top, top, portrait: true };
  }
  const left = f.plot.x + f.plot.w + f.arrow + 30;
  return { cx: (left + st.W - 6) / 2, cy: f.plot.y + f.plot.h * 0.42, w: st.W - 6 - left, h: f.plot.h, left, portrait: false };
}

/** A pair chip "N(x, y)" on a card centred at (cx, cy): x in the x ink, y in the y ink. o = { lit, muted, narr, dim, cls, delay, rim }. */
function pairChip(cx, cy, name, x, y, size, o = {}) {
  const xs = fmt(x), ys = fmt(y), text = `${name}(${xs}, ${ys})`;
  const w = textWidth(text, size) * 0.92 + size * 0.9, h = size * 1.55;
  const L = o.muted ? 'var(--sim-label-muted)' : 'var(--sim-label)';
  const xi = o.muted ? L : ink(TONE.x), yi = o.muted ? L : ink(TONE.y);
  let svg = `<rect x="${n1(cx - w / 2)}" y="${n1(cy - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="14" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : (o.rim ?? 'var(--sim-stroke)')};stroke-width:${o.lit ? 4 : 2.5}"/>`;
  svg += `<text x="${n1(cx)}" y="${n1(cy + size * 0.35)}" text-anchor="middle" style="font-size:${size}px"><tspan style="fill:${L}">${name}(</tspan><tspan style="fill:${xi}">${xs}</tspan><tspan style="fill:${L}">, </tspan><tspan style="fill:${yi}">${ys}</tspan><tspan style="fill:${L}">)</tspan></text>`;
  return { svg: narr(o.narr, svg, { dim: o.dim, cls: o.cls, delay: o.delay }), w, h };
}

/** A small muted status line. */
function status(x, y, text, size, o = {}) {
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${o.anchor ?? 'middle'}" style="fill:${o.col ?? 'var(--sim-label-muted)'};font-size:${size}px;${HALO}">${text}</text>`;
}

/** An axis lit as a mirror alone (as kit mirrorSvg draws it: a soft wide band, then the line), tone 6. */
function mirrorLine(f, axis) {
  const a = axis === 'x' ? f.toPx(f.x0, 0) : f.toPx(0, f.y0), b = axis === 'x' ? f.toPx(f.x1, 0) : f.toPx(0, f.y1);
  const d = `M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}`, c = col(TONE.mirror);
  return `<path d="${d}" style="fill:none;stroke:${c};stroke-width:12;stroke-linecap:round;opacity:0.28"/>`
    + `<path d="${d}" style="fill:none;stroke:${c};stroke-width:4;stroke-linecap:round"/>`;
}

/** A number beside a join half (data point at), in a tone. */
function distLabel(f, at, text, tone, dx, dy, size) {
  const p = f.toPx(at[0], at[1]);
  return `<text x="${n1(p.x + dx)}" y="${n1(p.y + dy + size * 0.35)}" text-anchor="${dx > 0 ? 'start' : dx < 0 ? 'end' : 'middle'}" style="fill:${ink(tone)};font-size:${size}px;font-weight:800;${HALO}">${text}</text>`;
}

/** A rule card: a muted head line over a body line in a tone; centred at (cx, cy), width w. */
function ruleCard(cx, cy, w, head, body, tone, hs, bs, o = {}) {
  const h = hs + bs + 30;
  let svg = `<rect x="${n1(cx - w / 2)}" y="${n1(cy - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-stroke);stroke-width:2.5"/>`;
  svg += `<text x="${n1(cx)}" y="${n1(cy - h / 2 + 10 + hs * 0.85)}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:${hs}px">${head}</text>`;
  svg += `<text x="${n1(cx)}" y="${n1(cy + h / 2 - 12)}" text-anchor="middle" style="fill:${ink(tone)};font-size:${bs}px;font-weight:800">${body}</text>`;
  return narr(o.narr, svg, { cls: o.cls, delay: o.delay });
}

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const START = { x: 4, y: 3 };
const LIM = { min: { x: -5, y: -5 }, max: { x: 5, y: 5 } };
// The three mirrors: name, kit mirror, tone of the image.
const MIRRORS = [['x-axis', 'x', 1], ['y-axis', 'y', 2], ['origin', 'O', 4]];

/** The rule from the signs: which coordinates changed sign from P to its image. */
function ruleOf(P, Q) {
  const cx = Q.x !== P.x, cy = Q.y !== P.y;
  return cx && cy ? 'change both' : cx ? 'change x' : cy ? 'change y' : 'no change';
}

function dashJoin(f, A, B, tone) {
  const a = f.toPx(A.x, A.y), b = f.toPx(B.x, B.y);
  return `<path d="M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}" style="fill:none;stroke:${col(tone)};stroke-width:3;stroke-dasharray:9 7;stroke-linecap:round"/>`;
}

export class MirrorTripleScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static DRAGGABLE = true;
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper, x and y from -5 to 5. P(4, 3) and its image in the origin, (-4, -3): the dashed join goes from P straight through O and the same distance on the other side. Then P can be dragged, or moved with the arrow keys, and its three images move with it: in the x-axis, in the y-axis and in the origin, each with its coordinates. The rules: in the x-axis change the sign of y, in the y-axis change the sign of x, in the origin change both signs.';

  async setup() {
    this.pt = { ...START };
    this.grab = false;
    await super.setup();
    if (!this.root.hasAttribute('tabindex')) this.root.setAttribute('tabindex', '0');
    this._key = (e) => {
      if (this.view !== 1) return;
      const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!k) return;
      e.preventDefault();
      if (this.moveTo(this.pt.x + k[0], this.pt.y + k[1])) this.repaint();
    };
    this.root.addEventListener('keydown', this._key);
  }

  destroy() {
    this.root?.removeEventListener('keydown', this._key);
    super.destroy();
  }

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  enter() {
    this.grab = false;
    this.pt = { ...START };
  }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) { return mirrorFrame(st); }

  moveTo(x, y) {
    const nx = Math.max(LIM.min.x, Math.min(LIM.max.x, Math.round(x)));
    const ny = Math.max(LIM.min.y, Math.min(LIM.max.y, Math.round(y)));
    if (nx === this.pt.x && ny === this.pt.y) return false;
    this.pt = { x: nx, y: ny };
    return true;
  }

  pointerDown(p) {
    if (this.view !== 1 || !this._f) return false;
    const q = this._f.toPx(this.pt.x, this.pt.y);
    if (Math.hypot(q.x - p.x, q.y - p.y) > 36) return false;
    this.grab = true;
    this.repaint();
    return true;
  }

  pointerMove(p) {
    if (!this.grab || !this._f) return false;
    const h = planeHit(this._f, p, { snap: 1, ...LIM, slop: 80 });
    return h ? this.moveTo(h.x, h.y) : false;
  }

  pointerUp() {
    if (!this.grab) return;
    this.grab = false;
    this.repaint();
  }

  images() { return MIRRORS.map(([name, m, tone]) => ({ name, tone, q: reflectPoint(this.pt, m) })); }

  paint(st) {
    const v = this.view, f = this.frame(st), T = f.text, S = slotOf(st, f);
    this._f = f;
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const Pt = this.pt;
    // Joins cross the x-axis at x = P.x and the y-axis at y = P.y: those tick numbers step aside.
    let svg = plane(f, { hideNumbers: (w, axis) => (v >= 1 ? (axis === 'x' ? w === Pt.x : w === Pt.y) : false) });
    const ps = T.label;

    if (v === 0) {
      const q = reflectPoint(Pt, 'O');
      svg += narr(null, mirrorSvg(f, 'O', Pt, { tags: false, narr: { mirror: 'through', join: 'through' } }), pop(0.3));
      svg += pointChip(f, 'P', Pt.x, Pt.y, { narr: 'ptP', place: 'nw', r: 9 }).svg;
      svg += pointChip(f, '', q.x, q.y, { narr: 'imgO', place: 's', avoid: tickBoxes(f), r: 9, ...pop(0.6) }).svg;
      const cs = S.portrait ? 32 : 36;
      // Portrait: chip low in the slot and its line just above it, both clear of the -6 tick number.
      const cy = S.portrait ? S.top + S.h * 0.62 : S.cy, sy = S.portrait ? cy - cs * 0.78 - 8 : cy - cs * 1.15;
      svg += narr('imgO', status(S.cx, sy, 'in the origin', T.small)
        + pairChip(S.cx, cy, '', q.x, q.y, cs, { lit: true }).svg, pop(1.0));
      return { svg };
    }

    // b1 / b2: three images, each with a thin dashed join from P, and the slot's three chips.
    const imgs = this.images();
    let joins = '', dots = '';
    imgs.forEach(({ tone, q }) => {
      joins += dashJoin(f, Pt, q, tone);
      dots += pointChip(f, '', q.x, q.y, { tone, r: 9, coords: false }).svg;
    });
    svg += narr('images', joins + dots);
    const jl = imgs.filter(({ q }) => q.x !== Pt.x || q.y !== Pt.y).map(({ q }) => ({ P: Pt, Q: q }));
    svg += pointChip(f, 'P', Pt.x, Pt.y, { narr: 'ptP', avoid: [...jl, ...tickBoxes(f)], drag: v === 1, lit: this.grab, r: 10 }).svg;

    // The slot: one column per image (portrait: side by side; landscape: stacked rows).
    const cs = S.portrait ? 21 : 26, hs = S.portrait ? 19 : 21, gs = S.portrait ? 20 : 23;
    let chips = '', gold = '';
    imgs.forEach(({ name, tone, q }, i) => {
      let cx, cy;
      if (S.portrait) {
        const w = S.w / 3;
        cx = S.cx + (i - 1) * w; cy = S.top + hs + 8 + cs * 0.9;
      } else {
        const rh = (S.h - 20) / 3;
        cx = S.cx; cy = f.plot.y + rh * (i + 0.5) + hs * 0.5 + 6;
      }
      const head = status(cx, cy - cs * 0.78 - 8, name, hs, { col: ink(tone) });
      chips += head + pairChip(cx, cy, '', q.x, q.y, cs, { rim: col(tone) }).svg;
      if (v === 2) {
        const gy = S.portrait ? cy + cs * 0.78 + gs + 4 : cy + cs * 0.78 + gs + 2;
        gold += `<text x="${n1(cx)}" y="${n1(gy)}" text-anchor="middle" style="fill:var(--sim-accent);font-size:${gs}px;font-weight:800;${HALO}">${ruleOf(Pt, q)}</text>`;
      }
    });
    svg += narr('images', chips);
    if (v === 2) svg += narr('golden', gold, pop(0.4));
    else if (!S.portrait) svg += status(S.cx, f.plot.y + f.plot.h + 6, 'Drag P', T.small);
    else svg += status(S.cx, S.top + hs + 8 + cs * 1.68 + gs + 4, 'Drag P', T.small); // portrait: on the row b2's rules take
    return { svg };
  }

  testState() {
    const imgs = this.images();
    return { view: this.view, P: [this.pt.x, this.pt.y], images: imgs.map(({ name, q }) => [name, q.x, q.y]), rules: imgs.map(({ q }) => ruleOf(this.pt, q)) };
  }
}
