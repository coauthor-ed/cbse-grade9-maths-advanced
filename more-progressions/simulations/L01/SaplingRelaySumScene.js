/**
 * SaplingRelaySumScene - q-l01-p01, school eco-club tree-planting drive forming a geometric
 * progression (GP) summed via shift-and-subtract:
 *   Day 1 plants a saplings, each day multiplies by r, for n days, against a campus goal target.
 *   s1  extra shifted tail term E of r*S_n: shiftedTail (a * r^n).
 *       Traps: useNMinusOne (a * r^(n - 1)) and linearGrowthTerm (a * r * n).
 *   s2  shift-and-subtract difference D = r*S_n - S_n: subtractFirstTerm (E - a).
 *       Traps: keepTailOnly (E) and addFirstTerm (E + a).
 *   s3  total saplings across n days S_n: divideByRMinusOne (D / (r - 1)).
 *       Traps: forgetDivideRMinusOne (D) and apSumFormula ((n / 2) * (a + t_n)).
 * Hero: "Shift-and-subtract GP twin-row board" — setup shows Day 1..3 bars + mystery Day n;
 * s1 slides the scaled rS row one slot right to expose the extra tail E = a*r^n;
 * s2 aligns rS over S, cancels the matching middle terms, and trims a from E to form D;
 * s3 partitions D into (r - 1) equal copies to isolate one S_n and checks it against the goal.
 * Colour map: --sim-series-1 Day 1 base a & S row; --sim-series-2 ratio r & shifted tail E;
 * --sim-series-3 difference D & total S_n; --sim-bad hatched error regions; --sim-series-5-ink
 * what-if changed world. Dashed outlines mark true / original given-world references.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, pill, chipSize, rr, font, alpha, inkOn,
  darken, lighten, mix, outBack, drawBadge, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { stateKey, emitState } from 'simulations/base/SceneWorlds.js';

const TIMES = ' ' + String.fromCharCode(215) + ' ';
const TIMES_TIGHT = String.fromCharCode(215);
const MINUS = ' ' + String.fromCharCode(8722) + ' ';
const DIV = ' ' + String.fromCharCode(247) + ' ';
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = {
  s1: 'shiftedTail',
  s2: 'subtractFirstTerm',
  s3: 'divideByRMinusOne',
  end: 'divideByRMinusOne',
};

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e4) / 1e4;
  return String(Object.is(r, -0) ? 0 : r);
};
const fmtTick = (x) => {
  const n = Math.round(Number(x) * 1e3) / 1e3;
  if (Math.abs(n) >= 1000) {
    const k = Math.round((n / 1000) * 10) / 10;
    return String(k) + 'k';
  }
  return String(Object.is(n, -0) ? 0 : n);
};
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export class SaplingRelaySumScene extends SimScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A shift-and-subtract geometric progression board on graph paper showing daily sapling counts multiplying by a constant ratio each day. In setup, only the first few daily bars and an unknown final day bar are shown. Active steps animate the scaled row sliding one slot right to reveal the extra tail term, cancel the matching middle terms between the two aligned rows to leave the remaining difference, and split that difference into equal copies to isolate the total saplings planted compared with the campus goal. On the right, a working card lists the chosen method with numbered badges. When a method differs from the truth, hatched error regions and dashed outlines marked really show the true quantity beside it. A bottom comparison strip checks the active result against the true or goal value. A what-if choice redraws the active world in purple with the original world shown as dashed outlines.';

  static METHODS = {
    useNMinusOne: { step: 's1' },
    linearGrowthTerm: { step: 's1' },
    shiftedTail: { step: 's1' },
    subtractFirstTerm: { step: 's2' },
    keepTailOnly: { step: 's2' },
    addFirstTerm: { step: 's2' },
    forgetDivideRMinusOne: { step: 's3' },
    divideByRMinusOne: { step: 's3' },
    apSumFormula: { step: 's3' },
  };

  static PARAMS = { a: 5, r: 3, n: 5, target: 500 };

  static UNITS = {
    rPowN: 'none',
    lastTerm: 'saplings',
    tail: 'saplings',
    diff: 'saplings',
    rMinusOne: 'none',
    total: 'saplings',
    gap: 'saplings',
  };

  static LABELS = {
    rPowN: 'ratio power r^n',
    lastTerm: 'final day count t_n',
    tail: 'shifted tail E',
    diff: 'shift-subtract difference D',
    rMinusOne: 'copies count r - 1',
    total: 'total saplings S_n',
    gap: 'margin vs goal',
  };

  /**
   * Pure. No method: true shifted tail E, shift-subtract difference D, and total S_n.
   * method: what that method claims.
   * from: { tail, diff } supports error-carried-forward (ECF) across parts (a) -> (b) -> (c).
   */
  static outcome(params = {}) {
    const pObj = { ...SaplingRelaySumScene.PARAMS, ...(params || {}) };
    const method = typeof pObj.method === 'string' ? pObj.method : null;
    const from = isObj(pObj.from) ? pObj.from : {};
    const num = (k) => {
      const v = Number(pObj[k]);
      if (!Number.isFinite(v)) throw new Error('sapling-relay outcome: param ' + k + ' is not a number');
      return v;
    };
    const a = num('a'), r = num('r'), n = num('n'), target = num('target');
    if (!(a > 0) || !(r > 1) || !(n >= 2) || !(target > 0)) {
      throw new Error('sapling-relay outcome: invalid progression bounds');
    }
    if (method && !SaplingRelaySumScene.METHODS[method]) {
      throw new Error('sapling-relay outcome: unknown method ' + method);
    }
    const fin = (k) => (
      from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k]))
        ? Number(from[k])
        : null
    );

    const tr = {};
    tr.one = 1;
    tr.two = 2;
    tr.nMinusOne = n - 1;
    tr.rPowNMinusOne = Math.pow(r, n - 1);
    tr.lastTerm = a * tr.rPowNMinusOne;
    tr.rPowN = Math.pow(r, n);
    const trueTail = a * tr.rPowN;
    const fTail = fin('tail');
    tr.tail = fTail != null ? fTail : trueTail;

    const trueDiff = tr.tail - a;
    const fDiff = fin('diff');
    tr.diff = fDiff != null ? fDiff : trueDiff;

    tr.rMinusOne = r - 1;
    tr.total = tr.diff / tr.rMinusOne;
    tr.gap = tr.total - target;
    tr.absGap = Math.abs(tr.gap);

    const c = { ...tr };
    if (method === 'useNMinusOne') {
      c.tail = tr.lastTerm;
    } else if (method === 'linearGrowthTerm') {
      c.tail = a * r * n;
    } else if (method === 'keepTailOnly') {
      c.diff = tr.tail;
    } else if (method === 'addFirstTerm') {
      c.diff = tr.tail + a;
    } else if (method === 'forgetDivideRMinusOne') {
      c.total = tr.diff;
    } else if (method === 'apSumFormula') {
      c.total = (n / 2) * (a + tr.lastTerm);
    }

    const out = {};
    for (const key of Object.keys(c)) out[key] = r9(c[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._srView = buildView(null);
    this._srT = this._srView.dur;
    this._srKey = null;
    this._srSent = true;
    this._srLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._srView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._srT = play ? 0 : v.dur;
    this._srKey = stateKey(state || {});
    this._srSent = false;
    if (!play) this._srSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._srView && this._srT < this._srView.dur; }

  heroPoint() {
    const l = this._srLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 220, y: 210 };
  }

  update(d) {
    if (!this._srView || this._srT >= this._srView.dur) return;
    this._srT = Math.min(this._srView.dur, this._srT + d);
    if (this._srT >= this._srView.dur) this._srSettle();
  }

  _srSettle() {
    if (this._srSent || this._srKey == null) return;
    this._srSent = true;
    emitState(this, this._srKey);
  }

  _srLayout(v) {
    const shownW = this._canvas?.clientWidth || 680;
    const narrow = !!this.portrait || shownW < 460;
    const need = Math.ceil((13.0 * 680) / Math.max(200, shownW));
    const hasCol = pillsFor(v).length > 0;
    if (narrow) {
      const px = Math.min(24, Math.max(22, need));
      return {
        narrow, px, hasCol,
        board: { x: 10, y: 10, w: hasCol ? 364 : 660, h: 388 },
        col: { x: 382, y: 10, w: 288, h: 388 },
        strip: { x: 10, y: 408, w: 660, h: 100 },
      };
    }
    const px = Math.min(19, Math.max(15, need));
    return {
      narrow, px, hasCol,
      board: { x: 14, y: 12, w: hasCol ? 414 : 652, h: 386 },
      col: { x: 438, y: 12, w: 228, h: 386 },
      strip: { x: 14, y: 408, w: 652, h: 98 },
    };
  }

  draw(ctx, c) {
    const v = this._srView;
    const u = v.dur > 0 ? Math.min(1, this._srT / v.dur) : 1;
    const Ly = this._srLayout(v);
    this._srLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._srBoard(ctx, c, v, Ly, u);
    this._srColumn(ctx, c, v, Ly, u);
    this._srStrip(ctx, c, v, Ly, u);
  }

  /** Hero board: top legend chips + graph-paper shift-and-subtract GP diagram. */
  _srBoard(ctx, c, v, Ly, u) {
    const { P, ghost: gh, changed: chg } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const anim = playing ? easeOut(clamp01((u - 0.10) / 0.55)) : 1;
    const ghostK = v.wrong ? (playing ? outBack(clamp01((u - 0.58) / 0.25)) : 1) : 1;

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    const legItems = [
      { text: 'a=' + fmt(P.a), col: chg.a ? c.s5ink : c.s1 },
      { text: TIMES_TIGHT + 'r=' + fmt(P.r), col: chg.r ? c.s5ink : c.s2 },
      { text: 'n=' + fmt(P.n) + 'd', col: chg.n ? c.s5ink : c.s3 },
    ];
    if (gh) {
      legItems.push({ text: Ly.narrow ? 'orig' : 'orig (dashed)', col: c.labelMuted, outline: true });
    }

    const chipPx = Ly.narrow && Ly.hasCol ? Math.max(15, size - 5) : Math.max(15, size - 2);
    const ch = chipSize(ctx, c, 'Xy', chipPx).h;
    let hx = B.x + 10, hy = B.y + 8 + ch / 2;
    for (const it of legItems) {
      const w = chipSize(ctx, c, it.text, chipPx).w;
      if (hx > B.x + 10 && hx + w > B.x + B.w - 10) {
        hx = B.x + 10;
        hy += ch + 5;
      }
      if (it.outline) outlineChip(ctx, c, it.text, hx, hy, chipPx, it.col);
      else pill(ctx, c, it.text, hx, hy, { bg: it.col, size: chipPx, align: 'left' });
      hx += w + 7;
    }

    const matX = B.x + 10, matW = B.w - 20;
    const matY = hy + ch / 2 + 8;
    const matH = B.y + B.h - 10 - matY;

    ctx.save();
    rr(ctx, matX, matY, matW, matH, 12);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = alpha(c.stroke, 0.14);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let gx = matX + 22; gx < matX + matW; gx += 22) { ctx.moveTo(gx, matY); ctx.lineTo(gx, matY + matH); }
    for (let gy = matY + 22; gy < matY + matH; gy += 22) { ctx.moveTo(matX, gy); ctx.lineTo(matX + matW, gy); }
    ctx.stroke();
    ctx.restore();
    ctx.save();
    rr(ctx, matX, matY, matW, matH, 12);
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.65);
    ctx.stroke();
    ctx.restore();

    const plotBox = { x: matX + 6, y: matY + 6, w: matW - 12, h: matH - 12 };
    const pt = this._srPlot(ctx, c, v, Ly, plotBox, anim, ghostK);
    Ly.heroX = pt.heroX;
    Ly.heroY = pt.heroY;
  }

  /** Step-specific GP shift-and-subtract visual. */
  _srPlot(ctx, c, v, Ly, box, anim, ghostK) {
    const { P, truth: t, claim: cl, draw: dr, wrong, ghost: gh, changed: chg } = v;
    const isSetup = !v.method && v.solved === 0;
    const isS1 = (v.method && v.mstep === 's1') || (!v.method && v.shown === 's1');
    const isS2 = (v.method && v.mstep === 's2') || (!v.method && v.shown === 's2');
    const isS3 = !isSetup && !isS1 && !isS2;

    const anyChg = !!(gh && (chg.a || chg.r || chg.n));
    const s1Col = (gh && chg.a) ? c.s5ink : c.s1;
    const s2Col = anyChg ? c.s5ink : c.s2;
    const s3Col = anyChg ? c.s5ink : c.s3;

    if (isSetup) {
      return this._srSetupBars(ctx, c, v, box);
    }
    if (isS1) {
      return this._srShiftRows(ctx, c, v, Ly, box, anim, ghostK, s1Col, s2Col);
    }
    if (isS2) {
      return this._srCancelRows(ctx, c, v, Ly, box, anim, ghostK, s1Col, s2Col, s3Col);
    }
    return this._srCopiesBar(ctx, c, v, Ly, box, anim, ghostK, s1Col, s3Col);
  }

  /** Setup state: Day 1, Day 2, Day 3 given bars + mystery Day n (?) — zero answer leaks. */
  _srSetupBars(ctx, c, v, box) {
    const { P } = v;
    const tickPx = 15;
    const padT = Math.ceil(tickPx * 1.45) + 16;
    const d1 = P.a, d2 = P.a * P.r, d3 = P.a * P.r * P.r;
    const yMax = niceCeil(Math.max(d3 * 1.45, 50));
    const yTicks = makeTicks(0, yMax, 4);

    ctx.save();
    ctx.font = font(c, 700, tickPx);
    let maxTickW = 24;
    for (const yv of yTicks) maxTickW = Math.max(maxTickW, ctx.measureText(fmtTick(yv)).width);
    ctx.restore();

    const cx0 = box.x + Math.ceil(maxTickW) + 12;
    const cx1 = box.x + box.w - 10;
    const cy0 = box.y + padT;
    const cy1 = box.y + box.h - 28;
    const pw = Math.max(80, cx1 - cx0);
    const ph = Math.max(70, cy1 - cy0);
    const sy = (val) => cy1 - (Math.max(0, Math.min(yMax, val)) / yMax) * ph;

    ctx.save();
    ctx.font = font(c, 700, tickPx);
    ctx.textBaseline = 'middle';
    for (const yv of yTicks) {
      const py = sy(yv);
      const isZero = Math.abs(yv) < 1e-6;
      ctx.strokeStyle = alpha(c.stroke, isZero ? 0.85 : 0.2);
      ctx.lineWidth = isZero ? 2.5 : 2;
      ctx.beginPath();
      ctx.moveTo(cx0, py);
      ctx.lineTo(cx1, py);
      ctx.stroke();
      ctx.fillStyle = isZero ? c.label : c.labelMuted;
      ctx.textAlign = 'right';
      ctx.fillText(fmtTick(yv), cx0 - 6, py);
    }
    ctx.font = font(c, 800, tickPx);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.fillText('saplings', cx0 + 2, box.y + 10);
    ctx.restore();

    const cols = [
      { lbl: 'D1', val: d1, col: c.s1, kind: 'solid' },
      { lbl: 'D2', val: d2, col: c.s1, kind: 'solid' },
      { lbl: 'D3', val: d3, col: c.s2, kind: 'solid' },
      { lbl: 'D' + fmt(P.n), val: yMax * 0.84, col: c.s3, kind: 'mystery' },
    ];
    const slotW = pw / cols.length;
    const barW = Math.min(54, Math.max(24, slotW * 0.56));
    const centers = [];

    cols.forEach((col, i) => {
      const bx = cx0 + slotW * (i + 0.5) - barW / 2;
      const by = sy(col.val);
      const bh = Math.max(8, cy1 - by);
      if (col.kind === 'solid') {
        drawBar(ctx, c, bx, by, barW, bh, col.col);
      } else {
        ctx.save();
        rr(ctx, bx, by, barW, bh, 7);
        ctx.fillStyle = alpha(col.col, 0.14);
        ctx.fill();
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = col.col;
        ctx.stroke();
        ctx.restore();
      }
      axisLabel(ctx, c, col.lbl, bx + barW / 2, cy1 + 14, c.label);
      centers.push({ x: bx + barW / 2, topY: by, col: col.col, txt: col.kind === 'solid' ? fmt(col.val) : '?' });
    });

    // Jump arch between D1 and D2
    drawJumpArch(
      ctx, c,
      centers[0].x, Math.max(cy0 + 18, centers[0].topY - 22),
      centers[1].x, Math.max(cy0 + 18, centers[1].topY - 22),
      TIMES_TIGHT + fmt(P.r), c.s2, 1, true
    );

    ctx.save();
    ctx.font = font(c, 800, 15);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('...', (centers[2].x + centers[3].x) / 2, cy1 - 18);
    ctx.restore();

    // Solid-backed pills drawn LAST
    for (const ct of centers) {
      barTopTag(ctx, c, ct.txt, ct.x, Math.max(cy0 + 6, ct.topY - 12), ct.col);
    }

    return { heroX: centers[3].x, heroY: centers[3].topY };
  }

  /** Step 1: Two aligned rows S and rS shifted right by 1 slot, exposing extra tail E = a*r^n. */
  _srShiftRows(ctx, c, v, Ly, box, anim, ghostK, s1Col, s2Col) {
    const { P, truth: t, claim: cl, draw: dr, wrong, ghost: gh } = v;
    const narrowCard = box.w < 350;
    const titleY = box.y + 14;
    ctx.save();
    ctx.font = font(c, 800, 15);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const title = narrowCard
      ? 'Shift S by ' + TIMES_TIGHT + fmt(P.r)
      : 'Multiply S by ' + fmt(P.r) + ' and shift right';
    ctx.fillText(title, box.x + 8, titleY);
    ctx.restore();

    // 5 slots across: [D1] [D2] [...] [Dn] [Tail E]
    const lblW = narrowCard ? 36 : 44;
    const gx0 = box.x + lblW + 6;
    const gw = Math.max(120, box.w - lblW - 14);
    const slots = 5;
    const gap = 6;
    const cellW = (gw - gap * (slots - 1)) / slots;
    const cellH = 44;
    const row1Y = box.y + 42;
    const row2Y = row1Y + cellH + 34;

    const sx = (i) => gx0 + i * (cellW + gap);

    // Row labels
    ctx.save();
    ctx.font = font(c, 800, 15, true);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = s1Col;
    ctx.fillText('S', gx0 - 8, row1Y + cellH / 2);
    ctx.fillStyle = wrong ? c.bad : s2Col;
    ctx.fillText(fmt(P.r) + 'S', gx0 - 8, row2Y + cellH / 2);
    ctx.restore();

    // Top row S: slots 0..3
    const sVals = [fmt(P.a), fmt(P.a * P.r), '...', fmt(t.lastTerm)];
    const sSubs = ['D1', 'D2', '', 'D' + fmt(P.n)];
    for (let i = 0; i < 4; i++) {
      const cx = sx(i);
      if (i === 2) {
        drawDotsSlot(ctx, c, cx, row1Y, cellW, cellH);
      } else {
        drawTile(ctx, c, cx, row1Y, cellW, cellH, s1Col, sVals[i], sSubs[i]);
      }
    }

    // Bottom row rS: slides right by 1 slot (0 -> 1)
    const slidePx = (cellW + gap) * anim;
    const rVals = [fmt(P.a * P.r), '...', fmt(t.lastTerm)];
    for (let i = 0; i < 3; i++) {
      const cx = sx(i) + slidePx;
      if (i === 1) {
        drawDotsSlot(ctx, c, cx, row2Y, cellW, cellH);
      } else {
        drawTile(ctx, c, cx, row2Y, cellW, cellH, alpha(s1Col, 0.82), rVals[i], '');
      }
    }

    // Shift arrow from Dn to Tail E
    const dnCx = sx(3) + cellW / 2;
    const tailCx = sx(4) + cellW / 2;
    drawJumpArch(ctx, c, dnCx, row1Y + cellH + 2, tailCx, row2Y - 4, TIMES_TIGHT + fmt(P.r), wrong ? c.bad : s2Col, anim, true);

    // Extra Tail slot (index 4 on row2)
    const tx = sx(3) + slidePx;
    if (!wrong) {
      drawTile(ctx, c, tx, row2Y, cellW, cellH, s2Col, fmt(t.tail), '');
    } else {
      drawTile(ctx, c, tx, row2Y, cellW, cellH, c.bad, fmt(cl.tail), '', { hatched: true });
    }

    // Bottom visual comparison bar inside plotBox for Tail E magnitude
    const barAreaY = row2Y + cellH + 30;
    const barH = 30;
    const barX = box.x + 12;
    const barW = box.w - 24;
    const maxV = Math.max(t.tail, wrong ? cl.tail : 0, gh ? gh.t.tail : 0, 1) * 1.15;
    const wOf = (val) => Math.max(8, (Math.max(0, val) / maxV) * barW);

    ctx.save();
    rr(ctx, barX, barAreaY, barW, barH, 8);
    ctx.fillStyle = alpha(c.bgSurface, 0.7);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.45);
    ctx.stroke();
    ctx.restore();

    if (!wrong) {
      drawBar(ctx, c, barX, barAreaY, wOf(t.tail * anim), barH, s2Col);
      if (gh) dashRect(ctx, c.labelMuted, barX, barAreaY - 3, wOf(gh.t.tail), barH + 6);
    } else {
      drawBar(ctx, c, barX, barAreaY, wOf(cl.tail * anim), barH, c.bad, { hatched: true });
      if (ghostK > 0.05) {
        ctx.save();
        ctx.globalAlpha *= ghostK;
        dashRect(ctx, c.label, barX, barAreaY - 3, wOf(t.tail), barH + 6);
        ctx.restore();
      }
    }

    // Solid-backed pills drawn LAST
    const pillTxt = !wrong
      ? 'E = ' + fmt(P.a) + TIMES_TIGHT + fmt(P.r) + '^' + fmt(P.n) + ' = ' + fmt(t.tail)
      : (dr === 'useNMinusOne'
        ? 'claimed ' + fmt(cl.tail) + ' (really ' + fmt(t.tail) + ')'
        : 'claimed ' + fmt(cl.tail) + ' (really ' + fmt(t.tail) + ')');
    barTopTag(ctx, c, pillTxt, barX + barW / 2, barAreaY + barH + 20, wrong ? c.bad : s2Col);

    return { heroX: tailCx, heroY: row2Y + cellH / 2 };
  }

  /** Step 2: Aligned rS over S with cancelling middle terms + difference bar D = E - a. */
  _srCancelRows(ctx, c, v, Ly, box, anim, ghostK, s1Col, s2Col, s3Col) {
    const { P, truth: t, claim: cl, draw: dr, wrong, ghost: gh } = v;
    const narrowCard = box.w < 350;
    const titleY = box.y + 14;
    ctx.save();
    ctx.font = font(c, 800, 15);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const title = narrowCard
      ? 'Cancel middle: ' + fmt(P.r) + 'S' + MINUS + 'S'
      : 'Subtract rows: middle terms cancel';
    ctx.fillText(title, box.x + 8, titleY);
    ctx.restore();

    const lblW = narrowCard ? 36 : 44;
    const gx0 = box.x + lblW + 6;
    const gw = Math.max(120, box.w - lblW - 14);
    const slots = 5;
    const gap = 6;
    const cellW = (gw - gap * (slots - 1)) / slots;
    const cellH = 38;
    const rowTopY = box.y + 38;
    const rowBotY = rowTopY + cellH + 14;
    const sx = (i) => gx0 + i * (cellW + gap);

    ctx.save();
    ctx.font = font(c, 800, 15, true);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = s2Col;
    ctx.fillText(fmt(P.r) + 'S', gx0 - 8, rowTopY + cellH / 2);
    ctx.fillStyle = s1Col;
    ctx.fillText(MINUS.trim() + 'S', gx0 - 8, rowBotY + cellH / 2);
    ctx.restore();

    // Top row rS: slots 1..4
    const fadeMid = 1 - 0.62 * anim;
    const midVals = [fmt(P.a * P.r), '...', fmt(t.lastTerm)];
    for (let k = 0; k < 3; k++) {
      const cx = sx(k + 1);
      ctx.save();
      ctx.globalAlpha *= fadeMid;
      if (k === 1) {
        drawDotsSlot(ctx, c, cx, rowTopY, cellW, cellH);
        drawDotsSlot(ctx, c, cx, rowBotY, cellW, cellH);
      } else {
        drawTile(ctx, c, cx, rowTopY, cellW, cellH, s1Col, midVals[k], '');
        drawTile(ctx, c, cx, rowBotY, cellW, cellH, s1Col, midVals[k], '');
      }
      ctx.restore();
      // Diagonal cancel strike across matching pairs
      if (k !== 1 && anim > 0.25) {
        const sa = clamp01((anim - 0.25) / 0.45);
        ctx.save();
        ctx.globalAlpha *= sa * 0.8;
        ctx.strokeStyle = c.labelMuted;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx + 4, rowTopY + 4);
        ctx.lineTo(cx + cellW - 4, rowBotY + cellH - 4);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Surviving ends: +E at slot 4 (top) and -a at slot 0 (bottom)
    drawTile(ctx, c, sx(4), rowTopY, cellW, cellH, s2Col, '+' + fmt(t.tail), '');
    drawTile(ctx, c, sx(0), rowBotY, cellW, cellH, s1Col, MINUS.trim() + fmt(P.a), '');

    // Difference bar D below the subtraction line
    const lineY = rowBotY + cellH + 14;
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(gx0 - 4, lineY);
    ctx.lineTo(gx0 + gw, lineY);
    ctx.stroke();
    ctx.restore();

    const barY = lineY + 14;
    const barH = 34;
    const barX = box.x + 12;
    const barW = box.w - 24;
    // Scale bar visually so the small 'a' trim is clearly visible (exaggerated min slice width)
    const trimFrac = Math.max(0.11, Math.min(0.24, P.a / Math.max(1, t.tail)));
    const trueFrac = 0.78;
    const trimW = Math.round(barW * trimFrac);
    const trueW = Math.round(barW * trueFrac);

    if (!wrong) {
      // Main D bar (left) + dashed trimmed 'a' piece (right)
      drawBar(ctx, c, barX, barY, trueW * anim, barH, s3Col);
      dashRect(ctx, s1Col, barX + trueW + 4, barY + 2, trimW - 4, barH - 4);
      if (gh) {
        const ghFrac = Math.min(0.95, trueFrac * (gh.t.diff / Math.max(1, t.diff)));
        dashRect(ctx, c.labelMuted, barX, barY - 3, Math.max(18, barW * ghFrac), barH + 6);
      }
    } else if (dr === 'keepTailOnly') {
      // Kept whole E: true D + hatched untrimmed 'a' slice
      drawBar(ctx, c, barX, barY, trueW, barH, s3Col);
      drawBar(ctx, c, barX + trueW, barY, trimW * anim, barH, c.bad, { hatched: true });
      if (ghostK > 0.05) {
        ctx.save();
        ctx.globalAlpha *= ghostK;
        dashRect(ctx, c.label, barX - 2, barY - 3, trueW + 4, barH + 6);
        ctx.restore();
      }
    } else {
      // addFirstTerm: E + extra a added on top
      drawBar(ctx, c, barX, barY, trueW, barH, s3Col);
      drawBar(ctx, c, barX + trueW, barY, Math.min(barW - trueW, trimW * 1.45) * anim, barH, c.bad, { hatched: true });
      if (ghostK > 0.05) {
        ctx.save();
        ctx.globalAlpha *= ghostK;
        dashRect(ctx, c.label, barX - 2, barY - 3, trueW + 4, barH + 6);
        ctx.restore();
      }
    }

    // Solid-backed pill drawn LAST
    const pillTxt = !wrong
      ? 'D = ' + fmt(t.tail) + MINUS + fmt(P.a) + ' = ' + fmt(t.diff)
      : 'claimed ' + fmt(cl.diff) + ' (really ' + fmt(t.diff) + ')';
    barTopTag(ctx, c, pillTxt, barX + barW / 2, barY + barH + 20, wrong ? c.bad : s3Col);

    return { heroX: barX + trueW / 2, heroY: barY + barH / 2 };
  }

  /** Step 3 / end / what-if: Partition D = (r - 1)*S_n into (r - 1) equal copies + goal check. */
  _srCopiesBar(ctx, c, v, Ly, box, anim, ghostK, s1Col, s3Col) {
    const { P, truth: t, claim: cl, draw: dr, wrong, ghost: gh } = v;
    const narrowCard = box.w < 350;
    const copies = Math.max(1, Math.round(t.rMinusOne));

    const titleY = box.y + 14;
    ctx.save();
    ctx.font = font(c, 800, 15);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const title = narrowCard
      ? 'Split D into ' + fmt(copies) + ' copies'
      : 'Divide D = ' + fmt(t.diff) + ' into ' + fmt(copies) + ' equal copies of S';
    ctx.fillText(title, box.x + 8, titleY);
    ctx.restore();

    const barX = box.x + 12;
    const barW = box.w - 24;
    const blockY = box.y + 42;
    const blockH = 54;
    const gap = 6;
    const singleW = (barW - gap * (copies - 1)) / copies;

    // Upper band: (r - 1) equal blocks of D
    for (let i = 0; i < copies; i++) {
      const bx = barX + i * (singleW + gap);
      if (!wrong) {
        if (i === 0) {
          const lift = anim * 4;
          drawBar(ctx, c, bx, blockY - lift, singleW, blockH, s3Col);
          if (singleW >= 44) {
            ctx.save();
            ctx.font = font(c, 800, 15, true);
            ctx.fillStyle = inkOn(c, s3Col);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('S=' + fmt(t.total), bx + singleW / 2, blockY - lift + blockH / 2);
            ctx.restore();
          }
        } else {
          ctx.save();
          ctx.globalAlpha *= (0.38 + 0.14 * anim);
          drawBar(ctx, c, bx, blockY, singleW, blockH, s1Col);
          ctx.restore();
          if (singleW >= 54) {
            ctx.save();
            ctx.font = font(c, 700, 15);
            ctx.fillStyle = c.labelMuted;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('copy ' + (i + 1), bx + singleW / 2, blockY + blockH / 2);
            ctx.restore();
          }
        }
      } else if (dr === 'forgetDivideRMinusOne') {
        // All copies filled and hatched in --sim-bad (forgot to divide by r - 1)
        if (i === 0) {
          drawBar(ctx, c, bx, blockY, singleW, blockH, s3Col);
        } else {
          drawBar(ctx, c, bx, blockY, singleW * anim, blockH, c.bad, { hatched: true });
        }
      } else {
        // apSumFormula: show true single block dashed + bad claimed bar below
        ctx.save();
        ctx.globalAlpha *= 0.25;
        drawBar(ctx, c, bx, blockY, singleW, blockH, s1Col);
        ctx.restore();
      }
    }

    if (wrong && dr === 'forgetDivideRMinusOne') {
      ctx.save();
      rr(ctx, barX - 2, blockY - 2, barW + 4, blockH + 4, 9);
      ctx.lineWidth = 3;
      ctx.strokeStyle = c.bad;
      ctx.stroke();
      ctx.restore();
      if (ghostK > 0.05) {
        ctx.save();
        ctx.globalAlpha *= ghostK;
        dashRect(ctx, c.label, barX - 3, blockY - 4, singleW + 6, blockH + 8);
        ctx.restore();
      }
    }

    // Lower band: Direct S_n vs Campus Goal bar chart
    const compY = blockY + blockH + 34;
    const compH = 34;
    const maxVal = Math.max(t.total, P.target, wrong ? cl.total : 0, gh ? gh.t.total : 0, 100) * 1.15;
    const pxW = (val) => Math.max(6, (Math.max(0, val) / maxVal) * barW);

    ctx.save();
    ctx.font = font(c, 700, 15);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('Total S vs campus goal (' + fmt(P.target) + ')', barX, compY - 4);
    ctx.restore();

    // Track
    ctx.save();
    rr(ctx, barX, compY, barW, compH, 8);
    ctx.fillStyle = alpha(c.bgSurface, 0.75);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.45);
    ctx.stroke();
    ctx.restore();

    if (!wrong) {
      drawBar(ctx, c, barX, compY, pxW(t.total * anim), compH, s3Col);
      if (gh) dashRect(ctx, c.labelMuted, barX, compY - 3, pxW(gh.t.total), compH + 6);
    } else {
      drawBar(ctx, c, barX, compY, pxW(cl.total * anim), compH, c.bad, { hatched: true });
      if (ghostK > 0.05) {
        ctx.save();
        ctx.globalAlpha *= ghostK;
        dashRect(ctx, c.label, barX, compY - 3, pxW(t.total), compH + 6);
        ctx.restore();
      }
    }

    // Campus goal goalpost pin
    const goalX = barX + pxW(P.target);
    ctx.save();
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(goalX, compY - 6);
    ctx.lineTo(goalX, compY + compH + 6);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(goalX, compY - 7, 4, 0, Math.PI * 2);
    ctx.fillStyle = c.label;
    ctx.fill();
    ctx.restore();

    // Solid-backed pill drawn LAST (highest z-order)
    const statusTxt = t.gap >= 0
      ? '+' + fmt(t.absGap) + ' over goal'
      : fmt(t.absGap) + ' short of goal';
    const tagTxt = !wrong
      ? 'S=' + fmt(t.total) + ' (' + statusTxt + ')'
      : (dr === 'forgetDivideRMinusOne'
        ? fmt(cl.total) + ' = ' + fmt(copies) + ' copies (really ' + fmt(t.total) + ')'
        : 'AP formula=' + fmt(cl.total) + ' (really ' + fmt(t.total) + ')');
    barTopTag(ctx, c, tagTxt, barX + barW / 2, compY + compH + 22, wrong ? c.bad : s3Col);

    return { heroX: barX + singleW / 2, heroY: blockY + blockH / 2 };
  }

  /** Working card (right): rimmed notebook sheet with numbered 3D badges. */
  _srColumn(ctx, c, v, Ly, u) {
    let items = pillsFor(v);
    if (!items.length) return;
    const { x, y: cy0, w: cw, h: chh } = Ly.col;
    const size = Ly.px, lineH = size + 5, gap = 8;
    const tabH = size + 16;
    const accent = v.cmp && !v.cmp.method ? c.s5ink : (v.wrong ? c.bad : c.s3);
    sheet(ctx, c, x, cy0, cw, chh, 16, c.bgSurface);

    ctx.save();
    rr(ctx, x, cy0, cw, tabH, 16);
    ctx.clip();
    ctx.fillStyle = mix(c.bgSurface, accent, 0.22);
    ctx.fillRect(x, cy0, cw, tabH);
    ctx.fillStyle = accent;
    ctx.fillRect(x, cy0 + tabH - 4, cw, 4);
    ctx.restore();
    ctx.font = font(c, 800, size, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('working', x + 14, cy0 + tabH / 2);

    const bub = Math.round(size * 0.56);
    const textX = x + 12 + bub * 2 + 8;
    const textW = x + cw - 10 - textX;
    ctx.save();
    ctx.font = font(c, 700, size);
    for (const it of items) {
      it.lines = wrap(ctx, it.t, textW);
      it.h = (it.lines.length - 1) * lineH + size + 12;
    }
    ctx.restore();

    const y0 = cy0 + tabH + 10, lim = cy0 + chh - 10;
    const total = (list) => list.reduce((s, it) => s + it.h + gap, 0) - gap;
    while (items.length > 1 && total(items) > lim - y0) {
      const low = Math.min(...items.map((it) => it.prio));
      let idxDrop = -1;
      for (let j = items.length - 1; j >= 0; j--) if (items[j].prio === low) { idxDrop = j; break; }
      items = items.filter((_, j) => j !== idxDrop);
    }
    let y = y0, num = 0;
    const n = items.length, playing = v.dur > 0 && u < 1;
    items.forEach((it, i) => {
      const a = playing ? clamp01((u - (0.16 + (0.58 * i) / n)) / 0.14) : 1;
      if (it.k !== 'really') num += 1;
      if (a > 0) workLine(ctx, c, it, num, x + 8, y, cw - 16, textX, size, lineH, bub, a);
      y += it.h + gap;
    });
  }

  /** Bottom strip: setup shows 3 given tiles; active steps show a comparison meter bar. */
  _srStrip(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    if (!v.method && v.solved === 0) {
      const gap = 10;
      const tileW = Math.floor((S.w - gap * 2) / 3);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Day 1 count', val: fmt(P.a) + ' saplings', col: c.s1 },
        { title: 'Daily ratio', val: TIMES_TIGHT + fmt(P.r) + ' each day', col: c.s2 },
        { title: 'Plan & goal', val: fmt(P.n) + 'd | ' + fmt(P.target), col: c.s3 },
      ];
      cards.forEach((cd, i) => {
        const cx0 = S.x + i * (tileW + gap);
        sheet(ctx, c, cx0, S.y, tileW, tileH, 14, mix(c.bgSurface, cd.col, 0.14));
        ctx.font = font(c, 700, Math.max(15, size - 2));
        ctx.fillStyle = c.labelMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cd.title, cx0 + tileW / 2, S.y + tileH * 0.33);
        ctx.font = font(c, 800, Math.max(15, size - 1), true);
        ctx.fillStyle = c.label;
        ctx.fillText(cd.val, cx0 + tileW / 2, S.y + tileH * 0.72);
      });
      return;
    }

    const L = meterOf(v, c);
    const playing = v.dur > 0 && u < 1;
    const grow = playing ? easeOut(clamp01((u - 0.32) / 0.44)) : 1;
    const ghostA = playing ? clamp01((u - 0.60) / 0.25) : 1;

    sheet(ctx, c, S.x, S.y, S.w, S.h - 6, 14, c.bgSurface);

    const hy = S.y + 8 + size * 0.55;
    ctx.font = font(c, 800, size);
    ctx.textBaseline = 'middle';
    const rightCol = L.rightBad ? c.bad : (L.rightCmp ? c.s5ink : c.label);
    const rw = L.rightText ? ctx.measureText(L.rightText).width : 0;
    if (L.rightText) {
      ctx.fillStyle = rightCol;
      ctx.textAlign = 'right';
      ctx.fillText(L.rightText, S.x + S.w - 14, hy);
    }
    const maxLeftW = S.w - 28 - (rw ? rw + 14 : 0);
    let leftTxt = L.leftText;
    if (ctx.measureText(leftTxt).width > maxLeftW && L.leftShort) leftTxt = L.leftShort;
    ctx.fillStyle = L.leftBad ? c.bad : c.label;
    ctx.textAlign = 'left';
    ctx.fillText(leftTxt, S.x + 14, hy);

    const bx = S.x + 14, bw = S.w - 28;
    const hasGhost = L.ghostVal != null;
    const by = S.y + (hasGhost ? 43 : 48);
    const bh = hasGhost ? 22 : 26;

    const vals = [0, L.activeVal];
    if (L.ghostVal != null) vals.push(L.ghostVal);
    if (L.refVal != null) vals.push(L.refVal);
    const dMax = Math.max(...vals, 1) * 1.1;
    const pxOf = (val) => bx + (Math.max(0, val) / dMax) * bw;

    rr(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    const segW = Math.max(0, pxOf(L.activeVal * grow) - bx);
    if (segW >= 2) {
      ctx.save();
      rr(ctx, bx, by + 2, segW, bh, 7);
      ctx.fillStyle = darken(L.col, 0.35);
      ctx.fill();
      rr(ctx, bx, by, segW, bh - 2, 7);
      ctx.fillStyle = L.col;
      ctx.fill();
      if (L.leftBad) {
        hatch(ctx, darken(c.bad, 0.25), bx, by, segW, bh - 2, 8);
        rr(ctx, bx, by, segW, bh - 2, 7);
      }
      ctx.lineWidth = 2;
      ctx.strokeStyle = darken(L.col, 0.35);
      ctx.stroke();
      ctx.restore();
    }

    if (hasGhost && ghostA > 0.02) {
      const gw = Math.max(0, pxOf(L.ghostVal) - bx);
      if (gw >= 2) {
        ctx.save();
        ctx.globalAlpha *= ghostA;
        dashRect(ctx, L.ghostMuted ? c.labelMuted : c.label, bx, by + bh + 4, gw, 10);
        ctx.restore();
      }
    }

    if (L.refVal != null) {
      const xm = pxOf(L.refVal);
      ctx.save();
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xm, by - 4);
      ctx.lineTo(xm, by + bh + (hasGhost ? 15 : 4));
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(xm, by - 5, 4, 0, Math.PI * 2);
      ctx.fillStyle = c.label;
      ctx.fill();
      ctx.restore();
      if (L.leftBad && grow > 0.7) {
        drawBadge(ctx, c, 'cross', bx + segW, by + bh / 2, 10, c.bad);
      }
    }
  }
}

