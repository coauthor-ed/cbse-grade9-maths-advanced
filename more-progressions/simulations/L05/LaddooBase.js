/**
 * LaddooBase - shared machinery for the L05 laddoo scenes (LaddooStackScene, SquareStackScene, TriangleStackScene) and the
 * laddoo drawing used by StackCountGame. Not a scene by itself: the class adds the laddoo CSS to L04/DiffBase (beats, setup
 * view, Skip / Replay inside the figure); the functions draw laddoo layers with the kit's iso projection (SimIsoSpec iso,
 * camera) and SimIsoSvg trays.
 *
 * Look. A laddoo is a flat circle (series-8 tint, a thin darker edge, one tiny highlight dot). A layer sits on a thin flat
 * tray (one iso slab) so the layer reads as one countable plate. The camera looks from the front (azimuth 90) and above
 * (elevation 50): rows stay level, so a square layer shows n rows of n and a triangle layer rows of 1, 2, 3, ... A stack is
 * EXPLODED: each layer floats a gap above the one below, so the layers can be counted (never a solid wedge).
 *
 *   stackGeom(shape, sizes, o) -> { P, k, layers: [{ n, z, left, right, top, bottom, cy }], left, right, top, bottom, w, h }
 *     shape 'sq' | 'tri'; sizes top to bottom (a full stack [1, 2, 3, 4]; one plate [3]).
 *     o: k (screen px per laddoo pitch), cx (centre x), base (screen y of the bottom tray's front-bottom edge), gap (world).
 *   stackSvg(shape, sizes, o) -> { svg, g }   g = stackGeom. o also: layerCls(i) -> { cls, style, dim } per layer (i = index
 *     in sizes), dim (all 0.45).
 *   fitK(shape, sizes, w, h, gap, max) -> k so the stack fits w x h (and k <= max).
 * Colours: tokens only. ASCII only.
 */
import { DiffBase } from '../L04/DiffBase.js';
import { iso, camera } from 'simulations/base/kit/SimIsoSpec.js';
import { isoSvg, boxRing, ISO_SVG_CSS } from 'simulations/base/kit/SimIsoSvg.js';

const R = 0.42, TH = 0.18, PAD = 0.16, AZ = 90, EL = 50;
const SQ3 = Math.sqrt(3) / 2;
const UK = camera({ scale: 1, azimuth: AZ, elevation: EL }).k;
const f1 = (v) => (Math.round(v * 10) / 10).toString();

export const LADDOO_CSS = ISO_SVG_CSS + `
.ld-ball { fill: color-mix(in oklab, var(--sim-series-8) 82%, white); stroke: color-mix(in oklab, var(--sim-series-8) 62%, black); stroke-width: 1.4px; }
.ld-hl { fill: color-mix(in oklab, var(--sim-series-8) 22%, white); stroke: none; }
.ld-drop { animation: ld-drop 0.45s ease-out both; animation-delay: var(--d, 0s); }
@keyframes ld-drop { from { transform: translateY(-16px); opacity: 0; } }
.ld-fade { animation: ld-fade 0.45s ease-out both; animation-delay: var(--d, 0s); }
@keyframes ld-fade { from { opacity: 0; } }
.ld-dots circle { fill: var(--sim-label-muted); }
@media (prefers-reduced-motion: reduce) { .ld-drop, .ld-fade { animation: none; } }
`;

/** Laddoo centres on the floor (unit pitch), centred on the layer's centre. */
function floorPts(shape, n) {
  const pts = [];
  if (shape === 'sq') {
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pts.push([i - (n - 1) / 2, j - (n - 1) / 2]);
  } else {
    const cy = ((n - 1) * SQ3 * 2) / 3;
    for (let j = 0; j < n; j++) for (let i = 0; i <= j; i++) pts.push([i - j / 2, j * SQ3 - cy]);
  }
  return pts;
}

