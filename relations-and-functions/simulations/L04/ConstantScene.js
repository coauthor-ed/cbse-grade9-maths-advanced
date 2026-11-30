/**
 * ConstantScene - blk-l04-s06 "A constant function" (3 beats). SvgScene + shared/RelCast plane parts.
 * f(x) = 3 computed in code: the points, the line, the meetings of the vertical line (meetingsAt) and the
 * range (the set of images of the drop points) all come from the formula. Plane x -4..4, y -1..5 (equal units;
 * phone x -3..3 so the plane fills the full-width stage).
 *   b1 (STEP points) a 2-row table chip x: -2, 0, 2 / y: 3, 3, 3 (table, computed; side: right strip; phone:
 *      under the plane); the points land one by one (0.4 s each) as their columns flash (pts).
 *   b2 (STEP line) the horizontal line y = 3 draws on through the points (line), arrowheads at
 *      both ends, tag "f(x) = 3" above its left end (inside the line group); then the vertical line x = 1 draws (vl),
 *      its one meeting ringed (computed); status "meets once" (count) in the strip (phone: under the plane).
 *   b3 (STEP range) the line stays solid; dashed drops from four points across to the y-axis, one after another,
 *      all ending on ONE foot (0, 3), ringed and tagged (feet-y); the domain band faint under the x-axis
 *      with a faint chip "domain = all real numbers" (dom); chip "range = {3}" (ran), computed.
 * Side 680 x 420: plane left-centre, one chip column on the right. Phone 380 x 520: plane full width, chips
 * under it. Cold landing (deep link, resume, Previous): each beat at rest.
 * data-narr: table, pts, pt-m2-3, pt-0-3, pt-2-3, line, vl, count, feet-y, dom, ran.
 * Narration focus ids: pts line vl feet-y ran
 * Completion: none (beat-driven, no learner action; every beat is complete at rest).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { mathSvg, textWidth, fmtCoord, meetingsAt, meetWords } from 'simulations/base/kit/SimPlaneSvg.js';
import { REL_CAST_CSS, FRAME, textOf, stageFor, arriving, planeFor, plane, graph, project, band, vline, narr } from '../shared/RelCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MINUS = '\u2212';
const C = 3;
const fx = () => C;
const XS = [-2, 0, 2];
const PTS = XS.map((x) => [x, fx(x)]);
const XR = [-4, 4], YR = [-1, 5];
// Phone: x -3..3 so the plane is square and fills the full-width stage (equal units).
const XR_PHONE = [-3, 3];
const K_LINE = 1;
const DROP_XS = [-2.5, -1, 1, 2.5];
// The range: the distinct images of the drop points (all the same: one foot).
const RANGE = [...new Set(DROP_XS.map(fx))];
const FOCUS_IDS = ['pts', 'line', 'vl', 'feet-y', 'ran'];

const num = (v) => (v < 0 ? MINUS : '') + fmtCoord(Math.abs(v));
const idOf = (x, y) => `pt-${String(x).replace('-', 'm')}-${String(y).replace('-', 'm')}`;
const f1 = (v) => v.toFixed(1);
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';
const ACC = 'var(--sim-accent)';
const DOM_COL = 'var(--sim-series-5-ink, var(--sim-series-5))', RAN_COL = 'var(--sim-series-3-ink, var(--sim-series-3))';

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
  let s = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.rim ?? 'var(--sim-label-muted)'};stroke-width:2;opacity:0.96"/>`;
  let cy = y + pad * 0.6;
  rows.forEach((r, i) => {
    cy += lh[i];
    s += `<text x="${f1(x + pad)}" y="${f1(cy - r.size * 0.3)}" style="fill:${r.col ?? 'var(--sim-label)'};font-size:${r.size}px;font-weight:700;white-space:pre">${r.body}</text>`;
  });
  return { svg: s, w, h };
}

export class ConstantScene extends SvgScene {
  static WIDTH = FRAME.side.WIDTH;
  static HEIGHT = FRAME.side.HEIGHT;
  static PORTRAIT_WIDTH = FRAME.phone.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = FRAME.phone.PORTRAIT_HEIGHT;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static ARIA_LABEL = 'Graph of the constant function f(x) = 3 on graph paper. The points (-2, 3), (0, 3) and (2, 3) are plotted; they join into a horizontal line 3 units above the x-axis. A vertical line x = 1 meets it once. Dashed lines from points of the graph across to the y-axis all end at the same place, (0, 3): the range is {3}. The domain is all real numbers.';

  css() { return REL_CAST_CSS; }

  stageHeight(st) { return stageFor(st); }

  _frame(st) {
    return st.portrait
      ? planeFor(st, XR_PHONE, YR, { labelEvery: 2 })
      : planeFor(st, XR, YR, { right: 236, labelEvery: 2, alignX: 0.5 });
  }

  /** The strip: side = right column; phone = under the plane. */
  _strip(st, f) {
    return st.portrait ? { x: 14, y: f.bottom + 6, w: st.W - 28 } : { x: st.W - 232, y: 24, w: 224 };
  }

  paint(st) {
    const step = Math.min(this.stepIndex ?? 0, 2);
    const fr = arriving(this, step) ? 0.2 : null;
    const at = (d) => (fr == null ? null : fr + d);
    const P = st.portrait, T = textOf(st), f = this._frame(st), S = this._strip(st, f);
    const tag = P ? T.tag : 28;
    const END = f.x1 - 0.4;
    let svg = plane(f);
    if (step === 0) {
      // The table (side: right strip; phone: under the plane); each point lands as its column flashes.
      const tb = tableChip(st, P ? S : { ...S, y: S.y + 40 }, tag, at(0.2));
      svg += narr('table', fade(at(0), tb.svg));
      let pts = '';
      PTS.forEach(([x, y], i) => { pts += narr(idOf(x, y), pop(at(0.2 + 0.4 * i), dot(f, x, y))); });
      svg += narr('pts', pts);
    } else if (step === 1) {
      // The name above the line at its left end, clear of the y-axis numbers and the vertical line x = 1.
      const e = f.toPx(f.x0 + 0.1, C);
      const name = mathSvg(e.x, e.y - 26, 'f(x) = ' + num(C), { size: tag, tone: 1, halo: true, anchor: 'start' }).svg;
      svg += narr('line', graph(f, fx, { from: -END, to: END, draw: at(0), dur: 1.2 }) + fade(at(1.2), name));
      svg += narr('pts', PTS.map(([x, y]) => dot(f, x, y)).join(''));
      // The line's name at its top end, right of it (the kit's bottom label would sit on the x numbers).
      const vt = f.toPx(K_LINE, YR[1] - 0.45);
      const line = vline(f, K_LINE, { items: [fx], count: false, label: false })
        + txt(vt.x + 12, vt.y + T.small * 0.36, esc('x = ' + num(K_LINE)), { size: T.small, anchor: 'start', col: ACC });
      svg += fr == null ? narr('vl', line) : narr('vl', line, { cls: 'spl-in', delay: f1(at(1.7)) });
      const n = meetingsAt([fx], K_LINE).length;
      const sx = P ? st.W / 2 : S.x + S.w / 2, sy = P ? f.bottom + T.small * 1.5 : f.py(1.2);
      svg += narr('count', fade(at(2.3), txt(sx, sy, meetWords(n), { size: T.small + 4, col: ACC })));
    } else {
      // The line stays solid under the drops (dimmed, the drops along y = 3 read as a dashed line).
      svg += narr('line', graph(f, fx, { from: -END, to: END }));
      // Drops to the y-axis: each from a point of the graph, all ending on the one foot (0, C).
      let drops = '';
      DROP_XS.forEach((x, i) => { drops += project(f, [x, fx(x)], 'y', { draw: at(0.2 + 0.45 * i), foot: false }) + dot(f, x, fx(x), { r: 6 }); });
      const q = f.toPx(0, RANGE[0]), dly = at(0.2 + 0.45 * DROP_XS.length);
      let foot = `<circle cx="${f1(q.x)}" cy="${f1(q.y)}" r="9" style="fill:var(--sim-series-3);stroke:var(--sim-bg-surface);stroke-width:2.5"/>`;
      foot += `<circle cx="${f1(q.x)}" cy="${f1(q.y)}" r="17" style="fill:none;stroke:var(--sim-accent);stroke-width:4"/>`;
      foot += txt(q.x + 22, q.y - 24, esc(`(0, ${num(RANGE[0])})`), { size: tag, anchor: 'start', col: RAN_COL });
      svg += narr('feet-y', drops + pop(dly, foot));
      // Chips: computed text. Side: stacked in the strip; phone: two lines under the plane.
      const ranText = `range = {${RANGE.map(num).join(', ')}}`;
      let dc, rc;
      if (P) {
        dc = chip(S.x, S.y, [{ body: 'domain = all real numbers', plain: 'domain = all real numbers', size: tag, col: DOM_COL }], { w: S.w });
        rc = chip(S.x, S.y + dc.h + 8, [{ body: esc(ranText), plain: ranText, size: tag + 2, col: RAN_COL }], { w: S.w, rim: ACC });
      } else {
        dc = chip(S.x, S.y + 30, [
          { body: 'domain =', plain: 'domain =', size: 28, col: DOM_COL },
          { body: 'all real numbers', plain: 'all real numbers', size: 27 },
        ], { w: S.w });
        rc = chip(S.x, S.y + 30 + dc.h + 22, [
          { body: 'range =', plain: 'range =', size: 28, col: RAN_COL },
          { body: esc(`{${RANGE.map(num).join(', ')}}`), plain: `{${RANGE.join(', ')}}`, size: 32 },
        ], { w: S.w, rim: ACC });
      }
      svg += narr('dom', band(f, [-Infinity, Infinity], 'x') + dc.svg, { dim: true });
      svg += narr('ran', fade(dly == null ? null : dly + 0.3, rc.svg));
    }
    return { svg };
  }

  testState() {
    return { points: PTS, meets: meetingsAt([fx], K_LINE).length, range: RANGE, focus: FOCUS_IDS };
  }
}