function sheet(ctx, c, x, y, w, h, r, fill) {
  ctx.save();
  rr(ctx, x, y + 4, w, h, r);
  ctx.fillStyle = mix(fill, c.stroke, 0.55);
  ctx.fill();
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = mix(fill, c.stroke, 0.85);
  ctx.stroke();
  ctx.restore();
}

function outlineChip(ctx, c, text, x, y, size, col) {
  const { w, h } = chipSize(ctx, c, text, size);
  ctx.save();
  rr(ctx, x, y - h / 2, w, h, h / 2);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.setLineDash([7, 4]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = col;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = font(c, 800, size);
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 1);
  ctx.restore();
}

function drawTile(ctx, c, x, y, w, h, col, val, sub, opt = {}) {
  ctx.save();
  rr(ctx, x, y + 2, w, h, 8);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h - 2, 8);
  ctx.fillStyle = col;
  ctx.fill();
  if (opt.hatched) {
    hatch(ctx, darken(col, 0.28), x, y, w, h - 2, 7);
    rr(ctx, x, y, w, h - 2, 8);
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = darken(col, 0.35);
  ctx.stroke();

  const textCol = inkOn(c, col);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font(c, 800, 15, true);
  ctx.fillStyle = textCol;
  ctx.fillText(val, x + w / 2, y + h / 2 - 1);
  if (sub) {
    ctx.font = font(c, 700, 15);
    ctx.fillStyle = c.labelMuted;
    ctx.textBaseline = 'bottom';
    ctx.fillText(sub, x + w / 2, y - 3);
  }
  ctx.restore();
}

