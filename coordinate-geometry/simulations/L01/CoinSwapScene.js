/**
 * CoinSwapScene - blk-l01-s02 predict (host role "setup") AND blk-l01-s03 "The order matters" (2 beats).
 * SvgScene + kit SimPlaneSvg + shared/CoordCast. First quadrant plane (x 0..8, y 0..6 side panel; 0..6 on a phone).
 *   setup  the plane and two chips "(2, 5)" and "(5, 2)" beside it, NOT plotted, both in one ink (no hint).
 *   b0     both points plotted, each with its across leg (x colour) and its up leg (y colour): A(2, 5) and
 *          B(5, 2); B's run lies on the x-axis, A's run in its own lane just above (never on top of B's);
 *          the leg numbers are computed from the points.
 *   b1     big chip (2, 5): 2 in the x colour tagged "x-coordinate", 5 in the y colour tagged "y-coordinate";
 *          the legs of (2, 5) stay lit (they match), (5, 2) dims.
 * Side panel: plane left, chips on the right. Phone: chips under the plane.
 * data-narr: pairA pairB (setup) ptA ptB (b0) xco yco (b1). Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { translateSvg, textWidth, fmtCoord } from 'simulations/base/kit/SimPlaneSvg.js';
import { TONE, CAST_SIZE, COORD_CAST_CSS, planeFor, plane, pointChip, narr } from '../shared/CoordCast.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const A = [2, 5], B = [5, 2];
const TICK = { side: 24, phone: 22 };
// A's across leg runs in its own lane this many units above the x-axis, so it never lies on B's 0-to-5 run.
const LANE = 0.8;
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const ink = (t) => (typeof t === 'number' ? `var(--sim-series-${t}-ink, var(--sim-series-${t}))` : 'var(--sim-label)');
const HALO = 'stroke:var(--sim-bg-surface);stroke-width:5;paint-order:stroke;stroke-linejoin:round';
// Advance widths (em) for the big pair chip, laid out glyph by glyph so a tag can point at one digit.
const ADV = { '(': 0.4, ')': 0.4, ',': 0.62, d: 0.66 };

/** A card holding "(a, b)" glyph by glyph. tones [ta, tb]. Returns { svg, box, ax, bx } (ax, bx: digit centres). */
function pairCard(cx, cy, a, b, size, tones, o = {}) {
  const sa = fmtCoord(a), sb = fmtCoord(b);
  const glyphs = [['(', 'label', ADV['(']], [sa, tones[0], ADV.d * sa.length], [',', 'label', ADV[',']], [sb, tones[1], ADV.d * sb.length], [')', 'label', ADV[')']]];
  const W = glyphs.reduce((s, g) => s + g[2], 0) * size;
  let x = cx - W / 2, text = '';
  const mid = [];
  for (const [t, tn, adv] of glyphs) {
    const w = adv * size, c = x + w / 2;
    mid.push(c);
    text += `<text x="${n1(t === ',' ? x + w * 0.3 : c)}" y="${n1(cy + size * 0.35)}" text-anchor="middle" style="fill:${ink(tn)};font-size:${size}px">${t}</text>`;
    x += w;
  }
  const pw = W + size * 0.7, ph = size * 1.45;
  const box = { x: cx - pw / 2, y: cy - ph / 2, w: pw, h: ph };
  const rect = `<rect x="${n1(box.x)}" y="${n1(box.y)}" width="${n1(pw)}" height="${n1(ph)}" rx="12" style="fill:var(--sim-bg-surface);stroke:${o.lit ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:${o.lit ? 4 : 2.5}"/>`;
  return { svg: rect + text, box, ax: mid[1], bx: mid[3] };
}

export class CoinSwapScene extends SvgScene {
  static WIDTH = CAST_SIZE.WIDTH;
  static HEIGHT = CAST_SIZE.HEIGHT;
  static PORTRAIT_WIDTH = CAST_SIZE.PORTRAIT_WIDTH;
  static PORTRAIT_HEIGHT = CAST_SIZE.PORTRAIT_HEIGHT;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static ARIA_LABEL = 'The coordinate plane with the pairs (2, 5) and (5, 2). Plotted, (2, 5) is 2 units across from O and 5 units up; (5, 2) is 5 units across and 2 units up: two different points. In (2, 5) the first number 2 is the x-coordinate and the second number 5 is the y-coordinate.';

  // The predict slide mounts this scene with host role "setup": the two pairs only, nothing plotted.
  get isSetup() {
    const cfg = this.config || {};
    return (this.hostRole ?? cfg.role ?? cfg.simulationRole) === 'setup';
  }

  css() { return COORD_CAST_CSS; }

  get view() { return Math.min(this.stepIndex ?? 0, 1); }

  stageHeight(st) { return st.portrait ? CAST_SIZE.PORTRAIT_STAGE : CAST_SIZE.STAGE; }

