/**
 * ReboundPathSumScene - q-l03-p01, sports lab rubber ball drop test forming an infinite
 * geometric progression (GP) of rebound heights:
 *   Dropped from height H, each bounce reaches fraction r of the previous height, vs test benchmark target.
 *   s1  sum of all upward rebound heights U: upwardReboundSum (r*H / (1 - r)).
 *       Traps: divideByR (r*H / r = H) and startFromDropH (H / (1 - r)).
 *   s2  total up-and-down rebound distance R: doubleReboundDistance (2 * U).
 *       Traps: singleWayRebounds (U) and addFirstReboundOnly (U + r*H).
 *   s3  total distance T from release to rest: addInitialDrop (H + R).
 *       Traps: forgetInitialDrop (R) and doubleInitialDrop (2*H + R).
 * Hero: "Infinite rebound trajectory and distance meter" — setup shows the initial drop H and
 * shrinking schematic bounce arcs with mystery peaks (?); s1 highlights the upward rebound peaks
 * and stacks them into the infinite sum bar U; s2 highlights paired rise-and-fall arcs and doubles
 * U into twin Up + Down bars for R; s3 stacks Drop H + Rebounds R against the lab benchmark goal.
 * Colour map: --sim-series-1 initial drop H; --sim-series-2 upward rebounds U;
 * --sim-series-3 up-and-down rebounds R & total T; --sim-bad hatched error regions;
 * --sim-series-5-ink what-if changed world. Dashed outlines mark true / original world references.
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
  s1: 'upwardReboundSum',
  s2: 'doubleReboundDistance',
  s3: 'addInitialDrop',
  end: 'addInitialDrop',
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

export class ReboundPathSumScene extends SimScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'An infinite rebound trajectory diagram on graph paper showing a rubber ball dropped onto a floor and bouncing repeatedly to shrinking heights. In setup, only the initial drop and unknown shrinking bounce arcs are shown. Active steps highlight the upward rebound heights summing to an infinite limit, pair the rising and falling halves of every bounce to double the rebound travel, and stack the initial drop with the total rebound travel against a lab benchmark. On the right, a working card lists the chosen method with numbered badges. When a method differs from the truth, hatched error regions and dashed outlines marked really show the true distance beside it. A bottom comparison strip checks the active result against the true or benchmark distance. A what-if choice redraws the active world in purple with the original world shown as dashed outlines.';

  static METHODS = {
    divideByR: { step: 's1' },
    upwardReboundSum: { step: 's1' },
    startFromDropH: { step: 's1' },
    singleWayRebounds: { step: 's2' },
    addFirstReboundOnly: { step: 's2' },
    doubleReboundDistance: { step: 's2' },
    addInitialDrop: { step: 's3' },
    forgetInitialDrop: { step: 's3' },
    doubleInitialDrop: { step: 's3' },
  };

  static PARAMS = { H: 40, r: 0.6, target: 150 };

  static UNITS = {
    h1: 'm',
    oneMinusR: 'none',
    upward: 'm',
    rebound: 'm',
    total: 'm',
    gap: 'm',
  };

  static LABELS = {
    h1: 'first rebound height h_1',
    oneMinusR: 'denominator 1 - r',
    upward: 'upward rebound sum U',
    rebound: 'total rebound distance R',
    total: 'total distance T',
    gap: 'margin vs benchmark',
  };

  /**
   * Pure. No method: true upward rebound sum U, up-and-down rebound distance R, and total travel T.
   * method: what that method claims.
   * from: { upward, rebound } supports error-carried-forward (ECF) across parts (a) -> (b) -> (c).
   */
  static outcome(params = {}) {
    const pObj = { ...ReboundPathSumScene.PARAMS, ...(params || {}) };
    const method = typeof pObj.method === 'string' ? pObj.method : null;
    const from = isObj(pObj.from) ? pObj.from : {};
    const num = (k) => {
      const v = Number(pObj[k]);
      if (!Number.isFinite(v)) throw new Error('rebound-path outcome: param ' + k + ' is not a number');
      return v;
    };
    const H = num('H'), r = num('r'), target = num('target');
    if (!(H > 0) || !(r > 0) || !(r < 1) || !(target > 0)) {
      throw new Error('rebound-path outcome: invalid rebound parameters');
    }
    if (method && !ReboundPathSumScene.METHODS[method]) {
      throw new Error('rebound-path outcome: unknown method ' + method);
    }
    const fin = (k) => (
      from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k]))
        ? Number(from[k])
        : null
    );

    const tr = {};
    tr.one = 1;
    tr.two = 2;
    tr.twoH = 2 * H;
    tr.h1 = r * H;
    tr.h2 = r * tr.h1;
    tr.h3 = r * tr.h2;
    tr.oneMinusR = 1 - r;

    const trueUpward = tr.h1 / tr.oneMinusR;
    const fUp = fin('upward');
    tr.upward = fUp != null ? fUp : trueUpward;

    const trueRebound = 2 * tr.upward;
    const fReb = fin('rebound');
    tr.rebound = fReb != null ? fReb : trueRebound;

    tr.total = H + tr.rebound;
    tr.gap = tr.total - target;
    tr.absGap = Math.abs(tr.gap);

    const c = { ...tr };
    if (method === 'divideByR') {
      c.upward = tr.h1 / r;
    } else if (method === 'startFromDropH') {
      c.upward = H / tr.oneMinusR;
    } else if (method === 'singleWayRebounds') {
      c.rebound = tr.upward;
    } else if (method === 'addFirstReboundOnly') {
      c.rebound = tr.upward + tr.h1;
    } else if (method === 'forgetInitialDrop') {
      c.total = tr.rebound;
    } else if (method === 'doubleInitialDrop') {
      c.total = 2 * H + tr.rebound;
    }

    const out = {};
    for (const key of Object.keys(c)) out[key] = r9(c[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._rpView = buildView(null);
    this._rpT = this._rpView.dur;
    this._rpKey = null;
    this._rpSent = true;
    this._rpLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._rpView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._rpT = play ? 0 : v.dur;
    this._rpKey = stateKey(state || {});
    this._rpSent = false;
    if (!play) this._rpSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._rpView && this._rpT < this._rpView.dur; }

  heroPoint() {
    const l = this._rpLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 220, y: 210 };
  }

  update(d) {
    if (!this._rpView || this._rpT >= this._rpView.dur) return;
    this._rpT = Math.min(this._rpView.dur, this._rpT + d);
    if (this._rpT >= this._rpView.dur) this._rpSettle();
  }

  _rpSettle() {
    if (this._rpSent || this._rpKey == null) return;
    this._rpSent = true;
    emitState(this, this._rpKey);
  }

  _rpLayout(v) {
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
    const v = this._rpView;
    const u = v.dur > 0 ? Math.min(1, this._rpT / v.dur) : 1;
    const Ly = this._rpLayout(v);
    this._rpLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._rpBoard(ctx, c, v, Ly, u);
    this._rpColumn(ctx, c, v, Ly, u);
    this._rpStrip(ctx, c, v, Ly, u);
  }

  /** Hero board: top legend chips + graph-paper rebound trajectory mat. */
  _rpBoard(ctx, c, v, Ly, u) {
    const { P, ghost: gh, changed: chg } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const anim = playing ? easeOut(clamp01((u - 0.10) / 0.55)) : 1;
    const ghostK = v.wrong ? (playing ? outBack(clamp01((u - 0.58) / 0.25)) : 1) : 1;

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    const legItems = [
      { text: 'H=' + fmt(P.H) + 'm', col: chg.H ? c.s5ink : c.s1 },
      { text: 'r=' + fmt(P.r), col: chg.r ? c.s5ink : c.s2 },
      { text: 'goal ' + fmt(P.target) + 'm', col: c.s3 },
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
    const pt = this._rpPlot(ctx, c, v, Ly, plotBox, anim, ghostK);
    Ly.heroX = pt.heroX;
    Ly.heroY = pt.heroY;
  }

  /** Step-specific bouncing-ball infinite GP visual. */
  _rpPlot(ctx, c, v, Ly, box, anim, ghostK) {
    const { ghost: gh, changed: chg } = v;
    const isSetup = !v.method && v.solved === 0;
    const isS1 = (v.method && v.mstep === 's1') || (!v.method && v.shown === 's1');
    const isS2 = (v.method && v.mstep === 's2') || (!v.method && v.shown === 's2');

    const anyChg = !!(gh && (chg.H || chg.r));
    const s1Col = (gh && chg.H) ? c.s5ink : c.s1;
    const s2Col = anyChg ? c.s5ink : c.s2;
    const s3Col = anyChg ? c.s5ink : c.s3;

    if (isSetup) {
      return this._rpSetupTrajectory(ctx, c, v, box);
    }
    if (isS1) {
      return this._rpUpwardView(ctx, c, v, box, anim, ghostK, s1Col, s2Col);
    }
    if (isS2) {
      return this._rpReboundPairView(ctx, c, v, box, anim, ghostK, s2Col, s3Col);
    }
    return this._rpTotalStackView(ctx, c, v, box, anim, ghostK, s1Col, s2Col, s3Col);
  }

  /** Setup state: Initial drop H + unknown shrinking bounce arcs (?) — zero answer leaks. */
  _rpSetupTrajectory(ctx, c, v, box) {
    const { P } = v;
    const tickPx = 15;
    const padT = 26;
    const yMax = niceCeil(P.H * 1.15);
    const yTicks = makeTicks(0, yMax, 4);

    ctx.save();
    ctx.font = font(c, 700, tickPx);
    let maxTickW = 24;
    for (const yv of yTicks) maxTickW = Math.max(maxTickW, ctx.measureText(fmtTick(yv)).width);
    ctx.restore();

    const cx0 = box.x + Math.ceil(maxTickW) + 12;
    const cx1 = box.x + box.w - 14;
    const cy0 = box.y + padT;
    const cy1 = box.y + box.h - 28;
    const pw = Math.max(80, cx1 - cx0);
    const ph = Math.max(70, cy1 - cy0);
    const sy = (val) => cy1 - (Math.max(0, Math.min(yMax, val)) / yMax) * ph;

    // Grid & height axis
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
    ctx.font = font(c, 800, tickPx);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.fillText('height (m)', cx0 + 2, box.y + 11);
    ctx.restore();

    // Initial drop line at xDrop
    const xDrop = cx0 + pw * 0.14;
    const yDrop = sy(P.H);
    drawDropArrow(ctx, c, xDrop, yDrop, cy1, c.s1);
    drawBall(ctx, c, xDrop, yDrop, 8, c.s1);

    // 3 schematic rebound arcs with mystery peak labels (?)
    const arcW = [pw * 0.27, pw * 0.20, pw * 0.14];
    let ax = xDrop;
    const peaks = [];
    for (let i = 0; i < 3; i++) {
      const h = P.H * Math.pow(P.r, i + 1);
      const peakY = sy(h);
      const w = arcW[i];
      drawBounceArc(ctx, c, ax, cy1, ax + w, peakY, c.s2, c.s3, { dashed: i === 2, alpha: i === 2 ? 0.6 : 0.9 });
      peaks.push({ x: ax + w / 2, y: peakY });
      ax += w;
    }

    // Trailing dots for infinite bounces
    ctx.save();
    ctx.font = font(c, 800, 16);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('...', Math.min(cx1 - 24, ax + 6), cy1 - 12);
    ctx.restore();

    // Floor label
    axisLabel(ctx, c, 'court floor (0 m)', (cx0 + cx1) / 2, cy1 + 14, c.labelMuted);

    // Solid-backed pills drawn LAST (zero answer leaks: only given H and '?' for rebounds)
    barTopTag(ctx, c, 'H=' + fmt(P.H) + 'm', xDrop + 34, Math.max(cy0 + 12, yDrop + 4), c.s1, box);
    barTopTag(ctx, c, TIMES_TIGHT + fmt(P.r) + ' \u2192 ?', peaks[0].x, Math.max(cy0 + 12, peaks[0].y - 16), c.s2, box);
    barTopTag(ctx, c, '?', peaks[1].x, Math.max(cy0 + 12, peaks[1].y - 14), c.s2, box);

    return { heroX: peaks[0].x, heroY: peaks[0].y };
  }

  /** Step 1: Highlight upward rebound peaks + infinite sum bar U = h1 / (1 - r). */
  _rpUpwardView(ctx, c, v, box, anim, ghostK, s1Col, s2Col) {
    const { P, truth: t, claim: cl, draw: dr, wrong, ghost: gh } = v;
    const narrowCard = box.w < 350;
    const titleY = box.y + 13;
    ctx.save();
    ctx.font = font(c, 800, 15);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const title = narrowCard
      ? 'Upward peaks: h1/(1-r)'
      : 'Sum all upward rebound peaks: U = h1 / (1 - r)';
    ctx.fillText(title, box.x + 8, titleY);
    ctx.restore();

    // Upper zone: bounce arcs highlighting ONLY the rising (upward) halves
    const arcTop = box.y + 34;
    const floorY = box.y + 150;
    const arcH = floorY - arcTop;
    const xStart = box.x + 26;
    const availW = box.w - 44;
    const sy = (val) => floorY - (Math.max(0, val) / Math.max(P.H, 1)) * arcH;

    // Floor line
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(box.x + 10, floorY);
    ctx.lineTo(box.x + box.w - 10, floorY);
    ctx.stroke();
    ctx.restore();

    // Muted initial drop (or hatched red if startFromDropH mistakenly included H)
    if (wrong && dr === 'startFromDropH') {
      drawDropArrow(ctx, c, xStart, sy(P.H), floorY, c.bad);
      drawBall(ctx, c, xStart, sy(P.H), 6, c.bad);
    } else {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = alpha(s1Col, 0.55);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(xStart, sy(P.H));
      ctx.lineTo(xStart, floorY);
      ctx.stroke();
      ctx.restore();
    }

    // 4 shrinking rebound arcs: bold upward half, muted downward half
    const widths = [availW * 0.34, availW * 0.24, availW * 0.17, availW * 0.11];
    let ax = xStart;
    const peakPts = [];
    for (let i = 0; i < 4; i++) {
      const h = P.H * Math.pow(P.r, i + 1);
      const py = sy(h);
      const w = widths[i];
      drawBounceArc(ctx, c, ax, floorY, ax + w, py, wrong ? c.bad : s2Col, alpha(c.labelMuted, 0.28), { upBold: true });
      // Vertical upward arrow at peak center
      const mx = ax + w / 2;
      if (i < 2) {
        drawUpArrow(ctx, c, mx, floorY - 3, py + 4, wrong ? c.bad : s2Col, anim);
      }
      peakPts.push({ x: mx, y: py, h });
      ax += w;
    }

    // Lower zone: horizontal sum bar for U
    const barY = floorY + 26;
    const barH = 32;
    const barX = box.x + 12;
    const barW = box.w - 24;
    const maxV = Math.max(t.upward, wrong ? cl.upward : 0, gh ? gh.t.upward : 0, 1) * 1.15;
    const wOf = (val) => Math.max(8, (Math.max(0, val) / maxV) * barW);

    ctx.save();
    rr(ctx, barX, barY, barW, barH, 8);
    ctx.fillStyle = alpha(c.bgSurface, 0.75);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.45);
    ctx.stroke();
    ctx.restore();

    if (!wrong) {
      drawBar(ctx, c, barX, barY, wOf(t.upward * anim), barH, s2Col);
      // Subtle dividers showing h1, h2, h3 inside U
      const s1W = wOf(t.h1 * anim);
      const s2W = wOf((t.h1 + t.h2) * anim);
      ctx.save();
      ctx.strokeStyle = alpha(inkOn(c, s2Col), 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(barX + s1W, barY + 2); ctx.lineTo(barX + s1W, barY + barH - 4);
      ctx.moveTo(barX + s2W, barY + 2); ctx.lineTo(barX + s2W, barY + barH - 4);
      ctx.stroke();
      ctx.restore();
      if (gh) dashRect(ctx, c.labelMuted, barX, barY - 3, wOf(gh.t.upward), barH + 6);
    } else {
      drawBar(ctx, c, barX, barY, wOf(cl.upward * anim), barH, c.bad, { hatched: true });
      if (ghostK > 0.05) {
        ctx.save();
        ctx.globalAlpha *= ghostK;
        dashRect(ctx, c.label, barX, barY - 3, wOf(t.upward), barH + 6);
        ctx.restore();
      }
    }

    // Solid-backed pills drawn LAST (clamped inside box)
    barTopTag(ctx, c, 'h1=' + fmt(t.h1) + 'm', peakPts[0].x, Math.max(arcTop + 4, peakPts[0].y - 14), wrong ? c.bad : s2Col, box);
    if (peakPts[1].y < floorY - 20) {
      barTopTag(ctx, c, fmt(t.h2) + 'm', peakPts[1].x, Math.max(arcTop + 4, peakPts[1].y - 14), s2Col, box);
    }
    const pillTxt = !wrong
      ? 'U = ' + fmt(t.h1) + DIV + fmt(t.oneMinusR) + ' = ' + fmt(t.upward) + 'm'
      : 'claimed ' + fmt(cl.upward) + 'm (really ' + fmt(t.upward) + 'm)';
    barTopTag(ctx, c, pillTxt, barX + barW / 2, barY + barH + 22, wrong ? c.bad : s2Col, box);

    return { heroX: peakPts[0].x, heroY: peakPts[0].y };
  }

  /** Step 2: Paired up-and-down rebound arcs + twin Up & Down bars forming R = 2U. */
  _rpReboundPairView(ctx, c, v, box, anim, ghostK, s2Col, s3Col) {
    const { P, truth: t, claim: cl, draw: dr, wrong, ghost: gh } = v;
    const narrowCard = box.w < 350;
    const titleY = box.y + 13;
    ctx.save();
    ctx.font = font(c, 800, 15);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const title = narrowCard
      ? 'Each bounce: up + down'
      : 'Every bounce goes up AND down: R = 2U';
    ctx.fillText(title, box.x + 8, titleY);
    ctx.restore();

    // Upper zone: paired up + down arcs
    const arcTop = box.y + 34;
    const floorY = box.y + 116;
    const arcH = floorY - arcTop;
    const xStart = box.x + 18;
    const availW = box.w - 36;
    const sy = (val) => floorY - (Math.max(0, val) / Math.max(t.h1 * 1.15, 1)) * arcH;

    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(box.x + 10, floorY);
    ctx.lineTo(box.x + box.w - 10, floorY);
    ctx.stroke();
    ctx.restore();

    const widths = [availW * 0.42, availW * 0.28, availW * 0.18];
    let ax = xStart;
    const peakPts = [];
    for (let i = 0; i < 3; i++) {
      const h = t.h1 * Math.pow(P.r, i);
      const py = sy(h);
      const w = widths[i];
      const downCol = !wrong
        ? s3Col
        : (dr === 'singleWayRebounds'
          ? alpha(c.bad, 0.35)
          : (i === 0 ? c.bad : alpha(c.bad, 0.28)));
      drawBounceArc(ctx, c, ax, floorY, ax + w, py, s2Col, downCol, { upBold: true, downBold: !wrong || (dr === 'addFirstReboundOnly' && i === 0) });
      peakPts.push({ x: ax + w / 2, y: py });
      ax += w;
    }

    // Lower zone: Twin rows (Up = U, Down = U)
    const lblW = narrowCard ? 46 : 54;
    const bx = box.x + lblW + 8;
    const bw = Math.max(90, box.w - lblW - 18);
    const barH = 26;
    const row1Y = floorY + 20;
    const row2Y = row1Y + barH + 12;

    const maxU = Math.max(t.upward, gh ? gh.t.upward : 0, 1) * 1.12;
    const wOf = (val) => Math.max(8, (Math.max(0, val) / maxU) * bw);

    ctx.save();
    ctx.font = font(c, 800, 15, true);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = s2Col;
    ctx.fillText('Up', bx - 8, row1Y + barH / 2);
    ctx.fillStyle = wrong ? c.bad : s3Col;
    ctx.fillText('Down', bx - 8, row2Y + barH / 2);
    ctx.restore();

    // Row 1: Upward sum U (always present)
    drawBar(ctx, c, bx, row1Y, wOf(t.upward), barH, s2Col);
    if (gh) dashRect(ctx, c.labelMuted, bx, row1Y - 2, wOf(gh.t.upward), barH + 4);

    // Row 2: Downward sum (true U, or trap error)
    const fullW = wOf(t.upward);
    if (!wrong) {
      drawBar(ctx, c, bx, row2Y, fullW * anim, barH, s3Col);
      if (gh) dashRect(ctx, c.labelMuted, bx, row2Y - 2, wOf(gh.t.upward), barH + 4);
    } else if (dr === 'singleWayRebounds') {
      // Missing downward bar shown as hatched red warning track + dashed true outline
      drawBar(ctx, c, bx, row2Y, Math.max(12, fullW * 0.14), barH, c.bad, { hatched: true });
      if (ghostK > 0.05) {
        ctx.save();
        ctx.globalAlpha *= ghostK;
        dashRect(ctx, c.label, bx, row2Y - 2, fullW, barH + 4);
        ctx.restore();
      }
    } else {
      // addFirstReboundOnly: only h1 filled in hatched red, rest missing inside dashed true outline
      drawBar(ctx, c, bx, row2Y, wOf(t.h1 * anim), barH, c.bad, { hatched: true });
      if (ghostK > 0.05) {
        ctx.save();
        ctx.globalAlpha *= ghostK;
        dashRect(ctx, c.label, bx, row2Y - 2, fullW, barH + 4);
        ctx.restore();
      }
    }

    // Solid-backed pills drawn LAST
    barTopTag(ctx, c, 'up + down', peakPts[0].x, Math.max(arcTop + 4, peakPts[0].y - 12), wrong ? c.bad : s3Col, box);
    const pillTxt = !wrong
      ? 'R = 2' + TIMES_TIGHT + fmt(t.upward) + ' = ' + fmt(t.rebound) + 'm'
      : 'claimed ' + fmt(cl.rebound) + 'm (really ' + fmt(t.rebound) + 'm)';
    barTopTag(ctx, c, pillTxt, box.x + box.w / 2, row2Y + barH + 22, wrong ? c.bad : s3Col, box);

    return { heroX: bx + fullW / 2, heroY: row2Y + barH / 2 };
  }

  /** Step 3 / end / what-if: Stacked Drop H + Rebounds R = Total T vs benchmark goal. */
  _rpTotalStackView(ctx, c, v, box, anim, ghostK, s1Col, s2Col, s3Col) {
    const { P, truth: t, claim: cl, draw: dr, wrong, ghost: gh } = v;
    const narrowCard = box.w < 350;
    const titleY = box.y + 13;
    ctx.save();
    ctx.font = font(c, 800, 15);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const title = narrowCard
      ? 'Total T = Drop H + R'
      : 'Total travel T = Drop H + Rebounds R';
    ctx.fillText(title, box.x + 8, titleY);
    ctx.restore();

    const barX = box.x + 12;
    const barW = box.w - 24;
    const maxVal = Math.max(t.total, P.target, wrong ? cl.total : 0, gh ? gh.t.total : 0, 100) * 1.15;
    const pxW = (val) => Math.max(6, (Math.max(0, val) / maxVal) * barW);

    // Upper band: Stacked components [Drop H] + [Rebounds R]
    const stackY = box.y + 44;
    const stackH = 44;
    const hW = pxW(P.H);
    const rW = pxW(t.rebound);

    ctx.save();
    ctx.font = font(c, 700, 15);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    const fullPartsLbl = 'Path parts: drop H (' + fmt(P.H) + 'm) + rebounds R (' + fmt(t.rebound) + 'm)';
    const shortPartsLbl = 'Parts: H (' + fmt(P.H) + 'm) + R (' + fmt(t.rebound) + 'm)';
    const partsLbl = (narrowCard || ctx.measureText(fullPartsLbl).width > barW - 4) ? shortPartsLbl : fullPartsLbl;
    ctx.fillText(partsLbl, barX, stackY - 4);
    ctx.restore();

    if (!wrong) {
      drawBar(ctx, c, barX, stackY, hW, stackH, s1Col);
      drawBar(ctx, c, barX + hW + 2, stackY, Math.max(6, rW * anim - 2), stackH, s3Col);
      if (gh) {
        dashRect(ctx, c.labelMuted, barX, stackY - 3, pxW(gh.t.total), stackH + 6);
      }
      if (hW >= 40) {
        ctx.save();
        ctx.font = font(c, 800, 15, true);
        const hTxt = 'H';
        const hwTxt = ctx.measureText(hTxt).width + 8;
        const hCx = barX + hW / 2;
        const hCy = stackY + stackH / 2;
        if (gh) {
          rr(ctx, hCx - hwTxt / 2, hCy - 10, hwTxt, 20, 5);
          ctx.fillStyle = s1Col;
          ctx.fill();
        }
        ctx.fillStyle = inkOn(c, s1Col);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(hTxt, hCx, hCy);
        ctx.restore();
      }
      if (rW >= 54) {
        ctx.save();
        ctx.font = font(c, 800, 15, true);
        const rTxt = 'R=' + fmt(t.rebound);
        const rwTxt = ctx.measureText(rTxt).width + 10;
        const rCx = barX + hW + 2 + rW / 2;
        const rCy = stackY + stackH / 2;
        if (gh) {
          rr(ctx, rCx - rwTxt / 2, rCy - 10, rwTxt, 20, 5);
          ctx.fillStyle = s3Col;
          ctx.fill();
        }
        ctx.fillStyle = inkOn(c, s3Col);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(rTxt, rCx, rCy);
        ctx.restore();
      }
    } else if (dr === 'forgetInitialDrop') {
      // Missing H gap hatched red on left, R bar on right, dashed outline for full H + R
      drawBar(ctx, c, barX, stackY, hW, stackH, c.bad, { hatched: true });
      drawBar(ctx, c, barX + hW + 2, stackY, Math.max(6, rW - 2), stackH, s3Col);
      if (ghostK > 0.05) {
        ctx.save();
        ctx.globalAlpha *= ghostK;
        dashRect(ctx, c.label, barX - 2, stackY - 3, hW + rW + 4, stackH + 6);
        ctx.restore();
      }
    } else {
      // doubleInitialDrop: H + R + extra hatched H overshoot
      drawBar(ctx, c, barX, stackY, hW, stackH, s1Col);
      drawBar(ctx, c, barX + hW + 2, stackY, Math.max(6, rW - 2), stackH, s3Col);
      drawBar(ctx, c, barX + hW + rW + 2, stackY, Math.max(6, hW * anim - 2), stackH, c.bad, { hatched: true });
      if (ghostK > 0.05) {
        ctx.save();
        ctx.globalAlpha *= ghostK;
        dashRect(ctx, c.label, barX - 2, stackY - 3, hW + rW + 4, stackH + 6);
        ctx.restore();
      }
    }

    // Lower band: Total T vs lab benchmark bar with goalpost pin
    const compY = stackY + stackH + 40;
    const compH = 34;

    ctx.save();
    ctx.font = font(c, 700, 15);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('Total T vs lab benchmark (' + fmt(P.target) + 'm)', barX, compY - 4);
    ctx.restore();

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

    // Lab benchmark goalpost pin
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

    // Solid-backed pill drawn LAST (clamped strictly inside box)
    const statusTxt = t.gap >= 0
      ? '+' + fmt(t.absGap) + 'm over goal'
      : fmt(t.absGap) + 'm short';
    const tagTxt = !wrong
      ? 'T=' + fmt(t.total) + 'm (' + statusTxt + ')'
      : 'claimed ' + fmt(cl.total) + 'm (really ' + fmt(t.total) + 'm)';
    barTopTag(ctx, c, tagTxt, barX + barW / 2, compY + compH + 24, wrong ? c.bad : s3Col, box);

    return { heroX: barX + (hW + rW) / 2, heroY: stackY + stackH / 2 };
  }

  /** Working card (right): rimmed notebook sheet with numbered 3D badges. */
  _rpColumn(ctx, c, v, Ly, u) {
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
  _rpStrip(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    if (!v.method && v.solved === 0) {
      const gap = 10;
      const tileW = Math.floor((S.w - gap * 2) / 3);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Drop height', val: fmt(P.H) + ' m', col: c.s1 },
        { title: 'Rebound ratio', val: 'r = ' + fmt(P.r), col: c.s2 },
        { title: 'Test benchmark', val: fmt(P.target) + ' m', col: c.s3 },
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

function drawBall(ctx, c, x, y, rad, col) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 2, rad, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = darken(col, 0.35);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - rad * 0.28, y - rad * 0.28, rad * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = alpha(lighten(col, 0.65), 0.8);
  ctx.fill();
  ctx.restore();
}

function drawDropArrow(ctx, c, x, yTop, yBot, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, yTop + 8);
  ctx.lineTo(x, yBot - 6);
  ctx.stroke();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x, yBot - 2);
  ctx.lineTo(x - 5, yBot - 11);
  ctx.lineTo(x + 5, yBot - 11);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawUpArrow(ctx, c, x, yBot, yTop, col, a) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, yBot);
  ctx.lineTo(x, yTop + 6);
  ctx.stroke();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x, yTop);
  ctx.lineTo(x - 4.5, yTop + 9);
  ctx.lineTo(x + 4.5, yTop + 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBounceArc(ctx, c, x0, floorY, x1, peakY, upCol, downCol, opt = {}) {
  const xm = (x0 + x1) / 2;
  const ctrlY = peakY - (floorY - peakY) * 0.12;
  ctx.save();
  if (opt.alpha != null) ctx.globalAlpha *= opt.alpha;
  if (opt.dashed) ctx.setLineDash([5, 4]);
  // Rising half (x0 -> xm)
  ctx.strokeStyle = upCol;
  ctx.lineWidth = opt.upBold ? 3.5 : 2.5;
  ctx.beginPath();
  ctx.moveTo(x0, floorY);
  ctx.quadraticCurveTo(x0 + (xm - x0) * 0.35, ctrlY, xm, peakY);
  ctx.stroke();
  // Falling half (xm -> x1)
  ctx.strokeStyle = downCol;
  ctx.lineWidth = opt.downBold ? 3.5 : 2.5;
  ctx.beginPath();
  ctx.moveTo(xm, peakY);
  ctx.quadraticCurveTo(x1 - (x1 - xm) * 0.35, ctrlY, x1, floorY);
  ctx.stroke();
  // Peak dot
  ctx.setLineDash([]);
  ctx.fillStyle = upCol;
  ctx.beginPath();
  ctx.arc(xm, peakY, 4, 0, Math.PI * 2);
  ctx.fill();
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

function barTopTag(ctx, c, text, x, y, col, clampBox) {
  ctx.save();
  ctx.font = font(c, 800, 15, true);
  const w = ctx.measureText(text).width + 10;
  const h = 22;
  let cx = x;
  if (clampBox) {
    const minX = clampBox.x + w / 2 + 4;
    const maxX = clampBox.x + clampBox.w - w / 2 - 4;
    if (minX <= maxX) cx = Math.max(minX, Math.min(maxX, cx));
  }
  rr(ctx, cx - w / 2, y - h / 2, w, h, 6);
  ctx.fillStyle = alpha(c.bgSurface, 0.94);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = alpha(col, 0.85);
  ctx.stroke();
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + 0.5);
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
  const anyChg = !!(gh && (chg.H || chg.r));

  if ((method && mstep === 's1') || (!method && solved === 1)) {
    if (!v.wrong) {
      return {
        activeVal: t.upward,
        refVal: t.upward,
        ghostVal: gh ? gh.t.upward : null,
        ghostMuted: true,
        col: anyChg ? c.s5ink : c.s2,
        leftText: 'Upward U = ' + fmt(t.h1) + DIV + fmt(t.oneMinusR) + ' = ' + fmt(t.upward) + ' m',
        leftShort: 'U = ' + fmt(t.upward) + ' m',
        rightText: '1' + MINUS.trim() + 'r = ' + fmt(t.oneMinusR),
        rightCmp: anyChg,
      };
    }
    return {
      activeVal: cl.upward,
      refVal: t.upward,
      ghostVal: t.upward,
      col: c.bad,
      leftText: 'claimed U = ' + fmt(cl.upward) + ' m',
      leftShort: 'U = ' + fmt(cl.upward) + ' m',
      leftBad: true,
      rightText: 'really ' + fmt(t.upward) + ' m',
      rightBad: true,
    };
  }

  if ((method && mstep === 's2') || (!method && solved === 2)) {
    if (!v.wrong) {
      return {
        activeVal: t.rebound,
        refVal: t.rebound,
        ghostVal: gh ? gh.t.rebound : null,
        ghostMuted: true,
        col: anyChg ? c.s5ink : c.s3,
        leftText: 'Rebounds R = 2' + TIMES + fmt(t.upward) + ' = ' + fmt(t.rebound) + ' m',
        leftShort: 'R = ' + fmt(t.rebound) + ' m',
        rightText: 'up + down',
        rightCmp: anyChg,
      };
    }
    return {
      activeVal: cl.rebound,
      refVal: t.rebound,
      ghostVal: t.rebound,
      col: c.bad,
      leftText: 'claimed R = ' + fmt(cl.rebound) + ' m',
      leftShort: 'R = ' + fmt(cl.rebound) + ' m',
      leftBad: true,
      rightText: 'really ' + fmt(t.rebound) + ' m',
      rightBad: true,
    };
  }

  // s3 / end / what-if
  if (!v.wrong) {
    const goalTag = t.gap >= 0
      ? 'goal ' + fmt(P.target) + 'm (+' + fmt(t.absGap) + 'm)'
      : 'goal ' + fmt(P.target) + 'm (' + MINUS.trim() + fmt(t.absGap) + 'm)';
    return {
      activeVal: t.total,
      refVal: P.target,
      ghostVal: gh ? gh.t.total : null,
      ghostMuted: true,
      col: anyChg ? c.s5ink : c.s3,
      leftText: 'Total T = ' + fmt(P.H) + ' + ' + fmt(t.rebound) + ' = ' + fmt(t.total) + ' m',
      leftShort: 'T = ' + fmt(t.total) + ' m',
      rightText: gh ? 'orig: ' + fmt(gh.t.total) + 'm' : goalTag,
      rightCmp: anyChg,
    };
  }
  return {
    activeVal: cl.total,
    refVal: t.total,
    ghostVal: t.total,
    col: c.bad,
    leftText: 'claimed T = ' + fmt(cl.total) + ' m',
    leftShort: 'T = ' + fmt(cl.total) + ' m',
    leftBad: true,
    rightText: 'really ' + fmt(t.total) + ' m',
    rightBad: true,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if: U = ' + fmt(t.upward) + ' m', 'cmp', 9);
    add('what if: R = ' + fmt(t.rebound) + ' m', 'cmp', 9);
    add('what if: T = ' + fmt(t.total) + ' m', 'cmp', 9);
  }

  switch (dr) {
    case 'upwardReboundSum':
      add('h1 = ' + fmt(P.r) + TIMES + fmt(P.H) + ' = ' + fmt(t.h1) + ' m', 'muted');
      add('1' + MINUS + fmt(P.r) + ' = ' + fmt(t.oneMinusR), 's2');
      add('U = ' + fmt(t.h1) + DIV + fmt(t.oneMinusR) + ' = ' + fmt(t.upward) + ' m', 'lawn', 3);
      break;
    case 'divideByR':
      add(fmt(t.h1) + DIV + fmt(P.r) + ' = ' + fmt(cl.upward) + ' m', 'bad');
      add('divided by r, not (1-r)', 'bad');
      add('really ' + fmt(t.h1) + DIV + fmt(t.oneMinusR) + ' = ' + fmt(t.upward) + ' m', 'really', 2);
      break;
    case 'startFromDropH':
      add(fmt(P.H) + DIV + fmt(t.oneMinusR) + ' = ' + fmt(cl.upward) + ' m', 'bad');
      add('H is a drop, not a rebound', 'bad');
      add('really start at h1=' + fmt(t.h1) + ': ' + fmt(t.upward) + ' m', 'really', 2);
      break;
    case 'doubleReboundDistance':
      add('upward sum U = ' + fmt(t.upward) + ' m', 'muted');
      add('each bounce falls back down', 's2');
      add('R = 2' + TIMES + fmt(t.upward) + ' = ' + fmt(t.rebound) + ' m', 'lawn', 3);
      break;
    case 'singleWayRebounds':
      add('kept U = ' + fmt(cl.rebound) + ' m', 'bad');
      add('missed all downward falls', 'bad');
      add('really 2' + TIMES + fmt(t.upward) + ' = ' + fmt(t.rebound) + ' m', 'really', 2);
      break;
    case 'addFirstReboundOnly':
      add(fmt(t.upward) + ' + ' + fmt(t.h1) + ' = ' + fmt(cl.rebound) + ' m', 'bad');
      add('later bounces also fall down', 'bad');
      add('really 2' + TIMES + fmt(t.upward) + ' = ' + fmt(t.rebound) + ' m', 'really', 2);
      break;
    case 'addInitialDrop':
      add('initial drop H = ' + fmt(P.H) + ' m', 's1');
      add('rebounds R = ' + fmt(t.rebound) + ' m', 's2');
      add('T = ' + fmt(P.H) + ' + ' + fmt(t.rebound) + ' = ' + fmt(t.total) + ' m', 'lawn', 3);
      break;
    case 'forgetInitialDrop':
      add('reported R = ' + fmt(cl.total) + ' m', 'bad');
      add('omitted initial drop H=' + fmt(P.H), 'bad');
      add('really ' + fmt(P.H) + ' + ' + fmt(t.rebound) + ' = ' + fmt(t.total) + ' m', 'really', 2);
      break;
    case 'doubleInitialDrop':
      add('2' + TIMES + fmt(P.H) + ' + ' + fmt(t.rebound) + ' = ' + fmt(cl.total) + ' m', 'bad');
      add('ball drops once, not twice', 'bad');
      add('really ' + fmt(P.H) + ' + ' + fmt(t.rebound) + ' = ' + fmt(t.total) + ' m', 'really', 2);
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
  const P = { ...ReboundPathSumScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(ReboundPathSumScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return ReboundPathSumScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && ReboundPathSumScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? ReboundPathSumScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['upwardReboundSum', 'doubleReboundDistance', 'addInitialDrop'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && ReboundPathSumScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: ReboundPathSumScene.METHODS[cs.method].step };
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
