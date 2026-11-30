import { ArcadeJudgeScene } from 'simulations/base/kit/ArcadeJudgeScene.js';
import { drawFace, darken, font, pill, rr, W } from 'simulations/base/kit/SimLook.js';
import { MYTH_JUDGE_DECK } from '../L03/GridDashDeck.js';

// True or false: one statement about slopes and intercepts at a time.
export class SlopeMythJudgeScene extends ArcadeJudgeScene {
  static ARIA_LABEL = 'True or false: one statement about slopes and intercepts at a time; call it true or false before the next card turns over.';
  // The engine's menu demo leans the card as it flies; a leaning card's wrapped
  // lines crowd each other, so the menu demo is shortened and comes to rest
  // with the card straight (the game itself is unchanged).
  static ATTRACT_S = 2;
  static CONFIG = { ...MYTH_JUDGE_DECK, title: 'True or False?', skin: 'cards', rounds: 12 };

  // The base class stamps a red "miss" ring where the card is released, and the
  // why card comes up in the same place: the ring sat right on top of the
  // evidence text and hid two words of it. Keep the ring - it is the miss
  // feedback - but stamp it in the empty gap between the FALSE and TRUE
  // buttons, below the why card, where it covers nothing.
  wrongTry(info) {
    super.wrongTry({ ...info, x: 340, y: 462 });
  }

  // The kit writes an end-card mix-up note as `${name}: not ${said} - ${answer}`,
  // and for a judge statement the name and the answer are both the claim text,
  // so the note reads "claim: not FALSE - claim" and the verdict is lost. The
  // claim stays as the name; the answer slot takes the truth word.
  _mixup(info) {
    const item = info.item || {};
    const answer = typeof item.truth === 'boolean' ? (item.truth ? 'TRUE' : 'FALSE') : info.answer;
    super._mixup({ ...info, answer });
  }

  // The end card: the kit writes the mix-up notes on one 12 px line each, so a
  // long claim is cut off and the verdict is never shown. Take the notes over
  // here and write them again on the end card, claim on the left and the right
  // answer as a pill on the right.
  endRun() {
    if (!this._notes) this._notes = (this.run.mixups || []).slice();
    this.run.mixups = [];
    super.endRun();
  }

  // A new run starts with no notes of its own.
  startRun() {
    this._notes = null;
    super.startRun();
  }

  drawPlay(ctx, c, t) {
    // The sidekick stands to the left of the claim card, clear of the claim
    // text, the buttons and the miss ring, and it is drawn before the card so
    // the card flies in front of it.
    this._mascot(ctx, c, t, { x: 100, y: 252, r: 42, mood: 'smile' });
    super.drawPlay(ctx, c, t);
  }

  // The end card: with the kit's own notes moved away the card still reads
  // "No mix-ups. Clean run!", so cover that line and write the real heading
  // and the notes - the claim on the left, the right answer as a pill on the
  // right - which also fills the empty band under the score.
  endDecor(ctx, c, t) {
    const notes = this._notes || [];
    const cw = 560, ch = 400, x = (W - cw) / 2, y = 80;
    ctx.save();
    ctx.textBaseline = 'middle';
    if (notes.length) {
      ctx.fillStyle = c.bgSurface;
      rr(ctx, x + 18, y + 144, cw - 36, 24, 10);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = font(c, 800, 15);
      ctx.fillStyle = c.label;
      ctx.fillText('Look again at:', W / 2, y + 178);
      notes.slice(0, 2).forEach((m, i) => {
        const yy = y + 212 + i * 56;
        const f = this.fitText(ctx, c, m.name || '', 350, 14, 14, 700, false, 2);
        ctx.textAlign = 'left';
        ctx.font = font(c, 700, f.size);
        ctx.fillStyle = c.label;
        f.lines.forEach((l, k) => ctx.fillText(l, x + 40, yy + k * (f.size + 4)));
        pill(ctx, c, m.answer, W / 2 + 185, yy + 9, { bg: m.answer === 'FALSE' ? c.bad : c.good, size: 16 });
      });
      const more = notes.length - 2;
      if (more > 0) {
        ctx.textAlign = 'center';
        ctx.font = font(c, 700, 14);
        ctx.fillStyle = c.labelMuted;
        ctx.fillText(`${more} more mix-up${more > 1 ? 's' : ''} to review`, W / 2, y + 312);
      }
    }
    // the sidekick cheers the finished run, on the empty lower-left of the card
    this._mascot(ctx, c, t, { x: x + 44, y: y + ch - 34, r: 30, mood: 'happy' });
    ctx.restore();
  }

  // A small ball with a face: a flat fill, one darker cushion shade under it,
  // a dark rim so it reads in both themes, and an antenna with a light on top.
  // The face is the same on every claim, so the art can never hint at the
  // answer.
  _mascot(ctx, c, t, o) {
    const x = o.x;
    const y = o.y + Math.sin(t * 2) * 2; // a slow bob, so it is not a sticker
    const r = o.r;
    const body = c.accent;
    // antenna
    ctx.strokeStyle = darken(body, 0.5);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - r + 4);
    ctx.lineTo(x, y - r - 14);
    ctx.stroke();
    ctx.fillStyle = c.warning;
    ctx.beginPath();
    ctx.arc(x, y - r - 17, 6, 0, Math.PI * 2);
    ctx.fill();
    // the ball: a flat fill with one darker cushion shade under it
    ctx.fillStyle = darken(body, 0.35);
    ctx.beginPath();
    ctx.arc(x, y + 7, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = darken(body, 0.55);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r - 1.5, 0, Math.PI * 2);
    ctx.stroke();
    drawFace(ctx, x, y - 1, r * 0.62, { col: body, c, mood: o.mood || 'smile', t, blush: true });
  }
}
