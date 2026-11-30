/**
 * IdentityScene - blk-l04-s05 "The identity function" (3 beats). SvgScene + shared/RelCast plane parts.
 * f(x) = x computed in code: the points, the line, the bands all come from the formula. Plane x -4..4,
 * y -4..4 (equal units, graph paper, numbers every 2).
 *   b1 (STEP points) a 2-row table chip x: -2 .. 2 / y: -2 .. 2 (table, computed; side: right strip; phone:
 *      under the plane); the five points land one by one (0.4 s each) as their columns flash (pts).
 *   b2 (STEP line) the line y = x draws on through the points (line), arrowheads at both ends; the table stays, dimmed;
 *      tag "f(x) = x" beside its upper end (inside the line group).
 *   b3 (STEP parts) domain band on the whole x-axis (dom-band, tone 5, arrows both ways), range band on the
 *      whole y-axis (ran-band, tone 3, arrows both ways); chips "domain = all real numbers" and
 *      "range = all real numbers" (each inside its band group, so it lights with its band).
 * Side 680 x 420: plane left-centre, one chip column on the right. Phone 380 x 520: plane full width, chips
 * under it. Cold landing (deep link, resume, Previous): each beat at rest.
 * data-narr: table, pts, pt-<x>-<y> (pt-m2-m2 .. pt-2-2), line, dom-band, ran-band.
 * Narration focus ids: pts line dom-band ran-band
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { mathSvg, textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, FRAME, textOf, stageFor, arriving, planeFor, plane, graph, band, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212';
const fx = (x) => x;
const XS = [-2, -1, 0, 1, 2];
const PTS = XS.map((x) => [x, fx(x)]);
const XR = [-4, 4], YR = [-4, 4];
const END = 3.6;   // the line runs to the frame corners; arrowheads stay inside the grid
const FOCUS_IDS = ['pts', 'line', 'dom-band', 'ran-band'];

const num = (v) => (v < 0 ? MINUS : '') + fmtCoord(Math.abs(v));
const idOf = (x, y) => `pt-${String(x).replace('-', 'm')}-${String(y).replace('-', 'm')}`;
const f1 = (v) => v.toFixed(1);
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';

/** A plane point: filled dot with a pale ring. */
function dot(f, x, y, o = {}) {
  const p = f.toPx(x, y), r = o.r ?? 8;
  let s = `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r + 6)}" style="fill:var(--sim-series-1);opacity:0.2"/>`;
  s += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r)}" style="fill:var(--sim-series-1);stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
  return s;
}
/** Text with a paper halo. body is markup (already escaped). */
function txt(x, y, body, o = {}) {
  return `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${o.anchor ?? 'middle'}" style="fill:${o.col ?? 'var(--sim-label)'};font-size:${o.size}px;font-weight:${o.weight ?? 700};white-space:pre;${HALO}">${body}</text>`;
}
const pop = (d, inner) => (d == null ? inner : `<g class="spl-pop" style="--d:${d.toFixed(2)}s">${inner}</g>`);
const fade = (d, inner) => (d == null ? inner : `<g class="spl-in" style="--d:${d.toFixed(2)}s">${inner}</g>`);

/** A 2-row table chip x / y for PTS (computed); fl = delay of column 0's flash (arrival only), each 0.4 s. */
function tableChip(st, S, size, fl) {
  const hw = st.portrait ? 44 : 36;
  const x0 = st.portrait ? S.x : S.x - 24, tw = st.portrait ? S.w : S.w + 24;
  const cw = (tw - hw - 8) / PTS.length, rh = size * 1.55, y0 = S.y;
  const h = rh * 2 + 8;
  let s = `<rect x="${f1(x0)}" y="${f1(y0)}" width="${f1(tw)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-label-muted);stroke-width:2"/>`;
  s += `<path d="M${f1(x0 + 8)} ${f1(y0 + 4 + rh)}H${f1(x0 + tw - 8)}M${f1(x0 + hw)} ${f1(y0 + 8)}V${f1(y0 + h - 8)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:1.5;opacity:0.6"/>`;
  const base = (row) => y0 + 4 + rh * row + rh * 0.5 + size * 0.36;
  s += txt(x0 + hw / 2, base(0), '<tspan style="font-style:italic">x</tspan>', { size, col: 'var(--sim-label-muted)' });
  s += txt(x0 + hw / 2, base(1), '<tspan style="font-style:italic">y</tspan>', { size, col: 'var(--sim-label-muted)' });
  PTS.forEach(([x, y], i) => {
    const cx = x0 + hw + 4 + cw * (i + 0.5);
    if (fl != null) s += `<rect class="spl-flash" style="--d:${(fl + 0.4 * i).toFixed(2)}s;--dur:0.4s;fill:var(--sim-accent);opacity:0" x="${f1(cx - cw / 2 + 2)}" y="${f1(y0 + 6)}" width="${f1(cw - 4)}" height="${f1(h - 12)}" rx="8"/>`;
    s += txt(cx, base(0), num(x), { size });
    s += txt(cx, base(1), num(y), { size, col: 'var(--sim-series-1-ink, var(--sim-series-1))' });
  });
  return { svg: s, h };
}

