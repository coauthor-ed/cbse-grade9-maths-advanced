/**
 * AntRuler - the L02 cast for the ant on a ruler (AntRulerScene). Plain functions that return SVG markup strings.
 *   ruler(R, o)        a flat ruler, 0 to 8 cm: R = { x0, cm (px per cm), top, h }. cm ticks numbered, half-cm and mm faint.
 *                      o: hot (a cm number drawn strong), dim, unit (the word cm after 8), num (false: no numbers)
 *   X(R, v)            the x of v cm on that ruler
 *   ant(x, gy, s, o)   a flat side-view ant (6 legs, no face) whose nose is at (x, gy) on the ground line. o: dim, cls, style
 *   antAt(s)           the same ant drawn at the origin (for a moving group)
 *   flag(x, gy, o)     a thin pole on the ground line with a series-2 pennant. o: h (pole height), dim
 *   hop(xa, xb, gy, h) the arc path of one hop (a parabola with peak h); hopH(w, max) a peak height for a hop w px wide
 *   word(x, y, text, o) an upright word label on the overlay (o: size, anchor, color, cls, style)
 *   walkCss(name, hops, gy) keyframes that move an ant (nose) along a chain of hops [{ xa, xb, h }] in equal times
 * Colours are tokens only. ASCII only.
 */
import { shade } from 'simulations/base/kit/SimSvg.js';

const n1 = (v) => (Math.round(v * 10) / 10).toString();

export const X = (R, v) => R.x0 + v * R.cm;

export function ruler(R, o = {}) {
  const l = R.x0 - 18, r = X(R, 8) + (o.unit === false ? 18 : 40), t = R.top, b = R.top + R.h;
  let svg = `<g style="${o.dim ? 'opacity:0.45;' : ''}">`;
  svg += `<rect x="${n1(l)}" y="${t}" width="${n1(r - l)}" height="${R.h}" rx="3" style="fill:color-mix(in oklab, var(--sim-label) 6%, var(--sim-bg-surface));stroke:var(--sim-stroke);stroke-width:2"/>`;
  let ticks = '', faint = '';
  for (let mm = 0; mm <= 80; mm++) {
    const x = n1(X(R, mm / 10));
    if (mm % 10 === 0) ticks += `M${x} ${t}v${Math.round(R.h * 0.34)}`;
    else if (mm % 5 === 0) faint += `M${x} ${t}v${Math.round(R.h * 0.24)}`;
    else if (R.cm >= 36) faint += `M${x} ${t}v${Math.round(R.h * 0.14)}`;
  }
  svg += `<path d="${faint}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:1;opacity:0.7"/>`;
  svg += `<path d="${ticks}" style="fill:none;stroke:var(--sim-label);stroke-width:2"/>`;
  if (o.num !== false) {
    const ny = n1(t + R.h * 0.78), fs = o.size ?? 26;
    for (let c = 0; c <= 8; c++) {
      const hot = o.hot === c;
      svg += `<text x="${n1(X(R, c))}" y="${ny}" text-anchor="middle" style="font-size:${hot ? fs + 4 : fs}px;fill:var(${hot ? '--sim-label' : '--sim-label-muted'})">${c}</text>`;
    }
    if (o.unit !== false) svg += `<text x="${n1(X(R, 8) + 23)}" y="${ny}" text-anchor="middle" style="font-size:${fs - 4 > 22 ? fs - 4 : 22}px;fill:var(--sim-label-muted)">cm</text>`;
  }
  return svg + '</g>';
}

