/**
 * CountCast - the cast of the combinatorics course: one world of lettered round tokens, digit tiles, slots, cards,
 * piles and factor strips on plain paper, and every shared motion. CountCast.md beside this file is the manual.
 *
 * All parts are pure markup functions for an SvgScene (real text, no DOM read, fake-DOM safe). A motion is never
 * a tween: a part is drawn in its END state and, given a moment `m`, carries CSS keyframes that play up to that
 * state (negative delays, so a repaint carries on in place and never restarts). No moment, or reduced motion =
 * the end state. Colours are tokens only. ASCII only.
 */
import { esc } from 'simulations/base/SimUi.js';
import { tone, inkVar, shade, glossOf } from 'simulations/base/kit/SimSvg.js';
import { lookOf } from 'simulations/base/kit/lookProfile.js';
import { textWidth } from 'simulations/base/kit/SimPlaneSvg.js';
import { DIM, narr, tickIcon } from 'simulations/base/kit/SimPlaneCast.js';
import { treeLayout, treeSvg } from 'simulations/base/kit/SimChance.js';
import { countUp } from 'simulations/base/kit/SimMorphSpec.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';

export { DIM, narr };

/** Tones by role. red / blue: only where the words name the colour. */
export const TONE = { option: 1, filled: 2, group: 3, joined: 4, red: 6, blue: 1 };

const SIDE = {
  phone: false, r: 26, mini: 15, slot: 78, gap: 18, text: 26, label: 22, small: 20, hero: 60, math: 30, tap: 56,
};
const PHONE = {
  phone: true, r: 23, mini: 14, slot: 66, gap: 14, text: 22, label: 19, small: 17, hero: 52, math: 25, tap: 62,
};
/** The two presets. Copy the statics onto the scene. */
export const FRAME = {
  WIDTH: 560, HEIGHT: 444, STAGE: 420, PORTRAIT_WIDTH: 380, PORTRAIT_HEIGHT: 524, PORTRAIT_STAGE: 500,
  side: SIDE, phone: PHONE,
};

/** The frame of a stage: sizes + W, cx, H. Also takes { W: 312, portrait: true } from a GameFrame board. */
export function frame(st = {}) {
  const phone = !!st.portrait || (st.W != null && st.W <= 400);
  const W = st.W ?? (phone ? 348 : 528), H = phone ? FRAME.PORTRAIT_STAGE : FRAME.STAGE;
  return { ...(phone ? PHONE : SIDE), W, cx: W / 2, H };
}
export const stageHeight = (st) => (st.portrait ? FRAME.PORTRAIT_STAGE : FRAME.STAGE);

// -- Pure helpers ------------------------------------------------------------------------------------------------

export function fact(n) { let v = 1; for (let i = 2; i <= n; i++) v *= i; return v; }
export function nPr(n, r) { if (r < 0 || r > n) return 0; let v = 1; for (let i = 0; i < r; i++) v *= n - i; return v; }
export function nCr(n, r) {
  if (r < 0 || r > n) return 0;
  const k = Math.min(r, n - r);
  let v = 1;
  for (let i = 1; i <= k; i++) v = (v * (n - k + i)) / i;
  return Math.round(v);
}
/** The options left at each of r places: fallingFrom(10, 4) -> [10, 9, 8, 7]. */
export const fallingFrom = (n, r, repeat = false) => Array.from({ length: r }, (_, i) => (repeat ? n : n - i));
export const factors = (n) => fallingFrom(n, n);
export const times = (list) => list.reduce((a, b) => a * b, 1);
export function arrangements(items, r = items.length, o = {}) {
  if (!r) return [[]];
  return items.flatMap((v, i) => arrangements(o.repeat ? items : items.filter((_, j) => j !== i), r - 1, o).map((a) => [v, ...a]));
}
export function selections(items, r) {
  if (!r) return [[]];
  return items.flatMap((v, i) => selections(items.slice(i + 1), r - 1).map((a) => [v, ...a]));
}
/** Every selection with the r! orders that fall on it. */
export function groupsOf(items, r) {
  return selections(items, r).map((set) => ({ set, key: set.join(''), orders: arrangements(set) }));
}
/** Indian grouping: 3628800 -> '36,28,800'. Numbers, integer strings and BigInts. */
export function fmtIN(v) {
  if (typeof v === 'number' && !Number.isInteger(v)) return String(v);
  const s = String(v);
  if (!/^-?\d+$/.test(s)) return s;
  const neg = s[0] === '-', d = neg ? s.slice(1) : s;
  if (d.length <= 3) return (neg ? MINUS : '') + d;
  return (neg ? MINUS : '') + d.slice(0, -3).replace(/\B(?=(\d\d)+$)/g, ',') + ',' + d.slice(-3);
}
/** Centres of n things of width w, gap g, round cx. */
export const rowXs = (cx, n, w, g) => Array.from({ length: n }, (_, i) => cx + (i - (n - 1) / 2) * (w + g));
/** Index of the box under p, with each box grown to at least `min` px both ways; -1 if none. */
export function hitAt(boxes, p, min = 0) {
  let best = -1, bd = Infinity;
  boxes.forEach((b, i) => {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2, d = Math.hypot(p.x - cx, p.y - cy);
    if (Math.abs(p.x - cx) <= Math.max(b.w, min) / 2 && Math.abs(p.y - cy) <= Math.max(b.h, min) / 2 && d < bd) { best = i; bd = d; }
  });
  return best;
}

// -- The moment ---------------------------------------------------------------------------------------------------

export const TIME = { step: 0.6, lag: 0.18, first: 0.15, span: 3 };

/**
 * The scene's moment for this paint: { t } seconds into the motion, or null (draw the end state).
 * Starts when this.arrivalStep() matches the step, again on replay(scene).
 */
export function moment(scene, o = {}) {
  if (reducedMotion()) return null;
  const step = scene.stepIndex;
  let c = scene._castMove;
  if (c?.step !== step) {
    const here = scene.arrivalStep?.() === step;
    c = scene._castMove = { step, at: here ? (scene._arriveAt ?? Date.now()) : -Infinity };
  }
  const t = (Date.now() - c.at) / 1000;
  return t < (o.span ?? TIME.span) ? { t } : null;
}
/** Play this step's motion again (call it from a tap). */
export function replay(scene) {
  scene._castMove = { step: scene.stepIndex, at: Date.now() };
  scene.repaint();
}
/** A moment held still at t seconds (sample sheets, explorers). */
export const momentAt = (t) => ({ t, hold: true });
/** A moment that begins `s` seconds later: chain motions with it. */
export const later = (m, s) => (m ? { ...m, t: m.t - s } : null);
const lagFor = (n, o = {}) => o.lag ?? Math.min(TIME.lag, 1.2 / Math.max(1, n - 1));

// -- Small drawing helpers ----------------------------------------------------------------------------------------

const MINUS = String.fromCharCode(0x2212), MUL = String.fromCharCode(0xd7), DIV = String.fromCharCode(0xf7), NEQ = String.fromCharCode(0x2260);
const f = (v) => (Math.round(v * 10) / 10).toString();
const sec = (v) => (Math.round(v * 1000) / 1000).toString();
const SURF = 'var(--sim-bg-surface)', INK = 'var(--sim-label)', MUTED = 'var(--sim-label-muted)', LINE = 'var(--sim-stroke)';
const mix = (a, pct, b = SURF) => `color-mix(in oklab, ${a} ${pct}%, ${b})`;
const colOf = (t) => (typeof t === 'number' ? tone(t) : `var(--sim-${t})`);
const inkOf = (t) => (t == null ? INK : typeof t === 'number' ? `var(--sim-series-${t}-ink, ${tone(t)})` : t === 'muted' ? MUTED : colOf(t));
const asItem = (v) => (v != null && typeof v === 'object' && !Array.isArray(v) ? v : { v });
const boxAt = (x, y, w, h) => ({ x: x - w / 2, y: y - h / 2, w, h });
const boxMid = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
const union = (list) => {
  const B = list.filter(Boolean);
  if (!B.length) return { x: 0, y: 0, w: 0, h: 0 };
  const x = Math.min(...B.map((b) => b.x)), y = Math.min(...B.map((b) => b.y));
  return { x, y, w: Math.max(...B.map((b) => b.x + b.w)) - x, h: Math.max(...B.map((b) => b.y + b.h)) - y };
};
const g = (o, svg) => narr(o.narr, svg, { dim: o.dim });

function rect(x, y, w, h, r, fillCol, o = {}) {
  return `<rect x="${f(x)}" y="${f(y)}" width="${f(Math.max(0, w))}" height="${f(Math.max(0, h))}" rx="${f(r)}"`
    + ` style="fill:${fillCol}${o.stroke ? `;stroke:${o.stroke};stroke-width:${f(o.sw ?? 2)}` : ''}${o.dash ? `;stroke-dasharray:${o.dash}` : ''}${o.op != null ? `;opacity:${o.op}` : ''}"/>`;
}
function path(d, col, w, o = {}) {
  return `<path d="${d}"${o.unit ? ' pathLength="1"' : ''} style="fill:${o.fill ?? 'none'};stroke:${col};stroke-width:${f(w)};stroke-linecap:round;stroke-linejoin:round${o.dash ? `;stroke-dasharray:${o.dash}` : ''}"/>`;
}

/** Text on baseline y. o: size, tone (number | 'muted' | token), col, anchor, weight, num (display numerals). */
export function label(x, y, str, o = {}) {
  const size = o.size ?? 22;
  const svg = `<text x="${f(x)}" y="${f(y)}" text-anchor="${o.anchor ?? 'middle'}" style="fill:${o.col ?? inkOf(o.tone)};font-size:${f(size)}px;white-space:pre`
    + `${o.weight ? `;font-weight:${o.weight}` : ''}${o.num ? ';font-family:var(--sim-font-numeral, var(--sim-font))' : ''}">${esc(str)}</text>`;
  return o.narr || o.dim ? g(o, svg) : svg;
}

// -- Motion primitives (each draws the END state; with a moment it plays up to it) --------------------------------

function anim(kind, svg, m, o = {}) {
  if (!m) return svg;
  const vars = [`--d:${sec((o.d ?? 0) - m.t)}s`, `--dur:${sec(o.dur ?? TIME.step)}s`];
  for (const [k, v] of Object.entries(o.vars ?? {})) vars.push(`--${k}:${v}`);
  return `<g class="cc-${kind}${m.hold ? ' cc-hold' : ''}" style="${vars.join(';')}">${svg}</g>`;
}
const px = (v) => `${f(v)}px`;

/** svg, drawn at `to`, flies there from `from`. o: d, dur, arc (lift, px). */
export function fly(svg, from, to, m, o = {}) {
  if (!m || !from) return svg;
  const dx = from.x - to.x, dy = from.y - to.y;
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return svg;
  const arc = o.arc ?? Math.min(34, Math.hypot(dx, dy) * 0.18);
  return anim('fly', svg, m, { d: o.d, dur: o.dur, vars: { fx: px(dx), fy: px(dy), mx: px(dx / 2), my: px(dy / 2 - arc) } });
}
export const pop = (svg, m, o = {}) => anim('pop', svg, m, { dur: 0.4, ...o });
export const appear = (svg, m, o = {}) => anim('in', svg, m, { dur: 0.4, ...o });
/** Shown until d, then gone. With no moment nothing is drawn. o: d, dur, dx, dy. */
export function vanish(svg, m, o = {}) {
  return m ? anim('gone', svg, m, { d: o.d, dur: o.dur ?? 0.35, vars: { ax: px(o.dx ?? 0), ay: px(o.dy ?? 0) } }) : '';
}
/** Falls away: ends `drop` lower at opacity `keep` (0 = gone). o: d, dur, drop, dx, rot, keep. */
export function fallAway(svg, m, o = {}) {
  const style = `--ax:${px(o.dx ?? 0)};--ay:${px(o.drop ?? 40)};--rot:${o.rot ?? 0}deg;--op:${o.keep ?? DIM}`;
  if (!m) return `<g class="cc-away" style="${style}">${svg}</g>`;
  return `<g class="cc-away cc-fall${m.hold ? ' cc-hold' : ''}" style="${style};--d:${sec((o.d ?? 0) - m.t)}s;--dur:${sec(o.dur ?? TIME.step)}s">${svg}</g>`;
}
/** Dims to DIM. */
export function dimTo(svg, m, o = {}) {
  return `<g style="opacity:${DIM}">${svg}</g>` + vanish(svg, m, { d: o.d, dur: o.dur ?? 0.4 });
}
/** A stroke that draws itself (unit path length). */
export function drawn(d, col, w, m, o = {}) {
  return m ? anim('draw', path(d, col, w, { unit: true }), m, { d: o.d, dur: o.dur ?? 0.55 }) : path(d, col, w);
}