/** A chip: rounded paper box with rows [{ body (markup), plain (for width), col, size }]. */
function chip(x, y, rows, o = {}) {
  const pad = 12, w = o.w ?? Math.max(...rows.map((r) => textWidth(r.plain, r.size))) + pad * 2;
  const lh = rows.map((r) => r.size * 1.4), h = lh.reduce((s, v) => s + v, 0) + pad * 1.2;
  let s = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:var(--sim-label-muted);stroke-width:2;opacity:0.96"/>`;
  let cy = y + pad * 0.6;
  rows.forEach((r, i) => {
    cy += lh[i];
    s += `<text x="${f1(x + pad)}" y="${f1(cy - r.size * 0.3)}" style="fill:${r.col ?? 'var(--sim-label)'};font-size:${r.size}px;font-weight:700;white-space:pre">${r.body}</text>`;
  });
  return { svg: s, w, h };
}

export class IdentityScene extends SvgScene {
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.phone.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.phone.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph of the identity function f(x) = x on graph paper. The points (-2, -2), (-1, -1), (0, 0), (1, 1) and (2, 2) are plotted; they join into a straight line through the origin that goes on in both directions. Its projection on the x-axis is the whole x-axis and on the y-axis the whole y-axis: domain and range are all real numbers.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return stageFor(st); }

  _frame(st) {
    return st.portrait
      ? planeFor(st, XR, YR, { labelEvery: 2, ph: 380 })
      : planeFor(st, XR, YR, { right: 250, labelEvery: 2, alignX: 0.5 });
  }

  /** The strip: side = right column; phone = under the plane. */
  _strip(st, f) {
    return st.portrait ? { x: 14, y: f.bottom + 4, w: st.W - 28 } : { x: st.W - 238, y: 24, w: 226 };
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const at = (d) => (fr == null ? null : fr + d);
    const P = st.portrait, T = textOf(st), f = this._frame(st), S = this._strip(st, f);
    const tag = P ? T.tag : 28;
    let svg = plane(f);
    if (step === 0) {
      // The table (side: right strip; phone: under the plane); each point lands as its column flashes.
      const tb = tableChip(st, P ? S : { ...S, y: S.y + 40 }, tag, at(0.2));
      svg += narr('table', fade(at(0), tb.svg));
      let pts = '';
      PTS.forEach(([x, y], i) => { pts += narr(idOf(x, y), pop(at(0.2 + 0.4 * i), dot(f, x, y))); });
      svg += narr('pts', pts);
    } else if (step === 1) {
      // Just left of the line near its upper end (12 px left / down off the arrowhead), right of the y-axis.
      const e = f.toPx(3.3, 3.3);
      const name = mathSvg(e.x - 26, e.y + 16, 'f(x) = x', { size: tag, tone: 1, halo: true, anchor: 'end' }).svg;
      svg += narr('line', graph(f, fx, { from: -END, to: END, draw: at(0), dur: 1.3 }) + fade(at(1.4), name));
      svg += narr('pts', PTS.map(([x, y]) => dot(f, x, y)).join(''));
      // The table stays, quiet, so the points keep their coordinates in view.
      svg += narr('table', tableChip(st, P ? S : { ...S, y: S.y + 40 }, tag, null).svg, { dim: true });
    } else {
      svg += narr('line', graph(f, fx, { from: -END, to: END, dim: true }));
      const domCol = 'var(--sim-series-5-ink, var(--sim-series-5))', ranCol = 'var(--sim-series-3-ink, var(--sim-series-3))';
      let dc, rc;
      if (P) {
        dc = chip(S.x, S.y, [{ body: 'domain = all real numbers', plain: 'domain = all real numbers', size: tag, col: domCol }], { w: S.w });
        rc = chip(S.x, S.y + dc.h + 8, [{ body: 'range = all real numbers', plain: 'range = all real numbers', size: tag, col: ranCol }], { w: S.w });
      } else {
        dc = chip(S.x, S.y + 40, [
          { body: 'domain =', plain: 'domain =', size: 28, col: domCol },
          { body: 'all real numbers', plain: 'all real numbers', size: 27 },
        ], { w: S.w });
        rc = chip(S.x, S.y + 40 + dc.h + 22, [
          { body: 'range =', plain: 'range =', size: 28, col: ranCol },
          { body: 'all real numbers', plain: 'all real numbers', size: 27 },
        ], { w: S.w });
      }
      svg += narr('dom-band', band(f, [-Infinity, Infinity], 'x', { draw: at(0) }) + fade(at(0.1), dc.svg));
      svg += narr('ran-band', band(f, [-Infinity, Infinity], 'y', { draw: at(1.0) }) + fade(at(1.1), rc.svg));
    }
    return { svg };
  }

  testState() {
    return { points: PTS, domain: 'all real numbers', range: 'all real numbers', focus: FOCUS_IDS };
  }
}
