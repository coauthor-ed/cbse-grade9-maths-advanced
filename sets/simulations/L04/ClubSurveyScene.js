/**
 * ClubSurveyScene - q-l04-p01, school club sign-up survey solved by two-set counting.
 * A school surveys U students about joining two after-school clubs:
 *   Robotics (R): a students
 *   Drama (D): b students
 *   Neither club: z students
 * The decision-problem@1 plugin drives it by a plain state: applyState({ params, upTo, run, compare, play }).
 * Hero: "club sign-up pinboard". A graph-paper pinboard holds a rimmed universal-set frame U with two overlapping
 * club rings (Robotics R on the left, Drama D on the right) and a recessed "neither" corner pocket:
 *   setup (start/s1 with no method): shows only the given frame U, club counts R and D, neither pocket z, and
 *       dashed mystery "?" tags inside the three club regions (zero answer leaks).
 *   s1  at least one club n(R U D): subNeither walls off the neither pocket and lights the union cleanly.
 *       Trap addBothSets pushes the two rings past the U frame wall (hatched overflow in --sim-bad);
 *       trap useTotalU sweeps the neither pocket into the union (hatched --sim-bad pocket).
 *   s2  both clubs n(R n D): unionOvershoot lights the central lens with the exact overlap (or separates the rings
 *       when overlap is 0, or flags an impossible conflict when n(R U D) cannot fit the club counts).
 *       Trap subGroupSizes shows a red difference bracket |a - b| that makes the union exceed n(R U D);
 *       trap subFromTotalU absorbs the neither pocket into the union.
 *   s3  exactly one club: subOverlapBoth lights both outer crescents (R only and D only) and masks the central lens.
 *       Trap subOverlapOnce keeps the central lens hatched in --sim-bad inside the claim;
 *       trap onlyRobotics lights only the Robotics crescent and rings the left-out Drama crescent in --sim-bad.
 *   working (right): rimmed notebook card with numbered step badges ("really" row outlined dashed).
 *   headcount bar (bottom): setup shows 4 rimmed given tiles; active steps show a rimmed headcount bar partitioning
 *       the students against U (or n(R U D)), with hatched --sim-bad overflow and a dashed truth/given track below.
 * Colour map (one concept = one colour): --sim-series-1 Robotics (R); --sim-series-2 Drama (D); --sim-series-3
 * valid union/overlap/answer highlights; --sim-bad mismatch/overflow/trap highlights; --sim-series-5-ink what-if
 * changed numbers. True / given-world references are dashed outlines in --sim-label / --sim-label-muted.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, pill, chipSize, rr, font, alpha, inkOn,
  darken, lighten, mix, outBack, drawBadge, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { stateKey, emitState } from 'simulations/base/SceneWorlds.js';

const MINUS = ' ' + String.fromCharCode(8722) + ' ';
const NEQ = ' ' + String.fromCharCode(8800) + ' ';
const NB = String.fromCharCode(160);
const UNION_TXT = 'R or D';
const INTER_TXT = 'R & D';
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = { s1: 'subNeither', s2: 'unionOvershoot', s3: 'subOverlapBoth', end: 'subOverlapBoth' };

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e4) / 1e4;
  return String(Object.is(r, -0) ? 0 : r);
};
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export class ClubSurveyScene extends SimScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A school club sign-up pinboard on graph paper. A universal set frame holds two overlapping rings for the Robotics club and the Drama club, plus a corner pocket for students in neither club. On the right, a working card lists the chosen counting method step by step. When a method differs from the truth, tilted tags, hatched regions, and dashed ghost outlines marked really show the true counts beside it. A headcount bar at the bottom splits the students across the regions against the survey total. A what-if choice redraws the pinboard for the changed numbers in the what-if colour with the original given world shown as dashed outlines.';

  static METHODS = {
    addBothSets: { step: 's1' },
    subNeither: { step: 's1' },
    useTotalU: { step: 's1' },
    subGroupSizes: { step: 's2' },
    subFromTotalU: { step: 's2' },
    unionOvershoot: { step: 's2' },
    subOverlapBoth: { step: 's3' },
    subOverlapOnce: { step: 's3' },
    onlyRobotics: { step: 's3' },
  };

  static PARAMS = { U: 80, a: 48, b: 38, z: 10 };

  static UNITS = {
    inUnion: 'students', sumAB: 'sign-ups', overU: 'students', rawBoth: 'students',
    shortBy: 'students', gapBy: 'students', both: 'students', onlyR: 'students',
    onlyD: 'students', exactOne: 'students', checkUnion: 'students', maxClub: 'students',
    absDiff: 'students',
  };

  static LABELS = {
    inUnion: 'at least one club',
    both: 'both clubs',
    onlyR: 'Robotics only',
    onlyD: 'Drama only',
    exactOne: 'exactly one club',
  };

  /**
   * Pure. No method: true survey region counts. method: what that method claims.
   * from: { inUnion, both } supports error-carried-forward (ECF) from earlier parts.
   * Returns null (never negative) for both/onlyR/onlyD/exactOne when no valid two-set layout fits.
   */
  static outcome(params = {}) {
    const p = { ...ClubSurveyScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const n = (k) => {
      const v = Number(p[k]);
      if (!Number.isFinite(v)) throw new Error('club survey outcome: param ' + k + ' is not a number');
      return v;
    };
    const U = n('U'), a = n('a'), b = n('b'), z = n('z');
    if (!(U > 0) || !(a >= 0) || !(b >= 0) || !(z >= 0) || z > U) {
      throw new Error('club survey outcome: invalid survey counts');
    }
    if (method && !ClubSurveyScene.METHODS[method]) {
      throw new Error('club survey outcome: unknown method ' + method);
    }
    const fin = (k) => (from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k])) ? Number(from[k]) : null);

    const t = {};
    t.inUnion = U - z;
    const fu = fin('inUnion');
    if (fu != null) t.inUnion = fu;

    t.sumAB = a + b;
    t.overU = Math.max(0, t.sumAB - U);
    t.maxClub = Math.max(a, b);
    t.absDiff = Math.abs(a - b);
    t.rawBoth = t.sumAB - t.inUnion;
    t.validLow = t.rawBoth >= -1e-9;
    t.validHigh = t.rawBoth <= Math.min(a, b) + 1e-9;
    t.validSurvey = t.validLow && t.validHigh;
    t.shortBy = t.validHigh ? null : t.maxClub - t.inUnion;
    t.gapBy = t.validLow ? null : t.inUnion - t.sumAB;
    t.both = t.validSurvey ? Math.max(0, t.rawBoth) : null;

    const fb = fin('both');
    if (fb != null) {
      t.both = fb;
      t.validLow = fb >= -1e-9;
      t.validHigh = fb <= Math.min(a, b) + 1e-9;
      t.validSurvey = t.validLow && t.validHigh;
    }

    t.onlyR = t.both != null ? a - t.both : null;
    t.onlyD = t.both != null ? b - t.both : null;
    t.exactOne = (t.onlyR != null && t.onlyD != null) ? t.onlyR + t.onlyD : null;
    t.checkUnion = (t.onlyR != null && t.onlyD != null && t.both != null) ? t.onlyR + t.both + t.onlyD : null;

    const c = { ...t };
    if (method === 'addBothSets') {
      c.inUnion = t.sumAB;
    } else if (method === 'useTotalU') {
      c.inUnion = U;
    } else if (method === 'subGroupSizes') {
      c.both = t.absDiff;
      c.onlyR = a - c.both;
      c.onlyD = b - c.both;
      c.checkUnion = c.onlyR + c.both + c.onlyD;
    } else if (method === 'subFromTotalU') {
      c.both = t.sumAB - U;
      c.onlyR = a - c.both;
      c.onlyD = b - c.both;
      c.checkUnion = c.onlyR + c.both + c.onlyD;
    } else if (method === 'subOverlapOnce') {
      c.exactOne = t.validSurvey ? t.sumAB - t.both : null;
    } else if (method === 'onlyRobotics') {
      c.exactOne = t.validSurvey ? t.onlyR : null;
    }

    const out = {};
    for (const key of Object.keys(c)) out[key] = r9(c[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._csView = buildView(null);
    this._csT = this._csView.dur;
    this._csKey = null;
    this._csSent = true;
    this._csLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._csView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._csT = play ? 0 : v.dur;
    this._csKey = stateKey(state || {});
    this._csSent = false;
    if (!play) this._csSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._csView && this._csT < this._csView.dur; }

  heroPoint() {
    const l = this._csLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 220, y: 240 };
  }

  update(d) {
    if (!this._csView || this._csT >= this._csView.dur) return;
    this._csT = Math.min(this._csView.dur, this._csT + d);
    if (this._csT >= this._csView.dur) this._csSettle();
  }

  _csSettle() {
    if (this._csSent || this._csKey == null) return;
    this._csSent = true;
    emitState(this, this._csKey);
  }

  _csLayout(v) {
    const shownW = this._canvas?.clientWidth || 680;
    const narrow = !!this.portrait || shownW < 460;
    const need = Math.ceil((13.2 * 680) / Math.max(200, shownW));
    const hasCol = pillsFor(v).length > 0;
    if (narrow) {
      const px = Math.min(24, Math.max(22, need));
      return {
        narrow, px, hasCol,
        board: { x: 12, y: 12, w: hasCol ? 366 : 656, h: 386 },
        col: { x: 388, y: 12, w: 280, h: 386 },
        strip: { x: 12, y: 408, w: 656, h: 98 },
      };
    }
    const px = Math.min(19, Math.max(16, need));
    return {
      narrow, px, hasCol,
      board: { x: 16, y: 14, w: hasCol ? 406 : 648, h: 384 },
      col: { x: 432, y: 14, w: 232, h: 384 },
      strip: { x: 16, y: 410, w: 648, h: 96 },
    };
  }

  draw(ctx, c) {
    const v = this._csView;
    const u = v.dur > 0 ? Math.min(1, this._csT / v.dur) : 1;
    const Ly = this._csLayout(v);
    this._csLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._csBoard(ctx, c, v, Ly, u);
    this._csColumn(ctx, c, v, Ly, u);
    this._csHeadcountBar(ctx, c, v, Ly, u);
  }

  /** Hero: school club sign-up pinboard with universal-set frame U, two overlapping club rings, and neither pocket. */
  _csBoard(ctx, c, v, Ly, u) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const popAt = (at) => (playing ? outBack(clamp01((u - at) / 0.24)) : 1);
    const chg = v.changed || {};
    const gh = v.ghost;

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    // Top legend bar: R, D, neither (and 'given' dashed chip in what-if)
    const ch = chipSize(ctx, c, 'Xy', size).h;
    const legItems = [
      { text: 'R = ' + fmt(P.a), col: chg.a ? c.s5ink : c.s1 },
      { text: 'D = ' + fmt(P.b), col: chg.b ? c.s5ink : c.s2 },
      { text: 'neither = ' + fmt(P.z), col: chg.z ? c.s5ink : c.stroke },
    ];
    if (gh) legItems.push({ text: 'given', col: c.labelMuted, outline: true });

    let hx = B.x + 12, hy = B.y + 10 + ch / 2;
    const legRows = [];
    for (const it of legItems) {
      const w = chipSize(ctx, c, it.text, size).w;
      if (hx > B.x + 12 && hx + w > B.x + B.w - 12) { hx = B.x + 12; hy += ch + 8; }
      legRows.push({ ...it, x: hx, y: hy });
      hx += w + 8;
    }
    for (const it of legRows) {
      if (it.outline) outlineChip(ctx, c, it.text, it.x, it.y, size, it.col);
      else pill(ctx, c, it.text, it.x, it.y, { bg: it.col, size, align: 'left' });
    }

    // Graph-paper pinboard mat underneath the legend
    const matX = B.x + 10, matW = B.w - 20;
    const matY = hy + ch / 2 + 12;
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
    const uX = matX + 10, uY = matY + 10;
    const uW = matW - 20, uH = matH - 20;
    const focusWholeU = dr === 'useTotalU';
    const overflowU = dr === 'addBothSets';
    const popMain = popAt(0.2);
    const ghostK = v.wrong ? popAt(0.58) : 1;

    // U frame card
    ctx.save();
    rr(ctx, uX, uY + 3, uW, uH - 3, 12);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.45);
    ctx.fill();
    rr(ctx, uX, uY, uW, uH - 2, 12);
    ctx.fillStyle = focusWholeU ? mix(c.bgSurface, c.bad, 0.14) : c.bgSurface;
    ctx.fill();
    if (focusWholeU) {
      hatch(ctx, alpha(c.bad, 0.28), uX + 2, uY + 2, uW - 4, uH - 6, 12);
    }
    rr(ctx, uX, uY, uW, uH - 2, 12);
    ctx.lineWidth = focusWholeU ? 3 : 2;
    ctx.strokeStyle = focusWholeU ? c.bad : alpha(c.stroke, 0.9);
    ctx.stroke();
    ctx.restore();

    // Top row inside U frame: U = 80 badge (left) and active step verdict / union chip (right)
    const topSz = Math.max(15, size - 1);
    const topCh = chipSize(ctx, c, 'Xy', topSz).h;
    const uLabel = 'U = ' + fmt(P.U);
    const uBadgeCol = chg.U ? c.s5ink : c.stroke;
    const topChipY = uY + 8 + topCh / 2;
    pill(ctx, c, uLabel, uX + 8, topChipY, { bg: uBadgeCol, size: topSz, align: 'left' });

    // Determine right-hand status tag at top of U frame
    let topRight = null;
    if (!isSetup) {
      if (dr === 'subNeither') {
        topRight = { text: UNION_TXT + ' = ' + fmt(t.inUnion), col: (gh && (chg.U || chg.z)) ? c.s5ink : c.s3 };
      } else if (dr === 'addBothSets') {
        topRight = { text: UNION_TXT + ' = ' + fmt(cl.inUnion) + '!', col: c.bad, tilt: -0.05 };
      } else if (dr === 'useTotalU') {
        topRight = { text: UNION_TXT + ' = ' + fmt(cl.inUnion) + '!', col: c.bad, tilt: -0.05 };
      } else if (dr === 'unionOvershoot' || dr === 'subGroupSizes' || dr === 'subFromTotalU') {
        topRight = { text: UNION_TXT + ' = ' + fmt(t.inUnion), col: (gh && (chg.U || chg.z)) ? c.s5ink : c.stroke };
      } else if (dr === 'subOverlapBoth' || dr === 'subOverlapOnce' || dr === 'onlyRobotics') {
        if (!t.validSurvey) {
          topRight = { text: 'no valid survey', col: c.bad };
        } else if (dr === 'subOverlapBoth') {
          const exChg = !!(gh && gh.t.exactOne !== t.exactOne);
          topRight = { text: 'exact 1 = ' + fmt(t.exactOne), col: exChg ? c.s5ink : c.s3 };
        } else {
          topRight = { text: 'claim = ' + fmt(cl.exactOne), col: c.bad, tilt: -0.05 };
        }
      }
    }
    if (topRight) {
      ctx.save();
      const rm = chipSize(ctx, c, topRight.text, topSz);
      const rx = uX + uW - 8 - rm.w / 2;
      ctx.translate(rx, topChipY);
      if (topRight.tilt) ctx.rotate(topRight.tilt * Math.min(1, popMain));
      pill(ctx, c, topRight.text, 0, 0, { bg: topRight.col, size: topSz, align: 'center' });
      ctx.restore();
    }

    // Dedicated label band strictly below top pills and strictly above the circles
    const lblSz = Math.max(15, size - 1);
    const ringLblY = uY + 8 + topCh + (topRight?.tilt ? 16 : 12) + lblSz * 0.5;
    const ringZoneTop = ringLblY + lblSz * 0.5 + 8;
    const pocketH = Math.max(30, topSz + 10);
    const ringZoneBot = uY + uH - pocketH - 10;
    const ringZoneH = Math.max(68, ringZoneBot - ringZoneTop);
    const cy = ringZoneTop + ringZoneH * 0.5;
    const maxR = Math.min(ringZoneH * 0.47, uW * 0.275);
    const R = Math.max(32, maxR);

    // Ring separation depends on state: disjoint (both === 0) pulls rings tangent; addBothSets pushes them wide!
    const isDisjoint = !isSetup && t.validSurvey && t.both === 0 && (v.mstep === 's2' || v.mstep === 's3' || v.shown === 'end');
    let sep = R * 0.96;
    if (overflowU) sep = R * 1.48;
    else if (isDisjoint) sep = R * 1.98;
    else if (!isSetup && !t.validHigh && v.mstep !== 's1') sep = R * 0.55;

    const midX = uX + uW * 0.5;
    const cxL = midX - sep * 0.5;
    const cxR = midX + sep * 0.5;

    Ly.heroX = midX;
    Ly.heroY = cy;

    // Region highlight modes
    const showUnionGlow = dr === 'subNeither';
    const showLensFocus = dr === 'unionOvershoot' || dr === 'subGroupSizes' || dr === 'subFromTotalU';
    const showCrescents = dr === 'subOverlapBoth' || dr === 'subOverlapOnce' || dr === 'onlyRobotics';
    const s2Bad = (dr === 'subGroupSizes' || dr === 'subFromTotalU') || (dr === 'unionOvershoot' && !t.validSurvey);

    // Draw Left Ring (Robotics) fill
    const fillL = (dr === 'subOverlapBoth' || dr === 'onlyRobotics')
      ? alpha(c.s1, 0.32)
      : (showUnionGlow ? alpha(c.s3, 0.24) : alpha(c.s1, 0.18));
    ctx.save();
    ctx.beginPath();
    ctx.arc(cxL, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = fillL;
    ctx.fill();
    ctx.restore();

    // Draw Right Ring (Drama) fill
    const fillR = dr === 'subOverlapBoth'
      ? alpha(c.s2, 0.32)
      : (dr === 'onlyRobotics' ? alpha(c.s2, 0.08) : (showUnionGlow ? alpha(c.s3, 0.24) : alpha(c.s2, 0.18)));
    ctx.save();
    ctx.beginPath();
    ctx.arc(cxR, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = fillR;
    ctx.fill();
    ctx.restore();

    // Lens (intersection) special fill / hatch
    if (sep < R * 1.95) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cxL, cy, R, 0, Math.PI * 2);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(cxR, cy, R, 0, Math.PI * 2);
      if (dr === 'subOverlapBoth') {
        // Mask out the overlap so only the two crescents glow
        ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.08);
        ctx.fill();
      } else if (dr === 'subOverlapOnce') {
        // Trap keeps the overlap inside its claim -> hatch lens in --sim-bad
        ctx.fillStyle = alpha(c.bad, 0.26);
        ctx.fill();
        hatch(ctx, alpha(c.bad, 0.65), midX - R, cy - R, R * 2, R * 2, 9);
      } else if (showLensFocus) {
        const lensCol = s2Bad ? c.bad : ((gh && gh.t.both !== t.both) ? c.s5ink : c.s3);
        ctx.fillStyle = alpha(lensCol, s2Bad ? 0.28 : 0.34);
        ctx.fill();
        if (s2Bad) hatch(ctx, alpha(c.bad, 0.55), midX - R, cy - R, R * 2, R * 2, 9);
      } else if (showUnionGlow) {
        ctx.fillStyle = alpha(c.s3, 0.28);
        ctx.fill();
      } else {
        ctx.fillStyle = mix(alpha(c.s1, 0.22), alpha(c.s2, 0.22), 0.5);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.restore();
    }

    // If onlyRobotics trap, hatch the forgotten Drama-only crescent in --sim-bad
    if (dr === 'onlyRobotics' && t.validSurvey) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cxR, cy, R, 0, Math.PI * 2);
      ctx.clip();
      // Exclude left circle via evenodd path
      ctx.beginPath();
      ctx.rect(cxR - R - 2, cy - R - 2, R * 2 + 4, R * 2 + 4);
      ctx.arc(cxL, cy, R, 0, Math.PI * 2, true);
      ctx.clip('evenodd');
      ctx.fillStyle = alpha(c.bad, 0.2);
      ctx.fillRect(cxR - R, cy - R, R * 2, R * 2);
      hatch(ctx, alpha(c.bad, 0.6), cxR - R, cy - R, R * 2, R * 2, 9);
      ctx.beginPath();
      ctx.restore();
    }

    // Overflow hatching when addBothSets pushes rings past the U frame wall
    if (overflowU) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(uX - 10, ringZoneTop - 4, uW + 20, ringZoneH + 8);
      ctx.rect(uX + 2, uY + 2, uW - 4, uH - 6);
      // Highlight the spilled outer edges of the rings if they touch/cross walls
      ctx.restore();
      // Draw a clear hatched overflow ribbon at the right wall of U
      const ovW = Math.min(28, uW * 0.12);
      ctx.save();
      rr(ctx, uX + uW - ovW, ringZoneTop + 6, ovW + 4, ringZoneH - 12, 6);
      ctx.fillStyle = alpha(c.bad, 0.24);
      ctx.fill();
      hatch(ctx, alpha(c.bad, 0.7), uX + uW - ovW, ringZoneTop + 6, ovW + 4, ringZoneH - 12, 8);
      rr(ctx, uX + uW - ovW, ringZoneTop + 6, ovW + 4, ringZoneH - 12, 6);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.bad;
      ctx.stroke();
      ctx.restore();
    }

    // Crisp outer rims for both rings
    ctx.save();
    ctx.lineWidth = (showUnionGlow || showCrescents) ? 3.5 : 3;
    ctx.strokeStyle = overflowU ? c.bad : (showUnionGlow ? c.s3 : (chg.a ? c.s5ink : c.s1));
    ctx.beginPath();
    ctx.arc(cxL, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = overflowU ? c.bad : (showUnionGlow ? c.s3 : (dr === 'onlyRobotics' ? c.bad : (chg.b ? c.s5ink : c.s2)));
    if (dr === 'onlyRobotics') ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(cxR, cy, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Ring title headers in the dedicated label band above the rings
    ctx.save();
    ctx.font = font(c, 800, lblSz);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = chg.a ? c.s5ink : darken(c.s1, 0.2);
    ctx.fillText('Robotics', cxL - R * 0.22, ringLblY);
    ctx.fillStyle = chg.b ? c.s5ink : darken(c.s2, 0.2);
    ctx.fillText('Drama', cxR + R * 0.22, ringLblY);
    ctx.restore();

    // Region value tags inside the 3 zones: left crescent, central lens, right crescent
    const lx = cxL - R * 0.44;
    const rx = cxR + R * 0.44;
    const tagSz = Math.max(15, size - 1);

    if (isSetup || dr === 'subNeither' || dr === 'addBothSets' || dr === 'useTotalU') {
      // Setup or Step 1: do NOT leak overlap or crescent answers! Show mystery '?' tags.
      drawRegionTag(ctx, c, lx, cy, '?', c.bgSurface, tagSz, { mystery: true });
      if (!overflowU) drawRegionTag(ctx, c, midX, cy, '?', c.bgSurface, tagSz, { mystery: true });
      drawRegionTag(ctx, c, rx, cy, '?', c.bgSurface, tagSz, { mystery: true });
      if (dr === 'subNeither') {
        drawBadge(ctx, c, 'check', midX, cy - R * 0.48, 10, c.s3);
      } else if (dr === 'addBothSets' || dr === 'useTotalU') {
        drawBadge(ctx, c, 'cross', midX, cy - R * 0.48, 10, c.bad);
      }
    } else if (!t.validSurvey && !v.wrong) {
      // Impossible survey regime in s2 / s3 / end
      const msg = !t.validHigh
        ? fmt(t.maxClub) + ' > ' + fmt(t.inUnion)
        : fmt(t.sumAB) + ' < ' + fmt(t.inUnion);
      drawRegionTag(ctx, c, midX, cy, msg, c.bad, tagSz, { scale: popMain });
    } else if (dr === 'unionOvershoot') {
      drawRegionTag(ctx, c, lx, cy, fmt(t.onlyR), alpha(c.s1, 0.25), tagSz, { soft: true, ink: c.label });
      const bothCol = (gh && gh.t.both !== t.both) ? c.s5ink : c.s3;
      drawRegionTag(ctx, c, midX, cy, fmt(t.both), bothCol, size, { scale: popMain });
      drawRegionTag(ctx, c, rx, cy, fmt(t.onlyD), alpha(c.s2, 0.25), tagSz, { soft: true, ink: c.label });
      drawBadge(ctx, c, 'check', midX, cy - R * 0.48, 9, c.s3);
    } else if (dr === 'subGroupSizes' || dr === 'subFromTotalU') {
      drawRegionTag(ctx, c, lx, cy, fmt(cl.onlyR), alpha(c.s1, 0.2), tagSz, { soft: true, ink: c.label });
      drawRegionTag(ctx, c, midX, cy, fmt(cl.both), c.bad, size, { tilt: -0.09, scale: popMain });
      drawRegionTag(ctx, c, rx, cy, fmt(cl.onlyD), alpha(c.s2, 0.2), tagSz, { soft: true, ink: c.label });
      if (t.validSurvey && ghostK > 0.05) {
        drawRegionTag(ctx, c, midX, cy + size + 14, 'really ' + fmt(t.both), c.bgSurface, Math.max(14, size - 2), { ghost: true, scale: ghostK });
      }
    } else if (dr === 'subOverlapBoth') {
      const rChg = !!(gh && gh.t.onlyR !== t.onlyR);
      const dChg = !!(gh && gh.t.onlyD !== t.onlyD);
      drawRegionTag(ctx, c, lx, cy, fmt(t.onlyR), rChg ? c.s5ink : c.s1, size, { scale: popMain });
      if (!isDisjoint) {
        drawRegionTag(ctx, c, midX, cy, fmt(t.both), c.bgSurface, Math.max(14, size - 2), { ghost: true });
      }
      drawRegionTag(ctx, c, rx, cy, fmt(t.onlyD), dChg ? c.s5ink : c.s2, size, { scale: popMain });
    } else if (dr === 'subOverlapOnce') {
      if (t.validSurvey) {
        drawRegionTag(ctx, c, lx, cy, fmt(t.onlyR), c.s1, tagSz, { scale: popMain });
        drawRegionTag(ctx, c, midX, cy, '+' + fmt(t.both) + '!', c.bad, tagSz, { tilt: -0.08, scale: popMain });
        drawRegionTag(ctx, c, rx, cy, fmt(t.onlyD), c.s2, tagSz, { scale: popMain });
      }
    } else if (dr === 'onlyRobotics') {
      if (t.validSurvey) {
        drawRegionTag(ctx, c, lx, cy, fmt(t.onlyR), c.s1, size, { scale: popMain });
        if (!isDisjoint) drawRegionTag(ctx, c, midX, cy, fmt(t.both), c.bgSurface, Math.max(14, size - 2), { ghost: true });
        drawRegionTag(ctx, c, rx, cy, fmt(t.onlyD) + '?', c.bad, tagSz, { tilt: 0.08, scale: popMain });
      }
    }

    // Bottom row inside U frame: recessed "neither" corner pocket (right) + dashed ghost "really" chip (left on traps)
    const pockY = uY + uH - pocketH - 5;
    const pockTxt = 'neither: ' + fmt(P.z);
    const pm = chipSize(ctx, c, pockTxt, Math.max(15, size - 1));
    const pockW = pm.w + 14;
    const pockX = uX + uW - pockW - 8;
    const pockBad = dr === 'useTotalU' || dr === 'subFromTotalU';
    const pockGood = dr === 'subNeither';

    ctx.save();
    rr(ctx, pockX, pockY, pockW, pocketH, 9);
    ctx.fillStyle = pockBad ? alpha(c.bad, 0.22) : (pockGood ? alpha(c.s3, 0.16) : c.raised);
    ctx.fill();
    if (pockBad) {
      hatch(ctx, alpha(c.bad, 0.55), pockX, pockY, pockW, pocketH, 8);
    }
    rr(ctx, pockX, pockY, pockW, pocketH, 9);
    ctx.lineWidth = 2;
    ctx.strokeStyle = pockBad ? c.bad : (chg.z ? c.s5ink : (pockGood ? c.s3 : alpha(c.stroke, 0.75)));
    if (pockGood) ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = font(c, 800, Math.max(15, size - 1));
    ctx.fillStyle = pockBad ? c.bad : (chg.z ? c.s5ink : c.label);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pockTxt, pockX + pockW / 2, pockY + pocketH / 2 + 1);
    ctx.restore();

    // Left bottom inside U frame: dashed ghost "really ..." on s1/s3 traps, or given world summary in what-if
    let botLeftTxt = null;
    if (v.wrong && ghostK > 0.05) {
      if (dr === 'addBothSets' || dr === 'useTotalU') botLeftTxt = 'really ' + fmt(t.inUnion);
      else if ((dr === 'subOverlapOnce' || dr === 'onlyRobotics') && t.validSurvey) botLeftTxt = 'really ' + fmt(t.exactOne);
    } else if (gh && !v.method && v.shown === 'end' && gh.t.validSurvey) {
      botLeftTxt = 'given: ' + fmt(gh.t.exactOne);
    }
    if (botLeftTxt) {
      const bm = chipSize(ctx, c, botLeftTxt, Math.max(14, size - 2));
      if (uX + 8 + bm.w + 8 <= pockX) {
        outlineChip(ctx, c, botLeftTxt, uX + 8, pockY + pocketH / 2, Math.max(14, size - 2), c.label);
      }
    }
  }

  /** Working: rimmed notebook card with numbered step badges ("really" row outlined dashed). */
  _csColumn(ctx, c, v, Ly, u) {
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

  /** Bottom zone: setup shows 4 rimmed given summary tiles; active steps show a rimmed headcount bar. */
  _csHeadcountBar(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    // Setup: 4 rimmed summary tiles (no answer leaks)
    if (!v.method && v.solved === 0) {
      const gap = 8;
      const tileW = Math.floor((S.w - gap * 3) / 4);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Surveyed U', val: fmt(P.U), col: c.stroke },
        { title: 'Robotics R', val: fmt(P.a), col: c.s1 },
        { title: 'Drama D', val: fmt(P.b), col: c.s2 },
        { title: 'Neither', val: fmt(P.z), col: c.stroke },
      ];
      cards.forEach((cd, i) => {
        const cx0 = S.x + i * (tileW + gap);
        sheet(ctx, c, cx0, S.y, tileW, tileH, 14, mix(c.bgSurface, cd.col, 0.14));
        ctx.font = font(c, 700, Math.max(15, size - 1));
        ctx.fillStyle = c.labelMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cd.title, cx0 + tileW / 2, S.y + tileH * 0.33);
        ctx.font = font(c, 800, size + 1, true);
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
    ctx.font = font(c, 800, Math.max(15, size - 1));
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

    // Overflow past cap: hatched in --sim-bad + cross badge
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
  const { w, h } = chipSize(ctx, c, text, size);
  const bw = Math.max(w, h + 4);
  ctx.save();
  ctx.translate(cx, cy);
  if (opt.tilt) ctx.rotate(opt.tilt);
  if (sc !== 1) ctx.scale(sc, sc);
  const x0 = -bw / 2, y0 = -h / 2;

  if (opt.ghost || opt.mystery) {
    rr(ctx, x0, y0, bw, h, h / 2);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.setLineDash([5, 4]);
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
    ctx.font = font(c, 800, size, true);
    ctx.fillStyle = opt.ink || c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 1);
    ctx.restore();
    return;
  }

  rr(ctx, x0, y0 + 3, bw, h, h / 2);
  ctx.fillStyle = darken(bg, 0.35);
  ctx.fill();
  rr(ctx, x0, y0, bw, h, h / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = darken(bg, 0.35);
  ctx.stroke();
  ctx.font = font(c, 800, size, true);
  ctx.fillStyle = inkOn(c, bg);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

/** One numbered line inside the working notebook card ("really" row outlined dashed). */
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

/** Bottom headcount bar specification across steps 1, 2, 3, and what-if. */
function barSpecOf(v, c) {
  const { P, truth: t, claim: cl, method, mstep, solved, ghost: gh, changed: chg } = v;
  const seg = (val, col) => ({ val, col });

  // Step 1: U split into (R U D) + neither
  if ((method && mstep === 's1') || (!method && solved === 1)) {
    const truePair = [seg(t.inUnion, c.s3), seg(P.z, c.stroke)];
    if (!v.wrong) {
      return {
        cap: P.U, capMark: true, segs: truePair, trueSegs: null,
        leftText: 'in clubs (' + fmt(t.inUnion) + ') + neither (' + fmt(P.z) + ')',
        leftShort: fmt(t.inUnion) + ' + ' + fmt(P.z) + ' = ' + fmt(P.U),
        rightText: 'U = ' + fmt(P.U) + NB + 'students',
      };
    }
    if (method === 'addBothSets') {
      const badSegs = [seg(P.a, c.s1), seg(P.b, c.bad)];
      const over = Math.max(0, t.sumAB - P.U);
      return {
        cap: P.U, capMark: true, segs: badSegs, trueSegs: truePair,
        leftText: 'R (' + fmt(P.a) + ') + D (' + fmt(P.b) + ') = ' + fmt(t.sumAB),
        leftShort: fmt(P.a) + ' + ' + fmt(P.b) + ' = ' + fmt(t.sumAB),
        leftBad: true,
        rightText: over > 0 ? '+' + fmt(over) + ' over U!' : 'really ' + fmt(t.inUnion),
        rightBad: true,
      };
    }
    // useTotalU
    return {
      cap: P.U, capMark: true,
      segs: [seg(P.U, c.bad), seg(P.z, c.stroke)],
      trueSegs: truePair,
      leftText: 'claim ' + fmt(P.U) + ' + neither ' + fmt(P.z) + ' = ' + fmt(P.U + P.z),
      leftShort: fmt(P.U) + ' + ' + fmt(P.z) + ' > ' + fmt(P.U),
      leftBad: true,
      rightText: '+' + fmt(P.z) + ' over U!',
      rightBad: true,
    };
  }

  // Step 2: R U D split into onlyR + both + onlyD
  if ((method && mstep === 's2') || (!method && solved === 2)) {
    if (!v.wrong && !t.validSurvey) {
      const cap = t.inUnion;
      const badVal = !t.validHigh ? t.maxClub : t.sumAB;
      return {
        cap, capMark: true,
        segs: [seg(badVal, c.bad)],
        trueSegs: null,
        leftText: !t.validHigh
          ? 'larger club (' + fmt(t.maxClub) + ') > ' + UNION_TXT + ' (' + fmt(t.inUnion) + ')'
          : 'R + D (' + fmt(t.sumAB) + ') < ' + UNION_TXT + ' (' + fmt(t.inUnion) + ')',
        leftShort: 'counts do not fit ' + UNION_TXT,
        leftBad: true,
        rightText: 'no valid overlap',
        rightBad: true,
      };
    }
    const trueSplit = t.validSurvey
      ? [seg(t.onlyR, c.s1), seg(t.both, c.s3), seg(t.onlyD, c.s2)]
      : [seg(t.maxClub, c.bad)];
    if (!v.wrong) {
      return {
        cap: t.inUnion, capMark: true, segs: trueSplit, trueSegs: null,
        leftText: fmt(t.onlyR) + ' + ' + fmt(t.both) + ' + ' + fmt(t.onlyD) + ' = ' + fmt(t.inUnion),
        leftShort: 'both = ' + fmt(t.both),
        rightText: UNION_TXT + ' = ' + fmt(t.inUnion),
      };
    }
    const badSplit = [seg(cl.onlyR, c.s1), seg(cl.both, c.bad), seg(cl.onlyD, c.s2)];
    const over = cl.checkUnion - t.inUnion;
    return {
      cap: t.inUnion, capMark: true, segs: badSplit, trueSegs: trueSplit,
      leftText: fmt(cl.onlyR) + ' + ' + fmt(cl.both) + ' + ' + fmt(cl.onlyD) + ' = ' + fmt(cl.checkUnion),
      leftShort: 'gives ' + fmt(cl.checkUnion) + NEQ + fmt(t.inUnion),
      leftBad: true,
      rightText: over > 0 ? '+' + fmt(over) + ' over ' + UNION_TXT + '!' : 'really ' + fmt(t.inUnion),
      rightBad: true,
    };
  }

  // Step 3 / end / what-if: full class split with exact-one focus
  if (!t.validSurvey) {
    return {
      cap: Math.max(t.inUnion, 1), capMark: true,
      segs: [seg(!t.validHigh ? t.maxClub : t.sumAB, c.bad)],
      trueSegs: null,
      leftText: !t.validHigh
        ? 'larger club (' + fmt(t.maxClub) + ') exceeds ' + fmt(t.inUnion)
        : 'R + D (' + fmt(t.sumAB) + ') is short of ' + fmt(t.inUnion),
      leftShort: 'impossible survey counts',
      leftBad: true,
      rightText: 'no valid split',
      rightBad: true,
    };
  }

  const rChg = !!(gh && gh.t.onlyR !== t.onlyR);
  const dChg = !!(gh && gh.t.onlyD !== t.onlyD);
  const exChg = !!(gh && gh.t.exactOne !== t.exactOne);
  const trueExact = [
    seg(t.onlyR, rChg ? c.s5ink : c.s1),
    seg(t.onlyD, dChg ? c.s5ink : c.s2),
  ];
  const givenGhost = (gh && gh.t.validSurvey)
    ? [seg(gh.t.onlyR, c.labelMuted), seg(gh.t.onlyD, c.labelMuted)]
    : null;

  if (!v.wrong) {
    return {
      cap: t.exactOne, capMark: true, segs: trueExact, trueSegs: givenGhost, ghostMuted: true,
      leftText: 'R only (' + fmt(t.onlyR) + ') + D only (' + fmt(t.onlyD) + ')',
      leftShort: fmt(t.onlyR) + ' + ' + fmt(t.onlyD) + ' = ' + fmt(t.exactOne),
      rightText: 'exact 1 = ' + fmt(t.exactOne),
      rightCmp: exChg,
    };
  }

  if (method === 'subOverlapOnce') {
    const badSegs = [seg(t.onlyR, c.s1), seg(t.onlyD, c.s2), seg(t.both, c.bad)];
    return {
      cap: t.exactOne, capMark: true, segs: badSegs, trueSegs: [seg(t.onlyR, c.s1), seg(t.onlyD, c.s2)],
      leftText: 'includes ' + fmt(t.both) + ' in both: ' + fmt(cl.exactOne),
      leftShort: fmt(cl.exactOne) + ' (includes both)',
      leftBad: true,
      rightText: '+' + fmt(t.both) + ' over!',
      rightBad: true,
    };
  }

  // onlyRobotics
  return {
    cap: t.exactOne, capMark: true,
    segs: [seg(t.onlyR, c.bad)],
    trueSegs: [seg(t.onlyR, c.s1), seg(t.onlyD, c.s2)],
    leftText: 'R only (' + fmt(t.onlyR) + ') leaves out D only (' + fmt(t.onlyD) + ')',
    leftShort: fmt(t.onlyR) + ' (missing ' + fmt(t.onlyD) + ')',
    leftBad: true,
    rightText: 'really ' + fmt(t.exactOne),
    rightBad: true,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if: ' + UNION_TXT + ' = ' + fmt(t.inUnion), 'cmp', 9);
    add('what if: ' + (t.validSurvey ? 'both = ' + fmt(t.both) + ', exact 1 = ' + fmt(t.exactOne) : 'no valid survey'), 'cmp', 9);
  }

  switch (dr) {
    case 'subNeither':
      add('total U = ' + fmt(P.U) + ', neither = ' + fmt(P.z), 'muted');
      add(UNION_TXT + ' = ' + fmt(P.U) + MINUS + fmt(P.z), 's1');
      add(UNION_TXT + ' = ' + fmt(t.inUnion), 'lawn', 3);
      break;
    case 'addBothSets':
      add('R + D = ' + fmt(P.a) + ' + ' + fmt(P.b) + ' = ' + fmt(cl.inUnion), 'bad');
      add(t.sumAB > P.U ? fmt(cl.inUnion) + ' > U (' + fmt(P.U) + '), counts overlap twice' : 'counts any overlap twice', 'bad');
      add('really ' + fmt(P.U) + MINUS + fmt(P.z) + ' = ' + fmt(t.inUnion), 'really', 2);
      break;
    case 'useTotalU':
      add('takes U = ' + fmt(P.U) + ' as ' + UNION_TXT, 'bad');
      add('leaves out neither = ' + fmt(P.z) + ' outside both', 'bad');
      add('really ' + fmt(P.U) + MINUS + fmt(P.z) + ' = ' + fmt(t.inUnion), 'really', 2);
      break;
    case 'unionOvershoot':
      add('R + D = ' + fmt(P.a) + ' + ' + fmt(P.b) + ' = ' + fmt(t.sumAB), 'muted');
      if (!t.validSurvey) {
        if (!t.validHigh) add('max club ' + fmt(t.maxClub) + ' > ' + UNION_TXT + ' (' + fmt(t.inUnion) + ')', 'bad', 3);
        else add('R + D (' + fmt(t.sumAB) + ') < ' + UNION_TXT + ' (' + fmt(t.inUnion) + ')', 'bad', 3);
        add('no valid overlap fits', 'bad', 3);
      } else {
        add('both = ' + fmt(t.sumAB) + MINUS + fmt(t.inUnion), 's1');
        add(INTER_TXT + ' = ' + fmt(t.both), 'lawn', 3);
      }
      break;
    case 'subGroupSizes':
      add('R' + MINUS + 'D = ' + fmt(P.a) + MINUS + fmt(P.b) + ' = ' + fmt(cl.both), 'bad');
      add('check union: ' + fmt(cl.checkUnion) + NEQ + fmt(t.inUnion), 'bad');
      add(t.validSurvey ? 'really ' + fmt(t.sumAB) + MINUS + fmt(t.inUnion) + ' = ' + fmt(t.both) : 'really no valid overlap', 'really', 2);
      break;
    case 'subFromTotalU':
      add('R + D' + MINUS + 'U = ' + fmt(t.sumAB) + MINUS + fmt(P.U) + ' = ' + fmt(cl.both), 'bad');
      add('uses U, not ' + UNION_TXT + ' (' + fmt(t.inUnion) + ')', 'bad');
      add(t.validSurvey ? 'really ' + fmt(t.sumAB) + MINUS + fmt(t.inUnion) + ' = ' + fmt(t.both) : 'really no valid overlap', 'really', 2);
      break;
    case 'subOverlapBoth':
      if (!t.validSurvey) {
        add('no valid overlap from (b)', 'bad', 3);
        add('exact-one count cannot be found', 'bad', 3);
      } else {
        add('R only: ' + fmt(P.a) + MINUS + fmt(t.both) + ' = ' + fmt(t.onlyR), 's1');
        add('D only: ' + fmt(P.b) + MINUS + fmt(t.both) + ' = ' + fmt(t.onlyD), 's2');
        add('exact 1 = ' + fmt(t.onlyR) + ' + ' + fmt(t.onlyD) + ' = ' + fmt(t.exactOne), 'lawn', 3);
      }
      break;
    case 'subOverlapOnce':
      if (!t.validSurvey) {
        add('no valid overlap from (b)', 'bad', 3);
      } else {
        add('R + D' + MINUS + 'both = ' + fmt(t.sumAB) + MINUS + fmt(t.both) + ' = ' + fmt(cl.exactOne), 'bad');
        add('still counts ' + fmt(t.both) + ' in both clubs', 'bad');
        add('really ' + fmt(t.onlyR) + ' + ' + fmt(t.onlyD) + ' = ' + fmt(t.exactOne), 'really', 2);
      }
      break;
    case 'onlyRobotics':
      if (!t.validSurvey) {
        add('no valid overlap from (b)', 'bad', 3);
      } else {
        add('R only: ' + fmt(P.a) + MINUS + fmt(t.both) + ' = ' + fmt(cl.exactOne), 'bad');
        add('leaves out ' + fmt(t.onlyD) + ' in Drama only', 'bad');
        add('really ' + fmt(t.onlyR) + ' + ' + fmt(t.onlyD) + ' = ' + fmt(t.exactOne), 'really', 2);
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
  const P = { ...ClubSurveyScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(ClubSurveyScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return ClubSurveyScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && ClubSurveyScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? ClubSurveyScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['subNeither', 'unionOvershoot', 'subOverlapBoth'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && ClubSurveyScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: ClubSurveyScene.METHODS[cs.method].step };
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
