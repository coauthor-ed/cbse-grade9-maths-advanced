/**
 * SignalGainBenchScene - q-l04-p01, signal gain chain on a base-2 logarithmic bench.
 * An audio signal passes through three stages rated in base-2 log steps (each +1 step doubles power):
 *   - Pre-amp stage multiplies power by A (log2 A = a steps)
 *   - Main amp stage multiplies power by B (log2 B = b steps)
 *   - Attenuator stage divides power by C (log2 C = c steps)
 *   (a) Combined amplifier steps: sAmp = a + b   (product rule)
 *   (b) Net output steps:         sNet = sAmp - c (quotient rule)
 *   (c) Overall power factor:     factor = base^sNet
 * Driven by decision-problem@1 via applyState({ params, upTo, run, compare, play }).
 * Hero: "signal gain bench". A rimmed graph-paper test bench holds:
 *   - Top lane: Times-2 log-step ruler with dynamic integer ticks, 3D pins, and animated forward/back
 *     jump arches. Traps draw --sim-bad arches (overshoot or short span) beside dashed true arches.
 *   - Bottom lane: Setup/s1/s2 show a 3-module signal chain (Pre-amp A -> Main amp B -> Attenuator C)
 *     feeding a right-side output tag; s3/end/what-if show power-factor comparison bars with strictly
 *     clipped hatched --sim-bad bars beside dashed --sim-label true outlines and solid-backed pills.
 *   - Working (right): rimmed notebook card with numbered 3D badges ("really" row outlined dashed).
 *   - Bottom strip: setup shows 3 summary tiles; active steps show a rimmed doubling ladder strip.
 * Colour map: --sim-series-1 pre-amp A; --sim-series-2 main amp B; --sim-series-3 attenuator/true output;
 * --sim-bad traps (hatched bars, tilted tags); --sim-series-5-ink what-if changed world.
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
const RIGHT = { s1: 'addLogSteps', s2: 'subAttenSteps', s3: 'powerOfBase', end: 'powerOfBase' };
const RIGHT_SET = new Set(['addLogSteps', 'subAttenSteps', 'powerOfBase']);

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

export class SignalGainBenchScene extends SimScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A signal gain test bench on graph paper with a doubling log ruler along the top and a three-stage signal chain below showing a pre-amp, a main amp, and an attenuator. Animated forward and backward jump arches trace how multiplying stages add steps and a dividing stage subtracts steps along the ruler. On the final stage, comparison bars show the overall power factor. On the right, a working card lists the chosen method step by step. When a method differs from the truth, hatched bars, tilted tags, and dashed ghost outlines marked really show the true value beside it. A doubling ladder strip at the bottom tracks step growth. A what-if choice redraws the bench in the what-if colour with the original world shown as dashed outlines.';

  static METHODS = {
    mulLogSteps: { step: 's1' },
    addLogSteps: { step: 's1' },
    subLogSteps: { step: 's1' },
    divAttenSteps: { step: 's2' },
    addAttenSteps: { step: 's2' },
    subAttenSteps: { step: 's2' },
    powerOfBase: { step: 's3' },
    linearBaseTimesSteps: { step: 's3' },
    justNetSteps: { step: 's3' },
  };

  static PARAMS = { a: 4, b: 5, c: 3, base: 2 };

  static UNITS = {
    sAmp: 'steps',
    sNet: 'steps',
    linFactor: 'times',
    factor: 'times',
  };

  static LABELS = {
    sAmp: 'combined amp steps',
    sNet: 'net output steps',
    linFactor: 'base x net steps',
    factor: 'overall power factor',
  };

  /**
   * Pure. No method: true combined amp steps, net steps, and overall power factor.
   * method: what that method claims. from: { sAmp, sNet } supports ECF.
   */
  static outcome(params = {}) {
    const p = { ...SignalGainBenchScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const n = (k) => {
      const v = Number(p[k]);
      if (!Number.isFinite(v)) throw new Error('signal bench outcome: param ' + k + ' is not a number');
      return v;
    };
    const a = n('a'), b = n('b'), c = n('c'), base = n('base');
    if (!(a > 0) || !(b > a) || !(c > 0) || !(a + b - c >= 1) || !(base > 1)) {
      throw new Error('signal bench outcome: require 0 < a < b, c > 0, a + b - c >= 1, base > 1');
    }
    if (method && !SignalGainBenchScene.METHODS[method]) {
      throw new Error('signal bench outcome: unknown method ' + method);
    }
    const fin = (k) => (from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k])) ? Number(from[k]) : null);

    const t = {};
    const fa = fin('sAmp');
    t.sAmp = fa != null ? fa : (a + b);
    const fn = fin('sNet');
    t.sNet = fn != null ? fn : (t.sAmp - c);
    t.linFactor = base * t.sNet;
    t.factor = Math.pow(base, t.sNet);

    const cl = { ...t };
    if (method === 'mulLogSteps') {
      cl.sAmp = a * b;
    } else if (method === 'subLogSteps') {
      cl.sAmp = b - a;
    } else if (method === 'divAttenSteps') {
      cl.sNet = t.sAmp / c;
    } else if (method === 'addAttenSteps') {
      cl.sNet = t.sAmp + c;
    } else if (method === 'linearBaseTimesSteps') {
      cl.factor = base * t.sNet;
    } else if (method === 'justNetSteps') {
      cl.factor = t.sNet;
    }

    const out = {};
    for (const key of Object.keys(cl)) out[key] = r9(cl[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._sgView = buildView(null);
    this._sgT = this._sgView.dur;
    this._sgKey = null;
    this._sgSent = true;
    this._sgLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._sgView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._sgT = play ? 0 : v.dur;
    this._sgKey = stateKey(state || {});
    this._sgSent = false;
    if (!play) this._sgSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._sgView && this._sgT < this._sgView.dur; }

  heroPoint() {
    const l = this._sgLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 240, y: 260 };
  }

  update(d) {
    if (!this._sgView || this._sgT >= this._sgView.dur) return;
    this._sgT = Math.min(this._sgView.dur, this._sgT + d);
    if (this._sgT >= this._sgView.dur) this._sgSettle();
  }

  _sgSettle() {
    if (this._sgSent || this._sgKey == null) return;
    this._sgSent = true;
    emitState(this, this._sgKey);
  }

  _sgLayout(v) {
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
    const v = this._sgView;
    const u = v.dur > 0 ? Math.min(1, this._sgT / v.dur) : 1;
    const Ly = this._sgLayout(v);
    this._sgLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._sgBoard(ctx, c, v, Ly, u);
    this._sgColumn(ctx, c, v, Ly, u);
    this._sgStrip(ctx, c, v, Ly, u);
  }

  /** Hero: Signal gain bench with Times-2 log ruler + stage chain / power factor bars. */
  _sgBoard(ctx, c, v, Ly, u) {
    const { P } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const popAt = (at) => (playing ? outBack(clamp01((u - at) / 0.24)) : 1);
    const chg = v.changed || {};
    const gh = v.ghost;

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    // Top legend chips
    const chipSz = Ly.narrow ? Math.max(15, size - 4) : Math.max(14, size - 2);
    const ch = chipSize(ctx, c, 'A: +4', chipSz).h;
    const legItems = [
      { text: 'A: +' + fmt(P.a), col: chg.a ? c.s5ink : c.s1 },
      { text: 'B: +' + fmt(P.b), col: chg.b ? c.s5ink : c.s2 },
      { text: 'C: -' + fmt(P.c), col: chg.c ? c.s5ink : c.s3 },
    ];
    if (gh) {
      legItems.push({ text: Ly.narrow ? 'orig' : 'orig (dashed)', col: c.labelMuted, outline: true });
    }

    let hx = B.x + 12, hy = B.y + 10 + ch / 2;
    const legRows = [];
    for (const it of legItems) {
      const w = chipSize(ctx, c, it.text, chipSz).w;
      if (hx > B.x + 12 && hx + w > B.x + B.w - 12) { hx = B.x + 12; hy += ch + 6; }
      legRows.push({ ...it, x: hx, y: hy });
      hx += w + 7;
    }
    for (const it of legRows) {
      if (it.outline) outlineChip(ctx, c, it.text, it.x, it.y, chipSz, it.col);
      else pill(ctx, c, it.text, it.x, it.y, { bg: it.col, size: chipSz, align: 'left' });
    }

    // Graph-paper bench mat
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

    const pad = 7;
    const innerX = matX + pad, innerW = matW - pad * 2;
    const rulerH = Math.round((matH - pad * 3) * 0.48);
    const rulerY = matY + pad;
    const lowerY = rulerY + rulerH + pad;
    const lowerH = matY + matH - pad - lowerY;

    // --- ZONE A: TIMES-2 LOG-STEP RULER ---
    this._drawLogRuler(ctx, c, {
      x: innerX, y: rulerY, w: innerW, h: rulerH, size,
      v, u, playing, popAt, chg, gh, narrow: Ly.narrow,
    });

    // --- ZONE B: SIGNAL CHAIN / POWER FACTOR BARS ---
    const heroPos = this._drawLowerPane(ctx, c, {
      x: innerX, y: lowerY, w: innerW, h: lowerH, size,
      v, u, playing, popAt, chg, gh, narrow: Ly.narrow,
    });
    Ly.heroX = heroPos.x;
    Ly.heroY = heroPos.y;
  }

  _drawLogRuler(ctx, c, o) {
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

    // Header label (compact when narrow)
    const hdrSize = Math.max(13, Math.min(17, size - 2));
    ctx.font = font(c, 800, hdrSize);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const title = w < 330 ? 'Log2 ruler (+1 = x2)' : 'Times-2 log ruler (each +1 = x2)';
    ctx.fillText(title, x + 10, y + 7);

    // Dynamic tick bounds
    let maxTick = Math.max(10, Math.ceil(t.sAmp) + 1);
    if (gh) maxTick = Math.max(maxTick, Math.ceil(gh.t.sAmp) + 1);
    if (dr === 'mulLogSteps') maxTick = Math.max(maxTick, Math.ceil(cl.sAmp));
    if (dr === 'addAttenSteps') maxTick = Math.max(maxTick, Math.ceil(cl.sNet));
    const tickStep = maxTick > 22 ? 5 : (maxTick > 13 ? 2 : (narrow && maxTick > 10 ? 2 : 1));

    const rx0 = x + 18, rx1 = x + w - 18;
    const rw = Math.max(40, rx1 - rx0);
    const railY = y + h - Math.max(24, hdrSize + 10);
    const posOf = (val) => rx0 + (clamp01(val / Math.max(1, maxTick))) * rw;

    // Ruler rail
    rr(ctx, rx0 - 5, railY - 4, rw + 10, 8, 4);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.75);
    ctx.stroke();

    // Tick marks & numbers
    const tickSize = Math.max(12, Math.min(15, size - 3));
    ctx.font = font(c, 700, tickSize, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let m = 0; m <= maxTick; m += tickStep) {
      const tx = posOf(m);
      ctx.strokeStyle = alpha(c.stroke, 0.8);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx, railY - 5);
      ctx.lineTo(tx, railY + 5);
      ctx.stroke();
      ctx.fillStyle = m === 0 ? c.label : c.labelMuted;
      ctx.fillText(String(m), tx, railY + 7);
    }

    // Pin at 0 (start = factor 1)
    drawPin(ctx, c, posOf(0), railY, c.stroke, {});

    if (isSetup) {
      // Setup: show neutral start pin only — zero answer leaks
      const badgeY = Math.max(y + hdrSize + 20, railY - 30);
      solidLabel(ctx, c, 'start: step 0 (1x)', posOf(0) + 6, badgeY, Math.max(12, size - 3), c.labelMuted, 'left');
      return;
    }

    const archTopY = y + hdrSize + 16;
    const maxArchH = Math.max(18, railY - archTopY - 10);
    const p1 = playing ? easeOut(clamp01((u - 0.08) / 0.34)) : 1;
    const p2 = playing ? easeOut(clamp01((u - 0.38) / 0.36)) : 1;
    const ghostK = v.wrong ? popAt(0.58) : 1;

    const x0 = posOf(0);
    const xA = posOf(P.a);
    const xAmp = posOf(t.sAmp);
    const xNet = posOf(t.sNet);

    // Step 1 views (Product rule: a + b)
    if (v.mstep === 's1' || (!v.method && v.shown === 's1')) {
      if (dr === 'mulLogSteps') {
        const xBad = posOf(cl.sAmp);
        drawArch(ctx, x0, x0 + (xBad - x0) * p1, railY - 7, maxArchH * 0.9, c.bad, 3, false);
        drawPin(ctx, c, xBad, railY, c.bad, {});
        if (ghostK > 0.05) {
          drawArch(ctx, x0, xAmp, railY - 7, maxArchH * 0.48, c.label, 2, true);
          drawPin(ctx, c, xAmp, railY, c.label, { ghost: true });
        }
        const pillX = Math.min(x + w - 72, Math.max(x + 72, (x0 + xBad) / 2));
        pill(ctx, c, fmt(P.a) + TIMES + fmt(P.b) + ' = ' + fmt(cl.sAmp), pillX, archTopY + 10, {
          bg: c.bad, size: Math.max(12, size - 3), align: 'center',
        });
        return;
      }
      if (dr === 'subLogSteps') {
        const xBad = posOf(cl.sAmp);
        drawArch(ctx, x0, x0 + (xBad - x0) * p1, railY - 7, maxArchH * 0.52, c.bad, 3, false);
        drawPin(ctx, c, xBad, railY, c.bad, {});
        if (ghostK > 0.05) {
          drawArch(ctx, x0, xAmp, railY - 7, maxArchH * 0.9, c.label, 2, true);
          drawPin(ctx, c, xAmp, railY, c.label, { ghost: true });
        }
        pill(ctx, c, fmt(P.b) + MINUS + fmt(P.a) + ' = ' + fmt(cl.sAmp), Math.max(x + 68, (x0 + xBad) / 2 + 16), archTopY + 10, {
          bg: c.bad, size: Math.max(12, size - 3), align: 'center',
        });
        return;
      }
      // Right: 0 -> a (+a) then a -> a+b (+b)
      drawArch(ctx, x0, x0 + (xA - x0) * p1, railY - 7, maxArchH * 0.72, chg.a ? c.s5ink : c.s1, 3, false);
      if (p1 > 0.75) {
        drawPin(ctx, c, xA, railY, chg.a ? c.s5ink : c.s1, {});
        solidLabel(ctx, c, '+' + fmt(P.a), (x0 + xA) / 2, railY - maxArchH * 0.65 - 10, Math.max(12, size - 3), chg.a ? c.s5ink : c.s1, 'center');
      }
      if (p2 > 0.02) {
        drawArch(ctx, xA, xA + (xAmp - xA) * p2, railY - 7, maxArchH * 0.78, chg.b ? c.s5ink : c.s2, 3, false);
        if (p2 > 0.75) {
          drawPin(ctx, c, xAmp, railY, c.s3, {});
          solidLabel(ctx, c, '+' + fmt(P.b), (xA + xAmp) / 2, railY - maxArchH * 0.72 - 10, Math.max(12, size - 3), chg.b ? c.s5ink : c.s2, 'center');
        }
      }
      return;
    }

    // Step 2, Step 3, End, What-If: show forward combined amp span 0 -> sAmp and attenuator step back
    if (gh) {
      drawPin(ctx, c, posOf(gh.t.sNet), railY, c.labelMuted, { ghost: true });
    }

    // Subtle forward arc 0 -> sAmp
    drawArch(ctx, x0, xAmp, railY - 7, maxArchH * 0.48, alpha(c.s1, 0.55), 2.2, false);
    drawPin(ctx, c, xAmp, railY, alpha(c.s2, 0.85), {});

    if (dr === 'divAttenSteps') {
      const xBad = posOf(cl.sNet);
      drawArch(ctx, xAmp, xAmp + (xBad - xAmp) * p1, railY - 7, maxArchH * 0.88, c.bad, 3, false);
      drawPin(ctx, c, xBad, railY, c.bad, {});
      if (ghostK > 0.05) {
        drawArch(ctx, xAmp, xNet, railY - 7, maxArchH * 0.55, c.label, 2, true);
        drawPin(ctx, c, xNet, railY, c.label, { ghost: true });
      }
      pill(ctx, c, fmt(t.sAmp) + DIV + fmt(P.c) + ' = ' + fmt(cl.sNet), Math.max(x + 70, (xAmp + xBad) / 2), archTopY + 10, {
        bg: c.bad, size: Math.max(12, size - 3), align: 'center',
      });
      return;
    }

    if (dr === 'addAttenSteps') {
      const xBad = posOf(cl.sNet);
      drawArch(ctx, xAmp, xAmp + (xBad - xAmp) * p1, railY - 7, maxArchH * 0.82, c.bad, 3, false);
      drawPin(ctx, c, xBad, railY, c.bad, {});
      if (ghostK > 0.05) {
        drawArch(ctx, xAmp, xNet, railY - 7, maxArchH * 0.58, c.label, 2, true);
        drawPin(ctx, c, xNet, railY, c.label, { ghost: true });
      }
      pill(ctx, c, '+' + fmt(P.c) + ' = ' + fmt(cl.sNet), Math.min(x + w - 60, (xAmp + xBad) / 2), archTopY + 10, {
        bg: c.bad, size: Math.max(12, size - 3), align: 'center',
      });
      return;
    }

    // Normal backward arch sAmp -> sNet (-c)
    const backCol = (chg.a || chg.b || chg.c) ? c.s5ink : c.s3;
    drawArch(ctx, xAmp, xAmp + (xNet - xAmp) * p1, railY - 7, maxArchH * 0.88, backCol, 3, false);
    if (p1 > 0.65) {
      drawPin(ctx, c, xNet, railY, backCol, {});
      solidLabel(ctx, c, MINUS.trim() + fmt(P.c), (xAmp + xNet) / 2, archTopY + 8, Math.max(12, size - 3), backCol, 'center');
    }
  }

  _drawLowerPane(ctx, c, o) {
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

    const tagSize = Math.max(13, Math.min(18, size - 1));

    // On Step 3, End, or What-If: show Power Factor Comparison Bars
    if (v.mstep === 's3' || (!v.method && solved >= 3)) {
      return this._drawFactorBars(ctx, c, {
        x, y, w, h, size: tagSize, P, t, cl, dr, wrong: v.wrong, playing, u, popAt, ghostK, chg, gh, narrow,
      });
    }

    // Setup, s1, s2: 3-Module Signal Chain Schematic + Output Meter Tag
    const hdrSize = Math.max(13, Math.min(16, size - 3));
    ctx.font = font(c, 800, hdrSize);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(w < 330 ? 'Signal stages' : 'Signal chain (multiply A, B; divide C)', x + 10, y + 7);

    const isS1 = v.mstep === 's1' || (!v.method && v.shown === 's1');
    const isS2 = v.mstep === 's2' || (!v.method && v.shown === 's2');

    let outTxt = '? times';
    let outCol = c.bgSurface;
    if (isS1) {
      outTxt = v.wrong ? 's = ' + fmt(cl.sAmp) : 's = ' + fmt(t.sAmp);
      outCol = v.wrong ? c.bad : c.s2;
    } else if (isS2) {
      outTxt = v.wrong ? 'net = ' + fmt(cl.sNet) : 'net = ' + fmt(t.sNet);
      outCol = v.wrong ? c.bad : c.s3;
    }

    const outM = measureTag(ctx, c, outTxt, tagSize);
    const chainX = x + 10;
    const chainW = Math.max(120, w - 26 - outM.w);
    const modTop = y + hdrSize + 14;
    const modH = Math.max(44, y + h - 10 - modTop);
    const gap = 10;
    const modW = Math.floor((chainW - gap * 2) / 3);

    const mods = [
      { title: 'Amp A', sub: '+' + fmt(P.a) + ' st', col: chg.a ? c.s5ink : c.s1, active: true },
      { title: 'Amp B', sub: '+' + fmt(P.b) + ' st', col: chg.b ? c.s5ink : c.s2, active: true },
      { title: 'Atten C', sub: '-' + fmt(P.c) + ' st', col: chg.c ? c.s5ink : c.s3, active: !isS1 },
    ];

    mods.forEach((m, i) => {
      const mx = chainX + i * (modW + gap);
      ctx.save();
      if (!m.active) ctx.globalAlpha *= 0.45;
      rr(ctx, mx, modTop + 2, modW, modH, 8);
      ctx.fillStyle = darken(m.col, 0.3);
      ctx.fill();
      rr(ctx, mx, modTop, modW, modH - 2, 8);
      ctx.fillStyle = mix(c.bgSurface, m.col, 0.22);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = m.col;
      ctx.stroke();

      ctx.font = font(c, 800, Math.max(12, Math.min(15, size - 3)));
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.title, mx + modW / 2, modTop + modH * 0.34);
      ctx.font = font(c, 800, Math.max(12, Math.min(15, size - 3)), true);
      ctx.fillStyle = c.label;
      ctx.fillText(m.sub, mx + modW / 2, modTop + modH * 0.70);
      ctx.restore();

      // Connector arrow to next module
      if (i < 2) {
        const ax0 = mx + modW + 2, ax1 = mx + modW + gap - 2, ay = modTop + modH / 2;
        ctx.strokeStyle = alpha(c.stroke, 0.7);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ax0, ay);
        ctx.lineTo(ax1, ay);
        ctx.stroke();
      }
    });

    // Right output tag (drawn last, highest z-order)
    const tagCY = modTop + (v.wrong ? modH * 0.28 : modH * 0.5);
    const ht = drawTag(ctx, c, x + w - 8, tagCY, outTxt, outCol, tagSize, {
      mystery: isSetup,
      tilt: v.wrong ? -0.07 * Math.min(1, popAt(0.35)) : 0,
      scale: isSetup ? 1 : popAt(0.35),
    });

    if (v.wrong && ghostK > 0.05) {
      const trueVal = isS1 ? t.sAmp : t.sNet;
      drawTag(ctx, c, x + w - 8, modTop + modH * 0.78, 'really ' + fmt(trueVal), c.bgSurface, Math.max(12, tagSize - 2), {
        ghost: true, scale: ghostK,
      });
    }
    return { x: ht.cx, y: ht.cy };
  }

  /** Step 3 / End / What-If comparison pane: exponential true bar vs hatched --sim-bad trap bar. */
  _drawFactorBars(ctx, c, o) {
    const { x, y, w, h, size, P, t, cl, dr, wrong, playing, u, ghostK, gh } = o;
    const grow = playing ? easeOut(clamp01((u - 0.22) / 0.48)) : 1;

    const hdrSize = Math.max(13, Math.min(16, size - 2));
    ctx.font = font(c, 800, hdrSize);
    ctx.fillStyle = wrong ? c.bad : c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    let title = 'Power factor: ' + fmt(P.base) + '^' + fmt(t.sNet);
    if (wrong) {
      title = dr === 'linearBaseTimesSteps'
        ? (w < 330 ? 'Linear 2 x net vs 2^net' : 'Linear 2 x net steps vs true 2^net')
        : (w < 330 ? 'Raw steps vs true 2^net' : 'Step count vs true power factor 2^net');
    }
    ctx.fillText(title, x + 10, y + 7);

    const bx = x + 12, bw = w - 24;
    const barTop = y + hdrSize + 15;
    const barAreaH = Math.max(42, y + h - 10 - barTop);

    if (!wrong) {
      const factChg = !!(gh && Math.abs(t.factor - gh.t.factor) > 1e-6);
      const col = factChg ? c.s5ink : c.s3;
      const bh = factChg ? Math.min(30, Math.floor((barAreaH - 8) / 2)) : Math.min(38, barAreaH * 0.56);
      const by = factChg ? barTop : barTop + (barAreaH - bh) / 2;

      const maxF = Math.max(t.factor, gh ? gh.t.factor : t.factor, 2);
      const activeRatio = Math.max(0.28, Math.log2(Math.max(2, t.factor)) / Math.max(1, Math.log2(maxF)));
      const fillW = Math.max(40, bw * activeRatio * grow);

      // Track + active bar
      rr(ctx, bx, by, bw, bh, 8);
      ctx.fillStyle = c.raised;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = alpha(c.stroke, 0.65);
      ctx.stroke();

      rr(ctx, bx, by + 2, fillW, bh, 8);
      ctx.fillStyle = darken(col, 0.35);
      ctx.fill();
      rr(ctx, bx, by, fillW, bh - 2, 8);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = darken(col, 0.35);
      ctx.stroke();

      // Solid-backed pill drawn LAST
      pill(ctx, c, 'G = x' + fmtCompact(t.factor), bx + bw / 2, by + bh / 2, {
        bg: col, size: Math.max(13, size - 1), align: 'center',
      });

      // Dashed original bar in What-If
      if (factChg) {
        const yOrig = by + bh + 8;
        const origRatio = Math.max(0.25, Math.log2(Math.max(2, gh.t.factor)) / Math.max(1, Math.log2(maxF)));
        const origW = Math.max(40, bw * origRatio);
        ctx.save();
        rr(ctx, bx, yOrig, origW, bh, 7);
        ctx.fillStyle = c.bgSurface;
        ctx.fill();
        ctx.setLineDash([7, 4]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = c.labelMuted;
        ctx.stroke();
        ctx.setLineDash([]);
        solidLabel(ctx, c, 'orig: x' + fmtCompact(gh.t.factor), bx + bw - 4, yOrig + bh / 2, Math.max(12, size - 2), c.label, 'right');
        ctx.restore();
      }
      return { x: bx + bw / 2, y: by + bh / 2 };
    }

    // Trap view: Top bar = strictly clipped hatched --sim-bad claimed bar; Bottom bar = dashed true bar
    const bh = Math.min(30, Math.floor((barAreaH - 10) / 2));
    const yBad = barTop;
    const yTrue = barTop + bh + 10;
    const ratio = clamp01(Math.log2(Math.max(1.5, cl.factor)) / Math.max(1, Math.log2(Math.max(4, t.factor))));
    const badW = Math.max(54, bw * Math.min(0.62, Math.max(0.18, ratio * 0.65)) * grow);

    // Hatched --sim-bad claimed bar
    rr(ctx, bx, yBad, badW, bh, 7);
    ctx.fillStyle = mix(c.bgSurface, c.bad, 0.25);
    ctx.fill();
    hatch(ctx, darken(c.bad, 0.15), bx, yBad, badW, bh, 8);
    rr(ctx, bx, yBad, badW, bh, 7);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = c.bad;
    ctx.stroke();

    // Solid-backed pill drawn LAST
    pill(ctx, c, 'claimed: x' + fmtCompact(cl.factor), bx + bw - 4, yBad + bh / 2, {
      bg: c.bad, size: Math.max(13, size - 2), align: 'right',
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
      pill(ctx, c, 'really: x' + fmtCompact(t.factor), bx + bw / 2, yTrue + bh / 2, {
        bg: c.s3, size: Math.max(13, size - 2), align: 'center',
      });
      ctx.restore();
    }

    return { x: bx + badW, y: yBad + bh / 2 };
  }

  /** Working: rimmed notebook card with numbered 3D badges ("really" row outlined dashed). */
  _sgColumn(ctx, c, v, Ly, u) {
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

  /** Bottom strip: setup shows 3 rimmed summary tiles; active steps show a rimmed doubling ladder. */
  _sgStrip(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P, truth: t, claim: cl, ghost: gh, changed: chg } = v;

    // Setup: 3 rimmed summary tiles (no answer leaks)
    if (!v.method && v.solved === 0) {
      const gap = 10;
      const tileW = Math.floor((S.w - gap * 2) / 3);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Amp stages', val: 'A: +' + fmt(P.a) + ', B: +' + fmt(P.b), col: c.s1, mystery: false },
        { title: 'Attenuator C', val: 'divides (' + fmt(P.c) + ' st)', col: c.s2, mystery: false },
        { title: 'Overall gain', val: '? times', col: c.stroke, mystery: true },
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
        ctx.font = font(c, 700, Math.max(13, Math.min(16, size - 2)));
        ctx.fillStyle = c.labelMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cd.title, cx0 + tileW / 2, S.y + tileH * 0.33);
        ctx.font = font(c, 800, Math.max(14, Math.min(18, size - 1)), true);
        ctx.fillStyle = cd.mystery ? c.labelMuted : c.label;
        ctx.fillText(cd.val, cx0 + tileW / 2, S.y + tileH * 0.72);
      });
      return;
    }

    // Active step / solved / what-if: Rimmed Doubling Ladder Strip
    sheet(ctx, c, S.x, S.y, S.w, S.h - 6, 14, c.bgSurface);

    const hy = S.y + 8 + Math.min(18, size) * 0.5;
    ctx.font = font(c, 800, Math.max(13, Math.min(17, size - 1)));
    ctx.textBaseline = 'middle';

    let leftTxt = '0' + ARROW + fmt(t.sAmp) + ARROW + fmt(t.sNet) + ' net steps';
    let rightTxt = 'G = x' + fmtCompact(t.factor);
    let rightCol = (gh && Math.abs(t.factor - gh.t.factor) > 1e-6) ? c.s5ink : c.s3;
    let leftBad = false;

    if (v.mstep === 's1' || (!v.method && v.shown === 's1')) {
      leftTxt = v.wrong
        ? 'claimed: ' + fmt(cl.sAmp) + ' steps'
        : fmt(P.a) + ' + ' + fmt(P.b) + ' = ' + fmt(t.sAmp) + ' steps';
      leftBad = v.wrong;
      rightTxt = v.wrong ? 'really ' + fmt(t.sAmp) + ' steps' : 's_amp = ' + fmt(t.sAmp);
      rightCol = v.wrong ? c.label : c.s2;
    } else if (v.mstep === 's2' || (!v.method && v.shown === 's2')) {
      leftTxt = v.wrong
        ? 'claimed: ' + fmt(cl.sNet) + ' steps'
        : fmt(t.sAmp) + MINUS + fmt(P.c) + ' = ' + fmt(t.sNet) + ' steps';
      leftBad = v.wrong;
      rightTxt = v.wrong ? 'really ' + fmt(t.sNet) + ' steps' : 's_net = ' + fmt(t.sNet);
      rightCol = v.wrong ? c.label : c.s3;
    } else if (v.wrong) {
      leftTxt = 'claimed: x' + fmtCompact(cl.factor);
      leftBad = true;
      rightTxt = 'really x' + fmtCompact(t.factor);
      rightCol = c.label;
    } else if (gh) {
      rightTxt = 'G = x' + fmtCompact(t.factor) + ' (orig x' + fmtCompact(gh.t.factor) + ')';
    }

    ctx.fillStyle = leftBad ? c.bad : c.label;
    ctx.textAlign = 'left';
    ctx.fillText(leftTxt, S.x + 14, hy);
    ctx.fillStyle = rightCol;
    ctx.textAlign = 'right';
    ctx.fillText(rightTxt, S.x + S.w - 14, hy);

    // Step milestone tiles along the bottom track (max 7 pills so text never overlaps)
    const targetStep = (v.mstep === 's1' || (!v.method && v.shown === 's1')) ? Math.round(t.sAmp) : Math.round(t.sNet);
    const maxPills = Ly.narrow ? 5 : 7;
    const stepValues = buildMilestones(targetStep, maxPills);
    const bx = S.x + 14, bw = S.w - 28;
    const by = S.y + 44, bh = 32;
    const gap = 6;
    const segW = Math.floor((bw - (stepValues.length - 1) * gap) / stepValues.length);
    const playing = v.dur > 0 && u < 1;
    const prog = playing ? easeOut(clamp01((u - 0.25) / 0.55)) : 1;
    const showFactor = v.mstep === 's3' || (!v.method && v.solved >= 3);

    stepValues.forEach((sv, i) => {
      const sx = bx + i * (segW + gap);
      const active = i / Math.max(1, stepValues.length - 1) <= prog + 0.01;
      const isLast = i === stepValues.length - 1;
      const col = i === 0
        ? (chg.a ? c.s5ink : c.s1)
        : (isLast ? (v.wrong ? c.bad : (gh ? c.s5ink : c.s3)) : c.s2);

      rr(ctx, sx, by, segW, bh, 8);
      ctx.fillStyle = active ? mix(c.bgSurface, col, 0.22) : c.raised;
      ctx.fill();
      ctx.lineWidth = isLast ? 2.5 : 2;
      ctx.strokeStyle = active ? col : alpha(c.stroke, 0.6);
      ctx.stroke();

      const labelTxt = showFactor
        ? ('x' + fmtCompact(Math.pow(P.base, sv)))
        : ('st ' + fmt(sv));

      ctx.font = font(c, 800, Math.max(12, Math.min(15, size - 2)), true);
      ctx.fillStyle = active ? c.label : c.labelMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelTxt, sx + segW / 2, by + bh / 2 + 1);
    });
  }
}

