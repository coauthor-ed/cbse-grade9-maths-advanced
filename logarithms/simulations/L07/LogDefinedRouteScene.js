/**
 * LogDefinedRouteScene - the L07 warm-up arcade (blk-l07-a01): run each log expression down the three
 * yes/no signals to the DEFINED or UNDEFINED siding. Kit ArcadeRouteScene, rail skin; the deck is
 * LOG_DEFINED in ../L04/LogarithmsDeck.js.
 *
 * Text floor (14 px rendered). This canvas (680 x 520 design) shows about 451 px wide at 1280x720 and about
 * 338 px at 390, so a design px renders at 0.5-0.67 and every text needs ceil(14 * scr) design px
 * (22 at 1280, 29 at 390). The overrides below keep every text at the floor or above:
 *   phoneUi(): the kit's big-text layout, for any canvas shown under about 544 px wide.
 *   uiPx(): every size the kit asks for reaches the floor (kicker, menu, HUD, why card, end card).
 *   fitText(): a call whose smallest size is at the floor never shrinks under it; it takes more lines.
 *   drawToken(): the runner's card grows until its name reaches the floor.
 *   _resolve(): the leaf chip that rises when an item is keyed out comes up at the floor.
 *   _drawAsk / _drawGate / _drawTrail / _drawEnds: the play field's own texts (fixed sizes in the kit),
 *     redrawn with the floor. The signal boards grow to hold YES / NO and show them once the two boards
 *     can sit side by side; the trail names each signal by a short label (TRAIL below).
 * Colours from the look (c.*) only. ASCII only.
 */
import { ArcadeRouteScene } from 'simulations/base/kit/ArcadeRouteScene.js';
import { itemName, HUD_H } from 'simulations/base/kit/ArcadeScene.js';
import { W, rr, font, mix, darken, lighten, alpha, pill, chipSize } from 'simulations/base/kit/SimLook.js';
import { LOG_DEFINED } from '../L04/LogarithmsDeck.js';

const FLOOR = 14;

// The UNDEFINED leaf sits under several branches of the key, so the route the
// game reads out is not always the one the item's own why names: left to
// itself it asks "log-2 8" whether the base is more than 0 and expects YES,
// against a why line that says the base is negative. These five names spell
// out their answers fork by fork, as ArcadeRouteScene's `route` expects.
const ROUTE = {
  'log-2 8': ['no'],
  'log0 5': ['no'],
  'log-3(-3)': ['no'],
  'log1 5': ['yes', 'no'],
  'log1 0': ['yes', 'no'],
};
const ITEMS = LOG_DEFINED.items.map((it) => (ROUTE[it.name] ? { ...it, route: ROUTE[it.name] } : it));

// The trail's short name for each signal (the board over the track keeps the full question).
// Keys must match the deck's asks exactly: a missing key falls back to the whole question.
const TRAIL = {
  'Is the base more than 0?': 'base > 0?',
  'Is the base not 1?': 'base not 1?',
  'Is the argument more than 0?': 'argument > 0?',
};

// The kit's play-field geometry (ArcadeRouteScene.js module constants).
const RUN_Y = 440, TRACK_X1 = 480, LANE = [270, 410], VP_X = 340;
const TRAIL_W = 196;               // the trail column, from x 14 (the left track stays clear of it)
const HEAD_W = 166;                // a heading beside the question board stays clear of it
const ASK_W = 300, ASK_TEXT_W = 268;

// Defined or undefined? Each log expression rides three signals to a siding. Rail skin.
export class LogDefinedRouteScene extends ArcadeRouteScene {
  static ARIA_LABEL = 'Defined or undefined: each log expression rides a railway of three yes/no signals - base more than 0, base not 1, argument more than 0 - to the DEFINED or UNDEFINED siding.';
  static CONFIG = { ...LOG_DEFINED, items: ITEMS, title: 'Defined or undefined?', skin: 'rail', rounds: 12, lives: 3 };

  /** The kit's big-text layout, for any canvas shown under about 544 px wide. */
  phoneUi() { return this._scr >= 1.25; }

  /** Every kit size reaches FLOOR px on screen. */
  uiPx(design, n = 13) {
    return Math.max(super.uiPx(design, Math.max(n, FLOOR)), Math.ceil(FLOOR * (this._scr || 1)));
  }

  /** The floor in design px on this screen. */
  _floor() { return this.uiPx(1, FLOOR); }