/** The ant at the origin, facing right, nose at (0, 0), feet on y = 0. About 30 px long at s = 1. */
export function antAt(s = 1) {
  const legs = 'M-11 -7L-16 -3.5L-21 0M-9.5 -7L-10 -3L-11.5 0M-7.5 -7.5L-4 -3.5L-2 0'
    + 'M-10.5 -7L-13 -3L-15.5 0M-8.5 -7L-7 -3L-6.5 0M-7 -8L-1 -5L1.5 -1.5';
  return `<g transform="scale(${s})">`
    + `<path d="${legs}" style="fill:none;stroke:var(--sim-label);stroke-width:1.7;stroke-linejoin:round"/>`
    + '<path d="M-2.4 -12.6Q0 -18.5 4.2 -19.2" style="fill:none;stroke:var(--sim-label);stroke-width:1.5"/>'
    + '<ellipse cx="-20.5" cy="-8.6" rx="8.6" ry="6.2" style="fill:var(--sim-label)"/>'
    + '<circle cx="-12.4" cy="-8.4" r="2.2" style="fill:var(--sim-label)"/>'
    + '<ellipse cx="-8.4" cy="-8.8" rx="4.4" ry="3.4" style="fill:var(--sim-label)"/>'
    + '<circle cx="-2.6" cy="-10.2" r="3.7" style="fill:var(--sim-label)"/></g>';
}

export function ant(x, gy, s = 1, o = {}) {
  return `<g${o.cls ? ` class="${o.cls}"` : ''} style="transform:translate(${n1(x)}px,${n1(gy)}px);${o.dim ? 'opacity:0.45;' : ''}${o.style ?? ''}">${antAt(s)}</g>`;
}

export function flag(x, gy, o = {}) {
  const h = o.h ?? 90, c = 'var(--sim-series-2)', pw = o.w ?? 40, ph = Math.round(h * 0.32);
  return `<g style="${o.dim ? 'opacity:0.45;' : ''}">`
    + `<path d="M${n1(x)} ${n1(gy)}V${n1(gy - h)}" style="fill:none;stroke:var(--sim-label);stroke-width:2.5"/>`
    + `<path d="M${n1(x + 1)} ${n1(gy - h)}L${n1(x + pw)} ${n1(gy - h + ph / 2)}L${n1(x + 1)} ${n1(gy - h + ph)}Z" style="fill:color-mix(in oklab, ${c} 70%, var(--sim-bg-surface));stroke:${shade(c, 70)};stroke-width:2;stroke-linejoin:round"/>`
    + `<circle cx="${n1(x)}" cy="${n1(gy - h - 2)}" r="3" style="fill:var(--sim-label)"/></g>`;
}

export const hopH = (w, max = 70) => Math.max(6, Math.min(max, w * 0.4));

export function hop(xa, xb, gy, h) {
  return `M${n1(xa)} ${n1(gy)}Q${n1((xa + xb) / 2)} ${n1(gy - 2 * h)} ${n1(xb)} ${n1(gy)}`;
}

/** A rough path length for sv-draw. */
export const hopLen = (xa, xb, h) => Math.ceil(Math.hypot(xb - xa, 2.6 * h) + 4);

export function walkCss(name, hops, gy) {
  const n = hops.length, fr = [];
  hops.forEach((p, i) => {
    for (let j = i ? 1 : 0; j <= 8; j++) {
      const t = j / 8, x = p.xa + (p.xb - p.xa) * t, y = gy - 4 * p.h * t * (1 - t);
      fr.push(`${((i + t) / n * 100).toFixed(2)}% { transform: translate(${n1(x)}px, ${n1(y)}px); }`);
    }
  });
  return `@keyframes ${name} { ${fr.join(' ')} }`;
}

/** An upright word label (ProgKit's maths text sets runs of 1-2 letters in italic). */
export function word(x, y, text, o = {}) {
  const tr = o.anchor === 'start' ? 'translate(0,-50%)' : o.anchor === 'end' ? 'translate(-100%,-50%)' : 'translate(-50%,-50%)';
  return { over: `<span class="pk-lab${o.cls ? ' ' + o.cls : ''}" style="left:${n1(x)}px;top:${n1(y)}px;transform:${tr};font-size:${o.size ?? 26}px;color:${o.color ?? 'var(--sim-label)'}${o.style ? ';' + o.style : ''}">${text}</span>` };
}