/** The tray outline on the floor (laddoos plus a margin). */
function trayRing(shape, n) {
  const off = R + PAD;
  if (shape === 'sq') { const h = (n - 1) / 2 + off; return boxRing(-h, -h, 2 * h, 2 * h); }
  const dist = 2 * (((n - 1) * SQ3) / 3 + off);
  return [[0, -dist], [SQ3 * dist, 0.5 * dist], [-SQ3 * dist, 0.5 * dist]];
}

const camAt = (k, ox, oy) => ({ origin: [ox, oy], scale: k / UK, azimuth: AZ, elevation: EL });
const frontY = (shape, n) => Math.max(...trayRing(shape, n).map((p) => p[1]));

/** Geometry of a stack (sizes top to bottom), in screen px. */
export function stackGeom(shape, sizes, o = {}) {
  const k = o.k ?? 30, gap = o.gap ?? 0.55, cx = o.cx ?? 0, base = o.base ?? 0;
  const LH = 2 * R + TH + gap;
  const sinE = Math.sin((EL * Math.PI) / 180), cosE = Math.cos((EL * Math.PI) / 180);
  const nb = sizes[sizes.length - 1];
  const P = camAt(k, cx, base - frontY(shape, nb) * sinE * k - TH * cosE * k);
  // z of each layer, bottom up. Clear mode (default): a layer floats just above the top of the laddoos below it (all
  // rows of every layer stay in view); o.gap is then the extra clearance in world units.
  const zs = new Array(sizes.length).fill(0);
  for (let i = sizes.length - 2; i >= 0; i--) {
    if (o.clear === false) { zs[i] = zs[i + 1] + LH; continue; }
    const lo = sizes[i + 1], backY = Math.min(...floorPts(shape, lo).map((p) => p[1]));
    const topLow = backY * sinE - (zs[i + 1] + R) * cosE - R;      // screen y (units of k, origin 0) of the lower layer's top
    const yF = frontY(shape, sizes[i]);
    // tray bottom-front of this layer: yF * sinE - (z - TH) * cosE = topLow - clearance
    zs[i] = Math.max(zs[i + 1] + LH, (yF * sinE + TH * cosE - topLow + (o.gap ?? 0.55) * 0.5) / cosE);
  }
  const layers = sizes.map((n, i) => {
    const z = zs[i];
    const pts = [];
    for (const [x, y] of trayRing(shape, n)) { pts.push(iso([x, y, z], P)); pts.push(iso([x, y, z - TH], P)); }
    let top = Infinity;
    for (const [x, y] of floorPts(shape, n)) top = Math.min(top, iso([x, y, z + R], P)[1] - R * k);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { n, z, left: Math.min(...xs), right: Math.max(...xs), top: Math.min(top, ...ys), bottom: Math.max(...ys), cy: iso([0, 0, z + R], P)[1] };
  });
  const left = Math.min(...layers.map((l) => l.left)), right = Math.max(...layers.map((l) => l.right));
  const top = Math.min(...layers.map((l) => l.top)), bottom = Math.max(...layers.map((l) => l.bottom));
  return { P, k, layers, left, right, top, bottom, w: right - left, h: bottom - top };
}

/** The k that fits a stack in w x h. */
export function fitK(shape, sizes, w, h, gap, max = 60) {
  const g = stackGeom(shape, sizes, { k: 1, gap });
  return Math.min(w / g.w, h / g.h, max);
}

/** One layer: tray then laddoos back to front. */
function layerSvg(shape, n, z, P, k) {
  const tray = {
    id: `t${n}`, ring: trayRing(shape, n), z: z - TH, h: TH, rim: false,
    base: 'color-mix(in srgb, var(--sim-label-muted) 34%, var(--sim-bg-surface))', edge: 'var(--sim-stroke)', edgeW: 1.2,
  };
  let s = isoSvg([tray], P);
  const r = R * k;
  const pts = floorPts(shape, n).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  for (const [x, y] of pts) {
    const [sx, sy] = iso([x, y, z + R], P);
    s += `<circle class="ld-ball" cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(r)}"/>`
      + `<circle class="ld-hl" cx="${f1(sx - 0.34 * r)}" cy="${f1(sy - 0.38 * r)}" r="${f1(Math.max(1.4, 0.2 * r))}"/>`;
  }
  return s;
}

