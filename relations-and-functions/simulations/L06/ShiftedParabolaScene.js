/**
 * ShiftedParabolaScene - q-l06-p01, shifted parabolic solar trough profile on a coordinate grid.
 * Base template parabola is y = x^2 (lowest point at (0, 0)).
 * Shifted profile is y = (x - h)^2 + k (h > 0, k > 0), with a vertical support post at x = x0 (x0 > h):
 *   s1  horizontal coordinate vx of the lowest point: shiftRightH (vx = h).
 *       Traps: shiftLeftNegH (vx = -h) and keepOriginX (vx = 0).
 *   s2  lowest height vy (minimum of range): shiftUpK (vy = k).
 *       Traps: shiftDownNegK (vy = -k) and combineHK (vy = h + k).
 *   s3  curve height y0 at support post x0: evalShiftedRule ((x0 - vx)^2 + vy).
 *       Traps: dropVerticalShift ((x0 - vx)^2) and dropHorizontalShift (x0^2 + vy).
 * Hero: "shifted parabolic trough on a coordinate grid" — base parabola y = x^2 (dashed) and
 * shifted parabola y = (x - h)^2 + k with animated horizontal/vertical shift arrows and a 3D
 * support post at x = x0, paired with a rimmed working card (right) and comparison meter strip (bottom).
 * Colour map: --sim-series-1 horizontal shift h / vx; --sim-series-2 vertical shift k / vy;
 * --sim-series-3 solved curve & support post height y0; --sim-bad hatched error regions & traps;
 * --sim-series-5-ink what-if changed world. Dashed outlines mark true / original-world references.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, pill, chipSize, rr, font, alpha, inkOn,
  darken, lighten, mix, outBack, drawBadge, clamp, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { stateKey, emitState } from 'simulations/base/SceneWorlds.js';

const MINUS = String.fromCharCode(8722);
const SUP2 = String.fromCharCode(178);
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = {
  s1: 'shiftRightH',
  s2: 'shiftUpK',
  s3: 'evalShiftedRule',
  end: 'evalShiftedRule',
};

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e4) / 1e4;
  if (Object.is(r, -0) || r === 0) return '0';
  return r < 0 ? MINUS + String(Math.abs(r)) : String(r);
};
const fmtTick = (x) => {
  const n = Math.round(Number(x) * 1e3) / 1e3;
  if (Object.is(n, -0) || n === 0) return '0';
  const s = Math.abs(n) >= 1000 ? String(Math.round((Math.abs(n) / 1000) * 10) / 10) + 'k' : String(Math.abs(n));
  return n < 0 ? MINUS + s : s;
};
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export class ShiftedParabolaScene extends SimScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A coordinate grid showing a base parabola and a shifted parabolic trough profile with a vertical support post. Active steps animate the horizontal shift of the lowest point along the horizontal axis, the vertical lift of the lowest point to its new height, and the vertical support post rising to meet the shifted curve. On the right, a working card lists the chosen method with numbered badges. When a method differs from the truth, hatched error bands and dashed outlines marked really show the true position beside it. A comparison strip at the bottom checks the active result against the true or original value. A what-if choice redraws the shifted curve and post in the what-if colour with the original curve shown as dashed outlines.';

  static METHODS = {
    shiftLeftNegH: { step: 's1' },
    shiftRightH: { step: 's1' },
    keepOriginX: { step: 's1' },
    shiftDownNegK: { step: 's2' },
    combineHK: { step: 's2' },
    shiftUpK: { step: 's2' },
    evalShiftedRule: { step: 's3' },
    dropVerticalShift: { step: 's3' },
    dropHorizontalShift: { step: 's3' },
  };

  static PARAMS = { h: 3, k: 2, x0: 5 };

  static UNITS = {
    hShift: 'm',
    kShift: 'm',
    vx: 'm',
    vy: 'm',
    dx: 'm',
    dxSq: 'm',
    yAtX0: 'm',
  };

  static LABELS = {
    hShift: 'horizontal shift h',
    kShift: 'vertical shift k',
    vx: 'lowest point x-coordinate',
    vy: 'lowest height',
    dx: 'horizontal offset',
    dxSq: 'squared offset',
    yAtX0: 'curve height at post',
  };

  /**
   * Pure. No method: true shifted vertex (vx, vy) and curve height yAtX0 at x = x0.
   * method: what that method claims.
   * from: { vx, vy } supports error-carried-forward (ECF) across parts (a) -> (b) -> (c).
   */
  static outcome(params = {}) {
    const pObj = { ...ShiftedParabolaScene.PARAMS, ...(params || {}) };
    const method = typeof pObj.method === 'string' ? pObj.method : null;
    const from = isObj(pObj.from) ? pObj.from : {};
    const num = (k) => {
      const v = Number(pObj[k]);
      if (!Number.isFinite(v)) throw new Error('shifted-parabola outcome: param ' + k + ' is not a number');
      return v;
    };
    const h = num('h'), k = num('k'), x0 = num('x0');
    if (!(h > 0) || !(k > 0) || !(x0 > h)) {
      throw new Error('shifted-parabola outcome: invalid shift bounds (require h > 0, k > 0, x0 > h)');
    }
    if (method && !ShiftedParabolaScene.METHODS[method]) {
      throw new Error('shifted-parabola outcome: unknown method ' + method);
    }
    const fin = (key) => (
      from[key] !== null && from[key] !== '' && from[key] !== undefined && Number.isFinite(Number(from[key]))
        ? Number(from[key])
        : null
    );

    const tr = {};
    tr.hShift = h;
    tr.kShift = k;
    const fVx = fin('vx');
    const fVy = fin('vy');
    tr.vx = fVx != null ? fVx : h;
    tr.vy = fVy != null ? fVy : k;
    tr.dx = x0 - tr.vx;
    tr.dxSq = tr.dx * tr.dx;
    tr.yAtX0 = tr.dxSq + tr.vy;

    const c = { ...tr };
    if (method === 'shiftLeftNegH') {
      c.vx = -h;
    } else if (method === 'keepOriginX') {
      c.vx = 0;
    } else if (method === 'shiftDownNegK') {
      c.vy = -k;
    } else if (method === 'combineHK') {
      c.vy = h + k;
    } else if (method === 'dropVerticalShift') {
      c.yAtX0 = tr.dxSq;
    } else if (method === 'dropHorizontalShift') {
      c.yAtX0 = x0 * x0 + tr.vy;
    }

    const out = {};
    for (const key of Object.keys(c)) out[key] = r9(c[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._spView = buildView(null);
    this._spT = this._spView.dur;
    this._spKey = null;
    this._spSent = true;
    this._spLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._spView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._spT = play ? 0 : v.dur;
    this._spKey = stateKey(state || {});
    this._spSent = false;
    if (!play) this._spSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._spView && this._spT < this._spView.dur; }

  heroPoint() {
    const l = this._spLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 220, y: 210 };
  }

  update(d) {
    if (!this._spView || this._spT >= this._spView.dur) return;
    this._spT = Math.min(this._spView.dur, this._spT + d);
    if (this._spT >= this._spView.dur) this._spSettle();
  }

  _spSettle() {
    if (this._spSent || this._spKey == null) return;
    this._spSent = true;
    emitState(this, this._spKey);
  }

  _spLayout(v) {
    const shownW = this._canvas?.clientWidth || 680;
    const narrow = !!this.portrait || shownW < 460;
    const need = Math.ceil((13.0 * 680) / Math.max(200, shownW));
    const hasCol = pillsFor(v).length > 0;
    if (narrow) {
      const px = Math.min(23, Math.max(20, need));
      return {
        narrow, px, hasCol,
        board: { x: 10, y: 10, w: hasCol ? 364 : 660, h: 388 },
        col: { x: 382, y: 10, w: 288, h: 388 },
        strip: { x: 10, y: 408, w: 660, h: 100 },
      };
    }
    const px = Math.min(18, Math.max(15, need));
    return {
      narrow, px, hasCol,
      board: { x: 14, y: 12, w: hasCol ? 414 : 652, h: 386 },
      col: { x: 438, y: 12, w: 228, h: 386 },
      strip: { x: 14, y: 408, w: 652, h: 98 },
    };
  }

  draw(ctx, c) {
    const v = this._spView;
    const u = v.dur > 0 ? Math.min(1, this._spT / v.dur) : 1;
    const Ly = this._spLayout(v);
    this._spLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._spBoard(ctx, c, v, Ly, u);
    this._spColumn(ctx, c, v, Ly, u);
    this._spStrip(ctx, c, v, Ly, u);
  }

  /** Hero board: top legend chips + coordinate-grid parabola plot. */
  _spBoard(ctx, c, v, Ly, u) {
    const { P, ghost: gh, changed: chg } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const anim = playing ? easeOut(clamp01((u - 0.10) / 0.55)) : 1;
    const ghostK = v.wrong ? (playing ? outBack(clamp01((u - 0.58) / 0.25)) : 1) : 1;

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    const legItems = [
      { text: 'h=' + fmt(P.h) + 'm', col: chg.h ? c.s5ink : c.s1 },
      { text: 'k=' + fmt(P.k) + 'm', col: chg.k ? c.s5ink : c.s2 },
      { text: 'x0=' + fmt(P.x0) + 'm', col: chg.x0 ? c.s5ink : c.s3 },
    ];
    if (gh) legItems.push({ text: Ly.narrow ? 'orig' : 'orig (dashed)', col: c.labelMuted, outline: true });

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
    const pt = this._spGraph(ctx, c, v, Ly, plotBox, anim, ghostK);
    Ly.heroX = pt.heroX;
    Ly.heroY = pt.heroY;
  }

  /** Coordinate-plane parabola plot across setup, s1, s2, and s3/end/what-if. */
  _spGraph(ctx, c, v, Ly, box, anim, ghostK) {
    const { P, truth: t, claim: cl, draw: dr, wrong, ghost: gh, changed: chg } = v;
    const isSetup = !v.method && v.solved === 0;
    const isS1 = (v.method && v.mstep === 's1') || (!v.method && v.shown === 's1');
    const isS2 = (v.method && v.mstep === 's2') || (!v.method && v.shown === 's2');
    const isS3 = !isSetup && !isS1 && !isS2;

    const tickPx = 15;
    const padT = Math.ceil(tickPx * 1.45) + 14;

    // Dynamic x and y bounds from all active points + ghosts
    const xVals = [-2, 0, P.h, P.x0 + 1.5];
    if (isS1 && wrong && dr === 'shiftLeftNegH') xVals.push(-P.h - 1.5);
    if (gh) xVals.push(gh.P.h, gh.P.x0 + 1.5);
    const xMin = Math.floor(Math.min(...xVals)) - 0.5;
    const xMax = Math.ceil(Math.max(...xVals)) + 0.5;

    const yVals = [0, 6];
    if (!isSetup) {
      yVals.push(t.vy + 5);
      if (isS2 && wrong) yVals.push(cl.vy, cl.vy + 3);
      if (isS3) {
        yVals.push(t.yAtX0 + 2);
        if (wrong) yVals.push(Math.min(cl.yAtX0, Math.max(t.yAtX0 * 2.2, 22)));
      }
      if (gh) yVals.push(gh.t.vy + 4, isS3 ? gh.t.yAtX0 + 2 : 0);
    }
    const yMinRaw = Math.min(...yVals);
    const yMin = yMinRaw < 0 ? Math.floor(yMinRaw - 1.5) : -1;
    const yMax = niceCeil(Math.max(...yVals, 8) * 1.15);

    const xTicks = makeTicks(Math.ceil(xMin), Math.floor(xMax), 5);
    const yTicks = makeTicks(Math.ceil(yMin), yMax, 4);

    ctx.save();
    ctx.font = font(c, 700, tickPx);
    let maxTickW = 24;
    for (const yv of yTicks) maxTickW = Math.max(maxTickW, ctx.measureText(fmtTick(yv)).width);
    ctx.restore();

    const cx0 = box.x + Math.ceil(maxTickW) + 14;
    const cx1 = box.x + box.w - 10;
    const cy0 = box.y + padT;
    const cy1 = box.y + box.h - 26;
    const pw = Math.max(80, cx1 - cx0);
    const ph = Math.max(70, cy1 - cy0);

    const sx = (xv) => cx0 + ((xv - xMin) / (xMax - xMin)) * pw;
    const sy = (yv) => cy1 - ((yv - yMin) / (yMax - yMin)) * ph;

    // Gridlines and axes
    ctx.save();
    ctx.font = font(c, 700, tickPx);
    for (const yv of yTicks) {
      const py = sy(yv);
      if (py < cy0 - 2 || py > cy1 + 2) continue;
      const isZero = Math.abs(yv) < 1e-6;
      ctx.strokeStyle = alpha(c.stroke, isZero ? 0.85 : 0.18);
      ctx.lineWidth = isZero ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx0, py);
      ctx.lineTo(cx1, py);
      ctx.stroke();
      ctx.fillStyle = isZero ? c.label : c.labelMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(fmtTick(yv), cx0 - 6, py);
    }
    for (const xv of xTicks) {
      const px = sx(xv);
      if (px < cx0 - 2 || px > cx1 + 2) continue;
      const isZero = Math.abs(xv) < 1e-6;
      ctx.strokeStyle = alpha(c.stroke, isZero ? 0.85 : 0.18);
      ctx.lineWidth = isZero ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(px, cy0);
      ctx.lineTo(px, cy1);
      ctx.stroke();
      ctx.fillStyle = isZero ? c.label : c.labelMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(fmtTick(xv), px, cy1 + 5);
    }
    // Axis labels
    ctx.font = font(c, 800, tickPx);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('y (m)', cx0 + 2, box.y + 10);
    ctx.textAlign = 'right';
    ctx.fillText('x (m)', cx1, box.y + 10);
    ctx.restore();

    const s1Col = (gh && chg.h) ? c.s5ink : c.s1;
    const s2Col = (gh && (chg.h || chg.k)) ? c.s5ink : c.s2;
    const s3Col = (gh && (chg.h || chg.k || chg.x0)) ? c.s5ink : c.s3;
    const clipRect = { x: cx0, y: cy0, w: pw, h: ph };
    const tags = []; // deferred pills drawn LAST for zero overlap

    // Helper: draw parabola y = (x - vx)^2 + vy clipped to plot box
    const plotParabola = (vx, vy, col, opt = {}) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(clipRect.x, clipRect.y, clipRect.w, clipRect.h);
      ctx.clip();
      ctx.strokeStyle = col;
      ctx.lineWidth = opt.lw || 3;
      if (opt.dash) ctx.setLineDash(opt.dash);
      ctx.beginPath();
      let started = false;
      const steps = 100;
      for (let i = 0; i <= steps; i++) {
        const xv = xMin + (i / steps) * (xMax - xMin);
        const yv = (xv - vx) * (xv - vx) + vy;
        if (yv > yMax + 20 || yv < yMin - 20) { started = false; continue; }
        const px = sx(xv), py = sy(yv);
        if (!started) { ctx.moveTo(px, py); started = true; }
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    };

    // Always draw base template y = x^2 dashed in muted stroke
    plotParabola(0, 0, alpha(c.labelMuted, 0.72), { dash: [6, 5], lw: 2 });
    dotAt(ctx, c, sx(0), sy(0), 4.5, c.labelMuted, true);

    // Setup state: givens ONLY (base y = x^2, target equation pill, vertical guide at x0 with ?)
    if (isSetup) {
      const px0 = sx(P.x0);
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = alpha(c.s3, 0.75);
      ctx.beginPath();
      ctx.moveTo(px0, cy0 + 8);
      ctx.lineTo(px0, cy1);
      ctx.stroke();
      ctx.restore();

      tags.push({ text: 'y = x' + SUP2, x: sx(0) - 22, y: sy(4.2), col: c.labelMuted });
      tags.push({ text: 'x0=' + fmt(P.x0) + ' (?)', x: px0, y: cy0 + 18, col: c.s3 });
      tags.push({ text: 'y=(x' + MINUS + fmt(P.h) + ')' + SUP2 + '+' + fmt(P.k), x: cx0 + pw * 0.56, y: cy0 + 44, col: c.s1 });

      drawDeferredTags(ctx, c, tags, clipRect);
      return { heroX: sx(0), heroY: sy(0) };
    }

    // Step 1: horizontal shift of vertex along x-axis
    if (isS1) {
      const trueVx = t.vx;
      const curVx = wrong ? cl.vx * anim : trueVx * anim;

      if (!wrong) {
        plotParabola(curVx, 0, s1Col, { lw: 3.5 });
        drawShiftArrow(ctx, c, sx(0), sy(0), sx(curVx), sy(0), '+' + fmt(P.h) + ' right', s1Col, anim, 'above');
        dotAt(ctx, c, sx(curVx), sy(0), 6.5, s1Col);
        if (gh) {
          plotParabola(gh.t.vx, 0, c.labelMuted, { dash: [5, 4], lw: 2 });
          dotAt(ctx, c, sx(gh.t.vx), sy(0), 5, c.labelMuted, true);
        }
        tags.push({ text: 'vx=' + fmt(trueVx), x: sx(trueVx), y: sy(0) + 22, col: s1Col });
      } else {
        // Hatched error band between claimed vx and true vx along the x-axis
        const xA = Math.min(sx(curVx), sx(trueVx));
        const xB = Math.max(sx(curVx), sx(trueVx));
        const bandH = 18;
        const bandY = clamp(sy(0) - bandH / 2, cy0 + 2, cy1 - bandH - 2);
        if (xB - xA > 3) {
          ctx.save();
          ctx.fillStyle = alpha(c.bad, 0.22);
          ctx.fillRect(xA, bandY, xB - xA, bandH);
          hatch(ctx, darken(c.bad, 0.2), xA, bandY, xB - xA, bandH, 7);
          ctx.strokeStyle = c.bad;
          ctx.lineWidth = 2;
          ctx.strokeRect(xA, bandY, xB - xA, bandH);
          ctx.restore();
        }
        plotParabola(curVx, 0, c.bad, { lw: 3.5 });
        dotAt(ctx, c, sx(curVx), sy(0), 6.5, c.bad);
        if (ghostK > 0.05) {
          ctx.save();
          ctx.globalAlpha *= ghostK;
          plotParabola(trueVx, 0, c.label, { dash: [7, 5], lw: 2.5 });
          dotAt(ctx, c, sx(trueVx), sy(0), 5.5, c.label, true);
          ctx.restore();
          tags.push({ text: 'really ' + fmt(trueVx), x: sx(trueVx), y: sy(0) - 24, col: c.label });
        }
        tags.push({ text: 'claimed ' + fmt(cl.vx), x: sx(cl.vx), y: sy(0) + 24, col: c.bad });
      }

      drawDeferredTags(ctx, c, tags, clipRect);
      return { heroX: sx(trueVx), heroY: sy(0) };
    }

    // Step 2: vertical shift of vertex from (vx, 0) up to (vx, vy)
    if (isS2) {
      const trueVx = t.vx;
      const trueVy = t.vy;
      // Show horizontal-shifted intermediate curve y = (x - h)^2 lightly
      plotParabola(trueVx, 0, alpha(s1Col, 0.4), { dash: [4, 4], lw: 2 });
      dotAt(ctx, c, sx(trueVx), sy(0), 4.5, s1Col, true);

      if (!wrong) {
        const curVy = trueVy * anim;
        // Horizontal range-floor guide at y = vy
        ctx.save();
        ctx.strokeStyle = alpha(s2Col, 0.6);
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(cx0, sy(curVy));
        ctx.lineTo(cx1, sy(curVy));
        ctx.stroke();
        ctx.restore();

        plotParabola(trueVx, curVy, s2Col, { lw: 3.5 });
        drawShiftArrow(ctx, c, sx(trueVx), sy(0), sx(trueVx), sy(curVy), '+' + fmt(P.k) + ' up', s2Col, anim, 'right');
        dotAt(ctx, c, sx(trueVx), sy(curVy), 6.5, s2Col);
        if (gh) {
          plotParabola(gh.t.vx, gh.t.vy, c.labelMuted, { dash: [5, 4], lw: 2 });
          dotAt(ctx, c, sx(gh.t.vx), sy(gh.t.vy), 5, c.labelMuted, true);
        }
        tags.push({ text: '(' + fmt(trueVx) + ', ' + fmt(trueVy) + ')', x: sx(trueVx), y: sy(trueVy) - 22, col: s2Col });
      } else {
        const curVy = cl.vy * anim;
        const yTop = Math.min(sy(curVy), sy(trueVy));
        const yBot = Math.max(sy(curVy), sy(trueVy));
        const bandW = 24;
        const bandX = clamp(sx(trueVx) - bandW / 2, cx0 + 2, cx1 - bandW - 2);
        if (yBot - yTop > 3) {
          ctx.save();
          ctx.fillStyle = alpha(c.bad, 0.22);
          ctx.fillRect(bandX, yTop, bandW, yBot - yTop);
          hatch(ctx, darken(c.bad, 0.2), bandX, yTop, bandW, yBot - yTop, 7);
          ctx.strokeStyle = c.bad;
          ctx.lineWidth = 2;
          ctx.strokeRect(bandX, yTop, bandW, yBot - yTop);
          ctx.restore();
        }
        plotParabola(trueVx, curVy, c.bad, { lw: 3.5 });
        dotAt(ctx, c, sx(trueVx), sy(curVy), 6.5, c.bad);
        if (ghostK > 0.05) {
          ctx.save();
          ctx.globalAlpha *= ghostK;
          plotParabola(trueVx, trueVy, c.label, { dash: [7, 5], lw: 2.5 });
          dotAt(ctx, c, sx(trueVx), sy(trueVy), 5.5, c.label, true);
          ctx.restore();
          tags.push({ text: 'really vy=' + fmt(trueVy), x: sx(trueVx) + 46, y: sy(trueVy), col: c.label });
        }
        tags.push({ text: 'claimed vy=' + fmt(cl.vy), x: sx(trueVx) - 42, y: sy(curVy), col: c.bad });
      }

      drawDeferredTags(ctx, c, tags, clipRect);
      return { heroX: sx(trueVx), heroY: sy(trueVy) };
    }

    // Step 3 / end / what-if: Full shifted parabola + vertical support post at x = x0
    const trueVx = t.vx;
    const trueVy = t.vy;
    const trueY0 = t.yAtX0;

    // Ghost What-If original parabola & post
    if (gh) {
      plotParabola(gh.t.vx, gh.t.vy, c.labelMuted, { dash: [6, 5], lw: 2 });
      const gPostX = sx(gh.P.x0);
      const gPostW = 16;
      const gYTop = sy(gh.t.yAtX0);
      const gYZero = sy(0);
      dashRect(ctx, c.labelMuted, gPostX - gPostW / 2 - 2, Math.min(gYTop, gYZero), gPostW + 4, Math.abs(gYZero - gYTop));
      dotAt(ctx, c, sx(gh.t.vx), sy(gh.t.vy), 4.5, c.labelMuted, true);
    }

    // Active shifted parabola
    plotParabola(trueVx, trueVy, s3Col, { lw: 3.5 });
    dotAt(ctx, c, sx(trueVx), sy(trueVy), 6, s1Col);

    const px0 = sx(P.x0);
    const postW = 18;
    const postX = px0 - postW / 2;
    const pyZero = sy(0);
    const pyVy = sy(trueVy);
    const pyTrue = sy(trueY0);

    // Horizontal offset guide from vertex (vx, vy) to (x0, vy)
    ctx.save();
    ctx.strokeStyle = alpha(s1Col, 0.75);
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(sx(trueVx), pyVy);
    ctx.lineTo(px0, pyVy);
    ctx.stroke();
    ctx.restore();

    if (!wrong) {
      // Tactile 2-segment support post: bottom base height vy (s2Col) + squared rise dx^2 (s3Col)
      const curTopY = sy(trueY0 * anim);
      const baseTopY = Math.max(curTopY, pyVy);
      const baseH = Math.max(0, pyZero - baseTopY);
      if (baseH > 2) drawBar(ctx, c, postX, baseTopY, postW, baseH, s2Col);
      const riseH = Math.max(0, pyVy - curTopY);
      if (riseH > 2) drawBar(ctx, c, postX, curTopY, postW, riseH, s3Col);
      dotAt(ctx, c, px0, curTopY, 6, s3Col);

      tags.push({ text: 'V(' + fmt(trueVx) + ',' + fmt(trueVy) + ')', x: sx(trueVx), y: pyVy + 22, col: s1Col });
      tags.push({ text: 'y0=' + fmt(trueY0) + 'm', x: px0 - 10, y: pyTrue - 20, col: s3Col });
    } else if (dr === 'dropVerticalShift') {
      // Claimed post is (x0 - vx)^2, missing the vertical shift vy (hatched red gap at top)
      const clVal = cl.yAtX0;
      const pyCl = sy(clVal * anim);
      drawBar(ctx, c, postX, pyCl, postW, Math.max(3, pyZero - pyCl), c.bad, { hatched: true });
      const gapH = pyCl - pyTrue;
      if (gapH > 3) {
        ctx.save();
        ctx.fillStyle = alpha(c.bad, 0.2);
        ctx.fillRect(postX, pyTrue, postW, gapH);
        hatch(ctx, darken(c.bad, 0.2), postX, pyTrue, postW, gapH, 7);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2;
        ctx.strokeRect(postX, pyTrue, postW, gapH);
        ctx.restore();
      }
      if (ghostK > 0.05) {
        ctx.save();
        ctx.globalAlpha *= ghostK;
        dashRect(ctx, c.label, postX - 3, pyTrue, postW + 6, Math.max(4, pyZero - pyTrue));
        ctx.restore();
        tags.push({ text: 'really ' + fmt(trueY0) + 'm', x: px0 - 36, y: pyTrue - 18, col: c.label });
      }
      tags.push({ text: 'claimed ' + fmt(clVal) + 'm', x: px0 - 36, y: pyCl + 16, col: c.bad });
    } else {
      // dropHorizontalShift: claimed post overshoots to x0^2 + vy (capped to plot top if above yMax)
      const capVal = Math.min(yMax, cl.yAtX0);
      const pyCl = sy(capVal * anim);
      drawBar(ctx, c, postX, pyCl, postW, Math.max(4, pyZero - pyCl), c.bad, { hatched: true });
      if (ghostK > 0.05) {
        ctx.save();
        ctx.globalAlpha *= ghostK;
        dashRect(ctx, c.label, postX - 4, pyTrue, postW + 8, Math.max(4, pyZero - pyTrue));
        ctx.restore();
        tags.push({ text: 'really ' + fmt(trueY0) + 'm', x: px0 - 44, y: pyTrue, col: c.label });
      }
      tags.push({ text: 'claimed ' + fmt(cl.yAtX0) + 'm', x: px0 - 44, y: Math.max(cy0 + 14, pyCl + 12), col: c.bad });
    }

    drawDeferredTags(ctx, c, tags, clipRect);
    return { heroX: px0, heroY: pyTrue };
  }

  /** Working card (right): rimmed notebook sheet with numbered 3D badges. */
  _spColumn(ctx, c, v, Ly, u) {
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
    ctx.fillText(cw < 200 ? 'steps' : 'working', x + 14, cy0 + tabH / 2);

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

  /** Bottom strip: setup shows 3 given tiles; active steps show a signed comparison meter bar. */
  _spStrip(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    if (!v.method && v.solved === 0) {
      const gap = 10;
      const tileW = Math.floor((S.w - gap * 2) / 3);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Inside bracket', val: '(x ' + MINUS + ' ' + fmt(P.h) + ')' + SUP2, col: c.s1 },
        { title: 'Outside shift', val: '+' + fmt(P.k) + ' m', col: c.s2 },
        { title: 'Support post', val: 'x0 = ' + fmt(P.x0) + ' m', col: c.s3 },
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
    const rawMin = Math.min(...vals, 0);
    const rawMax = Math.max(...vals, 1);
    const dMin = rawMin < 0 ? rawMin * 1.18 : 0;
    const dMax = rawMax * 1.12;
    const span = Math.max(1, dMax - dMin);
    const pxOf = (val) => bx + ((val - dMin) / span) * bw;
    const zeroX = pxOf(0);

    // Recessed track
    rr(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    // Active filled bar from 0 to activeVal * grow
    const actEnd = pxOf(L.activeVal * grow);
    const segX = Math.min(zeroX, actEnd);
    const segW = Math.abs(actEnd - zeroX);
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

    // Zero axis tick when negative values are present
    if (dMin < 0) {
      ctx.save();
      ctx.strokeStyle = alpha(c.label, 0.75);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(zeroX, by - 3);
      ctx.lineTo(zeroX, by + bh + (hasGhost ? 14 : 3));
      ctx.stroke();
      ctx.restore();
    }

    // Dashed ghost bar underneath
    if (hasGhost && ghostA > 0.02) {
      const gEnd = pxOf(L.ghostVal);
      const gx = Math.min(zeroX, gEnd);
      const gw = Math.abs(gEnd - zeroX);
      if (gw >= 2) {
        ctx.save();
        ctx.globalAlpha *= ghostA;
        dashRect(ctx, L.ghostMuted ? c.labelMuted : c.label, gx, by + bh + 4, gw, 10);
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
        drawBadge(ctx, c, 'cross', actEnd, by + bh / 2, 10, c.bad);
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

function dotAt(ctx, c, x, y, r, col, hollow = false) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = hollow ? c.bgSurface : col;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = hollow ? col : darken(col, 0.35);
  ctx.stroke();
  ctx.restore();
}

function drawShiftArrow(ctx, c, x1, y1, x2, y2, label, col, a, side) {
  if (Math.hypot(x2 - x1, y2 - y1) < 4) return;
  ctx.save();
  ctx.globalAlpha *= Math.max(0.15, a);
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const head = 8;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(ang - 0.5), y2 - head * Math.sin(ang - 0.5));
  ctx.lineTo(x2 - head * Math.cos(ang + 0.5), y2 - head * Math.sin(ang + 0.5));
  ctx.closePath();
  ctx.fill();
  if (a > 0.45 && label) {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    ctx.font = font(c, 800, 15, true);
    ctx.fillStyle = col;
    ctx.textAlign = side === 'right' ? 'left' : 'center';
    ctx.textBaseline = side === 'above' ? 'bottom' : 'middle';
    ctx.fillText(label, side === 'right' ? mx + 8 : mx, side === 'above' ? my - 8 : my);
  }
  ctx.restore();
}

function drawBar(ctx, c, x, y, w, h, col, opt = {}) {
  ctx.save();
  rr(ctx, x, y + 2, w, Math.max(3, h), 6);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, Math.max(3, h - 2), 6);
  ctx.fillStyle = col;
  ctx.fill();
  if (opt.hatched) {
    hatch(ctx, darken(col, 0.28), x, y, w, Math.max(3, h - 2), 7);
    rr(ctx, x, y, w, Math.max(3, h - 2), 6);
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = darken(col, 0.35);
  ctx.stroke();
  if (w > 12 && h > 14 && !opt.hatched) {
    ctx.strokeStyle = alpha(lighten(col, 0.55), 0.65);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 4);
    ctx.lineTo(x + Math.min(w - 4, 18), y + 4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDeferredTags(ctx, c, tags, bounds) {
  const placed = [];
  for (const tg of tags) {
    ctx.save();
    ctx.font = font(c, 800, 15, true);
    const tw = ctx.measureText(tg.text).width + 10;
    const th = 22;
    let cx = clamp(tg.x, bounds.x + tw / 2 + 2, bounds.x + bounds.w - tw / 2 - 2);
    let cy = clamp(tg.y, bounds.y + th / 2 + 2, bounds.y + bounds.h - th / 2 - 2);
    // Avoid overlapping previously placed tags
    for (let tries = 0; tries < 4; tries++) {
      const hit = placed.find((p) => Math.abs(p.x - cx) < (p.w + tw) / 2 + 3 && Math.abs(p.y - cy) < (p.h + th) / 2 + 2);
      if (!hit) break;
      const shiftDown = cy + th + 4 <= bounds.y + bounds.h - th / 2 - 2;
      cy = shiftDown ? hit.y + th + 4 : Math.max(bounds.y + th / 2 + 2, hit.y - th - 4);
    }
    placed.push({ x: cx, y: cy, w: tw, h: th });
    rr(ctx, cx - tw / 2, cy - th / 2, tw, th, 6);
    ctx.fillStyle = alpha(c.bgSurface, 0.94);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(tg.col, 0.85);
    ctx.stroke();
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tg.text, cx, cy + 0.5);
    ctx.restore();
  }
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
  const anyChg = !!(gh && (chg.h || chg.k || chg.x0));

  if ((method && mstep === 's1') || (!method && solved === 1)) {
    if (!v.wrong) {
      return {
        activeVal: t.vx,
        refVal: t.vx,
        ghostVal: gh ? gh.t.vx : null,
        ghostMuted: true,
        col: anyChg ? c.s5ink : c.s1,
        leftText: 'Lowest x: x ' + MINUS + ' ' + fmt(P.h) + ' = 0 gives vx = ' + fmt(t.vx) + ' m',
        leftShort: 'vx = ' + fmt(t.vx) + ' m',
        rightText: fmt(P.h) + ' m right',
        rightCmp: anyChg,
      };
    }
    return {
      activeVal: cl.vx,
      refVal: t.vx,
      ghostVal: t.vx,
      col: c.bad,
      leftText: 'claimed vx = ' + fmt(cl.vx) + ' m',
      leftShort: 'vx = ' + fmt(cl.vx) + ' m',
      leftBad: true,
      rightText: 'really ' + fmt(t.vx) + ' m',
      rightBad: true,
    };
  }

  if ((method && mstep === 's2') || (!method && solved === 2)) {
    if (!v.wrong) {
      return {
        activeVal: t.vy,
        refVal: t.vy,
        ghostVal: gh ? gh.t.vy : null,
        ghostMuted: true,
        col: anyChg ? c.s5ink : c.s2,
        leftText: 'Lowest height: 0 + ' + fmt(P.k) + ' = ' + fmt(t.vy) + ' m',
        leftShort: 'vy = ' + fmt(t.vy) + ' m',
        rightText: 'range >= ' + fmt(t.vy) + ' m',
        rightCmp: anyChg,
      };
    }
    return {
      activeVal: cl.vy,
      refVal: t.vy,
      ghostVal: t.vy,
      col: c.bad,
      leftText: 'claimed vy = ' + fmt(cl.vy) + ' m',
      leftShort: 'vy = ' + fmt(cl.vy) + ' m',
      leftBad: true,
      rightText: 'really ' + fmt(t.vy) + ' m',
      rightBad: true,
    };
  }

  // s3 / end / what-if
  if (!v.wrong) {
    return {
      activeVal: t.yAtX0,
      refVal: t.yAtX0,
      ghostVal: gh ? gh.t.yAtX0 : null,
      ghostMuted: true,
      col: anyChg ? c.s5ink : c.s3,
      leftText: 'Height at x0=' + fmt(P.x0) + ': ' + fmt(t.dx) + SUP2 + ' + ' + fmt(t.vy) + ' = ' + fmt(t.yAtX0) + ' m',
      leftShort: 'y0 = ' + fmt(t.yAtX0) + ' m',
      rightText: gh ? 'orig: ' + fmt(gh.t.yAtX0) + ' m' : 'post height',
      rightCmp: anyChg,
    };
  }
  return {
    activeVal: cl.yAtX0,
    refVal: t.yAtX0,
    ghostVal: t.yAtX0,
    col: c.bad,
    leftText: 'claimed y0 = ' + fmt(cl.yAtX0) + ' m',
    leftShort: 'y0 = ' + fmt(cl.yAtX0) + ' m',
    leftBad: true,
    rightText: 'really ' + fmt(t.yAtX0) + ' m',
    rightBad: true,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if: vx = ' + fmt(t.vx) + ' m', 'cmp', 9);
    add('what if: vy = ' + fmt(t.vy) + ' m', 'cmp', 9);
    add('what if: y0 = ' + fmt(t.yAtX0) + ' m', 'cmp', 9);
  }

  switch (dr) {
    case 'shiftRightH':
      add('(x ' + MINUS + ' ' + fmt(P.h) + ')' + SUP2 + ' = 0 at x = ' + fmt(P.h), 'muted');
      add('minus inside moves right', 's1');
      add('vx = ' + fmt(t.vx) + ' m', 'lawn', 3);
      break;
    case 'shiftLeftNegH':
      add('moved left to vx = ' + fmt(cl.vx) + ' m', 'bad');
      add('at x=' + fmt(cl.vx) + ', (' + fmt(cl.vx) + MINUS + fmt(P.h) + ')' + SUP2 + ' != 0', 'bad');
      add('really ' + fmt(P.h) + ' right: vx = ' + fmt(t.vx) + ' m', 'really', 2);
      break;
    case 'keepOriginX':
      add('kept lowest point at x = 0', 'bad');
      add('at x=0, (0' + MINUS + fmt(P.h) + ')' + SUP2 + ' = ' + fmt(P.h * P.h) + ' > 0', 'bad');
      add('really shifts right: vx = ' + fmt(t.vx) + ' m', 'really', 2);
      break;
    case 'shiftUpK':
      add('at x = ' + fmt(t.vx) + ', square is 0', 'muted');
      add('outside +' + fmt(P.k) + ' lifts graph up', 's2');
      add('vy = ' + fmt(t.vy) + ' m', 'lawn', 3);
      break;
    case 'shiftDownNegK':
      add('flipped +' + fmt(P.k) + ' to ' + fmt(cl.vy) + ' m', 'bad');
      add('outside + moves up, not down', 'bad');
      add('really lifts up: vy = ' + fmt(t.vy) + ' m', 'really', 2);
      break;
    case 'combineHK':
      add(fmt(P.h) + ' + ' + fmt(P.k) + ' = ' + fmt(cl.vy) + ' m', 'bad');
      add('h moves sideways, not up', 'bad');
      add('really vy = ' + fmt(t.vy) + ' m', 'really', 2);
      break;
    case 'evalShiftedRule':
      add('offset = ' + fmt(P.x0) + ' ' + MINUS + ' ' + fmt(t.vx) + ' = ' + fmt(t.dx) + ' m', 's1');
      add('rise = ' + fmt(t.dx) + SUP2 + ' = ' + fmt(t.dxSq) + ' m', 'muted');
      add('y0 = ' + fmt(t.dxSq) + ' + ' + fmt(t.vy) + ' = ' + fmt(t.yAtX0) + ' m', 'lawn', 3);
      break;
    case 'dropVerticalShift':
      add('(' + fmt(P.x0) + MINUS + fmt(t.vx) + ')' + SUP2 + ' = ' + fmt(cl.yAtX0) + ' m', 'bad');
      add('left out vertical lift +' + fmt(t.vy), 'bad');
      add('really ' + fmt(t.dxSq) + ' + ' + fmt(t.vy) + ' = ' + fmt(t.yAtX0) + ' m', 'really', 2);
      break;
    case 'dropHorizontalShift':
      add(fmt(P.x0) + SUP2 + ' + ' + fmt(t.vy) + ' = ' + fmt(cl.yAtX0) + ' m', 'bad');
      add('ignored horizontal shift ' + fmt(t.vx), 'bad');
      add('really ' + fmt(t.dx) + SUP2 + ' + ' + fmt(t.vy) + ' = ' + fmt(t.yAtX0) + ' m', 'really', 2);
      break;
    default:
      break;
  }
  return out;
}

function niceCeil(val) {
  if (val <= 6) return 6;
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
  const P = { ...ShiftedParabolaScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(ShiftedParabolaScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return ShiftedParabolaScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && ShiftedParabolaScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? ShiftedParabolaScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['shiftRightH', 'shiftUpK', 'evalShiftedRule'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && ShiftedParabolaScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: ShiftedParabolaScene.METHODS[cs.method].step };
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
