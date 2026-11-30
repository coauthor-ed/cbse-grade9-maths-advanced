/**
 * CastSample - the coordinate-geometry cast sample sheet (every CoordCast and kit plane part once; one beat).
 *   Plane 1, 0..10 by 0..6: the line through A(2, 2) and B(6, 4), the step triangle (run 4, rise 2), m = 2/4 = 1/2;
 *     the vertical line through (9, 0) and (9, 1) with "m undefined".
 *   Plane 2, -6..7 by -5..5: quadrant tint and I-IV, P(-2, 3) reflected in the x-axis, a translation 3 right 2 up
 *     from (1, -4), the line x/6 + y/3 = 1 with its angle theta and the triangle it cuts off (area 9).
 *   Working: 4 numbered lines with reasons and a check row with a tick.
 * Not linked to a slide. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { lineThroughSvg, lineSvg, mirrorSvg, translateSvg, angleArcSvg, cutTriangleSvg, quadrantsSvg } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, COORD_CAST_CSS, planeFor, plane, pointChip, stepTri, slopeReadout, workingLines, narr } from './CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }]];
const A = [2, 2], B = [6, 4];
const WORK = [
  { math: 'm = {y_2 - y_1/x_2 - x_1}', why: 'slope formula', narr: 'w1' },
  { math: 'm = {4 - 2/6 - 2}', why: 'put in A and B', narr: 'w2' },
  { math: 'm = {2/4}', why: 'subtract', narr: 'w3' },
  { math: 'm = {1/2}', why: 'divide by 2', narr: 'w4' },
];
const CHECK = { math: 'B: {1/2}(6) + 1 = 4', why: 'B is on the line', narr: 'check' };

export class CastSample extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 1280;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 1240;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 1: MAP };
  static ARIA_LABEL = 'Cast sample. A line through A(2, 2) and B(6, 4) with its step triangle, run 4 and rise 2, slope m = 2/4 = 1/2. A vertical line with slope undefined. Quadrants I to IV, P(-2, 3) reflected in the x-axis to (-2, -3), a translation 3 right and 2 up, the angle theta of a line and the triangle it cuts off with area 9. Four working lines and a check.';

  css() { return COORD_CAST_CSS; }

  stageHeight(st) { return this._lay(st).bottom; }

  _lay(st) {
    const P = st.portrait;
    const f1 = planeFor(st, [0, 10], [0, 6], { h: 400 });
    const ry = P ? f1.bottom + 46 : null;
    const top2 = f1.bottom + (P ? 96 : 20);
    const f2 = planeFor(st, [-6, 7], [-5, 5], { top: top2, h: top2 + 470, labelEvery: P ? 2 : undefined });
    const wy = f2.bottom + 24;
    return { f1, f2, wy, ry, bottom: wy + (P ? 430 : 350) };
  }

  paint(st) {
    const P = st.portrait, { f1, f2, wy, ry } = this._lay(st), T = f1.text;
    let svg = '';
    // Plane 1: a line, two points, the step triangle and its readout; a vertical line, undefined.
    svg += plane(f1);
    svg += narr('line', lineThroughSvg(f1, A, B, { tone: TONE.line1 }));
    const tri = stepTri(f1, A, B, { narr: { tri: 'tri', run: 'run', rise: 'rise' } });
    svg += tri.svg;
    const avoid = [{ P: A, Q: B }, ...tri.boxes];
    const pa = pointChip(f1, 'A', ...A, { narr: 'A', avoid });
    const pb = pointChip(f1, 'B', ...B, { narr: 'B', place: 'nw', avoid: [...avoid, pa.box] });
    svg += pa.svg + pb.svg;
    // Readouts: on the empty paper upper left (landscape); under the plane in a row (portrait).
    const rp = P ? { x: 16, y: ry } : f1.toPx(0.4, 5.1);
    svg += slopeReadout(rp.x, rp.y, 2, 4, { size: P ? 24 : 30, narr: 'm' }).svg;
    svg += narr('vert', lineThroughSvg(f1, [9, 0], [9, 1], { tone: TONE.line2 }));
    const vp = P ? { x: st.W - 16, y: ry } : f1.toPx(8.7, 1.2);
    svg += slopeReadout(vp.x, vp.y, 3, 0, { size: P ? 20 : 26, anchor: 'end', tone: TONE.line2, narr: 'mv' }).svg;

    // Plane 2: quadrants, a reflection, a translation, theta and the cut-off triangle.
    svg += plane(f2);
    svg += quadrantsSvg(f2, { tint: ['II', 'IV'], at: P ? { I: [5.5, 4.2], II: [-4.8, 4.2], III: [-4.8, -4.2], IV: [6, -4.3] } : { I: [5.2, 4], II: [-5, 4], III: [-5, -4], IV: [5.2, -4] }, narr: { I: 'q1', II: 'q2', III: 'q3', IV: 'q4' } });
    const L = { a: -1 / 2, b: 3 };
    svg += cutTriangleSvg(f2, L, { area: true, narr: 'cut', size: T.small });
    svg += narr('line2', lineSvg(f2, L.a, L.b, { tone: TONE.line1 }));
    svg += angleArcSvg(f2, L, { narr: 'theta' });
    svg += mirrorSvg(f2, 'x', [-2, 3], { size: T.small, narr: { mirror: 'mirror', P: 'P', image: 'P2', join: 'join' } });
    svg += translateSvg(f2, [1, -4], 3, 2, { names: ['Q', 'Q\u2032'], size: T.small, narr: { run: 'tRun', rise: 'tRise' } });

    // Working lines with a check row.
    svg += workingLines(16, wy, st.W - 32, WORK, { size: P ? 22 : 26, check: CHECK, narr: 'work' }).svg;
    return { svg };
  }

  testState() { return { slope: (B[1] - A[1]) / (B[0] - A[0]) }; }
}
