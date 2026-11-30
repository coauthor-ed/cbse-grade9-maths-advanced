/**
 * LogMythsJudgeScene - the L04 warm-up arcade (blk-l04-a01): call each claim about logarithms true or false.
 * Kit ArcadeJudgeScene, cards skin; the deck is LOG_MYTHS in ./LogarithmsDeck.js (7 true / 9 false).
 *
 * Text floor (14 px rendered). This canvas (680 x 520 design) shows about 456 px wide at 1280x720 and about
 * 338 px at 390, so a design px renders at 0.5-0.67. Two overrides keep every text at 14 px or more:
 *   phoneUi(): the kit's big-text layout already exists for a small canvas; it starts at 1.5 design px per
 *     CSS px, and this host sits at 1.49, so here it starts at 1.25 (a canvas under about 544 px).
 *   uiPx(): every size the kit asks for reaches 14 px on screen.
 * The claim card and the TRUE / FALSE buttons are drawn here (their kit sizes are fixed), with the floor too.
 * On the claim card a log base is drawn as a subscript (log_2 32) and a power as a superscript (9^(1/2)).
 * Colours from the look (c.*) only. ASCII only.
 */
import { ArcadeJudgeScene } from 'simulations/base/kit/ArcadeJudgeScene.js';
import { lookOf } from 'simulations/base/kit/lookProfile.js';
import { LOG_MYTHS } from './LogarithmsDeck.js';
import { rr, font, mix, alpha, darken, lighten, inkOn, drawBadge } from 'simulations/base/kit/SimLook.js';

const FLOOR = 14;

// Short labels for the end card's "Look again at:" list (the full claim is too long there).
// Keys must match the deck's text exactly: a missing key falls back to the whole claim.
const LABELS = {
  'log 0.01 is negative, so 0.01 is a negative number.': 'log 0.01',
  'log 0 = 0.': 'log 0',
  'log_b 1 = 0 for every allowed base b.': 'log of 1, any base',
  'Base 1 works like any other base.': 'base 1',
  'The log of a negative number exists.': 'log of a negative',
  'A magnitude 7 earthquake is twice as strong as a magnitude 5.': 'quake 7 vs quake 5',
  'pH 3 is twice as acidic as pH 6.': 'pH 3 vs pH 6',
  '30 dB carries 3 times the sound intensity of 10 dB.': '30 dB vs 10 dB',
  'log 1000 = 3.': 'log 1000',
  'A 64-team knockout takes 6 rounds.': '64-team knockout',
  'log2 32 = 16.': 'log2 32 = 16',
  '9^(1/2) = 3 means log9 3 = 1/2.': 'log9 3 = 1/2',
  'log2 32 = 5.': 'log2 32 = 5',
  'Each octave up doubles the frequency.': 'one octave up',
  'log5 125 = 3.': 'log5 125',
  'log 10000 = 5.': 'log 10000',
};

const STATEMENTS = LOG_MYTHS.statements.map((s) => ({ ...s, name: LABELS[s.text] || s.text }));

/** A line of claim text as runs: plain, a log base (sub) or a power (sup). */
function runsOf(line) {
  const out = [];
  const re = /(log)_?([0-9]+|b)(?=[\s(.,]|$)|\^\(([^)]*)\)|\^([0-9A-Za-z]+)/g;
  let at = 0, m;
  while ((m = re.exec(line))) {
    if (m.index > at) out.push({ t: line.slice(at, m.index) });
    if (m[1]) { out.push({ t: 'log' }); out.push({ t: m[2], sub: true }); }
    else out.push({ t: m[3] ?? m[4], sup: true });
    at = m.index + m[0].length;
  }
  if (at < line.length) out.push({ t: line.slice(at) });
  return out;
}

export class LogMythsJudgeScene extends ArcadeJudgeScene {
  static CONTINUOUS = false;
  static ARIA_LABEL = 'Log myths: one claim about logarithms at a time. Swipe right or tap TRUE if it is true, swipe left or tap FALSE if it is false. A wrong call shows the reason.';
  static CONFIG = { ...LOG_MYTHS, statements: STATEMENTS, title: 'Log myths: true or false?', skin: 'cards', rounds: 12, lives: 3 };

  /** The kit's big-text layout, for any canvas shown under about 544 px wide. */
  phoneUi() { return this._scr >= 1.25; }

  /** Every kit size reaches FLOOR px on screen. */
  uiPx(design, n = 13) {
    return Math.max(super.uiPx(design, Math.max(n, FLOOR)), Math.ceil(FLOOR * (this._scr || 1)));
  }

  /** The kit's attract demo reads the first true claim on a small card; here it reads the shortest one, so it fits. */
  menuDemo(ctx, c, t, u) {
    const all = this.cfg.statements || [];
    const short = all.filter((x) => x.truth).sort((a, b) => a.text.length - b.text.length)[0];
    this.cfg.statements = short ? [short] : all;
    // The card leans to TRUE (lit) and waits there: the kit's fly-out would carry its text past the canvas edge.
    const v = u >= 0.62 && u < 0.92 ? 0.62 : u;
    try { super.menuDemo(ctx, c, t, v); } finally { this.cfg.statements = all; }
  }