  /** A fit whose smallest size is the floor keeps it: more lines first, an ellipsis last. */
  fitText(ctx, c, text, maxW, maxSize, minSize, weight = 800, display = false, maxLines = 2) {
    if (minSize < this._floor()) return super.fitText(ctx, c, text, maxW, maxSize, minSize, weight, display, maxLines);
    const words = String(text ?? '').split(/\s+/).filter(Boolean);
    const wrap = (size) => {
      ctx.font = font(c, weight, size, display);
      const lines = [];
      let cur = '';
      for (const w of words) {
        const next = cur ? cur + ' ' + w : w;
        if (ctx.measureText(next).width <= maxW || !cur) cur = next;
        else { lines.push(cur); cur = w; }
      }
      if (cur) lines.push(cur);
      return lines;
    };
    const fits = (lines, n) => lines.length <= n && lines.every((l) => ctx.measureText(l).width <= maxW);
    for (let size = Math.max(minSize, Math.floor(maxSize)); size >= minSize; size -= 1) {
      const lines = wrap(size);
      if (fits(lines, maxLines)) return { lines, size };
    }
    const lines = wrap(minSize);
    if (fits(lines, maxLines + 2)) return { lines, size: minSize };
    const kept = lines.slice(0, maxLines + 2);
    let last = kept[kept.length - 1] || '';
    while (last && ctx.measureText(last + '...').width > maxW) last = last.slice(0, -1);
    kept[kept.length - 1] = last + '...';
    return { lines: kept, size: minSize };
  }

  /** The kit's card, scaled up as a whole until its name reaches the floor. */
  drawToken(ctx, c, item, cx, cy, w, h, o = {}) {
    const name = o.label ?? itemName(item);
    const art0 = item && typeof item === 'object' ? item.art : undefined;
    const art = art0 === undefined && o.face !== false ? {} : art0;
    const hasArt = art !== undefined && art !== null && art !== false;
    const ar = Math.min(h * 0.36, 26);
    const tw = hasArt ? w - (16 + 2 * ar) - 10 : w - 22;
    const size = super.fitText(ctx, c, name, tw, Math.min(18, h * 0.36), 12, 800, false, o.maxLines ?? 2).size;
    const s = o.scale ?? 1;
    const need = this._floor() / size;
    if (s >= need) { super.drawToken(ctx, c, item, cx, cy, w, h, o); return; }
    // grown, it keeps its top edge: the extra height goes down, clear of the signal boards above
    super.drawToken(ctx, c, item, cx, cy + (h * (need - s)) / 2, w, h, { ...o, scale: need });
  }

  /** The kit keys an item out with a rising chip at size 18: here it rises at the floor. */
  _resolve() {
    const floats = this._k?.floats, n = floats ? floats.length : 0;
    super._resolve();
    if (floats) for (const f of floats.slice(n)) f.size = Math.max(f.size ?? 16, this._floor());
  }

  /** A heading at the floor in at most two lines, the break where the two lines come out most even. */
  _head(ctx, c, text, maxW) {
    const F = this._floor();
    const f = this.fitText(ctx, c, text, maxW, F, F, 800, false, 2);
    if (f.lines.length !== 2) return f;
    const words = text.split(' ');
    ctx.font = font(c, 800, F);
    let best = f.lines, bestW = Math.max(...f.lines.map((l) => ctx.measureText(l).width));
    for (let i = 1; i < words.length; i++) {
      const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
      const wMax = Math.max(...two.map((l) => ctx.measureText(l).width));
      if (wMax <= maxW && wMax < bestW) { best = two; bestW = wMax; }
    }
    return { lines: best, size: F };
  }

  /** The question board across the top of the track: the kit's board, its text at the floor. */
  _askFit(ctx, c, ask) {
    const F = this._floor();
    const f = this.fitText(ctx, c, ask, ASK_TEXT_W, Math.max(18, F), F, 800, false, 2);
    return { f, bh: f.lines.length * (f.size + 4) + 18, y: HUD_H + 16 };
  }

