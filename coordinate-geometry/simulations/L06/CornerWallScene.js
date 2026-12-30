/**
 * CornerWallScene - q-l06-p01, intercepts and general form of a line (A*x + B*y = C).
 * A straight diagonal boundary wall across a rectangular garden corner follows A*x + B*y = C
 * (x, y in metres, A, B, C > 0).
 *   s1  x-intercept xInt = C / A (set y = 0).
 *       Traps: swapCoeffForX (C / B) and useConstantAsIntercept (C).
 *   s2  y-intercept yInt = C / B (set x = 0).
 *       Traps: swapCoeffForY (C / A) and subCoeffFromC (C - B).
 *   s3  area of triangular corner plot bounded by the wall and both axes: area = 0.5 * xInt * yInt.
 *       Traps: dropHalfTriangle (xInt * yInt) and addIntercepts (xInt + yInt).
 * Hero: "garden corner coordinate plot" — an overhead coordinate grid showing the two garden
 * boundary walls along the x- and y-axes, the diagonal wall A*x + B*y = C, highlighted intercept
 * pins (xInt, 0) and (0, yInt), and the shaded triangular corner plot OAB with a dashed enclosing
 * rectangle. Paired with a rimmed working ledger card (right) and comparison strip (bottom).
 * Colour map: --sim-series-1 x-intercept; --sim-series-2 y-intercept; --sim-series-3 diagonal wall
 * and triangular corner plot area; --sim-bad trap mismatches (hatched bands/regions);
 * --sim-series-5-ink what-if changed world. True / given-world references are dashed outlines.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, pill, chipSize, rr, font, alpha, inkOn,
  darken, mix, outBack, drawBadge, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { stateKey, emitState } from 'simulations/base/SceneWorlds.js';

const TIMES = ' ' + String.fromCharCode(215) + ' ';
const MINUS = ' ' + String.fromCharCode(8722) + ' ';
const DIV = ' ' + String.fromCharCode(247) + ' ';
const NB = String.fromCharCode(160);
const UNIT_M = NB + 'm';
const UNIT_M2 = NB + 'm' + String.fromCharCode(178);
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = { s1: 'setYZeroDivA', s2: 'setXZeroDivB', s3: 'halfInterceptProduct', end: 'halfInterceptProduct' };

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e4) / 1e4;
  return String(Object.is(r, -0) ? 0 : r);
};
const fmtEq = (A, B, C) => fmt(A) + 'x + ' + fmt(B) + 'y = ' + fmt(C);
const fmtTick = (x) => {
  const n = Math.round(Number(x) * 1e3) / 1e3;
  if (Math.abs(n) >= 1000) {
    const k = Math.round((n / 1000) * 10) / 10;
    return String(k) + 'k';
  }
  return String(Object.is(n, -0) ? 0 : n);
};
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export class CornerWallScene extends SimScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'An overhead coordinate grid of a rectangular garden corner showing two boundary walls along the horizontal and vertical axes and a straight diagonal wall cutting across the corner. Active steps highlight the horizontal intercept pin on the x-axis, the vertical intercept pin on the y-axis, and the shaded right-angled triangular corner plot enclosed by the diagonal wall and both axes beside a dashed enclosing rectangle. On the right, a working ledger card lists each step with numbered badges. When a method differs from the truth, hatched mismatch bands or overflow regions and dashed ghost outlines marked really show the true intercept or triangular plot beside it. A comparison strip at the bottom tracks the active measurement against the true or given-world value. A what-if choice redraws the wall, intercepts, and corner plot in the what-if colour with the original given world shown as dashed outlines.';

  static METHODS = {
    swapCoeffForX: { step: 's1' },
    setYZeroDivA: { step: 's1' },
    useConstantAsIntercept: { step: 's1' },
    swapCoeffForY: { step: 's2' },
    subCoeffFromC: { step: 's2' },
    setXZeroDivB: { step: 's2' },
    halfInterceptProduct: { step: 's3' },
    dropHalfTriangle: { step: 's3' },
    addIntercepts: { step: 's3' },
  };

  static PARAMS = { A: 4, B: 6, C: 24 };

  static UNITS = {
    xInt: 'm',
    yInt: 'm',
    rectArea: 'm²',
    area: 'm²',
    wallSum: 'm',
    lhsCheck: 'none',
  };

  static LABELS = {
    xInt: 'x-intercept',
    yInt: 'y-intercept',
    rectArea: 'enclosing rectangle area',
    area: 'triangular plot area',
    wallSum: 'sum of axis walls',
  };

  /**
   * Pure. No method: true x-intercept, y-intercept, enclosing rectangle area, and triangular plot area.
   * method: what that method claims.
   * from: { xInt, yInt } supports error-carried-forward (ECF) from parts (a) and (b) into part (c).
   */
  static outcome(params = {}) {
    const p = { ...CornerWallScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const n = (k) => {
      const v = Number(p[k]);
      if (!Number.isFinite(v)) throw new Error('corner wall outcome: param ' + k + ' is not a number');
      return v;
    };
    const A = n('A'), B = n('B'), C = n('C');
    if (!(A > 0) || !(B > 0) || !(C > 0)) {
      throw new Error('corner wall outcome: require A > 0, B > 0, C > 0');
    }
    if (method && !CornerWallScene.METHODS[method]) {
      throw new Error('corner wall outcome: unknown method ' + method);
    }
    const fin = (k) => (from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k])) ? Number(from[k]) : null);

    const tr = {};
    const fX = fin('xInt');
    const fY = fin('yInt');
    tr.xInt = fX != null ? fX : C / A;
    tr.yInt = fY != null ? fY : C / B;
    tr.rectArea = tr.xInt * tr.yInt;
    tr.area = 0.5 * tr.xInt * tr.yInt;
    tr.wallSum = tr.xInt + tr.yInt;
    tr.lhsCheck = C;

    const c = { ...tr };
    if (method === 'swapCoeffForX') {
      c.xInt = C / B;
      c.lhsCheck = A * c.xInt;
    } else if (method === 'useConstantAsIntercept') {
      c.xInt = C;
      c.lhsCheck = A * c.xInt;
    } else if (method === 'swapCoeffForY') {
      c.yInt = C / A;
      c.lhsCheck = B * c.yInt;
    } else if (method === 'subCoeffFromC') {
      c.yInt = C - B;
      c.lhsCheck = B * c.yInt;
    } else if (method === 'dropHalfTriangle') {
      c.area = tr.rectArea;
    } else if (method === 'addIntercepts') {
      c.area = tr.wallSum;
    }

    const out = {};
    for (const key of Object.keys(c)) out[key] = r9(c[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._cwView = buildView(null);
    this._cwT = this._cwView.dur;
    this._cwKey = null;
    this._cwSent = true;
    this._cwLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._cwView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._cwT = play ? 0 : v.dur;
    this._cwKey = stateKey(state || {});
    this._cwSent = false;
    if (!play) this._cwSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._cwView && this._cwT < this._cwView.dur; }

  heroPoint() {
    const l = this._cwLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 210, y: 210 };
  }

  update(d) {
    if (!this._cwView || this._cwT >= this._cwView.dur) return;
    this._cwT = Math.min(this._cwView.dur, this._cwT + d);
    if (this._cwT >= this._cwView.dur) this._cwSettle();
  }

  _cwSettle() {
    if (this._cwSent || this._cwKey == null) return;
    this._cwSent = true;
    emitState(this, this._cwKey);
  }

  _cwLayout(v) {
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
    const v = this._cwView;
    const u = v.dur > 0 ? Math.min(1, this._cwT / v.dur) : 1;
    const Ly = this._cwLayout(v);
    this._cwLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._cwBoard(ctx, c, v, Ly, u);
    this._cwColumn(ctx, c, v, Ly, u);
    this._cwStrip(ctx, c, v, Ly, u);
  }

  /** Hero board: top legend chips + overhead garden corner coordinate plot. */
  _cwBoard(ctx, c, v, Ly, u) {
    const { P } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const anim = playing ? easeOut(clamp01((u - 0.10) / 0.55)) : 1;
    const ghostK = v.wrong ? (playing ? outBack(clamp01((u - 0.58) / 0.25)) : 1) : 1;
    const chg = v.changed || {};
    const gh = v.ghost;
    const anyChg = !!(chg.A || chg.B || chg.C);

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    const legItems = [
      { text: fmtEq(P.A, P.B, P.C), col: anyChg ? c.s5ink : c.s3 },
    ];
    if (!(!v.method && v.solved === 0)) {
      legItems.push({ text: 'x-int', col: (chg.A || chg.C) ? c.s5ink : c.s1 });
      if ((v.method && v.mstep !== 's1') || (!v.method && v.solved >= 2)) {
        legItems.push({ text: 'y-int', col: (chg.B || chg.C) ? c.s5ink : c.s2 });
      }
    }
    if (gh) legItems.push({ text: 'given', col: c.labelMuted, outline: true });

    const chipPx = Ly.narrow && Ly.hasCol ? Math.max(15, size - 5) : Math.max(14, size - 2);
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
    const pt = this._cwPlot(ctx, c, v, Ly, plotBox, anim, ghostK);
    Ly.heroX = pt.heroX;
    Ly.heroY = pt.heroY;
  }

  /** Coordinate plot of the garden corner with dynamic bounds, axis walls, intercept pins, and shaded triangle. */
  _cwPlot(ctx, c, v, Ly, box, anim, ghostK) {
    const { P, truth: t, claim: cl, draw: dr, wrong, ghost: gh, changed: chg } = v;
    const isSetup = !v.method && v.solved === 0;
    const isS1 = (v.method && v.mstep === 's1') || (!v.method && v.shown === 's1');
    const isS2 = (v.method && v.mstep === 's2') || (!v.method && v.shown === 's2');
    const isS3 = !isSetup && !isS1 && !isS2;

    const tickPx = 14;

    // Collect key x and y points for dynamic bounds (first quadrant with clean margin)
    const xs = [0, t.xInt];
    const ys = [0, t.yInt];
    if (gh) {
      xs.push(gh.t.xInt);
      ys.push(gh.t.yInt);
    }
    if (wrong) {
      if (isS1) xs.push(cl.xInt);
      else if (isS2) ys.push(cl.yInt);
    }

    const rawXMax = Math.max(4, ...xs);
    const rawYMax = Math.max(4, ...ys);
    const xMin = 0;
    const yMin = 0;
    const xMax = Math.ceil(rawXMax * 1.18 + 1);
    const yMax = Math.ceil(rawYMax * 1.18 + 1);

    const yTicks = makeTicks(yMin, yMax, 5);
    const xTicks = makeTicks(xMin, xMax, 5);

    ctx.save();
    ctx.font = font(c, 700, tickPx);
    let maxTickW = 24;
    for (const yv of yTicks) maxTickW = Math.max(maxTickW, ctx.measureText(fmtTick(yv)).width);
    ctx.restore();

    const cx0 = box.x + Math.ceil(maxTickW) + 12;
    const cx1 = box.x + box.w - 14;
    const cy0 = box.y + 18;
    const cy1 = box.y + box.h - 28;
    const pw = Math.max(60, cx1 - cx0);
    const ph = Math.max(60, cy1 - cy0);

    const sx = (xv) => cx0 + ((xv - xMin) / (xMax - xMin)) * pw;
    const sy = (yv) => cy1 - ((yv - yMin) / (yMax - yMin)) * ph;

    // Gridlines and ticks
    ctx.save();
    ctx.font = font(c, 700, tickPx);
    ctx.textBaseline = 'middle';
    for (const yv of yTicks) {
      const py = sy(yv);
      const isZero = Math.abs(yv) < 1e-6;
      ctx.strokeStyle = alpha(c.stroke, isZero ? 0.9 : 0.2);
      ctx.lineWidth = isZero ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(cx0, py);
      ctx.lineTo(cx1, py);
      ctx.stroke();
      ctx.fillStyle = isZero ? c.label : c.labelMuted;
      ctx.textAlign = 'right';
      ctx.fillText(fmtTick(yv), cx0 - 6, py);
    }
    for (const xv of xTicks) {
      const px = sx(xv);
      const isZero = Math.abs(xv) < 1e-6;
      ctx.strokeStyle = alpha(c.stroke, isZero ? 0.9 : 0.2);
      ctx.lineWidth = isZero ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(px, cy0);
      ctx.lineTo(px, cy1);
      ctx.stroke();
      ctx.fillStyle = isZero ? c.label : c.labelMuted;
      ctx.textAlign = 'center';
      ctx.fillText(fmtTick(xv), px, cy1 + 12);
    }
    ctx.font = font(c, 800, tickPx);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.fillText('y (m)', cx0 + 4, box.y + 7);
    ctx.textAlign = 'right';
    ctx.fillText('x (m)', cx1, cy1 + 24);
    ctx.restore();

    const ox = sx(0), oy = sy(0);
    const ax = sx(t.xInt), ay = sy(0);
    const bx = sx(0), by = sy(t.yInt);

    // Vector 90-degree corner square at origin O(0, 0) where the two garden walls meet
    const sq = 11;
    ctx.save();
    ctx.fillStyle = alpha(c.stroke, 0.14);
    ctx.fillRect(ox, oy - sq, sq, sq);
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox, oy - sq);
    ctx.lineTo(ox + sq, oy - sq);
    ctx.lineTo(ox + sq, oy);
    ctx.stroke();
    ctx.restore();

    const anyChg = !!(chg.A || chg.B || chg.C);
    const xCol = (gh && (chg.A || chg.C)) ? c.s5ink : c.s1;
    const yCol = (gh && (chg.B || chg.C)) ? c.s5ink : c.s2;
    const wallCol = (gh && anyChg) ? c.s5ink : c.s3;

    // Setup state: show ONLY the two garden boundary walls and the diagonal wall line (no solved values!)
    if (isSetup) {
      ctx.save();
      ctx.strokeStyle = wallCol;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(ax, ay);
      ctx.stroke();
      ctx.restore();

      drawDot(ctx, c, ox, oy, 4.5, c.label);
      const midX = (ax + bx) / 2, midY = (ay + by) / 2;
      pointTag(ctx, c, fmtEq(P.A, P.B, P.C), midX, midY, 16, -16, wallCol, cx0 + 4, cx1 - 4, cy0 + 4, cy1 - 4);
      return { heroX: midX, heroY: midY };
    }

    // Ghost given-world diagonal wall & triangle in What-If
    if (gh) {
      const gax = sx(gh.t.xInt), gby = sy(gh.t.yInt);
      ctx.save();
      if (isS3) {
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(gax, oy);
        ctx.lineTo(ox, gby);
        ctx.closePath();
        ctx.fillStyle = alpha(c.labelMuted, 0.08);
        ctx.fill();
      }
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox, gby);
      ctx.lineTo(gax, oy);
      ctx.stroke();
      ctx.restore();
      drawGhostDot(ctx, c, gax, oy, 5);
      drawGhostDot(ctx, c, ox, gby, 5);
    }

    let heroX = (ax + bx) / 2, heroY = (ay + by) / 2;

    if (isS1) {
      // Diagonal wall line
      ctx.save();
      ctx.strokeStyle = alpha(wallCol, 0.85);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(ax, ay);
      ctx.stroke();
      ctx.restore();

      if (!wrong) {
        const curX = ox + (ax - ox) * anim;
        ctx.save();
        ctx.strokeStyle = xCol;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(curX, oy);
        ctx.stroke();
        ctx.restore();

        drawDot(ctx, c, curX, oy, 7, xCol);
        pointTag(ctx, c, '(' + fmt(t.xInt) + ', 0)', curX, oy, 0, -22, xCol, cx0 + 4, cx1 - 4, cy0 + 4, cy1 - 4);
        heroX = ax;
        heroY = oy;
      } else {
        const clX = sx(cl.xInt);
        const curX = ox + (clX - ox) * anim;
        const bandL = Math.min(ax, clX);
        const bandW = Math.abs(clX - ax);
        if (bandW > 3) {
          ctx.save();
          ctx.fillStyle = alpha(c.bad, 0.28);
          ctx.fillRect(bandL, oy - 12, bandW, 12);
          hatchRect(ctx, darken(c.bad, 0.2), bandL, oy - 12, bandW, 12, 7);
          ctx.strokeStyle = c.bad;
          ctx.lineWidth = 2;
          ctx.strokeRect(bandL, oy - 12, bandW, 12);
          ctx.restore();
        }
        drawDot(ctx, c, curX, oy, 7, c.bad);
        pointTag(ctx, c, 'x=' + fmt(cl.xInt), curX, oy, 0, -24, c.bad, cx0 + 4, cx1 - 4, cy0 + 4, cy1 - 4);
        if (ghostK > 0.05) {
          ctx.save();
          ctx.globalAlpha *= ghostK;
          drawGhostDot(ctx, c, ax, oy, 6.5);
          pointTag(ctx, c, 'really ' + fmt(t.xInt), ax, oy, 0, -44, c.label, cx0 + 4, cx1 - 4, cy0 + 4, cy1 - 4);
          ctx.restore();
        }
        heroX = clX;
        heroY = oy;
      }
    } else if (isS2) {
      // Diagonal wall + confirmed x-intercept pin
      ctx.save();
      ctx.strokeStyle = alpha(wallCol, 0.85);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(ax, ay);
      ctx.stroke();
      ctx.restore();
      drawDot(ctx, c, ax, oy, 5.5, xCol);

      if (!wrong) {
        const curY = oy + (by - oy) * anim;
        ctx.save();
        ctx.strokeStyle = yCol;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox, curY);
        ctx.stroke();
        ctx.restore();

        drawDot(ctx, c, ox, curY, 7, yCol);
        pointTag(ctx, c, '(0, ' + fmt(t.yInt) + ')', ox, curY, 38, 0, yCol, cx0 + 4, cx1 - 4, cy0 + 4, cy1 - 4);
        heroX = ox;
        heroY = by;
      } else {
        const clY = sy(cl.yInt);
        const curY = oy + (clY - oy) * anim;
        const bandT = Math.min(by, clY);
        const bandH = Math.abs(clY - by);
        if (bandH > 3) {
          ctx.save();
          ctx.fillStyle = alpha(c.bad, 0.28);
          ctx.fillRect(ox, bandT, 14, bandH);
          hatchRect(ctx, darken(c.bad, 0.2), ox, bandT, 14, bandH, 7);
          ctx.strokeStyle = c.bad;
          ctx.lineWidth = 2;
          ctx.strokeRect(ox, bandT, 14, bandH);
          ctx.restore();
        }
        drawDot(ctx, c, ox, curY, 7, c.bad);
        pointTag(ctx, c, 'y=' + fmt(cl.yInt), ox, curY, 38, 0, c.bad, cx0 + 4, cx1 - 4, cy0 + 4, cy1 - 4);
        if (ghostK > 0.05) {
          ctx.save();
          ctx.globalAlpha *= ghostK;
          drawGhostDot(ctx, c, ox, by, 6.5);
          pointTag(ctx, c, 'really ' + fmt(t.yInt), ox, by, 48, 0, c.label, cx0 + 4, cx1 - 4, cy0 + 4, cy1 - 4);
          ctx.restore();
        }
        heroX = ox;
        heroY = clY;
      }
    } else {
      // s3 / end / what-if: triangular corner plot OAB
      const triPts = [[ox, oy], [ax, oy], [ox, by]];

      if (!wrong) {
        // Subtle dashed enclosing rectangle (shows triangle is half of xInt * yInt)
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = alpha(c.labelMuted, 0.65);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ax, oy);
        ctx.lineTo(ax, by);
        ctx.lineTo(ox, by);
        ctx.stroke();
        ctx.restore();

        // Shaded right-angled triangle OAB
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + (ax - ox) * anim, oy);
        ctx.lineTo(ox, oy + (by - oy) * anim);
        ctx.closePath();
        ctx.fillStyle = alpha(wallCol, 0.26);
        ctx.fill();
        ctx.strokeStyle = wallCol;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();

        drawDot(ctx, c, ax, oy, 6, xCol);
        drawDot(ctx, c, ox, by, 6, yCol);
        pointTag(ctx, c, fmt(t.xInt) + 'm', (ox + ax) / 2, oy, 0, -14, xCol, cx0 + 4, cx1 - 4, cy0 + 4, cy1 - 4);
        pointTag(ctx, c, fmt(t.yInt) + 'm', ox, (oy + by) / 2, 24, 0, yCol, cx0 + 4, cx1 - 4, cy0 + 4, cy1 - 4);

        const cxTri = ox + (ax - ox) * 0.34;
        const cyTri = oy + (by - oy) * 0.34;
        pointTag(ctx, c, fmt(t.area) + UNIT_M2, cxTri, cyTri, 12, -4, wallCol, cx0 + 4, cx1 - 4, cy0 + 4, cy1 - 4);
        heroX = cxTri;
        heroY = cyTri;
      } else if (dr === 'dropHalfTriangle') {
        // Trap: full enclosing rectangle xInt * yInt — shade overflow triangle above diagonal wall in hatched --sim-bad
        const overPts = [[ax, oy], [ax, by], [ox, by]];
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ax, oy);
        ctx.lineTo(ox, by);
        ctx.closePath();
        ctx.fillStyle = alpha(wallCol, 0.16);
        ctx.fill();
        ctx.restore();

        // Overflow upper-right triangle (the extra half wrongly counted!)
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(overPts[0][0], overPts[0][1]);
        ctx.lineTo(overPts[1][0], overPts[1][1]);
        ctx.lineTo(overPts[2][0], overPts[2][1]);
        ctx.closePath();
        ctx.fillStyle = alpha(c.bad, 0.28 * anim);
        ctx.fill();
        hatchPoly(ctx, darken(c.bad, 0.2), overPts, 8);
        ctx.beginPath();
        ctx.moveTo(overPts[0][0], overPts[0][1]);
        ctx.lineTo(overPts[1][0], overPts[1][1]);
        ctx.lineTo(overPts[2][0], overPts[2][1]);
        ctx.closePath();
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();

        // Dashed true triangle outline
        if (ghostK > 0.05) {
          ctx.save();
          ctx.globalAlpha *= ghostK;
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = c.label;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(triPts[0][0], triPts[0][1]);
          ctx.lineTo(triPts[1][0], triPts[1][1]);
          ctx.lineTo(triPts[2][0], triPts[2][1]);
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
        }
        drawDot(ctx, c, ax, oy, 5.5, xCol);
        drawDot(ctx, c, ox, by, 5.5, yCol);
        const overCx = (ax + ax + ox) / 3;
        const overCy = (oy + by + by) / 3;
        pointTag(ctx, c, 'extra half', overCx, overCy, 0, 0, c.bad, cx0 + 4, cx1 - 4, cy0 + 4, cy1 - 4);
        heroX = overCx;
        heroY = overCy;
      } else {
        // Trap: addIntercepts — highlight only the two 1D axis wall edges in hatched --sim-bad beside dashed true triangle
        const stripW = 11;
        ctx.save();
        ctx.fillStyle = alpha(c.bad, 0.3 * anim);
        ctx.fillRect(ox, oy - stripW, (ax - ox) * anim, stripW);
        hatchRect(ctx, darken(c.bad, 0.2), ox, oy - stripW, (ax - ox) * anim, stripW, 6);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2;
        ctx.strokeRect(ox, oy - stripW, (ax - ox) * anim, stripW);

        ctx.fillStyle = alpha(c.bad, 0.3 * anim);
        ctx.fillRect(ox, oy - (oy - by) * anim, stripW, (oy - by) * anim);
        hatchRect(ctx, darken(c.bad, 0.2), ox, oy - (oy - by) * anim, stripW, (oy - by) * anim, 6);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2;
        ctx.strokeRect(ox, oy - (oy - by) * anim, stripW, (oy - by) * anim);
        ctx.restore();

        if (ghostK > 0.05) {
          ctx.save();
          ctx.globalAlpha *= ghostK;
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = c.label;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(ax, oy);
          ctx.lineTo(ox, by);
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
        }
        drawDot(ctx, c, ax, oy, 5.5, xCol);
        drawDot(ctx, c, ox, by, 5.5, yCol);
        pointTag(ctx, c, 'walls=' + fmt(cl.area) + 'm', (ox + ax) / 2, oy, 0, -24, c.bad, cx0 + 4, cx1 - 4, cy0 + 4, cy1 - 4);
        heroX = (ox + ax) / 2;
        heroY = (oy + by) / 2;
      }
    }

    return { heroX, heroY };
  }

  /** Working card (right): rimmed notebook sheet with numbered 3D badges. */
  _cwColumn(ctx, c, v, Ly, u) {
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

  /** Bottom strip: setup shows 3 given tiles; active steps show a comparison bar. */
  _cwStrip(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    if (!v.method && v.solved === 0) {
      const gap = 10;
      const tileW = Math.floor((S.w - gap * 2) / 3);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Diagonal wall', val: fmtEq(P.A, P.B, P.C), col: c.s3 },
        { title: 'x-coeff A', val: 'A = ' + fmt(P.A), col: c.s1 },
        { title: 'y-coeff B', val: 'B = ' + fmt(P.B), col: c.s2 },
      ];
      cards.forEach((cd, i) => {
        const cx0 = S.x + i * (tileW + gap);
        sheet(ctx, c, cx0, S.y, tileW, tileH, 14, mix(c.bgSurface, cd.col, 0.14));
        ctx.font = font(c, 700, Math.max(14, size - 2));
        ctx.fillStyle = c.labelMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cd.title, cx0 + tileW / 2, S.y + tileH * 0.33);
        ctx.font = font(c, 800, Math.max(14, size - (i === 0 ? 1 : 0)), true);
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
    const hi = Math.max(...vals, 1);
    const dMax = hi * 1.1;
    const pxOf = (val) => bx + (Math.max(0, val) / dMax) * bw;
    const x0 = bx;

    // Recessed track
    rr(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    // Active bar
    const xEnd = pxOf(L.activeVal * grow);
    const segW = Math.max(0, xEnd - x0);
    if (segW >= 2) {
      ctx.save();
      rr(ctx, x0, by + 2, segW, bh, 7);
      ctx.fillStyle = darken(L.col, 0.35);
      ctx.fill();
      rr(ctx, x0, by, segW, bh - 2, 7);
      ctx.fillStyle = L.col;
      ctx.fill();
      if (L.leftBad) {
        hatchRect(ctx, darken(c.bad, 0.25), x0, by, segW, bh - 2, 8);
        rr(ctx, x0, by, segW, bh - 2, 7);
      }
      ctx.lineWidth = 2;
      ctx.strokeStyle = darken(L.col, 0.35);
      ctx.stroke();
      ctx.restore();
    }

    // Dashed ghost bar underneath
    if (hasGhost && ghostA > 0.02) {
      const gw = Math.max(0, pxOf(L.ghostVal) - x0);
      if (gw >= 2) {
        ctx.save();
        ctx.globalAlpha *= ghostA;
        dashRect(ctx, L.ghostMuted ? c.labelMuted : c.label, x0, by + bh + 4, gw, 10);
        ctx.restore();
      }
    }

    // Goalpost pin at reference/truth value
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
        drawBadge(ctx, c, 'cross', xEnd, by + bh / 2, 10, c.bad);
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

function drawDot(ctx, c, x, y, r, col) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r + 2, 0, Math.PI * 2);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = darken(col, 0.35);
  ctx.stroke();
  ctx.restore();
}

function drawGhostDot(ctx, c, x, y, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.setLineDash([4, 3]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = c.label;
  ctx.stroke();
  ctx.restore();
}

function pointTag(ctx, c, text, x, y, dx, dy, col, minX, maxX, minY, maxY) {
  ctx.save();
  ctx.font = font(c, 800, 14, true);
  const w = ctx.measureText(text).width + 10;
  const h = 19;
  let cx = x + dx;
  let cy = y + dy;
  if (minX != null && maxX != null) cx = Math.max(minX + w / 2, Math.min(maxX - w / 2, cx));
  if (minY != null && maxY != null) cy = Math.max(minY + h / 2, Math.min(maxY - h / 2, cy));
  const px = cx - w / 2;
  const py = cy - h / 2;
  rr(ctx, px, py, w, h, 6);
  ctx.fillStyle = alpha(c.bgSurface, 0.92);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = alpha(col, 0.85);
  ctx.stroke();
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 0.5);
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

  if ((method && mstep === 's1') || (!method && solved === 1)) {
    if (!v.wrong) {
      return {
        activeVal: t.xInt,
        refVal: t.xInt,
        ghostVal: gh ? gh.t.xInt : null,
        ghostMuted: true,
        col: (gh && (chg.A || chg.C)) ? c.s5ink : c.s1,
        leftText: 'x-int = ' + fmt(P.C) + DIV + fmt(P.A) + ' = ' + fmt(t.xInt) + UNIT_M,
        leftShort: 'x-int = ' + fmt(t.xInt) + UNIT_M,
        rightText: 'point (' + fmt(t.xInt) + ', 0)',
        rightCmp: !!(gh && (chg.A || chg.C)),
      };
    }
    return {
      activeVal: cl.xInt,
      refVal: t.xInt,
      ghostVal: t.xInt,
      col: c.bad,
      leftText: 'claimed x-int = ' + fmt(cl.xInt) + UNIT_M,
      leftShort: 'x = ' + fmt(cl.xInt) + UNIT_M,
      leftBad: true,
      rightText: 'really ' + fmt(t.xInt) + UNIT_M,
      rightBad: true,
    };
  }

  if ((method && mstep === 's2') || (!method && solved === 2)) {
    if (!v.wrong) {
      return {
        activeVal: t.yInt,
        refVal: t.yInt,
        ghostVal: gh ? gh.t.yInt : null,
        ghostMuted: true,
        col: (gh && (chg.B || chg.C)) ? c.s5ink : c.s2,
        leftText: 'y-int = ' + fmt(P.C) + DIV + fmt(P.B) + ' = ' + fmt(t.yInt) + UNIT_M,
        leftShort: 'y-int = ' + fmt(t.yInt) + UNIT_M,
        rightText: 'point (0, ' + fmt(t.yInt) + ')',
        rightCmp: !!(gh && (chg.B || chg.C)),
      };
    }
    return {
      activeVal: cl.yInt,
      refVal: t.yInt,
      ghostVal: t.yInt,
      col: c.bad,
      leftText: 'claimed y-int = ' + fmt(cl.yInt) + UNIT_M,
      leftShort: 'y = ' + fmt(cl.yInt) + UNIT_M,
      leftBad: true,
      rightText: 'really ' + fmt(t.yInt) + UNIT_M,
      rightBad: true,
    };
  }

  // s3 / end / what-if
  const aChg = !!(gh && Math.abs(t.area - gh.t.area) > 1e-6);
  if (!v.wrong) {
    return {
      activeVal: t.area,
      refVal: t.area,
      ghostVal: gh ? gh.t.area : null,
      ghostMuted: true,
      col: aChg ? c.s5ink : c.s3,
      leftText: 'plot area = 0.5' + TIMES + fmt(t.xInt) + TIMES + fmt(t.yInt) + ' = ' + fmt(t.area) + UNIT_M2,
      leftShort: 'area = ' + fmt(t.area) + UNIT_M2,
      rightText: gh ? 'given: ' + fmt(gh.t.area) + UNIT_M2 : 'rect = ' + fmt(t.rectArea) + UNIT_M2,
      rightCmp: aChg,
    };
  }
  return {
    activeVal: cl.area,
    refVal: t.area,
    ghostVal: t.area,
    col: c.bad,
    leftText: 'claimed area = ' + fmt(cl.area) + UNIT_M2,
    leftShort: 'area = ' + fmt(cl.area),
    leftBad: true,
    rightText: 'really ' + fmt(t.area) + UNIT_M2,
    rightBad: true,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if: x-int = ' + fmt(t.xInt) + UNIT_M, 'cmp', 9);
    add('what if: y-int = ' + fmt(t.yInt) + UNIT_M, 'cmp', 9);
    add('what if: area = ' + fmt(t.area) + UNIT_M2, 'cmp', 9);
  }

  switch (dr) {
    case 'setYZeroDivA':
      add('put y = 0: ' + fmt(P.A) + 'x = ' + fmt(P.C), 'muted');
      add('x0 = ' + fmt(P.C) + DIV + fmt(P.A) + ' = ' + fmt(t.xInt) + UNIT_M, 'lawn', 3);
      add('cuts x-axis at (' + fmt(t.xInt) + ', 0)', 's1');
      break;
    case 'swapCoeffForX':
      add('divided by B=' + fmt(P.B) + ': x = ' + fmt(cl.xInt) + UNIT_M, 'bad');
      add(fmt(P.A) + '(' + fmt(cl.xInt) + ') = ' + fmt(cl.lhsCheck) + ' != ' + fmt(P.C), 'bad');
      add('really C/A = ' + fmt(t.xInt) + UNIT_M, 'really', 2);
      break;
    case 'useConstantAsIntercept':
      add('read C = ' + fmt(cl.xInt) + UNIT_M + ' directly', 'bad');
      add(fmt(P.A) + '(' + fmt(cl.xInt) + ') = ' + fmt(cl.lhsCheck) + ' != ' + fmt(P.C), 'bad');
      add('really divide by A: ' + fmt(t.xInt) + UNIT_M, 'really', 2);
      break;
    case 'setXZeroDivB':
      add('put x = 0: ' + fmt(P.B) + 'y = ' + fmt(P.C), 'muted');
      add('y0 = ' + fmt(P.C) + DIV + fmt(P.B) + ' = ' + fmt(t.yInt) + UNIT_M, 'lawn', 3);
      add('cuts y-axis at (0, ' + fmt(t.yInt) + ')', 's2');
      break;
    case 'swapCoeffForY':
      add('divided by A=' + fmt(P.A) + ': y = ' + fmt(cl.yInt) + UNIT_M, 'bad');
      add(fmt(P.B) + '(' + fmt(cl.yInt) + ') = ' + fmt(cl.lhsCheck) + ' != ' + fmt(P.C), 'bad');
      add('really C/B = ' + fmt(t.yInt) + UNIT_M, 'really', 2);
      break;
    case 'subCoeffFromC':
      add('y = ' + fmt(P.C) + MINUS + fmt(P.B) + ' = ' + fmt(cl.yInt) + UNIT_M, 'bad');
      add(fmt(P.B) + '(' + fmt(cl.yInt) + ') = ' + fmt(cl.lhsCheck) + ' != ' + fmt(P.C), 'bad');
      add('really divide by B: ' + fmt(t.yInt) + UNIT_M, 'really', 2);
      break;
    case 'halfInterceptProduct':
      add('base = ' + fmt(t.xInt) + UNIT_M + ', height = ' + fmt(t.yInt) + UNIT_M, 's1');
      add('rect = ' + fmt(t.xInt) + TIMES + fmt(t.yInt) + ' = ' + fmt(t.rectArea) + UNIT_M2, 'muted');
      add('area = 0.5' + TIMES + fmt(t.rectArea) + ' = ' + fmt(t.area) + UNIT_M2, 'lawn', 3);
      break;
    case 'dropHalfTriangle':
      add('x0' + TIMES + 'y0 = ' + fmt(cl.area) + UNIT_M2 + ' (full rect)', 'bad');
      add('counts extra half outside wall', 'bad');
      add('really half: ' + fmt(t.area) + UNIT_M2, 'really', 2);
      break;
    case 'addIntercepts':
      add('x0 + y0 = ' + fmt(cl.area) + UNIT_M + ' (wall length)', 'bad');
      add('1D wall sum, not 2D area', 'bad');
      add('really 0.5' + TIMES + fmt(t.xInt) + TIMES + fmt(t.yInt) + ' = ' + fmt(t.area) + UNIT_M2, 'really', 2);
      break;
    default:
      break;
  }
  return out;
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

function hatchRect(ctx, col, x, y, w, h, gap = 8) {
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

function hatchPoly(ctx, col, pts, gap = 8) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [px, py] of pts) {
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  const w = maxX - minX, h = maxY - minY;
  ctx.save();
  ctx.beginPath();
  pts.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
  ctx.closePath();
  ctx.clip();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let s = -h; s < w; s += gap) {
    ctx.moveTo(minX + s, minY + h);
    ctx.lineTo(minX + s + h, minY);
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
  const P = { ...CornerWallScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(CornerWallScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return CornerWallScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && CornerWallScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? CornerWallScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['setYZeroDivA', 'setXZeroDivB', 'halfInterceptProduct'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && CornerWallScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: CornerWallScene.METHODS[cs.method].step };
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
