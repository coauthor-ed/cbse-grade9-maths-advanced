import { ArcadeJudgeScene } from 'simulations/base/kit/ArcadeJudgeScene.js';
import { NOT_OR_AND } from '../L02/SetsDeck.js';
import {
  W, mix, darken, drawBackdrop, drawDepth, drawFace, pill,
} from 'simulations/base/kit/SimLook.js';

const UNION = '\u222A';     // the union sign
const INTERSECT = '\u2229'; // the intersection sign - the union sign turned over
const NOTDEF = '\uE000';    // a private-use code point no font has, so always .notdef

// Difference, complement and De Morgan: call each statement true or false, cards skin.
export class NotOrAndJudgeArcadeScene extends ArcadeJudgeScene {
  static ARIA_LABEL = 'Not, or, and: call each statement about difference, complement and De Morgan true or false.';
  static CONFIG = { ...NOT_OR_AND, title: 'Not, or, and?', skin: 'cards', rounds: 10 };

  /**
   * The end card lists what the learner mixed up. A statement's "name" is its
   * own text, so the kit's default line prints the statement twice - "A - B
   * never contains a member of B.: not FALSE - A - B never contains a member
   * of B." - and the doubled line is squeezed to 12 px and cut with "...".
   * The kit's own nameless format reads "not FALSE - A - B never contains a
   * member of B.": one copy, whole, and big enough to read. The key is the
   * statement, so one line per statement, as before.
   */
  _mixup(info) {
    const r = this.run;
    const key = `${info.item?.text ?? info.answer ?? ''}|${info.said}`;
    if (!r.mixups.some((m) => m.key === key)) {
      r.mixups.push({ key, name: '', said: info.said, answer: info.answer });
    }
  }

  /**
   * The world behind every phase: the plain dotted stage plus two set-ring
   * sidekicks - A on the left, B on the right - that watch the statement card
   * and hop for joy when the learner gets a call right. They sit in the empty
   * margins, clear of the card (130..550), the HUD (0..54) and both answer
   * buttons, and in the menu they move to the bottom corners so the attract
   * demo card can fly across the stage.
   */
  drawWorld(ctx, c, t) {
    drawBackdrop(ctx, c, 'dots', { t });
    drawDepth(ctx, c, { t, k: this.phase === 'menu' ? 0.8 : 0.45 });
    this._lastT = t;
    const menu = this.phase === 'menu';
    const y = menu ? 452 : 220;
    this._setFriend(ctx, c, t, 58, y, c.s1, 'A', -1, menu);
    this._setFriend(ctx, c, t, W - 58, y, c.s4, 'B', 1, menu);
  }

  /** A right call is the celebration: both rings hop (the card flies past them). */
  right(x, y, item) {
    super.right(x, y, item);
    this._cheerAt = this._lastT ?? 0;
  }