  _drawAsk(ctx, c, g) {
    const fork = this.play.cur.forks[this.play.cur.fi];
    const { f, bh, y } = this._askFit(ctx, c, fork.node.ask);
    const bw = ASK_W;
    ctx.strokeStyle = mix(c.stroke, c.label, 0.3); ctx.lineWidth = 3;
    for (const dx of [-120, 120]) { ctx.beginPath(); ctx.moveTo(VP_X + dx, HUD_H); ctx.lineTo(VP_X + dx, y); ctx.stroke(); }
    ctx.fillStyle = darken(c.accent, 0.45);
    rr(ctx, VP_X - bw / 2, y + 4, bw, bh, 12); ctx.fill();
    ctx.fillStyle = mix(c.bgSurface, c.accent, 0.3);
    rr(ctx, VP_X - bw / 2, y, bw, bh, 12); ctx.fill();
    ctx.font = font(c, 800, f.size);
    ctx.fillStyle = c.label;   // readable through the countdown too: that is thinking time
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    f.lines.forEach((l, i) => ctx.fillText(l, VP_X, y + 9 + f.size / 2 + i * (f.size + 4)));
    ctx.textAlign = 'left';
  }

  /**
   * The signal gantry (the kit's, rail and road). The YES / NO boards grow to hold their word at the floor;
   * the word shows once the two grown boards fit side by side, and fades in as they grow.
   */
  _drawGate(ctx, c, t, g) {
    const pl = this.play;
    const fork = pl.cur.forks[pl.cur.fi];
    const rail = this.cfg.skin === 'rail';
    const f = g.f, y = this._py(f), hit = g.hit;
    const F = this._floor();
    ctx.font = font(c, 800, F, true);
    const lw = Math.max(ctx.measureText('YES').width, ctx.measureText('NO').width);
    const needW = lw + 20, needH = F + 8;
    const fShow = (needW + 8) / (LANE[1] - LANE[0]);   // the two boards' middles are 140 f apart
    const k = Math.max(0, Math.min(1, (f - fShow) / 0.06));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (rail) {   // the gantry: two posts at the track's edges and a bar over both tracks, lamps at the ends
      const px0 = this._px(VP_X - 160, f), px1 = this._px(VP_X + 160, f), top = y - 78 * f;
      ctx.fillStyle = mix(c.stroke, c.label, 0.3);
      ctx.fillRect(px0 - 3 * f, top, 6 * f, y - top);
      ctx.fillRect(px1 - 3 * f, top, 6 * f, y - top);
      ctx.fillRect(px0, top, px1 - px0, 7 * f);
      ctx.fillStyle = c.warning;
      for (const px of [px0, px1]) { ctx.beginPath(); ctx.arc(px, top - 3 * f, Math.max(1.5, 4 * f), 0, Math.PI * 2); ctx.fill(); }
    } else {   // the barrier's end posts on the banks
      ctx.fillStyle = mix(c.stroke, c.label, 0.25);
      for (const xn of [VP_X - 150, VP_X + 150]) { const hw = Math.max(2, 10 * f); ctx.fillRect(this._px(xn, f) - hw, y - 24 * f, hw * 2, 24 * f); }
    }
    for (let side = 0; side < 2; side++) {
      const yes = side === g.yesSide;
      const lx = this._px(LANE[side], f);
      const chosen = pl.lane === side;
      const col = yes ? c.s3 : c.s6;
      const shake = hit && hit.lane === side && ((hit.lane === g.yesSide) !== fork.yes) ? Math.sin(hit.t * 80) * 4 : 0;
      const dw0 = (rail ? 88 : 120) * f, dh0 = (rail ? 32 : 40) * f;
      const dw = dw0 + Math.max(0, needW - dw0) * k, dh = dh0 + Math.max(0, needH - dh0) * k;
      const r = Math.min((rail ? 16 : 12) * f * (dh / dh0), dh / 2);
      const dy = rail ? y - 70 * f : y + 16 * f - dh;   // the board hangs from the bar; the door stands on the road
      if (rail) { ctx.fillStyle = darken(c.stroke, 0.3); ctx.fillRect(lx - 2 * f + shake, dy - 6 * f, 4 * f, 8 * f); }
      ctx.fillStyle = darken(col, 0.4);
      rr(ctx, lx - dw / 2 + shake, dy + 4 * f, dw, dh, r); ctx.fill();
      ctx.fillStyle = chosen ? lighten(col, 0.25) : col;
      rr(ctx, lx - dw / 2 + shake, dy, dw, dh, r); ctx.fill();
      if (!rail) { ctx.fillStyle = alpha(lighten(col, 0.7), 0.3); rr(ctx, lx - dw / 2 + 10 * f + shake, dy + 4 * f, dw - 20 * f, 8 * f, 4 * f); ctx.fill(); }
      if (chosen) {
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = Math.max(2, 4 * f);
        rr(ctx, lx - dw / 2 - 4 * f, dy - 4 * f, dw + 8 * f, dh + 12 * f, r + 2 * f); ctx.stroke();
      }
      if (k > 0) {
        ctx.save();
        ctx.globalAlpha *= k;
        ctx.font = font(c, 800, F, true);
        ctx.fillStyle = c.bgDeep;
        ctx.fillText(yes ? 'YES' : 'NO', lx + shake, dy + dh / 2 + 1);
        ctx.restore();
      }
    }
    ctx.textAlign = 'left';
  }

