// ClassLineScene.js - five friends in a selfie row: tap two of them to swap their places, and a counter
// ticks the line-ups found. Rules: briefs/reference/scene-rules.md.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, drawBackdrop, drawCard, drawMeter, drawSpotlight, font, lighten, luma, mix, pill, popAt, rr } from 'simulations/base/kit/SimLook.js';
import { drawFigureRow, groupLook } from 'simulations/base/kit/SimFigure.js';

const N = 5;                                         // friends in the row [slide]
const TOTAL = 120;                                   // 5! [slide]
const TOTAL_CHIP = '5! = 120';                       // the chip text, exactly [slide]
const TAG = 'same count for 8 tasks: 8! = 40,320';   // beat 2's tag [slide]
const HINT = 'tap two friends to swap';

const PHONE = { x: 40, y: 92, w: 600, h: 344 };
const SCREEN = { x: 54, y: 106, w: 572, h: 316, r: 22 };   // the phone screen: the lit room the row stands in
const ROW = { x: 66, y: 374, w: 548, top: 104, height: 228, gap: 100 };
const FLOOR_Y = 374;                                  // the ground line inside the phone: the feet of the row
const CARD = { x: 40, y: 8, w: 210, h: 66 };         // the counter card, top-left of the frame
const RIGHT = 640;                                    // the right edge the chips align to
const TAG_Y = 62;                                     // the beat-1 tag, under the total chip

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];

// The room inside the phone screen: a wall tint that is a step off the phone
// body, and a floor that is a step off the wall, so the screen never reads as
// one flat panel in either theme.
const WALL = (c) => mix(c.bgSurface, c.accent, luma(c.bgSurface) < 0.5 ? 0.07 : 0.05);
const FLOOR = (c) => mix(WALL(c), c.stroke, 0.3);