function buildMilestones(target, maxCount) {
  const n = Math.max(1, target);
  if (n + 1 <= maxCount) {
    const out = [];
    for (let i = 0; i <= n; i++) out.push(i);
    return out;
  }
  const out = [];
  for (let i = 0; i < maxCount; i++) {
    const v = Math.round((i / (maxCount - 1)) * n);
    if (out.length === 0 || out[out.length - 1] !== v) out.push(v);
  }
  if (out[out.length - 1] !== n) out[out.length - 1] = n;
  return out;
}

/** Solid-backed label pill so text never collides with grid lines or arches. */
function solidLabel(ctx, c, text, x, y, size, col, align) {
  ctx.save();
  ctx.font = font(c, 800, size, true);
  const tw = ctx.measureText(text).width;
  const pw = tw + 10, ph = size + 6;
  const px = align === 'left' ? x : (align === 'right' ? x - pw : x - pw / 2);
  const py = y - ph / 2;
  rr(ctx, px, py, pw, ph, 5);
  ctx.fillStyle = alpha(c.bgSurface, 0.94);
  ctx.fill();
  ctx.fillStyle = col;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, px + pw / 2, y + 0.5);
  ctx.restore();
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
    ctx.arc(x, y, 7.5, 0, Math.PI * 2);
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
  ctx.arc(x, y + 2, 8, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = darken(col, 0.38);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - 2.2, y - 2.2, 2, 0, Math.PI * 2);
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
    add('what if: amp = ' + fmt(t.sAmp) + ' st', 'cmp', 9);
    add('what if: net = ' + fmt(t.sNet) + ' st', 'cmp', 9);
  }

  switch (dr) {
    case 'addLogSteps':
      add('A: ' + fmt(P.a) + ' st, B: ' + fmt(P.b) + ' st', 'muted');
      add('s_amp = ' + fmt(P.a) + ' + ' + fmt(P.b) + ' = ' + fmt(t.sAmp), 'lawn', 3);
      break;
    case 'mulLogSteps':
      add('multiply: ' + fmt(P.a) + TIMES + fmt(P.b) + ' = ' + fmt(cl.sAmp), 'bad');
      add('really add: ' + fmt(P.a) + ' + ' + fmt(P.b) + ' = ' + fmt(t.sAmp), 'really', 2);
      break;
    case 'subLogSteps':
      add('subtract: ' + fmt(P.b) + MINUS + fmt(P.a) + ' = ' + fmt(cl.sAmp), 'bad');
      add('really add: ' + fmt(P.a) + ' + ' + fmt(P.b) + ' = ' + fmt(t.sAmp), 'really', 2);
      break;
    case 'subAttenSteps':
      add('amp = ' + fmt(t.sAmp) + ' st, atten = ' + fmt(P.c) + ' st', 's2');
      add('s_net = ' + fmt(t.sAmp) + MINUS + fmt(P.c) + ' = ' + fmt(t.sNet), 'lawn', 3);
      break;
    case 'divAttenSteps':
      add('divide: ' + fmt(t.sAmp) + DIV + fmt(P.c) + ' = ' + fmt(cl.sNet), 'bad');
      add('really subtract: ' + fmt(t.sAmp) + MINUS + fmt(P.c) + ' = ' + fmt(t.sNet), 'really', 2);
      break;
    case 'addAttenSteps':
      add('add: ' + fmt(t.sAmp) + ' + ' + fmt(P.c) + ' = ' + fmt(cl.sNet), 'bad');
      add('really subtract: ' + fmt(t.sAmp) + MINUS + fmt(P.c) + ' = ' + fmt(t.sNet), 'really', 2);
      break;
    case 'powerOfBase':
      add('s_net = ' + fmt(t.sNet) + ' steps (base ' + fmt(P.base) + ')', 's1');
      add('G = ' + fmt(P.base) + '^' + fmt(t.sNet) + ' = x' + fmtCompact(t.factor), 'lawn', 3);
      break;
    case 'linearBaseTimesSteps':
      add('linear: ' + fmt(P.base) + TIMES + fmt(t.sNet) + ' = x' + fmtCompact(cl.factor), 'bad');
      add('really ' + fmt(P.base) + '^' + fmt(t.sNet) + ' = x' + fmtCompact(t.factor), 'really', 2);
      break;
    case 'justNetSteps':
      add('use steps: G = x' + fmt(cl.factor), 'bad');
      add('really ' + fmt(P.base) + '^' + fmt(t.sNet) + ' = x' + fmtCompact(t.factor), 'really', 2);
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
  const P = { ...SignalGainBenchScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(SignalGainBenchScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return SignalGainBenchScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && SignalGainBenchScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? SignalGainBenchScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !RIGHT_SET.has(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && SignalGainBenchScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: SignalGainBenchScene.METHODS[cs.method].step };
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