  /** One ring creature: a flat fill with a darker cushion shade, a face, and a name chip. */
  _setFriend(ctx, c, t, x, y, col, name, dir, labelAbove) {
    const r = 32;
    const since = t - (this._lastT ?? -9);
    const hop = since >= 0 && since < 0.9 ? Math.sin((since / 0.9) * Math.PI) * 18 : 0;
    const bob = Math.sin(t * 1.7 + (dir > 0 ? 1.4 : 0)) * 4;
    const yy = y - hop + bob;
    ctx.fillStyle = darken(col, 0.55);
    ctx.beginPath(); ctx.arc(x, yy + 5, r + 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = mix(c.bgSurface, col, 0.68);
    ctx.beginPath(); ctx.arc(x, yy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.stroke();
    drawFace(ctx, x, yy, r * 0.78, { col, c, t, mood: hop > 1 ? 'happy' : 'smile', look: { x: dir * 0.7, y: 0.1 } });
    pill(ctx, c, name, x, labelAbove ? yy - r - 22 : yy + r + 22, { bg: col, size: 14, display: true });
  }

  // -- the union sign ------------------------------------------------------------
  /**
   * The deck's De Morgan statements set the union sign beside the intersection
   * sign, and on a machine whose fonts carry no glyph for U+222A the union sign
   * comes out as a tofu box right next to a perfectly good intersection sign -
   * the learner cannot tell the two operations apart, and telling them apart is
   * the one thing this lesson is about. So the scene draws the union sign
   * itself: the font's own intersection sign turned over, which is the union
   * sign in every font. Where the system does have U+222A, that glyph is used
   * and nothing changes.
   */
  draw(ctx, c, t) {
    const orig = ctx.fillText;
    const own = Object.prototype.hasOwnProperty.call(ctx, 'fillText');
    ctx.fillText = (text, x, y, mw) => this._text(ctx, orig, text, x, y, mw);
    try { super.draw(ctx, c, t); } finally {
      if (own) ctx.fillText = orig; else delete ctx.fillText;
    }
  }

  /** The engine's own text, with the union sign drawn when the font cannot. */
  _text(ctx, orig, text, x, y, mw) {
    const s = String(text);
    if (!s.includes(UNION) || mw !== undefined || !this._fontLacksUnion(ctx)) {
      return orig.call(ctx, text, x, y, mw);
    }
    const total = ctx.measureText(s).width; // the width the engine laid the line out with
    const align = ctx.textAlign;
    const left = align === 'center' ? x - total / 2
      : (align === 'right' || align === 'end') ? x - total : x;
    const adv = ctx.measureText(UNION).width; // the room the engine reserved for the sign
    const old = ctx.textAlign;
    ctx.textAlign = 'left';
    let at = 0;
    const parts = s.split(UNION);
    for (let i = 0; i < parts.length; i++) {
      if (i > 0) {
        this._unionSign(ctx, left + at + adv / 2, y, adv);
        at += adv;
      }
      if (parts[i]) {
        orig.call(ctx, parts[i], left + at, y);
        at += ctx.measureText(parts[i]).width;
      }
    }
    ctx.textAlign = old;
  }

  /**
   * True when the system has no glyph for the union sign: a missing character
   * comes back as the font's .notdef box, with the same ink box as a code point
   * no font can have. The sign is only drawn when the intersection sign is a
   * real glyph to turn over - with neither, the .notdef box is as good as
   * anything.
   */
  _fontLacksUnion(ctx) {
    const key = `${ctx.font}|${ctx.textBaseline}|${ctx.textAlign}`;
    if (this._uniKey === key) return this._uniNeeds;
    const box = (ch) => {
      const m = ctx.measureText(ch);
      return [m.actualBoundingBoxAscent, m.actualBoundingBoxDescent,
        m.actualBoundingBoxLeft, m.actualBoundingBoxRight];
    };
    const same = (a, b) => box(a).every((v, i) => Math.abs(v - box(b)[i]) < 0.01);
    this._uniKey = key;
    this._uniNeeds = same(UNION, NOTDEF) && !same(INTERSECT, NOTDEF);
    return this._uniNeeds;
  }

  /**
   * The union sign: the font's own intersection sign, turned over about the
   * middle of its ink box - so it keeps the font's weight, stands on the same
   * line as the intersection sign beside it, and reads as a cup.
   */
  _unionSign(ctx, cx, y, adv) {
    const m = ctx.measureText(INTERSECT);
    const asc = m.actualBoundingBoxAscent ?? 0;
    const desc = m.actualBoundingBoxDescent ?? 0;
    const mid = y + (desc - asc) / 2; // the middle of the intersection sign's ink box
    ctx.save();
    ctx.translate(cx, 2 * mid);
    ctx.scale(1, -1);
    if (m.width > adv) ctx.scale(adv / m.width, 1);
    ctx.textAlign = 'center';
    ctx.fillText(INTERSECT, 0, y);
    ctx.restore();
  }
}
