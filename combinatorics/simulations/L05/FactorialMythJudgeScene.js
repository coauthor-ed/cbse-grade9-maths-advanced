import { ArcadeJudgeScene } from 'simulations/base/kit/ArcadeJudgeScene.js';
import { FACTORIAL_MYTHS } from './CombinatoricsDeck.js';
import { W, rr, font, mix, inkOn, alpha, darken, drawShadow, drawFace } from 'simulations/base/kit/SimLook.js';

/**
 * The scene's one face: a small reader standing in the left margin beside the
 * claim board, holding a magnifier up to it - a fact-checker for a game about
 * myths. Flat fills in the house palette (one darker cushion shade under each
 * thing, one contact shadow under the shoes), so the face reads in both themes.
 * mood: 'smile' on a claim, 'happy' the moment a myth is busted.
 */
function reader(ctx, c, t, x, feet, mood) {
  const skin = mix(c.s2, c.label, 0.22);   // warm, and it reads on either backdrop
  const shirt = c.s5;
  const hair = darken(skin, 0.6);
  const bob = Math.sin(t * 2.2) * 2;
  const y = feet + bob;
  const hx = x + 36, hy = y - 116;        // the hand on the magnifier
  const lx = x + 54, ly = y - 152;        // the lens, held up to the board
  const limb = (sx, sy, tx, ty, w, col) => {
    const a = Math.atan2(ty - sy, tx - sx);
    const len = Math.hypot(tx - sx, ty - sy);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a);
    ctx.fillStyle = darken(col, 0.3);
    rr(ctx, 0, -w / 2 + 3, len, w, w / 2); ctx.fill();
    ctx.fillStyle = col;
    rr(ctx, 0, -w / 2, len, w, w / 2); ctx.fill();
    ctx.restore();
  };
  ctx.save();
  drawShadow(ctx, c, x, feet + 5, 34, 8, 0.6);
  // the magnifier: the handle first, then the lens over it
  limb(hx, hy, lx - 5, ly + 8, 6, c.accent);
  ctx.fillStyle = alpha(c.glass, 0.3);
  ctx.beginPath(); ctx.arc(lx, ly, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(lx, ly, 11, 0, Math.PI * 2); ctx.stroke();
  // the body: a cushion shade under the flat fill
  ctx.fillStyle = darken(shirt, 0.3);
  rr(ctx, x - 28, y - 112, 56, 96, 18); ctx.fill();
  ctx.fillStyle = shirt;
  rr(ctx, x - 28, y - 118, 56, 96, 20); ctx.fill();
  // the legs and shoes on top of the hem, so both legs read as two legs
  ctx.fillStyle = darken(shirt, 0.5);
  rr(ctx, x - 17, feet - 28, 14, 30, 6); ctx.fill();
  rr(ctx, x + 3, feet - 28, 14, 30, 6); ctx.fill();
  ctx.fillStyle = darken(hair, 0.12);
  rr(ctx, x - 24, feet - 9, 20, 12, 5); ctx.fill();
  rr(ctx, x + 4, feet - 9, 20, 12, 5); ctx.fill();
  // the arm raised to the magnifier, and the hand on it
  limb(x + 16, y - 100, hx, hy, 13, shirt);
  ctx.fillStyle = darken(skin, 0.3);
  ctx.beginPath(); ctx.arc(hx, hy + 2, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(hx, hy, 7, 0, Math.PI * 2); ctx.fill();
  // head: a cap of hair, then the face disc and its features on top
  ctx.fillStyle = hair;
  ctx.beginPath(); ctx.arc(x, y - 140, 25.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(x, y - 134, 24, 0, Math.PI * 2); ctx.fill();
  drawFace(ctx, x, y - 133, 21, { col: skin, c, mood, t, look: { x: 0.7, y: 0.05 } });
  ctx.restore();
}

// Factorial claims to call true or false, swipe-card skin.
export class FactorialMythJudgeScene extends ArcadeJudgeScene {
  static ARIA_LABEL = 'Factorial true or false: one factorial claim at a time; swipe the card right for true, left for false.';
  static CONFIG = { ...FACTORIAL_MYTHS, title: 'Factorial myths?', skin: 'cards', rounds: 12 };

  /**
   * The base attract demo draws the TRUE chip UNDER the sample card and inks it
   * with the theme's bgDeep; on the light theme's green that label is 2.3:1.
   * Repaint both chips on top of the card, with the ink that reads on the fill.
   */
  menuDemo(ctx, c, t, u) {
    super.menuDemo(ctx, c, t, u);
    const y = 326;
    const lean = u < 0.35 ? 0 : u < 0.62 ? (u - 0.35) / 0.27 : 1;
    ['FALSE', 'TRUE'].forEach((label, i) => {
      const x = i ? W / 2 + 230 : W / 2 - 230;
      const col = i ? c.good : c.s6;
      const on = i === 1 && lean > 0.6 && u < 1;
      const fill = on ? col : mix(c.bgSurface, col, 0.35);
      ctx.fillStyle = fill;
      rr(ctx, x - 52, y - 20, 104, 40, 20); ctx.fill();
      ctx.font = font(c, 800, 17, true);
      ctx.fillStyle = inkOn(c, fill);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, y + 1);
    });
    ctx.textAlign = 'left';
  }

  /**
   * The reader stands in the left margin beside the claim board, holding a
   * magnifier up to it, and reacts: smiling on a claim, happy the moment a myth
   * is busted. Drawn before the board, so the card passes in front of the reader
   * as it is swiped away.
   */
  drawPlay(ctx, c, t) {
    if (this.phase === 'play') {
      const mood = this.play?.badge > 0 ? 'happy' : 'smile';
      reader(ctx, c, t, 52, 396, mood);
    }
    super.drawPlay(ctx, c, t);
  }

  /**
   * The base class paints its miss ring at the call point, and a card swipe
   * calls at card height, so the ring lands on the why card's evidence text.
   * The kit owns oops(), so drop the ring here instead: the why card is the
   * evidence, and the shake still marks the miss.
   */
  draw(ctx, c, t) {
    super.draw(ctx, c, t);
    if (this.phase === 'why' && this._k?.burst) this._k.burst.rings.length = 0;
  }

  /**
   * The end card lists each mix-up as "<claim>: not <what you said> - <claim>",
   * which repeats the claim, and the one claim phrased as a sentence ("Five
   * friends in a row have 5! = 120 line-ups") makes that line long enough for
   * the shared engine to shrink it to 12 px. The list shows the claim's
   * arithmetic and the verdict instead of the claim twice.
   */
  afterWhy(info) {
    super.afterWhy(info);
    for (const m of this.run.mixups) {
      const s = this.cfg.statements.find((x) => x.text === m.name);
      if (!s) continue;
      m.name = s.text.replace(/^.* have /, '');
      m.answer = `it is ${s.truth ? 'TRUE' : 'FALSE'}`;
    }
  }
}
