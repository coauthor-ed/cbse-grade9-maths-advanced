import { ArcadeJudgeScene } from 'simulations/base/kit/ArcadeJudgeScene.js';
import { SUBSET_IN_JUDGE } from '../L02/SetsDeck.js';
import { W, mix, darken, drawBackdrop, drawDepth, drawFace, drawBadge } from 'simulations/base/kit/SimLook.js';

/**
 * The three set signs - ∈ (in), ⊆ (subset of) and ∅ (empty set) - are drawn
 * as paths, never as characters: no font in the build container covers U+2208,
 * U+2286 or U+2205, so they came out as empty boxes in every screenshot, and
 * this chapter lives or dies on them. The characters stay in the claim text
 * (the deck, the ARIA label and the mix-up list keep them), so the lesson
 * still reads as the set language it teaches.
 *
 * Each sign is one path in a 16-unit em square, with the ink bounds (for
 * centring and scaling) beside it: the ∈ is the same shape the L06 gate and
 * the L08 rings draw, ⊆ is that shape with the bar under it, ∅ is a circle
 * with the slash across it.
 */
const SYMBOLS = {
  '\u2208': {
    ink: [2.1, 1.7, 13.6, 10.3],
    draw(ctx) {
      ctx.moveTo(13.6, 1.7); ctx.lineTo(6.4, 1.7);
      ctx.arc(6.4, 6, 4.3, -Math.PI / 2, Math.PI / 2, true);
      ctx.lineTo(13.6, 10.3);
      ctx.moveTo(6.4, 6); ctx.lineTo(12.2, 6);
    },
  },
  '\u2286': {
    ink: [2.1, 1.7, 13.6, 13.4],
    draw(ctx) {
      ctx.moveTo(13.6, 1.7); ctx.lineTo(6.4, 1.7);
      ctx.arc(6.4, 6, 4.3, -Math.PI / 2, Math.PI / 2, true);
      ctx.lineTo(13.6, 10.3);
      ctx.moveTo(2.6, 13.4); ctx.lineTo(13.6, 13.4);
    },
  },
  '\u2205': {
    ink: [3.55, 1.7, 12.15, 10.3],
    draw(ctx) {
      ctx.moveTo(12.15, 6);
      ctx.arc(7.85, 6, 4.3, 0, Math.PI * 2);
      ctx.moveTo(4.81, 9.04); ctx.lineTo(10.89, 2.96);
    },
  },
};

// "In" versus "inside" and nested sets: judge each claim, two-doors skin.
export class InOrInsideJudgeArcadeScene extends ArcadeJudgeScene {
  static ARIA_LABEL = 'In or inside: call each claim about in, inside and nested sets true or false, then open the matching door.';
  static CONFIG = { ...SUBSET_IN_JUDGE, title: 'In or inside?', skin: 'doors', rounds: 8 };

  /**
   * Every string the kit draws goes through one patched fillText, so the set
   * signs are drawn paths in the claim card, the why card and the end card
   * alike - not only where a claim happens to sit.
   */
  draw(ctx, c, t) {
    const real = ctx.fillText;
    ctx.fillText = (text, ...rest) => this._fillLine(ctx, real, text, ...rest);
    try {
      super.draw(ctx, c, t);
    } finally {
      ctx.fillText = real;
    }
  }

  /**
   * Draw one string, with the set signs drawn instead of typed. The pieces
   * keep the advances the font reports for the missing characters, so a line
   * stays exactly as wide as the wrapping computed it, and every other
   * character is drawn by the kit's own fillText.
   */
  _fillLine(ctx, real, text, x, y) {
    const s = String(text ?? '');
    const chars = [...s];
    if (!chars.some((ch) => SYMBOLS[ch])) return real.call(ctx, s, x, y);
    const pieces = [];
    let buf = '';
    for (const ch of chars) {
      if (SYMBOLS[ch]) {
        if (buf) { pieces.push(buf); buf = ''; }
        pieces.push(ch);
      } else buf += ch;
    }
    if (buf) pieces.push(buf);
    const widths = pieces.map((p) => ctx.measureText(p).width);
    const total = widths.reduce((a, b) => a + b, 0);
    const align = ctx.textAlign;
    let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    ctx.textAlign = 'left';
    pieces.forEach((p, i) => {
      if (SYMBOLS[p]) this._drawSymbol(ctx, p, cx + widths[i] / 2, y);
      else real.call(ctx, p, cx, y);
      cx += widths[i];
    });
    ctx.textAlign = align;
  }