  /** The end card prints "label: not said - answer"; the answer says the truth in three words. */
  _mixup(info) {
    const item = info.item;
    const truth = item ? (item.truth ? 'TRUE' : 'FALSE') : '';
    super._mixup({ ...info, answer: truth ? `it is ${truth}` : info.answer });
  }

  /** One line of the claim, centred on 0, with log bases as subscripts and powers as superscripts. */
  _richLine(ctx, c, line, y, size) {
    const small = Math.max(Math.round(size * 0.7), Math.ceil(this.uiPx(1, FLOOR) / (this._cardScale || 1)));
    const runs = runsOf(line).map((r) => {
      const px = r.sub || r.sup ? small : size;
      ctx.font = font(c, 800, px, true);
      return { ...r, px, w: ctx.measureText(r.t).width };
    });
    let x = -runs.reduce((s, r) => s + r.w, 0) / 2;
    ctx.textAlign = 'left';
    for (const r of runs) {
      ctx.font = font(c, 800, r.px, true);
      const dy = r.sub ? size * 0.3 : r.sup ? -size * 0.36 : 0;
      ctx.fillText(r.t, x, y + dy);
      x += r.w;
    }
    ctx.textAlign = 'center';
  }

  /** The claim card: look-aware lip and gloss, the kit's scale option, and text at the floor or above. */
  _statement(ctx, c, s, cx, cy, w, h, o = {}) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(o.rot || 0);
    if (o.scale && o.scale !== 1) ctx.scale(o.scale, o.scale);
    // The menu demo card is drawn small: its text keeps the floor. A play card's pop-in scale is brief, and
    // sizing by it would reflow the text while it grows, so play cards size at 1.
    this._cardScale = this.phase === 'menu' ? (o.scale || 1) : 1;
    ctx.globalAlpha *= o.alpha ?? 1;
    const L = lookOf();
    const tint = o.tint || c.accent;
    if (L.lip > 0) { ctx.fillStyle = darken(tint, 0.45); rr(ctx, -w / 2, -h / 2 + 7, w, h, 22); ctx.fill(); }
    ctx.fillStyle = mix(c.bgSurface, tint, 0.16);
    rr(ctx, -w / 2, -h / 2, w, h, 22); ctx.fill();
    ctx.strokeStyle = tint;
    ctx.lineWidth = 3;
    rr(ctx, -w / 2, -h / 2, w, h, 22); ctx.stroke();
    if (L.gloss > 0) { ctx.fillStyle = alpha(lighten(tint, 0.7), 0.15); rr(ctx, -w / 2 + 14, -h / 2 + 8, w - 28, 16, 8); ctx.fill(); }
    const boss = this.isBoss(s);
    const bossPx = this.uiPx(15, FLOOR + 1);
    const top = boss ? bossPx + 22 : 0;
    const minPx = Math.ceil(this.uiPx(17, FLOOR + 1) / this._cardScale), maxPx = Math.max(minPx, this.uiPx(26, 17));
    const f = this.fitText(ctx, c, s.text, w - 56, maxPx, minPx, 800, true, Math.max(2, Math.floor((h - 34 - top) / (minPx + 10))));
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const gap = f.size + 10;
    f.lines.forEach((l, i) => this._richLine(ctx, c, l, top / 2 + (i - (f.lines.length - 1) / 2) * gap, f.size));
    if (boss) { ctx.font = font(c, 800, bossPx); ctx.fillStyle = c.warning; ctx.fillText('BOSS CARD - x2', 0, -h / 2 + 14 + bossPx / 2); }
    ctx.restore();
    ctx.textAlign = 'left';
  }

  /** TRUE / FALSE pills: inkOn picks the label ink that reads on the pill (the kit's bg-deep ink is pale on mint). */
  _callButton(ctx, c, truth, cx, cy, t) {
    const col = truth ? c.good : c.s6;
    const L = lookOf();
    const w = 200, h = 64, x = cx - w / 2, y = cy - h / 2;
    if (L.lip > 0) { ctx.fillStyle = darken(col, 0.4); rr(ctx, x, y + 6, w, h, h / 2); ctx.fill(); }
    ctx.fillStyle = col;
    rr(ctx, x, y, w, h, h / 2); ctx.fill();
    if (L.gloss > 0) { ctx.fillStyle = alpha(lighten(col, 0.6), 0.45); rr(ctx, x + 14, y + 7, w - 28, 14, 7); ctx.fill(); }
    drawBadge(ctx, c, truth ? 'check' : 'cross', truth ? x + w - 30 : x + 30, cy, 16, darken(col, 0.25));
    ctx.font = font(c, 800, Math.min(32, this.uiPx(24, FLOOR + 2)), true);
    ctx.fillStyle = inkOn(c, col);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(truth ? 'TRUE' : 'FALSE', cx + (truth ? -12 : 12), cy + 2);
    ctx.textAlign = 'left';
    this.hit('call', { x, y, w, h: h + 6 }, truth);
  }
}