// values[0] shows until d, each next one for `each`; the last is the end state.
function flip(values, draw, m, o = {}) {
  const last = values.length - 1;
  if (!m || last < 1) return draw(values[last]);
  const d0 = o.d ?? 0, each = o.each ?? 0.08;
  let svg = anim('until', draw(values[0]), m, { d: d0 - 0.002, dur: 0.002 });
  for (let i = 1; i < last; i++) svg += anim('tick', draw(values[i]), m, { d: d0 + (i - 1) * each, dur: each });
  const end = draw(values[last]), at = d0 + (last - 1) * each;
  return svg + (o.land === false ? anim('in', end, m, { d: at, dur: 0.01 }) : pop(end, m, { d: at, dur: 0.3 }));
}

/** A number counting up (or down) to value. o: from (0), through ([4, 12]: partial products), d, dur, size, tone, anchor, num. */
export function countTo(x, y, value, m, o = {}) {
  const draw = (v) => label(x, y, typeof v === 'number' ? fmtIN(v) : v, o);
  if (!m || typeof value !== 'number') return draw(value);
  const from = o.from ?? 0, dur = o.dur ?? 0.8, n = 14;
  let vals;
  if (o.through) vals = [from, ...o.through.filter((v) => v !== value), value];
  else {
    vals = [from];
    for (let i = 1; i < n; i++) {
      const v = Math.round(countUp(from, value, (i / n) * dur, dur));
      if (v !== vals[vals.length - 1] && v !== value) vals.push(v);
    }
    vals.push(value);
  }
  return flip(vals, draw, m, { d: o.d, each: dur / Math.max(1, vals.length - 1) });
}

// -- Tokens -------------------------------------------------------------------------------------------------------

/**
 * A token centred on (x, y): a round token; a digit a tile (o.round keeps it round).
 * o: r (26), tone (option), text, ghost (empty dashed spot), lit (accent halo), ring (tone), copies, dim, narr.
 */
export function token(x, y, v, o = {}) {
  const r = o.r ?? 26, t = o.tone ?? TONE.option, c = colOf(t), L = lookOf();
  const str = String(o.text ?? v ?? ''), sq = !o.round && /^\d+$/.test(str);
  const body = (bx, by, fillCol, extra = {}) => (sq
    ? rect(bx - r * 0.92, by - r * 0.92, r * 1.84, r * 1.84, r * 0.4 * L.radius, fillCol, extra)
    : `<circle cx="${f(bx)}" cy="${f(by)}" r="${f(r)}" style="fill:${fillCol}${extra.stroke ? `;stroke:${extra.stroke};stroke-width:${f(extra.sw ?? 2)}` : ''}${extra.dash ? `;stroke-dasharray:${extra.dash}` : ''}"/>`);
  const size = Math.max(Math.min(r * (str.length > 1 ? 0.88 : 1.12), (r * 1.7) / Math.max(1, str.length * 0.58)), o.min ?? 17);
  let svg = '';
  if (o.lit || o.ring != null) {
    const rc = o.ring != null ? colOf(o.ring) : 'var(--sim-accent)';
    svg += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 6)}" style="fill:${mix(rc, 18, 'transparent')};stroke:${rc};stroke-width:3"/>`;
  }
  if (o.ghost) {
    svg += body(x, y, mix(c, 7, 'transparent'), { stroke: mix(c, 58, MUTED), sw: 2, dash: '5 5' });
    if (o.ghost === 'named') svg += label(x, y + size * 0.36, str, { size, tone: 'muted' });
  } else {
    if (o.copies) svg += body(x + r * 0.26, y - r * 0.26, mix(c, 35), { stroke: mix(c, 80), sw: 1.5 });
    if (L.lip) svg += body(x, y + r * 0.15 * L.lip, shade(c));
    svg += body(x, y, c, { stroke: shade(c, 76), sw: Math.max(1.2, r * 0.06) });
    // Inner tone: a paler face ring inside the rim.
    const ri = r * 0.8, inner = `fill:${glossOf(c, 78)};stroke:${glossOf(c, 55)};stroke-width:${f(Math.max(1, r * 0.06))}`;
    svg += sq
      ? `<rect x="${f(x - ri * 0.92)}" y="${f(y - ri * 0.92)}" width="${f(ri * 1.84)}" height="${f(ri * 1.84)}" rx="${f(r * 0.28 * L.radius)}" style="${inner}"/>`
      : `<circle cx="${f(x)}" cy="${f(y)}" r="${f(ri)}" style="${inner}"/>`;
    svg += label(x, y + size * 0.36, str, { size, col: inkVar(t) });
  }
  return { svg: g(o, svg), box: boxAt(x, y, 2 * r, 2 * r), pt: { x, y } };
}

/**
 * Tokens in a row, top y. With o.from (the earlier order, a list of values) or o.fromPts they move into place:
 * neighbours changing places pass over and under.
 * o: f, r, gap, w, tone, lit ([i]), away ([i]), d, dur, m, narr.
 */
export function row(cx, y, items, o = {}) {
  const F = o.f ?? SIDE, list = items.map(asItem), n = list.length, W = o.w ?? F.W ?? 528;
  let r = o.r ?? F.r, gap = o.gap ?? r * 0.5;
  if (n * 2 * r + (n - 1) * gap > W) { gap = r * 0.24; r = (W - (n - 1) * gap) / (2 * n); }
  const xs = rowXs(cx, n, 2 * r, gap), cy = y + r;
  const pts = xs.map((x) => ({ x, y: cy })), used = new Set();
  let svg = '', k = 0;
  list.forEach((it, i) => {
    let from = o.fromPts?.[i] ?? null;
    if (!from && o.from) {
      const j = o.from.findIndex((v, q) => !used.has(q) && String(v) === String(it.v));
      if (j >= 0) { used.add(j); if (j !== i) from = pts[j]; }
    }
    let one = token(xs[i], cy, it.v, { r, tone: o.tone, ...it, lit: it.lit ?? o.lit?.includes(i) }).svg;
    const d = (o.d ?? TIME.first) + k * (o.lag ?? 0);
    if (from) {
      const dx = from.x - xs[i];
      const arc = Math.abs(from.y - cy) < 1 ? (dx < 0 ? 1 : -1) * Math.min(r * 1.7, 12 + Math.abs(dx) * 0.22) : undefined;
      one = fly(one, from, pts[i], o.m, { d, dur: o.dur, arc });
      k++;
    }
    if (o.away?.includes(i) || it.away) one = fallAway(one, o.m, { d: o.d ?? TIME.first, drop: r * 1.6 });
    svg += one;
  });
  const tw = n * 2 * r + (n - 1) * gap;
  return { svg: g(o, svg), box: { x: cx - tw / 2, y, w: tw, h: 2 * r }, pts, r };
}

/**
 * The options, in a tray (top y). items: values or { v, tone, text, out, dim, lit, narr }.
 * out true: it left (a dashed spot); out 'copy': it left a copy behind (drawn with a second edge, pops once).
 * o: f, r, w, cols, tap (centres a full tap target apart), tone, tray (true), title, at (seconds of the copies' pop), m, narr ('pool'), ids ('pool').
 */
export function options(cx, y, items, o = {}) {
  const F = o.f ?? SIDE, list = items.map(asItem), n = list.length, W = o.w ?? F.W ?? 528, pad = 12;
  let r = o.r ?? F.r, gap = Math.max(10, r * 0.4, o.tap ? F.tap - 2 * r : 0);
  const fit = Math.max(1, Math.floor((W - 2 * pad + gap) / (2 * r + gap)));
  const rows = Math.ceil(n / Math.min(o.cols ?? n, fit)), per = Math.ceil(n / rows);
  const iw = per * 2 * r + (per - 1) * gap, head = o.title ? F.small * 1.3 : 0;
  const bw = Math.max(iw + 2 * pad, o.title ? textWidth(o.title, F.small) + 2 * pad : 0);
  const box = { x: cx - bw / 2, y, w: bw, h: head + rows * 2 * r + (rows - 1) * gap + 2 * pad };
  let svg = '';
  if (o.tray !== false) {
    const c = colOf(o.tone ?? TONE.option);
    svg += rect(box.x, y, box.w, box.h, 18, mix(c, 9, 'transparent'), { stroke: mix(c, 34, 'transparent'), sw: 2 });
  }
  if (o.title) svg += label(cx, y + pad + F.small * 0.75, o.title, { size: F.small, tone: 'muted' });
  const pts = [];
  list.forEach((it, i) => {
    const ri = Math.floor(i / per), nr = Math.min(per, n - ri * per);
    const p = { x: rowXs(cx, nr, 2 * r, gap)[i - ri * per], y: y + pad + head + r + ri * (2 * r + gap) };
    pts.push(p);
    const base = { r, tone: it.tone ?? o.tone, text: it.text, dim: it.dim, lit: it.lit };
    let one;
    if (it.out === 'copy') one = pop(token(p.x, p.y, it.v, { ...base, copies: true }).svg, o.m, { d: o.at ?? TIME.first });
    else one = token(p.x, p.y, it.v, { ...base, ghost: it.out ? 'named' : false }).svg;
    svg += narr(it.narr ?? `${o.ids ?? 'pool'}-${it.v}`, one);
  });
  const at = (v) => pts[list.findIndex((it) => String(it.v) === String(v))] ?? null;
  return { svg: narr(o.narr ?? 'pool', svg, { dim: o.dim }), box, pts, at, r, boxes: pts.map((p) => boxAt(p.x, p.y, 2 * r, 2 * r)) };
}

/** A tag: a rounded label centred on (x, y). o: size, tone, lit, dim, narr. */
export function tag(x, y, str, o = {}) {
  const size = o.size ?? 20, w = o.w ?? textWidth(str, size) + size * 1.2, h = size * 1.7, c = colOf(o.tone ?? TONE.option);
  const svg = rect(x - w / 2, y - h / 2, w, h, h / 2, mix(c, o.lit ? 32 : 14), { stroke: c, sw: o.lit ? 3 : 1.8 })
    + label(x, y + size * 0.36, str, { size });
  return { svg: g(o, svg), box: boxAt(x, y, w, h) };
}

/**
 * Slots in a row, top y, each with its number of options under it.
 * spec: { v (filled), text, tone, count, was (number or list: the count drops to `count` one at a time), label,
 * labelOff (the label falls off), restricted (ringed; it fills first), dim, narr }.
 * o: f, size, gap, w, from (pts each token flies from), order (fill order), d, lag, times (x between the counts),
 * countSize, m, narr, ids ('slot'). Returns pts, countPts, boxes, landed (seconds the last token lands).
 */
