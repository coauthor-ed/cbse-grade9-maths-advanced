/**
 * FunctionMachineScene - q-l03-p01, signal calibration function machine f(x) = a*x + b.
 * Maps input voltage x (mV) through two sequential stages (multiply by a, then add offset b)
 * to output voltage f(x) (mV).
 *   s1  image y0 = f(x0) for test input x0: evalForward (a*x0 + b).
 *       Traps: addBeforeMultiply (a*(x0 + b)) and addCoeffAndInput (a + x0 + b).
 *   s2  pre-image xt with f(xt) = yT for target image yT: solvePreimage ((yT - b) / a).
 *       Traps: plugTargetAsInput (a*yT + b) and subtractBOnly (yT - b).
 *   s3  image ySum = f(x0 + xt) for combined input x0 + xt: evalCombinedInput (a*(x0 + xt) + b).
 *       Traps: addImagesDirectly (y0 + yT) and scaleCombinedOnly (a*(x0 + xt)).
 * Hero: "tactile two-stage function machine mapping domain inputs to codomain outputs" — left
 * domain tray, center two-stage machine chassis (times a, plus b) with animated forward/reverse
 * signal conduits, and right codomain tray, paired with a rimmed working card (right) and
 * comparison meter strip (bottom).
 * Colour map: --sim-series-1 forward image y0; --sim-series-2 pre-image xt;
 * --sim-series-3 combined input image ySum; --sim-bad hatched error regions & traps;
 * --sim-series-5-ink what-if changed world. Dashed outlines mark true / original-world references.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, pill, chipSize, rr, font, alpha, inkOn,
  darken, mix, outBack, drawBadge, clamp, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { stateKey, emitState } from 'simulations/base/SceneWorlds.js';

const MINUS = String.fromCharCode(8722);
const TIMES = String.fromCharCode(215);
const DIV = String.fromCharCode(247);
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = {
  s1: 'evalForward',
  s2: 'solvePreimage',
  s3: 'evalCombinedInput',
  end: 'evalCombinedInput',
};

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e4) / 1e4;
  if (Object.is(r, -0) || r === 0) return '0';
  return r < 0 ? MINUS + String(Math.abs(r)) : String(r);
};
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export class FunctionMachineScene extends SimScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A tactile two-stage function machine board with a domain input tray on the left, two sequential processing stages in the center, and a codomain output tray on the right. Active steps animate signal arrows moving forward through both stages for an image, backward through the inverse stages for a pre-image, and forward for a combined input. On the right, a working card lists the chosen method with numbered badges. When a method differs from the truth, hatched error regions and dashed outlines marked really show the true value beside it. A comparison strip at the bottom checks the active result against the true or original value. A what-if choice redraws the machine values and arrows in the what-if colour with original values shown as dashed outlines.';

  static METHODS = {
    addBeforeMultiply: { step: 's1' },
    addCoeffAndInput: { step: 's1' },
    evalForward: { step: 's1' },
    solvePreimage: { step: 's2' },
    plugTargetAsInput: { step: 's2' },
    subtractBOnly: { step: 's2' },
    addImagesDirectly: { step: 's3' },
    evalCombinedInput: { step: 's3' },
    scaleCombinedOnly: { step: 's3' },
  };

  static PARAMS = { a: 3, b: 4, x0: 2, yT: 19 };

  static UNITS = {
    offsetB: 'mV',
    targetOut: 'mV',
    scaledX0: 'mV',
    y0: 'mV',
    diffYT: 'mV',
    xt: 'mV',
    xSum: 'mV',
    scaledSum: 'mV',
    ySum: 'mV',
  };

  static LABELS = {
    offsetB: 'offset b',
    targetOut: 'target output y_t',
    scaledX0: 'scaled input a*x0',
    y0: 'image y0 = f(x0)',
    diffYT: 'output minus offset',
    xt: 'pre-image x_t',
    xSum: 'combined input x0 + x_t',
    scaledSum: 'scaled combined input',
    ySum: 'combined image f(x0 + x_t)',
  };

  /**
   * Pure. No method: true forward image y0, pre-image xt, and combined image ySum.
   * method: what that method claims.
   * from: { y0, xt } supports error-carried-forward (ECF) across parts (a) -> (b) -> (c).
   */
  static outcome(params = {}) {
    const pObj = { ...FunctionMachineScene.PARAMS, ...(params || {}) };
    const method = typeof pObj.method === 'string' ? pObj.method : null;
    const from = isObj(pObj.from) ? pObj.from : {};
    const num = (k) => {
      const v = Number(pObj[k]);
      if (!Number.isFinite(v)) throw new Error('function-machine outcome: param ' + k + ' is not a number');
      return v;
    };
    const a = num('a'), b = num('b'), x0 = num('x0'), yT = num('yT');
    if (!(a > 1) || !(b > 0) || !(x0 > 0) || !(yT > b)) {
      throw new Error('function-machine outcome: invalid bounds (require a > 1, b > 0, x0 > 0, yT > b)');
    }
    if (method && !FunctionMachineScene.METHODS[method]) {
      throw new Error('function-machine outcome: unknown method ' + method);
    }
    const fin = (key) => (
      from[key] !== null && from[key] !== '' && from[key] !== undefined && Number.isFinite(Number(from[key]))
        ? Number(from[key])
        : null
    );

    const tr = {};
    tr.offsetB = b;
    tr.targetOut = yT;
    tr.scaledX0 = a * x0;
    const fY0 = fin('y0');
    const fXt = fin('xt');
    tr.y0 = fY0 != null ? fY0 : tr.scaledX0 + b;
    tr.diffYT = yT - b;
    tr.xt = fXt != null ? fXt : tr.diffYT / a;
    tr.xSum = x0 + tr.xt;
    tr.scaledSum = a * tr.xSum;
    tr.ySum = tr.scaledSum + b;

    const c = { ...tr };
    if (method === 'addBeforeMultiply') {
      c.y0 = a * (x0 + b);
    } else if (method === 'addCoeffAndInput') {
      c.y0 = a + x0 + b;
    } else if (method === 'plugTargetAsInput') {
      c.xt = a * yT + b;
    } else if (method === 'subtractBOnly') {
      c.xt = yT - b;
    } else if (method === 'addImagesDirectly') {
      c.ySum = tr.y0 + yT;
    } else if (method === 'scaleCombinedOnly') {
      c.ySum = tr.scaledSum;
    }

    const out = {};
    for (const key of Object.keys(c)) out[key] = r9(c[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._fmView = buildView(null);
    this._fmT = this._fmView.dur;
    this._fmKey = null;
    this._fmSent = true;
    this._fmLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._fmView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._fmT = play ? 0 : v.dur;
    this._fmKey = stateKey(state || {});
    this._fmSent = false;
    if (!play) this._fmSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._fmView && this._fmT < this._fmView.dur; }

  heroPoint() {
    const l = this._fmLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 220, y: 210 };
  }

  update(d) {
    if (!this._fmView || this._fmT >= this._fmView.dur) return;
    this._fmT = Math.min(this._fmView.dur, this._fmT + d);
    if (this._fmT >= this._fmView.dur) this._fmSettle();
  }

  _fmSettle() {
    if (this._fmSent || this._fmKey == null) return;
    this._fmSent = true;
    emitState(this, this._fmKey);
  }

  _fmLayout(v) {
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
    const v = this._fmView;
    const u = v.dur > 0 ? Math.min(1, this._fmT / v.dur) : 1;
    const Ly = this._fmLayout(v);
    this._fmLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._fmBoard(ctx, c, v, Ly, u);
    this._fmColumn(ctx, c, v, Ly, u);
    this._fmStrip(ctx, c, v, Ly, u);
  }

  /** Hero board: top legend chips + tactile function machine & arrow mapping mat. */
  _fmBoard(ctx, c, v, Ly, u) {
    const { P, ghost: gh, changed: chg } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const anim = playing ? easeOut(clamp01((u - 0.08) / 0.56)) : 1;
    const ghostK = v.wrong ? (playing ? outBack(clamp01((u - 0.58) / 0.25)) : 1) : 1;

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    const legItems = [
      { text: 'f(x)=' + fmt(P.a) + 'x+' + fmt(P.b), col: (chg.a || chg.b) ? c.s5ink : c.s1 },
      { text: 'x0=' + fmt(P.x0), col: chg.x0 ? c.s5ink : c.s3 },
      { text: 'yt=' + fmt(P.yT), col: chg.yT ? c.s5ink : c.s2 },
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

    // Blueprint mat background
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

    const box = { x: matX + 8, y: matY + 8, w: matW - 16, h: matH - 16 };
    const pt = this._fmMachine(ctx, c, v, Ly, box, anim, ghostK);
    Ly.heroX = pt.heroX;
    Ly.heroY = pt.heroY;
  }

  /** Draws the 3-column tactile machine: Domain Tray (A) -> 2-Stage Machine -> Codomain Tray (B). */
  _fmMachine(ctx, c, v, Ly, box, anim, ghostK) {
    const { P, truth: t, claim: cl, draw: dr, wrong, ghost: gh, changed: chg } = v;
    const isSetup = !v.method && v.solved === 0;
    const isS1 = (v.method && v.mstep === 's1') || (!v.method && v.shown === 's1');
    const isS2 = (v.method && v.mstep === 's2') || (!v.method && v.shown === 's2');
    const isS3 = !isSetup && !isS1 && !isS2;

    const compact = box.w < 360;
    const lblPx = 15;
    const valPx = compact ? 15 : 16;

    const anyChg = !!(gh && (chg.a || chg.b || chg.x0 || chg.yT));
    const s1Col = (gh && (chg.a || chg.b || chg.x0)) ? c.s5ink : c.s1;
    const s2Col = anyChg ? c.s5ink : c.s2;
    const s3Col = anyChg ? c.s5ink : c.s3;

    // 3 horizontal zones inside the mat
    const trayW = Math.round(box.w * (compact ? 0.24 : 0.23));
    const machW = Math.round(box.w * (compact ? 0.40 : 0.42));
    const gapX = Math.max(8, Math.floor((box.w - trayW * 2 - machW) / 2));

    const leftX = box.x;
    const machX = leftX + trayW + gapX;
    const rightX = machX + machW + gapX;

    const headerH = 22;
    const trayY = box.y + headerH + 2;
    const trayH = box.h - headerH - 4;

    // Column headers
    ctx.save();
    ctx.font = font(c, 800, lblPx);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(compact ? 'Input x' : 'Domain (x)', leftX + trayW / 2, box.y + 10);
    ctx.fillText(compact ? 'Machine f' : 'Function Machine f', machX + machW / 2, box.y + 10);
    ctx.fillText(compact ? 'Output f(x)' : 'Codomain f(x)', rightX + trayW / 2, box.y + 10);
    ctx.restore();

    // Draw Domain & Codomain oval trays
    drawTray(ctx, c, leftX, trayY, trayW, trayH, c.s1);
    drawTray(ctx, c, rightX, trayY, trayW, trayH, c.s2);

    // Three vertical row centers inside the trays
    const rowY1 = trayY + Math.round(trayH * 0.20);
    const rowY2 = trayY + Math.round(trayH * 0.51);
    const rowY3 = trayY + Math.round(trayH * 0.80);

    // Center Machine Chassis (occupies upper/middle area, leaving bottom lane for trap/error visual if needed)
    const machTop = trayY + 6;
    const machH = Math.round(trayH * 0.62);
    const machCol = wrong ? c.bad : (isS1 ? s1Col : (isS2 ? s2Col : (isS3 ? s3Col : c.s1)));

    drawMachineChassis(ctx, c, machX, machTop, machW, machH, machCol, isSetup);

    // Two internal stage chambers inside the machine
    const padM = 8;
    const stH = Math.round((machH - padM * 3 - 22) / 2);
    const st1Y = machTop + 24;
    const st2Y = st1Y + stH + padM;
    const stW = machW - padM * 2;
    const stX = machX + padM;

    // Determine stage labels & visual emphasis based on step & method
    let st1Label = TIMES + ' ' + fmt(P.a);
    let st2Label = '+ ' + fmt(P.b);
    let st1Col = isSetup ? c.s1 : (isS1 ? s1Col : (isS2 ? s2Col : s3Col));
    let st2Col = isSetup ? c.s2 : (isS1 ? s1Col : (isS2 ? s2Col : s3Col));
    let st1Bad = false, st2Bad = false, st1Dim = false, st2Dim = false;
    let reverseDir = false;

    if (isS1 && wrong && dr === 'addBeforeMultiply') {
      st1Label = '+ ' + fmt(P.b) + ' (1st)';
      st2Label = TIMES + ' ' + fmt(P.a) + ' (2nd)';
      st1Col = c.bad; st2Col = c.bad; st1Bad = true; st2Bad = true;
    } else if (isS1 && wrong && dr === 'addCoeffAndInput') {
      st1Label = '+ ' + fmt(P.a) + ' (!)';
      st2Label = '+ ' + fmt(P.b);
      st1Col = c.bad; st1Bad = true;
    } else if (isS2 && !wrong) {
      reverseDir = true;
      st2Label = MINUS + ' ' + fmt(P.b);
      st1Label = DIV + ' ' + fmt(P.a);
    } else if (isS2 && wrong && dr === 'plugTargetAsInput') {
      st1Label = TIMES + ' ' + fmt(P.a);
      st2Label = '+ ' + fmt(P.b);
      st1Col = c.bad; st2Col = c.bad; st1Bad = true; st2Bad = true;
    } else if (isS2 && wrong && dr === 'subtractBOnly') {
      reverseDir = true;
      st2Label = MINUS + ' ' + fmt(P.b);
      st1Label = DIV + ' ' + fmt(P.a) + ' (skip)';
      st1Col = c.bad; st1Bad = true; st1Dim = true;
    } else if (isS3 && wrong && dr === 'addImagesDirectly') {
      st1Dim = true; st2Dim = true;
    } else if (isS3 && wrong && dr === 'scaleCombinedOnly') {
      st2Label = '+ ' + fmt(P.b) + ' (skip)';
      st2Col = c.bad; st2Bad = true; st2Dim = true;
    }

    // Machine title bar text
    ctx.save();
    ctx.font = font(c, 800, 15);
    ctx.fillStyle = wrong ? c.bad : c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const machHdr = reverseDir ? 'Inverse (reverse)' : (isSetup ? 'Rule: ' + fmt(P.a) + 'x+' + fmt(P.b) : 'Rule f(x)');
    ctx.fillText(machHdr, machX + machW / 2, machTop + 12);
    ctx.restore();

    drawStageBox(ctx, c, stX, st1Y, stW, stH, st1Label, st1Col, { bad: st1Bad, dim: st1Dim, px: valPx });
    drawStageBox(ctx, c, stX, st2Y, stW, stH, st2Label, st2Col, { bad: st2Bad, dim: st2Dim, px: valPx });

    // Vertical connector arrow between stage 1 and stage 2
    const midMX = machX + machW / 2;
    if (!st1Dim || !st2Dim) {
      if (reverseDir) {
        drawFlowArrow(ctx, c, midMX, st2Y, midMX, st1Y + stH + 2, wrong ? c.bad : s2Col, anim);
      } else {
        drawFlowArrow(ctx, c, midMX, st1Y + stH, midMX, st2Y - 2, wrong ? c.bad : machCol, anim);
      }
    }

    // Sub-panel below the machine chassis: shows intermediate / comparison / hatched error bar
    const subY = machTop + machH + 8;
    const subH = trayY + trayH - subY - 2;
    const tags = [];
    const bounds = { x: box.x, y: trayY, w: box.w, h: trayH };

    const leftCX = leftX + trayW / 2;
    const rightCX = rightX + trayW / 2;
    const nodeR = compact ? 18 : 20;

    // --- SETUP STATE (givens ONLY: never leak y0, xt, or ySum!) ---
    if (isSetup) {
      drawNode(ctx, c, leftCX, rowY1, nodeR, fmt(P.x0), 'x0', c.s1, false, valPx);
      drawNode(ctx, c, rightCX, rowY1, nodeR, '?', 'y0', c.labelMuted, true, valPx);
      drawFlowArrow(ctx, c, leftX + trayW - 2, rowY1, machX - 2, st1Y + stH / 2, alpha(c.s1, 0.7), 1, true);
      drawFlowArrow(ctx, c, machX + machW + 2, st2Y + stH / 2, rightX + 2, rowY1, alpha(c.s1, 0.7), 1, true);

      drawNode(ctx, c, leftCX, rowY2, nodeR, '?', 'xt', c.labelMuted, true, valPx);
      drawNode(ctx, c, rightCX, rowY2, nodeR, fmt(P.yT), 'yt', c.s2, false, valPx);
      drawFlowArrow(ctx, c, rightX + 2, rowY2, machX + machW + 2, st2Y + stH / 2, alpha(c.s2, 0.7), 1, true);

      drawNode(ctx, c, leftCX, rowY3, nodeR, 'x0+xt', '', c.labelMuted, true, 15);
      drawNode(ctx, c, rightCX, rowY3, nodeR, '?', 'sum', c.labelMuted, true, valPx);

      drawInfoBox(ctx, c, machX, subY, machW, subH, 'Feed x \u2192 ' + TIMES + fmt(P.a) + ' \u2192 +' + fmt(P.b), c.s1, 15);
      return { heroX: midMX, heroY: machTop + machH / 2 };
    }

    // --- STEP 1: Forward evaluation y0 = f(x0) ---
    if (isS1) {
      // Inactive row 2 & 3 context
      drawNode(ctx, c, leftCX, rowY2, nodeR - 2, '?', 'xt', alpha(c.labelMuted, 0.5), true, 15);
      drawNode(ctx, c, rightCX, rowY2, nodeR - 2, fmt(P.yT), 'yt', alpha(c.s2, 0.45), true, 15);

      // Active row 1
      drawNode(ctx, c, leftCX, rowY1, nodeR, fmt(P.x0), 'x0', s1Col, false, valPx);
      const actY0 = wrong ? cl.y0 : t.y0;
      const outCol = wrong ? c.bad : s1Col;
      drawFlowArrow(ctx, c, leftX + trayW - 2, rowY1, machX - 2, st1Y + stH / 2, outCol, anim);
      drawFlowArrow(ctx, c, machX + machW + 2, st2Y + stH / 2, rightX + 2, rowY1, outCol, anim);

      if (gh && !wrong) {
        // Original ghost ring offset slightly below
        drawGhostNode(ctx, c, rightCX, rowY1 + nodeR + 14, 14, fmt(gh.t.y0), c.labelMuted);
      }
      drawNode(ctx, c, rightCX, rowY1, nodeR, anim > 0.4 ? fmt(actY0) : '?', 'y0', outCol, false, valPx);

      if (!wrong) {
        drawInfoBox(ctx, c, machX, subY, machW, subH, fmt(P.a) + TIMES + fmt(P.x0) + ' = ' + fmt(t.scaledX0) + ', +' + fmt(P.b) + ' = ' + fmt(t.y0), s1Col, 15);
      } else {
        drawErrorCompare(ctx, c, machX, subY, machW, subH, cl.y0, t.y0, 'mV', anim, ghostK);
        if (ghostK > 0.1) {
          tags.push({ text: 'really ' + fmt(t.y0), x: rightCX, y: rowY1 + nodeR + 18, col: c.label });
        }
      }
      drawDeferredTags(ctx, c, tags, bounds);
      return { heroX: rightCX, heroY: rowY1 };
    }

    // --- STEP 2: Pre-image xt with f(xt) = yT ---
    if (isS2) {
      // Completed row 1 (muted)
      drawNode(ctx, c, leftCX, rowY1, nodeR - 2, fmt(P.x0), 'x0', alpha(s1Col, 0.55), false, 15);
      drawNode(ctx, c, rightCX, rowY1, nodeR - 2, fmt(t.y0), 'y0', alpha(s1Col, 0.55), false, 15);

      // Active row 2
      const actXt = wrong ? cl.xt : t.xt;
      drawNode(ctx, c, rightCX, rowY2, nodeR, fmt(P.yT), 'yt', s2Col, false, valPx);

      if (!wrong) {
        drawFlowArrow(ctx, c, rightX + 2, rowY2, machX + machW + 2, st2Y + stH / 2, s2Col, anim);
        drawFlowArrow(ctx, c, machX - 2, st1Y + stH / 2, leftX + trayW - 2, rowY2, s2Col, anim);
        if (gh) drawGhostNode(ctx, c, leftCX, rowY2 + nodeR + 14, 14, fmt(gh.t.xt), c.labelMuted);
        drawNode(ctx, c, leftCX, rowY2, nodeR, anim > 0.4 ? fmt(t.xt) : '?', 'xt', s2Col, false, valPx);
        drawInfoBox(ctx, c, machX, subY, machW, subH, fmt(P.yT) + MINUS + fmt(P.b) + '=' + fmt(t.diffYT) + ', ' + DIV + fmt(P.a) + '=' + fmt(t.xt), s2Col, 15);
      } else if (dr === 'plugTargetAsInput') {
        // Trap: fed yT FORWARD into the left side of the machine!
        drawFlowArrow(ctx, c, leftX + trayW - 2, rowY2, machX - 2, st1Y + stH / 2, c.bad, anim);
        drawFlowArrow(ctx, c, machX + machW + 2, st2Y + stH / 2, rightX + 2, rowY3, c.bad, anim);
        drawNode(ctx, c, leftCX, rowY2, nodeR, fmt(P.yT), 'in!', c.bad, false, valPx);
        drawNode(ctx, c, rightCX, rowY3, nodeR, anim > 0.4 ? fmt(actXt) : '?', 'out', c.bad, false, valPx);
        drawErrorCompare(ctx, c, machX, subY, machW, subH, cl.xt, t.xt, 'mV', anim, ghostK);
        if (ghostK > 0.1) {
          tags.push({ text: 'really xt=' + fmt(t.xt), x: leftCX + 12, y: rowY3, col: c.label });
        }
      } else {
        // subtractBOnly: went backwards through -b, stopped before /a
        drawFlowArrow(ctx, c, rightX + 2, rowY2, machX + machW + 2, st2Y + stH / 2, c.bad, anim);
        drawFlowArrow(ctx, c, machX - 2, st2Y + stH / 2, leftX + trayW - 2, rowY2, c.bad, anim);
        drawNode(ctx, c, leftCX, rowY2, nodeR, anim > 0.4 ? fmt(actXt) : '?', 'xt?', c.bad, false, valPx);
        drawErrorCompare(ctx, c, machX, subY, machW, subH, cl.xt, t.xt, 'mV', anim, ghostK);
        if (ghostK > 0.1) {
          tags.push({ text: 'really ' + fmt(t.xt), x: leftCX, y: rowY2 + nodeR + 18, col: c.label });
        }
      }
      drawDeferredTags(ctx, c, tags, bounds);
      return { heroX: leftCX, heroY: rowY2 };
    }

    // --- STEP 3 / END / WHAT-IF: Combined input x0 + xt -> f(x0 + xt) ---
    // Show prior two solved pairs clearly in rows 1 & 2
    drawNode(ctx, c, leftCX, rowY1, nodeR - 3, fmt(P.x0), 'x0', alpha(s1Col, 0.72), false, 15);
    drawNode(ctx, c, rightCX, rowY1, nodeR - 3, fmt(t.y0), 'y0', alpha(s1Col, 0.72), false, 15);
    drawNode(ctx, c, leftCX, rowY2, nodeR - 3, fmt(t.xt), 'xt', alpha(s2Col, 0.72), false, 15);
    drawNode(ctx, c, rightCX, rowY2, nodeR - 3, fmt(P.yT), 'yt', alpha(s2Col, 0.72), false, 15);

    // Active row 3: combined input xSum
    const actSum = wrong ? cl.ySum : t.ySum;
    drawNode(ctx, c, leftCX, rowY3, nodeR, fmt(t.xSum), 'x0+xt', s3Col, false, valPx);

    if (!wrong) {
      drawFlowArrow(ctx, c, leftX + trayW - 2, rowY3, machX - 2, st1Y + stH / 2, s3Col, anim);
      drawFlowArrow(ctx, c, machX + machW + 2, st2Y + stH / 2, rightX + 2, rowY3, s3Col, anim);
      if (gh) {
        drawGhostNode(ctx, c, rightCX, rowY3 - nodeR - 17, 13, fmt(gh.t.ySum), c.labelMuted);
      }
      drawNode(ctx, c, rightCX, rowY3, nodeR, anim > 0.4 ? fmt(t.ySum) : '?', 'f(sum)', s3Col, false, valPx, { subBelow: !!gh });
      drawInfoBox(ctx, c, machX, subY, machW, subH, fmt(P.a) + TIMES + fmt(t.xSum) + '+' + fmt(P.b) + ' = ' + fmt(t.ySum), s3Col, 15);
    } else if (dr === 'addImagesDirectly') {
      // Bypassed machine: summed y0 + yT directly on the right side (double-counted +b)
      drawFlowArrow(ctx, c, rightCX, rowY1 + nodeR - 3, rightCX, rowY3 - nodeR, c.bad, anim);
      drawNode(ctx, c, rightCX, rowY3, nodeR, anim > 0.4 ? fmt(actSum) : '?', 'y0+yt', c.bad, false, valPx);
      drawErrorCompare(ctx, c, machX, subY, machW, subH, cl.ySum, t.ySum, 'mV', anim, ghostK);
      if (ghostK > 0.1) {
        tags.push({ text: 'really ' + fmt(t.ySum), x: rightCX - 14, y: rowY3 - nodeR - 16, col: c.label });
      }
    } else {
      // scaleCombinedOnly: exited after stage 1, skipped +b
      drawFlowArrow(ctx, c, leftX + trayW - 2, rowY3, machX - 2, st1Y + stH / 2, c.bad, anim);
      drawFlowArrow(ctx, c, machX + machW + 2, st1Y + stH / 2, rightX + 2, rowY3, c.bad, anim);
      drawNode(ctx, c, rightCX, rowY3, nodeR, anim > 0.4 ? fmt(actSum) : '?', 'a*sum', c.bad, false, valPx);
      drawErrorCompare(ctx, c, machX, subY, machW, subH, cl.ySum, t.ySum, 'mV', anim, ghostK);
      if (ghostK > 0.1) {
        tags.push({ text: 'really ' + fmt(t.ySum), x: rightCX - 14, y: rowY3 - nodeR - 16, col: c.label });
      }
    }

    drawDeferredTags(ctx, c, tags, bounds);
    return { heroX: rightCX, heroY: rowY3 };
  }

  /** Working card (right): rimmed notebook sheet with numbered 3D badges. */
  _fmColumn(ctx, c, v, Ly, u) {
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

  /** Bottom strip: setup shows 3 given tiles; active steps show a comparison meter bar. */
  _fmStrip(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    if (!v.method && v.solved === 0) {
      const gap = 10;
      const tileW = Math.floor((S.w - gap * 2) / 3);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Machine rule', val: 'f(x) = ' + fmt(P.a) + 'x + ' + fmt(P.b), col: c.s1 },
        { title: 'Test input', val: 'x0 = ' + fmt(P.x0) + ' mV', col: c.s3 },
        { title: 'Target image', val: 'yt = ' + fmt(P.yT) + ' mV', col: c.s2 },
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
    const dMax = Math.max(...vals, 1) * 1.12;
    const pxOf = (val) => bx + (clamp(val, 0, dMax) / dMax) * bw;

    // Recessed track
    rr(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    // Active filled bar
    const actEnd = pxOf(L.activeVal * grow);
    const segW = Math.max(0, actEnd - bx);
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

    // Dashed ghost bar underneath
    if (hasGhost && ghostA > 0.02) {
      const gw = Math.max(0, pxOf(L.ghostVal) - bx);
      if (gw >= 2) {
        ctx.save();
        ctx.globalAlpha *= ghostA;
        dashRect(ctx, L.ghostMuted ? c.labelMuted : c.label, bx, by + bh + 4, gw, 10);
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

function drawTray(ctx, c, x, y, w, h, col) {
  ctx.save();
  rr(ctx, x, y, w, h, Math.min(28, w / 2));
  ctx.fillStyle = mix(c.bgSurface, col, 0.08);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = alpha(col, 0.55);
  ctx.stroke();
  ctx.restore();
}

function drawMachineChassis(ctx, c, x, y, w, h, col, idle) {
  ctx.save();
  rr(ctx, x, y + 4, w, h, 14);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.6);
  ctx.fill();
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = mix(c.bgSurface, col, idle ? 0.07 : 0.12);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = idle ? alpha(c.stroke, 0.7) : col;
  ctx.stroke();
  ctx.restore();
}

function drawStageBox(ctx, c, x, y, w, h, text, col, opt = {}) {
  ctx.save();
  if (opt.dim) ctx.globalAlpha *= 0.45;
  rr(ctx, x, y + 3, w, h, 10);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = mix(c.bgSurface, col, 0.25);
  ctx.fill();
  if (opt.bad) {
    hatch(ctx, alpha(darken(c.bad, 0.22), 0.38), x, y, w, h, 7);
    rr(ctx, x, y, w, h, 10);
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = col;
  ctx.stroke();
  ctx.font = font(c, 800, opt.px || 15, true);
  if (opt.bad) {
    const tw = Math.min(w - 10, ctx.measureText(text).width + 12);
    const th = Math.min(h - 6, (opt.px || 15) + 8);
    rr(ctx, x + (w - tw) / 2, y + (h - th) / 2, tw, th, 6);
    ctx.fillStyle = alpha(c.bgSurface, 0.92);
    ctx.fill();
  }
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

function drawNode(ctx, c, cx, cy, r, valText, subText, col, hollow, px, opt = {}) {
  ctx.save();
  ctx.font = font(c, 800, px, true);
  const tw = ctx.measureText(valText).width;
  const pillW = Math.max(r * 2, tw + 14);
  const usePill = pillW > r * 2 + 2;

  if (!hollow) {
    if (usePill) {
      rr(ctx, cx - pillW / 2, cy - r + 3, pillW, r * 2, r);
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy + 3, r, 0, Math.PI * 2);
    }
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
  }
  if (usePill) {
    rr(ctx, cx - pillW / 2, cy - r, pillW, r * 2, r);
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
  }
  ctx.fillStyle = hollow ? c.bgSurface : col;
  ctx.fill();
  ctx.lineWidth = 2.5;
  if (hollow) ctx.setLineDash([5, 4]);
  ctx.strokeStyle = hollow ? col : darken(col, 0.35);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = font(c, 800, px, true);
  ctx.fillStyle = hollow ? c.label : inkOn(c, col);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(valText, cx, cy + 0.5);

  if (subText) {
    ctx.font = font(c, 700, 15);
    ctx.fillStyle = c.labelMuted;
    const subY = opt.subBelow ? cy + r + 11 : cy - r - 9;
    ctx.fillText(subText, cx, subY);
  }
  ctx.restore();
}

function drawGhostNode(ctx, c, cx, cy, r, valText, col) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.bgSurface, 0.92);
  ctx.fill();
  ctx.setLineDash([4, 3]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = col;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = font(c, 700, 15);
  ctx.fillStyle = col;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(valText, cx, cy + 0.5);
  ctx.restore();
}

function drawFlowArrow(ctx, c, x1, y1, x2, y2, col, anim, dashed = false) {
  const dx = x2 - x1, dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return;
  const ex = x1 + dx * clamp01(anim);
  const ey = y1 + dy * clamp01(anim);
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.setLineDash([]);
  if (anim > 0.25) {
    const ang = Math.atan2(dy, dx);
    const head = 8;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - head * Math.cos(ang - 0.5), ey - head * Math.sin(ang - 0.5));
    ctx.lineTo(ex - head * Math.cos(ang + 0.5), ey - head * Math.sin(ang + 0.5));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawInfoBox(ctx, c, x, y, w, h, text, col, px) {
  ctx.save();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = mix(c.bgSurface, col, 0.14);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = alpha(col, 0.7);
  ctx.stroke();
  ctx.font = font(c, 800, px, true);
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = wrap(ctx, text, w - 12);
  const lh = px + 3;
  const sy = y + h / 2 - ((lines.length - 1) * lh) / 2;
  lines.forEach((ln, i) => ctx.fillText(ln, x + w / 2, sy + i * lh));
  ctx.restore();
}

function drawErrorCompare(ctx, c, x, y, w, h, claimed, truth, unit, anim, ghostK) {
  ctx.save();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = alpha(c.bgSurface, 0.94);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = c.bad;
  ctx.stroke();

  const pad = 8;
  const bw = w - pad * 2;
  const maxV = Math.max(claimed, truth, 1) * 1.1;
  const claimTxt = 'claimed ' + fmt(claimed);
  const realTxt = 'really ' + fmt(truth);

  ctx.font = font(c, 800, 15);
  const w1 = ctx.measureText(claimTxt).width;
  const w2 = ctx.measureText(realTxt).width;
  const sideBySide = w1 + w2 + 10 <= bw;

  if (sideBySide) {
    const barH = Math.max(12, Math.min(18, Math.floor((h - 34) / 2)));
    const y1 = y + 22;
    const y2 = y1 + barH + 8;

    ctx.fillStyle = c.bad;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(claimTxt, x + pad, y + 12);

    if (ghostK > 0.05) {
      ctx.fillStyle = c.label;
      ctx.textAlign = 'right';
      ctx.fillText(realTxt, x + w - pad, y + 12);
    }

    const cw = Math.max(6, (claimed / maxV) * bw * clamp01(anim));
    rr(ctx, x + pad, y1, cw, barH, 4);
    ctx.fillStyle = alpha(c.bad, 0.28);
    ctx.fill();
    hatch(ctx, darken(c.bad, 0.2), x + pad, y1, cw, barH, 6);
    rr(ctx, x + pad, y1, cw, barH, 4);
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.bad;
    ctx.stroke();

    if (ghostK > 0.05 && y2 + barH <= y + h - 4) {
      const tw = Math.max(6, (truth / maxV) * bw);
      ctx.save();
      ctx.globalAlpha *= ghostK;
      dashRect(ctx, c.label, x + pad, y2, tw, barH);
      ctx.restore();
    }
  } else {
    // Stacked layout for narrow cards so claimed & really never collide
    const barH = Math.max(10, Math.min(14, Math.floor((h - 46) / 2)));
    const y1 = y + 21;
    const lbl2Y = y1 + barH + 11;
    const y2 = lbl2Y + 9;

    ctx.fillStyle = c.bad;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(claimTxt, x + pad, y + 11);

    const cw = Math.max(6, (claimed / maxV) * bw * clamp01(anim));
    rr(ctx, x + pad, y1, cw, barH, 4);
    ctx.fillStyle = alpha(c.bad, 0.28);
    ctx.fill();
    hatch(ctx, darken(c.bad, 0.2), x + pad, y1, cw, barH, 6);
    rr(ctx, x + pad, y1, cw, barH, 4);
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.bad;
    ctx.stroke();

    if (ghostK > 0.05) {
      ctx.save();
      ctx.globalAlpha *= ghostK;
      ctx.fillStyle = c.label;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(realTxt, x + pad, lbl2Y);
      if (y2 + barH <= y + h - 3) {
        const tw = Math.max(6, (truth / maxV) * bw);
        dashRect(ctx, c.label, x + pad, y2, tw, barH);
      }
      ctx.restore();
    }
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
  const anyChg = !!(gh && (chg.a || chg.b || chg.x0 || chg.yT));

  if ((method && mstep === 's1') || (!method && solved === 1)) {
    if (!v.wrong) {
      return {
        activeVal: t.y0,
        refVal: t.y0,
        ghostVal: gh ? gh.t.y0 : null,
        ghostMuted: true,
        col: anyChg ? c.s5ink : c.s1,
        leftText: 'Image f(' + fmt(P.x0) + ') = ' + fmt(t.scaledX0) + ' + ' + fmt(P.b) + ' = ' + fmt(t.y0) + ' mV',
        leftShort: 'y0 = ' + fmt(t.y0) + ' mV',
        rightText: gh ? 'orig: ' + fmt(gh.t.y0) + ' mV' : 'forward image',
        rightCmp: anyChg,
      };
    }
    return {
      activeVal: cl.y0,
      refVal: t.y0,
      ghostVal: t.y0,
      col: c.bad,
      leftText: 'claimed y0 = ' + fmt(cl.y0) + ' mV',
      leftShort: 'y0 = ' + fmt(cl.y0) + ' mV',
      leftBad: true,
      rightText: 'really ' + fmt(t.y0) + ' mV',
      rightBad: true,
    };
  }

  if ((method && mstep === 's2') || (!method && solved === 2)) {
    if (!v.wrong) {
      return {
        activeVal: t.xt,
        refVal: t.xt,
        ghostVal: gh ? gh.t.xt : null,
        ghostMuted: true,
        col: anyChg ? c.s5ink : c.s2,
        leftText: 'Pre-image: (' + fmt(P.yT) + ' ' + MINUS + ' ' + fmt(P.b) + ') ' + DIV + ' ' + fmt(P.a) + ' = ' + fmt(t.xt) + ' mV',
        leftShort: 'xt = ' + fmt(t.xt) + ' mV',
        rightText: gh ? 'orig: ' + fmt(gh.t.xt) + ' mV' : 'f(' + fmt(t.xt) + ') = ' + fmt(P.yT),
        rightCmp: anyChg,
      };
    }
    return {
      activeVal: cl.xt,
      refVal: t.xt,
      ghostVal: t.xt,
      col: c.bad,
      leftText: 'claimed xt = ' + fmt(cl.xt) + ' mV',
      leftShort: 'xt = ' + fmt(cl.xt) + ' mV',
      leftBad: true,
      rightText: 'really ' + fmt(t.xt) + ' mV',
      rightBad: true,
    };
  }

  // s3 / end / what-if
  if (!v.wrong) {
    return {
      activeVal: t.ySum,
      refVal: t.ySum,
      ghostVal: gh ? gh.t.ySum : null,
      ghostMuted: true,
      col: anyChg ? c.s5ink : c.s3,
      leftText: 'f(' + fmt(t.xSum) + ') = ' + fmt(P.a) + TIMES + fmt(t.xSum) + ' + ' + fmt(P.b) + ' = ' + fmt(t.ySum) + ' mV',
      leftShort: 'f(sum) = ' + fmt(t.ySum) + ' mV',
      rightText: gh ? 'orig: ' + fmt(gh.t.ySum) + ' mV' : 'combined image',
      rightCmp: anyChg,
    };
  }
  return {
    activeVal: cl.ySum,
    refVal: t.ySum,
    ghostVal: t.ySum,
    col: c.bad,
    leftText: 'claimed f(sum) = ' + fmt(cl.ySum) + ' mV',
    leftShort: 'f(sum) = ' + fmt(cl.ySum) + ' mV',
    leftBad: true,
    rightText: 'really ' + fmt(t.ySum) + ' mV',
    rightBad: true,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if: y0 = ' + fmt(t.y0) + ' mV', 'cmp', 9);
    add('what if: xt = ' + fmt(t.xt) + ' mV', 'cmp', 9);
    add('what if: f(sum) = ' + fmt(t.ySum) + ' mV', 'cmp', 9);
  }

  switch (dr) {
    case 'evalForward':
      add('stage 1: ' + fmt(P.a) + ' ' + TIMES + ' ' + fmt(P.x0) + ' = ' + fmt(t.scaledX0), 's1');
      add('stage 2: ' + fmt(t.scaledX0) + ' + ' + fmt(P.b) + ' = ' + fmt(t.y0), 'muted');
      add('y0 = ' + fmt(t.y0) + ' mV', 'lawn', 3);
      break;
    case 'addBeforeMultiply':
      add('added first: ' + fmt(P.x0) + ' + ' + fmt(P.b) + ' = ' + fmt(P.x0 + P.b), 'bad');
      add('then ' + TIMES + ' ' + fmt(P.a) + ' = ' + fmt(cl.y0) + ' mV', 'bad');
      add('really ' + TIMES + fmt(P.a) + ' first: y0 = ' + fmt(t.y0) + ' mV', 'really', 2);
      break;
    case 'addCoeffAndInput':
      add('added ' + fmt(P.a) + ' + ' + fmt(P.x0) + ' + ' + fmt(P.b) + ' = ' + fmt(cl.y0), 'bad');
      add(fmt(P.a) + 'x means ' + fmt(P.a) + ' ' + TIMES + ' x, not +', 'bad');
      add('really y0 = ' + fmt(t.y0) + ' mV', 'really', 2);
      break;
    case 'solvePreimage':
      add('undo +' + fmt(P.b) + ': ' + fmt(P.yT) + ' ' + MINUS + ' ' + fmt(P.b) + ' = ' + fmt(t.diffYT), 'muted');
      add('undo ' + TIMES + fmt(P.a) + ': ' + fmt(t.diffYT) + ' ' + DIV + ' ' + fmt(P.a) + ' = ' + fmt(t.xt), 's2');
      add('xt = ' + fmt(t.xt) + ' mV', 'lawn', 3);
      break;
    case 'plugTargetAsInput':
      add('fed ' + fmt(P.yT) + ' in as x', 'bad');
      add(fmt(P.a) + TIMES + fmt(P.yT) + ' + ' + fmt(P.b) + ' = ' + fmt(cl.xt) + ' mV', 'bad');
      add('really reverse: xt = ' + fmt(t.xt) + ' mV', 'really', 2);
      break;
    case 'subtractBOnly':
      add(fmt(P.yT) + ' ' + MINUS + ' ' + fmt(P.b) + ' = ' + fmt(cl.xt) + ' mV', 'bad');
      add('still need to divide by ' + fmt(P.a), 'bad');
      add('really ' + fmt(t.diffYT) + DIV + fmt(P.a) + ' = ' + fmt(t.xt) + ' mV', 'really', 2);
      break;
    case 'evalCombinedInput':
      add('input: ' + fmt(P.x0) + ' + ' + fmt(t.xt) + ' = ' + fmt(t.xSum), 's1');
      add(fmt(P.a) + TIMES + fmt(t.xSum) + ' + ' + fmt(P.b) + ' = ' + fmt(t.ySum), 'muted');
      add('f(sum) = ' + fmt(t.ySum) + ' mV', 'lawn', 3);
      break;
    case 'addImagesDirectly':
      add('added outputs: ' + fmt(t.y0) + ' + ' + fmt(P.yT) + ' = ' + fmt(cl.ySum), 'bad');
      add('double-counted +' + fmt(P.b) + ' offset', 'bad');
      add('really f(' + fmt(t.xSum) + ') = ' + fmt(t.ySum) + ' mV', 'really', 2);
      break;
    case 'scaleCombinedOnly':
      add(fmt(P.a) + ' ' + TIMES + ' ' + fmt(t.xSum) + ' = ' + fmt(cl.ySum) + ' mV', 'bad');
      add('left out +' + fmt(P.b) + ' offset', 'bad');
      add('really ' + fmt(t.scaledSum) + ' + ' + fmt(P.b) + ' = ' + fmt(t.ySum) + ' mV', 'really', 2);
      break;
    default:
      break;
  }
  return out;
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
  const P = { ...FunctionMachineScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(FunctionMachineScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return FunctionMachineScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && FunctionMachineScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? FunctionMachineScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['evalForward', 'solvePreimage', 'evalCombinedInput'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && FunctionMachineScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: FunctionMachineScene.METHODS[cs.method].step };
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
