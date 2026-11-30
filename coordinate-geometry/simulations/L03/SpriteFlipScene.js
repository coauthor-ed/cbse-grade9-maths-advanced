/**
 * SpriteFlipScene - blk-l03-s01 "Why reflections matter" (3 beats). SvgScene + kit SimPlaneSvg + shared/CoordCast.
 * The coordinate plane -6..6 both ways (equal units). An arrow shape made of 7 lattice points in quadrant I,
 * pointing up and to the right (so a reflection shows: it turns to face the other way, or upside down).
 *   b0 the shape outline draws in, its 7 points dotted (shape). The chip: "7 points" / "quadrant I".
 *   b1 the y-axis lit as the mirror; a dashed join from each point across it; the copy in quadrant II, every
 *      x sign changed (flipX), drawn in the x tone. The chip: (x, y) -> (-x, y).
 *   b2 the x-axis lit; joins down; the copy in quadrant IV, every y sign changed (flipY), in the y tone; b1's copy
 *      dims. The chip: (x, y) -> (x, -y). Every copy point is computed from the shape's points.
 * data-narr: shape flipX flipY (rule chips: ruleX ruleY). Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { reflectPoint } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212', DOWN = '\u2193', TO = '\u2192';
const R = 6;
// The arrow: tail, shaft, barb, tip (5, 5), barb, shaft, tail. All in quadrant I.
const ARROW = [[1, 2], [3, 4], [2, 5], [5, 5], [5, 2], [4, 3], [2, 1]];
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const col = (t) => (typeof t === 'number' ? `var(--sim-series-${t})` : `var(--sim-${t})`);
const ink = (t) => (typeof t === 'number' ? `var(--sim-series-${t}-ink, var(--sim-series-${t}))` : `var(--sim-${t})`);
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:6;paint-order:stroke;stroke-linejoin:round';
const L = 'var(--sim-label)';
const quadOf = (x, y) => (x === 0 || y === 0 ? null : x > 0 ? (y > 0 ? 'I' : 'IV') : (y > 0 ? 'II' : 'III'));
const image = (m) => ARROW.map(([x, y]) => { const q = reflectPoint([x, y], m); return [q.x, q.y]; });

function txt(x, y, parts, size, anchor = 'middle') {
  const body = parts.map(([t, c, it]) => `<tspan style="fill:${c}${it ? ';font-style:italic' : ''}">${t}</tspan>`).join('');
  return `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}" style="font-size:${size}px;font-weight:700;${HALO}">${body}</text>`;
}

/** A shape: the polygon (soft fill, rim; o.draw: the rim draws in) and its points dotted. */
function shapeSvg(f, pts, tone, o = {}) {
  const px = pts.map(([x, y]) => f.toPx(x, y));
  const d = `M${px.map((p) => `${n1(p.x)} ${n1(p.y)}`).join('L')}Z`;
  const dr = o.draw != null;
  let svg = `<path d="${d}" style="fill:${col(tone)};opacity:0.2"/>`
    + `<path${dr ? ' class="cc-draw" pathLength="1"' : ''} d="${d}" style="fill:none;stroke:${col(tone)};stroke-width:4;stroke-linejoin:round${dr ? `;--d:${o.draw}s;--dur:0.8s` : ''}"/>`;
  let dots = '';
  for (const p of px) dots += `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="7" style="fill:${col(tone)};stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
  svg += dr ? `<g class="cc-pop" style="--d:${o.draw + 0.7}s">${dots}</g>` : dots;
  return svg;
}

/** Dashed joins from each point to its image (faint; o.draw: they draw in). */
function joinsSvg(f, from, to, tone, o = {}) {
  let d = '';
  from.forEach(([x, y], i) => { const a = f.toPx(x, y), b = f.toPx(to[i][0], to[i][1]); d += `M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}`; });
  const dr = o.draw != null;
  const path = `<path d="${d}" style="fill:none;stroke:${col(tone)};stroke-width:2.5;stroke-dasharray:7 7;opacity:0.7"/>`;
  return dr ? `<g class="cc-in" style="--d:${o.draw}s">${path}</g>` : path;
}

/** An axis lit as the mirror (tone 6, a soft band under a firm line). */
function mirrorAxis(f, axis) {
  const a = axis === 'y' ? f.toPx(0, f.y0) : f.toPx(f.x0, 0), b = axis === 'y' ? f.toPx(0, f.y1) : f.toPx(f.x1, 0);
  const c = col(TONE.mirror), d = `M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}`;
  return `<path d="${d}" style="fill:none;stroke:${c};stroke-width:12;stroke-linecap:round;opacity:0.28"/>`
    + `<path d="${d}" style="fill:none;stroke:${c};stroke-width:4;stroke-linecap:round"/>`;
}

export class SpriteFlipScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'The coordinate plane from -6 to 6 on both axes. An arrow shape made of 7 points in quadrant I points up and to the right. Changing the sign of every x-coordinate reflects each point in the y-axis: a copy in quadrant II points up and to the left. Changing the sign of every y-coordinate instead reflects each point in the x-axis: a copy in quadrant IV points down and to the right, upside down.';

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 2); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) {
    return planeFor(st, [-R, R], [-R, R], { tick: { side: 24, phone: 22 }, labelEvery: 2, alignX: 0 });
  }

  /** The chip slot: beside the plane (side panel) or under it (phone). */
  slot(st, f) {
    if (st.portrait) return { cx: st.W / 2, top: f.bottom, por: true };
    const left = f.plot.x + f.plot.w + f.arrow + 34;
    return { cx: (left + st.W) / 2, top: f.plot.y, por: false };
  }

  /** The rule chip: (x, y) -> the image, the changed sign in its role tone. */
  rule(s, axis, size) {
    const X = axis === 'y' ? [[MINUS, ink(TONE.x)], ['x', ink(TONE.x), 1]] : [['x', L, 1]];
    const Y = axis === 'x' ? [[MINUS, ink(TONE.y)], ['y', ink(TONE.y), 1]] : [['y', L, 1]];
    const from = [['(', L], ['x', L, 1], [', ', L], ['y', L, 1], [')', L]];
    const to = [['(', L], ...X, [', ', L], ...Y, [')', L]];
    if (s.por) return txt(s.cx, s.top + 44, [...from, ['  ' + TO + '  ', L], ...to], size);
    const y1 = s.top + 110;
    return txt(s.cx, y1, from, size) + txt(s.cx, y1 + size * 1.5, [[DOWN, 'var(--sim-label-muted)']], size)
      + txt(s.cx, y1 + size * 3, to, size);
  }

  paint(st) {
    const v = this.view, f = this.frame(st), por = st.portrait;
    const fresh = this.arrivalStep() === v;
    const s = this.slot(st, f);
    // Tick numbers a copy covers are cleared (II covers y 2, 4 left of the axis; IV covers x 2, 4 under it).
    const hide = { x: v === 2 ? [2, 4] : [], y: v >= 1 ? [2, 4] : [] };
    let svg = plane(f, { hideNumbers: hide });

    if (v >= 1) svg += mirrorAxis(f, v === 1 ? 'y' : 'x');
    const imgX = image('y'), imgY = image('x');
    // b1: the copy across the y-axis (x signs changed). Dims in b2.
    if (v >= 1) {
      const dr = fresh && v === 1;
      const body = (v === 1 ? joinsSvg(f, ARROW, imgX, TONE.x, { draw: dr ? 0.2 : undefined }) : '')
        + shapeSvg(f, imgX, TONE.x, { draw: dr ? 0.8 : undefined });
      svg += narr('flipX', body, { dim: v === 2 });
    }
    if (v === 2) {
      const body = joinsSvg(f, ARROW, imgY, TONE.y, { draw: fresh ? 0.2 : undefined })
        + shapeSvg(f, imgY, TONE.y, { draw: fresh ? 0.8 : undefined });
      svg += narr('flipY', body);
    }
    svg += narr('shape', shapeSvg(f, ARROW, TONE.point, { draw: fresh && v === 0 ? 0.2 : undefined }));

    // The chip.
    const pop = fresh ? { cls: 'cc-pop', delay: v === 0 ? 1.2 : 1.6 } : {};
    if (v === 0) {
      const q = quadOf(...ARROW[0]);
      const big = por ? 30 : 38, small = por ? 24 : 28;
      const chip = por
        ? txt(s.cx, s.top + 44, [[`${ARROW.length} points`, 'var(--sim-accent)'], ['  in quadrant ' + q, L]], small)
        : txt(s.cx, s.top + 130, [[`${ARROW.length} points`, 'var(--sim-accent)']], big) + txt(s.cx, s.top + 130 + big * 1.4, [['quadrant ' + q, L]], small);
      svg += narr('count', chip, pop);
    } else {
      svg += narr(v === 1 ? 'ruleX' : 'ruleY', this.rule(s, v === 1 ? 'y' : 'x', por ? 28 : 34), pop);
    }
    return { svg };
  }

  testState() {
    return { view: this.view, shape: ARROW, flipX: image('y'), flipY: image('x'), quadrants: [quadOf(...ARROW[0]), quadOf(...image('y')[0]), quadOf(...image('x')[0])] };
  }
}