export function slots(cx, y, spec, o = {}) {
  const F = o.f ?? SIDE, list = spec.map(asItem), n = list.length, W = o.w ?? F.W ?? 528, L = lookOf();
  let size = o.size ?? F.slot, gap = o.gap ?? (o.times ? F.text * 1.25 : F.gap);
  if (n * size + (n - 1) * gap > W) { gap = Math.min(gap, size * 0.14); size = (W - (n - 1) * gap) / n; }
  const head = list.some((s) => s.label) ? F.small * 1.9 : 0, top = y + head, cy = top + size / 2, xs = rowXs(cx, n, size, gap);
  const countSize = Math.max(17, Math.min(o.countSize ?? F.text + 4, size * 0.62)), cb = top + size + 6 + countSize;
  const filled = list.map((s, i) => (s.v != null ? i : -1)).filter((i) => i >= 0);
  const first = filled.slice().sort((a, b) => (list[b].restricted ? 1 : 0) - (list[a].restricted ? 1 : 0));
  const order = o.order ?? first, lag = lagFor(order.length, o), d0 = o.d ?? TIME.first;
  const when = (i) => d0 + Math.max(0, order.indexOf(i)) * lag;
  let wells = '', toks = '';
  const boxes = [];
  list.forEach((s, i) => {
    const x = xs[i] - size / 2, has = s.v != null, id = s.narr ?? `${o.ids ?? 'slot'}-${i}`;
    const t = s.tone ?? TONE.filled, c = colOf(t), rx = size * 0.22 * L.radius;
    let one = rect(x, top, size, size, rx, has ? mix(c, 16) : mix(INK, 5), { stroke: has ? c : MUTED, sw: 2.5 })
      + (has ? '' : path(`M${f(x + rx)} ${f(top + size - size * 0.1)}H${f(x + size - rx)}`, LINE, 2.5));
    if (!has) one += path(`M${f(x + rx)} ${f(top + size * 0.11)}H${f(x + size - rx)}`, mix(INK, 14, 'transparent'), 2);
    if (s.restricted) {
      const b = { x: x - 5, y: top - 5, w: size + 10, h: size + 10 };
      one += drawn(roundD(b, rx + 4), 'var(--sim-accent)', 3.5, o.m, { d: 0, dur: 0.4 });
    }
    if (s.label) {
      const ls = Math.max(17, Math.min(F.small, ((size + gap - 4) / Math.max(1, textWidth(s.label, F.small) + 14)) * F.small));
      const tg = tag(xs[i], y + head / 2 - 3, s.label, { size: ls, tone: TONE.group }).svg;
      one += s.labelOff ? fallAway(tg, o.m, { d: d0 + i * 0.15, drop: 22, rot: i % 2 ? 12 : -12, keep: 0 }) : tg;
    }
    if (s.count != null) {
      const was = s.was == null ? [] : [].concat(s.was);
      const num = (v) => label(xs[i], cb, fmtIN(v), { size: countSize, num: true, tone: has ? t : null });
      if (was.length && o.m) {
        const d = when(i) + 0.3, steps = [...was, s.count];
        one += vanish(num(steps[0]), o.m, { d, dy: countSize * 0.8, dur: 0.32 });
        for (let k = 1; k < steps.length; k++) {
          const up = { x: xs[i], y: cb - countSize * 0.7 }, at = { x: xs[i], y: cb }, dk = d + (k - 1) * 0.3;
          const inner = fly(num(steps[k]), up, at, o.m, { d: dk, dur: 0.4, arc: 0 });
          one += k === steps.length - 1 ? appear(inner, o.m, { d: dk, dur: 0.15 }) : anim('tick', inner, o.m, { d: dk, dur: 0.3 });
        }
      } else one += num(s.count);
    }
    wells += narr(id, one, { dim: s.dim });
    if (o.times && i && list[i].count != null && list[i - 1].count != null) {
      wells += label((xs[i] + xs[i - 1]) / 2, cb, MUL, { size: Math.max(17, countSize * 0.85), tone: 'muted' });
    }
    if (has) {
      const r = s.r ?? size * 0.37, d = when(i), from = o.from?.[i];
      let tk = token(xs[i], cy, s.v, { r, tone: t, text: s.text }).svg;
      // In the air it still has the option's tone; it takes the slot's tone as it lands.
      if (from && o.m && t !== (s.fromTone ?? TONE.option) && s.tone == null) {
        tk += vanish(token(xs[i], cy, s.v, { r, tone: TONE.option, text: s.text }).svg, o.m, { d: d + 0.4, dur: 0.25 });
      }
      toks += narr(id, from ? fly(tk, from, { x: xs[i], y: cy }, o.m, { d }) : tk, { dim: s.dim });
    }
    boxes.push({ x, y: top, w: size, h: size });
  });
  const tw = n * size + (n - 1) * gap, h = head + size + (list.some((s) => s.count != null) ? 6 + countSize * 1.25 : 0);
  return {
    svg: g(o, wells + toks), box: { x: cx - tw / 2, y, w: tw, h }, boxes, size,
    pts: xs.map((x) => ({ x, y: cy })), countPts: xs.map((x) => ({ x, y: cb - countSize * 0.35 })),
    landed: d0 + Math.max(0, order.length - 1) * lag + TIME.step,
  };
}

// -- Maths --------------------------------------------------------------------------------------------------------

// '-' a real minus, '*' times, '/' outside a fraction divide.
const signs = (s) => String(s).replace(/-/g, MINUS).replace(/\s*\*\s*/g, ` ${MUL} `).replace(/\s*\/\s*/g, ` ${DIV} `);
function runs(s) {
  return signs(s).split(/([A-Za-z]+)/).filter(Boolean).map((t) => ({ t, it: /^[a-z]$/.test(t) }));
}
const runW = (ps, size) => ps.reduce((a, p) => a + textWidth(p.t, size) * (p.it ? 0.96 : 1), 0);
function runSvg(x, y, ps, size, col, anchor = 'start') {
  const body = ps.map((p) => (p.it ? `<tspan style="font-style:italic">${esc(p.t)}</tspan>` : `<tspan>${esc(p.t)}</tspan>`)).join('');
  return `<text x="${f(x)}" y="${f(y)}" text-anchor="${anchor}" style="fill:${col};font-size:${f(size)}px;white-space:pre">${body}</text>`;
}
// Runs, nCr / nPr, powers and one level of fraction, measured with each size.
function segs(src, size, inFrac = false) {
  const out = [], s = String(src);
  let i = 0, buf = '';
  const flush = () => { if (buf) { const ps = runs(buf); out.push({ ps, w: runW(ps, size) }); buf = ''; } };
  const sub = Math.max(17, size * 0.64);
  while (i < s.length) {
    let m;
    if (!inFrac && s[i] === '{') {
      const j = s.indexOf('}', i), body = s.slice(i + 1, j < 0 ? s.length : j), cut = body.indexOf('/');
      flush();
      const fs = Math.max(17, size * 0.88);
      const num = segs(cut < 0 ? body : body.slice(0, cut).trim(), fs, true), den = segs(cut < 0 ? '' : body.slice(cut + 1).trim(), fs, true);
      out.push({ frac: [num, den], fs, w: Math.max(segW(num), segW(den)) + size * 0.4 });
      i = j < 0 ? s.length : j + 1;
      continue;
    }
    if ((m = /^([CP])\(([^,()]+),\s*([^()]+)\)/.exec(s.slice(i))) && !/[A-Za-z]/.test(s[i - 1] ?? '')) {
      flush();
      const n = runs(m[2].trim()), r = runs(m[3].trim()), wn = runW(n, sub), wc = textWidth(m[1], size), wr = runW(r, sub);
      out.push({ sym: m[1], n, r, wn, wc, sub, w: wn + wc + wr + size * 0.1 });
      i += m[0].length;
      continue;
    }
    if ((m = /^\^(?:\(([^)]*)\)|([A-Za-z0-9]+))/.exec(s.slice(i)))) {
      flush();
      const ps = runs(m[1] ?? m[2]);
      out.push({ sup: ps, sub, w: runW(ps, sub) + size * 0.05 });
      i += m[0].length;
      continue;
    }
    buf += s[i++];
  }
  flush();
  return out;
}
const segW = (list) => list.reduce((a, e) => a + e.w, 0);
function segsSvg(x, y, list, size, col) {
  let svg = '', cx = x;
  for (const e of list) {
    if (e.ps) svg += runSvg(cx, y, e.ps, size, col);
    else if (e.sup) svg += runSvg(cx + size * 0.03, y - size * 0.4, e.sup, e.sub, col);
    else if (e.sym) {
      svg += runSvg(cx, y - size * 0.4, e.n, e.sub, col) + runSvg(cx + e.wn + size * 0.02, y, [{ t: e.sym }], size, col)
        + runSvg(cx + e.wn + e.wc + size * 0.05, y + size * 0.22, e.r, e.sub, col);
    } else {
      const mid = cx + e.w / 2, axis = y - size * 0.32, [N, D] = e.frac, bw = Math.max(segW(N), segW(D)) + size * 0.22;
      const sN = N.some((p) => p.sym), sD = D.some((p) => p.sym);
      svg += segsSvg(mid - segW(N) / 2, axis - e.fs * (sN ? 0.5 : 0.32), N, e.fs, col)
        + path(`M${f(mid - bw / 2)} ${f(axis)}H${f(mid + bw / 2)}`, col, Math.max(2.2, size * 0.085))
        + segsSvg(mid - segW(D) / 2, axis + e.fs * (sD ? 1.22 : 1.02), D, e.fs, col);
    }
    cx += e.w;
  }
  return svg;
}

/**
 * One line of maths, baseline y, centred on x (o.anchor). src: C(n,r), P(n,r) with a raised n and a lowered r,
 * '{num/den}' stacked, '^r' or '^(n-r)' powers, '*' times, '/' divide, '-' minus.
 * o: size (26), w (fits down to it, floor 17), tone, col, anchor, dim, narr. Returns svg, w, h, top, bottom, box, pt.
 */
export function formula(x, y, src, o = {}) {
  let size = o.size ?? 26, list = segs(src, size), w = segW(list);
  for (let k = 0; k < 4 && o.w && w > o.w && size > 17; k++) {
    size = Math.max(17, size * Math.min(0.96, o.w / w)); list = segs(src, size); w = segW(list);
  }
  const anchor = o.anchor ?? 'middle', x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  const frac = list.find((e) => e.frac), sym = list.some((e) => e.sym || e.sup);
  const axis = y - size * 0.32;
  const top = frac ? axis - frac.fs * 1.4 : y - size * (sym ? 1.0 : 0.78), bottom = frac ? axis + frac.fs * 1.45 : y + size * (sym ? 0.44 : 0.24);
  const box = { x: x0, y: top, w, h: bottom - top };
  return { svg: g(o, segsSvg(x0, y, list, size, o.col ?? inkOf(o.tone))), w, h: box.h, top, bottom, box, size, pt: boxMid(box) };
}
/**
 * An equation in named pieces on baseline y: each piece { src, narr, tone, dim, lit, from } is its own part, so one
 * can be lit, or fly in to assemble the line. o: f, size, w, gap, d, m, narr. Returns pts, boxes.
 */
export function equation(cx, y, pieces, o = {}) {
  const F = o.f ?? SIDE, W = o.w ?? F.W ?? 528, d0 = o.d ?? TIME.first, lag = lagFor(pieces.length, o);
  let size = o.size ?? F.math, P = [], gap = 0, w = 0;
  for (let k = 0; k < 5; k++) {
    gap = o.gap ?? size * 0.42;
    P = pieces.map((p) => formula(0, 0, p.src, { size }));
    w = P.reduce((a, p) => a + p.w, 0) + (P.length - 1) * gap;
    if (w <= W || size <= 17) break;
    size = Math.max(17, size * Math.min(0.96, W / w));
  }
  let x = cx - w / 2, svg = '';
  const pts = [], boxes = [];
  pieces.forEach((p, i) => {
    const M = formula(x, y, p.src, { size, anchor: 'start', tone: p.tone }), b = M.box;
    let one = M.svg;
    if (p.lit) one = rect(b.x - 5, b.y - 3, b.w + 10, b.h + 6, 10, mix('var(--sim-accent)', 16, 'transparent'), { stroke: 'var(--sim-accent)', sw: 2.5 }) + one;
    if (p.from) one = fly(one, p.from, M.pt, o.m, { d: d0 + i * lag });
    svg += narr(p.narr, one, { dim: p.dim });
    pts.push(M.pt); boxes.push(b);
    x += M.w + gap;
  });
  return { svg: g(o, svg), box: union(boxes), boxes, pts, size };
}

/** nCr / nPr on its own. */
export const symbol = (x, y, kind, n, r, o = {}) => formula(x, y, `${kind}(${n},${r})`, { size: 40, ...o });

/**
 * Numbered working (nCr-aware), top y, from left edge x. lines: { math, why, narr }.
 * o: f, size, shown, fresh (lines from this index write in), lit, check { math, why }, gap, m, narr.
 */
export function working(x, y, w, lines, o = {}) {
  const F = o.f ?? SIDE, size = o.size ?? F.math, numW = size * 1.35, gap = o.gap ?? size * 0.42;
  const all = lines.slice(0, o.shown ?? lines.length);
  if (o.check && all.length === lines.length) all.push({ ...o.check, tick: true });
  let svg = '', cy = y;
  const pts = [];
  all.forEach((ln, i) => {
    const probe = formula(0, 0, ln.math, { size, w: w - numW, anchor: 'start' }), base = cy - probe.top;
    let one = '';
    if (o.lit === i) one += rect(x - 8, cy - 4, w + 16, probe.h + 8, 12, mix('var(--sim-accent)', 12, 'transparent'));
    const mid = base - probe.size * 0.32, nr = Math.max(13, size * 0.44);
    if (ln.tick) one += tickIcon(x + nr, mid, nr);
    else {
      one += `<circle cx="${f(x + nr)}" cy="${f(mid)}" r="${f(nr)}" style="fill:${mix(INK, 7)};stroke:${LINE};stroke-width:1.5"/>`
        + label(x + nr, mid + Math.max(17, nr * 1.2) * 0.36, String(i + 1), { size: Math.max(17, nr * 1.2), tone: 'muted' });
    }
    one += formula(x + numW, base, ln.math, { size, w: w - numW, anchor: 'start', col: ln.tick ? 'var(--sim-good)' : null }).svg;
    let h = probe.h;
    if (ln.why) {
      const ws = F.small, ww = textWidth(ln.why, ws);
      if (probe.w + numW + 16 + ww <= w) one += label(x + w, base, ln.why, { size: ws, tone: 'muted', anchor: 'end' });
      else { one += label(x + numW, cy + h + ws * 1.05, ln.why, { size: ws, tone: 'muted', anchor: 'start' }); h += ws * 1.4; }
    }
    if (o.fresh != null && i >= o.fresh) one = appear(one, o.m, { d: TIME.first + (i - o.fresh) * Math.min(0.6, 1.8 / (all.length - o.fresh)) });
    svg += narr(ln.narr ?? `line-${i + 1}`, one);
    pts.push({ x: x + numW + probe.w / 2, y: mid });
    cy += h + gap;
  });
  return { svg: g(o, svg), box: { x, y, w, h: cy - gap - y }, pts };
}