  /**
   * One set sign, drawn in the colour of the text it sits in. The sign is
   * scaled to the width the font gives the missing character, so it never
   * runs into the words beside it, and centred on the text's own middle.
   */
  _drawSymbol(ctx, ch, cx, y) {
    const g = SYMBOLS[ch];
    if (!g) return;
    const size = parseFloat(/(\d+(?:\.\d+)?)px/.exec(ctx.font || '')?.[1] || 16);
    const adv = ctx.measureText(ch).width || size * 0.6;
    const [x0, y0, x1, y1] = g.ink;
    const s = Math.min((size * 0.55) / (y1 - y0), adv / (x1 - x0));
    ctx.save();
    ctx.translate(cx - ((x0 + x1) / 2) * s, y - ((y0 + y1) / 2) * s + size * 0.03);
    ctx.scale(s, s);
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    g.draw(ctx);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * The world behind every phase: the dotted stage plus two set-ring friends,
   * one blue and one pink, that watch the claim card. They stand in the empty
   * margins beside the card in play (the card runs x 160..520, so x 66 and
   * W-66 are well clear of it and of the door captions at y 253), and in the
   * menu they drop to the bottom corners so the attract-demo card can fly
   * across the stage. They carry no letter and no set name: the art must not
   * hint at any claim.
   */
  drawWorld(ctx, c, t) {
    drawBackdrop(ctx, c, 'dots', { t });
    drawDepth(ctx, c, { t, k: this.phase === 'menu' ? 0.8 : 0.45 });
    this._clock = t;
    const y = this.phase === 'menu' ? 452 : 150;
    this._friend(ctx, c, t, 66, y, c.s1, -1);
    this._friend(ctx, c, t, W - 66, y, c.s4, 1);
  }

  /** A right call is the celebration: both rings hop. */
  right(x, y, item) {
    super.right(x, y, item);
    this._cheerAt = this._clock ?? 0;
  }

  /** A wrong call makes them wince while the why card shows the evidence. */
  wrongTry(info) {
    super.wrongTry(info);
    this._winceAt = this._clock ?? 0;
  }

  /** One ring friend: a flat fill, one darker cushion shade, a face, eyes on the card. */
  _friend(ctx, c, t, x, y, col, dir) {
    const r = 34;
    const since = t - (this._cheerAt ?? -9);
    const hop = since >= 0 && since < 0.9 ? Math.sin((since / 0.9) * Math.PI) * 16 : 0;
    const wince = t - (this._winceAt ?? -9) < 1.2;
    const bob = Math.sin(t * 1.6 + (dir > 0 ? 1.3 : 0)) * 3;
    const yy = y - hop + bob;
    ctx.fillStyle = darken(col, 0.55);
    ctx.beginPath(); ctx.arc(x, yy + 5, r + 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = mix(c.bgSurface, col, 0.68);
    ctx.beginPath(); ctx.arc(x, yy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.stroke();
    const mood = hop > 1 ? 'happy' : wince ? 'oops' : 'smile';
    drawFace(ctx, x, yy, r * 0.78, { col, c, t, mood, look: { x: dir * 0.6, y: 0.15 } });
  }

  /**
   * The myth star: the kit hangs it at CARD.y - 170, which is where the
   * cards skin's statement card sits, but the doors skin writes its claim at
   * y 158 - so the star landed on the claim card's top border and on top of
   * the MYTH BUSTED ribbon, hiding half the words. The kit's badge is put
   * away and the star is drawn again in the clear band between the claim
   * card and the two doors, where it celebrates the myth without covering
   * anything.
   */
  drawPlay(ctx, c, t) {
    const pl = this.play;
    const badge = pl ? pl.badge : 0;
    if (pl) pl.badge = 0;
    super.drawPlay(ctx, c, t);
    if (!pl) return;
    pl.badge = badge;
    if (badge > 0) drawBadge(ctx, c, 'star', W / 2, 256, 20 * Math.min(1, badge * 3), c.s4);
  }

  /**
   * The why card is a translucent panel laid over the stage, and the doors'
   * TRUE / FALSE captions fall exactly in the band where the evidence line is
   * written, so the reason was crossed by two 24 px words. While the why card
   * is up the captions are dropped and the reason reads clean; the doors, the
   * candle and the caption of every other phase are untouched.
   */
  _drawDoors(ctx, c, t) {
    if (this.phase !== 'why') return super._drawDoors(ctx, c, t);
    const real = ctx.fillText;
    ctx.fillText = (text, ...rest) => (text === 'TRUE' || text === 'FALSE' ? undefined : real.call(ctx, text, ...rest));
    try {
      super._drawDoors(ctx, c, t);
    } finally {
      ctx.fillText = real;
    }
  }
}
