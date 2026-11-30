/**
 * SlideRuleScene - the slide rule, flat maths look (L05: blk-l05-s01 2 beats, blk-l05-s02 predict setup, blk-l05-s03 3 beats).
 * Two copies of the times-10 ruler, steps 0 to 1: ruler A is fixed, ruler B slides under it (snaps at A's 1, 2, 3).
 * Every mark n sits at its step log n, so a length along the ruler is a step. A step row above A gives the steps
 * (above, so B can sit flush under A). The cursor is a thin accent hairline from a mark of B up to A.
 * s01 b0 (stage 1): A alone, captioned, the step row; the 2 with "step 0.301" (ids rulerA, mark2).
 * s01 b1 (stage 2): B appears under A, draggable by hand (id rulerB).
 * s02 setup (hostRole 'setup', stage 0): B's 1 locked under A's 2; A right of its 2 hidden under a "?" cover; B's 4 ringed.
 * s03 b0 (stage 3): cover gone; the cursor from B's 4 up to A's 8 (a8); the step 0.903 over the 8.
 * s03 b1 (stage 4): two brackets end to end, step of 2 and step of 4, and their sum 0.903 (brackets).
 * s03 b2 (stage 5): A's dashed continuation to 30; B slides to 1 under A's 3 and stays draggable; the cursor rides
 * B's 7 and reads 21 on the continuation (a3, b7, a21).
 * The mount is told apart by the host's beat count (2: s01, 3: s03), never by step 0. Colours are tokens only. ASCII only.
 */
