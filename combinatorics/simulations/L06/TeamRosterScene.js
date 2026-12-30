/**
 * TeamRosterScene - q-l06-p02, unordered 3-player quiz team selection solved by combinations C(n, r) = P(n, r) / r!.
 * A coach picks an unordered 3-player quiz team from n finalists. No player can be picked twice, and team order
 * does not matter ({A, B, C} is the same team as {C, A, B}).
 * The decision-problem@1 plugin drives it by a plain state: applyState({ params, upTo, run, compare, play }).
 * Hero: "team roster board". A graph-paper coaching board holds the finalist jersey strip and an interactive
 * roster mat that adapts to each stage:
 *   setup (start/s1 with no method): shows only the n finalist jersey tokens, 3 unordered team slots under a
 *       "1 team (any order)" bracket, and dashed "?" mystery badges (zero answer leaks).
 *   s1  ordered 3-player lists P(n, 3) = n(n - 1)(n - 2): mulThreeSlots lights 1st (n) x 2nd (n - 1) x 3rd (n - 2).
 *       Trap allowRepeats3 keeps n on all 3 slots with hatched --sim-bad duplicate badges;
 *       trap addThreeSlots links the three slots with red "+" badges instead of multiplying.
 *   s2  unordered 3-player teams C(n, 3) = P(n, 3) / 3!: divideByThreeFact collapses the 6-row permutation bundle
 *       (ABC, ACB, BAC, BCA, CAB, CBA) via "/ 3! = 6" into 1 clean unordered team badge {A, B, C}.
 *       Trap divideByThree divides by 3 instead of 6, leaving 2 badges (including a hatched --sim-bad duplicate!);
 *       trap keepOrderedCount skips dividing, leaving all 6 orderings uncollapsed with hatched --sim-bad duplicates.
 *   s3  unordered 3-player teams that must include the captain: chooseTwoFromRest locks "Cap" (1 choice) and
 *       collapses the 2-order teammate pair (BC, CB) via "/ 2! = 2" into 1 unordered pair from (n - 1) players.
 *       Trap orderedTwoLeft keeps both BC and hatched --sim-bad CB dup separate;
 *       trap subtractOneTeam shows a tilted "C - 1" banner over unlocked slots.
 *   working (right): rimmed notebook card with numbered 3D badges ("really" row outlined dashed).
 *   comparison strip (bottom): setup shows 4 rimmed given tiles; active steps compare claimed count against
 *       true count with hatched --sim-bad overflow and a dashed truth/given track below.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, pill, chipSize, rr, font, alpha, inkOn,
  darken, lighten, mix, outBack, drawBadge, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { stateKey, emitState } from 'simulations/base/SceneWorlds.js';

const TIMES = ' ' + String.fromCharCode(215) + ' ';
const DIV = ' ' + String.fromCharCode(247) + ' ';
const MINUS = ' ' + String.fromCharCode(8722) + ' ';
const NB = String.fromCharCode(160);
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = { s1: 'mulThreeSlots', s2: 'divideByThreeFact', s3: 'chooseTwoFromRest', end: 'chooseTwoFromRest' };

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e4) / 1e4;
  return String(Object.is(r, -0) ? 0 : r);
};
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export class TeamRosterScene extends SimScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A coach team roster board on graph paper showing numbered finalist jersey tokens across the top and a central selection mat. Depending on the step, the mat displays ordered player slots, a six-row permutation bundle collapsing into a single unordered team badge, or a locked captain badge paired with two remaining unordered spots. On the right, a working card lists the chosen counting method step by step. When a method differs from the truth, tilted tags, hatched duplicate badges, and dashed ghost outlines marked really show the true count beside it. A comparison strip at the bottom contrasts the claimed count against the true count. A what-if choice redraws the roster board for the changed finalist count in the what-if colour with the original given world shown as dashed outlines.';

  static METHODS = {
    mulThreeSlots: { step: 's1' },
    allowRepeats3: { step: 's1' },
    addThreeSlots: { step: 's1' },
    divideByThree: { step: 's2' },
    keepOrderedCount: { step: 's2' },
    divideByThreeFact: { step: 's2' },
    orderedTwoLeft: { step: 's3' },
    chooseTwoFromRest: { step: 's3' },
    subtractOneTeam: { step: 's3' },
  };

  static PARAMS = { n: 8 };

  static UNITS = {
    ordered: 'lists',
    teams: 'teams',
    withCap: 'teams',
    leftAfterFirst: 'players',
    leftAfterSecond: 'players',
    teamSize: 'players',
    pairSize: 'players',
    shuffles3: 'orders',
    shuffles2: 'orders',
    extraRepeats3: 'lists',
    extraDivThree: 'teams',
    extraKeepOrdered: 'teams',
    extraOrderedPair: 'teams',
  };

  static LABELS = {
    ordered: 'ordered 3-player lists',
    teams: 'unordered 3-player teams',
    withCap: 'teams including the captain',
    leftAfterFirst: 'players left after 1st pick',
    leftAfterSecond: 'players left after 2nd pick',
  };

  /**
   * Pure. No method: true permutation and combination counts for n finalists. method: what that method claims.
   * from: { ordered, teams } supports error-carried-forward (ECF) from earlier parts.
   */
  static outcome(params = {}) {
    const p = { ...TeamRosterScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const nVal = Number(p.n);
    if (!Number.isFinite(nVal) || !Number.isInteger(nVal) || nVal < 3) {
      throw new Error('team roster outcome: param n must be an integer >= 3');
    }
    if (method && !TeamRosterScene.METHODS[method]) {
      throw new Error('team roster outcome: unknown method ' + method);
    }
    const fin = (k) => (
      from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k]))
        ? Number(from[k])
        : null
    );

    const n = nVal;
    const t = {};
    t.teamSize = 3;
    t.pairSize = 2;
    t.shuffles3 = 6;
    t.shuffles2 = 2;
    t.leftAfterFirst = n - 1;
    t.leftAfterSecond = n - 2;
    t.ordered = n * (n - 1) * (n - 2);
    const fOrd = fin('ordered');
    if (fOrd != null) t.ordered = fOrd;

    t.teams = t.ordered / 6;
    const fTeams = fin('teams');
    if (fTeams != null) t.teams = fTeams;

    t.withCap = ((n - 1) * (n - 2)) / 2;
    t.extraRepeats3 = n * n * n - t.ordered;
    t.extraDivThree = t.ordered / 3 - t.teams;
    t.extraKeepOrdered = t.ordered - t.teams;
    t.extraOrderedPair = (n - 1) * (n - 2) - t.withCap;

    const c = { ...t };
    if (method === 'allowRepeats3') {
      c.ordered = n * n * n;
    } else if (method === 'addThreeSlots') {
      c.ordered = n + (n - 1) + (n - 2);
    } else if (method === 'divideByThree') {
      c.teams = t.ordered / 3;
    } else if (method === 'keepOrderedCount') {
      c.teams = t.ordered;
    } else if (method === 'orderedTwoLeft') {
      c.withCap = (n - 1) * (n - 2);
    } else if (method === 'subtractOneTeam') {
      c.withCap = t.teams - 1;
    }

    const out = {};
    for (const key of Object.keys(c)) out[key] = r9(c[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._trView = buildView(null);
    this._trT = this._trView.dur;
    this._trKey = null;
    this._trSent = true;
    this._trLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._trView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._trT = play ? 0 : v.dur;
    this._trKey = stateKey(state || {});
    this._trSent = false;
    if (!play) this._trSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._trView && this._trT < this._trView.dur; }

  heroPoint() {
    const l = this._trLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 220, y: 240 };
  }

  update(d) {
    if (!this._trView || this._trT >= this._trView.dur) return;
    this._trT = Math.min(this._trView.dur, this._trT + d);
    if (this._trT >= this._trView.dur) this._trSettle();
  }

  _trSettle() {
    if (this._trSent || this._trKey == null) return;
    this._trSent = true;
    emitState(this, this._trKey);
  }

  _trLayout(v) {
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
    const v = this._trView;
    const u = v.dur > 0 ? Math.min(1, this._trT / v.dur) : 1;
    const Ly = this._trLayout(v);
    this._trLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._trBoard(ctx, c, v, Ly, u);
    this._trColumn(ctx, c, v, Ly, u);
    this._trCompareBar(ctx, c, v, Ly, u);
  }

  /** Hero: Coach's Team Roster Board with finalist jersey strip and stage-specific roster mat. */
  _trBoard(ctx, c, v, Ly, u) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const popAt = (at) => (playing ? outBack(clamp01((u - at) / 0.24)) : 1);
    const chg = v.changed || {};
    const gh = v.ghost;
    const isSetup = !v.method && solved === 0;

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    // Top legend bar: n players, team of 3 (and dashed given chip in what-if)
    const ch = chipSize(ctx, c, 'Xy', size).h;
    const legItems = [
      { text: 'n = ' + fmt(P.n) + ' players', col: chg.n ? c.s5ink : c.s1 },
      { text: 'team of 3', col: c.stroke },
    ];
    if (gh) legItems.push({ text: 'given n = ' + fmt(gh.P.n), col: c.labelMuted, outline: true });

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

    // Graph-paper roster mat underneath legend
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

    const popMain = popAt(0.2);
    const ghostK = v.wrong ? popAt(0.58) : 1;
    const topSz = Math.max(15, size - 1);
    const topCh = chipSize(ctx, c, 'Xy', topSz).h;
    const topChipY = matY + 10 + topCh / 2;

    // Stage badge (left) and verdict/result pill (right)
    let leftBadge = { text: 'no order', col: c.stroke };
    let rightBadge = null;

    if (isSetup) {
      leftBadge = { text: 'order ignored', col: c.stroke };
    } else if (dr === 'mulThreeSlots') {
      leftBadge = { text: 'ordered lists', col: c.s1 };
      rightBadge = { text: fmt(t.ordered) + ' lists', col: chg.n ? c.s5ink : c.s3 };
    } else if (dr === 'allowRepeats3' || dr === 'addThreeSlots') {
      leftBadge = { text: 'ordered lists', col: c.s1 };
      rightBadge = { text: fmt(cl.ordered) + ' (off)', col: c.bad, tilt: -0.05 };
    } else if (dr === 'divideByThreeFact') {
      leftBadge = { text: 'collapse 3! = 6', col: c.s2 };
      rightBadge = { text: fmt(t.teams) + ' teams', col: chg.n ? c.s5ink : c.s3 };
    } else if (dr === 'divideByThree' || dr === 'keepOrderedCount') {
      leftBadge = { text: 'team bundles', col: c.s2 };
      rightBadge = { text: fmt(cl.teams) + ' (off)', col: c.bad, tilt: -0.05 };
    } else if (dr === 'chooseTwoFromRest') {
      leftBadge = { text: 'Cap A locked', col: chg.n ? c.s5ink : c.s1 };
      rightBadge = { text: fmt(t.withCap) + ' teams', col: chg.n ? c.s5ink : c.s3 };
    } else if (dr === 'orderedTwoLeft' || dr === 'subtractOneTeam') {
      leftBadge = { text: 'Cap A locked', col: c.s1 };
      rightBadge = { text: fmt(cl.withCap) + ' (off)', col: c.bad, tilt: -0.05 };
    }

    pill(ctx, c, leftBadge.text, matX + 10, topChipY, { bg: leftBadge.col, size: topSz, align: 'left' });

    if (rightBadge) {
      ctx.save();
      const rm = chipSize(ctx, c, rightBadge.text, topSz);
      const rx = matX + matW - 10 - rm.w / 2;
      ctx.translate(rx, topChipY);
      if (rightBadge.tilt) ctx.rotate(rightBadge.tilt * Math.min(1, popMain));
      pill(ctx, c, rightBadge.text, 0, 0, { bg: rightBadge.col, size: topSz, align: 'center' });
      ctx.restore();
    }

    // Finalist jersey strip across top of mat
    const laneTop = matY + 10 + topCh + (rightBadge?.tilt ? 14 : 10);
    const laneH = 30;
    this._drawPlayerStrip(ctx, c, v, matX + 10, laneTop, matW - 20, laneH);

    // Central stage area inside mat
    const stageTop = laneTop + laneH + 10;
    const botPad = (v.wrong || (gh && !v.method && v.shown === 'end')) ? 34 : 12;
    const stageBot = matY + matH - botPad;
    const stageH = Math.max(100, stageBot - stageTop);

    Ly.heroX = matX + matW * 0.5;
    Ly.heroY = stageTop + stageH * 0.5;

    if (isSetup || dr === 'mulThreeSlots' || dr === 'allowRepeats3' || dr === 'addThreeSlots') {
      this._drawSlotsStage(ctx, c, v, matX + 10, stageTop, matW - 20, stageH, size, popMain, isSetup);
    } else if (dr === 'divideByThreeFact' || dr === 'divideByThree' || dr === 'keepOrderedCount') {
      this._drawBundleStage(ctx, c, v, matX + 10, stageTop, matW - 20, stageH, size, popMain);
    } else {
      this._drawCaptainStage(ctx, c, v, matX + 10, stageTop, matW - 20, stageH, size, popMain);
    }

    // Bottom footer inside mat: dashed "really ..." ghost chip on traps, or given summary in what-if
    let botTxt = null;
    if (v.wrong && ghostK > 0.05) {
      if (dr === 'allowRepeats3' || dr === 'addThreeSlots') botTxt = 'really ' + fmt(t.ordered) + ' lists';
      else if (dr === 'divideByThree' || dr === 'keepOrderedCount') botTxt = 'really ' + fmt(t.teams) + ' teams';
      else if (dr === 'orderedTwoLeft' || dr === 'subtractOneTeam') botTxt = 'really ' + fmt(t.withCap) + ' teams';
    } else if (gh && !v.method && v.shown === 'end') {
      botTxt = 'given: ' + fmt(gh.t.withCap) + ' teams';
    }
    if (botTxt) {
      const bSz = Math.max(14, size - 2);
      const bm = chipSize(ctx, c, botTxt, bSz);
      outlineChip(ctx, c, botTxt, matX + (matW - bm.w) / 2, matY + matH - 16, bSz, c.label);
    }
  }

  /** Compact row of numbered player jersey tokens across the top of the roster mat. */
  _drawPlayerStrip(ctx, c, v, x, y, w, h) {
    const { P, draw: dr } = v;
    const n = Math.min(12, Math.max(3, P.n));
    const gap = 5;
    const chipW = Math.min(30, Math.floor((w - gap * (n - 1)) / n));
    const totalW = chipW * n + gap * (n - 1);
    const sx = x + Math.floor((w - totalW) / 2);
    const chgN = !!v.changed?.n;

    for (let i = 0; i < n; i++) {
      const cx0 = sx + i * (chipW + gap);
      const isCap = i === 0 && (dr === 'chooseTwoFromRest' || dr === 'orderedTwoLeft' || dr === 'subtractOneTeam');
      const isPicked = (i < 3 && (dr === 'divideByThreeFact' || dr === 'divideByThree' || dr === 'keepOrderedCount'))
        || (i < 2 && dr === 'mulThreeSlots');
      const isDup = i === 0 && dr === 'allowRepeats3';

      ctx.save();
      rr(ctx, cx0, y + 2, chipW, h - 4, 7);
      if (isDup) {
        ctx.fillStyle = alpha(c.bad, 0.25);
        ctx.fill();
        hatch(ctx, alpha(c.bad, 0.65), cx0, y + 2, chipW, h - 4, 6);
        rr(ctx, cx0, y + 2, chipW, h - 4, 7);
        ctx.lineWidth = 2;
        ctx.strokeStyle = c.bad;
        ctx.stroke();
      } else if (isCap) {
        ctx.fillStyle = chgN ? c.s5ink : c.s1;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = darken(chgN ? c.s5ink : c.s1, 0.3);
        ctx.stroke();
      } else if (isPicked) {
        const pCol = chgN ? c.s5ink : c.s2;
        ctx.fillStyle = mix(c.bgSurface, pCol, 0.28);
        ctx.fill();
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = pCol;
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = c.bgSurface;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = chgN ? alpha(c.s5ink, 0.8) : alpha(c.stroke, 0.75);
        ctx.stroke();
      }

      const lbl = isCap ? 'A*' : String.fromCharCode(65 + i);
      ctx.font = font(c, 800, Math.min(14, Math.max(11, chipW * 0.5)), true);
      ctx.fillStyle = isCap ? inkOn(c, chgN ? c.s5ink : c.s1) : (isDup ? c.bad : c.label);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, cx0 + chipW / 2, y + h / 2 + 1);
      ctx.restore();
    }
  }

  /** Setup and Step 1: three roster slot cards (mystery '?' in setup; n x (n-1) x (n-2) in s1). */
  _drawSlotsStage(ctx, c, v, x, y, w, h, size, popMain, isSetup) {
    const { P, draw: dr } = v;
    const n = P.n;
    const chgN = !!v.changed?.n;
    const c1 = chgN ? c.s5ink : c.s1;
    const c2 = chgN ? c.s5ink : c.s2;
    const c3 = chgN ? c.s5ink : c.s3;

    const gap = Math.min(16, Math.max(10, w * 0.035));
    const cardW = Math.floor((w - 16 - gap * 2) / 3);
    const startX = x + Math.floor((w - (cardW * 3 + gap * 2)) / 2);
    const cardH = Math.min(92, Math.max(66, Math.round(h * 0.54)));
    const cardY = y + h - cardH - (isSetup ? 18 : 6);

    const specs = [
      { title: isSetup ? 'Spot 1' : '1st', sub: isSetup ? 'player' : 'all ' + fmt(n), fill: mix(c.bgSurface, c1, 0.18), rim: c1, tag: fmt(n), bg: c1 },
      { title: isSetup ? 'Spot 2' : '2nd', sub: isSetup ? 'player' : '1 used', fill: mix(c.bgSurface, c2, 0.16), rim: c2, tag: fmt(n - 1), bg: c2 },
      { title: isSetup ? 'Spot 3' : '3rd', sub: isSetup ? 'player' : '2 used', fill: mix(c.bgSurface, c3, 0.16), rim: c3, tag: fmt(n - 2), bg: c3 },
    ];

    if (dr === 'allowRepeats3') {
      specs[1].tag = fmt(n); specs[1].bg = c.bad; specs[1].bad = true; specs[1].hatchBad = true; specs[1].sub = 'dup A';
      specs[2].tag = fmt(n); specs[2].bg = c.bad; specs[2].bad = true; specs[2].hatchBad = true; specs[2].sub = 'dup A';
    } else if (dr === 'addThreeSlots') {
      specs[1].bad = true; specs[1].bg = c.bad; specs[1].sub = 'added';
      specs[2].bad = true; specs[2].bg = c.bad; specs[2].sub = 'added';
    }

    const centers = [];
    for (let i = 0; i < 3; i++) {
      const sx = startX + i * (cardW + gap);
      const sp = specs[i];
      centers.push({ x: sx + cardW / 2, topY: cardY });

      ctx.save();
      rr(ctx, sx, cardY + 4, cardW, cardH - 4, 10);
      ctx.fillStyle = mix(sp.fill, c.stroke, 0.55);
      ctx.fill();
      rr(ctx, sx, cardY, cardW, cardH - 3, 10);
      ctx.fillStyle = sp.fill;
      ctx.fill();

      if (sp.hatchBad) {
        hatch(ctx, alpha(c.bad, 0.42), sx + 2, cardY + 2, cardW - 4, cardH - 7, 8);
      }

      rr(ctx, sx, cardY, cardW, cardH - 3, 10);
      ctx.lineWidth = sp.bad ? 3 : 2;
      ctx.strokeStyle = sp.bad ? c.bad : sp.rim;
      if (isSetup) ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      const lblSz = Math.max(14, size - 2);
      ctx.font = font(c, 800, lblSz);
      ctx.fillStyle = sp.bad ? c.bad : c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sp.title, sx + cardW / 2, cardY + cardH * 0.34);

      ctx.font = font(c, 700, Math.max(13, lblSz - 1));
      ctx.fillStyle = sp.bad ? c.bad : c.labelMuted;
      ctx.fillText(sp.sub, sx + cardW / 2, cardY + cardH * 0.7);
      ctx.restore();

      const tagY = cardY - Math.max(18, Math.round(size * 0.92));
      const tagSz = Math.max(15, size - 1);
      if (isSetup) {
        drawTag(ctx, c, sx + cardW / 2, tagY, '?', c.bgSurface, tagSz, { mystery: true });
      } else {
        drawTag(ctx, c, sx + cardW / 2, tagY, sp.tag, sp.bg, tagSz, {
          tilt: sp.bad ? (i === 1 ? -0.08 : 0.08) : 0,
          scale: popMain,
        });
      }
    }

    if (isSetup) {
      // Bracket underneath: "{A, B, C} = {C, A, B}"
      const by = cardY + cardH + 11;
      ctx.save();
      ctx.font = font(c, 800, Math.max(13, size - 3));
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('{A, B, C} = {C, A, B} (1 team)', x + w / 2, by);
      ctx.restore();
      return;
    }

    const opSym = dr === 'addThreeSlots' ? '+' : String.fromCharCode(215);
    const opBad = dr !== 'mulThreeSlots';
    const opY = cardY - Math.max(18, Math.round(size * 0.92));
    for (let i = 0; i < 2; i++) {
      const mx = (centers[i].x + centers[i + 1].x) / 2;
      drawOpCircle(ctx, c, mx, opY, opSym, opBad, Math.max(15, size - 1));
    }

    if (dr === 'mulThreeSlots') {
      drawBadge(ctx, c, 'check', centers[1].x, cardY + cardH - 12, 9, c.s3);
    } else {
      drawBadge(ctx, c, 'cross', centers[2].x, cardY + 4, 9, c.bad);
    }
  }

  /** Step 2: 6-row permutation bundle (ABC..CBA) collapsing into 1 unordered team badge (or hatched duplicates). */
  _drawBundleStage(ctx, c, v, x, y, w, h, size, popMain) {
    const { draw: dr } = v;
    const chgN = !!v.changed?.n;
    const goodCol = chgN ? c.s5ink : c.s3;
    const bundleCol = chgN ? c.s5ink : c.s1;

    // Left box: 6 ordered arrangements of {A, B, C}
    const leftW = Math.round(w * 0.44);
    const midW = Math.round(w * 0.22);
    const rightW = w - leftW - midW - 8;
    const boxY = y + 4;
    const boxH = Math.max(94, h - 8);

    const lx = x + 2;
    ctx.save();
    rr(ctx, lx, boxY + 3, leftW, boxH - 3, 10);
    ctx.fillStyle = mix(c.bgSurface, bundleCol, 0.45);
    ctx.fill();
    rr(ctx, lx, boxY, leftW, boxH - 3, 10);
    ctx.fillStyle = mix(c.bgSurface, bundleCol, 0.14);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = bundleCol;
    ctx.stroke();

    const hdrSz = Math.max(13, size - 3);
    ctx.font = font(c, 800, hdrSz);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('6 orders (3!)', lx + leftW / 2, boxY + 13);

    // 2 cols x 3 rows of ordered chips
    const perms = ['ABC', 'ACB', 'BAC', 'BCA', 'CAB', 'CBA'];
    const padX = 8, colGap = 6, rowGap = 5;
    const cellW = Math.floor((leftW - padX * 2 - colGap) / 2);
    const gridTop = boxY + 24;
    const cellH = Math.max(18, Math.floor((boxH - 32 - rowGap * 2) / 3));
    const cellSz = Math.max(13, Math.min(14, size - 2));

    for (let i = 0; i < 6; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx0 = lx + padX + col * (cellW + colGap);
      const cy0 = gridTop + row * (cellH + rowGap);
      rr(ctx, cx0, cy0, cellW, cellH, 6);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = alpha(bundleCol, 0.75);
      ctx.stroke();
      ctx.font = font(c, 800, cellSz, true);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(perms[i], cx0 + cellW / 2, cy0 + cellH / 2 + 1);
    }
    ctx.restore();

    // Middle: collapse arrow + divisor pill
    const mx = lx + leftW + midW / 2 + 2;
    const my = boxY + boxH * 0.5;
    const opBad = dr !== 'divideByThreeFact';
    const opLbl = dr === 'divideByThreeFact' ? (DIV.trim() + ' 6') : (dr === 'divideByThree' ? (DIV.trim() + ' 3') : 'no ' + DIV.trim());

    ctx.save();
    ctx.strokeStyle = opBad ? c.bad : goodCol;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx + leftW + 4, my);
    ctx.lineTo(lx + leftW + midW - 2, my);
    ctx.stroke();
    // Arrowhead
    ctx.fillStyle = opBad ? c.bad : goodCol;
    ctx.beginPath();
    ctx.moveTo(lx + leftW + midW + 2, my);
    ctx.lineTo(lx + leftW + midW - 6, my - 5);
    ctx.lineTo(lx + leftW + midW - 6, my + 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawTag(ctx, c, mx, my - 22, opLbl, opBad ? c.bad : goodCol, Math.max(13, size - 3), {
      tilt: opBad ? -0.07 : 0,
      scale: popMain,
    });

    // Right box: resulting team badge(s)
    const rx = lx + leftW + midW + 6;
    ctx.save();
    rr(ctx, rx, boxY + 3, rightW, boxH - 3, 10);
    ctx.fillStyle = mix(c.bgSurface, opBad ? c.bad : goodCol, 0.45);
    ctx.fill();
    rr(ctx, rx, boxY, rightW, boxH - 3, 10);
    ctx.fillStyle = mix(c.bgSurface, opBad ? c.bad : goodCol, 0.14);
    ctx.fill();
    ctx.lineWidth = opBad ? 3 : 2;
    ctx.strokeStyle = opBad ? c.bad : goodCol;
    ctx.stroke();

    if (dr === 'divideByThreeFact') {
      ctx.font = font(c, 800, hdrSz);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('1 team', rx + rightW / 2, boxY + 16);

      drawTag(ctx, c, rx + rightW / 2, boxY + boxH * 0.52, '{A,B,C}', goodCol, Math.max(14, size - 2), { scale: popMain });
      drawBadge(ctx, c, 'check', rx + rightW / 2, boxY + boxH - 16, 9, goodCol);
    } else if (dr === 'divideByThree') {
      ctx.font = font(c, 800, hdrSz);
      ctx.fillStyle = c.bad;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('2x counted', rx + rightW / 2, boxY + 14);

      const bH = 26;
      const b1Y = boxY + 26;
      const b2Y = b1Y + bH + 7;
      // First badge (clean)
      rr(ctx, rx + 8, b1Y, rightW - 16, bH, 7);
      ctx.fillStyle = mix(c.bgSurface, goodCol, 0.25);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = goodCol;
      ctx.stroke();
      ctx.font = font(c, 800, Math.max(13, size - 3), true);
      ctx.fillStyle = c.label;
      ctx.fillText('{A,B,C}', rx + rightW / 2, b1Y + bH / 2 + 1);

      // Second badge (hatched duplicate)
      rr(ctx, rx + 8, b2Y, rightW - 16, bH, 7);
      ctx.fillStyle = alpha(c.bad, 0.25);
      ctx.fill();
      hatch(ctx, alpha(c.bad, 0.55), rx + 8, b2Y, rightW - 16, bH, 7);
      rr(ctx, rx + 8, b2Y, rightW - 16, bH, 7);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.bad;
      ctx.stroke();
      // Solid pill over hatch for legible text
      pill(ctx, c, 'dup', rx + rightW / 2, b2Y + bH / 2, { bg: c.bad, size: Math.max(13, size - 3), align: 'center' });
      drawBadge(ctx, c, 'cross', rx + rightW - 12, boxY + 12, 8, c.bad);
    } else {
      // keepOrderedCount: 6x duplicate
      ctx.font = font(c, 800, hdrSz);
      ctx.fillStyle = c.bad;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('6x counted', rx + rightW / 2, boxY + 15);

      const boxInY = boxY + 28;
      const boxInH = boxH - 42;
      rr(ctx, rx + 8, boxInY, rightW - 16, boxInH, 8);
      ctx.fillStyle = alpha(c.bad, 0.22);
      ctx.fill();
      hatch(ctx, alpha(c.bad, 0.5), rx + 8, boxInY, rightW - 16, boxInH, 7);
      rr(ctx, rx + 8, boxInY, rightW - 16, boxInH, 8);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.bad;
      ctx.stroke();

      pill(ctx, c, '6 copies', rx + rightW / 2, boxInY + boxInH / 2, { bg: c.bad, size: Math.max(13, size - 3), align: 'center' });
      drawBadge(ctx, c, 'cross', rx + rightW - 12, boxY + 12, 8, c.bad);
    }
    ctx.restore();
  }

  /** Step 3: Locked Captain card + 2 remaining unordered spots (or ordered pair / C - 1 trap). */
  _drawCaptainStage(ctx, c, v, x, y, w, h, size, popMain) {
    const { P, truth: t, claim: cl, draw: dr } = v;
    const n = P.n;
    const chgN = !!v.changed?.n;
    const capCol = chgN ? c.s5ink : c.s1;
    const pairCol = chgN ? c.s5ink : c.s3;
    const isSubOne = dr === 'subtractOneTeam';
    const isOrdTrap = dr === 'orderedTwoLeft';

    const boxY = y + 6;
    const boxH = Math.max(94, h - 10);
    const capW = Math.round(w * 0.30);
    const gap = 12;
    const pairW = w - capW - gap - 4;
    const cx0 = x + 2;
    const px0 = cx0 + capW + gap;

    // Left: Captain locked card
    ctx.save();
    rr(ctx, cx0, boxY + 3, capW, boxH - 3, 10);
    ctx.fillStyle = mix(c.bgSurface, isSubOne ? c.bad : capCol, 0.5);
    ctx.fill();
    rr(ctx, cx0, boxY, capW, boxH - 3, 10);
    ctx.fillStyle = mix(c.bgSurface, isSubOne ? c.bad : capCol, 0.18);
    ctx.fill();
    if (isSubOne) {
      hatch(ctx, alpha(c.bad, 0.4), cx0 + 2, boxY + 2, capW - 4, boxH - 7, 8);
    }
    rr(ctx, cx0, boxY, capW, boxH - 3, 10);
    ctx.lineWidth = isSubOne ? 3 : 2;
    ctx.strokeStyle = isSubOne ? c.bad : capCol;
    ctx.stroke();

    const lblSz = Math.max(13, size - 3);
    ctx.font = font(c, 800, lblSz);
    ctx.fillStyle = isSubOne ? c.bad : c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Spot 1', cx0 + capW / 2, boxY + 16);

    drawTag(ctx, c, cx0 + capW / 2, boxY + boxH * 0.52, isSubOne ? 'any?' : 'Cap A', isSubOne ? c.bad : capCol, Math.max(13, size - 3), {
      tilt: isSubOne ? -0.06 : 0,
      scale: popMain,
    });

    ctx.font = font(c, 700, Math.max(13, lblSz - 1));
    ctx.fillStyle = isSubOne ? c.bad : c.labelMuted;
    ctx.fillText(isSubOne ? 'not locked' : 'fixed (1)', cx0 + capW / 2, boxY + boxH - 14);
    ctx.restore();

    // Right: remaining 2 spots from (n - 1) players
    ctx.save();
    if (isSubOne) ctx.globalAlpha *= 0.45;
    rr(ctx, px0, boxY + 3, pairW, boxH - 3, 10);
    ctx.fillStyle = mix(c.bgSurface, isOrdTrap ? c.bad : pairCol, 0.45);
    ctx.fill();
    rr(ctx, px0, boxY, pairW, boxH - 3, 10);
    ctx.fillStyle = mix(c.bgSurface, isOrdTrap ? c.bad : pairCol, 0.14);
    ctx.fill();
    ctx.lineWidth = isOrdTrap ? 3 : 2;
    ctx.strokeStyle = isOrdTrap ? c.bad : pairCol;
    ctx.stroke();

    ctx.font = font(c, 800, lblSz);
    ctx.fillStyle = isOrdTrap ? c.bad : c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Pick 2 of ' + fmt(n - 1) + ' left', px0 + pairW / 2, boxY + 16);

    const midY = boxY + boxH * 0.52;
    if (dr === 'chooseTwoFromRest') {
      // Show (n-1)x(n-2) / 2! = withCap
      const expr = fmt(n - 1) + TIMES + fmt(n - 2) + DIV + '2! = ' + fmt(t.withCap);
      drawTag(ctx, c, px0 + pairW / 2, midY, expr, pairCol, Math.max(13, size - 3), { scale: popMain });
      ctx.font = font(c, 700, Math.max(13, lblSz - 1));
      ctx.fillStyle = c.labelMuted;
      ctx.fillText('BC = CB (1 pair)', px0 + pairW / 2, boxY + boxH - 14);
      drawBadge(ctx, c, 'check', px0 + pairW - 14, boxY + 14, 8, pairCol);
    } else if (isOrdTrap) {
      // Show BC and hatched CB dup! side by side
      const chipW = Math.floor((pairW - 28) / 2);
      const cY = midY - 13;
      const cH = 26;
      rr(ctx, px0 + 10, cY, chipW, cH, 7);
      ctx.fillStyle = mix(c.bgSurface, c.s2, 0.25);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.s2;
      ctx.stroke();
      ctx.font = font(c, 800, Math.max(12, size - 3), true);
      ctx.fillStyle = c.label;
      ctx.fillText('B, C', px0 + 10 + chipW / 2, midY + 1);

      const x2 = px0 + 18 + chipW;
      rr(ctx, x2, cY, chipW, cH, 7);
      ctx.fillStyle = alpha(c.bad, 0.25);
      ctx.fill();
      hatch(ctx, alpha(c.bad, 0.55), x2, cY, chipW, cH, 7);
      rr(ctx, x2, cY, chipW, cH, 7);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.bad;
      ctx.stroke();
      pill(ctx, c, 'C,B dup', x2 + chipW / 2, midY, { bg: c.bad, size: Math.max(13, size - 3), align: 'center' });

      ctx.font = font(c, 800, Math.max(13, lblSz - 1));
      ctx.fillStyle = c.bad;
      ctx.fillText('no ' + DIV.trim() + ' 2! (2x each pair)', px0 + pairW / 2, boxY + boxH - 14);
      drawBadge(ctx, c, 'cross', px0 + pairW - 14, boxY + 14, 8, c.bad);
    }
    ctx.restore();

    if (isSubOne) {
      drawTag(ctx, c, x + w / 2, boxY + boxH * 0.5, fmt(t.teams) + MINUS + '1 = ' + fmt(cl.withCap), c.bad, Math.max(14, size - 2), {
        tilt: -0.05,
        scale: popMain,
      });
    }
  }

  /** Working: rimmed notebook card with numbered 3D badges ("really" row outlined dashed). */
  _trColumn(ctx, c, v, Ly, u) {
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

  /** Bottom zone: setup shows 4 rimmed given tiles; active steps show a rimmed count comparison bar. */
  _trCompareBar(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    if (!v.method && v.solved === 0) {
      const gap = 8;
      const tileW = Math.floor((S.w - gap * 3) / 4);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Players n', val: fmt(P.n), col: c.s1 },
        { title: 'Team size', val: '3', col: c.s2 },
        { title: 'Order', val: 'No order', col: c.s3 },
        { title: 'Repeats', val: 'None', col: c.stroke },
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
    const hasGhostTrack = !!(L.trueVal != null && L.trueVal > 0);
    const by = S.y + (hasGhostTrack ? 42 : 47);
    const bh = hasGhostTrack ? 24 : 28;

    const denom = Math.max(L.cap, L.val, L.trueVal || 0, 1);
    const k = bw / denom;

    // Recessed track
    rr(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    // Active bar
    const sw = Math.max(4, L.val * k * grow);
    ctx.save();
    rr(ctx, bx, by + 2, sw, bh, 7);
    ctx.fillStyle = darken(L.col, 0.35);
    ctx.fill();
    rr(ctx, bx, by, sw, bh - 2, 7);
    ctx.fillStyle = L.col;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = darken(L.col, 0.35);
    ctx.stroke();
    if (sw > 18) {
      ctx.strokeStyle = alpha(lighten(L.col, 0.55), 0.7);
      ctx.beginPath();
      ctx.moveTo(bx + 6, by + 4);
      ctx.lineTo(bx + Math.min(sw - 6, 48), by + 4);
      ctx.stroke();
    }
    ctx.restore();

    // Overflow past cap: hatched in --sim-bad
    if (L.capMark && L.val * grow > L.cap + 1e-9) {
      const xo = bx + L.cap * k;
      const xe = bx + L.val * grow * k;
      if (xe - xo > 2) {
        ctx.save();
        rr(ctx, xo, by, xe - xo, bh - 2, 6);
        ctx.fillStyle = alpha(c.bad, 0.38);
        ctx.fill();
        hatch(ctx, darken(c.bad, 0.25), xo, by, xe - xo, bh - 2, 8);
        rr(ctx, xo, by, xe - xo, bh - 2, 6);
        ctx.lineWidth = 2;
        ctx.strokeStyle = darken(c.bad, 0.25);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Dashed ghost track underneath
    if (hasGhostTrack && ghostA > 0.02) {
      ctx.save();
      ctx.globalAlpha *= ghostA;
      const gy = by + bh + 4, ghH = 10;
      const gw = Math.max(4, L.trueVal * k);
      dashRect(ctx, L.ghostMuted ? c.labelMuted : c.label, bx, gy, gw, ghH);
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

      if (L.val * grow > L.cap + 1e-9 && grow > 0.7) {
        drawBadge(ctx, c, 'cross', xm, by + bh / 2, 10, c.bad);
      }
    }
  }
}

function drawOpCircle(ctx, c, mx, my, sym, bad, opSz) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(mx, my, 12, 0, Math.PI * 2);
  ctx.fillStyle = bad ? c.bad : c.bgSurface;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = bad ? darken(c.bad, 0.3) : c.stroke;
  ctx.stroke();
  ctx.font = font(c, 800, opSz, true);
  ctx.fillStyle = bad ? inkOn(c, c.bad) : c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(sym, mx, my + 1);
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

/** Tactile rounded count tag centered at (cx, cy). */
function drawTag(ctx, c, cx, cy, text, bg, size, opt = {}) {
  const sc = opt.scale ?? 1;
  if (sc <= 0.03) return;
  const { w, h } = chipSize(ctx, c, text, size);
  const bw = Math.max(w, h + 6);
  ctx.save();
  if (opt.dim) ctx.globalAlpha *= 0.42;
  ctx.translate(cx, cy);
  if (opt.tilt) ctx.rotate(opt.tilt);
  if (sc !== 1) ctx.scale(sc, sc);
  const x0 = -bw / 2, y0 = -h / 2;

  if (opt.mystery) {
    rr(ctx, x0, y0, bw, h, h / 2);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.stroke;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = font(c, 800, size, true);
    ctx.fillStyle = c.labelMuted;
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

/** Bottom comparison bar specification across steps 1, 2, 3, and what-if. */
function barSpecOf(v, c) {
  const { P, truth: t, claim: cl, method, mstep, solved, ghost: gh, changed: chg } = v;
  const n = P.n;

  // Step 1: ordered 3-player lists P(n, 3)
  if ((method && mstep === 's1') || (!method && solved === 1)) {
    if (!v.wrong) {
      return {
        cap: t.ordered, capMark: true, val: t.ordered, col: chg.n ? c.s5ink : c.s3, trueVal: null,
        leftText: 'P(' + fmt(n) + ', 3) = ' + fmt(n) + TIMES + fmt(n - 1) + TIMES + fmt(n - 2),
        leftShort: fmt(n) + TIMES + fmt(n - 1) + TIMES + fmt(n - 2) + ' = ' + fmt(t.ordered),
        rightText: fmt(t.ordered) + NB + 'lists',
        rightCmp: !!chg.n,
      };
    }
    if (method === 'allowRepeats3') {
      return {
        cap: t.ordered, capMark: true, val: cl.ordered, col: c.s1, trueVal: t.ordered,
        leftText: fmt(n) + TIMES + fmt(n) + TIMES + fmt(n) + ' = ' + fmt(cl.ordered) + ' (+' + fmt(t.extraRepeats3) + ' repeats)',
        leftShort: fmt(cl.ordered) + ' (+' + fmt(t.extraRepeats3) + ' repeats)',
        leftBad: true,
        rightText: 'really ' + fmt(t.ordered),
        rightBad: true,
      };
    }
    // addThreeSlots
    return {
      cap: t.ordered, capMark: true, val: cl.ordered, col: c.bad, trueVal: t.ordered,
      leftText: fmt(n) + ' + ' + fmt(n - 1) + ' + ' + fmt(n - 2) + ' = ' + fmt(cl.ordered) + ' (adds slots)',
      leftShort: fmt(n) + ' + ' + fmt(n - 1) + ' + ' + fmt(n - 2) + ' = ' + fmt(cl.ordered),
      leftBad: true,
      rightText: 'really ' + fmt(t.ordered),
      rightBad: true,
    };
  }

  // Step 2: unordered 3-player teams C(n, 3) = P(n, 3) / 6
  if ((method && mstep === 's2') || (!method && solved === 2)) {
    if (!v.wrong) {
      return {
        cap: t.teams, capMark: true, val: t.teams, col: chg.n ? c.s5ink : c.s3, trueVal: null,
        leftText: 'C(' + fmt(n) + ', 3) = ' + fmt(t.ordered) + DIV + '6',
        leftShort: fmt(t.ordered) + DIV + '6 = ' + fmt(t.teams),
        rightText: fmt(t.teams) + NB + 'teams',
        rightCmp: !!chg.n,
      };
    }
    if (method === 'divideByThree') {
      return {
        cap: t.teams, capMark: true, val: cl.teams, col: c.s2, trueVal: t.teams,
        leftText: fmt(t.ordered) + DIV + '3 = ' + fmt(cl.teams) + ' (2x every team)',
        leftShort: fmt(cl.teams) + ' (2x every team)',
        leftBad: true,
        rightText: 'really ' + fmt(t.teams),
        rightBad: true,
      };
    }
    // keepOrderedCount
    return {
      cap: t.teams, capMark: true, val: cl.teams, col: c.s1, trueVal: t.teams,
      leftText: fmt(cl.teams) + ' (6x every team)',
      leftShort: fmt(cl.teams) + ' (6x overcount)',
      leftBad: true,
      rightText: 'really ' + fmt(t.teams),
      rightBad: true,
    };
  }

  // Step 3 / end / what-if: teams including the captain C(n - 1, 2)
  if (!v.wrong) {
    return {
      cap: gh ? Math.max(t.withCap, gh.t.withCap) : t.withCap,
      capMark: !gh,
      val: t.withCap,
      col: chg.n ? c.s5ink : c.s3,
      trueVal: gh ? gh.t.withCap : null,
      ghostMuted: true,
      leftText: 'With Cap: C(' + fmt(n - 1) + ', 2) = (' + fmt(n - 1) + TIMES + fmt(n - 2) + ')' + DIV + '2',
      leftShort: 'C(' + fmt(n - 1) + ', 2) = ' + fmt(t.withCap),
      rightText: fmt(t.withCap) + NB + 'teams',
      rightCmp: !!chg.n,
    };
  }

  if (method === 'orderedTwoLeft') {
    return {
      cap: t.withCap, capMark: true, val: cl.withCap, col: c.s2, trueVal: t.withCap,
      leftText: fmt(n - 1) + TIMES + fmt(n - 2) + ' = ' + fmt(cl.withCap) + ' (2x each pair)',
      leftShort: fmt(cl.withCap) + ' (2x each pair)',
      leftBad: true,
      rightText: 'really ' + fmt(t.withCap),
      rightBad: true,
    };
  }

  // subtractOneTeam
  return {
    cap: t.withCap, capMark: true, val: cl.withCap, col: c.s1, trueVal: t.withCap,
    leftText: fmt(t.teams) + MINUS + '1 = ' + fmt(cl.withCap) + ' (keeps teams without Cap)',
    leftShort: fmt(t.teams) + MINUS + '1 = ' + fmt(cl.withCap),
    leftBad: true,
    rightText: 'really ' + fmt(t.withCap),
    rightBad: true,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const n = P.n;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if n = ' + fmt(n) + ': lists = ' + fmt(t.ordered), 'cmp', 9);
    add('teams = ' + fmt(t.teams) + ', with Cap = ' + fmt(t.withCap), 'cmp', 9);
  }

  switch (dr) {
    case 'mulThreeSlots':
      add('3 ordered slots: ' + fmt(n) + TIMES + fmt(n - 1) + TIMES + fmt(n - 2), 's1');
      add('no player picked twice', 's2');
      add('ordered lists = ' + fmt(t.ordered), 'lawn', 3);
      break;
    case 'allowRepeats3':
      add(fmt(n) + TIMES + fmt(n) + TIMES + fmt(n) + ' = ' + fmt(cl.ordered), 'bad');
      add('adds ' + fmt(t.extraRepeats3) + ' repeat lists', 'bad');
      add('really ' + fmt(n) + TIMES + fmt(n - 1) + TIMES + fmt(n - 2) + ' = ' + fmt(t.ordered), 'really', 2);
      break;
    case 'addThreeSlots':
      add(fmt(n) + ' + ' + fmt(n - 1) + ' + ' + fmt(n - 2) + ' = ' + fmt(cl.ordered), 'bad');
      add('choices multiply across slots', 'bad');
      add('really ' + fmt(n) + TIMES + fmt(n - 1) + TIMES + fmt(n - 2) + ' = ' + fmt(t.ordered), 'really', 2);
      break;
    case 'divideByThreeFact':
      add('ordered lists from (a): ' + fmt(t.ordered), 'muted');
      add('each team has 3! = 6 orders', 's2');
      add('teams = ' + fmt(t.ordered) + DIV + '6 = ' + fmt(t.teams), 'lawn', 3);
      break;
    case 'divideByThree':
      add(fmt(t.ordered) + DIV + '3 = ' + fmt(cl.teams), 'bad');
      add('3 players have 6 orders, not 3', 'bad');
      add('really ' + fmt(t.ordered) + DIV + '6 = ' + fmt(t.teams), 'really', 2);
      break;
    case 'keepOrderedCount':
      add('kept ' + fmt(cl.teams) + ' ordered lists', 'bad');
      add('counts every team 6 times', 'bad');
      add('really ' + fmt(t.ordered) + DIV + '6 = ' + fmt(t.teams), 'really', 2);
      break;
    case 'chooseTwoFromRest':
      add('Cap takes 1 spot; ' + fmt(n - 1) + ' left', 's1');
      add('2 unordered spots: (' + fmt(n - 1) + TIMES + fmt(n - 2) + ')' + DIV + '2!', 's2');
      add('with Cap = ' + fmt(t.withCap) + ' teams', 'lawn', 3);
      break;
    case 'orderedTwoLeft':
      add(fmt(n - 1) + TIMES + fmt(n - 2) + ' = ' + fmt(cl.withCap), 'bad');
      add('counts BC and CB as 2 teams', 'bad');
      add('really ' + fmt(cl.withCap) + DIV + '2 = ' + fmt(t.withCap), 'really', 2);
      break;
    case 'subtractOneTeam':
      add(fmt(t.teams) + MINUS + '1 = ' + fmt(cl.withCap), 'bad');
      add('keeps teams that omit Cap', 'bad');
      add('really (' + fmt(n - 1) + TIMES + fmt(n - 2) + ')' + DIV + '2 = ' + fmt(t.withCap), 'really', 2);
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
  const P = { ...TeamRosterScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(TeamRosterScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return TeamRosterScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && TeamRosterScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? TeamRosterScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['mulThreeSlots', 'divideByThreeFact', 'chooseTwoFromRest'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && TeamRosterScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: TeamRosterScene.METHODS[cs.method].step };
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