export class ClassLineScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = 0;                             // one muted line along the bottom, on every beat
  static ARIA_LABEL = 'Five friends stand in a selfie row. Tap one friend and then another to swap their places; a counter ticks each new line-up of the five.';

  constructor(container, config) {
    super(container, config);
    this._order = [0, 1, 2, 3, 4];                   // person id at each place
    this._seen = new Set([this._order.join('')]);     // the starting line-up counts as seen, not as found
    this._found = 0;
    this._sel = -1;
    this._popAt = -9;
    this._figs = null;
  }

  noteRows() { return [{ text: 'every new line-up is one of the ways these five friends can stand' }]; }

  enter(stage) { this._sel = -1; }                   // the picked friend belongs to the beat that picked it

  testState() {
    return {
      stage: this.stage,
      chip: TOTAL_CHIP,
      tag: this.stage >= 1 ? TAG : '',
      counter: this._found,
      picked: this._sel,
      order: this._order.join(''),
      seen: this._seen.size,
    };
  }

  busy() { return false; }                           // nothing moves but the learner

  _looks(c) { return this._order.map((id) => groupLook(c, id, { role: 'student' })); }

  _swap(a, b) {
    const o = this._order;
    const t = o[a]; o[a] = o[b]; o[b] = t;
    const key = o.join('');
    if (this._seen.has(key)) return;                 // a line-up already counted: the counter does not tick
    this._seen.add(key);
    this._found = this._seen.size >= TOTAL ? TOTAL : this._seen.size - 1;
    this._popAt = this.age;
    const f = this._figs?.figures?.[a];
    this.floatText('+1', f ? f.x : 340, f ? f.y - f.height * 0.55 : 240);
    if (this._found === 1) this.celebrate(340, 250, 18);   // the first new line-up: the idea lands
    if (this._found >= TOTAL) this.celebrate(340, 250, 26);
  }

  pointerDown(p) {
    const figs = this._figs?.figures ?? [];
    let hit = -1;
    for (const f of figs) {
      const b = f.box;
      if (p.x >= b.x0 - 8 && p.x <= b.x0 + b.w + 8 && p.y >= b.y0 - 8 && p.y <= b.y0 + b.h + 8) { hit = f.i; break; }
    }
    if (hit < 0) { this._sel = -1; this.animateFor(200); return; }
    if (this._sel < 0) { this._sel = hit; this.animateFor(300); return; }
    if (this._sel === hit) { this._sel = -1; this.animateFor(200); return; }
    this._swap(this._sel, hit);
    this._sel = -1;
  }

  draw(ctx, c) {
    drawBackdrop(ctx, c, 'dots');
    this._phone(ctx, c);
    this._counter(ctx, c);
    this._chips(ctx, c);
    this._row(ctx, c);
    this._picked(ctx, c);
    this._hint(ctx, c);
  }

  _phone(ctx, c) {
    rr(ctx, PHONE.x, PHONE.y, PHONE.w, PHONE.h, 34);
    ctx.fillStyle = mix(c.stroke, c.raised, 0.35);      // the body of the phone, a step off the screen
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 3;
    ctx.stroke();
    const { x: sx, y: sy, w: sw, h: sh, r } = SCREEN;
    rr(ctx, sx, sy, sw, sh, r);
    ctx.fillStyle = WALL(c);                            // the lit wall of the screen
    ctx.fill();
    ctx.save();
    rr(ctx, sx, sy, sw, sh, r);
    ctx.clip();
    ctx.fillStyle = FLOOR(c);                           // the floor of the room
    ctx.fillRect(sx, FLOOR_Y, sw, sy + sh - FLOOR_Y);
    ctx.fillStyle = alpha(c.stroke, 0.9);               // the ground line the friends stand on
    ctx.fillRect(sx, FLOOR_Y - 3, sw, 3);
    ctx.restore();
    ctx.beginPath();                                   // the selfie lens, on the bezel
    ctx.arc(PHONE.x + PHONE.w / 2, PHONE.y + 7, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ctx.strokeStyle = alpha(c.label, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // The room the row stands in: a warm pool of light on the wall, so the screen
  // reads as a lit selfie and not as a flat panel. Clipped to the screen above
  // the ground line, so the floor and the line stay crisp.
  _light(ctx, c) {
    const { x, y, w, h, r } = SCREEN;
    ctx.save();
    rr(ctx, x, y, w, h, r);
    ctx.clip();
    ctx.beginPath();
    ctx.rect(x, y, w, FLOOR_Y - y);
    ctx.clip();
    const dark = luma(c.bgSurface) < 0.5;
    const cx = x + w / 2, cy = y + (FLOOR_Y - y) * 0.42;
    if (dark) {
      drawSpotlight(ctx, c, cx, cy, 320, 1.7);
    } else {
      // In the light theme the pool is a warm white on the pale wall: light
      // brightens a room, it does not stain it.
      const g = ctx.createRadialGradient(cx, cy, 40, cx, cy, 300);
      g.addColorStop(0, alpha(lighten(c.gold, 0.75), 0.85));
      g.addColorStop(0.6, alpha(lighten(c.gold, 0.75), 0.35));
      g.addColorStop(1, alpha(lighten(c.gold, 0.75), 0));
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, FLOOR_Y - y);
    }
    ctx.restore();
  }

  _counter(ctx, c) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, 1, { accent: c.accent });
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = font(c, 700, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('orders found', CARD.x + 14, CARD.y + 25);
    const u = (this.age - this._popAt) / 0.35;        // the count pops when it ticks
    const pop = u >= 0 && u <= 1 ? popAt(this.age, this._popAt) : null;
    const s = pop ? pop.scale : 1;
    ctx.save();
    ctx.translate(CARD.x + CARD.w - 14, CARD.y + 25);
    ctx.scale(s, s);
    ctx.textAlign = 'right';
    ctx.font = font(c, 800, 34, true);
    ctx.fillStyle = c.accent;
    ctx.fillText(String(this._found), 0, 0);
    ctx.restore();
    drawMeter(ctx, c, CARD.x + 14, CARD.y + 50, CARD.w - 28, 9, this._found / TOTAL, { col: c.accent });
  }

  _chips(ctx, c) {
    pill(ctx, c, TOTAL_CHIP, RIGHT, 28, { size: 20, display: true, bg: c.gold, align: 'right' });
    if (this.stage < 1) return;
    pill(ctx, c, TAG, RIGHT, TAG_Y, { size: 14, bg: mix(c.raised, c.stroke, 0.3), align: 'right' });
  }

  _row(ctx, c) {
    this._light(ctx, c);
    this._figs = drawFigureRow(ctx, c, {
      x: ROW.x, y: ROW.y, w: ROW.w, top: ROW.top, height: ROW.height, gap: ROW.gap,
      n: N, role: 'student', pose: 'stand', facing: 0, looks: this._looks(c),
      labels: ['1', '2', '3', '4', '5'],
    });
  }

  _picked(ctx, c) {
    if (this._sel < 0) return;
    const f = this._figs?.figures?.[this._sel];
    if (!f) return;
    ctx.beginPath();
    ctx.ellipse(f.x, f.y + 2, 30, 9, 0, 0, Math.PI * 2);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    pill(ctx, c, 'picked', f.x, f.y - f.height - 26, { size: 14, bg: c.accent });
  }

  _hint(ctx, c) {
    const s = 1 + 0.03 * Math.sin(this.age * 4);
    pill(ctx, c, HINT, 340, 468, { size: 15, bg: c.accent, scale: s });
  }
}