import { SvgScene, chip, fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { tagTop } from 'simulations/base/kit/SimNarration.js';

const U = (n) => Math.log10(n);
const SPAN = U(30);
const SNAPS = [0, U(2), U(3)];
const MAP_SETUP = [[{ idx: 0, dwellMs: null }]];
const MAP_S01 = [1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const MAP_S03 = [3, 4, 5].map((i) => [{ idx: i, dwellMs: null }]);
const BAR_H = 64;

const SCENE_CSS = `
.srs-g { transition: none; }
.sv-stage .srs-slide { animation: srs-slide 1s cubic-bezier(0.3, 0.7, 0.3, 1) both; animation-delay: 0.25s; }
@keyframes srs-slide { from { translate: var(--from, 0px) 0; } to { translate: 0 0; } }
.sv-stage .srs-chip { font-size: 18px; }
.sv-stage .srs-in { animation: srs-in 0.45s ease-out both; animation-delay: var(--d, 0s); }
@keyframes srs-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .sv-stage .srs-slide, .sv-stage .srs-in { animation: none; } }
`;

const MUTED_LINE = 'color-mix(in oklab, var(--sim-label) 40%, transparent)';

export class SlideRuleScene extends SvgScene {
  static BEAT_STEP_MAP = MAP_S03;
  static BEAT_MAPS = { 0: MAP_SETUP, 2: MAP_S01, 3: MAP_S03 };
  static WIDTH = 820;
  static HEIGHT = 380;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 500;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'A slide rule made of two copies of the times-10 ruler, steps 0 to 1. Ruler A is fixed and carries 1 to 10; ruler B slides under it and carries 1 to 10 on the same scale. Each number sits at its step: 2 at step 0.301, 3 at 0.477, 4 at 0.602, up to 10 at step 1. With the 1 of B under the 2 of A, the 4 of B sits under the 8 of A: the step of 2 and the step of 4, 0.301 and 0.602, end to end make 0.903, the step of 8. With the 1 of B under the 3 of A, the 7 of B sits under 21 on the continuation of A past its 10.';

  css() { return SCENE_CSS; }

  /** s01 or s03, from the host's beat count (2 or 3); null before the host has spoken. */
  get _mount() { return this._count === 2 ? 's01' : this._count === 3 ? 's03' : null; }
  get _setup() { return this.hostRole === 'setup'; }

  /** The picture's stage: 0 setup, 1-2 s01, 3-5 s03. Step 0 on a mount that is not the setup reads as the first stage. */
  get _st() {
    if (this._setup) return 0;
    const s = this.stepIndex | 0;
    if (s >= 1) return s;
    return this._mount === 's03' ? 3 : 1;
  }

  onBeatChange(beat, count) {
    this._count = count;
    super.onBeatChange(beat, count);
  }

  enter() {
    const s = this._st;
    this.off = s === 1 || s === 2 ? 0 : s === 5 ? U(3) : U(2);
    this._grab = null;
    this._dragged = false;
  }

  get _canSlide() { const s = this._st; return s === 2 || s === 5; }

  // ---- layout ----

  _layout(st) {
    const P = st.portrait, W = st.W, setup = this._setup, s03 = this._mount === 's03' || (!setup && this._st >= 3);
    const x0 = P ? 34 : 70;
    // s01 needs no continuation: one decade fills the width (B may slide off the right edge)
    const s01 = !setup && !s03;
    const L = (W - x0 - (s01 ? (P ? 30 : 40) : (P ? 22 : 30))) / (s01 ? 1 : SPAN);
    const size = 18;
    if (setup) {
      const aY = 8;
      return { P, W, x0, L, size, aY, bY: aY + BAR_H + 2, bottom: aY + 2 * BAR_H + 12, steps: null };
    }
    // caption, two step rows, A, B, then the bracket band (s03 only)
    const capY = P ? 26 : 26;
    const stepY = P ? [64, 90] : [62, 88];
    const aY = P ? 112 : 106;
    const bY = aY + BAR_H + 2;
    const brY = bY + BAR_H + (P ? 26 : 22);
    const H = P ? (s01 ? 340 : 500) : 380;
    // s01 has no bracket band: centre its rulers in the frame
    const dy = s03 ? 0 : Math.round((H - (bY + BAR_H) - 26) / 2 - 6);
    return { P, W, x0, L, size, capY: capY + dy, stepY: stepY.map((y) => y + dy), aY: aY + dy, bY: bY + dy, brY, bottom: H };
  }

  stageHeight(st) { return this._layout(st).bottom; }

  // ---- interaction (B is live on s01 b1 and s03 b2) ----

  pointerDown(p) {
    if (this._setup || !this._canSlide || !this._G) return false;
    const G = this._G, xs = G.x(this.off);
    if (p.y < G.bY - 10 || p.y > G.bY + BAR_H + 10 || p.x < xs - 48 || p.x > G.x(this.off + 1) + 24) return false;
    this._grab = { dx: p.x - xs };
    return true;
  }

  pointerMove(p) {
    if (!this._grab || !this._G) return false;
    const G = this._G;
    let o = (p.x - this._grab.dx - G.x0) / G.L;
    o = Math.max(0, Math.min(U(3), o));
    for (const s of SNAPS) if (Math.abs(o - s) * G.L < 9) o = s;
    this.off = o;
    this._dragged = true;
    return true;
  }

  pointerUp() { this._grab = null; }

  busy() { return !!this._grab; }

  testState() {
    const s = this._st, k = s === 3 || s === 4 ? 4 : s === 5 ? 7 : null;
    const at = k ? this.off + U(k) : null;
    return { stage: s, mount: this._setup ? 'setup' : this._mount, offset: Math.round(this.off * 1000) / 1000, slidable: this._canSlide,
      cursorOn: k, cursorAt: at == null ? null : Math.round(10 ** at * 10) / 10 };
  }

  // ---- the picture ----

  paint(st) {
    const L = this._layout(st), s = this._st, fresh = this.arrivalStep();
    if (this.off == null) this.enter();
    const x = (u) => L.x0 + u * L.L;
    this._G = { ...L, x };
    const P = L.P;
    let svg = '', over = '';

    // phone: thin the labels near 10 (the ticks all stay)
    const showA = (n) => !P || (n !== 7 && n !== 9);
    const showB = (n) => !P || (n !== 8 && n !== 9);

    // ---- caption and step row (not in the setup) ----
    if (s >= 1) {
      const cap = `<text x="${L.x0 - (P ? 22 : 34)}" y="${L.capY}" style="fill:var(--sim-label);font-size:${P ? 17 : 19}px">`
        + `<tspan style="font-weight:900">A</tspan><tspan style="fill:var(--sim-label-muted)" dx="8">times-10 ruler, steps 0 to 1</tspan></text>`;
      const steps = P ? [[1, 0], [2, 1], [3, 0], [10, 1]] : [[1, 0], [2, 1], [3, 0], [4, 1], [5, 0], [10, 1]];
      let row = `<text x="${L.x0 - 16}" y="${L.stepY[0]}" text-anchor="end" style="fill:var(--sim-label-muted);font-size:17px">step</text>`;
      let mark2 = '';
      for (const [n, r] of steps) {
        const xx = x(U(n)), y = L.stepY[r];
        const t = n === 1 ? '0' : n === 10 ? '1' : U(n).toFixed(3);
        if (n === 2) {
          mark2 = chip('step 0.301', xx, y - 6, { tone: 'accent', cls: 'srs-chip' });
          continue;
        }
        row += `<text x="${xx.toFixed(1)}" y="${y}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:17px">${t}</text>`;
      }
      // guide lines from the step row down to A's top edge
      for (const [n, r] of steps) row += `<line x1="${x(U(n)).toFixed(1)}" y1="${L.stepY[r] + 8}" x2="${x(U(n)).toFixed(1)}" y2="${L.aY - 2}" ${stroke(MUTED_LINE, 1.5, 'stroke-dasharray:3 4')}/>`;
      svg += `<g data-narr="rulerA">${cap}</g>${row}`;
      over += tagTop(mark2, 'mark2');
    }

    // ---- ruler A ----
    const aEnd = x(1) + 18, aStart = L.x0 - 40;
    let a = `<rect x="${aStart}" y="${L.aY}" width="${aEnd - aStart}" height="${BAR_H}" rx="8" ${fill('var(--sim-bg-surface)', `stroke:${MUTED_LINE};stroke-width:2.5`)}/>`;
    a += `<text x="${aStart + 14}" y="${L.aY + 30}" text-anchor="middle" style="fill:var(--sim-label);font-size:20px;font-weight:900">A</text>`;
    const edgeA = L.aY + BAR_H;
    for (let n = 1; n <= 10; n++) {
      const xx = x(U(n));
      a += `<line x1="${xx.toFixed(1)}" y1="${edgeA}" x2="${xx.toFixed(1)}" y2="${edgeA - 20}" ${stroke('var(--sim-label)', 2.5)}/>`;
      if (n < 10) { const h = x(U(n + 0.5)); a += `<line x1="${h.toFixed(1)}" y1="${edgeA}" x2="${h.toFixed(1)}" y2="${edgeA - 10}" ${stroke('var(--sim-label)', 1.5)}/>`; }
      if (showA(n) && n !== 2 && n !== 3 && n !== 8) a += this._num(n, xx + (n === 9 ? -3 : n === 10 ? 5 : 0), edgeA - 32);
    }
    svg += `<g data-narr="rulerA">${a}</g>`;
    // the 2 (mark2 with its chip), the 3 (a3), the 8 (a8) carry their own ids
    svg += `<g data-narr="mark2">${this._num(2, x(U(2)), edgeA - 32)}</g>`;
    svg += `<g data-narr="a3">${s === 5 ? this._ring(x(U(3)), edgeA - 38) : ''}${this._num(3, x(U(3)), edgeA - 32)}</g>`;
    const a8lit = s === 3 || s === 4;
    svg += `<g data-narr="a8">${a8lit ? this._ring(x(U(8)), edgeA - 38) : ''}${showA(8) ? this._num(8, x(U(8)), edgeA - 32) : ''}</g>`;

    // ---- the continuation of A past 10 (s03 b2 only) ----
    if (s === 5) {
      const c0 = aEnd + 6, c1 = x(SPAN) + 14;
      let c = `<g class="${fresh === 5 ? 'srs-in' : ''}"><rect x="${c0.toFixed(1)}" y="${L.aY}" width="${(c1 - c0).toFixed(1)}" height="${BAR_H}" rx="8" ${stroke(MUTED_LINE, 2.5, 'stroke-dasharray:8 6')}/>`;
      for (let n = 11; n <= 30; n++) {
        const xx = x(U(n)), big = n % 5 === 0;
        c += `<line x1="${xx.toFixed(1)}" y1="${edgeA}" x2="${xx.toFixed(1)}" y2="${edgeA - (big ? 20 : 9)}" ${stroke('var(--sim-label-muted)', big ? 2.5 : 1.5)}/>`;
      }
      c += this._num(15, x(U(15)), edgeA - 32, true) + this._num(30, x(U(30)) - 4, edgeA - 32, true) + '</g>';
      svg += c;
      const on = Math.abs(this.off - U(3)) < 1e-6;
      svg += `<g data-narr="a21">${on ? this._ring(x(U(21)), edgeA - 38) : ''}<line x1="${x(U(21)).toFixed(1)}" y1="${edgeA}" x2="${x(U(21)).toFixed(1)}" y2="${edgeA - 20}" ${stroke('var(--sim-label)', 2.5)}/>${this._num(21, x(U(21)), edgeA - 32)}</g>`;
    }

    // ---- ruler B (from s01 b1 on; the setup too) ----
    if (s === 0 || s >= 2) {
      const xs = x(this.off), bStart = xs - 40, bEnd = x(this.off + 1) + 18, edgeB = L.bY;
      let b = `<rect x="${bStart.toFixed(1)}" y="${L.bY}" width="${(bEnd - bStart).toFixed(1)}" height="${BAR_H}" rx="8" ${fill('color-mix(in oklab, var(--sim-series-1) 14%, var(--sim-bg-surface))', 'stroke:var(--sim-series-1);stroke-width:2.5')}/>`;
      b += `<text x="${(bStart + 14).toFixed(1)}" y="${L.bY + 46}" text-anchor="middle" style="fill:var(--sim-label);font-size:20px;font-weight:900">B</text>`;
      if (this._canSlide) {
        // the grip: a double arrow on B's left end (drag it)
        const gx = bStart + 14, gy = L.bY + 18;
        b += `<path d="M${gx - 10} ${gy}l6 -6v4h8v-4l6 6l-6 6v-4h-8v4z" ${fill('var(--sim-series-1)')}/>`;
      }
      for (let n = 1; n <= 10; n++) {
        const xx = x(this.off + U(n));
        b += `<line x1="${xx.toFixed(1)}" y1="${edgeB}" x2="${xx.toFixed(1)}" y2="${edgeB + 20}" ${stroke('var(--sim-label)', 2.5)}/>`;
        if (n < 10) { const h = x(this.off + U(n + 0.5)); b += `<line x1="${h.toFixed(1)}" y1="${edgeB}" x2="${h.toFixed(1)}" y2="${edgeB + 10}" ${stroke('var(--sim-label)', 1.5)}/>`; }
        if (n === 7 && s === 5) continue;
        if (showB(n)) b += this._num(n, xx + (n === 9 ? -3 : n === 10 ? 5 : 0), edgeB + 46);
      }
      if (s === 0) b += this._ring(x(this.off + U(4)), edgeB + 40);
      if (s === 5) b += `<g data-narr="b7">${this._ring(x(this.off + U(7)), edgeB + 40)}${this._num(7, x(this.off + U(7)), edgeB + 46)}</g>`;
      // cursor on B's 7 rides with B (s03 b2)
      let cur = '';
      if (s === 5) cur = this._cursor(L, x(this.off + U(7)));
      const slide = fresh === 5 && !this._dragged;
      const from = (x(U(2)) - x(U(3))).toFixed(1);
      svg += `<g data-narr="rulerB" class="srs-g${slide ? ' srs-slide' : ''}${this._canSlide ? ' sv-drag' : ''}"${slide ? ` style="--from:${from}px"` : ''}>${b}${cur}</g>`;
    }

    // ---- the setup cover: everything of A right of its 2 (face, ticks, numbers) ----
    if (s === 0) {
      const c0 = x(U(2)) + 14, c1 = aEnd + 2;
      svg += `<rect x="${c0.toFixed(1)}" y="${L.aY - 2}" width="${(c1 - c0).toFixed(1)}" height="${BAR_H + 3}" rx="8" ${fill('color-mix(in oklab, var(--sim-label) 9%, var(--sim-bg-surface))', `stroke:${MUTED_LINE};stroke-width:2;stroke-dasharray:7 5`)}/>`
        + `<text x="${((c0 + c1) / 2).toFixed(1)}" y="${L.aY + 42}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:30px;font-weight:900">?</text>`;
    }

    // ---- the cursor from B's 4 to A's 8, and 0.903 over the 8 (s03 b0, b1) ----
    if (s === 3 || s === 4) {
      const cx = x(U(8));
      svg += `<g data-narr="a8">${this._cursor(L, cx)}</g>`;
      svg += `<g data-narr="a8"><text x="${cx.toFixed(1)}" y="${L.stepY[0]}" text-anchor="middle" style="fill:var(--sim-accent);font-size:18px;font-weight:900">0.903</text></g>`;
    }

    // ---- the brackets (s03 b1) ----
    if (s === 4) {
      const y = L.brY, d = fresh === 4;
      const br = (xa, xb, yy, col) => `<path d="M${xa.toFixed(1)} ${yy - 12}V${yy}H${xb.toFixed(1)}V${yy - 12}" ${stroke(col, 4)}/>`;
      const x2 = x(U(2)), x8 = x(U(8));
      let g = br(x(0), x2 - 3, y, 'var(--sim-series-2)') + br(x2 + 3, x8, y, 'var(--sim-series-3)');
      const ty = P ? y + 104 : y + 62;
      g += br(x(0), x8, ty, 'var(--sim-accent)');
      svg += `<g data-narr="brackets" class="${d ? 'srs-in' : ''}">${g}</g>`;
      const r1 = y + 22, r2 = P ? y + 58 : y + 22;
      const cc = `srs-chip${d ? ' srs-in' : ''}`;
      over += tagTop(chip('step of 2: 0.301', Math.max(P ? 76 : 0, (x(0) + x2) / 2), r1, { tone: 2, cls: cc })
        + chip('step of 4: 0.602', P ? Math.min(L.W - 78, (x2 + x8) / 2) : (x2 + x8) / 2, r2, { tone: 3, cls: cc })
        + chip('0.301 + 0.602 = 0.903', P ? L.W / 2 - 10 : (x(0) + x8) / 2, ty + 22, { tone: 'accent', cls: cc }), 'brackets');
    }
    return { svg, over };
  }

  /** A number of a ruler (SVG text, 18 px design; muted on the continuation). */
  _num(n, xx, y, muted = false) {
    return `<text x="${xx.toFixed(1)}" y="${y}" text-anchor="middle" style="fill:var(${muted ? '--sim-label-muted' : '--sim-label'});font-size:18px">${n}</text>`;
  }

  /** An accent ring round a number. */
  _ring(xx, y) {
    return `<circle cx="${xx.toFixed(1)}" cy="${y}" r="16" ${fill('color-mix(in oklab, var(--sim-accent) 20%, transparent)', 'stroke:var(--sim-accent);stroke-width:2.5')}/>`;
  }

  /** The cursor: a thin window with an accent hairline over the full height of both rulers. */
  _cursor(L, cx) {
    const y0 = L.aY - 8, y1 = L.bY + BAR_H + 8;
    return `<rect x="${(cx - 15).toFixed(1)}" y="${y0}" width="30" height="${y1 - y0}" rx="6" ${fill('color-mix(in oklab, var(--sim-accent) 7%, transparent)', 'stroke:color-mix(in oklab, var(--sim-accent) 55%, transparent);stroke-width:2')}/>`
      + `<line x1="${cx.toFixed(1)}" y1="${y0 + 2}" x2="${cx.toFixed(1)}" y2="${y1 - 2}" ${stroke('var(--sim-accent)', 3)}/>`
      + `<circle cx="${cx.toFixed(1)}" cy="${L.aY + BAR_H}" r="5" ${fill('var(--sim-accent)')}/><circle cx="${cx.toFixed(1)}" cy="${L.bY}" r="5" ${fill('var(--sim-accent)')}/>`;
  }
}
