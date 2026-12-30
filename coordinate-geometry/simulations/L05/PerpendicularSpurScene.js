/**
 * PerpendicularSpurScene - q-l05-p01, slope and perpendicular lines (m1 * m2 = -1).
 * Existing straight canal passes through A(x1, y1) and B(x2, y2); new perpendicular spur road
 * passes through junction P(x3, y3) and is evaluated at target station x = x4.
 *   s1  perpendicular slope m2: negReciprocal (-1 / m1 = -(x2 - x1) / (y2 - y1)).
 *       Traps: posReciprocal (+1 / m1) and sameSlope (m1).
 *   s2  y-intercept c2 of perpendicular spur road through P: subSlopeTimesX (y3 - m2 * x3).
 *       Traps: addSlopeTimesX (y3 + m2 * x3) and usePointY (y3).
 *   s3  height y4 of perpendicular spur road at station x4: evalSpurLine (m2 * x4 + c2).
 *       Traps: useCanalRule (m1 * x4 + c1) and dropIntercept (m2 * x4).
 * Hero: "coordinate survey map" — an interactive coordinate grid showing main canal AB with its
 * animated rise/run triangle, perpendicular spur road through P with a vector 90-degree corner at
 * the intersection and highlighted y-intercept pin (0, c2), and target station (x4, y4), paired
 * with a rimmed working ledger card (right) and summary bar strip (bottom).
 * Colour map: --sim-series-1 main canal AB & rise/run; --sim-series-2 perpendicular spur road & c2;
 * --sim-series-3 target station (x4, y4) & valid answer highlights; --sim-bad mismatch bands/lines;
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
const DEG = String.fromCharCode(176);
const NB = String.fromCharCode(160);
const UNIT_M = NB + 'm';
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = { s1: 'negReciprocal', s2: 'subSlopeTimesX', s3: 'evalSpurLine', end: 'evalSpurLine' };

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e4) / 1e4;
  return String(Object.is(r, -0) ? 0 : r);
};
const fmtSigned = (x) => {
  const n = Math.round(Number(x) * 1e4) / 1e4;
  if (Object.is(n, -0) || n === 0) return '0';
  return n < 0 ? '-' + String(Math.abs(n)) : String(n);
};
const fmtEq = (m, cVal) => {
  const cv = Math.round(Number(cVal) * 1e4) / 1e4;
  if (Math.abs(cv) < 1e-6) return 'y = ' + fmt(m) + 'x';
  return 'y = ' + fmt(m) + 'x ' + (cv > 0 ? '+ ' + fmt(cv) : '- ' + fmt(Math.abs(cv)));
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

export class PerpendicularSpurScene extends SimScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A coordinate survey map on graph paper showing an existing straight canal through two survey stakes A and B, a junction point P, and a vertical marker for the target station. Active steps animate the rise-and-run triangle on the main canal, the perpendicular spur road through P with a right-angle square at the intersection and its y-intercept pin, and the height at the target station. On the right, a working ledger card lists each step with numbered badges. When a method differs from the truth, hatched mismatch regions and dashed ghost lines marked really show the true perpendicular line beside it. A summary strip at the bottom compares the active value against the true or given-world value. A what-if choice redraws the lines and target station in the what-if colour with the original given world shown as dashed outlines.';

  static METHODS = {
    posReciprocal: { step: 's1' },
    sameSlope: { step: 's1' },
    negReciprocal: { step: 's1' },
    subSlopeTimesX: { step: 's2' },
    addSlopeTimesX: { step: 's2' },
    usePointY: { step: 's2' },
    useCanalRule: { step: 's3' },
    evalSpurLine: { step: 's3' },
    dropIntercept: { step: 's3' },
  };

  static PARAMS = { x1: 0, y1: 2, x2: 4, y2: 4, x3: 3, y3: 8, x4: 5 };

  static UNITS = {
    dx: 'm',
    dy: 'm',
    m1: 'm/m',
    m2: 'm/m',
    c1: 'm',
    c2: 'm',
    m2x3: 'm',
    m2x4: 'm',
    y4: 'm',
    yAtP: 'm',
  };

  static LABELS = {
    dx: 'horizontal run',
    dy: 'vertical change',
    m1: 'main canal slope',
    m2: 'perpendicular slope',
    c1: 'canal y-intercept',
    c2: 'spur y-intercept',
    m2x4: 'slope times x4',
    y4: 'spur height at station',
  };

  /**
   * Pure. No method: the true canal slope, perpendicular slope, spur y-intercept, and target height.
   * method: what that method claims.
   * from: { m2, c2 } supports error-carried-forward (ECF) from part (a) -> (b) -> (c).
   */
  static outcome(params = {}) {
    const p = { ...PerpendicularSpurScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const n = (k) => {
      const v = Number(p[k]);
      if (!Number.isFinite(v)) throw new Error('perpendicular spur outcome: param ' + k + ' is not a number');
      return v;
    };
    const x1 = n('x1'), y1 = n('y1'), x2 = n('x2'), y2 = n('y2');
    const x3 = n('x3'), y3 = n('y3'), x4 = n('x4');
    if (x2 === x1) throw new Error('perpendicular spur outcome: require x2 !== x1');
    if (y2 === y1) throw new Error('perpendicular spur outcome: require y2 !== y1');
    if (method && !PerpendicularSpurScene.METHODS[method]) {
      throw new Error('perpendicular spur outcome: unknown method ' + method);
    }
    const fin = (k) => (from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k])) ? Number(from[k]) : null);

    const tr = {};
    tr.dx = x2 - x1;
    tr.dy = y2 - y1;
    tr.m1 = tr.dy / tr.dx;
    tr.posM1 = tr.m1 > 0;
    tr.negM1 = tr.m1 < 0;
    tr.c1 = y1 - tr.m1 * x1;

    const trueM2 = -1 / tr.m1;
    const fM2 = fin('m2');
    tr.m2 = fM2 != null ? fM2 : trueM2;
    tr.posM2 = tr.m2 > 0;
    tr.negM2 = tr.m2 < 0;
    tr.prod = tr.m1 * tr.m2;

    tr.m2x3 = tr.m2 * x3;
    tr.absM2x3 = Math.abs(tr.m2x3);
    tr.posM2x3 = tr.m2x3 >= 0;
    tr.negM2x3 = tr.m2x3 < 0;

    const trueC2 = y3 - tr.m2x3;
    const fC2 = fin('c2');
    tr.c2 = fC2 != null ? fC2 : trueC2;
    tr.absC2 = Math.abs(tr.c2);
    tr.posC2 = tr.c2 >= 0;
    tr.negC2 = tr.c2 < 0;

    tr.yAtP = tr.m2 * x3 + tr.c2;
    tr.m2x4 = tr.m2 * x4;
    tr.y4 = tr.m2x4 + tr.c2;
    tr.canalAtX4 = tr.m1 * x4 + tr.c1;

    // Intersection of main canal y = m1*x + c1 and perpendicular spur y = m2*x + c2
    if (Math.abs(tr.m1 - tr.m2) > 1e-9) {
      tr.xInt = (tr.c2 - tr.c1) / (tr.m1 - tr.m2);
      tr.yInt = tr.m1 * tr.xInt + tr.c1;
    } else {
      tr.xInt = x3;
      tr.yInt = y3;
    }

    const c = { ...tr };
    if (method === 'posReciprocal') {
      c.m2 = 1 / tr.m1;
      c.prod = tr.m1 * c.m2;
    } else if (method === 'sameSlope') {
      c.m2 = tr.m1;
      c.prod = tr.m1 * c.m2;
    } else if (method === 'addSlopeTimesX') {
      c.c2 = y3 + tr.m2x3;
      c.yAtP = tr.m2 * x3 + c.c2;
    } else if (method === 'usePointY') {
      c.c2 = y3;
      c.yAtP = tr.m2 * x3 + c.c2;
    } else if (method === 'useCanalRule') {
      c.y4 = tr.canalAtX4;
    } else if (method === 'dropIntercept') {
      c.y4 = tr.m2x4;
    }

    const out = {};
    for (const key of Object.keys(c)) out[key] = r9(c[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._psView = buildView(null);
    this._psT = this._psView.dur;
    this._psKey = null;
    this._psSent = true;
    this._psLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._psView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._psT = play ? 0 : v.dur;
    this._psKey = stateKey(state || {});
    this._psSent = false;
    if (!play) this._psSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._psView && this._psT < this._psView.dur; }

  heroPoint() {
    const l = this._psLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 220, y: 210 };
  }

  update(d) {
    if (!this._psView || this._psT >= this._psView.dur) return;
    this._psT = Math.min(this._psView.dur, this._psT + d);
    if (this._psT >= this._psView.dur) this._psSettle();
  }

  _psSettle() {
    if (this._psSent || this._psKey == null) return;
    this._psSent = true;
    emitState(this, this._psKey);
  }

  _psLayout(v) {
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
    const v = this._psView;
    const u = v.dur > 0 ? Math.min(1, this._psT / v.dur) : 1;
    const Ly = this._psLayout(v);
    this._psLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._psBoard(ctx, c, v, Ly, u);
    this._psColumn(ctx, c, v, Ly, u);
    this._psStrip(ctx, c, v, Ly, u);
  }

  /** Hero board: top legend chips + coordinate survey map. */
  _psBoard(ctx, c, v, Ly, u) {
    const { P } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const anim = playing ? easeOut(clamp01((u - 0.10) / 0.55)) : 1;
    const ghostK = v.wrong ? (playing ? outBack(clamp01((u - 0.58) / 0.25)) : 1) : 1;
    const chg = v.changed || {};
    const gh = v.ghost;

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    const legItems = [
      { text: 'B(' + fmt(P.x2) + ',' + fmt(P.y2) + ')', col: chg.y2 ? c.s5ink : c.s1 },
      { text: 'P(' + fmt(P.x3) + ',' + fmt(P.y3) + ')', col: chg.y3 ? c.s5ink : c.s2 },
      { text: 'x4=' + fmt(P.x4), col: chg.x4 ? c.s5ink : c.s3 },
    ];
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
    const pt = this._psPlot(ctx, c, v, Ly, plotBox, anim, ghostK);
    Ly.heroX = pt.heroX;
    Ly.heroY = pt.heroY;
  }

  /** Coordinate survey plane with dynamic bounds, rise/run triangle, perpendicular line, 90-deg corner, and error bands. */
  _psPlot(ctx, c, v, Ly, box, anim, ghostK) {
    const { P, truth: t, claim: cl, draw: dr, wrong, ghost: gh, changed: chg } = v;
    const isSetup = !v.method && v.solved === 0;
    const isS1 = (v.method && v.mstep === 's1') || (!v.method && v.shown === 's1');
    const isS2 = (v.method && v.mstep === 's2') || (!v.method && v.shown === 's2');
    const isS3 = !isSetup && !isS1 && !isS2;

    const tickPx = 14;

    // Collect key x and y points for dynamic bounds
    const xs = [0, P.x1, P.x2, P.x3, P.x4];
    const ys = [0, P.y1, P.y2, P.y3];
    if (!isSetup) {
      xs.push(t.xInt);
      ys.push(t.c1, t.yInt, t.c2);
      if (isS3) ys.push(t.y4);
    }
    if (gh) {
      xs.push(gh.P.x1, gh.P.x2, gh.P.x3, gh.P.x4, gh.t.xInt);
      ys.push(gh.P.y1, gh.P.y2, gh.P.y3, gh.t.c2, gh.t.y4, gh.t.yInt);
    }
    if (wrong) {
      if (isS1) {
        const cClaim = P.y3 - cl.m2 * P.x3;
        const yClaimAtX4 = cl.m2 * P.x4 + cClaim;
        const span = Math.max(10, Math.abs(t.c2 - P.y3) * 1.5);
        ys.push(Math.max(P.y3 - span, Math.min(P.y3 + span, yClaimAtX4)));
      } else if (isS2) {
        ys.push(cl.c2, cl.yAtP);
      } else if (isS3) {
        ys.push(cl.y4);
      }
    }

    const rawXMin = Math.min(...xs);
    const rawXMax = Math.max(...xs);
    const rawYMin = Math.min(...ys);
    const rawYMax = Math.max(...ys);

    const xPad = Math.max(1, (rawXMax - rawXMin) * 0.14);
    const yPad = Math.max(2, (rawYMax - rawYMin) * 0.15);
    const xMin = Math.floor(rawXMin - xPad);
    const xMax = Math.ceil(rawXMax + xPad);
    const yMin = Math.floor(rawYMin - yPad);
    const yMax = Math.ceil(rawYMax + yPad);

    const yTicks = makeTicks(yMin, yMax, 5);
    const xTicks = makeTicks(xMin, xMax, 5);

    ctx.save();
    ctx.font = font(c, 700, tickPx);
    let maxTickW = 24;
    for (const yv of yTicks) maxTickW = Math.max(maxTickW, ctx.measureText(fmtTick(yv)).width);
    ctx.restore();

    const cx0 = box.x + Math.ceil(maxTickW) + 12;
    const cx1 = box.x + box.w - 12;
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
    for (const xv of xTicks) {
      const px = sx(xv);
      const isZero = Math.abs(xv) < 1e-6;
      ctx.strokeStyle = alpha(c.stroke, isZero ? 0.85 : 0.2);
      ctx.lineWidth = isZero ? 2.5 : 2;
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

    // Helper: draw clipped infinite line y = m*x + cVal inside plot rect
    const drawClippedLine = (m, cVal, col, width, dash = null, progress = 1) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx0, cy0, pw, ph);
      ctx.clip();
      const xa = xMin;
      const xb = xMin + (xMax - xMin) * progress;
      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      if (dash) ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(sx(xa), sy(m * xa + cVal));
      ctx.lineTo(sx(xb), sy(m * xb + cVal));
      ctx.stroke();
      ctx.beginPath();
      ctx.restore();
    };

    // Helper: draw vector right-angle corner flush against canal (m1) and spur (m2) at (xInt, yInt)
    const drawRightAngleAt = (xInt, yInt, m1, m2, col) => {
      const ix = sx(xInt), iy = sy(yInt);
      if (ix < cx0 + 6 || ix > cx1 - 6 || iy < cy0 + 6 || iy > cy1 - 6) return;
      // Unit screen direction along canal (towards increasing x)
      const vx1 = sx(xInt + 1) - ix, vy1 = sy(yInt + m1) - iy;
      const L1 = Math.hypot(vx1, vy1) || 1;
      const u1x = vx1 / L1, u1y = vy1 / L1;
      // Unit screen direction along spur (towards junction P)
      const dir2 = (P.x3 >= xInt ? 1 : -1);
      const vx2 = sx(xInt + dir2) - ix, vy2 = sy(yInt + dir2 * m2) - iy;
      const L2 = Math.hypot(vx2, vy2) || 1;
      const u2x = vx2 / L2, u2y = vy2 / L2;
      const sz = 11;
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.fillStyle = alpha(col, 0.16);
      ctx.beginPath();
      ctx.moveTo(ix, iy);
      ctx.lineTo(ix + u1x * sz, iy + u1y * sz);
      ctx.lineTo(ix + (u1x + u2x) * sz, iy + (u1y + u2y) * sz);
      ctx.lineTo(ix + u2x * sz, iy + u2y * sz);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(ix + u1x * sz, iy + u1y * sz);
      ctx.lineTo(ix + (u1x + u2x) * sz, iy + (u1y + u2y) * sz);
      ctx.lineTo(ix + u2x * sz, iy + u2y * sz);
      ctx.stroke();
      ctx.restore();
    };

    // Dashed vertical guide at target station x = x4
    const x4Px = sx(P.x4);
    ctx.save();
    ctx.strokeStyle = alpha(chg.x4 ? c.s5ink : c.s3, 0.55);
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x4Px, cy0);
    ctx.lineTo(x4Px, cy1);
    ctx.stroke();
    ctx.restore();

    // Setup state: show ONLY main canal segment AB, junction P, and x4 guide (no solved answers!)
    if (isSetup) {
      ctx.save();
      ctx.strokeStyle = c.s1;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx(P.x1), sy(P.y1));
      ctx.lineTo(sx(P.x2), sy(P.y2));
      ctx.stroke();
      ctx.restore();

      drawDot(ctx, c, sx(P.x1), sy(P.y1), 6, c.s1);
      drawDot(ctx, c, sx(P.x2), sy(P.y2), 6, c.s1);
      drawDot(ctx, c, sx(P.x3), sy(P.y3), 6.5, c.s2);
      pointTag(ctx, c, 'A', sx(P.x1), sy(P.y1), 13, 13, c.s1);
      pointTag(ctx, c, 'B', sx(P.x2), sy(P.y2), 13, -12, c.s1);
      pointTag(ctx, c, 'P', sx(P.x3), sy(P.y3), -13, -12, c.s2);
      return { heroX: sx((P.x1 + P.x2) / 2), heroY: sy((P.y1 + P.y2) / 2) };
    }

    const canalCol = (gh && chg.y2) ? c.s5ink : c.s1;
    const spurCol = (gh && (chg.y2 || chg.y3)) ? c.s5ink : c.s2;
    const stCol = (gh && (chg.y2 || chg.y3 || chg.x4)) ? c.s5ink : c.s3;

    // Ghost given-world spur line in What-If
    if (gh) {
      drawClippedLine(gh.t.m2, gh.t.c2, c.labelMuted, 2, [6, 4], 1);
      if (isS3) {
        drawGhostDot(ctx, c, sx(gh.P.x4), sy(gh.t.y4), 5.5);
      }
    }

    // Main canal AB (always visible as reference in s1..end)
    drawClippedLine(t.m1, t.c1, alpha(canalCol, isS1 ? 0.95 : 0.65), isS1 ? 3 : 2.5, null, isS1 ? anim : 1);
    drawDot(ctx, c, sx(P.x1), sy(P.y1), 5, canalCol);
    drawDot(ctx, c, sx(P.x2), sy(P.y2), 5, canalCol);
    pointTag(ctx, c, 'A', sx(P.x1), sy(P.y1), 12, 13, canalCol);
    pointTag(ctx, c, 'B', sx(P.x2), sy(P.y2), 12, -12, canalCol);

    let heroX = sx(P.x3), heroY = sy(P.y3);

    if (isS1) {
      // Rise/run stair-step triangle on main canal A(x1,y1) -> (x2,y1) -> B(x2,y2)
      const px1 = sx(P.x1), py1 = sy(P.y1);
      const px2 = sx(P.x2), py2 = sy(P.y2);
      const runX = px1 + (px2 - px1) * Math.min(1, anim * 1.4);
      const riseY = py1 + (py2 - py1) * clamp01((anim - 0.30) / 0.55);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(px1, py1);
      ctx.lineTo(px2, py1);
      ctx.lineTo(px2, riseY);
      ctx.closePath();
      ctx.fillStyle = alpha(canalCol, 0.12);
      ctx.fill();
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(px1, py1);
      ctx.lineTo(runX, py1);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = canalCol;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(px2, py1);
      ctx.lineTo(px2, riseY);
      ctx.stroke();
      ctx.restore();

      // Run & Rise labels
      ctx.save();
      ctx.font = font(c, 800, tickPx, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.label;
      ctx.fillText('dx=' + fmt(t.dx), (px1 + px2) / 2, py1 + (py2 < py1 ? 13 : -13));
      ctx.textAlign = 'left';
      ctx.fillStyle = canalCol;
      const dyLblX = Math.min(cx1 - 48, px2 + 7);
      ctx.fillText('dy=' + fmtSigned(t.dy), dyLblX, (py1 + py2) / 2);
      ctx.restore();

      const rx = sx(P.x3), ry = sy(P.y3);
      if (!wrong) {
        // Draw perpendicular spur road through P + right-angle square at intersection
        drawClippedLine(t.m2, t.c2, spurCol, 3, null, anim);
        if (anim > 0.6) {
          drawRightAngleAt(t.xInt, t.yInt, t.m1, t.m2, spurCol);
          const ix = sx(t.xInt), iy = sy(t.yInt);
          if (ix > cx0 + 16 && ix < cx1 - 16 && iy > cy0 + 16 && iy < cy1 - 16) {
            const axTag = sx(P.x1) + 12, ayTag = sy(P.y1) + 13;
            const bxTag = sx(P.x2) + 12, byTag = sy(P.y2) - 12;
            const cands = [[26, 16], [26, -18], [-26, 16], [-26, -18]];
            let chosen = cands[0];
            for (const cand of cands) {
              const tx = ix + cand[0], ty = iy + cand[1];
              const inBox = tx > cx0 + 22 && tx < cx1 - 22 && ty > cy0 + 14 && ty < cy1 - 14;
              const clearA = Math.hypot(tx - axTag, ty - ayTag) > 36;
              const clearB = Math.hypot(tx - bxTag, ty - byTag) > 36;
              if (inBox && clearA && clearB) { chosen = cand; break; }
            }
            pointTag(ctx, c, '90' + DEG, ix, iy, chosen[0], chosen[1], spurCol);
          }
        }
        drawDot(ctx, c, rx, ry, 6, spurCol);
        pointTag(ctx, c, 'P', rx, ry, -12, -12, spurCol);
        heroX = sx(t.xInt);
        heroY = sy(t.yInt);
      } else {
        // Trap in s1: draw claimed line through P in --sim-bad + hatched error band at x4
        const cClaim = P.y3 - cl.m2 * P.x3;
        drawClippedLine(cl.m2, cClaim, c.bad, 3, null, anim);
        const yClaim4 = cl.m2 * P.x4 + cClaim;
        const pyCl = Math.max(cy0 + 4, Math.min(cy1 - 4, sy(yClaim4)));
        const pyTr = Math.max(cy0 + 4, Math.min(cy1 - 4, sy(t.y4)));
        const bandTop = Math.min(pyTr, pyCl);
        const bandH = Math.abs(pyTr - pyCl);
        if (bandH > 4) {
          ctx.save();
          ctx.fillStyle = alpha(c.bad, 0.28);
          ctx.fillRect(x4Px - 6, bandTop, 12, bandH);
          hatch(ctx, darken(c.bad, 0.2), x4Px - 6, bandTop, 12, bandH, 7);
          ctx.strokeStyle = c.bad;
          ctx.lineWidth = 2;
          ctx.strokeRect(x4Px - 6, bandTop, 12, bandH);
          ctx.restore();
        }
        drawDot(ctx, c, rx, ry, 6, c.bad);
        pointTag(ctx, c, 'P', rx, ry, -12, -12, c.bad);
        if (ghostK > 0.05) {
          ctx.save();
          ctx.globalAlpha *= ghostK;
          drawClippedLine(t.m2, t.c2, c.label, 2, [6, 4], 1);
          drawRightAngleAt(t.xInt, t.yInt, t.m1, t.m2, c.label);
          ctx.restore();
        }
        heroX = rx;
        heroY = ry;
      }
    } else if (isS2) {
      // Perpendicular spur road through P(x3, y3) highlighting y-intercept pin (0, c2)
      const rx = sx(P.x3), ry = sy(P.y3);
      const bx0 = sx(0), by2 = sy(t.c2);

      if (!wrong) {
        drawClippedLine(t.m2, t.c2, spurCol, 3, null, anim);
        drawRightAngleAt(t.xInt, t.yInt, t.m1, t.m2, spurCol);
        // Step-back guide from P to (0, c2)
        ctx.save();
        ctx.strokeStyle = alpha(spurCol, 0.55);
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(bx0, ry);
        ctx.lineTo(bx0, by2);
        ctx.stroke();
        ctx.restore();

        drawDot(ctx, c, rx, ry, 6, spurCol);
        pointTag(ctx, c, 'P', rx, ry, 13, -11, spurCol);
        drawDot(ctx, c, bx0, by2, 7, c.s3);
        pointTag(ctx, c, 'c2=' + fmt(t.c2), bx0, by2, 34, by2 > cy1 - 24 ? -12 : 12, c.s3);
        heroX = bx0;
        heroY = by2;
      } else {
        // Trap in s2: claimed spur line y = m2*x + cl.c2 misses P(x3, y3)
        drawClippedLine(t.m2, cl.c2, c.bad, 3, null, anim);
        const pyClaimP = Math.max(cy0 + 4, Math.min(cy1 - 4, sy(cl.yAtP)));
        const bandTop = Math.min(ry, pyClaimP);
        const bandH = Math.abs(ry - pyClaimP);
        if (bandH > 3) {
          ctx.save();
          ctx.fillStyle = alpha(c.bad, 0.28);
          ctx.fillRect(rx - 7, bandTop, 14, bandH);
          hatch(ctx, darken(c.bad, 0.2), rx - 7, bandTop, 14, bandH, 7);
          ctx.strokeStyle = c.bad;
          ctx.lineWidth = 2;
          ctx.strokeRect(rx - 7, bandTop, 14, bandH);
          ctx.restore();
        }
        drawDot(ctx, c, bx0, Math.max(cy0 + 4, Math.min(cy1 - 4, sy(cl.c2))), 6, c.bad);
        drawDot(ctx, c, rx, pyClaimP, 5.5, c.bad);
        drawDot(ctx, c, rx, ry, 6, spurCol);
        pointTag(ctx, c, 'P', rx, ry, 13, -11, spurCol);

        if (ghostK > 0.05) {
          ctx.save();
          ctx.globalAlpha *= ghostK;
          drawClippedLine(t.m2, t.c2, c.label, 2, [6, 4], 1);
          drawGhostDot(ctx, c, bx0, by2, 6);
          ctx.restore();
        }
        heroX = rx;
        heroY = pyClaimP;
      }
    } else {
      // s3 / end / what-if: perpendicular spur road + right-angle + target station (x4, y4)
      const rx = sx(P.x3), ry = sy(P.y3);
      const bx0 = sx(0), by2 = sy(t.c2);
      const tx4 = sx(P.x4), ty4 = sy(t.y4);

      drawClippedLine(t.m2, t.c2, spurCol, 3, null, 1);
      drawRightAngleAt(t.xInt, t.yInt, t.m1, t.m2, spurCol);
      drawDot(ctx, c, rx, ry, 5.5, spurCol);
      drawDot(ctx, c, bx0, by2, 5.5, spurCol);
      pointTag(ctx, c, 'P', rx, ry, -12, -11, spurCol);

      if (!wrong) {
        const y0Px = Math.max(cy0, Math.min(cy1, sy(0)));
        const curY = y0Px + (ty4 - y0Px) * anim;
        ctx.save();
        ctx.strokeStyle = stCol;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(tx4, y0Px);
        ctx.lineTo(tx4, curY);
        ctx.stroke();
        ctx.restore();

        drawDot(ctx, c, tx4, curY, 7, stCol);
        const tagOffX = tx4 > cx1 - 64 ? -36 : 34;
        pointTag(ctx, c, 'y4=' + fmt(t.y4), tx4, curY, tagOffX, curY < cy0 + 24 ? 14 : -13, stCol);
        heroX = tx4;
        heroY = ty4;
      } else {
        if (dr === 'dropIntercept') {
          drawClippedLine(t.m2, 0, c.bad, 2.5, [6, 4], anim);
        } else {
          drawClippedLine(t.m1, t.c1, c.bad, 3, null, anim);
        }
        const pyCl = Math.max(cy0 + 4, Math.min(cy1 - 4, sy(cl.y4)));
        const bandTop = Math.min(ty4, pyCl);
        const bandH = Math.abs(ty4 - pyCl);
        if (bandH > 3) {
          ctx.save();
          ctx.fillStyle = alpha(c.bad, 0.3);
          ctx.fillRect(tx4 - 7, bandTop, 14, bandH);
          hatch(ctx, darken(c.bad, 0.2), tx4 - 7, bandTop, 14, bandH, 7);
          ctx.strokeStyle = c.bad;
          ctx.lineWidth = 2;
          ctx.strokeRect(tx4 - 7, bandTop, 14, bandH);
          ctx.restore();
        }
        drawDot(ctx, c, tx4, pyCl, 6.5, c.bad);
        if (ghostK > 0.05) {
          ctx.save();
          ctx.globalAlpha *= ghostK;
          drawGhostDot(ctx, c, tx4, ty4, 6.5);
          ctx.restore();
        }
        heroX = tx4;
        heroY = pyCl;
      }
    }

    return { heroX, heroY };
  }

  /** Working card (right): rimmed notebook sheet with numbered 3D badges. */
  _psColumn(ctx, c, v, Ly, u) {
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

  /** Bottom strip: setup shows 3 given tiles; active steps show a signed comparison bar. */
  _psStrip(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    if (!v.method && v.solved === 0) {
      const gap = 10;
      const tileW = Math.floor((S.w - gap * 2) / 3);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Main canal AB', val: '(' + fmt(P.x1) + ',' + fmt(P.y1) + ')..(' + fmt(P.x2) + ',' + fmt(P.y2) + ')', col: c.s1 },
        { title: 'Junction P', val: '(' + fmt(P.x3) + ', ' + fmt(P.y3) + ')', col: c.s2 },
        { title: 'Target station', val: 'x4 = ' + fmt(P.x4) + UNIT_M, col: c.s3 },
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
    const lo = Math.min(...vals, 0);
    const hi = Math.max(...vals, 1);
    const span = Math.max(1, hi - lo);
    const pad = span * 0.08;
    const dMin = lo < 0 ? lo - pad : 0;
    const dMax = hi + pad;
    const pxOf = (val) => bx + ((val - dMin) / (dMax - dMin)) * bw;
    const x0 = pxOf(0);

    // Recessed track
    rr(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    // Active signed bar from 0 to activeVal * grow
    const xEnd = pxOf(L.activeVal * grow);
    const segX = Math.min(x0, xEnd);
    const segW = Math.abs(xEnd - x0);
    if (segW >= 2) {
      ctx.save();
      rr(ctx, segX, by + 2, segW, bh, 7);
      ctx.fillStyle = darken(L.col, 0.35);
      ctx.fill();
      rr(ctx, segX, by, segW, bh - 2, 7);
      ctx.fillStyle = L.col;
      ctx.fill();
      if (L.leftBad) {
        hatch(ctx, darken(c.bad, 0.25), segX, by, segW, bh - 2, 8);
        rr(ctx, segX, by, segW, bh - 2, 7);
      }
      ctx.lineWidth = 2;
      ctx.strokeStyle = darken(L.col, 0.35);
      ctx.stroke();
      ctx.restore();
    }

    // Dashed ghost bar underneath
    if (hasGhost && ghostA > 0.02) {
      const gxEnd = pxOf(L.ghostVal);
      const gx = Math.min(x0, gxEnd);
      const gw = Math.abs(gxEnd - x0);
      if (gw >= 2) {
        ctx.save();
        ctx.globalAlpha *= ghostA;
        dashRect(ctx, L.ghostMuted ? c.labelMuted : c.label, gx, by + bh + 4, gw, 10);
        ctx.restore();
      }
    }

    // Zero origin hairline when range includes negative values
    if (dMin < -1e-6) {
      ctx.save();
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x0, by - 3);
      ctx.lineTo(x0, by + bh + (hasGhost ? 14 : 3));
      ctx.stroke();
      ctx.restore();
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

function pointTag(ctx, c, text, x, y, dx, dy, col) {
  ctx.save();
  ctx.font = font(c, 800, 14, true);
  const w = ctx.measureText(text).width + 10;
  const h = 19;
  const px = x + dx - w / 2;
  const py = y + dy - h / 2;
  rr(ctx, px, py, w, h, 6);
  ctx.fillStyle = alpha(c.bgSurface, 0.92);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = alpha(col, 0.85);
  ctx.stroke();
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + dx, y + dy + 0.5);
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
        activeVal: t.m2,
        refVal: t.m2,
        ghostVal: gh ? gh.t.m2 : null,
        ghostMuted: true,
        col: (gh && chg.y2) ? c.s5ink : c.s2,
        leftText: 'perp slope m2 = -1' + DIV + fmt(t.m1) + ' = ' + fmt(t.m2),
        leftShort: 'm2 = ' + fmt(t.m2),
        rightText: 'm1' + TIMES + 'm2 = -1',
        rightCmp: !!(gh && chg.y2),
      };
    }
    return {
      activeVal: cl.m2,
      refVal: t.m2,
      ghostVal: t.m2,
      col: c.bad,
      leftText: 'claimed m2 = ' + fmt(cl.m2),
      leftShort: 'm2 = ' + fmt(cl.m2),
      leftBad: true,
      rightText: 'really m2 = ' + fmt(t.m2),
      rightBad: true,
    };
  }

  if ((method && mstep === 's2') || (!method && solved === 2)) {
    if (!v.wrong) {
      return {
        activeVal: t.c2,
        refVal: t.c2,
        ghostVal: gh ? gh.t.c2 : null,
        ghostMuted: true,
        col: (gh && (chg.y2 || chg.y3)) ? c.s5ink : c.s2,
        leftText: 'spur ' + fmtEq(t.m2, t.c2),
        leftShort: 'c2 = ' + fmt(t.c2) + UNIT_M,
        rightText: 'y-int = (0, ' + fmt(t.c2) + ')',
        rightCmp: !!(gh && (chg.y2 || chg.y3)),
      };
    }
    return {
      activeVal: cl.c2,
      refVal: t.c2,
      ghostVal: t.c2,
      col: c.bad,
      leftText: 'claimed c2 = ' + fmt(cl.c2) + UNIT_M,
      leftShort: 'c2 = ' + fmt(cl.c2),
      leftBad: true,
      rightText: 'really ' + fmt(t.c2) + UNIT_M,
      rightBad: true,
    };
  }

  // s3 / end / what-if
  const yChg = !!(gh && Math.abs(t.y4 - gh.t.y4) > 1e-6);
  if (!v.wrong) {
    return {
      activeVal: t.y4,
      refVal: t.y4,
      ghostVal: gh ? gh.t.y4 : null,
      ghostMuted: true,
      col: yChg ? c.s5ink : c.s3,
      leftText: 'at x4=' + fmt(P.x4) + ': y4 = ' + fmt(t.y4) + UNIT_M,
      leftShort: 'y4 = ' + fmt(t.y4) + UNIT_M,
      rightText: 'given: ' + (gh ? fmt(gh.t.y4) + UNIT_M : fmtEq(t.m2, t.c2)),
      rightCmp: yChg,
    };
  }
  return {
    activeVal: cl.y4,
    refVal: t.y4,
    ghostVal: t.y4,
    col: c.bad,
    leftText: 'claimed y4 = ' + fmt(cl.y4) + UNIT_M,
    leftShort: 'y4 = ' + fmt(cl.y4),
    leftBad: true,
    rightText: 'really ' + fmt(t.y4) + UNIT_M,
    rightBad: true,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if: m2 = ' + fmt(t.m2), 'cmp', 9);
    add('what if: c2 = ' + fmt(t.c2) + UNIT_M, 'cmp', 9);
    add('what if: y4 = ' + fmt(t.y4) + UNIT_M, 'cmp', 9);
  }

  switch (dr) {
    case 'negReciprocal':
      add('m1 = ' + fmt(t.dy) + DIV + fmt(t.dx) + ' = ' + fmt(t.m1), 's1');
      add('perp (90' + DEG + '): m1' + TIMES + 'm2 = -1', 'muted');
      add('m2 = -1' + DIV + fmt(t.m1) + ' = ' + fmt(t.m2), 'lawn', 3);
      break;
    case 'posReciprocal':
      add('m1 = ' + fmt(t.m1) + ', 1' + DIV + fmt(t.m1) + ' = ' + fmt(cl.m2), 'bad');
      add('m1' + TIMES + 'm2 = +1 (not -1)', 'bad');
      add('really flip sign: m2 = ' + fmt(t.m2), 'really', 2);
      break;
    case 'sameSlope':
      add('m2 = m1 = ' + fmt(cl.m2) + ' (// canal)', 'bad');
      add('equal slopes never meet at 90' + DEG, 'bad');
      add('really -1' + DIV + fmt(t.m1) + ' = ' + fmt(t.m2), 'really', 2);
      break;
    case 'subSlopeTimesX':
      add('perp slope: m2 = ' + fmt(t.m2), 's1');
      add('c2 = ' + fmt(P.y3) + MINUS + '(' + fmt(t.m2x3) + ') = ' + fmt(t.c2), 'lawn', 3);
      add(fmtEq(t.m2, t.c2), 's2');
      break;
    case 'addSlopeTimesX':
      add('c2 = ' + fmt(P.y3) + ' + (' + fmt(t.m2x3) + ') = ' + fmt(cl.c2), 'bad');
      add('at x=' + fmt(P.x3) + ', y=' + fmt(cl.yAtP) + ' (misses P)', 'bad');
      add('really subtract: c2 = ' + fmt(t.c2), 'really', 2);
      break;
    case 'usePointY':
      add('set c2 = y3 = ' + fmt(cl.c2), 'bad');
      add('at x=' + fmt(P.x3) + ', y=' + fmt(cl.yAtP) + ' (misses P)', 'bad');
      add('really c2 = ' + fmt(t.c2) + ' at x = 0', 'really', 2);
      break;
    case 'evalSpurLine':
      add(fmtEq(t.m2, t.c2), 's2');
      add('m2' + TIMES + fmt(P.x4) + ' = ' + fmt(t.m2x4), 'muted');
      add('y4 = ' + fmt(t.m2x4) + ' + (' + fmt(t.c2) + ') = ' + fmt(t.y4) + UNIT_M, 'lawn', 3);
      break;
    case 'useCanalRule':
      add('used canal ' + fmtEq(t.m1, t.c1), 'bad');
      add('y = ' + fmt(cl.y4) + UNIT_M + ' (on canal, not spur)', 'bad');
      add('really use spur: y4 = ' + fmt(t.y4) + UNIT_M, 'really', 2);
      break;
    case 'dropIntercept':
      add('y = ' + fmt(t.m2) + TIMES + fmt(P.x4) + ' = ' + fmt(cl.y4) + UNIT_M, 'bad');
      add('dropped y-int c2 = ' + fmt(t.c2), 'bad');
      add('really add c2: ' + fmt(t.y4) + UNIT_M, 'really', 2);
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
  const P = { ...PerpendicularSpurScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(PerpendicularSpurScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return PerpendicularSpurScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && PerpendicularSpurScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? PerpendicularSpurScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['negReciprocal', 'subSlopeTimesX', 'evalSpurLine'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && PerpendicularSpurScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: PerpendicularSpurScene.METHODS[cs.method].step };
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
