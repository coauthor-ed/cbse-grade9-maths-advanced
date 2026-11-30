/**
 * ModulusGraphScene - blk-l05-s04 "The modulus function" (3 beats). SvgScene + shared/RelCast plane parts.
 * f(x) = |x| computed in code (Math.abs): the tags, the two half-lines and the range all come from it.
 * Plane side x -4..4 (>= 60% of the width, the dots at +-3 clear of the card edge), phone x -3..3; y -1..5
 * (equal units, graph paper, no heavy grid lines: f.major 1000).
 *   b1 (STEP rule) the two-case rule chip (side: right strip; phone: under the plane): "|x| = x when x >= 0" /
 *      "|x| = -x when x < 0" (>= and < in a 'Sim Math' tspan); the points (-3, 3) and (3, 3) land with tags
 *      "|-3| = 3" and "|3| = 3".
 *   b2 (STEP shape) the right half-line y = x for x >= 0 draws from O (arrow at its end), then the left
 *      half-line y = -x for x < 0; the corner at O; tag "f(x) = |x|" above the V. Each rule row lights with its
 *      half-line (the rows sit inside the right / left groups).
 *   b3 (STEP range) domain band on the whole x-axis (tone 5); range band from 0 up (tone 3, filled dot at 0,
 *      arrow up); faint drops from the V across to the y-axis; chips "domain = all real numbers",
 *      "range = [0, inf)" (inside dom-band / ran-band).
 * Side 680 x 420: plane left-centre, one chip column on the right. Phone 380 x 520: plane full width, chips under.
 * data-narr: rule, pt-m3-3, pt-3-3, right, left, name, graph, dom-band, ran-band, drops.
 * Narration focus ids: rule pt-m3-3 pt-3-3 right left dom-band ran-band.
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { mathSvg, textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, textOf, arriving, planeFor, plane, graph, project, band, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212', INF = '\u221e', GE = '\u2265';
const fx = (x) => Math.abs(x);
const XN = [-3, 3];
const PTS = XN.map((x) => [x, fx(x)]);
// The range: the lowest value of |x| over the plane (at O) up without end; sampled, not typed.
const LOW = Math.min(...Array.from({ length: 61 }, (_, i) => fx(-3 + i * 0.1)));
const DROPS = [-2, 1, 2.5];
const FOCUS_IDS = ['rule', 'pt-m3-3', 'pt-3-3', 'right', 'left', 'dom-band', 'ran-band'];

const SM = (s) => `<tspan style="font-family:'Sim Math', var(--sim-font), sans-serif">${s}</tspan>`;
const IT = (s) => `<tspan style="font-style:italic">${s}</tspan>`;
const num = (v) => (v < 0 ? MINUS : '') + fmtCoord(Math.abs(v));
const idOf = (x, y) => `pt-${String(x).replace('-', 'm')}-${String(y).replace('-', 'm')}`;
const f1 = (v) => v.toFixed(1);
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';

function dot(f, x, y, o = {}) {
  const p = f.toPx(x, y), r = o.r ?? 8;
  let s = `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r + 6)}" style="fill:var(--sim-series-1);opacity:0.2"/>`;
  if (o.lit) s += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r + 8)}" style="fill:none;stroke:var(--sim-accent);stroke-width:3"/>`;
  s += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r)}" style="fill:var(--sim-series-1);stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
  return o.dim ? `<g style="opacity:0.38">${s}</g>` : s;
}
function txt(x, y, body, o = {}) {
  return `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${o.anchor ?? 'middle'}" style="fill:${o.col ?? 'var(--sim-label)'};font-size:${o.size}px;font-weight:${o.weight ?? 700};white-space:pre;${HALO}">${body}</text>`;
}
const pop = (d, inner) => (d == null ? inner : `<g class="spl-pop" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const fade = (d, inner) => (d == null ? inner : `<g class="spl-in" style="--d:${d.toFixed(2)}s">${inner}</g>`);

function chip(x, y, rows, o = {}) {
  const pad = 12, w = o.w ?? Math.max(...rows.map((r) => textWidth(r.plain, r.size))) + pad * 2;
  const lh = rows.map((r) => r.size * 1.4), h = lh.reduce((s, v) => s + v, 0) + pad * 1.2;
  let s = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.rim ?? 'var(--sim-label-muted)'};stroke-width:2;opacity:0.96"/>`;
  let cy = y + pad * 0.6;
  rows.forEach((r, i) => {
    cy += lh[i];
    s += `<text x="${f1(x + pad)}" y="${f1(cy - r.size * 0.3)}" style="fill:${r.col ?? 'var(--sim-label)'};font-size:${r.size}px;font-weight:700;white-space:pre">${r.body}</text>`;
  });
  return { svg: s, w, h };
}

export class ModulusGraphScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph of f(x) = |x|, the modulus function, on graph paper. The rule: |x| = x when x is 0 or more, and |x| = -x when x is negative; so |-3| = 3 and |3| = 3, the points (-3, 3) and (3, 3). For x of 0 or more the graph is the half-line y = x; for negative x it is y = -x; together a V with its corner at O. The domain band covers the whole x-axis; the range band runs from 0 upwards: the range is [0, infinity).';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return st.portrait ? 496 : 396; }

  _frame(st) {
    const f = st.portrait
      ? planeFor(st, [-3, 3], [-1, 5], { labelEvery: 2 })
      : planeFor(st, [-4, 4], [-1, 5], { right: 206, labelEvery: 2, alignX: 1 });
    f.major = 1000;
    return f;
  }

  _strip(st, f) {
    return st.portrait ? { x: 14, y: f.bottom + 2, w: st.W - 28 } : { x: st.W - 196, y: 24, w: 190 };
  }

  /** The rule rows: [right-case, left-case], each { svg } placed in the strip; phone one line each. */
  _rule(st, S, lit) {
    const P = st.portrait, size = P ? textOf(st).tag : 28, small = P ? size : 27;
    const rows = [
      { lead: `|${IT('x')}| = ${IT('x')}`, cond: `when ${IT('x')} ${SM(GE)} 0`, plain: '|x| = x when x >= 0' },
      { lead: `|${IT('x')}| = ${MINUS}${IT('x')}`, cond: `when ${IT('x')} ${SM('&lt;')} 0`, plain: '|x| = -x when x < 0' },
    ];
    const pad = 12;
    const rowH = P ? size * 1.6 : size * 1.3 + small * 1.3 + 16;
    const h = rowH * 2 + pad * 1.4;
    const box = `<rect x="${f1(S.x)}" y="${f1(S.y)}" width="${f1(S.w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-label-muted);stroke-width:2"/>`;
    const out = rows.map((r, i) => {
      const y = S.y + pad * 0.7 + rowH * i;
      const col = lit === i ? 'var(--sim-accent)' : 'var(--sim-label)';
      let s = '';
      if (lit === i) s += `<rect x="${f1(S.x + 5)}" y="${f1(y + 2)}" width="5" height="${f1(rowH - 6)}" rx="2.5" style="fill:var(--sim-accent)"/>`;
      if (P) {
        s += `<text x="${f1(S.x + pad + 4)}" y="${f1(y + size * 1.1)}" style="fill:${col};font-size:${size}px;font-weight:700;white-space:pre">${r.lead}  <tspan style="fill:var(--sim-label-muted)">${r.cond}</tspan></text>`;
      } else {
        s += `<text x="${f1(S.x + pad + 4)}" y="${f1(y + size * 1.05)}" style="fill:${col};font-size:${size}px;font-weight:700;white-space:pre">${r.lead}</text>`;
        s += `<text x="${f1(S.x + pad + 4)}" y="${f1(y + size * 1.05 + small * 1.3)}" style="fill:var(--sim-label-muted);font-size:${small}px;font-weight:700;white-space:pre">${r.cond}</text>`;
      }
      return s;
    });
    return { box, rows: out, h, width: Math.max(...rows.map((r) => textWidth(r.plain, size))) };
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const at = (d) => (fr == null ? null : fr + d);
    const P = st.portrait, T = textOf(st), f = this._frame(st), S = this._strip(st, f);
    const tag = P ? T.tag : 28;
    let svg = plane(f);
    const tagOf = ([x, y]) => {
      // Above the point, pulled in towards the y-axis (the point sits on the plot edge).
      const p = f.toPx(x, y), s = `|${num(x)}| = ${num(y)}`, w = textWidth(s, tag);
      const cx = x < 0 ? p.x + w / 2 - 6 : p.x - w / 2 + 6;
      return txt(cx, p.y - 22, esc(s), { size: tag });
    };
    if (step === 0) {
      const R = this._rule(st, S, null);
      svg += narr('rule', fade(at(0), R.box + R.rows.join('')));
      PTS.forEach((Pt, i) => { svg += narr(idOf(Pt[0], Pt[1]), pop(at(0.8 + 0.8 * i), dot(f, Pt[0], Pt[1]) + tagOf(Pt))); });
    } else if (step === 1) {
      const R = this._rule(st, S, null);
      svg += fade(at(0), R.box);
      svg += narr('right', graph(f, fx, { from: 0, to: f.x1, ends: 'end', draw: at(0.2), dur: 0.9 }) + R.rows[0]);
      svg += narr('left', graph(f, fx, { from: f.x0, to: 0, ends: 'start', draw: at(1.3), dur: 0.9 }) + R.rows[1]);
      const n = f.toPx(0.35, 4.2);
      svg += narr('name', fade(at(2.3), mathSvg(n.x, n.y, 'f(x) = |x|', { size: tag, tone: 1, halo: true }).svg));
    } else {
      svg += narr('graph', graph(f, fx));
      let drops = '';
      DROPS.forEach((x, i) => { drops += project(f, [x, fx(x)], 'y', { draw: at(0.2 + 0.3 * i), dim: true }); });
      svg += narr('drops', `<g style="opacity:0.7">${drops}</g>`);
      const lo = num(LOW);
      let dc, rc;
      if (P) {
        dc = chip(S.x, S.y, [{ body: 'domain = all real numbers', plain: 'domain = all real numbers', size: tag, col: 'var(--sim-series-5-ink, var(--sim-series-5))' }], { w: S.w });
        rc = chip(S.x, S.y + dc.h + 8, [{ body: `range = [${lo}, ${SM(INF)})`, plain: `range = [${lo}, ${INF})`, size: tag, col: 'var(--sim-series-3-ink, var(--sim-series-3))' }], { w: S.w });
      } else {
        dc = chip(S.x, S.y + 20, [
          { body: 'domain =', plain: 'domain =', size: 28, col: 'var(--sim-series-5-ink, var(--sim-series-5))' },
          { body: 'all real', plain: 'all real', size: 27 },
          { body: 'numbers', plain: 'numbers', size: 27 },
        ], { w: S.w });
        rc = chip(S.x, S.y + 20 + dc.h + 18, [
          { body: 'range =', plain: 'range =', size: 28, col: 'var(--sim-series-3-ink, var(--sim-series-3))' },
          { body: `[${lo}, ${SM(INF)})`, plain: `[${lo}, ${INF})`, size: 30 },
        ], { w: S.w });
      }
      svg += narr('dom-band', band(f, [-Infinity, Infinity], 'x', { draw: at(0) }) + fade(at(0.1), dc.svg));
      svg += narr('ran-band', band(f, [LOW, Infinity], 'y', { draw: at(1.2) }) + fade(at(1.3), rc.svg));
    }
    return { svg };
  }

  testState() {
    return { points: PTS, low: LOW, focus: FOCUS_IDS };
  }
}
