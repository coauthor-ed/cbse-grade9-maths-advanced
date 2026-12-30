/**
 * RichterSeismographScene - q-l02-p01, seismograph amplitude on the base-10 Richter scale.
 * A seismic station records a baseline tremor of magnitude m1 with ground-wave amplitude a1 mm,
 * and a mainshock of magnitude m2 (each +1 step multiplies wave amplitude by 10):
 *   (a) Richter step gap: delta = m2 - m1
 *   (b) Amplitude multiplier: mult = 10^delta
 *   (c) Mainshock wave amplitude: amp2 = a1 * mult
 * Driven by decision-problem@1 via applyState({ params, upTo, run, compare, play }).
 * Hero: "seismograph deck". A rimmed graph-paper seismograph drum holds:
 *   - Top lane: Richter log-step ruler with integer ticks, 3D pins at M1 and M2, and animated x10 jump arches.
 *     Trap ratioOfMagnitudes draws a short --sim-bad division span beside dashed "really dM steps";
 *     trap sumMagnitudes overshoots past M2 in --sim-bad.
 *   - Middle lanes: dual seismograph paper-drum wave traces (Tremor M1 in --sim-series-1, Mainshock M2 in
 *     --sim-series-3 or mystery dashed trace in setup). On s2 traps (linearTenTimesDelta, justDeltaSteps),
 *     a hatched --sim-bad linear bar sits beside the dashed exponential true bar with solid-backed pills.
 *   - Working (right): rimmed notebook card with numbered 3D badges ("really" row outlined dashed).
 *   - Bottom strip: setup shows 3 summary tiles; active steps show a rimmed power-of-10 ladder / scale bar
 *     comparing claimed vs true (or what-if vs given dashed outline).
 * Colour map: --sim-series-1 baseline tremor (M1, A1); --sim-series-2 Richter step hops (dM);
 * --sim-series-3 mainshock (M2, true k, true A2); --sim-bad traps (hatched linear bars, tilted tags);
 * --sim-series-5-ink what-if changed numbers. True / given references are dashed outlines in --sim-label.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, pill, chipSize, rr, font, alpha, inkOn,
  darken, lighten, mix, outBack, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { stateKey, emitState } from 'simulations/base/SceneWorlds.js';

const TIMES = ' ' + String.fromCharCode(215) + ' ';
const MINUS = ' ' + String.fromCharCode(8722) + ' ';
const DIV = ' ' + String.fromCharCode(247) + ' ';
const ARROW = ' ' + String.fromCharCode(8594) + ' ';
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = { s1: 'subMagnitudes', s2: 'powerOfTen', s3: 'multiplyBaseAmp', end: 'multiplyBaseAmp' };
const RIGHT_SET = new Set(['subMagnitudes', 'powerOfTen', 'multiplyBaseAmp']);

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

function fmt(x) {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 100) / 100;
  if (Object.is(r, -0)) return '0';
  return String(r);
}

function fmtCompact(x) {
  if (x == null) return '?';
  const n = Number(x);
  if (!Number.isFinite(n)) return '?';
  const a = Math.abs(n);
  if (a >= 1e6) return (Math.round((n / 1e6) * 100) / 100) + 'M';
  if (a >= 1e4) return (Math.round((n / 1e3) * 100) / 100) + 'k';
  return fmt(n);
}

export class RichterSeismographScene extends SimScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A seismograph deck on graph paper with a Richter scale ruler along the top and two wavy seismograph trace lanes below for a baseline tremor and a larger mainshock. Animated jump arches step along the ruler between the two magnitudes. On the right, a working card lists the chosen method step by step. When a method differs from the truth, hatched bars, tilted tags, and dashed ghost outlines marked really show the true multiplier and amplitude beside it. A scale strip at the bottom tracks the steps and amplitude growth. A what-if choice redraws the deck in the what-if colour with the original given world shown as dashed outlines.';

  static METHODS = {
    ratioOfMagnitudes: { step: 's1' },
    sumMagnitudes: { step: 's1' },
    subMagnitudes: { step: 's1' },
    linearTenTimesDelta: { step: 's2' },
    powerOfTen: { step: 's2' },
    justDeltaSteps: { step: 's2' },
    multiplyBaseAmp: { step: 's3' },
    addFactorToAmp: { step: 's3' },
    linearScaleAmp: { step: 's3' },
  };

  static PARAMS = { m1: 3, m2: 6, a1: 2, base: 10 };

  static UNITS = {
    delta: 'steps',
    linMult: 'times',
    mult: 'times',
    amp2: 'mm',
  };

  static LABELS = {
    delta: 'Richter steps',
    linMult: '10 x steps',
    mult: 'amplitude multiplier',
    amp2: 'mainshock amplitude',
  };

  /**
   * Pure. No method: true Richter steps, multiplier, and mainshock amplitude.
   * method: what that method claims. from: { delta, mult } supports ECF.
   */
  static outcome(params = {}) {
    const p = { ...RichterSeismographScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const n = (k) => {
      const v = Number(p[k]);
      if (!Number.isFinite(v)) throw new Error('richter outcome: param ' + k + ' is not a number');
      return v;
    };
    const m1 = n('m1'), m2 = n('m2'), a1 = n('a1'), base = n('base');
    if (!(m1 > 0) || !(m2 > m1) || !(a1 > 0) || !(base > 1)) {
      throw new Error('richter outcome: require 0 < m1 < m2, a1 > 0, base > 1');
    }
    if (method && !RichterSeismographScene.METHODS[method]) {
      throw new Error('richter outcome: unknown method ' + method);
    }
    const fin = (k) => (from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k])) ? Number(from[k]) : null);

    const t = {};
    const fd = fin('delta');
    t.delta = fd != null ? fd : (m2 - m1);
    t.linMult = base * t.delta;
    const fm = fin('mult');
    t.mult = fm != null ? fm : Math.pow(base, t.delta);
    t.amp2 = a1 * t.mult;

    const c = { ...t };
    if (method === 'ratioOfMagnitudes') {
      c.delta = m2 / m1;
    } else if (method === 'sumMagnitudes') {
      c.delta = m1 + m2;
    } else if (method === 'linearTenTimesDelta') {
      c.mult = base * t.delta;
    } else if (method === 'justDeltaSteps') {
      c.mult = t.delta;
    } else if (method === 'addFactorToAmp') {
      c.amp2 = a1 + t.mult;
    } else if (method === 'linearScaleAmp') {
      c.amp2 = a1 * (base * t.delta);
    }

    const out = {};
    for (const key of Object.keys(c)) out[key] = r9(c[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._rsView = buildView(null);
    this._rsT = this._rsView.dur;
    this._rsKey = null;
    this._rsSent = true;
    this._rsLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._rsView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._rsT = play ? 0 : v.dur;
    this._rsKey = stateKey(state || {});
    this._rsSent = false;
    if (!play) this._rsSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._rsView && this._rsT < this._rsView.dur; }

  heroPoint() {
    const l = this._rsLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 240, y: 260 };
  }

  update(d) {
    if (!this._rsView || this._rsT >= this._rsView.dur) return;
    this._rsT = Math.min(this._rsView.dur, this._rsT + d);
    if (this._rsT >= this._rsView.dur) this._rsSettle();
  }

  _rsSettle() {
    if (this._rsSent || this._rsKey == null) return;
    this._rsSent = true;
    emitState(this, this._rsKey);
  }

  _rsLayout(v) {
    const shownW = this._canvas?.clientWidth || 680;
    const narrow = !!this.portrait || shownW < 460;
    const need = Math.ceil((13.2 * 680) / Math.max(200, shownW));
    const hasCol = pillsFor(v).length > 0;
    if (narrow) {
      const px = Math.min(24, Math.max(22, need));
      return {
        narrow, px, hasCol,
        board: { x: 12, y: 12, w: hasCol ? 364 : 656, h: 386 },
        col: { x: 386, y: 12, w: 282, h: 386 },
        strip: { x: 12, y: 408, w: 656, h: 98 },
      };
    }
    const px = Math.min(20, Math.max(16, need));
    return {
      narrow, px, hasCol,
      board: { x: 16, y: 14, w: hasCol ? 412 : 648, h: 384 },
      col: { x: 438, y: 14, w: 226, h: 384 },
      strip: { x: 16, y: 410, w: 648, h: 96 },
    };
  }

  draw(ctx, c) {
    const v = this._rsView;
    const u = v.dur > 0 ? Math.min(1, this._rsT / v.dur) : 1;
    const Ly = this._rsLayout(v);
    this._rsLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._rsBoard(ctx, c, v, Ly, u);
    this._rsColumn(ctx, c, v, Ly, u);
    this._rsStrip(ctx, c, v, Ly, u);
  }

  /** Hero: Seismograph paper drum + Richter log-step ruler + dual wave / comparison lanes. */
  _rsBoard(ctx, c, v, Ly, u) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const popAt = (at) => (playing ? outBack(clamp01((u - at) / 0.24)) : 1);
    const chg = v.changed || {};
    const gh = v.ghost;

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    // Top legend chips
    const legSize = Ly.narrow ? Math.max(15, size - 5) : size;
    const ch = chipSize(ctx, c, 'M1 = 3', legSize).h;
    const legItems = [
      { text: 'M1 = ' + fmt(P.m1), col: chg.m1 ? c.s5ink : c.s1 },
      { text: 'M2 = ' + fmt(P.m2), col: chg.m2 ? c.s5ink : c.s3 },
      { text: 'A1 = ' + fmt(P.a1) + ' mm', col: chg.a1 ? c.s5ink : c.s1 },
    ];
    if (gh) legItems.push({ text: Ly.narrow ? 'orig' : 'orig (dashed)', col: c.labelMuted, outline: true });

    let hx = B.x + 12, hy = B.y + 10 + ch / 2;
    const legRows = [];
    for (const it of legItems) {
      const w = chipSize(ctx, c, it.text, legSize).w;
      if (hx > B.x + 12 && hx + w > B.x + B.w - 12) { hx = B.x + 12; hy += ch + 6; }
      legRows.push({ ...it, x: hx, y: hy });
      hx += w + 8;
    }
    for (const it of legRows) {
      if (it.outline) outlineChip(ctx, c, it.text, it.x, it.y, legSize, it.col);
      else pill(ctx, c, it.text, it.x, it.y, { bg: it.col, size: legSize, align: 'left' });
    }

    // Graph-paper seismograph drum mat
    const matX = B.x + 10, matW = B.w - 20;
    const matY = hy + ch / 2 + 8;
    const matH = B.y + B.h - 10 - matY;

    ctx.save();
    rr(ctx, matX, matY, matW, matH, 12);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = alpha(c.stroke, 0.2);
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

    // Split mat into Upper Richter Ruler card + Lower Seismograph Traces / Comparison card
    const pad = 7;
    const innerX = matX + pad, innerW = matW - pad * 2;
    const rulerH = Math.round((matH - pad * 3) * 0.44);
    const rulerY = matY + pad;
    const traceY = rulerY + rulerH + pad;
    const traceH = matY + matH - pad - traceY;

    // --- ZONE A: RICHTER LOG-STEP RULER ---
    this._drawRichterRuler(ctx, c, {
      x: innerX, y: rulerY, w: innerW, h: rulerH, size,
      v, u, playing, popAt, chg, gh, narrow: Ly.narrow,
    });

    // --- ZONE B: SEISMOGRAPH WAVE TRACES / MULTIPLIER COMPARISON ---
    const heroPos = this._drawSeismoLanes(ctx, c, {
      x: innerX, y: traceY, w: innerW, h: traceH, size,
      v, u, playing, popAt, chg, gh, narrow: Ly.narrow,
    });
    Ly.heroX = heroPos.x;
    Ly.heroY = heroPos.y;
  }

  _drawRichterRuler(ctx, c, o) {
    const { x, y, w, h, size, v, u, playing, popAt, chg, gh, narrow } = o;
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const isSetup = !v.method && solved === 0;

    // Rimmed tray
    rr(ctx, x, y + 3, w, h - 3, 10);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.42);
    ctx.fill();
    rr(ctx, x, y, w, h - 2, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.stroke();

    // Header label with guaranteed vertical clearance below
    const hdrSize = narrow ? Math.max(14, size - 6) : Math.max(14, size - 2);
    const titleY = y + 6;
    const titleBottom = titleY + hdrSize + 6;
    ctx.font = font(c, 800, hdrSize);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(narrow ? 'Richter ruler (+1 = x10)' : 'Richter ruler (each +1 = x10)', x + 10, titleY);

    // Dynamic tick bounds: include M1, M2, ghost M1/M2, and overshoot if sumMagnitudes
    let minTick = Math.min(1, Math.floor(P.m1), gh ? Math.floor(gh.P.m1) : 9);
    let maxTick = Math.max(7, Math.ceil(P.m2), gh ? Math.ceil(gh.P.m2) : 0);
    if (dr === 'sumMagnitudes') maxTick = Math.max(maxTick, Math.ceil(cl.delta));
    if (maxTick - minTick > 9) minTick = Math.max(1, Math.min(P.m1, gh ? gh.P.m1 : P.m1));

    const rx0 = x + 22, rx1 = x + w - 22;
    const rw = Math.max(40, rx1 - rx0);
    const tickSize = narrow ? Math.max(13, size - 7) : Math.max(13, size - 3);
    const railY = y + h - Math.max(22, tickSize + 10);
    const posOf = (val) => rx0 + ((val - minTick) / Math.max(1, maxTick - minTick)) * rw;

    // Ruler rail
    rr(ctx, rx0 - 6, railY - 4, rw + 12, 8, 4);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.75);
    ctx.stroke();

    // Tick marks & numbers
    ctx.font = font(c, 700, tickSize, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let m = minTick; m <= maxTick; m++) {
      const tx = posOf(m);
      ctx.strokeStyle = alpha(c.stroke, 0.85);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx, railY - 6);
      ctx.lineTo(tx, railY + 6);
      ctx.stroke();
      ctx.fillStyle = (m === P.m1 || m === P.m2) ? c.label : c.labelMuted;
      ctx.fillText(String(m), tx, railY + 8);
    }

    // Ghost markers in What-If
    if (gh) {
      if (chg.m1) drawPin(ctx, c, posOf(gh.P.m1), railY, c.labelMuted, { ghost: true });
      if (chg.m2) drawPin(ctx, c, posOf(gh.P.m2), railY, c.labelMuted, { ghost: true });
    }

    // Active M1 and M2 pins
    const x1 = posOf(P.m1), x2 = posOf(P.m2);
    drawPin(ctx, c, x1, railY, chg.m1 ? c.s5ink : c.s1, {});
    drawPin(ctx, c, x2, railY, chg.m2 ? c.s5ink : c.s3, {});

    if (isSetup) return;

    // Animated jump arches between M1 and M2 (or trap overlays), strictly below titleBottom
    const hopSpan = Math.max(1, Math.round(t.delta));
    const pillSz = narrow ? Math.max(13, size - 7) : Math.max(13, size - 3);
    const hopProgress = playing ? clamp01((u - 0.1) / 0.55) : 1;

    if (dr === 'ratioOfMagnitudes') {
      const xBad = posOf(P.m1 + cl.delta);
      const txt = 'M2' + DIV + 'M1 = ' + fmt(cl.delta);
      const pm = chipSize(ctx, c, txt, pillSz);
      const pillCY = Math.max(titleBottom + pm.h / 2 + 2, railY - pm.h / 2 - 18);
      const pillCX = Math.max(x + pm.w / 2 + 8, Math.min(x + w - pm.w / 2 - 8, (x1 + xBad) / 2));
      const archH = Math.max(10, Math.min(26, railY - 8 - (pillCY + pm.h / 2) + 8));
      drawArch(ctx, x1, xBad, railY - 7, archH, c.bad, 3, false);
      if (popAt(0.55) > 0.05) {
        drawArch(ctx, x1, x2, railY - 7, archH + 6, c.label, 2, true);
      }
      pill(ctx, c, txt, pillCX, pillCY, { bg: c.bad, size: pillSz, align: 'center' });
      return;
    }

    if (dr === 'sumMagnitudes') {
      const xBad = posOf(Math.min(maxTick, cl.delta));
      const txt = 'M1 + M2 = ' + fmt(cl.delta);
      const pm = chipSize(ctx, c, txt, pillSz);
      const pillCY = Math.max(titleBottom + pm.h / 2 + 2, railY - pm.h / 2 - 18);
      const pillCX = Math.max(x + pm.w / 2 + 8, Math.min(x + w - pm.w / 2 - 8, (x1 + xBad) / 2));
      const archH = Math.max(10, Math.min(26, railY - 8 - (pillCY + pm.h / 2) + 8));
      drawArch(ctx, x1, xBad, railY - 7, archH, c.bad, 3, false);
      if (popAt(0.55) > 0.05) {
        drawArch(ctx, x1, x2, railY - 7, Math.max(8, archH * 0.65), c.label, 2, true);
      }
      pill(ctx, c, txt, pillCX, pillCY, { bg: c.bad, size: pillSz, align: 'center' });
      return;
    }

    // Normal or s2/s3 step arches from M1 to M2
    const showX10 = dr !== 'subMagnitudes';
    const isAddTrap = dr === 'linearTenTimesDelta' || dr === 'linearScaleAmp';
    const isFlatTrap = dr === 'justDeltaSteps';
    const archCol = (isAddTrap || isFlatTrap) ? c.bad : (chg.m1 || chg.m2 ? c.s5ink : c.s2);
    const lblSize = narrow ? Math.max(12, size - 8) : Math.max(12, size - 4);
    const maxArchH = Math.max(10, Math.min(34, railY - 8 - (titleBottom + lblSize + 5)));

    for (let i = 0; i < hopSpan; i++) {
      const k = clamp01(hopProgress * hopSpan - i);
      if (k <= 0.02) continue;
      const ax0 = posOf(P.m1 + i);
      const ax1 = posOf(P.m1 + i + 1);
      const ah = Math.min(maxArchH, Math.max(10, (ax1 - ax0) * 0.44));
      drawArch(ctx, ax0, ax0 + (ax1 - ax0) * easeOut(k), railY - 7, ah, archCol, 2.8, false);
      if (k > 0.65) {
        const lbl = !showX10 ? '+1' : (isAddTrap ? '+10' : (isFlatTrap ? '+1' : 'x10'));
        const midX = (ax0 + ax1) / 2;
        const lblY = Math.max(titleBottom + lblSize + 2, railY - 7 - ah - 4);
        ctx.font = font(c, 800, lblSize, true);
        ctx.fillStyle = archCol;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(lbl, midX, lblY);
      }
    }
  }

  _drawSeismoLanes(ctx, c, o) {
    const { x, y, w, h, size, v, u, playing, popAt, chg, gh, narrow } = o;
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const isSetup = !v.method && solved === 0;
    const ghostK = v.wrong ? popAt(0.58) : 1;

    // Rimmed tray
    rr(ctx, x, y + 3, w, h - 3, 10);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.42);
    ctx.fill();
    rr(ctx, x, y, w, h - 2, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.stroke();

    const tagSize = narrow ? Math.max(14, size - 6) : Math.max(14, size - 1);
    const ghostSize = Math.max(12, tagSize - 2);
    const laneLblSize = narrow ? Math.max(12, size - 8) : Math.max(13, size - 3);
    const tagRightX = x + w - 10;

    // On Step 2 (multiplier step), show side-by-side exponential vs linear/claimed multiplier bars!
    if (v.mstep === 's2' || (!v.method && v.shown === 's2')) {
      return this._drawMultiplierBars(ctx, c, {
        x, y, w, h, size: tagSize, P, t, cl, dr, wrong: v.wrong, playing, u, popAt, ghostK, chg, gh, narrow,
      });
    }

    // Dual seismograph wave trace lanes (Setup, Step 1, Step 3, End, What-If)
    const isS1 = v.mstep === 's1' || (!v.method && v.shown === 's1');
    const ampChanged = !!(gh && Math.abs(t.amp2 - gh.t.amp2) > 1e-6);
    const hasSecondTag = (isS1 && v.wrong) || (!isSetup && !isS1 && (v.wrong || ampChanged));
    const gap = 6;
    const availH = h - 16 - gap;
    const lane1H = hasSecondTag ? Math.floor(availH * 0.42) : Math.floor(availH / 2);
    const lane2H = availH - lane1H;
    const l1Y = y + 7;
    const l2Y = l1Y + lane1H + gap;

    // Lane 1: Baseline tremor M1
    const tag1Txt = fmt(P.a1) + ' mm';
    const tag1M = measureTag(ctx, c, tag1Txt, tagSize);
    const wave1X = x + 10;
    const wave1W = Math.max(46, w - 28 - tag1M.w);
    drawWaveLane(ctx, c, {
      x: wave1X, y: l1Y, w: wave1W, h: lane1H,
      label: 'Tremor M' + fmt(P.m1),
      col: chg.a1 || chg.m1 ? c.s5ink : c.s1,
      ampRatio: 0.28,
      cycles: 4,
      size: laneLblSize,
    });
    drawTag(ctx, c, tagRightX, l1Y + lane1H / 2, tag1Txt, chg.a1 ? c.s5ink : c.s1, tagSize, {});

    // Lane 2: Mainshock M2
    if (isSetup || isS1) {
      const mTxt = isS1
        ? (v.wrong ? 'dM = ' + fmt(cl.delta) : 'dM = ' + fmt(t.delta) + (narrow ? '' : ' steps'))
        : '? mm';
      const gTxt = (isS1 && v.wrong) ? ('really ' + fmt(t.delta)) : null;
      const mCol = isS1 ? (v.wrong ? c.bad : c.s2) : c.bgSurface;
      const mM = measureTag(ctx, c, mTxt, tagSize);
      const gM = gTxt ? measureTag(ctx, c, gTxt, ghostSize) : { w: 0, h: 0 };
      const maxTW = Math.max(mM.w, gM.w);
      const wave2W = Math.max(46, w - 28 - maxTW);
      drawWaveLane(ctx, c, {
        x: wave1X, y: l2Y, w: wave2W, h: lane2H,
        label: 'Mainshock M' + fmt(P.m2),
        col: c.s3,
        ampRatio: 0.82,
        cycles: 6,
        mystery: true,
        size: laneLblSize,
      });
      const topCY = (isS1 && v.wrong)
        ? Math.max(l2Y + mM.h / 2 + 2, l2Y + lane2H * 0.28)
        : l2Y + lane2H / 2;
      const ht = drawTag(ctx, c, tagRightX, topCY, mTxt, mCol, tagSize, {
        mystery: !isS1,
        tilt: (isS1 && v.wrong) ? -0.06 * Math.min(1, popAt(0.35)) : 0,
        scale: isS1 ? popAt(0.35) : 1,
      });
      if (gTxt && ghostK > 0.05) {
        const botCY = Math.min(y + h - 8 - gM.h / 2, l2Y + lane2H - gM.h / 2 - 2);
        drawTag(ctx, c, tagRightX, Math.max(topCY + (mM.h + gM.h) / 2 + 3, botCY), gTxt, c.bgSurface, ghostSize, {
          ghost: true, scale: ghostK,
        });
      }
      return { x: ht.cx, y: ht.cy };
    }

    // Step 3 / End / What-If: Mainshock wave trace + claimed vs true tag
    const val = v.wrong ? cl.amp2 : t.amp2;
    const mainTxt = fmtCompact(val) + ' mm';
    const gTxt = v.wrong
      ? ('really ' + fmtCompact(t.amp2) + ' mm')
      : (gh && ampChanged ? ('was ' + fmtCompact(gh.t.amp2) + ' mm') : null);
    const mainCol = v.wrong ? c.bad : (ampChanged ? c.s5ink : c.s3);
    const mainM = measureTag(ctx, c, mainTxt, tagSize);
    const gM = gTxt ? measureTag(ctx, c, gTxt, ghostSize) : { w: 0, h: 0 };
    const maxTW = Math.max(mainM.w, gM.w);
    const wave2W = Math.max(46, w - 28 - maxTW);
    const waveAmp = v.wrong
      ? (dr === 'linearScaleAmp' ? 0.36 : 0.56)
      : 0.86;

    drawWaveLane(ctx, c, {
      x: wave1X, y: l2Y, w: wave2W, h: lane2H,
      label: 'Mainshock M' + fmt(P.m2),
      col: mainCol,
      ampRatio: waveAmp,
      cycles: 7,
      hatched: v.wrong,
      ghostAmp: v.wrong ? 0.86 : 0,
      size: laneLblSize,
    });

    const tagCY = gTxt
      ? Math.max(l2Y + mainM.h / 2 + 2, l2Y + lane2H * 0.28)
      : l2Y + lane2H / 2;
    const ht = drawTag(ctx, c, tagRightX, tagCY, mainTxt, mainCol, tagSize, {
      tilt: v.wrong ? -0.06 * Math.min(1, popAt(0.4)) : 0,
      scale: popAt(0.35),
    });

    if (gTxt && (!v.wrong || ghostK > 0.05)) {
      const botCY = Math.min(y + h - 8 - gM.h / 2, l2Y + lane2H - gM.h / 2 - 2);
      drawTag(ctx, c, tagRightX, Math.max(tagCY + (mainM.h + gM.h) / 2 + 3, botCY), gTxt, c.bgSurface, ghostSize, {
        ghost: true, scale: v.wrong ? ghostK : 1,
      });
    }
    return { x: ht.cx, y: ht.cy };
  }

  /** Step 2 comparison pane: exponential true bar vs hatched --sim-bad linear/step trap bar. */
  _drawMultiplierBars(ctx, c, o) {
    const { x, y, w, h, size, P, t, cl, dr, wrong, playing, u, popAt, ghostK, chg, gh, narrow } = o;
    const grow = playing ? easeOut(clamp01((u - 0.22) / 0.48)) : 1;

    const hdrSize = narrow ? Math.max(13, size - 2) : Math.max(13, size - 2);
    const pillSz = narrow ? Math.max(13, size - 2) : Math.max(13, size - 2);
    ctx.font = font(c, 800, hdrSize);
    ctx.fillStyle = wrong ? c.bad : c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const title = wrong
      ? (dr === 'linearTenTimesDelta' ? 'Linear 10 x dM vs 10^dM' : 'Steps dM vs true 10^dM')
      : ('Amplitude multiplier: 10^' + fmt(t.delta));
    ctx.fillText(title, x + 10, y + 7);

    const bx = x + 12, bw = w - 24;
    const barTop = y + hdrSize + 18;
    const barAreaH = Math.max(40, y + h - 12 - barTop);

    if (!wrong) {
      // Single bold emerald bar for 10^delta + pill
      const bh = Math.min(38, barAreaH * 0.56);
      const by = barTop + (barAreaH - bh) / 2;
      const multChg = !!(gh && Math.abs(t.mult - gh.t.mult) > 1e-6);
      const col = multChg ? c.s5ink : c.s3;
      const fillW = Math.max(24, bw * grow);

      // Track
      rr(ctx, bx, by, bw, bh, 8);
      ctx.fillStyle = c.raised;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = alpha(c.stroke, 0.7);
      ctx.stroke();

      // Bar
      rr(ctx, bx, by + 2, fillW, bh, 8);
      ctx.fillStyle = darken(col, 0.35);
      ctx.fill();
      rr(ctx, bx, by, fillW, bh - 2, 8);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = darken(col, 0.35);
      ctx.stroke();

      const lbl = 'k = x' + fmtCompact(t.mult);
      pill(ctx, c, lbl, bx + bw / 2, by + bh / 2, { bg: col, size: pillSz, align: 'center' });
      return { x: bx + bw / 2, y: by + bh / 2 };
    }

    // Trap view: Top bar = hatched --sim-bad claimed bar; Bottom bar = dashed exponential true bar
    const bh = Math.min(30, Math.floor((barAreaH - 10) / 2));
    const yBad = barTop;
    const yTrue = barTop + bh + 10;
    const ratio = clamp01(Math.log10(Math.max(1.5, cl.mult)) / Math.max(1, Math.log10(Math.max(10, t.mult))));
    const badW = Math.max(56, bw * Math.min(0.62, Math.max(0.18, ratio * 0.65)) * grow);

    // Hatched --sim-bad claimed bar
    rr(ctx, bx, yBad, badW, bh, 7);
    ctx.fillStyle = mix(c.bgSurface, c.bad, 0.25);
    ctx.fill();
    hatch(ctx, darken(c.bad, 0.15), bx, yBad, badW, bh, 8);
    rr(ctx, bx, yBad, badW, bh, 7);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = c.bad;
    ctx.stroke();

    // Solid-backed pill clamped strictly inside boxRight - 8
    const badTxt = 'claimed: x' + fmtCompact(cl.mult);
    const badPm = chipSize(ctx, c, badTxt, pillSz);
    const badPillCX = Math.min(x + w - 8 - badPm.w / 2, Math.max(bx + badPm.w / 2, bx + bw - badPm.w / 2 - 2));
    pill(ctx, c, badTxt, badPillCX, yBad + bh / 2, {
      bg: c.bad, size: pillSz, align: 'center',
    });

    // Dashed exponential true bar
    if (ghostK > 0.05) {
      ctx.save();
      ctx.globalAlpha *= ghostK;
      rr(ctx, bx, yTrue, bw, bh, 7);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.setLineDash([7, 4]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.label;
      ctx.stroke();
      ctx.setLineDash([]);
      pill(ctx, c, 'really: x' + fmtCompact(t.mult), bx + bw / 2, yTrue + bh / 2, {
        bg: c.s3, size: pillSz, align: 'center',
      });
      ctx.restore();
    }

    return { x: bx + badW, y: yBad + bh / 2 };
  }

  /** Working: rimmed notebook card with numbered 3D badges ("really" row outlined dashed). */
  _rsColumn(ctx, c, v, Ly, u) {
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
      const a = playing ? clamp01((u - (0.18 + (0.58 * i) / n)) / 0.14) : 1;
      if (it.k !== 'really') num += 1;
      if (a > 0) workLine(ctx, c, it, num, x + 8, y, cw - 16, textX, size, lineH, bub, a);
      y += it.h + gap;
    });
  }

  /** Bottom strip: setup shows 3 rimmed summary tiles; active steps show a rimmed power-of-10 ladder strip. */
  _rsStrip(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P, truth: t, claim: cl, ghost: gh, changed: chg } = v;

    // Setup: 3 rimmed summary tiles (no answer leaks)
    if (!v.method && v.solved === 0) {
      const gap = 10;
      const tileW = Math.floor((S.w - gap * 2) / 3);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Tremor M' + fmt(P.m1), val: fmt(P.a1) + ' mm', col: c.s1, mystery: false },
        { title: 'Each +1 step', val: 'x10 wave', col: c.s2, mystery: false },
        { title: 'Mainshock M' + fmt(P.m2), val: '? mm', col: c.stroke, mystery: true },
      ];
      cards.forEach((cd, i) => {
        const cx0 = S.x + i * (tileW + gap);
        if (cd.mystery) {
          ctx.save();
          rr(ctx, cx0, S.y + 2, tileW, tileH, 14);
          ctx.fillStyle = c.bgSurface;
          ctx.fill();
          ctx.setLineDash([7, 5]);
          ctx.lineWidth = 2;
          ctx.strokeStyle = c.stroke;
          ctx.stroke();
          ctx.restore();
        } else {
          sheet(ctx, c, cx0, S.y, tileW, tileH, 14, mix(c.bgSurface, cd.col, 0.14));
        }
        ctx.font = font(c, 700, Math.max(14, size - 2));
        ctx.fillStyle = c.labelMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cd.title, cx0 + tileW / 2, S.y + tileH * 0.33);
        ctx.font = font(c, 800, size, true);
        ctx.fillStyle = cd.mystery ? c.labelMuted : c.label;
        ctx.fillText(cd.val, cx0 + tileW / 2, S.y + tileH * 0.72);
      });
      return;
    }

    // Active step / solved / what-if: Rimmed Log-Step Progression Strip
    sheet(ctx, c, S.x, S.y, S.w, S.h - 6, 14, c.bgSurface);

    const hy = S.y + 8 + size * 0.5;
    ctx.font = font(c, 800, Math.max(14, size - 1));
    ctx.textBaseline = 'middle';

    let leftTxt = 'M' + fmt(P.m1) + ARROW + 'M' + fmt(P.m2) + ' (' + fmt(t.delta) + ' steps)';
    let rightTxt = 'A2 = ' + fmtCompact(t.amp2) + ' mm';
    let rightCol = (gh && Math.abs(t.amp2 - gh.t.amp2) > 1e-6) ? c.s5ink : c.s3;
    let leftBad = false;

    if (v.mstep === 's1' || (!v.method && v.shown === 's1')) {
      leftTxt = v.wrong
        ? 'claimed: ' + fmt(cl.delta) + ' steps'
        : 'M' + fmt(P.m2) + MINUS + 'M' + fmt(P.m1) + ' = ' + fmt(t.delta) + ' steps';
      leftBad = v.wrong;
      rightTxt = v.wrong ? 'really ' + fmt(t.delta) + ' steps' : 'dM = ' + fmt(t.delta);
      rightCol = v.wrong ? c.label : c.s2;
    } else if (v.mstep === 's2' || (!v.method && v.shown === 's2')) {
      leftTxt = v.wrong
        ? 'claimed: x' + fmtCompact(cl.mult)
        : '10^' + fmt(t.delta) + ' = x' + fmtCompact(t.mult);
      leftBad = v.wrong;
      rightTxt = v.wrong ? 'really x' + fmtCompact(t.mult) : 'k = x' + fmtCompact(t.mult);
      rightCol = v.wrong ? c.label : c.s3;
    } else if (v.wrong) {
      leftTxt = 'claimed: ' + fmtCompact(cl.amp2) + ' mm';
      leftBad = true;
      rightTxt = 'really ' + fmtCompact(t.amp2) + ' mm';
      rightCol = c.label;
    } else if (gh) {
      rightTxt = 'A2 = ' + fmtCompact(t.amp2) + ' mm (was ' + fmtCompact(gh.t.amp2) + ')';
    }

    ctx.fillStyle = leftBad ? c.bad : c.label;
    ctx.textAlign = 'left';
    ctx.fillText(leftTxt, S.x + 14, hy);
    ctx.fillStyle = rightCol;
    ctx.textAlign = 'right';
    ctx.fillText(rightTxt, S.x + S.w - 14, hy);

    // Step-by-step power-of-10 milestone pills along the bottom track
    const nSteps = Math.max(1, Math.min(7, Math.round(t.delta)));
    const bx = S.x + 14, bw = S.w - 28;
    const by = S.y + 44, bh = 32;
    const segW = Math.floor((bw - (nSteps) * 6) / (nSteps + 1));
    const playing = v.dur > 0 && u < 1;
    const prog = playing ? easeOut(clamp01((u - 0.25) / 0.55)) : 1;

    for (let i = 0; i <= nSteps; i++) {
      const sx = bx + i * (segW + 6);
      const active = i / Math.max(1, nSteps) <= prog + 0.01;
      const isLast = i === nSteps;
      const col = i === 0
        ? (chg.a1 || chg.m1 ? c.s5ink : c.s1)
        : (isLast ? (v.wrong ? c.bad : (gh ? c.s5ink : c.s3)) : c.s2);

      rr(ctx, sx, by, segW, bh, 8);
      ctx.fillStyle = active ? mix(c.bgSurface, col, 0.22) : c.raised;
      ctx.fill();
      ctx.lineWidth = isLast ? 2.5 : 2;
      ctx.strokeStyle = active ? col : alpha(c.stroke, 0.6);
      ctx.stroke();

      const showAmp = v.mstep === 's3' || (!v.method && v.solved >= 3);
      const val = showAmp ? (P.a1 * Math.pow(10, i)) : Math.pow(10, i);
      const labelTxt = (v.mstep === 's1' || (!v.method && v.shown === 's1'))
        ? ('M' + fmt(P.m1 + i))
        : (showAmp ? (fmtCompact(val) + ' mm') : ('x' + fmtCompact(val)));

      ctx.font = font(c, 800, Math.max(12, Math.min(16, size - 2)), true);
      ctx.fillStyle = active ? c.label : c.labelMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelTxt, sx + segW / 2, by + bh / 2 + 1);
    }
  }
}

