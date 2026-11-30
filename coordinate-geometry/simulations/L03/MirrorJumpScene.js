/**
 * MirrorJumpScene - blk-l03-s02 predict (host role "setup") AND blk-l03-s03 "Reflection in an axis" (3 beats).
 * SvgScene + kit SimPlaneSvg (mirrorSvg) + shared/CoordCast. Plane -5..5 by -5..5 (equal units).
 *   setup  The x-axis lit as the mirror, P(4, 3) tagged; the slot shows "P'(?, ?)". No image, no join, no hint.
 *   b0 The x-axis mirror, P(4, 3) and its image P'(4, -3) (computed by reflectPoint), the dashed join with the
 *      equal-distance ticks and the right-angle mark; "3" above and "3" below the mirror in the y tone (|y| of P).
 *   b1 The y-axis is the mirror: the image (-4, 3), the join across, "4" and "4" in the x tone. b0's pair dims.
 *   b2 Both pairs, both joins with their right-angle marks; two rule cards: x-axis "y changes sign", y-axis
 *      "x changes sign".
 * Landscape: the plane fills the stage height on the left, the slot (chip / cards) on the right. Portrait: the plane
 * on top, the slot under it. The slot helpers are copied into MirrorTripleScene and MirrorJumpScene-example.
 * data-narr: mirror ptP imgX joinX mirrorY imgY joinY joins rules. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { mirrorSvg, reflectPoint, textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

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
const P = [4, 3];
const IX = reflectPoint({ x: P[0], y: P[1] }, 'x'), IY = reflectPoint({ x: P[0], y: P[1] }, 'y');

export class MirrorJumpScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper, x and y from -5 to 5, with the point P(4, 3). An axis is used as a mirror. The image of P is as far behind the mirror as P is in front of it, along a dashed join that crosses the mirror at a right angle. With the x-axis as the mirror the y-coordinate changes sign; with the y-axis as the mirror the x-coordinate changes sign.';

  // The predict slide mounts this scene with host role "setup": P and the mirror only.
  get isSetup() {
    const cfg = this.config || {};
    return (this.hostRole ?? cfg.role ?? cfg.simulationRole) === 'setup';
  }

  css() { return COORD_CAST_CSS; }

  get view() { return this.isSetup ? -1 : Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) { return mirrorFrame(st); }

  paint(st) {
    const v = this.view, f = this.frame(st), T = f.text, S = slotOf(st, f);
    const fresh = v >= 0 && this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    const ds = T.label + 2;
    // The vertical join at x = 4 crosses the tick number 4: hide it (the "3" labels carry the distances).
    let svg = plane(f, { hideNumbers: { x: [P[0]] } });

    const xPair = (o) => {
      const m = mirrorSvg(f, 'x', P, { tags: false, mirror: o.mirror !== false, narr: { mirror: o.mid, join: o.jid } });
      const lab = distLabel(f, [P[0], P[1] / 2], fmtCoord(Math.abs(P[1])), TONE.y, 22, 0, ds)
        + distLabel(f, [IX.x, IX.y / 2], fmtCoord(Math.abs(IX.y)), TONE.y, 22, 0, ds);
      return narr(null, m + narr(o.jid, lab), { dim: o.dim, ...(o.anim ?? {}) });
    };
    const yPair = (o) => {
      const m = mirrorSvg(f, 'y', P, { tags: false, mirror: o.mirror !== false, narr: { mirror: o.mid, join: o.jid } });
      const lab = distLabel(f, [P[0] / 2, P[1]], fmtCoord(Math.abs(P[0])), TONE.x, 0, -28, ds)
        + distLabel(f, [IY.x / 2, IY.y], fmtCoord(Math.abs(IY.x)), TONE.x, 0, -28, ds);
      return narr(null, m + narr(o.jid, lab), { dim: o.dim, ...(o.anim ?? {}) });
    };

    const cs = S.portrait ? 32 : 36, ss = T.small;
    if (v === -1) {
      // Setup: the mirror and P only; the slot asks for the image.
      svg += narr('mirror', mirrorLine(f, 'x'));
      svg += pointChip(f, 'P', ...P, { narr: 'ptP', place: 'nw', r: 9 }).svg;
      svg += pairChip(S.cx, S.cy, 'P' + PRIME, '?', '?', cs, { muted: true }).svg;
      svg += status(S.cx, S.cy + cs * (S.portrait ? 1.35 : 1.7), 'mirror: the x-axis', ss);
      return { svg };
    }
    if (v === 0) {
      svg += xPair({ mid: 'mirror', jid: 'joinX', anim: pop(0.3) });
      svg += pointChip(f, 'P', ...P, { narr: 'ptP', place: 'nw', r: 9 }).svg;
      svg += pointChip(f, 'P' + PRIME, IX.x, IX.y, { narr: 'imgX', place: 'sw', r: 9, ...pop(0.5) }).svg;
      svg += pairChip(S.cx, S.cy, 'P' + PRIME, IX.x, IX.y, cs, { narr: 'imgX', lit: true, ...pop(1.0) }).svg;
      svg += status(S.cx, S.cy + cs * (S.portrait ? 1.35 : 1.7), 'mirror: the x-axis', ss);
    } else if (v === 1) {
      svg += xPair({ mid: null, jid: null, dim: true, mirror: false });
      svg += pointChip(f, 'P' + PRIME, IX.x, IX.y, { coords: false, place: 'sw', r: 8, dim: true }).svg;
      svg += yPair({ mid: 'mirrorY', jid: 'joinY', anim: pop(0.3) });
      svg += pointChip(f, 'P', ...P, { narr: 'ptP', place: 'n', r: 9 }).svg;
      svg += pointChip(f, '', IY.x, IY.y, { narr: 'imgY', place: 'n', r: 9, ...pop(0.5) }).svg;
      svg += pairChip(S.cx, S.cy, '', IY.x, IY.y, cs, { narr: 'imgY', lit: true, ...pop(1.0) }).svg;
      svg += status(S.cx, S.cy + cs * (S.portrait ? 1.35 : 1.7), 'mirror: the y-axis', ss);
    } else {
      svg += xPair({ mid: 'mirror', jid: 'joins' });
      svg += yPair({ mid: 'mirrorY', jid: 'joins' });
      svg += pointChip(f, 'P', ...P, { narr: 'ptP', place: 'n', r: 9 }).svg;
      svg += pointChip(f, 'P' + PRIME, IX.x, IX.y, { narr: 'imgX', place: 'sw', r: 9 }).svg;
      svg += pointChip(f, '', IY.x, IY.y, { narr: 'imgY', place: 'n', r: 9 }).svg;
      // The two rules, computed from which coordinate changed sign.
      const ruleX = IX.y === -P[1] ? 'y changes sign' : '', ruleY = IY.x === -P[0] ? 'x changes sign' : '';
      const hs = S.portrait ? 19 : 22, bs = S.portrait ? 21 : 26;
      let cards;
      if (S.portrait) {
        const w = (S.w - 12) / 2;
        cards = ruleCard(S.cx - w / 2 - 6, S.cy, w, 'x-axis mirror', ruleX, TONE.y, hs, bs, pop(0.4))
          + ruleCard(S.cx + w / 2 + 6, S.cy, w, 'y-axis mirror', ruleY, TONE.x, hs, bs, pop(0.8));
      } else {
        const w = Math.min(S.w, 240), gap = hs + bs + 50;
        cards = ruleCard(S.cx, S.cy - gap / 2, w, 'x-axis mirror', ruleX, TONE.y, hs, bs, pop(0.4))
          + ruleCard(S.cx, S.cy + gap / 2, w, 'y-axis mirror', ruleY, TONE.x, hs, bs, pop(0.8));
      }
      svg += narr('rules', cards);
    }
    return { svg };
  }

  testState() {
    return { view: this.view, setup: this.isSetup, P, imgX: [IX.x, IX.y], imgY: [IY.x, IY.y], distX: [Math.abs(P[1]), Math.abs(IX.y)], distY: [Math.abs(P[0]), Math.abs(IY.x)] };
  }
}