/** The hero number, top y. o: f, size, label, tone, from / through (counts to it), d, dur, under, flash, m, narr ('answer'). */
export function hero(cx, y, value, o = {}) {
  const F = o.f ?? SIDE, str = typeof value === 'number' ? fmtIN(value) : String(value);
  const want = o.size ?? F.hero, size = Math.max(22, Math.min(want, ((o.w ?? F.W ?? 528) / Math.max(1, textWidth(str, want))) * want));
  const w = Math.max(textWidth(str, size), size * 0.9), base = y + size * 0.84, c = colOf(o.tone ?? TONE.filled);
  const t = { size, num: true };
  let svg = '', h = size + 6;
  const counts = o.m && (o.from != null || o.through);
  svg += counts ? countTo(cx, base, value, o.m, { ...t, from: o.from, through: o.through, d: o.d ?? TIME.first, dur: o.dur }) : label(cx, base, str, t);
  const bar = `M${f(cx - w / 2)} ${f(base + size * 0.18)}H${f(cx + w / 2)}`;
  svg += counts ? drawn(bar, c, 4, o.m, { d: (o.d ?? TIME.first) + (o.dur ?? 0.8), dur: 0.35 }) : path(bar, c, 4);
  if (o.label) {
    const cap = label(cx, base + size * 0.2 + F.small * 1.2, o.label, { size: F.small, tone: 'muted' });
    // The caption is only true of the number it ends on.
    svg += counts ? appear(cap, o.m, { d: (o.d ?? TIME.first) + (o.through?.length === 0 ? 0 : o.dur ?? 0.8), dur: 0.3 }) : cap;
    h += F.small * 1.3;
  }
  return { svg: narr(o.narr === undefined ? 'answer' : o.narr, svg, { dim: o.dim }), box: { x: cx - w / 2, y, w, h }, pt: { x: cx, y: base - size * 0.35 } };
}

/**
 * The product line, top y: 4 x 3 x 2 = 24. The factors arrive in turn and the total counts through the partial
 * products. o: f, size, value (false: no total; '?' allowed), sumOf (add instead), from (pts the numbers fly
 * from: slots().countPts), d, m, narr ('product'), answer (id of the total).
 */
export function product(cx, y, list, o = {}) {
  const F = o.f ?? SIDE, add = !!o.sumOf, op = add ? '+' : MUL;
  const value = o.value ?? (add ? list.reduce((a, b) => a + b, 0) : times(list)), total = value !== false;
  let size = o.size ?? F.math, big = o.big ?? size * 1.55;
  const strs = list.map(fmtIN);
  const width = () => strs.reduce((a, s) => a + textWidth(s, size), 0) + (strs.length - 1) * size * 1.15
    + (total ? size * 1.3 + textWidth(fmtIN(value), big) : 0);
  let w = width();
  if (w > (o.w ?? F.W ?? 528)) { const k = (o.w ?? F.W ?? 528) / w; size = Math.max(17, size * k); big = Math.max(24, big * k); w = width(); }
  const base = y + (total ? big : size) * 0.84, d0 = o.d ?? TIME.first, lag = lagFor(list.length, { lag: o.lag ?? 0.25 });
  let x = cx - w / 2, svg = '';
  const part = [];
  let run = add ? 0 : 1;
  strs.forEach((s, i) => {
    if (i) { svg += label(x + size * 0.575, base, op, { size: Math.max(17, size * 0.9), tone: 'muted' }); x += size * 1.15; }
    const sw = textWidth(s, size), at = { x: x + sw / 2, y: base - size * 0.35 };
    let one = label(at.x, base, s, { size, num: true, tone: o.tones?.[i] ?? null });
    if (o.from?.[i]) one = fly(one, o.from[i], at, o.m, { d: d0 + i * lag, dur: 0.5 });
    svg += one;
    x += sw;
    run = add ? run + list[i] : run * list[i];
    part.push(run);
  });
  let pt = { x: cx, y: base };
  if (total) {
    const eq = label(x + size * 0.65, base, '=', { size, tone: 'muted' }), at = d0 + (o.from ? (list.length - 1) * lag + 0.4 : 0.1);
    // '=' arrives with the final value: a partial product is not equal to the line.
    svg += typeof value === 'number' ? appear(eq, o.m, { d: at + 0.6, dur: 0.2 }) : eq;
    x += size * 1.3;
    const vw = textWidth(fmtIN(value), big);
    pt = { x: x + vw / 2, y: base - big * 0.35 };
    const opt = { size: big, num: true };
    const body = typeof value === 'number' && o.m
      ? countTo(pt.x, base, value, o.m, { ...opt, from: part[0], through: part.slice(1, -1), d: d0 + (o.from ? (list.length - 1) * lag + 0.4 : 0.1), dur: 0.7 })
      : label(pt.x, base, fmtIN(value), opt);
    svg += o.answer ? narr(o.answer, body) : body;
  }
  const box = { x: cx - w / 2, y, w, h: (total ? big : size) * 1.1 };
  return { svg: narr(o.narr === undefined ? 'product' : o.narr, svg, { dim: o.dim }), box, pt };
}

// -- Cards and piles ----------------------------------------------------------------------------------------------

/** Card size for r and items (so a grid can be planned). */
export function cardSize(items, o = {}) {
  const r = o.r ?? SIDE.mini, n = items.length, ts = Math.max(17, r * 1.35);
  if (o.plain) return { w: Math.max(40, textWidth(items.map((v) => asItem(v).v).join(' '), ts) + ts * 0.9), h: ts * 1.75, ts };
  const gap = r * 0.3;
  const w = items.reduce((a, v) => a + (v === '|' ? r * 0.7 : 2 * r), 0) + Math.max(0, n - 1) * gap + r;
  return { w: Math.max(w, r * 3), h: r * 3, gap };
}

/**
 * A card: a sequence of tokens, centred on (x, y). items '|' a divider; { v, ghost: 'named' } a left-out place.
 * o: r, tone, plain (letters only, for lists), blank (the back of a pile: no letters), lit, empty cards are dashed, edges (cards behind), dim, narr.
 */
export function card(x, y, items, o = {}) {
  const r = o.r ?? SIDE.mini, { w, h, gap, ts } = cardSize(items, o), L = lookOf();
  const x0 = x - w / 2, y0 = y - h / 2, rx = Math.min(14, h * 0.22) * L.radius, t = o.tone ?? TONE.filled, c = colOf(t);
  let svg = '';
  for (let k = o.edges ?? 0; k > 0; k--) svg += rect(x0 + k * 4, y0 - k * 4, w, h, rx, mix(c, 14 + k * 4), { stroke: mix(c, 70, LINE), sw: 1.5 });
  if (L.lip) svg += rect(x0, y0 + 4 * L.lip, w, h, rx, shade(mix(c, 40), 70));
  svg += rect(x0, y0, w, h, rx, SURF, { stroke: o.lit ? 'var(--sim-accent)' : items.length ? mix(c, 72, LINE) : MUTED, sw: o.lit ? 3.5 : 2, dash: items.length ? null : '7 6' });
  if (items.length) svg += rect(x0 + 4, y0 + 4, w - 8, h - 8, Math.max(2, rx - 3), mix(c, 9));
  if (o.blank) {
    /* a card under another: only its edge shows */
  } else if (o.plain) {
    if (items.length) svg += label(x, y + ts * 0.36, items.map((v) => asItem(v).v).join(' '), { size: ts });
  } else if (items.length) {
    let cx = x0 + r / 2;
    items.forEach((v) => {
      if (v === '|') {
        svg += path(`M${f(cx + r * 0.35)} ${f(y - r)}V${f(y + r)}`, MUTED, 1.8, { dash: '4 4' });
        cx += r * 0.7 + gap;
        return;
      }
      const it = asItem(v);
      svg += token(cx + r, y, it.v, { r, tone: it.tone ?? o.tokenTone ?? t, text: it.text, ghost: it.ghost }).svg;
      cx += 2 * r + gap;
    });
  }
  return { svg: g(o, svg), box: { x: x0, y: y0, w, h }, pt: { x, y } };
}
const idOf = (items) => items.filter((v) => v !== '|').map((v) => asItem(v).v).join('').toLowerCase().replace(/[^a-z0-9]/g, '');

/** A grid of cards, top y, all one size. o: f, r, cols, plain, w, tone, lit ([i]), away ([i]), more (N), land (they land in turn), ghost, m, narr. Ids card-abc. */
export function cardGrid(cx, y, list, o = {}) {
  const F = o.f ?? SIDE, r = o.r ?? F.mini, W = o.w ?? F.W ?? 528, gap = o.gap ?? 14;
  const sz = list.map((c) => cardSize(c, { r, plain: o.plain })), cw = Math.max(...sz.map((s) => s.w), 1), ch = sz[0]?.h ?? 0;
  const fit = Math.max(1, Math.floor((W + gap) / (cw + gap))), cols = Math.min(o.cols ?? list.length, fit);
  const pts = [], lag = lagFor(list.length, o);
  let svg = '', h = 0;
  list.forEach((items, i) => {
    const ri = Math.floor(i / cols), nr = Math.min(cols, list.length - ri * cols);
    const p = { x: rowXs(cx, nr, cw, gap)[i - ri * cols], y: y + ch / 2 + ri * (ch + gap) };
    pts.push(p);
    h = ri * (ch + gap) + ch;
    let one = o.ghost
      ? rect(p.x - cw / 2, p.y - ch / 2, cw, ch, 10, 'transparent', { stroke: MUTED, sw: 1.5, dash: '5 6', op: 0.6 })
      : card(p.x, p.y, items, { r, plain: o.plain, tone: o.tone, lit: o.lit?.includes(i), dim: o.dimmed?.includes(i) }).svg;
    if (o.away?.includes(i)) one = fallAway(one, o.m, { d: (o.d ?? TIME.first) + o.away.indexOf(i) * lag, drop: 14, rot: i % 2 ? 4 : -4 });
    else if (o.land) one = pop(one, o.m, { d: (o.d ?? TIME.first) + i * lag });
    svg += o.ids === false ? one : narr(`${o.ids ?? 'card'}-${idOf(items)}`, one);
  });
  if (o.more) { const m = more(cx, y + h + gap, o.more, { f: F }); svg += m.svg; h += gap + m.box.h; }
  const tw = Math.min(cols, list.length) * (cw + gap) - gap;
  return { svg: g(o, svg), box: { x: cx - tw / 2, y, w: tw, h }, pts, cw, ch };
}

/** "+ N more" on a stack edge, top y. */
export function more(cx, y, count, o = {}) {
  const F = o.f ?? SIDE, str = `+ ${fmtIN(count)} more`, w = o.w ?? textWidth(str, F.small) + 30, h = F.small * 1.8, x = cx - w / 2;
  let svg = '';
  for (let k = 2; k >= 0; k--) svg += rect(x + k * 4 - 4, y + (2 - k) * 4, w, h, 10, mix(INK, 3 + 2 * k), { stroke: LINE, sw: 1.5 });
  svg += label(cx - 4, y + 8 + h / 2 + F.small * 0.36, str, { size: F.small, tone: 'muted' });
  return { svg: g({ ...o, narr: o.narr === undefined ? 'more' : o.narr }, svg), box: { x: x - 4, y, w: w + 8, h: h + 8 } };
}

