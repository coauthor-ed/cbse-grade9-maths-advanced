/**
 * RelCast - the course cast for relations-and-functions (SVG for an SvgScene). Doc: RelCast.md (read that, not this).
 * Course look and defaults only, over the kit: kit/SimMapSvg.js (arrow diagrams, rosters), kit/SimPlaneSvg.js
 * (the plane, curves, projections, vertical lines), kit/SimPlaneCast.js (planeFor, workingLines, narr).
 * Colours are tokens only. ASCII only.
 */
import { mapLayout, mapSvg, braceSvg, rosterSvg, setRosterSvg, SIM_MAP_CSS } from 'simulations/base/kit/SimMapSvg.js';
import {
  planeSvg, textWidth, curveSvg, endDotSvg, stepsSvg, projectSvg, projectBandSvg, vlineSvg, sweepSvg, shiftSvg,
} from 'simulations/base/kit/SimPlaneSvg.js';
import { planeFor as kitPlaneFor, workingLines, narr, DIM } from 'simulations/base/kit/SimPlaneCast.js';

export { narr, DIM };

/** Tones: set A 1, set B 2 (a relation on A: both 1), arrows accent, rings accent / warning; plane series. */
export const TONE = {
  A: 1, B: 2, arrow: 'accent', ring: 'accent', warn: 'warning', range: 'accent', domain: 'accent', codomain: 'label-muted',
  graph: 1, graph2: 2, projX: 5, projY: 3, vline: 'accent', shiftArrow: 'label-muted',
};
/** Design text px per layout: side panel (680 frame shown at about 0.53) and phone (about 0.72): all >= 14 px rendered. */
export const TEXT = {
  side: { el: 36, label: 28, tag: 28, tick: 27, small: 27, work: 28, why: 27 },
  phone: { el: 30, label: 22, tag: 22, tick: 20, small: 20, work: 22, why: 20 },
};
/** Frame presets (statics) and the svg stage inside each (the host adds 24). */
export const FRAME = {
  side: { WIDTH: 680, HEIGHT: 420, STAGE: 396 },
  phone: { PORTRAIT_WIDTH: 380, PORTRAIT_HEIGHT: 520, STAGE: 496 },
  stacked: { PORTRAIT_WIDTH: 380, PORTRAIT_HEIGHT: 640, STAGE: 616 },
};
/** Seconds: one arrow, one projection drop, a sweep step, a shift, a working row. */
export const MOTION = { arrow: 0.5, project: 0.5, sweepEach: 0.14, shift: 0.9, write: 0.6 };
export const REL_CAST_CSS = SIM_MAP_CSS;

/** The text row for this layout. */
export const textOf = (st) => (st.portrait ? TEXT.phone : TEXT.side);
/** stageHeight for the presets: kind 'stacked' (portrait only) or default. */
export function stageFor(st, kind) { return st.portrait ? (kind === 'stacked' ? FRAME.stacked.STAGE : FRAME.phone.STAGE) : FRAME.side.STAGE; }
/** True on the paint that is part of the step's arrival: pass draw delays only then. */
export const arriving = (scene, step) => scene.arrivalStep() === step;

/**
 * An arrow diagram with course defaults. o = SimMapSvg mapLayout + mapSvg options + { box, kind, tagSize,
 * braces: [{ side, members, label, tone, lane, whole, ring, narr, draw }] }. Room outside the ovals is reserved
 * for element tags and braces automatically. Returns { L, svg }.
 */