  frame(st) { return st.portrait ? planeFor(st, [0, 6], [0, 6], { tick: TICK }) : planeFor(st, [0, 8], [0, 6], { alignX: 0, tick: TICK }); }

  /** One point with its across leg (x = 0 to p[0], at height o.lane) and its up leg, the numbers from the point. */
  legged(f, p, o = {}) {
    const lane = o.lane ?? 0;
    let s = translateSvg(f, [0, lane], p[0], 0, { points: false, runTone: TONE.x, runLabel: fmtCoord(p[0]) });
    s += translateSvg(f, [p[0], 0], 0, p[1], { points: false, riseTone: TONE.y, riseLabel: fmtCoord(p[1]) });
    s += pointChip(f, '', ...p, { place: o.place, r: 9 }).svg;
    return narr(o.narr, s, { dim: o.dim, cls: o.cls, delay: o.delay });
  }

  paint(st) {
    const v = this.view, f = this.frame(st), por = st.portrait, setup = this.isSetup;
    const fresh = !setup && this.arrivalStep() === v;
    const gx = por ? st.W / 2 : (f.plot.x + f.plot.w + f.arrow + 30 + st.W) / 2;
    const gTop = por ? f.bottom : 0, gBot = por ? st.H : st.H;
    let svg = plane(f);

    if (setup) {
      // Two pairs beside the plane in one ink: no colour that says which number is which.
      const size = por ? 32 : 40;
      const c1 = por ? [st.W * 0.28, (gTop + gBot) / 2] : [gx, st.H * 0.36];
      const c2 = por ? [st.W * 0.72, (gTop + gBot) / 2] : [gx, st.H * 0.64];
      svg += narr('pairA', pairCard(...c1, ...A, size, ['label', 'label']).svg);
      svg += narr('pairB', pairCard(...c2, ...B, size, ['label', 'label']).svg);
      return { svg };
    }

    // B's across run (0 to 5) lies on the x-axis, labelled 5 at its middle; A's run (0 to 2) has its own lane
    // above it, labelled 2 at its middle, so neither run covers the other.
    const io = (d) => (fresh && v === 0 ? { cls: 'cc-in', delay: d } : {});
    svg += this.legged(f, B, { narr: 'ptB', place: por ? 'nw' : 'ne', dim: v === 1, ...io(1.0) });
    svg += this.legged(f, A, { narr: 'ptA', place: 'e', lane: LANE, ...io(0.1) });

    if (v === 1) {
      const size = por ? 40 : 52, ts = por ? 20 : 24;
      const cy = por ? gTop + 30 : st.H * 0.46;
      const card = pairCard(gx, cy, ...A, size, [TONE.x, TONE.y], { lit: true });
      svg += narr(null, card.svg, fresh ? { cls: 'cc-pop', delay: 0.1 } : {});
      // Tags: side panel, x above the card and y below; phone, both under the card, left and right.
      const tag = (id, text, tone, dx, ty, d, at) => {
        const tw = textWidth(text, ts);
        const tx = Math.max(tw / 2 + 6, Math.min(st.W - tw / 2 - 6, at ?? dx));
        const above = ty < cy;
        const y0 = above ? card.box.y - 4 : card.box.y + card.box.h + 4, y1 = above ? ty + 8 : ty - ts - 2;
        const lead = `<path d="M${n1(dx)} ${n1(y0)}L${n1(tx)} ${n1(y1)}" style="fill:none;stroke:${ink(tone)};stroke-width:3;stroke-linecap:round"/>`;
        const under = `<path d="M${n1(dx - size * 0.3)} ${n1(cy + size * 0.48)}H${n1(dx + size * 0.3)}" style="fill:none;stroke:${ink(tone)};stroke-width:4;stroke-linecap:round"/>`;
        const t = `<text x="${n1(tx)}" y="${n1(ty)}" text-anchor="middle" style="fill:${ink(tone)};font-size:${ts}px;${HALO}">${text}</text>`;
        return narr(id, under + lead + t, fresh ? { cls: 'cc-pop', delay: d } : {});
      };
      if (por) {
        const ty = cy + size * 0.73 + 44;
        svg += tag('xco', 'x-coordinate', TONE.x, card.ax, ty, 0.6, st.W * 0.25) + tag('yco', 'y-coordinate', TONE.y, card.bx, ty, 1.2, st.W * 0.75);
      } else {
        svg += tag('xco', 'x-coordinate', TONE.x, card.ax, card.box.y - 46, 0.6) + tag('yco', 'y-coordinate', TONE.y, card.bx, card.box.y + card.box.h + 60, 1.2);
      }
    }
    return { svg };
  }

  testState() { return { setup: this.isSetup, view: this.view, A, B, aAcross: A[0], aUp: A[1], bAcross: B[0], bUp: B[1] }; }
}