/** The set card {A, B, C}, centred on (x, y): order does not count, so braces and commas. */
export function setCard(x, y, items, o = {}) {
  const size = o.size ?? 22, str = `{${items.map((v) => asItem(v).v).join(', ')}}`;
  const w = textWidth(str, size) + size * 1.1, h = size * 1.65, c = colOf(o.tone ?? TONE.group);
  const svg = rect(x - w / 2, y - h / 2 + 3, w, h, h / 2, shade(mix(c, 45), 72))
    + rect(x - w / 2, y - h / 2, w, h, h / 2, mix(c, o.lit ? 30 : 17), { stroke: c, sw: o.lit ? 3 : 2 })
    + label(x, y + size * 0.36, str, { size });
  return { svg: g(o, svg), box: boxAt(x, y, w, h), pt: { x, y } };
}

/**
 * One pile, top y: r! cards on one another (depth = offset edges), headed by the set, "x 6" at its corner.
 * cards[0] ends in front. o: f, r, set (items; false: none), count (cards.length; false: no badge), times (true),
 * from (pts, one a card: they fly in, the front one last), d, lag, tone, m, narr.
 */
export function pile(cx, y, cards, o = {}) {
  const F = o.f ?? SIDE, r = o.r ?? F.mini, n = cards.length, front = cards[0] ?? [], { w, h } = cardSize(front, { r, plain: o.plain });
  const back = Math.min(5, n - 1), off = o.off ?? 5, setItems = o.set === false ? null : o.set ?? front.slice().sort();
  const head = setItems ? F.small * 1.65 + 9 : 0, x = cx - (back * off) / 2, top = y + head, cy = top + back * off + h / 2;
  const count = o.count ?? n, d0 = o.d ?? TIME.first, lag = lagFor(n, o), land = d0 + (n - 1) * lag + TIME.step;
  let svg = '';
  if (setItems) {
    const s = setCard(cx, y + F.small * 0.83, setItems, { size: F.small, lit: o.lit }).svg;
    svg += o.from ? pop(s, o.m, { d: land - 0.1 }) : s;
  }
  for (let i = n - 1; i >= 0; i--) {
    const k = Math.min(i, back);
    if (i > back && !(o.from && o.m)) continue;
    const at = { x: x + k * off, y: cy - k * off };
    const look = { r, tone: o.tone, plain: o.plain }, flies = !!(o.from?.[i] && o.m), d = d0 + (n - 1 - i) * lag;
    let one = card(at.x, at.y, cards[i], { ...look, blank: i > 0 }).svg;
    // A card shows its letters on the way, then only its edge shows under the next one.
    if (flies && i) one += vanish(card(at.x, at.y, cards[i], look).svg, o.m, { d: d + TIME.step + lag * 0.5, dur: 0.2 });
    svg += flies ? fly(one, o.from[i], at, o.m, { d }) : one;
  }
  let bottom = cy + h / 2 + 5;
  if (count !== false) {
    const s = `${o.times === false ? '' : `${MUL} `}${count}`, size = F.small, bw = textWidth(s, size) + size, bh = size * 1.4;
    const bx = x + w / 2 - bw * 0.3, by = cy + h / 2 + 4, c = colOf(TONE.group);
    const b = rect(bx - bw / 2, by - bh / 2, bw, bh, bh / 2, glossOf(c, 78), { stroke: c, sw: 2 }) + label(bx, by + size * 0.36, s, { size, col: inkVar(TONE.group) });
    svg += o.from ? pop(b, o.m, { d: land }) : b;
    bottom = by + bh / 2;
  }
  return {
    svg: g(o, svg), box: { x: cx - (w + back * off) / 2, y, w: w + back * off, h: bottom - y },
    pt: { x, y: cy }, landed: land,
  };
}

/**
 * Every group's pile, top y, ids pile-<i> inside 'piles'. groups: groupsOf() entries or { set, orders }.
 * o: f, r, cols, w, from ([group][card] pts, or true: gather from a fan round each pile), only, dimmed ([i]), m.
 */
export function piles(cx, y, groups, o = {}) {
  const F = o.f ?? SIDE, r = o.r ?? (F.phone && groups.length <= 4 && (F.W ?? 348) >= 336 ? 17 : F.mini), W = o.w ?? F.W ?? 528;
  const probe = pile(0, 0, groups[0].orders, { f: F, r, set: groups[0].set }), gx = 18, gy = 12;
  const cols = Math.min(o.cols ?? groups.length, Math.max(1, Math.floor((W + gx) / (probe.box.w + gx))));
  const tight = cols > 1 && groups.length % cols === 1 && groups.length > cols ? cols - 1 : cols;
  let svg = '', landed = 0;
  const boxes = [], pts = [];
  groups.forEach((G, i) => {
    const ri = Math.floor(i / tight), nr = Math.min(tight, groups.length - ri * tight);
    const x = rowXs(cx, nr, probe.box.w, gx)[i - ri * tight], top = y + ri * (probe.box.h + gy);
    let from = Array.isArray(o.from) ? o.from[i] : null;
    if (o.from === true) {
      const c = { x, y: top + probe.box.h * 0.55 };
      // A fan round the pile, kept inside the part's own width and top.
      const half = cardSize(G.orders[0], { r }), x0 = cx - W / 2 + half.w * 0.54, x1 = cx + W / 2 - half.w * 0.54;
      from = G.orders.map((_, k) => {
        const a = (k / G.orders.length) * Math.PI * 2;
        return { x: Math.max(x0, Math.min(x1, c.x + Math.cos(a) * 74)), y: Math.max(y + half.h, c.y + Math.sin(a) * 56) };
      });
    }
    const p = pile(x, top, G.orders, {
      f: F, r, set: G.set, count: o.count, from, m: o.m, d: (o.d ?? TIME.first) + i * 0.15, lag: o.lag ?? 0.08,
      narr: `${o.ids ?? 'pile'}-${i}`, dim: o.dimmed?.includes(i) || (o.only != null && o.only !== i),
    });
    svg += p.svg; boxes.push(p.box); pts.push(p.pt); landed = Math.max(landed, p.landed);
  });
  return { svg: narr(o.narr === undefined ? 'piles' : o.narr, svg, { dim: o.dim }), box: union(boxes), boxes, pts, landed };
}

/**
 * Two cards that name one thing slide into one (end: the first in front, an edge behind, a set card if o.into).
 * o.same === false: they stay apart with a not-equal sign. o: f, r, into, m, d, narr ('cards').
 */
export function merge(cx, y, a, b, o = {}) {
  const F = o.f ?? SIDE, r = o.r ?? F.r * 0.8, { w, h } = cardSize(a, { r }), gap = 64, d = o.d ?? 0.3;
  const L = { x: cx - (w + gap) / 2, y: y + h / 2 }, R = { x: cx + (w + gap) / 2, y: y + h / 2 }, id = (c) => `card-${idOf(c)}`;
  const eq = (sign) => label(cx, L.y + F.math * 0.36, sign, { size: F.math, tone: 'muted' });
  let svg, box = { x: L.x - w / 2, y, w: 2 * w + gap, h: h + 6 };
  if (o.same === false) {
    svg = narr(id(a), card(L.x, L.y, a, { r }).svg) + narr(id(b), card(R.x, R.y, b, { r }).svg) + pop(eq(NEQ), o.m, { d });
  } else {
    const to = { x: cx, y: L.y };
    const under = card(cx, L.y, b, { r, blank: true }).svg + vanish(card(cx, L.y, b, { r }).svg, o.m, { d: d + TIME.step * 0.85, dur: 0.15 });
    svg = narr(id(b), fly(under, R, to, o.m, { d, arc: -8 }))
      + (o.m ? vanish(eq('='), o.m, { d: d - 0.1, dur: 0.25 }) : '')
      + pop(card(cx + 5, L.y - 5, b, { r, blank: true }).svg, o.m, { d: d + TIME.step, dur: 0.2 })
      + narr(id(a), fly(card(cx, L.y, a, { r }).svg, L, to, o.m, { d, arc: 8 }));
    if (o.into) {
      const s = setCard(cx, y + h + F.small * 1.3 + 8, o.into, { size: F.small });
      svg += pop(s.svg, o.m, { d: d + TIME.step });
      box = union([box, s.box]);
    }
  }
  return { svg: narr(o.narr === undefined ? 'cards' : o.narr, svg, { dim: o.dim }), box, pts: [L, R] };
}

// -- Factor strips ------------------------------------------------------------------------------------------------

/**
 * A strip of factors, top y. cells: values or { v, dim, lit, tone, away, narr }.
 * o: f, w, cell, op (MUL; false none; '/' divide), tone, head ('7!': written before, with =),
 *   expand (true: the cells unfold out of the head or the middle), grow (they appear one by one),
 *   bundle { at, text } (cells from `at` fold into one wide cell), nest { at, to, text } / brace { at, to, text },
 *   cancel ([i]), fade ([i]: dim to 0.38), span { at, size, from } (a frame that slides), d, m, narr.
 */
export function strip(cx, y, cells, o = {}) {
  const F = o.f ?? SIDE, list = cells.map(asItem), n = list.length, d0 = o.d ?? TIME.first, L = lookOf();
  const hw = o.head ? textWidth(`${o.head} =`, F.text) + 12 : 0, W = (o.w ?? F.W ?? 528) - hw;
  let cw = o.cell ?? F.r * 1.8, gap = o.gap ?? (o.op === false ? 6 : F.text);
  const wide = Math.max(...list.map((c) => textWidth(fmtIN(c.v), F.text) + 12));
  if (!o.cell) cw = Math.max(cw, wide);
  if (n * cw + (n - 1) * gap > W) {
    // Keep the signs between the factors as long as a cell still holds its number.
    const signs0 = o.op !== false && (W - (n - 1) * 16) / n >= Math.max(26, wide - 10);
    gap = Math.max(signs0 ? 16 : 4, Math.min(gap, (W - n * cw) / Math.max(1, n - 1)));
    cw = Math.min(cw, (W - (n - 1) * gap) / n);
  }
  const h = o.h ?? Math.max(F.r * 1.8, 40), tw = n * cw + (n - 1) * gap, x0 = cx - (tw + hw) / 2 + hw, cy = y + h / 2;
  const xs = Array.from({ length: n }, (_, i) => x0 + cw / 2 + i * (cw + gap)), lag = lagFor(n, o);
  const size = Math.max(17, Math.min(F.text, cw * 0.62)), op = o.op === '/' ? DIV : o.op ?? MUL;
  const origin = { x: o.head ? x0 - hw / 2 : cx, y: cy };
  const bAt = o.bundle ? o.bundle.at : n;
  const cell = (x, w, v, t, c) => {
    const rx = Math.min(w, h) * 0.22 * L.radius;
    return (L.lip ? rect(x - w / 2, y + 4 * L.lip, w, h, rx, shade(mix(c, 45), 72)) : '')
      + rect(x - w / 2, y, w, h, rx, mix(c, t ? 30 : 16), { stroke: t ? 'var(--sim-accent)' : c, sw: t ? 3.5 : 2 })
      + rect(x - w / 2 + 4, y + 4, w - 8, h - 8, Math.max(2, rx - 3), mix(c, t ? 22 : 9))
      + label(x, cy + size * 0.36, v, { size, num: true });
  };
  let back = '', svg = '', over = '', bottom = y + h + 4;
  if (o.head) svg += label(x0 - 12, cy + F.text * 0.36, `${o.head} =`, { size: F.text, anchor: 'end' });
  list.forEach((it, i) => {
    const c = colOf(it.tone ?? o.tone ?? TONE.filled);
    let one = cell(xs[i], cw, fmtIN(it.v), it.lit, c);
    if (it.dim) one = narr(null, one, { dim: true });
    let sign = op && i && gap >= 15 ? label((xs[i] + xs[i - 1]) / 2, cy + size * 0.33, op, { size: Math.max(17, size * 0.85), tone: 'muted' }) : '';
    if (i > bAt) sign = vanish(sign, o.m, { d: d0 + 0.15, dur: 0.3 });
    if (i >= bAt) {
      const to = { x: (xs[bAt] + xs[n - 1]) / 2, y: cy };
      one = vanish(one, o.m, { d: d0 + 0.15, dx: to.x - xs[i], dur: 0.5 });
    } else if (o.cancel?.includes(i)) {
      const d = d0 + o.cancel.indexOf(i) * lag;
      const slash = `M${f(xs[i] - cw * 0.36)} ${f(y + h * 0.86)}L${f(xs[i] + cw * 0.36)} ${f(y + h * 0.14)}`;
      one = dimTo(one, o.m, { d: d + 0.3 }) + drawn(slash, 'var(--sim-bad)', 4, o.m, { d, dur: 0.4 });
    } else if (o.fade?.includes(i)) {
      one = dimTo(one, o.m, { d: d0 + o.fade.indexOf(i) * lag });
    } else if (o.expand) {
      one = appear(fly(one, origin, { x: xs[i], y: cy }, o.m, { d: d0 + i * lag, arc: 14 }), o.m, { d: d0 + i * lag, dur: 0.2 });
      sign = appear(sign, o.m, { d: d0 + i * lag + 0.35 });
    } else if (o.grow) {
      one = pop(one, o.m, { d: d0 + i * lag });
      sign = appear(sign, o.m, { d: d0 + i * lag });
    }
    if (it.away) one = fallAway(one, o.m, { d: d0 + i * lag });
    svg += it.narr ? narr(it.narr, one + sign) : one + sign;
  });
  if (o.bundle) {
    const a = xs[bAt] - cw / 2, b = xs[n - 1] + cw / 2, c = colOf(TONE.joined);
    svg += pop(cell((a + b) / 2, b - a, o.bundle.text, false, c), o.m, { d: d0 + 0.4 });
  }
  const band = o.nest;
  if (band) {
    const a = xs[band.at] - cw / 2 - 6, b = xs[band.to ?? n - 1] + cw / 2 + 6;
    back += appear(rect(a, y - 6, b - a, h + 14, 14, mix(colOf(TONE.joined), 16, 'transparent'), { stroke: colOf(TONE.joined), sw: 2.5 }), o.m, { d: d0 });
  }
  const br = o.brace ?? (band?.text ? band : null);
  if (br) {
    const a = xs[br.at] - cw / 2, b = xs[br.to ?? n - 1] + cw / 2, by = y + h + 14, mid = (a + b) / 2;
    const d = `M${f(a)} ${f(by)}q0 8 8 8H${f(mid - 8)}q8 0 8 8q0 -8 8 -8H${f(b - 8)}q8 0 8 -8`;
    over += drawn(d, inkOf(TONE.joined), 2.5, o.m, { d: d0, dur: 0.5 })
      + appear(formula(mid, by + 20 + F.small, String(br.text), { size: F.small, tone: TONE.joined }).svg, o.m, { d: d0 + 0.35 });
    bottom = by + 24 + F.small;
  }
  if (o.span) {
    const { at, size: k = 2, from } = o.span, a = xs[at] - cw / 2 - 5, w = k * cw + (k - 1) * gap + 10;
    const fr = rect(a, y - 6, w, h + 14, 14, mix('var(--sim-accent)', 12, 'transparent'), { stroke: 'var(--sim-accent)', sw: 3.5 });
    over += from == null ? fr : fly(fr, { x: a + (from - at) * (cw + gap), y }, { x: a, y }, o.m, { d: d0, arc: 0, dur: 0.7 });
  }
  return { svg: g(o, back + svg + over), box: { x: x0 - hw, y, w: tw + hw, h: bottom - y }, pts: xs.map((x) => ({ x, y: cy })), cell: cw };
}