export function mapFor(st, A, B, pairs, o = {}) {
  const T = textOf(st), size = o.size ?? T.el, tagS = o.tagSize ?? T.tag;
  const box = o.box ?? { x: 0, y: 0, w: st.W, h: stageFor(st, o.kind) };
  const room = { a: 0, b: 0 };
  for (const t of o.tags ?? []) {
    const side = String(t.at).startsWith('a-') ? 'a' : String(t.at).startsWith('b-') ? 'b' : null;
    if (side && t.place !== 'above' && t.place !== 'below') room[side] = Math.max(room[side], textWidth(t.text, t.size ?? tagS) + size * 0.5);
  }
  for (const b of o.braces ?? []) if (!b.whole) room[b.side] = Math.max(room[b.side], (b.ring ? size * 0.3 : size * (0.9 + (b.lane ?? 0) * 3.4)) + textWidth(b.label ?? '', tagS) + size * 0.3);
  const L = mapLayout(A, B, { box, size, onA: o.onA, names: o.names, toneA: TONE.A, toneB: TONE.B, outerA: o.outerA ?? room.a, outerB: o.outerB ?? room.b, pitch: o.pitch });
  const tags = (o.tags ?? []).map((t) => ({ size: tagS, ...t }));
  let svg = mapSvg(L, pairs, { ...o, tags });
  for (const b of o.braces ?? []) svg += braceSvg(L, b.side, b.members, b.label, { tone: b.tone ?? (b.whole ? TONE.codomain : TONE.range), size: tagS, ...b });
  return { L, svg };
}

/** A roster row "R = {(1, p), ...}" (kit rosterSvg) at the layout's tag size. */
export function rosterFor(st, pairs, o = {}) { return rosterSvg(pairs, { size: textOf(st).tag, w: st.W - (o.x ?? 0) * 2, ...o }); }
/** "{1, 2, 5}" or "range = {1, 2, 5}" (kit setRosterSvg). */
export function setFor(st, name, items, o = {}) { return setRosterSvg(name, items, { size: textOf(st).tag, ...o }); }

/** The plane preset (kit SimPlaneCast planeFor with this course's TEXT and stage). */
export function planeFor(st, xr, yr, o = {}) { return kitPlaneFor(st, xr, yr, { text: TEXT, stage: FRAME.side.STAGE, ...o }); }
/** Graph paper, axes, x / y / O, tick numbers (positive-only arrows when the range starts at 0). */
export function plane(f, o = {}) { return planeSvg(f, { arrows: f.x0 >= 0 && f.y0 >= 0 ? 'positive' : 'both', ...o }); }

/** A function graph y = fn(x): tone 1, width 5, arrows at the ends that go on. */
export const graph = (f, fn, o = {}) => curveSvg(f, fn, { tone: TONE.graph, ends: 'both', ...o });
export const endDot = (f, x, y, o = {}) => endDotSvg(f, x, y, { tone: TONE.graph, r: 8, ...o });
export const steps = (f, o = {}) => stepsSvg(f, { tone: TONE.graph, r: 8, ...o });
/** Projection drop: to the x-axis in tone 5, to the y-axis in tone 3. */
export const project = (f, P, axis = 'x', o = {}) => projectSvg(f, P, { axis, tone: axis === 'x' ? TONE.projX : TONE.projY, dur: MOTION.project, ...o });
export const band = (f, range, axis = 'x', o = {}) => projectBandSvg(f, range, axis, { tone: axis === 'x' ? TONE.projX : TONE.projY, size: f.text?.small, ...o });
export const vline = (f, k, o = {}) => vlineSvg(f, k, { tone: TONE.vline, size: f.text?.small, ...o });
export const sweep = (f, ks, o = {}) => sweepSvg(f, ks, { tone: TONE.vline, size: f.text?.small, each: MOTION.sweepEach, ...o });
export const shift = (f, fn, dx, dy, o = {}) => shiftSvg(f, fn, dx, dy, { tone: TONE.graph, ends: 'both', arrowTone: TONE.shiftArrow, dur: MOTION.shift, ...o });

/** Working lines at the layout's size (kit workingLines: numbered, a reason each, a check row with a tick). */
export function work(st, x, y, w, lines, o = {}) {
  const T = textOf(st);
  return workingLines(x, y, w, lines, { size: T.work, whyMin: T.why, ...o });
}
