// ClassLineScene-photo.js - six students in a class-photo line: tap two of them to swap their
// places and the line-up counter ticks towards 6! = 720. A thin variant of the L03 scene
// (simulations/L03/ClassLineScene.js): its phone frame, tap-to-swap handling, selection ring and
// order counter are inherited; only the student count, the total chip and the beat-1 tag change.
// Rules: briefs/reference/scene-rules.md.
import { ClassLineScene } from '../L03/ClassLineScene.js';
import { chipSize, drawCard, drawMeter, drawSpotlight, font, luma, pill, popAt, rr } from 'simulations/base/kit/SimLook.js';
import { drawFigureRow } from 'simulations/base/kit/SimFigure.js';

const N = 6;                                  // students in the photo [slide]
const TOTAL = 720;                            // 6! [slide]
const TOTAL_CHIP = '6! = 720';                // the chip text, exactly [stub]
const TAG = 'podium: 8P3 = 336';              // beat 1's tag, exactly [stub]
const HINT = 'tap two students to swap';

const ROW = { x: 66, y: 374, w: 548, top: 120, height: 196, gap: 90 };
const SCREEN = { x: 54, y: 106, w: 572, h: 312, r: 22 };   // the phone screen the owner draws (frame 40,92,600,344, inset 14)
const FLOOR_Y = 374;                                    // the top of the owner's ground line: the photo light stops here
const CARD = { x: 16, y: 12, w: 268, h: 58 };
const LABELS = ['1', '2', '3', '4', '5', '6'];

export class ClassLineScenePhoto extends ClassLineScene {
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
  static ARIA_LABEL = 'Six students stand in a selfie row. Tap one student and then another to swap their places; a counter ticks each new line-up of the six.';

  constructor(container, config) {
    super(container, config);
    this._order = [0, 1, 2, 3, 4, 5];         // person id at each place
    this._seen = new Set([this._order.join('')]);  // the starting line-up counts as seen, not as found
    this._found = 0;
  }

  noteRows() { return [{ text: 'every new line-up is one of the ways these six students can stand' }]; }

  testState() {
    return {
      stage: this.stage,
      chip: TOTAL_CHIP,
      tag: this.stage >= 1 ? TAG : '',
      counter: this._found,
      picked: this._sel,
      order: this._order.join(''),
      seen: this._seen.size,
      figures: N,
    };
  }

  _swap(a, b) {
    const o = this._order;
    const t = o[a]; o[a] = o[b]; o[b] = t;
    const key = o.join('');
    if (this._seen.has(key)) return;          // a line-up already counted: the counter does not tick
    this._seen.add(key);
    this._found = this._seen.size >= TOTAL ? TOTAL : this._seen.size - 1;
    this._popAt = this.age;
    const f = this._figs?.figures?.[a];
    // the "+1" chip rises 46 px, so it starts just clear of the head it belongs to
    this.floatText('+1', f ? f.x : 340, f ? f.y - f.height - 18 : 160);
    if (this._found >= TOTAL) this.celebrate(340, 250, 26);
  }

  _row(ctx, c) {
    this._photoLight(ctx, c);
    this._figs = drawFigureRow(ctx, c, {
      x: ROW.x, y: ROW.y, w: ROW.w, top: ROW.top, height: ROW.height, gap: ROW.gap,
      n: N, role: 'student', pose: 'stand', facing: 0, looks: this._looks(c),
      labels: LABELS,
    });
  }

  // The photo light: the flash of the phone lights the wall behind the six
  // students, so the screen reads as a lit room instead of a flat panel. Clipped
  // to the screen and stopped at the ground line, so the floor and the line stay
  // crisp. The dark theme needs a stronger pool than the light one, where a
  // little gold already reads as light.
  _photoLight(ctx, c) {
    ctx.save();
    rr(ctx, SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, SCREEN.r);
    ctx.clip();
    ctx.beginPath();
    ctx.rect(SCREEN.x, SCREEN.y, SCREEN.w, FLOOR_Y - SCREEN.y);
    ctx.clip();
    const dark = luma(c.bgSurface) < 0.5;
    // The light theme's wall is nearly white, so a small pool is invisible there: it needs a
    // broader, warmer one to read as a lit room rather than a flat panel.
    const cx = SCREEN.x + SCREEN.w / 2, cy = dark ? 236 : 240;
    drawSpotlight(ctx, c, cx, cy, dark ? 330 : 360, dark ? 1.8 : 1.5);
    ctx.restore();
  }

  _counter(ctx, c) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, 1, { accent: c.accent });
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = font(c, 700, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('orders found', CARD.x + 14, CARD.y + 20);
    const u = (this.age - this._popAt) / 0.35;      // the count pops when it ticks
    const pop = u >= 0 && u <= 1 ? popAt(this.age, this._popAt) : null;
    const s = pop ? pop.scale : 1;
    ctx.save();
    ctx.translate(CARD.x + CARD.w - 22, CARD.y + 20);
    ctx.scale(s, s);
    ctx.textAlign = 'right';
    ctx.font = font(c, 800, 22, true);
    ctx.fillStyle = c.accent;
    ctx.fillText(String(this._found), 0, 0);
    ctx.restore();
    drawMeter(ctx, c, CARD.x + 14, CARD.y + 38, CARD.w - 28, 8, this._found / TOTAL, { col: c.accent });
  }

  _chips(ctx, c) {
    const cw = chipSize(ctx, c, TOTAL_CHIP, 20, true).w;
    pill(ctx, c, TOTAL_CHIP, 300, 32, { size: 20, display: true, bg: c.gold, align: 'left' });
    if (this.stage < 1) return;                 // the podium tag is beat 1 only
    const tw = chipSize(ctx, c, TAG, 14).w;
    const beside = 300 + cw + 12;
    if (beside + tw <= 664) pill(ctx, c, TAG, beside, 32, { size: 14, bg: c.raised, align: 'left' });
    else pill(ctx, c, TAG, 300, 58, { size: 14, bg: c.raised, align: 'left' });
  }

  _hint(ctx, c) {
    const s = 1 + 0.03 * Math.sin(this.age * 4);
    pill(ctx, c, HINT, 340, 468, { size: 15, bg: c.accent, scale: s });
  }
}