/** One strip over another, top y; o.cancel = k equal factors at the right of both cancel in turn. Ids strip-top, strip-bottom. */
export function stripFraction(cx, y, top, bottom, o = {}) {
  const F = o.f ?? SIDE, n = Math.max(top.length, bottom.length), W = o.w ?? F.W ?? 528, gap = Math.max((W - (n - 1) * 16) / n >= 26 ? 16 : 4, Math.min(F.text, (W / n) * 0.3));
  const cell = Math.min(F.r * 1.8, (W - 16 - (n - 1) * gap) / n), h = Math.max(F.r * 1.7, 40), k = o.cancel ?? 0, d0 = o.d ?? TIME.first;
  const right = cx + (n * cell + (n - 1) * gap) / 2, lag = lagFor(k, o);
  const draw = (list, yy, id) => {
    const w = list.length * cell + (list.length - 1) * gap;
    return strip(right - w / 2, yy, list, {
      f: F, w: W * 2, cell, gap, h, m: o.m, d: d0, lag, narr: id,
      cancel: k ? list.map((_, i) => i).slice(-k).reverse() : null,
    });
  };
  const T = draw(top, y, 'strip-top'), by = y + h + 14, B = draw(bottom, by + 12, 'strip-bottom'), tw = n * cell + (n - 1) * gap;
  const svg = T.svg + path(`M${f(cx - tw / 2 - 6)} ${f(by)}H${f(cx + tw / 2 + 6)}`, INK, 3) + B.svg;
  return { svg: g(o, svg), box: union([T.box, B.box]), top: T, bottom: B };
}

// -- Joining, rings, take and leave -------------------------------------------------------------------------------

/**
 * Units in a row, top y; an array unit is a joined block (['A','B'], 'C', 'D').
 * o: f, r, w, join (the members slide together and the frame closes), swap (the members change places inside:
 * they are drawn as given and arrive from the reverse), numbers (1, 2, 3 under the units), all (id of the whole row), dim, d, m, narr ('group').
 */
export function block(cx, y, units, o = {}) {
  const F = o.f ?? SIDE, list = units.map((u) => (Array.isArray(u) ? u : [u])), all = list.flat(), n = all.length;
  const W = o.w ?? F.W ?? 528, d0 = o.d ?? TIME.first;
  let r = o.r ?? F.r;
  const need = (R) => list.reduce((a, u) => a + u.length * 2 * R + (u.length - 1) * 4 + (u.length > 1 ? R * 0.8 : 0), 0) + (list.length - 1) * R * 0.9;
  for (let k = 0; k < 6 && need(r) > W; k++) r *= Math.min(0.99, W / need(r));
  const total = need(r), cy = y + r * 1.4, loose = rowXs(cx, n, 2 * r, r * 0.9);
  let x = cx - total / 2, svg = '', idx = 0;
  const pts = [], boxes = [];
  list.forEach((u, ui) => {
    const joined = u.length > 1, pad = joined ? r * 0.4 : 0, w = u.length * 2 * r + (u.length - 1) * 4 + 2 * pad;
    const box = { x, y: cy - r * 1.4, w, h: r * 2.8 };
    boxes.push(box);
    let frameSvg = '';
    if (joined) {
      const c = colOf(TONE.joined), rx = r * 1.1;
      let fr = rect(box.x, box.y + 5, w, box.h, rx, shade(c, 70)) + rect(box.x, box.y, w, box.h, rx, mix(c, 42), { stroke: c, sw: 3 })
        + rect(box.x + 5, box.y + 5, w - 10, box.h - 10, rx - 4, mix(c, 24));
      if (o.join) fr = pop(fr, o.m, { d: d0 + 0.45, dur: 0.3 });
      frameSvg = fr;
    }
    const xs = u.map((_, i) => x + pad + r + i * (2 * r + 4));
    let toks = '';
    u.forEach((v, i) => {
      const it = asItem(v), to = { x: xs[i], y: cy };
      let one = token(to.x, to.y, it.v, { r, tone: it.tone ?? (joined ? TONE.joined : o.tone), text: it.text }).svg;
      if (o.join) one = fly(one, { x: loose[idx], y: cy }, to, o.m, { d: d0, arc: 0 });
      if (o.swap && joined) {
        const j = u.length - 1 - i;
        if (j !== i) one = fly(one, { x: xs[j], y: cy }, to, o.m, { d: d0 + 0.1, arc: (i < j ? 1 : -1) * r * 1.2 });
      }
      toks += one; pts.push(to); idx++;
    });
    let num = '';
    if (o.numbers) {
      num = label(x + w / 2, box.y + box.h + 10 + F.small, String(ui + 1), { size: F.small, tone: 'muted' });
      if (o.join) num = appear(num, o.m, { d: d0 + 0.6 + ui * 0.15 });
    }
    svg += joined ? narr(o.narr === undefined ? 'group' : o.narr, frameSvg + toks) + num : toks + num;
    x += w + r * 0.9;
  });
  return { svg: g({ dim: o.dim, narr: o.all }, svg), box: { x: cx - total / 2, y, w: total, h: r * 2.8 + (o.numbers ? F.small + 16 : 5) }, boxes, pts, r };
}

function roundD(b, r0) {
  const r = Math.min(r0, b.w / 2, b.h / 2), { x, y, w, h } = b;
  return `M${f(x + w / 2)} ${f(y)}H${f(x + w - r)}Q${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + r)}V${f(y + h - r)}`
    + `Q${f(x + w)} ${f(y + h)} ${f(x + w - r)} ${f(y + h)}H${f(x + r)}Q${f(x)} ${f(y + h)} ${f(x)} ${f(y + h - r)}`
    + `V${f(y + r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}Z`;
}

/** A ring that draws itself round a box (ring a case). o: pad, tone, dashed, label, d, m, narr. */
export function ring(box, o = {}) {
  const p = o.pad ?? 8, b = { x: box.x - p, y: box.y - p, w: box.w + 2 * p, h: box.h + 2 * p }, r = o.round ?? Math.min(22, b.h / 2);
  const c = colOf(o.tone ?? TONE.group), d = roundD(b, r), at = o.d ?? TIME.first;
  let svg = appear(rect(b.x, b.y, b.w, b.h, r, mix(c, 10, 'transparent')), o.m, { d: at + 0.3 })
    + (o.dashed ? path(d, c, 3, { dash: '9 7' }) : drawn(d, c, 3.5, o.m, { d: at }));
  if (o.label) svg += appear(tag(b.x + b.w / 2, b.y, o.label, { tone: o.tone ?? TONE.group, size: o.size ?? 20, lit: true }).svg, o.m, { d: at + 0.4 });
  return { svg: g(o, svg), box: b };
}
/** The box round some points (for ring). */
export const boxOf = (pts, r = 0) => union(pts.map((p) => boxAt(p.x, p.y, 2 * r, 2 * r)));

/**
 * The class ring with the chosen inside their own ring and the rest outside it, top y.
 * o: f, r, w, take (values), from (the earlier take: the tokens change places), titles (['team', 'left out']),
 * d, m. Ids group, left; swap on the whole.
 */
export function takeLeave(cx, y, items, o = {}) {
  const F = o.f ?? SIDE, W = Math.min(o.w ?? F.W ?? 528, 520), T = o.titles ?? ['team', 'left out'], n = items.length;
  let r = o.r ?? F.r, cols = Math.max(2, Math.min(n, Math.floor((W * 0.66) / (2.4 * r))));
  const sides = [o.take.length, n - o.take.length], was = o.from ? [o.from.length, n - o.from.length] : sides, r0 = r;
  const wide = ([a, b]) => [a, b].reduce((s, k, i) => s + Math.max(Math.max(1, Math.min(cols, k)) * 2.4 * r + 12, textWidth(T[i], F.small) + 28), 0) + 40;
  // Too wide: a little smaller, then more rows, then smaller still.
  for (let k = 0; k < 30 && Math.max(wide(sides), wide(was)) > W; k++) {
    if (r > r0 * 0.85) r *= 0.96; else if (cols > 2) cols--; else if (r > 14) r *= 0.96;
  }
  const rows = Math.ceil((o.most ?? Math.max(o.take.length, n - o.take.length, o.from?.length ?? 0, n - (o.from?.length ?? n))) / cols) || 1;
  const head = F.small * 1.7, bh = head + rows * 2.4 * r + 14, pad = 14;
  const lay = (take) => {
    const inT = items.filter((v) => take.map(String).includes(String(v))), out = items.filter((v) => !inT.includes(v));
    const need = (k) => Math.max(1, Math.min(cols, k)) * 2.4 * r + 12;
    const a = Math.max(need(inT.length), textWidth(T[0], F.small) + 28), b = Math.max(need(out.length), textWidth(T[1], F.small) + 28);
    const tw = a + b + 12, x0 = cx - tw / 2, at = {};
    const put = (list, mx) => list.forEach((v, i) => {
      const ri = Math.floor(i / cols), nr = Math.min(cols, list.length - ri * cols);
      at[v] = { x: rowXs(mx, nr, 2 * r, 0.4 * r)[i - ri * cols], y: y + pad + head + r * 1.2 + ri * 2.4 * r };
    });
    put(inT, x0 + a / 2); put(out, x0 + a + 12 + b / 2);
    return { inT, out, a, b, tw, x0, at };
  };
  const N = lay(o.take), P = o.from ? lay(o.from) : null, d0 = o.d ?? TIME.first;
  const team = { x: N.x0, y: y + pad, w: N.a, h: bh }, rest = { x: N.x0 + N.a + 12, y: y + pad, w: N.b, h: bh };
  const c = colOf(TONE.group), box = { x: N.x0 - pad, y, w: N.tw + 2 * pad, h: bh + 2 * pad };
  let svg = rect(box.x, box.y, box.w, box.h, 34, mix(INK, 3, 'transparent'), { stroke: LINE, sw: 2.5 });
  const teamRing = rect(team.x, team.y, team.w, team.h, 24, mix(c, 14, 'transparent'), { stroke: c, sw: 3.5 });
  let gA = appear(teamRing, o.m, { d: 0 }) + label(team.x + team.w / 2, team.y + head * 0.85, T[0], { size: F.small, tone: TONE.group });
  let gB = label(rest.x + rest.w / 2, rest.y + head * 0.85, T[1], { size: F.small, tone: 'muted' });
  items.forEach((v, i) => {
    const inside = N.inT.includes(v), to = N.at[v];
    let one = token(to.x, to.y, v, { r, tone: inside ? TONE.group : TONE.option }).svg;
    if (P && o.m) {
      const was = P.inT.includes(v);
      if (was !== inside) {
        one += vanish(token(to.x, to.y, v, { r, tone: was ? TONE.group : TONE.option }).svg, o.m, { d: d0 + 0.5, dur: 0.25 });
      }
      one = fly(one, P.at[v], to, o.m, { d: d0 + i * 0.06, dur: 0.7, arc: (was === inside ? 0 : inside ? 1 : -1) * r * 1.7 });
    }
    if (inside) gA += one; else gB += one;
  });
  svg += narr('group', gA) + narr('left', gB);
  return { svg: narr(o.narr === undefined ? 'swap' : o.narr, svg, { dim: o.dim }), box, team, rest, at: N.at };
}