function drawDotsSlot(ctx, c, x, y, w, h) {
  ctx.save();
  ctx.font = font(c, 800, 16);
  ctx.fillStyle = c.labelMuted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('...', x + w / 2, y + h / 2);
  ctx.restore();
}

function drawBar(ctx, c, x, y, w, h, col, opt = {}) {
  ctx.save();
  rr(ctx, x, y + 2, Math.max(4, w), Math.max(3, h), 7);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, x, y, Math.max(4, w), Math.max(3, h - 2), 7);
  ctx.fillStyle = col;
  ctx.fill();
  if (opt.hatched) {
    hatch(ctx, darken(col, 0.28), x, y, Math.max(4, w), Math.max(3, h - 2), 8);
    rr(ctx, x, y, Math.max(4, w), Math.max(3, h - 2), 7);
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = darken(col, 0.35);
  ctx.stroke();
  if (w > 16 && h > 14 && !opt.hatched) {
    ctx.strokeStyle = alpha(lighten(col, 0.55), 0.65);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 5, y + 4);
    ctx.lineTo(x + Math.min(w - 5, 28), y + 4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawJumpArch(ctx, c, x1, y1, x2, y2, label, col, a, showLabel) {
  ctx.save();
  ctx.globalAlpha *= a;
  const mx = (x1 + x2) / 2;
  const my = Math.min(y1, y2) - 14;
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx, my, x2, y2);
  ctx.stroke();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(x2, y2, 3, 0, Math.PI * 2);
  ctx.fill();
  if (showLabel) {
    ctx.font = font(c, 800, 15, true);
    ctx.fillStyle = col;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, mx, my + 4);
  }
  ctx.restore();
}

