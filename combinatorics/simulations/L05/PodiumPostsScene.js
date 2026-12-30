/**
 * PodiumPostsScene - q-l05-p01, sprint final medal podium solved by permutations P(n, r).
 * A sprint final has n runners competing for 3 distinct medals: 1st (Gold), 2nd (Silver), 3rd (Bronze).
 * No runner can win more than one medal, and medal order matters.
 * The decision-problem@1 plugin drives it by a plain state: applyState({ params, upTo, run, compare, play }).
 * Hero: "medal podium board". A graph-paper stadium board holds a 3-step Olympic medal podium (2nd Silver left,
 * 1st Gold center, 3rd Bronze right) with finalist jersey tokens above each active slot:
 *   setup (start/s1 with no method): shows only the n runner jersey tokens, the 3-step podium (Gold, Silver, Bronze),
 *       and dashed mystery "?" badges on each slot (zero answer leaks).
 *   s1  top 2 medals P(n, 2) = n(n - 1): mulTwoSlots lights Gold (n) x Silver (n - 1) with one jersey marked used.
 *       Trap allowRepeats2 puts n choices on Silver with a hatched --sim-bad duplicate jersey token (#1 = #1!);
 *       trap addTwoSlots links Gold and Silver with a red "+" bar instead of multiplying.
 *   s2  all 3 medals P(n, 3) = P(n, 2) * (n - 2): mulThirdSlot extends the top-2 bracket by x (n - 2) for Bronze.
 *       Trap allowRepeats3 keeps n choices on all three slots with hatched --sim-bad duplicate jersey tokens;
 *       trap addThirdSlot links the top-2 count and Bronze (n - 2) with a red "+" bar.
 *   s3  3-place podiums with defending champion fixed in 1st (Gold): fixGoldPerm2 locks Gold to "Champ" (1 choice)
 *       and multiplies Silver (n - 1) x Bronze (n - 2).
 *       Trap fixGoldRepeat keeps (n - 1) on Bronze too with a hatched --sim-bad duplicate jersey token;
 *       trap subOneFromTotal subtracts 1 from the full P(n, 3) total instead of fixing 1st place.
 *   working (right): rimmed notebook card with numbered step badges ("really" row outlined dashed).
 *   count comparison strip (bottom): setup shows 4 rimmed given tiles; active steps compare the claimed count
 *       against the true permutation count with hatched --sim-bad overflow and a dashed truth/given track below.
 * Colour map (one concept = one colour): --sim-series-1 Gold / runners; --sim-series-2 Silver; --sim-series-3
 * Bronze / valid permutation answers; --sim-bad trap / overflow / duplicate highlights; --sim-series-5-ink
 * what-if changed numbers. True / given-world references are dashed outlines in --sim-label / --sim-label-muted.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, pill, chipSize, rr, font, alpha, inkOn,
  darken, lighten, mix, outBack, drawBadge, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { stateKey, emitState } from 'simulations/base/SceneWorlds.js';

const TIMES = ' ' + String.fromCharCode(215) + ' ';
const MINUS = ' ' + String.fromCharCode(8722) + ' ';
const NB = String.fromCharCode(160);
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = { s1: 'mulTwoSlots', s2: 'mulThirdSlot', s3: 'fixGoldPerm2', end: 'fixGoldPerm2' };

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e4) / 1e4;
  return String(Object.is(r, -0) ? 0 : r);
};
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export class PodiumPostsScene extends SimScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A medal podium board on graph paper showing a three-step podium for Gold, Silver, and Bronze medals with numbered runner jersey tokens above each slot. On the right, a working card lists the chosen counting method step by step. When a method differs from the truth, tilted tags, hatched duplicate tokens, and dashed ghost outlines marked really show the true count beside it. A comparison strip at the bottom contrasts the claimed count against the true permutation count. A what-if choice redraws the podium board for the changed runner count in the what-if colour with the original given world shown as dashed outlines.';

  static METHODS = {
    allowRepeats2: { step: 's1' },
    mulTwoSlots: { step: 's1' },
    addTwoSlots: { step: 's1' },
    allowRepeats3: { step: 's2' },
    addThirdSlot: { step: 's2' },
    mulThirdSlot: { step: 's2' },
    fixGoldPerm2: { step: 's3' },
    fixGoldRepeat: { step: 's3' },
    subOneFromTotal: { step: 's3' },
  };

  static PARAMS = { n: 8 };

  static UNITS = {
    p2: 'ways',
    p3: 'ways',
    fixedGold: 'ways',
    silverChoices: 'runners',
    bronzeChoices: 'runners',
    extraRepeats2: 'ways',
    extraRepeats3: 'ways',
    extraFixed: 'ways',
  };

  static LABELS = {
    p2: 'top 2 medals (Gold & Silver)',
    p3: 'all 3 medals (Gold, Silver & Bronze)',
    fixedGold: 'podiums with champion in Gold',
    silverChoices: 'choices left for Silver',
    bronzeChoices: 'choices left for Bronze',
  };

  /**
   * Pure. No method: true permutation counts for n runners. method: what that method claims.
   * from: { p2, p3 } supports error-carried-forward (ECF) from earlier parts.
   */
  static outcome(params = {}) {
    const p = { ...PodiumPostsScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const nVal = Number(p.n);
    if (!Number.isFinite(nVal) || !Number.isInteger(nVal) || nVal < 3) {
      throw new Error('podium outcome: param n must be an integer >= 3');
    }
    if (method && !PodiumPostsScene.METHODS[method]) {
      throw new Error('podium outcome: unknown method ' + method);
    }
    const fin = (k) => (
      from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k]))
        ? Number(from[k])
        : null
    );

    const n = nVal;
    const t = {};
    t.silverChoices = n - 1;
    t.bronzeChoices = n - 2;
    t.p2 = n * (n - 1);
    const fp2 = fin('p2');
    if (fp2 != null) t.p2 = fp2;

    t.p3 = t.p2 * (n - 2);
    const fp3 = fin('p3');
    if (fp3 != null) t.p3 = fp3;

    t.fixedGold = (n - 1) * (n - 2);
    t.extraRepeats2 = n * n - t.p2;
    t.extraRepeats3 = n * n * n - t.p3;
    t.extraFixed = (n - 1) * (n - 1) - t.fixedGold;

    const c = { ...t };
    if (method === 'allowRepeats2') {
      c.p2 = n * n;
    } else if (method === 'addTwoSlots') {
      c.p2 = n + (n - 1);
    } else if (method === 'allowRepeats3') {
      c.p3 = n * n * n;
    } else if (method === 'addThirdSlot') {
      c.p3 = t.p2 + (n - 2);
    } else if (method === 'fixGoldRepeat') {
      c.fixedGold = (n - 1) * (n - 1);
    } else if (method === 'subOneFromTotal') {
      c.fixedGold = t.p3 - 1;
    }

    const out = {};
    for (const key of Object.keys(c)) out[key] = r9(c[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._ppView = buildView(null);
    this._ppT = this._ppView.dur;
    this._ppKey = null;
    this._ppSent = true;
    this._ppLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._ppView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._ppT = play ? 0 : v.dur;
    this._ppKey = stateKey(state || {});
    this._ppSent = false;
    if (!play) this._ppSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._ppView && this._ppT < this._ppView.dur; }

  heroPoint() {
    const l = this._ppLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 220, y: 240 };
  }

  update(d) {
    if (!this._ppView || this._ppT >= this._ppView.dur) return;
    this._ppT = Math.min(this._ppView.dur, this._ppT + d);
    if (this._ppT >= this._ppView.dur) this._ppSettle();
  }

  _ppSettle() {
    if (this._ppSent || this._ppKey == null) return;
    this._ppSent = true;
    emitState(this, this._ppKey);
  }

  _ppLayout(v) {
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
    const v = this._ppView;
    const u = v.dur > 0 ? Math.min(1, this._ppT / v.dur) : 1;
    const Ly = this._ppLayout(v);
    this._ppLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._ppBoard(ctx, c, v, Ly, u);
    this._ppColumn(ctx, c, v, Ly, u);
    this._ppCompareBar(ctx, c, v, Ly, u);
  }

  /** Hero: medal podium board with 3-step Olympic podium and shrinking finalist jersey pools. */
  _ppBoard(ctx, c, v, Ly, u) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const popAt = (at) => (playing ? outBack(clamp01((u - at) / 0.24)) : 1);
    const chg = v.changed || {};
    const gh = v.ghost;
    const isSetup = !v.method && solved === 0;

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    // Top legend bar: n runners, 3 medals (and 'given' dashed chip in what-if)
    const ch = chipSize(ctx, c, 'Xy', size).h;
    const legItems = [
      { text: 'n = ' + fmt(P.n) + ' runners', col: chg.n ? c.s5ink : c.s1 },
      { text: '3 medals', col: c.stroke },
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

    // Graph-paper stadium mat underneath the legend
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

    // Top row inside mat: active stage badge (left) and verdict/result pill (right)
    let leftBadge = { text: 'no repeats', col: c.stroke };
    let rightBadge = null;

    if (isSetup) {
      leftBadge = { text: 'order matters', col: c.stroke };
    } else if (dr === 'mulTwoSlots') {
      leftBadge = { text: 'top 2 spots', col: c.s1 };
      rightBadge = { text: fmt(t.p2) + ' ways', col: chg.n ? c.s5ink : c.s3 };
    } else if (dr === 'allowRepeats2' || dr === 'addTwoSlots') {
      leftBadge = { text: 'top 2 spots', col: c.s1 };
      rightBadge = { text: fmt(cl.p2) + ' (off)', col: c.bad, tilt: -0.05 };
    } else if (dr === 'mulThirdSlot') {
      leftBadge = { text: 'all 3 medals', col: c.s1 };
      rightBadge = { text: fmt(t.p3) + ' ways', col: chg.n ? c.s5ink : c.s3 };
    } else if (dr === 'allowRepeats3' || dr === 'addThirdSlot') {
      leftBadge = { text: 'all 3 medals', col: c.s1 };
      rightBadge = { text: fmt(cl.p3) + ' (off)', col: c.bad, tilt: -0.05 };
    } else if (dr === 'fixGoldPerm2') {
      leftBadge = { text: 'Champ = 1st', col: chg.n ? c.s5ink : c.s1 };
      rightBadge = { text: fmt(t.fixedGold) + ' ways', col: chg.n ? c.s5ink : c.s3 };
    } else if (dr === 'fixGoldRepeat' || dr === 'subOneFromTotal') {
      leftBadge = { text: 'Champ = 1st', col: c.s1 };
      rightBadge = { text: fmt(cl.fixedGold) + ' (off)', col: c.bad, tilt: -0.05 };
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

    // Runner lane / jersey tokens strip (compact row showing n runners, with used/locked/duplicate states)
    const laneTop = matY + 10 + topCh + (rightBadge?.tilt ? 14 : 10);
    const laneH = 30;
    this._drawRunnerLane(ctx, c, v, matX + 10, laneTop, matW - 20, laneH, popMain);

    // 3-step Olympic Medal Podium geometry: left = 1st Gold, mid = 2nd Silver, right = 3rd Bronze
    // Arranged left-to-right in filling order (1st -> 2nd -> 3rd) as descending podium steps so multiplication flows naturally L->R!
    const podTop = laneTop + laneH + 14;
    const botPad = (v.wrong || (gh && !v.method && v.shown === 'end')) ? 34 : 14;
    const podBot = matY + matH - botPad;
    const podH = Math.max(96, podBot - podTop);
    const gap = Math.min(16, Math.max(10, matW * 0.03));
    const slotW = Math.floor((matW - 24 - gap * 2) / 3);
    const startX = matX + Math.floor((matW - (slotW * 3 + gap * 2)) / 2);

    const stepHeights = [
      Math.round(podH * 0.66), // 1st Gold (tallest)
      Math.round(podH * 0.54), // 2nd Silver (medium)
      Math.round(podH * 0.42), // 3rd Bronze (lower)
    ];

    Ly.heroX = matX + matW * 0.5;
    Ly.heroY = podTop + podH * 0.45;

    // Determine per-slot state for Gold (0), Silver (1), Bronze (2)
    const slots = this._slotSpecs(v, c);

    // Draw each podium block and its choice card above
    const centers = [];
    for (let i = 0; i < 3; i++) {
      const sx = startX + i * (slotW + gap);
      const sh = stepHeights[i];
      const sy = podBot - sh;
      const spec = slots[i];
      centers.push({ x: sx + slotW / 2, rightX: sx + slotW, topY: sy, cx: sx + slotW / 2, cy: sy + sh * 0.52 });

      // Recessed podium pedestal with 3D cushion lip
      ctx.save();
      if (spec.dim) ctx.globalAlpha *= 0.42;

      rr(ctx, sx, sy + 4, slotW, sh - 4, 10);
      ctx.fillStyle = mix(spec.fill, c.stroke, 0.55);
      ctx.fill();

      rr(ctx, sx, sy, slotW, sh - 3, 10);
      ctx.fillStyle = spec.fill;
      ctx.fill();

      if (spec.hatchBad) {
        hatch(ctx, alpha(c.bad, 0.42), sx + 2, sy + 2, slotW - 4, sh - 7, 8);
      }

      // Re-trace border cleanly after hatch
      rr(ctx, sx, sy, slotW, sh - 3, 10);
      ctx.lineWidth = spec.bad ? 3 : 2;
      ctx.strokeStyle = spec.bad ? c.bad : spec.rim;
      if (spec.dashed) ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Medal title on podium face
      const lblSz = Math.max(14, size - 2);
      ctx.font = font(c, 800, lblSz);
      ctx.fillStyle = spec.bad ? c.bad : c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(spec.rank, sx + slotW / 2, sy + 16);

      ctx.font = font(c, 700, Math.max(13, lblSz - 1));
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(spec.medal, sx + slotW / 2, sy + 33);

      // Sub-note inside podium (e.g. "locked", "dup #1!", "1 used") if space allows
      if (spec.sub && sh >= 56) {
        ctx.font = font(c, 800, Math.max(12, lblSz - 2));
        ctx.fillStyle = spec.bad ? c.bad : (spec.accentInk || c.labelMuted);
        ctx.fillText(spec.sub, sx + slotW / 2, podBot - 13);
      }
      ctx.restore();

      // Choice count tag hovering cleanly above the podium step
      const tagY = sy - Math.max(18, Math.round(size * 0.95));
      const tagSz = Math.max(15, size - 1);
      if (spec.mystery) {
        drawTag(ctx, c, sx + slotW / 2, tagY, '?', c.bgSurface, tagSz, { mystery: true });
      } else if (spec.tagText != null) {
        drawTag(ctx, c, sx + slotW / 2, tagY, spec.tagText, spec.tagBg, tagSz, {
          tilt: spec.bad ? (i === 1 ? -0.08 : 0.08) : 0,
          scale: popMain,
          dim: spec.dim,
        });
      }
    }

    // Draw operator connectors ('x' or '+') between active podium slots
    const opSz = Math.max(15, size - 1);
    const drawOp = (idxA, idxB, sym, bad) => {
      const mx = (centers[idxA].x + centers[idxB].x) / 2;
      const my = Math.min(centers[idxA].topY, centers[idxB].topY) - Math.max(18, Math.round(size * 0.95));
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
    };

    if (dr === 'mulTwoSlots') {
      drawOp(0, 1, String.fromCharCode(215), false);
      drawBadge(ctx, c, 'check', centers[1].rightX - 4, centers[1].topY + 2, 8, c.s3);
    } else if (dr === 'allowRepeats2') {
      drawOp(0, 1, String.fromCharCode(215), true);
      drawBadge(ctx, c, 'cross', centers[1].rightX - 4, centers[1].topY + 2, 8, c.bad);
    } else if (dr === 'addTwoSlots') {
      drawOp(0, 1, '+', true);
      drawBadge(ctx, c, 'cross', centers[1].rightX - 4, centers[1].topY + 2, 8, c.bad);
    } else if (dr === 'mulThirdSlot') {
      drawOp(0, 1, String.fromCharCode(215), false);
      drawOp(1, 2, String.fromCharCode(215), false);
      drawBadge(ctx, c, 'check', centers[2].rightX - 4, centers[2].topY + 2, 8, c.s3);
    } else if (dr === 'allowRepeats3') {
      drawOp(0, 1, String.fromCharCode(215), true);
      drawOp(1, 2, String.fromCharCode(215), true);
      drawBadge(ctx, c, 'cross', centers[1].rightX - 4, centers[1].topY + 2, 8, c.bad);
      drawBadge(ctx, c, 'cross', centers[2].rightX - 4, centers[2].topY + 2, 8, c.bad);
    } else if (dr === 'addThirdSlot') {
      drawOp(0, 1, String.fromCharCode(215), false);
      drawOp(1, 2, '+', true);
      drawBadge(ctx, c, 'cross', centers[2].rightX - 4, centers[2].topY + 2, 8, c.bad);
    } else if (dr === 'fixGoldPerm2') {
      drawOp(0, 1, String.fromCharCode(215), false);
      drawOp(1, 2, String.fromCharCode(215), false);
      drawBadge(ctx, c, 'check', centers[2].rightX - 4, centers[2].topY + 2, 8, c.s3);
    } else if (dr === 'fixGoldRepeat') {
      drawOp(0, 1, String.fromCharCode(215), false);
      drawOp(1, 2, String.fromCharCode(215), true);
      drawBadge(ctx, c, 'cross', centers[2].rightX - 4, centers[2].topY + 2, 8, c.bad);
    } else if (dr === 'subOneFromTotal') {
      // Show a tilted "- 1" trap banner across the top of the podium
      const bx = matX + matW / 2;
      const by = podTop + 14;
      drawTag(ctx, c, bx, by, fmt(t.p3) + MINUS + '1 = ' + fmt(cl.fixedGold), c.bad, Math.max(14, size - 2), { tilt: -0.04, scale: popMain });
    }

    // Bottom footer inside mat: dashed "really ..." ghost chip on traps, or given world summary in what-if
    let botTxt = null;
    if (v.wrong && ghostK > 0.05) {
      if (dr === 'allowRepeats2' || dr === 'addTwoSlots') botTxt = 'really ' + fmt(t.p2) + ' ways';
      else if (dr === 'allowRepeats3' || dr === 'addThirdSlot') botTxt = 'really ' + fmt(t.p3) + ' ways';
      else if (dr === 'fixGoldRepeat' || dr === 'subOneFromTotal') botTxt = 'really ' + fmt(t.fixedGold) + ' ways';
    } else if (gh && !v.method && v.shown === 'end') {
      botTxt = 'given: ' + fmt(gh.t.fixedGold) + ' ways';
    }
    if (botTxt) {
      const bm = chipSize(ctx, c, botTxt, Math.max(14, size - 2));
      outlineChip(ctx, c, botTxt, matX + (matW - bm.w) / 2, matY + matH - 16, Math.max(14, size - 2), c.label);
    }
  }

  /** Compact row of numbered runner jersey tokens across the top of the stadium mat. */
  _drawRunnerLane(ctx, c, v, x, y, w, h, pop) {
    const { P, draw: dr } = v;
    const n = Math.min(12, Math.max(3, P.n));
    const gap = 5;
    const chipW = Math.min(28, Math.floor((w - gap * (n - 1)) / n));
    const totalW = chipW * n + gap * (n - 1);
    const sx = x + Math.floor((w - totalW) / 2);
    const chgN = !!v.changed?.n;

    for (let i = 0; i < n; i++) {
      const cx0 = sx + i * (chipW + gap);
      const isChamp = i === 0 && (dr === 'fixGoldPerm2' || dr === 'fixGoldRepeat' || dr === 'subOneFromTotal');
      const isUsed1 = i === 0 && (dr === 'mulTwoSlots' || dr === 'mulThirdSlot');
      const isUsed2 = i === 1 && (dr === 'mulThirdSlot' || dr === 'fixGoldPerm2');
      const isDup = (i === 0 && (dr === 'allowRepeats2' || dr === 'allowRepeats3'))
        || (i === 1 && dr === 'fixGoldRepeat');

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
      } else if (isChamp) {
        ctx.fillStyle = chgN ? c.s5ink : c.s1;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = darken(chgN ? c.s5ink : c.s1, 0.3);
        ctx.stroke();
      } else if (isUsed1 || isUsed2) {
        ctx.fillStyle = mix(c.bgSurface, isUsed1 ? c.s1 : c.s2, 0.28);
        ctx.fill();
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = isUsed1 ? c.s1 : c.s2;
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = c.bgSurface;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = chgN ? alpha(c.s5ink, 0.8) : alpha(c.stroke, 0.75);
        ctx.stroke();
      }

      ctx.font = font(c, 800, Math.min(14, Math.max(11, chipW * 0.52)), true);
      ctx.fillStyle = isChamp ? inkOn(c, chgN ? c.s5ink : c.s1) : (isDup ? c.bad : c.label);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isChamp ? 'C' : String(i + 1), cx0 + chipW / 2, y + h / 2 + 1);
      ctx.restore();
    }
  }

  /** Computes visual specs for Gold (0), Silver (1), Bronze (2) podium steps. */
  _slotSpecs(v, c) {
    const { P, draw: dr, solved } = v;
    const n = P.n;
    const chgN = !!v.changed?.n;
    const isSetup = !v.method && solved === 0;
    const goldCol = chgN ? c.s5ink : c.s1;
    const silCol = chgN ? c.s5ink : c.s2;
    const brzCol = chgN ? c.s5ink : c.s3;

    const base = [
      { rank: '1st', medal: 'Gold', fill: mix(c.bgSurface, goldCol, 0.18), rim: goldCol, mystery: isSetup },
      { rank: '2nd', medal: 'Silver', fill: mix(c.bgSurface, silCol, 0.16), rim: silCol, mystery: isSetup },
      { rank: '3rd', medal: 'Bronze', fill: mix(c.bgSurface, brzCol, 0.16), rim: brzCol, mystery: isSetup },
    ];
    if (isSetup) return base;

    if (dr === 'mulTwoSlots') {
      base[0].tagText = fmt(n); base[0].tagBg = goldCol; base[0].sub = 'all ' + fmt(n);
      base[1].tagText = fmt(n - 1); base[1].tagBg = silCol; base[1].sub = '1 used';
      base[2].dim = true; base[2].dashed = true; base[2].sub = 'next';
      return base;
    }
    if (dr === 'allowRepeats2') {
      base[0].tagText = fmt(n); base[0].tagBg = goldCol; base[0].sub = 'all ' + fmt(n);
      base[1].tagText = fmt(n); base[1].tagBg = c.bad; base[1].bad = true; base[1].hatchBad = true; base[1].sub = 'dup #1';
      base[2].dim = true; base[2].dashed = true;
      return base;
    }
    if (dr === 'addTwoSlots') {
      base[0].tagText = fmt(n); base[0].tagBg = goldCol; base[0].sub = 'all ' + fmt(n);
      base[1].tagText = fmt(n - 1); base[1].tagBg = c.bad; base[1].bad = true; base[1].sub = 'added';
      base[2].dim = true; base[2].dashed = true;
      return base;
    }
    if (dr === 'mulThirdSlot') {
      base[0].tagText = fmt(n); base[0].tagBg = goldCol; base[0].sub = 'all ' + fmt(n);
      base[1].tagText = fmt(n - 1); base[1].tagBg = silCol; base[1].sub = '1 used';
      base[2].tagText = fmt(n - 2); base[2].tagBg = brzCol; base[2].sub = '2 used';
      return base;
    }
    if (dr === 'allowRepeats3') {
      base[0].tagText = fmt(n); base[0].tagBg = goldCol; base[0].sub = 'all ' + fmt(n);
      base[1].tagText = fmt(n); base[1].tagBg = c.bad; base[1].bad = true; base[1].hatchBad = true; base[1].sub = 'dup';
      base[2].tagText = fmt(n); base[2].tagBg = c.bad; base[2].bad = true; base[2].hatchBad = true; base[2].sub = 'dup';
      return base;
    }
    if (dr === 'addThirdSlot') {
      base[0].tagText = fmt(n); base[0].tagBg = goldCol; base[0].sub = 'all ' + fmt(n);
      base[1].tagText = fmt(n - 1); base[1].tagBg = silCol; base[1].sub = 'p2=' + fmt(v.truth.p2);
      base[2].tagText = fmt(n - 2); base[2].tagBg = c.bad; base[2].bad = true; base[2].sub = 'added';
      return base;
    }
    if (dr === 'fixGoldPerm2') {
      base[0].tagText = '1'; base[0].tagBg = goldCol; base[0].sub = 'Champ'; base[0].accentInk = darken(goldCol, 0.2);
      base[1].tagText = fmt(n - 1); base[1].tagBg = silCol; base[1].sub = 'n - 1';
      base[2].tagText = fmt(n - 2); base[2].tagBg = brzCol; base[2].sub = 'n - 2';
      return base;
    }
    if (dr === 'fixGoldRepeat') {
      base[0].tagText = '1'; base[0].tagBg = goldCol; base[0].sub = 'Champ';
      base[1].tagText = fmt(n - 1); base[1].tagBg = silCol; base[1].sub = 'n - 1';
      base[2].tagText = fmt(n - 1); base[2].tagBg = c.bad; base[2].bad = true; base[2].hatchBad = true; base[2].sub = 'dup #2';
      return base;
    }
    if (dr === 'subOneFromTotal') {
      base[0].tagText = fmt(n) + '?'; base[0].tagBg = c.bad; base[0].bad = true; base[0].hatchBad = true; base[0].sub = 'not fixed';
      base[1].tagText = fmt(n - 1); base[1].tagBg = silCol; base[1].dim = true;
      base[2].tagText = fmt(n - 2); base[2].tagBg = brzCol; base[2].dim = true;
      return base;
    }
    return base;
  }

  /** Working: rimmed notebook card with numbered step badges ("really" row outlined dashed). */
  _ppColumn(ctx, c, v, Ly, u) {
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

  /** Bottom zone: setup shows 4 rimmed given tiles; active steps show a rimmed permutation count bar. */
  _ppCompareBar(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    // Setup: 4 rimmed summary tiles (zero answer leaks)
    if (!v.method && v.solved === 0) {
      const gap = 8;
      const tileW = Math.floor((S.w - gap * 3) / 4);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Runners n', val: fmt(P.n), col: c.s1 },
        { title: '1st place', val: 'Gold', col: c.s1 },
        { title: '2nd place', val: 'Silver', col: c.s2 },
        { title: '3rd place', val: 'Bronze', col: c.s3 },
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

    // Active step / solved / what-if: rimmed Count Comparison Bar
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

/** Tactile rounded count tag centered at (cx, cy) above a podium step. */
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

  // Step 1: P(n, 2)
  if ((method && mstep === 's1') || (!method && solved === 1)) {
    if (!v.wrong) {
      return {
        cap: t.p2, capMark: true, val: t.p2, col: chg.n ? c.s5ink : c.s3, trueVal: null,
        leftText: 'P(' + fmt(n) + ', 2) = ' + fmt(n) + TIMES + fmt(n - 1),
        leftShort: fmt(n) + TIMES + fmt(n - 1) + ' = ' + fmt(t.p2),
        rightText: fmt(t.p2) + NB + 'ways',
        rightCmp: !!chg.n,
      };
    }
    if (method === 'allowRepeats2') {
      return {
        cap: t.p2, capMark: true, val: cl.p2, col: c.s1, trueVal: t.p2,
        leftText: 'n' + TIMES + 'n = ' + fmt(cl.p2) + ' (+' + fmt(t.extraRepeats2) + ' repeats)',
        leftShort: fmt(cl.p2) + ' (+' + fmt(t.extraRepeats2) + ' repeats)',
        leftBad: true,
        rightText: 'really ' + fmt(t.p2),
        rightBad: true,
      };
    }
    // addTwoSlots
    return {
      cap: t.p2, capMark: true, val: cl.p2, col: c.bad, trueVal: t.p2,
      leftText: fmt(n) + ' + ' + fmt(n - 1) + ' = ' + fmt(cl.p2) + ' (adds instead of branching)',
      leftShort: fmt(n) + ' + ' + fmt(n - 1) + ' = ' + fmt(cl.p2),
      leftBad: true,
      rightText: 'really ' + fmt(t.p2),
      rightBad: true,
    };
  }

  // Step 2: P(n, 3)
  if ((method && mstep === 's2') || (!method && solved === 2)) {
    if (!v.wrong) {
      return {
        cap: t.p3, capMark: true, val: t.p3, col: chg.n ? c.s5ink : c.s3, trueVal: null,
        leftText: 'P(' + fmt(n) + ', 3) = ' + fmt(t.p2) + TIMES + fmt(n - 2),
        leftShort: fmt(t.p2) + TIMES + fmt(n - 2) + ' = ' + fmt(t.p3),
        rightText: fmt(t.p3) + NB + 'ways',
        rightCmp: !!chg.n,
      };
    }
    if (method === 'allowRepeats3') {
      return {
        cap: t.p3, capMark: true, val: cl.p3, col: c.s1, trueVal: t.p3,
        leftText: fmt(n) + TIMES + fmt(n) + TIMES + fmt(n) + ' = ' + fmt(cl.p3) + ' (+' + fmt(t.extraRepeats3) + ' repeats)',
        leftShort: fmt(cl.p3) + ' (+' + fmt(t.extraRepeats3) + ' repeats)',
        leftBad: true,
        rightText: 'really ' + fmt(t.p3),
        rightBad: true,
      };
    }
    // addThirdSlot
    return {
      cap: t.p3, capMark: true, val: cl.p3, col: c.bad, trueVal: t.p3,
      leftText: fmt(t.p2) + ' + ' + fmt(n - 2) + ' = ' + fmt(cl.p3) + ' (too small)',
      leftShort: fmt(t.p2) + ' + ' + fmt(n - 2) + ' = ' + fmt(cl.p3),
      leftBad: true,
      rightText: 'really ' + fmt(t.p3),
      rightBad: true,
    };
  }

  // Step 3 / end / what-if: fixed Gold
  if (!v.wrong) {
    return {
      cap: gh ? Math.max(t.fixedGold, gh.t.fixedGold) : t.fixedGold,
      capMark: !gh,
      val: t.fixedGold,
      col: chg.n ? c.s5ink : c.s3,
      trueVal: gh ? gh.t.fixedGold : null,
      ghostMuted: true,
      leftText: 'Champ in 1st: 1' + TIMES + fmt(n - 1) + TIMES + fmt(n - 2),
      leftShort: fmt(n - 1) + TIMES + fmt(n - 2) + ' = ' + fmt(t.fixedGold),
      rightText: fmt(t.fixedGold) + NB + 'ways',
      rightCmp: !!chg.n,
    };
  }

  if (method === 'fixGoldRepeat') {
    return {
      cap: t.fixedGold, capMark: true, val: cl.fixedGold, col: c.s2, trueVal: t.fixedGold,
      leftText: fmt(n - 1) + TIMES + fmt(n - 1) + ' = ' + fmt(cl.fixedGold) + ' (+' + fmt(t.extraFixed) + ' repeats)',
      leftShort: fmt(cl.fixedGold) + ' (+' + fmt(t.extraFixed) + ' repeats)',
      leftBad: true,
      rightText: 'really ' + fmt(t.fixedGold),
      rightBad: true,
    };
  }

  // subOneFromTotal
  return {
    cap: t.fixedGold, capMark: true, val: cl.fixedGold, col: c.s1, trueVal: t.fixedGold,
    leftText: fmt(t.p3) + MINUS + '1 = ' + fmt(cl.fixedGold) + ' (keeps other Gold winners)',
    leftShort: fmt(t.p3) + MINUS + '1 = ' + fmt(cl.fixedGold),
    leftBad: true,
    rightText: 'really ' + fmt(t.fixedGold),
    rightBad: true,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const n = P.n;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if n = ' + fmt(n) + ': top 2 = ' + fmt(t.p2), 'cmp', 9);
    add('all 3 = ' + fmt(t.p3) + ', Champ 1st = ' + fmt(t.fixedGold), 'cmp', 9);
  }

  switch (dr) {
    case 'mulTwoSlots':
      add('Gold: ' + fmt(n) + ' choices', 's1');
      add('Silver: ' + fmt(n - 1) + ' left (no repeats)', 's2');
      add('top 2 = ' + fmt(n) + TIMES + fmt(n - 1) + ' = ' + fmt(t.p2), 'lawn', 3);
      break;
    case 'allowRepeats2':
      add('n' + TIMES + 'n = ' + fmt(n) + TIMES + fmt(n) + ' = ' + fmt(cl.p2), 'bad');
      add('includes ' + fmt(t.extraRepeats2) + ' same-runner pairs', 'bad');
      add('really ' + fmt(n) + TIMES + fmt(n - 1) + ' = ' + fmt(t.p2), 'really', 2);
      break;
    case 'addTwoSlots':
      add(fmt(n) + ' + ' + fmt(n - 1) + ' = ' + fmt(cl.p2), 'bad');
      add('each Gold choice branches into ' + fmt(n - 1) + ' Silvers', 'bad');
      add('really ' + fmt(n) + TIMES + fmt(n - 1) + ' = ' + fmt(t.p2), 'really', 2);
      break;
    case 'mulThirdSlot':
      add('top 2 from (a): ' + fmt(t.p2) + ' ways', 'muted');
      add('Bronze: ' + fmt(n - 2) + ' runners left', 's2');
      add('all 3 = ' + fmt(t.p2) + TIMES + fmt(n - 2) + ' = ' + fmt(t.p3), 'lawn', 3);
      break;
    case 'allowRepeats3':
      add(fmt(n) + TIMES + fmt(n) + TIMES + fmt(n) + ' = ' + fmt(cl.p3), 'bad');
      add('lets one runner win multiple medals', 'bad');
      add('really ' + fmt(t.p2) + TIMES + fmt(n - 2) + ' = ' + fmt(t.p3), 'really', 2);
      break;
    case 'addThirdSlot':
      add(fmt(t.p2) + ' + ' + fmt(n - 2) + ' = ' + fmt(cl.p3), 'bad');
      add('every top-2 pair pairs with ' + fmt(n - 2) + ' Bronzes', 'bad');
      add('really ' + fmt(t.p2) + TIMES + fmt(n - 2) + ' = ' + fmt(t.p3), 'really', 2);
      break;
    case 'fixGoldPerm2':
      add('Gold fixed: 1 choice (Champ)', 's1');
      add('Silver & Bronze: ' + fmt(n - 1) + TIMES + fmt(n - 2), 's2');
      add('Champ 1st = ' + fmt(t.fixedGold) + ' ways', 'lawn', 3);
      break;
    case 'fixGoldRepeat':
      add('1' + TIMES + fmt(n - 1) + TIMES + fmt(n - 1) + ' = ' + fmt(cl.fixedGold), 'bad');
      add('includes ' + fmt(t.extraFixed) + ' Silver=Bronze repeats', 'bad');
      add('really ' + fmt(n - 1) + TIMES + fmt(n - 2) + ' = ' + fmt(t.fixedGold), 'really', 2);
      break;
    case 'subOneFromTotal':
      add(fmt(t.p3) + MINUS + '1 = ' + fmt(cl.fixedGold), 'bad');
      add('only 1/' + fmt(n) + ' of podiums have Champ in 1st', 'bad');
      add('really ' + fmt(n - 1) + TIMES + fmt(n - 2) + ' = ' + fmt(t.fixedGold), 'really', 2);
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
  const P = { ...PodiumPostsScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(PodiumPostsScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return PodiumPostsScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && PodiumPostsScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? PodiumPostsScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['mulTwoSlots', 'mulThirdSlot', 'fixGoldPerm2'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && PodiumPostsScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: PodiumPostsScene.METHODS[cs.method].step };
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