/**
 * Case rows, top y, ids case-<i>; the working on the right (under, on a phone), ids product-<i>.
 * rows: { items, math, label, ring, away, dim }. o: f, r, w, land, m, d. Returns boxes, resultPts.
 */
export function caseRows(cx, y, rows, o = {}) {
  const F = o.f ?? SIDE, r = o.r ?? F.r * 0.82, W = o.w ?? F.W ?? 528, pad = 10, stack = o.stack ?? F.phone, size = o.size ?? F.text;
  let cy = y, svg = '';
  const boxes = [], resultPts = [], d0 = o.d ?? TIME.first, x0 = cx - W / 2 + 8;
  const iw = Math.max(...rows.map((R) => R.items.length * 2.35 * r));
  rows.forEach((R, i) => {
    const toks = R.items.map(asItem), mh = R.math && stack ? size * 1.7 : 0, lh = R.label ? F.small * 1.25 : 0;
    const box = { x: x0, y: cy, w: W - 16, h: 2 * pad + lh + 2 * r + 4 + mh }, d = d0 + i * 0.3;
    let one = rect(box.x, box.y, box.w, box.h, 18, mix(INK, 4, 'transparent'), { stroke: LINE, sw: 1.5 });
    if (R.ring) one += ring(box, { pad: 0, round: 18, tone: R.tone ?? TONE.group, m: o.m, d }).svg;
    const tx = stack || !R.math ? cx : x0 + pad + iw / 2, ty = cy + pad + lh + r;
    if (R.label) one += label(tx, cy + pad + F.small * 0.8, R.label, { size: F.small, tone: 'muted' });
    rowXs(tx, toks.length, 2 * r, r * 0.35).forEach((x, k) => {
      const t = token(x, ty, toks[k].v, { r, tone: toks[k].tone, text: toks[k].text, ghost: toks[k].ghost }).svg;
      one += o.land ? pop(t, o.m, { d: d + k * 0.1 }) : t;
    });
    let rp = { x: tx, y: ty };
    if (R.math) {
      const mw = stack ? W - 40 : W - iw - 40;
      const mx = formula(stack ? cx : x0 + pad + iw + 8 + mw / 2, stack ? ty + r + size * 1.2 : ty + size * 0.36, R.math, { size, w: mw });
      rp = { x: mx.box.x + mx.w - 14, y: mx.pt.y };
      one += narr(`product-${i}`, o.land ? appear(mx.svg, o.m, { d: d + 0.4 }) : mx.svg);
    }
    if (R.away) one = fallAway(one, o.m, { d, drop: 10 });
    svg += narr(R.narr ?? `case-${i}`, one, { dim: R.dim });
    boxes.push(box); resultPts.push(rp);
    cy += box.h + 14;
  });
  return { svg: g(o, svg), box: union(boxes), boxes, resultPts };
}

// -- Bars, rules, route, controls ---------------------------------------------------------------------------------

/**
 * Bars on one scale, top y, ids bar-<i>. list: { label, value, text, tone, from (its length falls or grows from it), dim }.
 * o: f, w, max, m, d, log (lengths by powers of 10).
 */
export function bars(cx, y, list, o = {}) {
  const F = o.f ?? SIDE, W = o.w ?? (F.W ?? 528) - 16, x = cx - W / 2, h = F.phone ? 24 : 30, L = lookOf();
  const mx = o.max ?? Math.max(...list.map((b) => Math.max(b.value, b.from ?? 0)));
  const len = (v) => Math.max(7, W * (o.log ? Math.log10(Math.max(1, v)) / Math.log10(mx) : v / mx));
  let svg = '', cy = y;
  const boxes = [];
  list.forEach((b, i) => {
    const c = colOf(b.tone ?? TONE.option), by = cy + F.label + 12, w = len(b.value), d = (o.d ?? TIME.first) + i * 0.3, rx = 8 * L.radius;
    let one = label(x, cy + F.label, b.label, { size: F.label, anchor: 'start' });
    const txt = b.text ?? fmtIN(b.value), to = { size: F.text, num: true, anchor: 'end' };
    one += b.from != null && !b.text ? countTo(x + W, cy + F.label, b.value, o.m, { ...to, from: b.from, d, dur: 0.7 }) : label(x + W, cy + F.label, txt, to);
    one += rect(x, by, W, h, rx, mix(INK, 5, 'transparent'), { stroke: LINE, sw: 1.5 });
    let bar = (L.lip ? rect(x, by + 3, w, h, Math.min(rx, w / 2), shade(c)) : '') + rect(x, by, w, h, Math.min(rx, w / 2), c)
      + (w > 22 ? rect(x + 5, by + 5, w - 10, h - 10, Math.max(2, rx - 4), glossOf(c, 88)) : '');
    if (b.from != null) bar = anim('len', bar, o.m, { d, dur: 0.7, vars: { k: sec(len(b.from) / w) } });
    one += bar;
    svg += narr(b.narr ?? `bar-${i}`, one, { dim: b.dim });
    boxes.push({ x, y: cy, w: W, h: by + h + 3 - cy });
    cy = by + h + 18;
  });
  return { svg: g(o, svg), box: union(boxes), boxes };
}

/** A rule card, top y. spec: { name, math, when }. o: f, w, tone, lit, pop, d, m, narr ('rule'). */
export function rule(cx, y, spec, o = {}) {
  const F = o.f ?? SIDE, size = o.size ?? F.math, c = colOf(o.tone ?? TONE.group), t = o.tone ?? TONE.group, L = lookOf();
  const P = formula(0, 0, spec.math, { size });
  const hh = spec.name ? F.small * 1.7 : 0, wh = spec.when ? F.small * 1.4 : 0;
  const w = o.w ?? Math.max(P.w + 34, spec.name ? textWidth(spec.name, F.small) + 30 : 0, spec.when ? textWidth(spec.when, F.small) + 24 : 0);
  const M = formula(0, 0, spec.math, { size, w: w - 16 }), h = hh + M.h + 18 + wh, x = cx - w / 2, rx = 14 * L.radius;
  let svg = (L.lip ? rect(x, y + 4 * L.lip, w, h, rx, shade(mix(c, 50), 72)) : '')
    + rect(x, y, w, h, rx, SURF, { stroke: o.lit ? 'var(--sim-accent)' : c, sw: o.lit ? 3.5 : 2.2 });
  if (spec.name) {
    const r = Math.min(rx, hh / 2);
    svg += `<path d="M${f(x)} ${f(y + hh)}V${f(y + r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}H${f(x + w - r)}Q${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + r)}V${f(y + hh)}Z" style="fill:${c}"/>`
      + `<path d="M${f(x + r)} ${f(y + 3.5)}H${f(x + w - r)}" style="fill:none;stroke:${glossOf(c, 70)};stroke-width:2;stroke-linecap:round"/>`
      + label(cx, y + hh * 0.5 + F.small * 0.36, spec.name, { size: F.small, col: inkVar(t) });
  }
  svg += formula(cx, y + hh + 9 - M.top, spec.math, { size, w: w - 16 }).svg;
  if (spec.when) svg += label(cx, y + h - 8, spec.when, { size: F.small, tone: 'muted' });
  if (o.pop) svg = pop(svg, o.m, { d: o.d });
  return { svg: narr(o.narr === undefined ? 'rule' : o.narr, svg, { dim: o.dim }), box: { x, y, w, h: h + 4 }, pt: { x: cx, y: y + h / 2 } };
}

/**
 * The three questions as a route with four ends, top y. o: f, w, upto (1..3 questions), fresh (that question
 * draws now; true: all in turn), path ('C' | 'R' | 'N' | 'P': that end lit, the rest dim), m. Ids q-1..3, end-c/r/n/p.
 */
export function questions(cx, y, o = {}) {
  const F = o.f ?? SIDE, W = Math.min(o.w ?? F.W ?? 528, 470), upto = o.upto ?? 3, size = F.small, x0 = cx - W / 2;
  const qw = Math.max(textWidth('Does order matter?', size) + 28, W * 0.42), ew = Math.min(112, W - qw - 46), h = size * 2.3, dy = h + (F.phone ? 44 : 30);
  const qx = x0 + qw / 2 + 2, ex = x0 + W - ew / 2 - 2;
  const Q = ['Does order matter?', 'May things repeat?', 'All or some?'];
  const ENDS = [['C', 'C(n,r)', 'no'], ['R', 'n^r', 'yes'], ['N', 'n!', 'all'], ['P', 'P(n,r)', 'some']], DOWN = ['yes', 'no', 'some'];
  const depth = { C: 1, R: 2, N: 3, P: 3 }[o.path];
  let svg = '', bottom = y;
  for (let i = 0; i < upto; i++) {
    const cy = y + h / 2 + i * dy, fresh = o.fresh === true || o.fresh === i + 1, d = (o.fresh === true ? i * 0.65 : 0) + (o.d ?? TIME.first);
    const m = fresh ? o.m : null, dim = !!(depth && i >= depth), c = colOf(depth && !dim ? 'accent' : TONE.option);
    let q = rect(qx - qw / 2, cy - h / 2 + 4, qw, h, h * 0.35, shade(mix(c, 40), 70))
      + rect(qx - qw / 2, cy - h / 2, qw, h, h * 0.35, mix(c, 15), { stroke: c, sw: 2.5 }) + label(qx, cy + size * 0.36, Q[i], { size });
    svg += narr(`q-${i + 1}`, pop(q, m, { d }), { dim });
    const end = (k, ey, fromX, fromY) => {
      const [key, math, word] = ENDS[k], lit = o.path === key, off = !!o.path && !lit, ec = colOf(lit ? 'accent' : TONE.group);
      const line = fromY === ey ? `M${f(fromX)} ${f(ey)}H${f(ex - ew / 2 - 3)}` : `M${f(fromX)} ${f(fromY)}V${f(ey - 12)}Q${f(fromX)} ${f(ey)} ${f(fromX + 12)} ${f(ey)}H${f(ex - ew / 2 - 3)}`;
      let e = drawn(line, lit ? ec : MUTED, 3, m, { d: d + 0.2, dur: 0.35 })
        + appear(label(fromY === ey ? (fromX + ex - ew / 2) / 2 : fromX + 12, fromY === ey ? ey - 7 : ey - 10, word, { size, tone: 'muted', anchor: fromY === ey ? 'middle' : 'start' }), m, { d: d + 0.35 });
      e += pop(rect(ex - ew / 2, ey - h / 2, ew, h, h / 2, mix(ec, lit ? 30 : 16), { stroke: ec, sw: lit ? 3.5 : 2.2 }) + formula(ex, ey + size * 0.4, math, { size: size * 1.2 }).svg, m, { d: d + 0.4 });
      svg += narr(`end-${key.toLowerCase()}`, e, { dim: off });
      bottom = Math.max(bottom, ey + h / 2 + 4);
    };
    end(i, cy, qx + qw / 2, cy);
    if (i === 2) end(3, cy + dy, qx, cy + h / 2 + 4);
    else if (i + 1 < upto) {
      const on = depth && depth > i + 1;
      svg += narr(null, drawn(`M${f(qx)} ${f(cy + h / 2 + 4)}V${f(cy + dy - h / 2 - 3)}`, on ? 'var(--sim-accent)' : MUTED, 3, m, { d: d + 0.3, dur: 0.35 })
        + label(qx + 12, cy + dy / 2 + size * 0.36, DOWN[i], { size, tone: 'muted', anchor: 'start' }), { dim: !!depth && !on });
    }
  }
  return { svg: g(o, svg), box: { x: x0, y, w: W, h: bottom - y } };
}