function barTopTag(ctx, c, text, x, y, col) {
  ctx.save();
  ctx.font = font(c, 800, 15, true);
  const w = ctx.measureText(text).width + 10;
  const h = 22;
  rr(ctx, x - w / 2, y - h / 2, w, h, 6);
  ctx.fillStyle = alpha(c.bgSurface, 0.94);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = alpha(col, 0.85);
  ctx.stroke();
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

function axisLabel(ctx, c, text, x, y, col) {
  ctx.save();
  ctx.font = font(c, 800, 15, true);
  ctx.fillStyle = col;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

function workLine(ctx, c, it, num, x, y, w, textX, size, lineH, bub, a) {
  const kc = { s1: c.s1, s2: c.s2, lawn: c.s3, bad: c.bad, muted: c.stroke, cmp: c.s5ink }[it.k] || c.stroke;
  ctx.save();
  ctx.globalAlpha *= a;
  if (it.k === 'lawn' || it.k === 'cmp') {
    rr(ctx, x, y, w, it.h, 10);
    ctx.fillStyle = mix(c.bgSurface, kc, 0.2);
    ctx.fill();
  } else if (it.k === 'really') {
    rr(ctx, x, y, w, it.h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.setLineDash([7, 4]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.label;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const bx = x + 4 + bub, by = y + 6 + size / 2;
  if (it.k === 'really') {
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.label;
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(4, bub - 2), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    ctx.beginPath();
    ctx.arc(bx, by + 2.5, bub, 0, Math.PI * 2);
    ctx.fillStyle = darken(kc, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, bub, 0, Math.PI * 2);
    ctx.fillStyle = kc;
    ctx.fill();
    ctx.font = font(c, 800, size, true);
    ctx.fillStyle = inkOn(c, kc);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), bx, by + 1);
  }
  ctx.font = font(c, 700, size);
  ctx.fillStyle = c.label;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  it.lines.forEach((l, i) => ctx.fillText(l, textX, by + i * lineH + 1));
  ctx.restore();
}

function meterOf(v, c) {
  const { P, truth: t, claim: cl, method, mstep, solved, ghost: gh, changed: chg } = v;
  const anyChg = !!(gh && (chg.a || chg.r || chg.n));

  if ((method && mstep === 's1') || (!method && solved === 1)) {
    if (!v.wrong) {
      return {
        activeVal: t.tail,
        refVal: t.tail,
        ghostVal: gh ? gh.t.tail : null,
        ghostMuted: true,
        col: anyChg ? c.s5ink : c.s2,
        leftText: 'Tail E = ' + fmt(P.a) + TIMES + fmt(P.r) + '^' + fmt(P.n) + ' = ' + fmt(t.tail),
        leftShort: 'E = ' + fmt(t.tail),
        rightText: 'exp ' + fmt(P.n),
        rightCmp: anyChg,
      };
    }
    return {
      activeVal: cl.tail,
      refVal: t.tail,
      ghostVal: t.tail,
      col: c.bad,
      leftText: 'claimed E = ' + fmt(cl.tail),
      leftShort: 'E = ' + fmt(cl.tail),
      leftBad: true,
      rightText: 'really ' + fmt(t.tail),
      rightBad: true,
    };
  }

  if ((method && mstep === 's2') || (!method && solved === 2)) {
    if (!v.wrong) {
      return {
        activeVal: t.diff,
        refVal: t.diff,
        ghostVal: gh ? gh.t.diff : null,
        ghostMuted: true,
        col: anyChg ? c.s5ink : c.s3,
        leftText: 'Diff D = ' + fmt(t.tail) + MINUS + fmt(P.a) + ' = ' + fmt(t.diff),
        leftShort: 'D = ' + fmt(t.diff),
        rightText: fmt(t.rMinusOne) + ' copies',
        rightCmp: anyChg,
      };
    }
    return {
      activeVal: cl.diff,
      refVal: t.diff,
      ghostVal: t.diff,
      col: c.bad,
      leftText: 'claimed D = ' + fmt(cl.diff),
      leftShort: 'D = ' + fmt(cl.diff),
      leftBad: true,
      rightText: 'really ' + fmt(t.diff),
      rightBad: true,
    };
  }

  // s3 / end / what-if
  if (!v.wrong) {
    const goalTag = t.gap >= 0 ? 'goal ' + fmt(P.target) + ' (+' + fmt(t.absGap) + ')' : 'goal ' + fmt(P.target) + ' (' + MINUS.trim() + fmt(t.absGap) + ')';
    return {
      activeVal: t.total,
      refVal: P.target,
      ghostVal: gh ? gh.t.total : null,
      ghostMuted: true,
      col: anyChg ? c.s5ink : c.s3,
      leftText: 'Total S_' + fmt(P.n) + ' = ' + fmt(t.diff) + DIV + fmt(t.rMinusOne) + ' = ' + fmt(t.total),
      leftShort: 'S = ' + fmt(t.total),
      rightText: gh ? 'orig: ' + fmt(gh.t.total) : goalTag,
      rightCmp: anyChg,
    };
  }
  return {
    activeVal: cl.total,
    refVal: t.total,
    ghostVal: t.total,
    col: c.bad,
    leftText: 'claimed S = ' + fmt(cl.total),
    leftShort: 'S = ' + fmt(cl.total),
    leftBad: true,
    rightText: 'really ' + fmt(t.total),
    rightBad: true,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if: E = ' + fmt(t.tail), 'cmp', 9);
    add('what if: D = ' + fmt(t.diff), 'cmp', 9);
    add('what if: S = ' + fmt(t.total), 'cmp', 9);
  }

  switch (dr) {
    case 'shiftedTail':
      add(fmt(P.r) + '^' + fmt(P.n) + ' = ' + fmt(t.rPowN), 'muted');
      add('E = ' + fmt(P.a) + TIMES + fmt(t.rPowN), 's2');
      add('tail E = ' + fmt(t.tail), 'lawn', 3);
      break;
    case 'useNMinusOne':
      add(fmt(P.a) + TIMES + fmt(P.r) + '^' + fmt(t.nMinusOne) + ' = ' + fmt(cl.tail), 'bad');
      add('that is Day ' + fmt(P.n) + ', not ' + fmt(P.r) + 'S tail', 'bad');
      add('really ' + fmt(P.r) + '^' + fmt(P.n) + ': ' + fmt(t.tail), 'really', 2);
      break;
    case 'linearGrowthTerm':
      add(fmt(P.a) + TIMES + fmt(P.r) + TIMES + fmt(P.n) + ' = ' + fmt(cl.tail), 'bad');
      add('linear, not power ' + fmt(P.r) + '^' + fmt(P.n), 'bad');
      add('really ' + fmt(t.tail), 'really', 2);
      break;
    case 'subtractFirstTerm':
      add('middle terms cancel', 'muted');
      add('D = ' + fmt(t.tail) + MINUS + fmt(P.a), 's1');
      add('D = ' + fmt(t.diff), 'lawn', 3);
      break;
    case 'keepTailOnly':
      add('kept E = ' + fmt(cl.diff), 'bad');
      add('did not subtract a = ' + fmt(P.a), 'bad');
      add('really ' + fmt(t.tail) + MINUS + fmt(P.a) + ' = ' + fmt(t.diff), 'really', 2);
      break;
    case 'addFirstTerm':
      add(fmt(t.tail) + ' + ' + fmt(P.a) + ' = ' + fmt(cl.diff), 'bad');
      add('added a instead of subtracting', 'bad');
      add('really ' + fmt(t.tail) + MINUS + fmt(P.a) + ' = ' + fmt(t.diff), 'really', 2);
      break;
    case 'divideByRMinusOne':
      add('copies = ' + fmt(P.r) + MINUS + '1 = ' + fmt(t.rMinusOne), 'muted');
      add(fmt(t.diff) + DIV + fmt(t.rMinusOne) + ' = ' + fmt(t.total), 's2');
      add('S_' + fmt(P.n) + ' = ' + fmt(t.total), 'lawn', 3);
      break;
    case 'forgetDivideRMinusOne':
      add('took D = ' + fmt(cl.total), 'bad');
      add('that is ' + fmt(t.rMinusOne) + ' copies of S', 'bad');
      add('really divide by ' + fmt(t.rMinusOne) + ': ' + fmt(t.total), 'really', 2);
      break;
    case 'apSumFormula':
      add('(' + fmt(P.n) + '/2)(' + fmt(P.a) + '+' + fmt(t.lastTerm) + ') = ' + fmt(cl.total), 'bad');
      add('AP average fails for a GP', 'bad');
      add('really ' + fmt(t.diff) + DIV + fmt(t.rMinusOne) + ' = ' + fmt(t.total), 'really', 2);
      break;
    default:
      break;
  }
  return out;
}

function niceCeil(val) {
  if (val <= 10) return 10;
  const pow = Math.pow(10, Math.floor(Math.log10(val)));
  const n = val / pow;
  const mult = n <= 1.2 ? 1.2 : (n <= 1.5 ? 1.5 : (n <= 2 ? 2 : (n <= 2.5 ? 2.5 : (n <= 3 ? 3 : (n <= 4 ? 4 : (n <= 5 ? 5 : (n <= 6 ? 6 : (n <= 8 ? 8 : 10))))))));
  return Math.ceil(mult * pow);
}

function makeTicks(min, max, approxCount) {
  const span = Math.max(1, max - min);
  const raw = span / Math.max(2, approxCount);
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / pow;
  const step = (n <= 1 ? 1 : (n <= 2 ? 2 : (n <= 2.5 ? 2.5 : (n <= 5 ? 5 : 10)))) * pow;
  const out = [];
  const start = Math.ceil(min / step) * step;
  for (let v = start; v <= max + step * 0.01; v += step) {
    out.push(Math.round(v * 1e6) / 1e6);
  }
  if (!out.some((x) => Math.abs(x) < 1e-6) && min <= 0 && max >= 0) out.push(0);
  return out.sort((a, b) => a - b);
}

function wrap(ctx, text, maxW) {
  const words = String(text).split(' ');
  const lines = [];
  let cur = '';
  for (const wd of words) {
    const tryL = cur ? cur + ' ' + wd : wd;
    if (cur && ctx.measureText(tryL).width > maxW) { lines.push(cur); cur = wd; } else cur = tryL;
  }
  if (cur) lines.push(cur);
  return lines;
}

function hatch(ctx, col, x, y, w, h, gap = 8) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let s = -h; s < w; s += gap) {
    ctx.moveTo(x + s, y + h);
    ctx.lineTo(x + s + h, y);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.restore();
}

function dashRect(ctx, col, x, y, w, h) {
  ctx.save();
  ctx.setLineDash([7, 5]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = col;
  rr(ctx, x, y, w, h, 4);
  ctx.stroke();
  ctx.restore();
}

function worldOf(params) {
  const P = { ...SaplingRelaySumScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(SaplingRelaySumScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return SaplingRelaySumScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && SaplingRelaySumScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? SaplingRelaySumScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['shiftedTail', 'subtractFirstTerm', 'divideByRMinusOne'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && SaplingRelaySumScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: SaplingRelaySumScene.METHODS[cs.method].step };
  } else if (cs && isObj(cs.params)) {
    const Pc = worldOf({ ...P, ...cs.params });
    const tc = safe(Pc);
    if (tc) {
      ghost = { P, t: truth };
      for (const k of Object.keys(Pc)) if (Pc[k] !== P[k]) changed[k] = true;
      P = Pc; truth = tc;
      cmp = { method: null, P: Pc, t: tc, step: cstep };
    }
  }
  const claim = method ? safe({ ...P, method }) || truth : truth;
  const dur = method ? 1.4 : 0;
  return { P, truth, upTo, method, mstep, shown, solved, draw, claim, wrong, cmp, ghost, changed, dur };
}