  /** The key so far, down the left: each signal's short name, then the answer given, all at the floor. */
  _drawTrail(ctx, c) {
    const pl = this.play;
    if (!pl.cur) return;
    const F = this._floor();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const head = this._head(ctx, c, 'THE KEY SO FAR', HEAD_W);
    ctx.font = font(c, 800, head.size);
    ctx.fillStyle = c.labelMuted;
    let y = HUD_H + 22;
    head.lines.forEach((l, i) => ctx.fillText(l, 14, y + i * (F + 2)));
    y += (head.lines.length - 1) * (F + 2) + F + 10;
    const ph = chipSize(ctx, c, 'YES', F).h;
    for (const s of pl.trail.slice(-3)) {
      const f = this.fitText(ctx, c, TRAIL[s.ask] || s.ask, TRAIL_W, F, F, 700, false, 2);
      ctx.font = font(c, 700, f.size);
      ctx.fillStyle = c.label;
      f.lines.forEach((l, i) => ctx.fillText(l, 14, y + i * (f.size + 2)));
      y += (f.lines.length - 1) * (f.size + 2) + f.size / 2 + 6 + ph / 2;
      pill(ctx, c, s.said.toUpperCase(), 14, y, { bg: s.said === 'yes' ? c.s3 : c.s6, align: 'left', size: F });
      y += ph / 2 + 12 + f.size / 2;
    }
  }

  /** Where the key can end: the kit's signpost, its boards at the floor; it moves left if a board would pass the edge. */
  _drawEnds(ctx, c) {
    const pl = this.play;
    const F = this._floor();
    const x0 = TRACK_X1 + 18, groups = this.cfg.groups, n = groups.length;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const head = this._head(ctx, c, 'WHERE IT CAN END', W - 8 - x0);
    ctx.font = font(c, 800, head.size);
    ctx.fillStyle = c.labelMuted;
    head.lines.forEach((l, i) => ctx.fillText(l, x0, HUD_H + 22 + i * (F + 2)));
    const sizes = groups.map((g) => chipSize(ctx, c, g.label, F));
    const maxW = Math.max(...sizes.map((s) => s.w)), h = sizes[0].h;
    const sx = Math.min(x0, W - 8 - (12 + maxW + 10));   // the post's x: the arrow tips stay inside the canvas
    let top = HUD_H + 22 + (head.lines.length - 1) * (F + 2) + F / 2 + 12;
    if (sx < VP_X + ASK_W / 2 + 4) {   // the boards reach under the question board: start below its longest form
      const asks = [];
      const walk = (nd) => { if (nd && typeof nd === 'object') { asks.push(nd.ask); walk(nd.yes); walk(nd.no); } };
      walk(this.cfg.key);
      for (const a of asks) { const q = this._askFit(ctx, c, a); top = Math.max(top, q.y + q.bh + 12); }
    }
    const step = h + 12, y0 = top + 4 + h / 2;
    ctx.fillStyle = mix(c.stroke, c.label, 0.3);   // the post, with a snow cap
    rr(ctx, sx + 6, y0 - h / 2 - 8, 10, (n - 1) * step + h + 16, 4); ctx.fill();
    ctx.fillStyle = alpha(lighten(c.ice, 0.7), 0.9);
    rr(ctx, sx + 3, y0 - h / 2 - 12, 16, 8, 4); ctx.fill();
    let y = y0;
    groups.forEach((g, i) => {
      const bg = pl.keyed && g.label === pl.keyed.label ? c.good : mix(this.tone(g.tone ?? g.id), c.bgSurface, 0.35);
      const { w, h: ch } = sizes[i];
      pill(ctx, c, g.label, sx + 12, y, { bg, align: 'left', size: F });
      ctx.fillStyle = bg;   // the arrow tip
      ctx.beginPath(); ctx.moveTo(sx + 12 + w - 2, y - ch / 2 + 2); ctx.lineTo(sx + 12 + w + 10, y); ctx.lineTo(sx + 12 + w - 2, y + ch / 2 - 2); ctx.closePath(); ctx.fill();
      y += step;
    });
  }
}