/** A control inside the figure, top y: at least frame.tap tall. Hit-test its box with hitAt. o: f, w, on, dim, narr. */
export function button(cx, y, text, o = {}) {
  const F = o.f ?? SIDE, h = F.tap, w = o.w ?? Math.max(h * 1.4, textWidth(text, F.label) + 36), c = colOf(o.on ? TONE.filled : 'accent');
  const L = lookOf(), rx = (h / 2 - 3) * L.radius;
  const svg = `<g class="cc-btn">${L.lip ? rect(cx - w / 2, y + 4, w, h - 4, rx, shade(c)) : ''}${rect(cx - w / 2, y, w, h - 4, rx, c)}`
    + `${label(cx, y + (h - 4) / 2 + F.label * 0.36, text, { size: F.label, col: o.on ? inkVar(TONE.filled) : 'var(--sim-ink-on-accent, var(--sim-bg-deep))' })}</g>`;
  return { svg: g(o, svg), box: { x: cx - w / 2, y, w, h } };
}

// -- Pairs, arrows, tree ------------------------------------------------------------------------------------------

function arrow(p, q, c, w = 3.5) {
  const a = Math.atan2(q.y - p.y, q.x - p.x), s = 12;
  const at = (k) => ({ x: q.x - s * Math.cos(a + k), y: q.y - s * Math.sin(a + k) }), l = at(0.5), r = at(-0.5);
  return path(`M${f(p.x)} ${f(p.y)}L${f(q.x - s * 0.7 * Math.cos(a))} ${f(q.y - s * 0.7 * Math.sin(a))}`, c, w)
    + path(`M${f(q.x)} ${f(q.y)}L${f(l.x)} ${f(l.y)}L${f(r.x)} ${f(r.y)}Z`, c, 1, { fill: c });
}

/**
 * Points and the lines of their pairs, top y, in a size x size box (n on a circle, so no three in a line).
 * o: f, size, names, show ('all' | 'none' | 'sides' | [[i, j]]), lit ('sides' | 'diagonals' | [[i, j]]),
 * away ('sides': they dim and fall out of the count), pair ([i, j]: that line lit), twin ([i, j]: the arrows
 * AB and BA slide into that one line), draw (lines draw on in turn), d, m. Ids points, pair, lines, sides, diagonals.
 */
export function pairs(cx, y, n, o = {}) {
  const F = o.f ?? SIDE, S = o.size ?? (F.phone ? 280 : 290), r = o.r ?? Math.min(F.r, (S * 0.9) / n), R = S / 2 - r - 8;
  const C = { x: cx, y: y + S / 2 }, names = o.names ?? 'ABCDEFGHIJKL'.slice(0, n).split('');
  const pts = Array.from({ length: n }, (_, i) => ({ x: C.x + R * Math.sin((i / n) * Math.PI * 2), y: C.y - R * Math.cos((i / n) * Math.PI * 2) }));
  const all = selections(Array.from({ length: n }, (_, i) => i), 2);
  const side = ([i, j]) => j - i === 1 || (i === 0 && j === n - 1);
  const within = (set, p) => (set === 'all' ? true : set === 'sides' ? side(p) : set === 'diagonals' ? !side(p)
    : Array.isArray(set) ? set.some((q) => q.slice().sort((a, b) => a - b).join() === p.join()) : false);
  const shown = all.filter((p) => within(o.show ?? 'all', p)), lag = lagFor(shown.length, { lag: o.lag ?? 0.14 }), d0 = o.d ?? TIME.first;
  const hot = o.pair ?? o.twin, G = { sides: '', diagonals: '', pair: '' };
  shown.forEach((p, k) => {
    const a = pts[p[0]], b = pts[p[1]], isPair = !!hot && within([hot], p), s = side(p), away = o.away && within(o.away, p);
    const lit = o.lit ? within(o.lit, p) : true;
    const c = away ? MUTED : isPair ? 'var(--sim-accent)' : colOf(s ? TONE.group : TONE.filled), d = `M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}`;
    let one;
    if (away) {
      const full = path(d, colOf(TONE.group), 4), mx = (a.x + b.x) / 2 - C.x, my = (a.y + b.y) / 2 - C.y, l = Math.hypot(mx, my) || 1;
      one = narr(null, path(d, MUTED, 3, { dash: '6 7' }), { dim: true }) + vanish(full, o.m, { d: d0 + k * 0.04, dur: 0.7, dx: (mx / l) * 34, dy: (my / l) * 34 + 20 });
    } else {
      const w = isPair ? 6 : 4;
      one = o.twin && isPair ? appear(path(d, c, w), o.m, { d: d0 + 0.5 }) : o.draw ? drawn(d, c, w, o.m, { d: d0 + k * lag, dur: 0.5 }) : path(d, c, w);
      if (!lit) one = narr(null, one, { dim: true });
    }
    G[isPair ? 'pair' : s ? 'sides' : 'diagonals'] += one;
  });
  let svg = narr('lines', (G.sides ? narr('sides', G.sides) : '') + (G.diagonals ? narr('diagonals', G.diagonals) : '') + (G.pair ? narr('pair', G.pair) : ''));
  if (o.twin && o.m) {
    const [i, j] = o.twin, a = pts[i], b = pts[j], l = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / l, uy = (b.y - a.y) / l;
    const s = { x: a.x + ux * (r + 3), y: a.y + uy * (r + 3) }, e = { x: b.x - ux * (r + 3), y: b.y - uy * (r + 3) };
    for (const [p, q, k, t] of [[s, e, 1, 1], [e, s, -1, 3]]) {
      const nx = -uy * 16 * k, ny = ux * 16 * k, sh = (v) => ({ x: v.x + nx, y: v.y + ny });
      svg += vanish(arrow(sh(p), sh(q), colOf(t)), o.m, { d: d0 + 0.2, dur: 0.6, dx: -nx, dy: -ny });
    }
  }
  svg += narr('points', pts.map((p, i) => token(p.x, p.y, names[i], { r }).svg).join(''));
  return { svg: g(o, svg), box: { x: cx - S / 2, y, w: S, h: S }, pts, sides: all.filter(side).length, total: all.length };
}

/**
 * The choice tree (SimChance treeLayout + treeSvg, probs off), top y. levels: [[...names], [...names]].
 * o: f, w, h, grow (true | k: the levels from k grow now), count (1, 2, 3 at the ends), path, fold (it dims: the
 * slots take over, fly them from levelPts), d, m, narr ('tree'). Returns pts by level, ends, levelPts.
 */
export function tree(cx, y, levels, o = {}) {
  const F = o.f ?? SIDE, W = o.w ?? (F.W ?? 528), ends = times(levels.map((l) => l.length));
  const H = o.h ?? Math.min(ends * 48, F.phone ? 300 : 290), extra = o.count ? 24 : 0;
  const T = treeLayout(levels.map((l) => l.map((v) => ({ text: String(v) }))), { rect: { x: cx - W / 2, y, w: W - extra, h: H } });
  const K = treeSvg(T, { probs: false, path: o.path, grow: !!o.m && !!o.grow });
  const d0 = o.d ?? TIME.first, from = typeof o.grow === 'number' ? o.grow : 0, before = Math.max(0, from - 1) * 0.45;
  let body = K.svg.replace(/<circle[^>]*;opacity:[^>]*\/>/g, '');   // flat tokens: no gloss dot
  if (o.m && o.grow) body = body.replace(/--d:(-?[\d.]+(?:e-?\d+)?)s/g, (_, d) => `--d:${sec(Number(d) - before + d0 - o.m.t)}s`);
  let svg = `<g class="cc-tree${o.m?.hold ? ' cc-hold-all' : ''}">${body}</g>`;
  if (o.count) {
    T.leaves.forEach((p, i) => {
      const n = label(p.x + 30, p.y + 6, String(i + 1), { size: Math.max(17, F.small), tone: TONE.filled, anchor: 'start', num: true });
      svg += o.grow ? appear(n, o.m, { d: d0 + levels.length * 0.45 + 0.2 + i * Math.min(0.15, 1 / ends) }) : n;
    });
  }
  if (o.fold) svg = dimTo(svg, o.m, { d: d0 });
  const pts = levels.map((_, d) => T.nodes.filter((p) => p.depth === d + 1).map((p) => ({ x: p.x, y: p.y })));
  return {
    svg: narr(o.narr === undefined ? 'tree' : o.narr, svg, { dim: o.dim }), box: { x: cx - W / 2, y, w: W, h: H },
    pts, ends: T.leaves, levelPts: pts.map((ps) => ({ x: ps[0].x, y: ps.reduce((a, p) => a + p.y, 0) / ps.length })),
  };
}

// -- CSS ----------------------------------------------------------------------------------------------------------

/** Add to css(). */
export const COUNT_CAST_CSS = `
svg .cc-fly, svg .cc-pop, svg .cc-in, svg .cc-gone, svg .cc-until, svg .cc-tick, svg .cc-fall, svg .cc-len {
  animation-duration: var(--dur, 0.6s); animation-delay: var(--d, 0s); animation-fill-mode: both;
}
svg .cc-fly, svg .cc-pop, svg .cc-away { transform-box: fill-box; transform-origin: center; }
svg .cc-fly { animation-name: cc-fly; }
@keyframes cc-fly {
  from { transform: translate(var(--fx), var(--fy)); animation-timing-function: ease-in; }
  50% { transform: translate(var(--mx), var(--my)) scale(1.07); animation-timing-function: ease-out; }
  to { transform: none; }
}
svg .cc-pop { animation-name: cc-pop; animation-timing-function: ease-out; }
@keyframes cc-pop { from { opacity: 0; transform: scale(0.7); } 65% { opacity: 1; transform: scale(1.07); } to { opacity: 1; transform: none; } }
svg .cc-in { animation-name: cc-in; animation-timing-function: ease; }
@keyframes cc-in { from { opacity: 0; } to { opacity: 1; } }
svg .cc-gone { opacity: 0; animation-name: cc-gone; animation-timing-function: ease-in-out; }
@keyframes cc-gone { from { opacity: 1; transform: none; } to { opacity: 0; transform: translate(var(--ax), var(--ay)); } }
svg .cc-until { opacity: 0; animation-name: cc-hide; animation-timing-function: step-end; }
@keyframes cc-hide { from { opacity: 1; } to { opacity: 0; } }
svg .cc-tick { opacity: 0; animation-name: cc-show; animation-fill-mode: none; animation-timing-function: linear; }
@keyframes cc-show { from { opacity: 1; } to { opacity: 1; } }
svg .cc-away { opacity: var(--op); transform: translate(var(--ax), var(--ay)) rotate(var(--rot)); }
svg .cc-fall { animation-name: cc-fall; animation-timing-function: ease-in; }
@keyframes cc-fall { from { opacity: 1; transform: none; } }
svg .cc-draw > path { stroke-dasharray: 1 1; stroke-dashoffset: 0; animation: cc-draw var(--dur, 0.5s) ease both; animation-delay: var(--d, 0s); }
@keyframes cc-draw { from { stroke-dashoffset: 1; opacity: 0; } 4% { opacity: 1; } to { stroke-dashoffset: 0; opacity: 1; } }
svg .cc-len { transform-box: fill-box; transform-origin: left center; animation-name: cc-len; animation-timing-function: ease-in-out; }
@keyframes cc-len { from { transform: scaleX(var(--k)); } to { transform: none; } }
svg .cc-hold, svg .cc-hold > path, svg .cc-hold-all * { animation-play-state: paused !important; }
svg .cc-tree text { font-size: 20px !important; }
svg .cc-btn { cursor: pointer; }
@media (prefers-reduced-motion: reduce) {
  svg [class*="cc-"], svg .cc-draw > path, svg .cc-tree * { animation: none !important; stroke-dashoffset: 0 !important; }
}
`;
