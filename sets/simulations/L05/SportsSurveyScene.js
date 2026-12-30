/**
 * SportsSurveyScene - q-l05-p01, school sports survey solved by three-set Venn counting.
 * A school surveys U students about playing three sports:
 *   Cricket (C): a students, Football (F): b students, Badminton (B): c students
 *   Pair totals (each includes all three): C n F = ab, F n B = bc, C n B = ca
 *   All three sports: C n F n B = t
 * The decision-problem@1 plugin drives it by a plain state: applyState({ params, upTo, run, compare, play }).
 * Hero: "sports survey pinboard". A graph-paper pinboard holds a rimmed universal-set frame U with three overlapping
 * sport rings (Cricket C top-left, Football F top-right, Badminton B bottom) and a recessed "none" corner pocket:
 *   setup (start/s1 with no method): shows only the given frame U, the three sport totals, the given all-three center t,
 *       and dashed mystery "?" tags inside the pair-only, single-only, and none regions (zero answer leaks).
 *   s1  exactly two sports: subCenterEachPair lights the three pair-only petals cleanly and masks the center dashed.
 *       Trap sumPairTotals hatches the center in --sim-bad (3x counted) and overflows the bar;
 *       trap subCenterOnce hatches the center in --sim-bad (2x counted) and overflows the bar.
 *   s2  at least one sport n(C U F U B): inclExcl lights all seven inside regions and walls off the none pocket.
 *       Trap dropCenter hollows and hatches the center in --sim-bad (0x counted);
 *       trap subAllThree hatches the center in --sim-bad (-1x counted).
 *   s3  exactly one sport: subTwoAndAll lights the three outer single-sport regions and masks the pairs and center.
 *       Trap subExactTwoOnly keeps the center hatched in --sim-bad inside the claim;
 *       trap subRawPairsFromSingles keeps all three pair-only petals hatched in --sim-bad inside the claim.
 *   working (right): rimmed notebook card with numbered step badges ("really" row outlined dashed).
 *   headcount bar (bottom): setup shows 4 rimmed given tiles; active steps show a rimmed headcount bar against the
 *       target cap, with hatched --sim-bad overflow/shortfall and a dashed truth/given track below.
 * Colour map (one concept = one colour): --sim-series-1 Cricket (C); --sim-series-2 Football (F); --sim-series-4
 * Badminton (B); --sim-series-3 valid answer highlights; --sim-bad mismatch/overflow/trap highlights;
 * --sim-series-5-ink what-if changed numbers. True / given-world references are dashed outlines.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, pill, chipSize, rr, font, alpha, inkOn,
  darken, lighten, mix, outBack, drawBadge, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { stateKey, emitState } from 'simulations/base/SceneWorlds.js';

const MINUS = ' ' + String.fromCharCode(8722) + ' ';
const TIMES = String.fromCharCode(215);
const NB = String.fromCharCode(160);
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = { s1: 'subCenterEachPair', s2: 'inclExcl', s3: 'subTwoAndAll', end: 'subTwoAndAll' };

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e4) / 1e4;
  return String(Object.is(r, -0) ? 0 : r);
};
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export class SportsSurveyScene extends SimScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A school sports survey pinboard on graph paper. A universal set frame holds three overlapping rings for Cricket, Football, and Badminton, plus a corner pocket for students who play none of the three sports. On the right, a working card lists the chosen counting method step by step. When a method differs from the truth, tilted tags, hatched regions, and dashed ghost outlines marked really show the true counts beside it. A headcount bar at the bottom splits the students across the regions against the target total. A what-if choice redraws the pinboard for the changed numbers in the what-if colour with the original given world shown as dashed outlines.';

  static METHODS = {
    sumPairTotals: { step: 's1' },
    subCenterOnce: { step: 's1' },
    subCenterEachPair: { step: 's1' },
    dropCenter: { step: 's2' },
    inclExcl: { step: 's2' },
    subAllThree: { step: 's2' },
    subTwoAndAll: { step: 's3' },
    subExactTwoOnly: { step: 's3' },
    subRawPairsFromSingles: { step: 's3' },
  };

  static PARAMS = { U: 120, a: 55, b: 48, c: 42, ab: 20, bc: 16, ca: 18, t: 8 };

  static UNITS = {
    exactTwo: 'students', inUnion: 'students', exactOne: 'students', none: 'students',
    onlyCF: 'students', onlyFB: 'students', onlyCB: 'students',
    onlyC: 'students', onlyF: 'students', onlyB: 'students',
    sumSingles: 'entries', sumPairs: 'entries', rawInUnion: 'students',
    pairShortBy: 'students', overU: 'students', singleShortBy: 'students',
  };

  static LABELS = {
    exactTwo: 'exactly two sports',
    inUnion: 'at least one sport',
    exactOne: 'exactly one sport',
    none: 'none of the three',
    onlyC: 'Cricket only',
    onlyF: 'Football only',
    onlyB: 'Badminton only',
  };

  /**
   * Pure. No method: true 8-region counts. method: what that method claims.
   * from: { exactTwo, inUnion } supports error-carried-forward (ECF) from earlier parts.
   * Returns null (never negative) for invalid regimes.
   */
  static outcome(params = {}) {
    const p = { ...SportsSurveyScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const n = (k) => {
      const v = Number(p[k]);
      if (!Number.isFinite(v)) throw new Error('sports survey outcome: param ' + k + ' is not a number');
      return v;
    };
    const U = n('U'), a = n('a'), b = n('b'), c = n('c');
    const ab = n('ab'), bc = n('bc'), ca = n('ca'), t3 = n('t');
    if (!(U > 0) || !(a >= 0) || !(b >= 0) || !(c >= 0) || !(ab >= 0) || !(bc >= 0) || !(ca >= 0) || !(t3 >= 0)) {
      throw new Error('sports survey outcome: invalid survey counts');
    }
    if (method && !SportsSurveyScene.METHODS[method]) {
      throw new Error('sports survey outcome: unknown method ' + method);
    }
    const fin = (k) => (from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k])) ? Number(from[k]) : null);

    const r = {};
    r.sumSingles = a + b + c;
    r.sumPairs = ab + bc + ca;
    r.minPair = Math.min(ab, bc, ca);
    r.validPairs = r.minPair >= t3 - 1e-9;
    r.pairShortBy = r.validPairs ? null : t3 - r.minPair;

    const rawOnlyCF = ab - t3;
    const rawOnlyFB = bc - t3;
    const rawOnlyCB = ca - t3;
    const rawExactTwo = rawOnlyCF + rawOnlyFB + rawOnlyCB;

    r.onlyCF = r.validPairs ? Math.max(0, rawOnlyCF) : null;
    r.onlyFB = r.validPairs ? Math.max(0, rawOnlyFB) : null;
    r.onlyCB = r.validPairs ? Math.max(0, rawOnlyCB) : null;
    r.exactTwo = r.validPairs ? Math.max(0, rawExactTwo) : null;

    const rawOnlyC = a - rawOnlyCF - rawOnlyCB - t3;
    const rawOnlyF = b - rawOnlyCF - rawOnlyFB - t3;
    const rawOnlyB = c - rawOnlyFB - rawOnlyCB - t3;
    const minSingle = Math.min(rawOnlyC, rawOnlyF, rawOnlyB);
    r.validSingles = r.validPairs && minSingle >= -1e-9;
    r.singleShortBy = r.validSingles ? null : Math.max(0, -minSingle);

    r.rawInUnion = r.sumSingles - r.sumPairs + t3;
    r.validUnion = r.validPairs && r.validSingles && r.rawInUnion <= U + 1e-9;
    r.overU = (r.validPairs && r.validSingles && r.rawInUnion > U + 1e-9) ? r.rawInUnion - U : null;
    r.validSurvey = r.validPairs && r.validSingles && r.validUnion;

    r.inUnion = r.validSurvey ? Math.max(0, r.rawInUnion) : null;
    r.onlyC = r.validSurvey ? Math.max(0, rawOnlyC) : null;
    r.onlyF = r.validSurvey ? Math.max(0, rawOnlyF) : null;
    r.onlyB = r.validSurvey ? Math.max(0, rawOnlyB) : null;
    r.exactOne = r.validSurvey ? r.onlyC + r.onlyF + r.onlyB : null;
    r.none = r.validSurvey ? Math.max(0, U - r.inUnion) : null;

    const fe = fin('exactTwo');
    const fu = fin('inUnion');
    if (fe != null) r.exactTwo = fe;
    if (fu != null) r.inUnion = fu;
    if ((fe != null || fu != null) && r.inUnion != null && r.exactTwo != null) {
      r.exactOne = r.inUnion - r.exactTwo - t3;
      r.none = U - r.inUnion;
    }

    const cl = { ...r };
    if (method === 'sumPairTotals') {
      cl.exactTwo = r.sumPairs;
    } else if (method === 'subCenterOnce') {
      cl.exactTwo = r.sumPairs - t3;
    } else if (method === 'dropCenter') {
      cl.inUnion = r.sumSingles - r.sumPairs;
    } else if (method === 'subAllThree') {
      cl.inUnion = r.sumSingles - r.sumPairs - t3;
    } else if (method === 'subExactTwoOnly') {
      cl.exactOne = r.validSurvey ? r.inUnion - r.exactTwo : null;
    } else if (method === 'subRawPairsFromSingles') {
      cl.exactOne = r.validSurvey ? r.sumSingles - r.sumPairs : null;
    }

    const out = {};
    for (const key of Object.keys(cl)) out[key] = r9(cl[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._ssView = buildView(null);
    this._ssT = this._ssView.dur;
    this._ssKey = null;
    this._ssSent = true;
    this._ssLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._ssView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._ssT = play ? 0 : v.dur;
    this._ssKey = stateKey(state || {});
    this._ssSent = false;
    if (!play) this._ssSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._ssView && this._ssT < this._ssView.dur; }

  heroPoint() {
    const l = this._ssLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 220, y: 240 };
  }

  update(d) {
    if (!this._ssView || this._ssT >= this._ssView.dur) return;
    this._ssT = Math.min(this._ssView.dur, this._ssT + d);
    if (this._ssT >= this._ssView.dur) this._ssSettle();
  }

  _ssSettle() {
    if (this._ssSent || this._ssKey == null) return;
    this._ssSent = true;
    emitState(this, this._ssKey);
  }

  _ssLayout(v) {
    const shownW = this._canvas?.clientWidth || 680;
    const narrow = !!this.portrait || shownW < 460;
    const need = Math.ceil((13.0 * 680) / Math.max(200, shownW));
    const hasCol = pillsFor(v).length > 0;
    if (narrow) {
      const px = Math.min(23, Math.max(21, need));
      return {
        narrow, px, hasCol,
        board: { x: 12, y: 12, w: hasCol ? 366 : 656, h: 386 },
        col: { x: 388, y: 12, w: 280, h: 386 },
        strip: { x: 12, y: 408, w: 656, h: 98 },
      };
    }
    const px = Math.min(18, Math.max(15, need));
    return {
      narrow, px, hasCol,
      board: { x: 16, y: 14, w: hasCol ? 406 : 648, h: 384 },
      col: { x: 432, y: 14, w: 232, h: 384 },
      strip: { x: 16, y: 410, w: 648, h: 96 },
    };
  }

  draw(ctx, c) {
    const v = this._ssView;
    const u = v.dur > 0 ? Math.min(1, this._ssT / v.dur) : 1;
    const Ly = this._ssLayout(v);
    this._ssLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._ssBoard(ctx, c, v, Ly, u);
    this._ssColumn(ctx, c, v, Ly, u);
    this._ssHeadcountBar(ctx, c, v, Ly, u);
  }

  /** Hero: school sports survey pinboard with universal-set frame U, three overlapping rings, and none pocket. */
  _ssBoard(ctx, c, v, Ly, u) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const popAt = (at) => (playing ? outBack(clamp01((u - at) / 0.24)) : 1);
    const chg = v.changed || {};
    const gh = v.ghost;

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    // Top legend bar: C, F, B, all 3 (and 'given' dashed chip in what-if)
    const legSz = Ly.narrow ? 16 : Math.max(14, size - 2);
    const ch = chipSize(ctx, c, 'Xy', legSz).h;
    const legItems = [
      { text: 'C=' + fmt(P.a), col: chg.a ? c.s5ink : c.s1 },
      { text: 'F=' + fmt(P.b), col: chg.b ? c.s5ink : c.s2 },
      { text: 'B=' + fmt(P.c), col: chg.c ? c.s5ink : c.s4 },
      { text: 'all 3=' + fmt(P.t), col: chg.t ? c.s5ink : c.stroke },
    ];
    if (gh) legItems.push({ text: 'given', col: c.labelMuted, outline: true });

    let hx = B.x + 10, hy = B.y + 8 + ch / 2;
    const legRows = [];
    for (const it of legItems) {
      const w = chipSize(ctx, c, it.text, legSz).w;
      if (hx > B.x + 10 && hx + w > B.x + B.w - 10) { hx = B.x + 10; hy += ch + 5; }
      legRows.push({ ...it, x: hx, y: hy });
      hx += w + 6;
    }
    for (const it of legRows) {
      if (it.outline) outlineChip(ctx, c, it.text, it.x, it.y, legSz, it.col);
      else pill(ctx, c, it.text, it.x, it.y, { bg: it.col, size: legSz, align: 'left' });
    }

    // Graph-paper pinboard mat underneath the legend
    const matX = B.x + 10, matW = B.w - 20;
    const matY = hy + ch / 2 + 7;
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

    // Universal set U frame inside the mat
    const isSetup = !v.method && solved === 0;
    const uX = matX + 8, uY = matY + 8;
    const uW = matW - 16, uH = matH - 16;
    const popMain = popAt(0.2);
    const ghostK = v.wrong ? popAt(0.58) : 1;
    const overflowU = !isSetup && !t.validUnion && t.validPairs && t.validSingles && (v.mstep !== 's1' || v.shown === 'end');

    // U frame card
    ctx.save();
    rr(ctx, uX, uY + 3, uW, uH - 3, 12);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.45);
    ctx.fill();
    rr(ctx, uX, uY, uW, uH - 2, 12);
    ctx.fillStyle = overflowU ? mix(c.bgSurface, c.bad, 0.1) : c.bgSurface;
    ctx.fill();
    rr(ctx, uX, uY, uW, uH - 2, 12);
    ctx.lineWidth = overflowU ? 3 : 2;
    ctx.strokeStyle = overflowU ? c.bad : alpha(c.stroke, 0.9);
    ctx.stroke();
    ctx.restore();

    // Top row inside U frame: U = 120 badge (left) and active step verdict chip (right)
    const uSz = Ly.narrow ? 15 : Math.max(14, size - 2);
    const uCh = chipSize(ctx, c, 'U=120', uSz).h;
    const topChipY = uY + 5 + uCh / 2;
    pill(ctx, c, 'U = ' + fmt(P.U), uX + 8, topChipY, { bg: chg.U ? c.s5ink : c.stroke, size: uSz, align: 'left' });

    let topRight = null;
    if (!isSetup) {
      if (dr === 'subCenterEachPair') {
        if (!t.validPairs) topRight = { text: 'no valid pairs', col: c.bad };
        else {
          const ex2Chg = !!(gh && gh.t.exactTwo !== t.exactTwo);
          topRight = { text: 'exact 2 = ' + fmt(t.exactTwo), col: ex2Chg ? c.s5ink : c.s3 };
        }
      } else if (dr === 'sumPairTotals' || dr === 'subCenterOnce') {
        topRight = { text: 'claim = ' + fmt(cl.exactTwo) + '!', col: c.bad, tilt: -0.06 };
      } else if (dr === 'inclExcl') {
        if (!t.validSurvey) topRight = { text: 'no valid survey', col: c.bad };
        else {
          const uChg = !!(gh && gh.t.inUnion !== t.inUnion);
          topRight = { text: 'union = ' + fmt(t.inUnion), col: uChg ? c.s5ink : c.s3 };
        }
      } else if (dr === 'dropCenter' || dr === 'subAllThree') {
        topRight = { text: 'claim = ' + fmt(cl.inUnion) + '!', col: c.bad, tilt: -0.06 };
      } else if (dr === 'subTwoAndAll') {
        if (!t.validSurvey) topRight = { text: 'no valid survey', col: c.bad };
        else {
          const ex1Chg = !!(gh && gh.t.exactOne !== t.exactOne);
          topRight = { text: 'exact 1 = ' + fmt(t.exactOne), col: ex1Chg ? c.s5ink : c.s3 };
        }
      } else if (dr === 'subExactTwoOnly' || dr === 'subRawPairsFromSingles') {
        if (!t.validSurvey) topRight = { text: 'no valid survey', col: c.bad };
        else topRight = { text: 'claim = ' + fmt(cl.exactOne) + '!', col: c.bad, tilt: -0.06 };
      }
    }
    if (topRight) {
      ctx.save();
      const rm = chipSize(ctx, c, topRight.text, uSz);
      const rx = uX + uW - 8 - rm.w / 2;
      ctx.translate(rx, topChipY);
      if (topRight.tilt) ctx.rotate(topRight.tilt * Math.min(1, popMain));
      pill(ctx, c, topRight.text, 0, 0, { bg: topRight.col, size: uSz, align: 'center' });
      ctx.restore();
    }

    // Three-ring equilateral geometry inside the U frame
    const pocketH = Math.max(26, uSz + 10);
    const ringTop = uY + uCh + 10;
    const ringBot = uY + uH - pocketH - 8;
    const ringH = Math.max(120, ringBot - ringTop);
    const R = Math.max(38, Math.min(ringH / 2.86, uW / 3.12));
    const d = R * 0.56;
    const midX = uX + uW * 0.5;
    const cy = ringTop + ringH * 0.49;

    const cC = { x: midX - d * 0.866, y: cy - d * 0.50 };
    const cF = { x: midX + d * 0.866, y: cy - d * 0.50 };
    const cB = { x: midX, y: cy + d };

    Ly.heroX = midX;
    Ly.heroY = cy;

    // Region highlight modes
    const showUnionGlow = dr === 'inclExcl' && t.validSurvey;
    const showSingleFocus = (dr === 'subTwoAndAll' || dr === 'subExactTwoOnly' || dr === 'subRawPairsFromSingles') && t.validSurvey;
    const showPairFocus = (dr === 'subCenterEachPair' || dr === 'sumPairTotals' || dr === 'subCenterOnce') && t.validPairs;
    const centerBad = dr === 'sumPairTotals' || dr === 'subCenterOnce' || dr === 'dropCenter' || dr === 'subAllThree' || dr === 'subExactTwoOnly' || (!isSetup && !t.validPairs);
    const pairsBad = dr === 'subRawPairsFromSingles' && t.validSurvey;

    // Base fills for the 3 rings
    const drawCircleFill = (pt, col, op) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, R, 0, Math.PI * 2);
      ctx.fillStyle = alpha(col, op);
      ctx.fill();
      ctx.restore();
    };
    const baseOp = showSingleFocus ? 0.28 : (showUnionGlow ? 0.22 : 0.14);
    drawCircleFill(cC, showUnionGlow ? c.s3 : (chg.a ? c.s5ink : c.s1), baseOp);
    drawCircleFill(cF, showUnionGlow ? c.s3 : (chg.b ? c.s5ink : c.s2), baseOp);
    drawCircleFill(cB, showUnionGlow ? c.s3 : (chg.c ? c.s5ink : c.s4), baseOp);

    // Pairwise lens fills (CF, FB, CB)
    const drawLens = (p1, p2, fillCol, doHatch, hatchCol) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(p1.x, p1.y, R, 0, Math.PI * 2);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(p2.x, p2.y, R, 0, Math.PI * 2);
      ctx.fillStyle = fillCol;
      ctx.fill();
      if (doHatch) {
        ctx.clip();
        hatch(ctx, hatchCol, midX - R * 2, cy - R * 2, R * 4, R * 4, 8);
      }
      ctx.beginPath();
      ctx.restore();
    };

    if (showPairFocus) {
      const pairCol = dr === 'subCenterEachPair' ? ((gh && gh.t.exactTwo !== t.exactTwo) ? c.s5ink : c.s3) : c.bad;
      const op = dr === 'subCenterEachPair' ? 0.34 : 0.20;
      drawLens(cC, cF, alpha(pairCol, op), false, null);
      drawLens(cF, cB, alpha(pairCol, op), false, null);
      drawLens(cC, cB, alpha(pairCol, op), false, null);
    } else if (pairsBad) {
      drawLens(cC, cF, alpha(c.bad, 0.26), true, alpha(c.bad, 0.65));
      drawLens(cF, cB, alpha(c.bad, 0.26), true, alpha(c.bad, 0.65));
      drawLens(cC, cB, alpha(c.bad, 0.26), true, alpha(c.bad, 0.65));
    } else if (showSingleFocus) {
      // Mask out the pair petals so only the 3 single-sport zones glow
      const maskCol = mix(c.bgSurface, c.stroke, 0.08);
      drawLens(cC, cF, maskCol, false, null);
      drawLens(cF, cB, maskCol, false, null);
      drawLens(cC, cB, maskCol, false, null);
    }

    // Triple-overlap center fill / hatch
    ctx.save();
    ctx.beginPath();
    ctx.arc(cC.x, cC.y, R, 0, Math.PI * 2);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(cF.x, cF.y, R, 0, Math.PI * 2);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(cB.x, cB.y, R, 0, Math.PI * 2);
    if (centerBad) {
      ctx.fillStyle = alpha(c.bad, 0.30);
      ctx.fill();
      ctx.clip();
      hatch(ctx, alpha(c.bad, 0.72), midX - R, cy - R, R * 2, R * 2, 7);
    } else if (dr === 'subCenterEachPair' || dr === 'subTwoAndAll') {
      ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.10);
      ctx.fill();
    } else if (showUnionGlow) {
      ctx.fillStyle = alpha(c.s3, 0.36);
      ctx.fill();
    } else {
      ctx.fillStyle = alpha(c.stroke, 0.14);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.restore();

    // Overflow ribbon on right wall of U frame when union exceeds U
    if (overflowU) {
      const ovW = Math.min(24, uW * 0.10);
      ctx.save();
      rr(ctx, uX + uW - ovW, ringTop + 4, ovW + 3, ringH - 8, 6);
      ctx.fillStyle = alpha(c.bad, 0.24);
      ctx.fill();
      hatch(ctx, alpha(c.bad, 0.7), uX + uW - ovW, ringTop + 4, ovW + 3, ringH - 8, 8);
      rr(ctx, uX + uW - ovW, ringTop + 4, ovW + 3, ringH - 8, 6);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.bad;
      ctx.stroke();
      ctx.restore();
    }

    // Crisp outer rims for all 3 rings
    const drawRim = (pt, col) => {
      ctx.save();
      ctx.lineWidth = (showUnionGlow || showSingleFocus) ? 3 : 2.5;
      ctx.strokeStyle = overflowU ? c.bad : (showUnionGlow ? c.s3 : col);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };
    drawRim(cC, chg.a ? c.s5ink : c.s1);
    drawRim(cF, chg.b ? c.s5ink : c.s2);
    drawRim(cB, chg.c ? c.s5ink : c.s4);

    // Compact ring corner labels (C, F, B) outside each outer arc, clamped inside U frame
    ctx.save();
    ctx.font = font(c, 800, Math.max(14, uSz));
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.fillStyle = chg.a ? c.s5ink : darken(c.s1, 0.22);
    ctx.fillText('C', Math.max(uX + 20, cC.x - R * 0.78), cC.y - R * 0.60);
    ctx.textAlign = 'left';
    ctx.fillStyle = chg.b ? c.s5ink : darken(c.s2, 0.22);
    ctx.fillText('F', Math.min(uX + uW - 20, cF.x + R * 0.78), cF.y - R * 0.60);
    ctx.textAlign = 'left';
    ctx.fillStyle = chg.c ? c.s5ink : darken(c.s4, 0.22);
    ctx.fillText('B', Math.min(uX + uW - 20, cB.x + R * 0.86), cB.y + R * 0.60);
    ctx.restore();

    // 7 inside region tag anchor coordinates
    const pCenter = { x: midX, y: cy + d * 0.04 };
    const pCF = { x: midX, y: cy - d * 0.96 };
    const pFB = { x: midX + d * 0.86, y: cy + d * 0.50 };
    const pCB = { x: midX - d * 0.86, y: cy + d * 0.50 };
    const pC = { x: cC.x - R * 0.36, y: cC.y - R * 0.14 };
    const pF = { x: cF.x + R * 0.36, y: cF.y - R * 0.14 };
    const pB = { x: cB.x, y: cB.y + R * 0.48 };

    const tagSz = Ly.narrow ? 14 : 13;

    if (isSetup) {
      // Setup: show ONLY given center t; all other 6 inside regions are mystery '?'
      drawRegionTag(ctx, c, pC.x, pC.y, '?', c.bgSurface, tagSz, { mystery: true });
      drawRegionTag(ctx, c, pF.x, pF.y, '?', c.bgSurface, tagSz, { mystery: true });
      drawRegionTag(ctx, c, pB.x, pB.y, '?', c.bgSurface, tagSz, { mystery: true });
      drawRegionTag(ctx, c, pCF.x, pCF.y, '?', c.bgSurface, tagSz, { mystery: true });
      drawRegionTag(ctx, c, pFB.x, pFB.y, '?', c.bgSurface, tagSz, { mystery: true });
      drawRegionTag(ctx, c, pCB.x, pCB.y, '?', c.bgSurface, tagSz, { mystery: true });
      drawRegionTag(ctx, c, pCenter.x, pCenter.y, fmt(P.t), chg.t ? c.s5ink : c.stroke, tagSz, { soft: true, ink: c.label });
    } else if (!t.validPairs) {
      // Impossible center > pair regime
      drawRegionTag(ctx, c, pCenter.x, pCenter.y, fmt(P.t) + ' > ' + fmt(t.minPair) + '!', c.bad, tagSz, { scale: popMain });
    } else if (dr === 'subCenterEachPair') {
      const pCol = (gh && gh.t.exactTwo !== t.exactTwo) ? c.s5ink : c.s3;
      drawRegionTag(ctx, c, pC.x, pC.y, '?', c.bgSurface, tagSz, { mystery: true });
      drawRegionTag(ctx, c, pF.x, pF.y, '?', c.bgSurface, tagSz, { mystery: true });
      drawRegionTag(ctx, c, pB.x, pB.y, '?', c.bgSurface, tagSz, { mystery: true });
      drawRegionTag(ctx, c, pCF.x, pCF.y, fmt(t.onlyCF), pCol, tagSz, { scale: popMain });
      drawRegionTag(ctx, c, pFB.x, pFB.y, fmt(t.onlyFB), pCol, tagSz, { scale: popMain });
      drawRegionTag(ctx, c, pCB.x, pCB.y, fmt(t.onlyCB), pCol, tagSz, { scale: popMain });
      drawRegionTag(ctx, c, pCenter.x, pCenter.y, fmt(P.t), c.bgSurface, tagSz, { ghost: true });
    } else if (dr === 'sumPairTotals' || dr === 'subCenterOnce') {
      const mult = dr === 'sumPairTotals' ? '3' : '2';
      drawRegionTag(ctx, c, pC.x, pC.y, '?', c.bgSurface, tagSz, { mystery: true });
      drawRegionTag(ctx, c, pF.x, pF.y, '?', c.bgSurface, tagSz, { mystery: true });
      drawRegionTag(ctx, c, pB.x, pB.y, '?', c.bgSurface, tagSz, { mystery: true });
      drawRegionTag(ctx, c, pCF.x, pCF.y, fmt(P.ab), alpha(c.bad, 0.22), tagSz, { soft: true, ink: c.bad });
      drawRegionTag(ctx, c, pFB.x, pFB.y, fmt(P.bc), alpha(c.bad, 0.22), tagSz, { soft: true, ink: c.bad });
      drawRegionTag(ctx, c, pCB.x, pCB.y, fmt(P.ca), alpha(c.bad, 0.22), tagSz, { soft: true, ink: c.bad });
      drawRegionTag(ctx, c, pCenter.x, pCenter.y, mult + TIMES + fmt(P.t) + '!', c.bad, tagSz, { tilt: -0.08, scale: popMain });
    } else if (!t.validSurvey && !v.wrong) {
      // Impossible union > U or negative single-only regime in s2/s3/end
      const msg = !t.validUnion ? fmt(t.rawInUnion) + ' > ' + fmt(P.U) : 'impossible';
      drawRegionTag(ctx, c, pCenter.x, pCenter.y, msg, c.bad, tagSz, { scale: popMain });
    } else if (dr === 'inclExcl') {
      const uCol = (gh && gh.t.inUnion !== t.inUnion) ? c.s5ink : c.s3;
      drawRegionTag(ctx, c, pC.x, pC.y, fmt(t.onlyC), alpha(c.s1, 0.24), tagSz, { soft: true, ink: c.label });
      drawRegionTag(ctx, c, pF.x, pF.y, fmt(t.onlyF), alpha(c.s2, 0.24), tagSz, { soft: true, ink: c.label });
      drawRegionTag(ctx, c, pB.x, pB.y, fmt(t.onlyB), alpha(c.s4, 0.24), tagSz, { soft: true, ink: c.label });
      drawRegionTag(ctx, c, pCF.x, pCF.y, fmt(t.onlyCF), alpha(uCol, 0.25), tagSz, { soft: true, ink: c.label });
      drawRegionTag(ctx, c, pFB.x, pFB.y, fmt(t.onlyFB), alpha(uCol, 0.25), tagSz, { soft: true, ink: c.label });
      drawRegionTag(ctx, c, pCB.x, pCB.y, fmt(t.onlyCB), alpha(uCol, 0.25), tagSz, { soft: true, ink: c.label });
      drawRegionTag(ctx, c, pCenter.x, pCenter.y, fmt(P.t), uCol, tagSz, { scale: popMain });
    } else if (dr === 'dropCenter' || dr === 'subAllThree') {
      const cTxt = dr === 'dropCenter' ? '0' + TIMES + '!' : MINUS.trim() + fmt(P.t) + '!';
      drawRegionTag(ctx, c, pC.x, pC.y, fmt(t.onlyC), alpha(c.s1, 0.18), tagSz, { soft: true, ink: c.label });
      drawRegionTag(ctx, c, pF.x, pF.y, fmt(t.onlyF), alpha(c.s2, 0.18), tagSz, { soft: true, ink: c.label });
      drawRegionTag(ctx, c, pB.x, pB.y, fmt(t.onlyB), alpha(c.s4, 0.18), tagSz, { soft: true, ink: c.label });
      drawRegionTag(ctx, c, pCF.x, pCF.y, fmt(t.onlyCF), alpha(c.stroke, 0.12), tagSz, { soft: true, ink: c.label });
      drawRegionTag(ctx, c, pFB.x, pFB.y, fmt(t.onlyFB), alpha(c.stroke, 0.12), tagSz, { soft: true, ink: c.label });
      drawRegionTag(ctx, c, pCB.x, pCB.y, fmt(t.onlyCB), alpha(c.stroke, 0.12), tagSz, { soft: true, ink: c.label });
      drawRegionTag(ctx, c, pCenter.x, pCenter.y, cTxt, c.bad, tagSz, { tilt: -0.08, scale: popMain });
    } else if (dr === 'subTwoAndAll') {
      const cChg = !!(gh && gh.t.onlyC !== t.onlyC);
      const fChg = !!(gh && gh.t.onlyF !== t.onlyF);
      const bChg = !!(gh && gh.t.onlyB !== t.onlyB);
      drawRegionTag(ctx, c, pC.x, pC.y, fmt(t.onlyC), cChg ? c.s5ink : c.s1, tagSz, { scale: popMain });
      drawRegionTag(ctx, c, pF.x, pF.y, fmt(t.onlyF), fChg ? c.s5ink : c.s2, tagSz, { scale: popMain });
      drawRegionTag(ctx, c, pB.x, pB.y, fmt(t.onlyB), bChg ? c.s5ink : c.s4, tagSz, { scale: popMain });
      drawRegionTag(ctx, c, pCF.x, pCF.y, fmt(t.onlyCF), c.bgSurface, tagSz, { ghost: true });
      drawRegionTag(ctx, c, pFB.x, pFB.y, fmt(t.onlyFB), c.bgSurface, tagSz, { ghost: true });
      drawRegionTag(ctx, c, pCB.x, pCB.y, fmt(t.onlyCB), c.bgSurface, tagSz, { ghost: true });
      drawRegionTag(ctx, c, pCenter.x, pCenter.y, fmt(P.t), c.bgSurface, tagSz, { ghost: true });
    } else if (dr === 'subExactTwoOnly' && t.validSurvey) {
      drawRegionTag(ctx, c, pC.x, pC.y, fmt(t.onlyC), c.s1, tagSz, { scale: popMain });
      drawRegionTag(ctx, c, pF.x, pF.y, fmt(t.onlyF), c.s2, tagSz, { scale: popMain });
      drawRegionTag(ctx, c, pB.x, pB.y, fmt(t.onlyB), c.s4, tagSz, { scale: popMain });
      drawRegionTag(ctx, c, pCF.x, pCF.y, fmt(t.onlyCF), c.bgSurface, tagSz, { ghost: true });
      drawRegionTag(ctx, c, pFB.x, pFB.y, fmt(t.onlyFB), c.bgSurface, tagSz, { ghost: true });
      drawRegionTag(ctx, c, pCB.x, pCB.y, fmt(t.onlyCB), c.bgSurface, tagSz, { ghost: true });
      drawRegionTag(ctx, c, pCenter.x, pCenter.y, '+' + fmt(P.t) + '!', c.bad, tagSz, { tilt: -0.08, scale: popMain });
    } else if (dr === 'subRawPairsFromSingles' && t.validSurvey) {
      drawRegionTag(ctx, c, pC.x, pC.y, fmt(t.onlyC), c.s1, tagSz, { scale: popMain });
      drawRegionTag(ctx, c, pF.x, pF.y, fmt(t.onlyF), c.s2, tagSz, { scale: popMain });
      drawRegionTag(ctx, c, pB.x, pB.y, fmt(t.onlyB), c.s4, tagSz, { scale: popMain });
      drawRegionTag(ctx, c, pCF.x, pCF.y, '+' + fmt(t.onlyCF), c.bad, tagSz, { tilt: -0.06, scale: popMain });
      drawRegionTag(ctx, c, pFB.x, pFB.y, '+' + fmt(t.onlyFB), c.bad, tagSz, { tilt: 0.06, scale: popMain });
      drawRegionTag(ctx, c, pCB.x, pCB.y, '+' + fmt(t.onlyCB), c.bad, tagSz, { tilt: -0.06, scale: popMain });
      drawRegionTag(ctx, c, pCenter.x, pCenter.y, fmt(P.t), c.bgSurface, tagSz, { ghost: true });
    }

    // Bottom row inside U frame: recessed "none" corner pocket (right) + dashed ghost "really" chip (left on traps)
    const pockY = uY + uH - pocketH - 4;
    const showNoneVal = !isSetup && v.mstep !== 's1' && !(v.shown === 's1' && !v.method) && t.validSurvey;
    const pockTxt = 'none: ' + (showNoneVal ? fmt(t.none) : '?');
    const pm = chipSize(ctx, c, pockTxt, uSz);
    const pockW = pm.w + 12;
    const pockX = uX + uW - pockW - 8;
    const pockGood = dr === 'inclExcl' && t.validSurvey;

    ctx.save();
    rr(ctx, pockX, pockY, pockW, pocketH, 8);
    ctx.fillStyle = pockGood ? alpha(c.s3, 0.16) : c.raised;
    ctx.fill();
    rr(ctx, pockX, pockY, pockW, pocketH, 8);
    ctx.lineWidth = 2;
    ctx.strokeStyle = pockGood ? c.s3 : alpha(c.stroke, 0.75);
    if (pockGood || !showNoneVal) ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = font(c, 800, uSz);
    ctx.fillStyle = showNoneVal ? c.label : c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pockTxt, pockX + pockW / 2, pockY + pocketH / 2 + 1);
    ctx.restore();

    // Bottom-left inside U frame: dashed ghost "really ..." on traps, or given world summary in what-if
    let botLeftTxt = null;
    if (v.wrong && ghostK > 0.05) {
      if ((dr === 'sumPairTotals' || dr === 'subCenterOnce') && t.validPairs) botLeftTxt = 'really ' + fmt(t.exactTwo);
      else if ((dr === 'dropCenter' || dr === 'subAllThree') && t.validSurvey) botLeftTxt = 'really ' + fmt(t.inUnion);
      else if ((dr === 'subExactTwoOnly' || dr === 'subRawPairsFromSingles') && t.validSurvey) botLeftTxt = 'really ' + fmt(t.exactOne);
    } else if (gh && !v.method && v.shown === 'end' && gh.t.validSurvey) {
      botLeftTxt = 'given: ' + fmt(gh.t.exactOne);
    }
    if (botLeftTxt) {
      const bm = chipSize(ctx, c, botLeftTxt, Math.max(13, uSz - 1));
      if (uX + 8 + bm.w + 8 <= pockX) {
        outlineChip(ctx, c, botLeftTxt, uX + 8, pockY + pocketH / 2, Math.max(13, uSz - 1), c.label);
      }
    }
  }

  /** Working: rimmed notebook card with numbered step badges ("really" row outlined dashed). */
  _ssColumn(ctx, c, v, Ly, u) {
    let items = pillsFor(v);
    if (!items.length) return;
    const { x, y: cy0, w: cw, h: chh } = Ly.col;
    const size = Ly.px, lineH = size + 5, gap = 7;
    const tabH = size + 14;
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

    const bub = Math.round(size * 0.54);
    const textX = x + 10 + bub * 2 + 8;
    const textW = x + cw - 10 - textX;
    ctx.save();
    ctx.font = font(c, 700, size);
    for (const it of items) {
      it.lines = wrap(ctx, it.t, textW);
      it.h = (it.lines.length - 1) * lineH + size + 10;
    }
    ctx.restore();

    const y0 = cy0 + tabH + 8, lim = cy0 + chh - 8;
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

  /** Bottom zone: setup shows 4 rimmed given summary tiles; active steps show a rimmed headcount bar. */
  _ssHeadcountBar(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    // Setup: 4 rimmed summary tiles (zero answer leaks)
    if (!v.method && v.solved === 0) {
      const gap = 8;
      const tileW = Math.floor((S.w - gap * 3) / 4);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Surveyed U', val: fmt(P.U), col: c.stroke },
        { title: 'C / F / B', val: fmt(P.a) + ' / ' + fmt(P.b) + ' / ' + fmt(P.c), col: c.s1 },
        { title: 'Pairs', val: fmt(P.ab) + ' / ' + fmt(P.bc) + ' / ' + fmt(P.ca), col: c.s2 },
        { title: 'All three', val: fmt(P.t), col: c.s4 },
      ];
      cards.forEach((cd, i) => {
        const cx0 = S.x + i * (tileW + gap);
        sheet(ctx, c, cx0, S.y, tileW, tileH, 14, mix(c.bgSurface, cd.col, 0.14));
        ctx.font = font(c, 700, Math.max(14, size - 2));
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

    // Active step / solved / what-if: rimmed Headcount Partition Bar
    const L = barSpecOf(v, c);
    const playing = v.dur > 0 && u < 1;
    const grow = playing ? easeOut(clamp01((u - 0.4) / 0.38)) : 1;
    const ghostA = playing ? clamp01((u - 0.62) / 0.22) : 1;

    sheet(ctx, c, S.x, S.y, S.w, S.h - 6, 14, c.bgSurface);

    const hy = S.y + 8 + size * 0.55;
    ctx.font = font(c, 800, Math.max(14, size - 1));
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
    const hasGhostTrack = !!(L.trueSegs && L.trueSegs.length);
    const by = S.y + (hasGhostTrack ? 42 : 47);
    const bh = hasGhostTrack ? 24 : 28;

    const sum = L.segs.reduce((s, q) => s + Math.max(0, q.val), 0);
    const tsum = hasGhostTrack ? L.trueSegs.reduce((s, q) => s + Math.max(0, q.val), 0) : 0;
    const denom = Math.max(L.cap, sum, tsum, 1);
    const k = bw / denom;

    // Recessed track
    rr(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    // Active segments
    let curX = bx;
    for (const q of L.segs) {
      const sw = Math.max(0, q.val) * k * grow;
      if (sw < 1) continue;
      ctx.save();
      rr(ctx, curX, by + 2, sw, bh, 7);
      ctx.fillStyle = darken(q.col, 0.35);
      ctx.fill();
      rr(ctx, curX, by, sw, bh - 2, 7);
      ctx.fillStyle = q.col;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = darken(q.col, 0.35);
      ctx.stroke();
      if (sw > 14) {
        ctx.strokeStyle = alpha(lighten(q.col, 0.55), 0.7);
        ctx.beginPath();
        ctx.moveTo(curX + 6, by + 4);
        ctx.lineTo(curX + Math.min(sw - 6, 48), by + 4);
        ctx.stroke();
      }
      ctx.restore();
      curX += sw;
    }

    // Overflow past cap: hatched in --sim-bad
    if (L.capMark && sum * grow > L.cap + 1e-9) {
      const xo = bx + L.cap * k;
      const xe = bx + sum * grow * k;
      if (xe - xo > 2) {
        ctx.save();
        rr(ctx, xo, by, xe - xo, bh - 2, 6);
        ctx.clip();
        ctx.fillStyle = alpha(c.bad, 0.38);
        ctx.fillRect(xo, by, xe - xo, bh);
        hatch(ctx, darken(c.bad, 0.25), xo, by, xe - xo, bh, 8);
        ctx.restore();
      }
    }

    // Dashed ghost track underneath
    if (hasGhostTrack && ghostA > 0.02) {
      ctx.save();
      ctx.globalAlpha *= ghostA;
      let tx0 = bx;
      const gy = by + bh + 4, ghH = 10;
      for (const q of L.trueSegs) {
        const sw = Math.max(0, q.val) * k;
        if (sw >= 2) dashRect(ctx, L.ghostMuted ? c.labelMuted : c.label, tx0, gy, sw, ghH);
        tx0 += sw;
      }
      ctx.restore();
    }

    // Goalpost pin at cap
    if (L.capMark) {
      const xm = Math.min(bx + bw, Math.max(bx, bx + L.cap * k));
      ctx.save();
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xm, by - 4);
      ctx.lineTo(xm, by + bh + (hasGhostTrack ? 15 : 4));
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(xm, by - 5, 4, 0, Math.PI * 2);
      ctx.fillStyle = c.label;
      ctx.fill();
      ctx.restore();

      if (sum * grow > L.cap + 1e-9 && grow > 0.7) {
        drawBadge(ctx, c, 'cross', xm, by + bh / 2, 10, c.bad);
      }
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

/** Dashed outline chip for 'given' / truth legend tags. */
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

/** Tactile rounded count tag centered at (cx, cy) inside a Venn region. */
function drawRegionTag(ctx, c, cx, cy, text, bg, size, opt = {}) {
  const sc = opt.scale ?? 1;
  if (sc <= 0.03) return;
  ctx.save();
  ctx.font = font(c, 800, size, true);
  const tw = ctx.measureText(text).width;
  const h = Math.max(22, size + 9);
  const bw = Math.max(h + 2, tw + 12);
  ctx.translate(cx, cy);
  if (opt.tilt) ctx.rotate(opt.tilt);
  if (sc !== 1) ctx.scale(sc, sc);
  const x0 = -bw / 2, y0 = -h / 2;

  if (opt.ghost || opt.mystery) {
    rr(ctx, x0, y0, bw, h, h / 2);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = opt.mystery ? c.stroke : c.label;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = opt.mystery ? c.labelMuted : c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 1);
    ctx.restore();
    return;
  }

  if (opt.soft) {
    rr(ctx, x0, y0, bw, h, h / 2);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    rr(ctx, x0, y0, bw, h, h / 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();
    ctx.fillStyle = opt.ink || c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 1);
    ctx.restore();
    return;
  }

  rr(ctx, x0, y0 + 2.5, bw, h, h / 2);
  ctx.fillStyle = darken(bg, 0.35);
  ctx.fill();
  rr(ctx, x0, y0, bw, h, h / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = darken(bg, 0.35);
  ctx.stroke();
  ctx.fillStyle = inkOn(c, bg);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

/** One numbered line inside the working notebook card ("really" row outlined dashed). */
function workLine(ctx, c, it, num, x, y, w, textX, size, lineH, bub, a) {
  const kc = { s1: c.s1, s2: c.s2, s4: c.s4, lawn: c.s3, bad: c.bad, muted: c.stroke, cmp: c.s5ink }[it.k] || c.stroke;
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
  const bx = x + 4 + bub, by = y + 5 + size / 2;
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

/** Bottom headcount bar specification across steps 1, 2, 3, and what-if. */
function barSpecOf(v, c) {
  const { P, truth: t, claim: cl, method, mstep, solved, ghost: gh } = v;
  const seg = (val, col) => ({ val, col });

  // Step 1: exactTwo split into onlyCF + onlyFB + onlyCB
  if ((method && mstep === 's1') || (!method && solved === 1)) {
    if (!t.validPairs) {
      return {
        cap: Math.max(t.minPair, 1), capMark: true,
        segs: [seg(P.t, c.bad)],
        trueSegs: null,
        leftText: 'all 3 (' + fmt(P.t) + ') > smallest pair (' + fmt(t.minPair) + ')',
        leftShort: fmt(P.t) + ' > ' + fmt(t.minPair) + ' (impossible)',
        leftBad: true,
        rightText: 'no valid pairs',
        rightBad: true,
      };
    }
    const truePairs = [seg(t.onlyCF, c.s1), seg(t.onlyFB, c.s2), seg(t.onlyCB, c.s4)];
    if (!v.wrong) {
      return {
        cap: Math.max(t.exactTwo, 1), capMark: true, segs: truePairs, trueSegs: null,
        leftText: 'CF (' + fmt(t.onlyCF) + ') + FB (' + fmt(t.onlyFB) + ') + CB (' + fmt(t.onlyCB) + ')',
        leftShort: fmt(t.onlyCF) + ' + ' + fmt(t.onlyFB) + ' + ' + fmt(t.onlyCB) + ' = ' + fmt(t.exactTwo),
        rightText: 'exact 2 = ' + fmt(t.exactTwo) + NB + 'students',
      };
    }
    const extra = cl.exactTwo - t.exactTwo;
    return {
      cap: Math.max(t.exactTwo, 1), capMark: true,
      segs: [seg(t.exactTwo, c.s3), seg(extra, c.bad)],
      trueSegs: truePairs,
      leftText: 'claim ' + fmt(cl.exactTwo) + ' includes center ' + (method === 'sumPairTotals' ? '3' : '2') + TIMES,
      leftShort: 'claim ' + fmt(cl.exactTwo) + ' (really ' + fmt(t.exactTwo) + ')',
      leftBad: true,
      rightText: '+' + fmt(extra) + ' over!',
      rightBad: true,
    };
  }

  // Step 2: U split into inUnion + none
  if ((method && mstep === 's2') || (!method && solved === 2)) {
    if (!t.validSurvey) {
      const cap = !t.validPairs ? Math.max(t.minPair, 1) : P.U;
      const val = !t.validPairs ? P.t : t.rawInUnion;
      return {
        cap, capMark: true,
        segs: [seg(val, c.bad)],
        trueSegs: null,
        leftText: !t.validPairs
          ? 'all 3 (' + fmt(P.t) + ') > smallest pair (' + fmt(t.minPair) + ')'
          : 'union (' + fmt(t.rawInUnion) + ') > U (' + fmt(P.U) + ')',
        leftShort: 'counts do not fit U',
        leftBad: true,
        rightText: 'no valid survey',
        rightBad: true,
      };
    }
    const trueU = [seg(t.inUnion, c.s3), seg(t.none, c.stroke)];
    if (!v.wrong) {
      return {
        cap: P.U, capMark: true, segs: trueU, trueSegs: null,
        leftText: 'at least 1 (' + fmt(t.inUnion) + ') + none (' + fmt(t.none) + ')',
        leftShort: fmt(t.inUnion) + ' + ' + fmt(t.none) + ' = ' + fmt(P.U),
        rightText: 'U = ' + fmt(P.U) + NB + 'students',
      };
    }
    const short = t.inUnion - cl.inUnion;
    return {
      cap: t.inUnion, capMark: true,
      segs: [seg(Math.max(0, cl.inUnion), c.bad)],
      trueSegs: [seg(t.inUnion, c.s3)],
      leftText: 'claim ' + fmt(cl.inUnion) + ' misses ' + fmt(short) + ' from center',
      leftShort: 'claim ' + fmt(cl.inUnion) + ' (really ' + fmt(t.inUnion) + ')',
      leftBad: true,
      rightText: MINUS.trim() + fmt(short) + ' short!',
      rightBad: true,
    };
  }

  // Step 3 / end / what-if: exactOne split into onlyC + onlyF + onlyB
  if (!t.validSurvey) {
    const cap = !t.validPairs ? Math.max(t.minPair, 1) : P.U;
    const val = !t.validPairs ? P.t : t.rawInUnion;
    return {
      cap, capMark: true,
      segs: [seg(val, c.bad)],
      trueSegs: null,
      leftText: !t.validPairs
        ? 'all 3 (' + fmt(P.t) + ') exceeds pair total (' + fmt(t.minPair) + ')'
        : 'union (' + fmt(t.rawInUnion) + ') exceeds U (' + fmt(P.U) + ')',
      leftShort: 'impossible survey counts',
      leftBad: true,
      rightText: 'no valid split',
      rightBad: true,
    };
  }

  const cChg = !!(gh && gh.t.onlyC !== t.onlyC);
  const fChg = !!(gh && gh.t.onlyF !== t.onlyF);
  const bChg = !!(gh && gh.t.onlyB !== t.onlyB);
  const ex1Chg = !!(gh && gh.t.exactOne !== t.exactOne);
  const trueExact = [
    seg(t.onlyC, cChg ? c.s5ink : c.s1),
    seg(t.onlyF, fChg ? c.s5ink : c.s2),
    seg(t.onlyB, bChg ? c.s5ink : c.s4),
  ];
  const givenGhost = (gh && gh.t.validSurvey)
    ? [seg(gh.t.onlyC, c.labelMuted), seg(gh.t.onlyF, c.labelMuted), seg(gh.t.onlyB, c.labelMuted)]
    : null;

  if (!v.wrong) {
    return {
      cap: Math.max(t.exactOne, 1), capMark: true, segs: trueExact, trueSegs: givenGhost, ghostMuted: true,
      leftText: 'C (' + fmt(t.onlyC) + ') + F (' + fmt(t.onlyF) + ') + B (' + fmt(t.onlyB) + ')',
      leftShort: fmt(t.onlyC) + ' + ' + fmt(t.onlyF) + ' + ' + fmt(t.onlyB) + ' = ' + fmt(t.exactOne),
      rightText: 'exact 1 = ' + fmt(t.exactOne),
      rightCmp: ex1Chg,
    };
  }

  if (method === 'subExactTwoOnly') {
    return {
      cap: Math.max(t.exactOne, 1), capMark: true,
      segs: [seg(t.onlyC, c.s1), seg(t.onlyF, c.s2), seg(t.onlyB, c.s4), seg(P.t, c.bad)],
      trueSegs: [seg(t.onlyC, c.s1), seg(t.onlyF, c.s2), seg(t.onlyB, c.s4)],
      leftText: 'keeps all 3 (' + fmt(P.t) + '): ' + fmt(cl.exactOne),
      leftShort: fmt(cl.exactOne) + ' (keeps all 3)',
      leftBad: true,
      rightText: '+' + fmt(P.t) + ' over!',
      rightBad: true,
    };
  }

  // subRawPairsFromSingles
  return {
    cap: Math.max(t.exactOne, 1), capMark: true,
    segs: [seg(t.onlyC, c.s1), seg(t.onlyF, c.s2), seg(t.onlyB, c.s4), seg(t.exactTwo, c.bad)],
    trueSegs: [seg(t.onlyC, c.s1), seg(t.onlyF, c.s2), seg(t.onlyB, c.s4)],
    leftText: 'keeps exact 2 (' + fmt(t.exactTwo) + '): ' + fmt(cl.exactOne),
    leftShort: fmt(cl.exactOne) + ' (keeps pairs)',
    leftBad: true,
    rightText: '+' + fmt(t.exactTwo) + ' over!',
    rightBad: true,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if: ' + (t.validPairs ? 'exact 2 = ' + fmt(t.exactTwo) : 'no valid pairs'), 'cmp', 9);
    add('what if: ' + (t.validSurvey ? 'union = ' + fmt(t.inUnion) + ', exact 1 = ' + fmt(t.exactOne) : 'no valid survey'), 'cmp', 9);
  }

  switch (dr) {
    case 'subCenterEachPair':
      if (!t.validPairs) {
        add('all 3 = ' + fmt(P.t) + ' > min pair ' + fmt(t.minPair), 'bad', 3);
        add('no valid pair-only counts', 'bad', 3);
      } else {
        add('CF: ' + fmt(P.ab) + MINUS + fmt(P.t) + ' = ' + fmt(t.onlyCF), 's1');
        add('FB: ' + fmt(P.bc) + MINUS + fmt(P.t) + ' = ' + fmt(t.onlyFB), 's2');
        add('CB: ' + fmt(P.ca) + MINUS + fmt(P.t) + ' = ' + fmt(t.onlyCB), 's4');
        add('exact 2 = ' + fmt(t.exactTwo), 'lawn', 3);
      }
      break;
    case 'sumPairTotals':
      add('pairs: ' + fmt(P.ab) + ' + ' + fmt(P.bc) + ' + ' + fmt(P.ca) + ' = ' + fmt(cl.exactTwo), 'bad');
      add('counts all 3 (' + fmt(P.t) + ') three times', 'bad');
      add(t.validPairs ? 'really ' + fmt(t.sumPairs) + MINUS + '3' + TIMES + fmt(P.t) + ' = ' + fmt(t.exactTwo) : 'really no valid pairs', 'really', 2);
      break;
    case 'subCenterOnce':
      add('pairs' + MINUS + 'all 3: ' + fmt(t.sumPairs) + MINUS + fmt(P.t) + ' = ' + fmt(cl.exactTwo), 'bad');
      add('still counts all 3 (' + fmt(P.t) + ') twice', 'bad');
      add(t.validPairs ? 'really ' + fmt(t.sumPairs) + MINUS + '3' + TIMES + fmt(P.t) + ' = ' + fmt(t.exactTwo) : 'really no valid pairs', 'really', 2);
      break;
    case 'inclExcl':
      add('singles: ' + fmt(P.a) + ' + ' + fmt(P.b) + ' + ' + fmt(P.c) + ' = ' + fmt(t.sumSingles), 'muted');
      add('pairs: ' + fmt(P.ab) + ' + ' + fmt(P.bc) + ' + ' + fmt(P.ca) + ' = ' + fmt(t.sumPairs), 'muted');
      if (!t.validSurvey) {
        if (!t.validPairs) add('all 3 (' + fmt(P.t) + ') > min pair (' + fmt(t.minPair) + ')', 'bad', 3);
        else if (!t.validUnion) add('union ' + fmt(t.rawInUnion) + ' > U (' + fmt(P.U) + ')', 'bad', 3);
        else add('single-only region negative', 'bad', 3);
      } else {
        add(fmt(t.sumSingles) + MINUS + fmt(t.sumPairs) + ' + ' + fmt(P.t) + ' = ' + fmt(t.inUnion), 'lawn', 3);
      }
      break;
    case 'dropCenter':
      add('singles' + MINUS + 'pairs = ' + fmt(t.sumSingles) + MINUS + fmt(t.sumPairs) + ' = ' + fmt(cl.inUnion), 'bad');
      add('counts all 3 (' + fmt(P.t) + ') zero times', 'bad');
      add(t.validSurvey ? 'really add +' + fmt(P.t) + ' = ' + fmt(t.inUnion) : 'really no valid survey', 'really', 2);
      break;
    case 'subAllThree':
      add(fmt(t.sumSingles) + MINUS + fmt(t.sumPairs) + MINUS + fmt(P.t) + ' = ' + fmt(cl.inUnion), 'bad');
      add('subtracts center a 4th time', 'bad');
      add(t.validSurvey ? 'really +' + fmt(P.t) + ' gives ' + fmt(t.inUnion) : 'really no valid survey', 'really', 2);
      break;
    case 'subTwoAndAll':
      if (!t.validSurvey) {
        add('no valid union from (b)', 'bad', 3);
        add('exact-one count cannot be found', 'bad', 3);
      } else {
        add('union = ' + fmt(t.inUnion) + ', exact 2 = ' + fmt(t.exactTwo), 'muted');
        add(fmt(t.inUnion) + MINUS + fmt(t.exactTwo) + MINUS + fmt(P.t) + ' = ' + fmt(t.exactOne), 'lawn', 3);
        add('check: ' + fmt(t.onlyC) + ' + ' + fmt(t.onlyF) + ' + ' + fmt(t.onlyB) + ' = ' + fmt(t.exactOne), 's1', 2);
      }
      break;
    case 'subExactTwoOnly':
      if (!t.validSurvey) {
        add('no valid survey in this world', 'bad', 3);
      } else {
        add(fmt(t.inUnion) + MINUS + fmt(t.exactTwo) + ' = ' + fmt(cl.exactOne), 'bad');
        add('still keeps ' + fmt(P.t) + ' in all three', 'bad');
        add('really ' + fmt(cl.exactOne) + MINUS + fmt(P.t) + ' = ' + fmt(t.exactOne), 'really', 2);
      }
      break;
    case 'subRawPairsFromSingles':
      if (!t.validSurvey) {
        add('no valid survey in this world', 'bad', 3);
      } else {
        add(fmt(t.sumSingles) + MINUS + fmt(t.sumPairs) + ' = ' + fmt(cl.exactOne), 'bad');
        add('still keeps ' + fmt(t.exactTwo) + ' in exact 2', 'bad');
        add('really ' + fmt(t.onlyC) + ' + ' + fmt(t.onlyF) + ' + ' + fmt(t.onlyB) + ' = ' + fmt(t.exactOne), 'really', 2);
      }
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

/** Clipped diagonal hatch helper: always resets current path before restore so caller strokes never bleed. */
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
  const P = { ...SportsSurveyScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(SportsSurveyScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return SportsSurveyScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && SportsSurveyScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? SportsSurveyScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['subCenterEachPair', 'inclExcl', 'subTwoAndAll'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && SportsSurveyScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: SportsSurveyScene.METHODS[cs.method].step };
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
