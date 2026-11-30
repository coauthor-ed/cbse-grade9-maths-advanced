/**
 * MirrorJumpSceneExample - blk-l03-s05 "Two reflections in a row: worked" (3 beats). SvgScene + kit SimPlaneSvg
 * (mirrorSvg, reflectPoint, quadrantsSvg) + shared/CoordCast; slot helpers copied from MirrorJumpScene. Standalone.
 * Plane -5..5 by -5..5. The working lives in the slide text; the board shows the picture and ONE chip that ticks.
 *   b0 P(-4, 2) in quadrant II (numeral II lit); the chip shows "P(-4, 2)", the point is tagged "P".
 *   b1 Step 1: the y-axis lit, P to P'(4, 2) (reflectPoint 'y'); step 2: the x-axis lit, P' to P''(4, -2)
 *      (reflectPoint 'x'). The chip ticks "P'(4, 2)" then "P''(4, -2)". Numerals I and IV lit.
 *   b2 The check: the straight dashed join P - O - P'' (O ringed; it is P's image in the origin, computed), with a
 *      tick chip "(-, +) to (+, -)" (signs from the points). The two steps stay, dimmed.
 * data-narr: ptP step1 step2 check. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { mirrorSvg, reflectPoint, textWidth, fmtCoord, quadrantsSvg } from 'simulations/base/kit/SimPlaneSvg.js';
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
const P = { x: -4, y: 2 };
const P1 = reflectPoint(P, 'y'), P2 = reflectPoint(P1, 'x');
const MINUS = String.fromCharCode(0x2212);
const sign = (v) => (v < 0 ? MINUS : '+');
const quadOf = (q) => (q.x > 0 ? (q.y > 0 ? 'I' : 'IV') : (q.y > 0 ? 'II' : 'III'));
const SIGNS = `(${sign(P.x)}, ${sign(P.y)}) to (${sign(P2.x)}, ${sign(P2.y)})`;
const THROUGH_O = reflectPoint(P, 'O');

const TICK = (x, y, r) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" style="fill:var(--sim-good)"/>`
  + `<path d="M${n1(x - r * 0.45)} ${n1(y + r * 0.02)}L${n1(x - r * 0.1)} ${n1(y + r * 0.38)}L${n1(x + r * 0.5)} ${n1(y - r * 0.36)}" style="fill:none;stroke:var(--sim-bg-surface);stroke-width:${n1(r * 0.28)};stroke-linecap:round;stroke-linejoin:round"/>`;

export class MirrorJumpSceneExample extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph paper, x and y from -5 to 5. P(-4, 2) in quadrant II. Reflected in the y-axis it goes to P\'(4, 2) in quadrant I; reflected again in the x-axis it goes to P\'\'(4, -2) in quadrant IV. The straight dashed line from P to P\'\' passes through O: the two reflections together do the same as one reflection in the origin.';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) { return mirrorFrame(st); }

  paint(st) {
    const v = this.view, f = this.frame(st), T = f.text, S = slotOf(st, f);
    const fresh = this.arrivalStep() === v;
    const pop = (d) => (fresh ? { cls: 'cc-pop', delay: d } : {});
    // The joins cross the y-axis at y = 2 and the x-axis at x = 4 (and the b2 check line passes over x = 2): those tick numbers step aside.
    const onCheck = (w) => { const y = (P.y / P.x) * w; return y <= 0 && y > -1.3; };
    let svg = plane(f, { hideNumbers: v === 0 ? undefined : (w, axis) => (axis === 'x' ? w === P1.x || (v === 2 && onCheck(w)) : w === P.y) });
    const lit = v === 0 ? [quadOf(P)] : v === 1 ? [quadOf(P1), quadOf(P2)] : [quadOf(P), quadOf(P2)];
    svg += quadrantsSvg(f, { tint: false, lit, size: S.portrait ? 30 : 36, at: { I: [2, 4], II: [-2, 4], III: [-2, -4], IV: [2, -4] } });

    const cs = S.portrait ? 30 : 34, P1n = 'P' + PRIME, P2n = 'P' + PRIME + PRIME;
    if (v === 0) {
      svg += pointChip(f, 'P', P.x, P.y, { narr: 'ptP', coords: false, place: 'n', r: 10, lit: true }).svg;
      svg += pairChip(S.cx, S.cy, 'P', P.x, P.y, cs, { narr: 'ptP', lit: true }).svg;
      svg += status(S.cx, S.cy + cs * (S.portrait ? 1.35 : 1.6), `in quadrant ${quadOf(P)}`, T.small);
      return { svg };
    }

    // The two steps (b1 lit, b2 dimmed behind the check).
    const dim = v === 2;
    const s1 = narr('step1', mirrorLine(f, 'y') + mirrorSvg(f, 'y', P, { tags: false, mirror: false })
      + pointChip(f, P1n, P1.x, P1.y, { coords: false, place: 'n', r: 9 }).svg, { dim, ...pop(0.3) });
    const s2 = narr('step2', mirrorLine(f, 'x') + mirrorSvg(f, 'x', P1, { tags: false, mirror: false })
      + pointChip(f, P2n, P2.x, P2.y, { coords: false, place: 'e', r: 9 }).svg, { dim, ...pop(2.4) });
    svg += s1 + s2;

    // The one chip: two cards that tick in turn (b1), or the check with a tick (b2).
    if (v === 1) {
      const a = pairChip(0, 0, P1n, P1.x, P1.y, cs), b = pairChip(0, 0, P2n, P2.x, P2.y, cs);
      let ax, ay, bx, by;
      if (S.portrait) {
        const gap = 12, W = a.w + b.w + gap;
        ax = S.cx - W / 2 + a.w / 2; bx = S.cx + W / 2 - b.w / 2; ay = by = S.cy;
      } else {
        ax = bx = S.cx; ay = S.cy - cs; by = S.cy + cs * 1.1;
      }
      svg += pairChip(ax, ay, P1n, P1.x, P1.y, cs, { narr: 'step1', ...pop(1.0) }).svg;
      svg += pairChip(bx, by, P2n, P2.x, P2.y, cs, { narr: 'step2', lit: true, ...pop(3.1) }).svg;
      svg += pointChip(f, 'P', P.x, P.y, { narr: 'ptP', coords: false, place: 'n', r: 9 }).svg;
      return { svg };
    }

    // b2: P -> O -> P'' is one straight dashed line (P'' is P's image in the origin).
    const same = THROUGH_O.x === P2.x && THROUGH_O.y === P2.y;
    svg += narr('check', mirrorSvg(f, 'O', P, { tags: false }), pop(0.3));
    svg += pointChip(f, 'P', P.x, P.y, { narr: 'ptP', coords: false, place: 'n', r: 9 }).svg;
    svg += pointChip(f, P2n, P2.x, P2.y, { coords: false, place: 'e', r: 9 }).svg;
    if (same) {
      let size = cs - 2;
      while (size > 22 && textWidth(SIGNS, size) * 0.92 + size * 2.3 + 14 > S.w - 8) size -= 1;
      const tw = textWidth(SIGNS, size) * 0.92, r = size * 0.45, W = tw + r * 2 + 14 + size * 0.9, H = size * 1.6;
      const x0 = S.cx - W / 2;
      let c = `<rect x="${n1(x0)}" y="${n1(S.cy - H / 2)}" width="${n1(W)}" height="${n1(H)}" rx="14" style="fill:var(--sim-bg-surface);stroke:var(--sim-accent);stroke-width:4"/>`;
      c += TICK(x0 + size * 0.45 + r, S.cy, r);
      c += `<text x="${n1(x0 + size * 0.45 + r * 2 + 12)}" y="${n1(S.cy + size * 0.35)}" style="fill:var(--sim-good);font-size:${size}px;font-weight:800">${SIGNS}</text>`;
      svg += narr('check', c, pop(1.2));
      svg += status(S.cx, S.cy + cs * (S.portrait ? 1.35 : 1.6), 'through O', T.small);
    }
    return { svg };
  }

  testState() {
    return { view: this.view, P: [P.x, P.y], P1: [P1.x, P1.y], P2: [P2.x, P2.y], originImage: [THROUGH_O.x, THROUGH_O.y], signs: SIGNS };
  }
}