/** A stack (or one plate) as SVG. */
export function stackSvg(shape, sizes, o = {}) {
  const g = stackGeom(shape, sizes, o);
  let svg = '';
  for (let i = sizes.length - 1; i >= 0; i--) {
    const L = g.layers[i], c = o.layerCls?.(i) ?? {};
    const op = c.dim || o.dim ? 'opacity:0.45;' : '';
    svg += `<g class="${c.cls ?? ''}" style="${op}${c.style ?? ''}">${layerSvg(shape, L.n, L.z, g.P, g.k)}</g>`;
  }
  return { svg, g };
}

/**
 * Stacks (or plates) side by side on one floor line, one k for all (drawn to the same scale).
 * list: sizes arrays. o: x0, x1 (span), base, h (max height), gapPx, kmax, gap, cxs (fixed centres: k fits the narrowest slot).
 * Returns { k, items: [{ cx, sizes }] } (centre each with stackSvg(shape, sizes, { k, cx, base, gap })).
 */
export function plateRow(shape, list, o) {
  const gap = o.gap ?? 0.55, gp = o.gapPx ?? 24;
  const gs = list.map((s) => stackGeom(shape, s, { k: 1, gap }));
  let k;
  if (o.cxs) {
    const slot = o.slot ?? (o.cxs.length > 1 ? o.cxs[1] - o.cxs[0] - gp : o.x1 - o.x0);
    k = Math.min(...gs.map((g) => slot / g.w), ...gs.map((g) => o.h / g.h), o.kmax ?? 60);
    return { k, items: list.map((sizes, i) => ({ sizes, cx: o.cxs[i] })) };
  }
  const sumW = gs.reduce((s, g) => s + g.w, 0);
  k = Math.min((o.x1 - o.x0 - gp * (list.length - 1)) / sumW, ...gs.map((g) => o.h / g.h), o.kmax ?? 60);
  const total = sumW * k + gp * (list.length - 1);
  let x = (o.x0 + o.x1) / 2 - total / 2;
  const items = list.map((sizes, i) => { const w = gs[i].w * k; const it = { sizes, cx: x + w / 2 }; x += w + gp; return it; });
  return { k, items };
}

/** Three small dots in a column (more layers below). */
export function moreDots(x, y, gap = 12, r = 3.2) {
  return `<g class="ld-dots">${[0, 1, 2].map((i) => `<circle cx="${f1(x)}" cy="${f1(y + i * gap)}" r="${r}"/>`).join('')}</g>`;
}

/** An upright plain-word label on the overlay (mathText italicises 1-2 letter words). o: size (26), anchor, color, dim, cls, style. */
export function plain(x, y, text, o = {}) {
  const size = o.size ?? 26;
  const tr = o.anchor === 'start' ? 'translate(0,-50%)' : o.anchor === 'end' ? 'translate(-100%,-50%)' : 'translate(-50%,-50%)';
  const t = String(text).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const over = `<span class="pk-lab${o.cls ? ' ' + o.cls : ''}" style="left:${f1(x)}px;top:${f1(y)}px;transform:${tr};font-size:${size}px;white-space:nowrap;`
    + `color:${o.color ?? 'var(--sim-label)'}${o.dim ? ';opacity:0.45' : ''}${o.style ? ';' + o.style : ''}">${t}</span>`;
  return { svg: '', over };
}

export class LaddooBase extends DiffBase {
  css() { return super.css() + LADDOO_CSS; }
}
