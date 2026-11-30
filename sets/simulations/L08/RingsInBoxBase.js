/**
 * RingsInBoxBase - shared pieces of the L08 class-ring scenes of courses/sets
 * (NestedRingsScene-subset, -emptiest): the five students, the two rings and a reading sheet.
 * Book 1.7: Y = all the students in your class, X = the students of your class within 5 km of school.
 * Helpers only. Ring X is drawn off centre, so that the part of Y outside X has room for two names.
 */
import { vennSpec } from 'simulations/base/kit/SimVenn.js';

export const IN = '\u2208', SUB = '\u2286', PSUB = '\u2282', EMPTY = '\u2205', CUP = '\u222a', CAP = '\u2229';
/** "not a subset": 'Sim Math' has no negated forms, so the sign wears the kit's stroke (TAP_LIGHT_CSS). */
export const NOT_SUB = `<span class="tl-not">${SUB}</span>`;

export const STUDENTS = [
  { id: 'tara', name: 'Tara', km: 2, inX: true },
  { id: 'meera', name: 'Meera', km: 1, inX: true },
  { id: 'isha', name: 'Isha', km: 3, inX: true },
  { id: 'rohan', name: 'Rohan', km: 7, inX: false },
  { id: 'kabir', name: 'Kabir', km: 9, inX: false },
];

export const RB_CSS = `
.rb-read { position: absolute; left: 50%; transform: translateX(-50%); width: max-content; max-width: 96%; box-sizing: border-box; text-align: center;
  font: 700 var(--sim-text-xl)/1.15 'Sim Math', var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.sim-dom-root--portrait .rb-read { font-size: var(--sim-text-lg); }
.rb-head { font-family: 'Sim Math', var(--sim-font-display, var(--sim-font)); }
.rb-pop { animation: sv-pop 0.42s var(--look-spring) both; }
@media (prefers-reduced-motion: reduce) { .rb-pop { animation: none; } }
`;

/** The two nested rings for a figure figH tall. labels: { X, Y }. */
export function classVenn(st, figH, labels) {
  const R = Math.min(st.W * 0.47, (figH - 26) / 2), cx = st.W / 2, cy = R + 18, r = R * 0.56, xc = cx - R * 0.38;
  const V = vennSpec({
    box: { x: 0, y: 0, w: st.W, h: figH },
    rings: [{ id: 'X', label: labels.X, cx: xc, cy, r, labelDeg: -90 }, { id: 'Y', label: labels.Y, cx, cy, r: R, labelDeg: -90 }],
  });
  V.rings[0].labelAt = { x: xc, y: cy - r };
  V.rings[1].labelAt = { x: cx, y: cy - R };
  return { V, inner: { x: xc, y: cy, r }, band: { x: xc + r + (R * 0.82) / 2, y: cy } };
}

/** A lit region: a stronger tint of the ring's tone, not a flood. */
export const litPath = (d, n) => `<path d="${d}" style="fill:color-mix(in oklab, var(--sim-series-${n}) 24%, transparent);fill-rule:evenodd"/>`;

/** Where each student's chip rests. */
export function studentSpots(g) {
  const out = {};
  let a = 0, b = 0;
  for (const s of STUDENTS) {
    if (s.inX) { out[s.id] = { x: g.inner.x, y: g.inner.y - 26 + a * 36 }; a++; }
    else { out[s.id] = { x: g.band.x, y: g.band.y - 22 + b * 44 }; b++; }
  }
  return out;
}