/** Rimmed sheet / card: solid cushion lip below, flat body, darker rim, top-left highlight. */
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
  ctx.strokeStyle = alpha(lighten(fill, 0.6), 0.75);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x + r + 2, y + r + 2, Math.max(2, r - 4), Math.PI * 1.05, Math.PI * 1.5);
  ctx.lineTo(x + Math.min(w * 0.3, 110), y + 6);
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

function drawPin(ctx, c, x, y, col, opt = {}) {
  ctx.save();
  if (opt.ghost) {
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = col;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }
  ctx.beginPath();
  ctx.arc(x, y + 2, 8.5, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 8.5, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = darken(col, 0.38);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - 2.5, y - 2.5, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = alpha(lighten(col, 0.7), 0.85);
  ctx.fill();
  ctx.restore();
}

function drawArch(ctx, x0, x1, y, h, col, lw, dashed) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash([6, 4]);
  const mx = (x0 + x1) / 2;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.quadraticCurveTo(mx, y - h * 1.45, x1, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawWaveLane(ctx, c, o) {
  const { x, y, w, h, label, col, ampRatio, cycles, mystery, hatched, ghostAmp, size } = o;
  ctx.save();
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = c.raised;
  ctx.fill();
  if (hatched) {
    hatch(ctx, alpha(c.bad, 0.4), x, y, w, h, 9);
  }
  rr(ctx, x, y, w, h, 8);
  ctx.lineWidth = 2;
  ctx.strokeStyle = mystery ? alpha(c.stroke, 0.65) : alpha(col, 0.8);
  if (mystery) ctx.setLineDash([6, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Center baseline
  const cy = y + h * 0.56;
  ctx.strokeStyle = alpha(c.stroke, 0.35);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 8, cy);
  ctx.lineTo(x + w - 8, cy);
  ctx.stroke();

  // Optional dashed ghost true waveform behind hatched trap wave
  if (ghostAmp > 0) {
    strokeSeismoWave(ctx, x + 10, cy, w - 20, (h * 0.36) * ghostAmp, cycles, c.label, 2, true);
  }

  // Active seismograph wave burst
  strokeSeismoWave(
    ctx,
    x + 10,
    cy,
    w - 20,
    (h * 0.36) * ampRatio,
    cycles,
    mystery ? alpha(c.labelMuted, 0.5) : col,
    2.6,
    !!mystery,
  );

  // Solid-backed mini label chip top-left so it never collides with wave or hatch
  ctx.font = font(c, 800, size);
  const lblW = Math.min(w - 10, ctx.measureText(label).width + 10);
  rr(ctx, x + 5, y + 4, lblW, size + 5, 5);
  ctx.fillStyle = alpha(c.bgSurface, 0.96);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = alpha(c.stroke, 0.35);
  ctx.stroke();
  ctx.fillStyle = mystery ? c.labelMuted : c.label;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(label, x + 10, y + 6);
  ctx.restore();
}

function strokeSeismoWave(ctx, x0, cy, w, maxAmp, cycles, col, lw, dashed) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (dashed) ctx.setLineDash([5, 4]);
  ctx.beginPath();
  const N = 64;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const env = Math.sin(Math.PI * t);
    const wave = Math.sin(t * cycles * Math.PI * 2) * env * env;
    const px = x0 + t * w;
    const py = cy - wave * maxAmp;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function measureTag(ctx, c, text, size) {
  ctx.save();
  ctx.font = font(c, 800, size, true);
  const tw = ctx.measureText(text).width;
  ctx.restore();
  const h = size + 10;
  const w = Math.ceil(tw + 18);
  return { w, h };
}

function drawTag(ctx, c, rightX, cy, text, bg, size, opt = {}) {
  const sc = opt.scale ?? 1;
  const { w, h } = measureTag(ctx, c, text, size);
  const cx = rightX - w / 2;
  if (sc <= 0.03) return { x: rightX - w, w, h, cx, cy };

  ctx.save();
  ctx.translate(cx, cy);
  if (opt.tilt) ctx.rotate(opt.tilt);
  if (sc !== 1) ctx.scale(sc, sc);
  const x0 = -w / 2, y0 = -h / 2;

  if (opt.ghost || opt.mystery) {
    rr(ctx, x0, y0, w, h, 8);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = opt.mystery ? c.stroke : c.label;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = font(c, 800, size, true);
    ctx.fillStyle = opt.mystery ? c.labelMuted : c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 1);
    ctx.restore();
    return { x: rightX - w, w, h, cx, cy };
  }

  rr(ctx, x0, y0 + 3, w, h, 8);
  ctx.fillStyle = darken(bg, 0.38);
  ctx.fill();
  rr(ctx, x0, y0, w, h, 8);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = darken(bg, 0.38);
  ctx.stroke();

  ctx.font = font(c, 800, size, true);
  ctx.fillStyle = inkOn(c, bg);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
  return { x: rightX - w, w, h, cx, cy };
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

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if: dM = ' + fmt(t.delta), 'cmp', 9);
    add('what if: k = x' + fmtCompact(t.mult), 'cmp', 9);
  }

  switch (dr) {
    case 'subMagnitudes':
      add('M1 = ' + fmt(P.m1) + ', M2 = ' + fmt(P.m2), 'muted');
      add('dM = ' + fmt(P.m2) + MINUS + fmt(P.m1) + ' = ' + fmt(t.delta), 'lawn', 3);
      break;
    case 'ratioOfMagnitudes':
      add('divide: ' + fmt(P.m2) + DIV + fmt(P.m1) + ' = ' + fmt(cl.delta), 'bad');
      add('really: ' + fmt(P.m2) + MINUS + fmt(P.m1) + ' = ' + fmt(t.delta), 'really', 2);
      break;
    case 'sumMagnitudes':
      add('add: ' + fmt(P.m1) + ' + ' + fmt(P.m2) + ' = ' + fmt(cl.delta), 'bad');
      add('really: ' + fmt(P.m2) + MINUS + fmt(P.m1) + ' = ' + fmt(t.delta), 'really', 2);
      break;
    case 'powerOfTen':
      add('dM = ' + fmt(t.delta) + ' steps', 's2');
      add('each step = x10', 'muted');
      add('k = 10^' + fmt(t.delta) + ' = ' + fmtCompact(t.mult), 'lawn', 3);
      break;
    case 'linearTenTimesDelta':
      add('10' + TIMES + fmt(t.delta) + ' = ' + fmtCompact(cl.mult), 'bad');
      add('really 10^' + fmt(t.delta) + ' = ' + fmtCompact(t.mult), 'really', 2);
      break;
    case 'justDeltaSteps':
      add('use steps: k = ' + fmt(cl.mult), 'bad');
      add('really 10^' + fmt(t.delta) + ' = ' + fmtCompact(t.mult), 'really', 2);
      break;
    case 'multiplyBaseAmp':
      add('A1 = ' + fmt(P.a1) + ' mm, k = ' + fmtCompact(t.mult), 's1');
      add('A2 = ' + fmt(P.a1) + TIMES + fmtCompact(t.mult) + ' = ' + fmtCompact(t.amp2) + ' mm', 'lawn', 3);
      break;
    case 'addFactorToAmp':
      add('add: ' + fmt(P.a1) + ' + ' + fmtCompact(t.mult) + ' = ' + fmtCompact(cl.amp2) + ' mm', 'bad');
      add('really multiply: ' + fmtCompact(t.amp2) + ' mm', 'really', 2);
      break;
    case 'linearScaleAmp':
      add('10' + TIMES + fmt(t.delta) + ' = ' + fmt(t.linMult), 'bad');
      add(fmt(P.a1) + TIMES + fmt(t.linMult) + ' = ' + fmtCompact(cl.amp2) + ' mm', 'bad');
      add('really ' + fmt(P.a1) + TIMES + fmtCompact(t.mult) + ' = ' + fmtCompact(t.amp2) + ' mm', 'really', 2);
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

/** Diagonal hatch with strict path hygiene: clip + stroke + trailing beginPath before restore. */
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

function worldOf(params) {
  const P = { ...RichterSeismographScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(RichterSeismographScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return RichterSeismographScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && RichterSeismographScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? RichterSeismographScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !RIGHT_SET.has(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && RichterSeismographScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: RichterSeismographScene.METHODS[cs.method].step };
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
  const dur = method ? 1.5 : 0;
  return { P, truth, upTo, method, mstep, shown, solved, draw, claim, wrong, cmp, ghost, changed, dur };
}
