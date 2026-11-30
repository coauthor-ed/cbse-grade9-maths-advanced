// PodiumScene.js - eight runners, three medals: tap a runner to award the next medal; the slot chips fill
// 8, 7, 6 and then stop. Rules: briefs/reference/scene-rules.md.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { chipRow, clamp01, drawBackdrop, drawCard, drawFloor, drawShadow, font, inOutSine, inkOn, mix, pill, popAt, rr } from 'simulations/base/kit/SimLook.js';
import { drawFigure, drawFigureRow, figureFor, groupLook } from 'simulations/base/kit/SimFigure.js';

const RUNNERS = 8;                                 // runners in the line [slide]
const MEDAL_NAME = ['gold', 'silver', 'bronze'];
const PRODUCT = '8 × 7 × 6';              // the product line [slide]
const RESULT = ' = 336';                           // 8 x 7 x 6 = 336 [derived]
const DAIS_Y = 320;                                // the podium stands on a dais
const GROUND_Y = 452;
const HOP = 0.9;                                   // the walk to the podium, in seconds

const DAIS = { x: 20, w: 338 };
const ROW = { x: 30, y: GROUND_Y, w: 620, top: 352, height: 96, gap: 78 };
const STEPS = [                                    // rank 1 (gold) is the tall middle step
  { rank: 2, x: 30, w: 106, h: 64 },
  { rank: 1, x: 136, w: 106, h: 102 },
  { rank: 3, x: 242, w: 106, h: 44 },
];
const WINNER_H = 112;                              // the medal winners read a touch larger than the line
const CARD = { x: 368, y: 74, w: 292 };            // the card is as tall as its content
const CARD_H_SLOTS = 112;                          // the slot chips alone
const CARD_H_FULL = 162;                           // the slot chips and the product line

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];

export class PodiumScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = 0;                           // one muted line along the bottom, on every beat
  static ARIA_LABEL = 'Eight runners wait in a line beside a three-step podium. Tap a runner to award the next medal; the slot chips fill 8, 7, 6 and then stop.';

  constructor(container, config) {
    super(container, config);
    this._awarded = [];                            // line slots taken, in medal order
    this._awardedAt = -99;                         // when the last medal was given (scene clock)
    this._hop = null;                              // a runner on the way to the podium
    this._lineFigs = null;
    this._popAt = -9;
  }

  noteRows() { return [{ text: 'each medal is a choice from the runners still in the race' }]; }

  enter(stage) { /* the medals already given stay given */ }

  testState() {
    return {
      stage: this.stage,
      chips: this._chipTexts().join(','),
      product: this.stage >= 1 ? PRODUCT + (this._awarded.length >= 3 ? RESULT : '') : '',
      awarded: this._awarded.length,
      medal: this._awarded.length >= 3 ? 'none' : MEDAL_NAME[this._awarded.length],
      standing: RUNNERS - this._awarded.length,
      line: this._lineFigs?.figures?.length ?? 0,
      hop: !!this._hop,
    };
  }

  busy() { return !!this._hop; }                   // only a runner on the way to the podium

  update(d) {
    const h = this._hop;
    if (!h) return;
    h.t += d;
    if (h.t < HOP) return;
    this._hop = null;
    this._awardedAt = this.clock;               // the medal name flies from here, so the hint chip waits
    const step = this._stepFor(h.medal + 1);
    const x = step.x + step.w / 2;
    const y = DAIS_Y - step.h - WINNER_H - 22;   // clear of the winner's head, so the name never covers the figure
    this.celebrate(x, y, 14);
    this.floatText(MEDAL_NAME[h.medal], x, y);
  }

  pointerDown(p) {
    if (this._hop) return;
    const figs = this._lineFigs?.figures ?? [];
    let hit = -1;
    for (const f of figs) {
      const b = f.box;
      if (p.x >= b.x0 - 8 && p.x <= b.x0 + b.w + 8 && p.y >= b.y0 - 8 && p.y <= b.y0 + b.h + 8) { hit = f.i; break; }
    }
    if (hit < 0) return;
    if (this._awarded.includes(hit)) return;        // already on the podium
    this._award(hit);
  }

  _stepFor(rank) { return STEPS.find((s) => s.rank === rank) ?? STEPS[0]; }

  _award(slot) {
    if (this._awarded.length >= 3) return;         // the slots have stopped
    const m = this._awarded.length;
    const step = this._stepFor(m + 1);
    const f = this._lineFigs?.figures?.[slot];
    this._awarded.push(slot);
    this._hop = {
      slot, medal: m, t: 0,
      from: { x: f ? f.x : 0, y: GROUND_Y },
      to: { x: step.x + step.w / 2, y: DAIS_Y - step.h },
    };
    if (m === 2) this._popAt = this.age;           // the result joins the line with the bronze
    this.animateFor(1400);
  }

  _chipTexts() {
    const out = ['8'];
    if (this._awarded.length >= 2) out.push('7');
    if (this._awarded.length >= 3) out.push('6');
    return out;
  }

  _medalCol(c, rank) {
    if (rank === 1) return c.gold;
    if (rank === 2) return mix(c.label, c.raised, 0.25);   // a cool gunmetal: it reads on the grey step
    return mix(c.waste, c.gold, 0.34);                     // a warm bronze, apart from the gold
  }

  _greyLook(c, person) {
    const base = groupLook(c, person, { role: 'student' });
    const grey = mix(c.labelMuted, c.bgDeep, 0.25);
    return {
      skin: mix(c.labelMuted, c.raised, 0.3),
      hair: mix(c.labelMuted, c.bgDeep, 0.05),
      hairStyle: base.hairStyle,
      top: grey, bottom: grey, shoe: grey, sleeves: 'short', mood: 'smile',
    };
  }

  _lineLooks(c) {
    const out = [];
    for (let i = 0; i < RUNNERS; i++) {
      const moving = !!this._hop && this._hop.slot === i && this._hop.t < 0.2;
      const gone = this._awarded.includes(i) && !moving;
      out.push(gone ? this._greyLook(c, i) : groupLook(c, i, { role: 'student' }));
    }
    return out;
  }

  draw(ctx, c) {
    drawBackdrop(ctx, c, 'dots');
    drawFloor(ctx, c, GROUND_Y);
    this._dais(ctx, c);
    this._podium(ctx, c);
    this._winners(ctx, c);
    this._drawLine(ctx, c);
    this._flyer(ctx, c);
    this._card(ctx, c);
    this._hint(ctx, c);
  }

  _dais(ctx, c) {
    rr(ctx, DAIS.x, DAIS_Y, DAIS.w, 20, 6);
    ctx.fillStyle = mix(c.raised, c.label, 0.38);   // a plinth that reads on the light theme too
    ctx.fill();
    ctx.fillStyle = mix(c.raised, c.label, 0.50);
    ctx.fillRect(DAIS.x, DAIS_Y, DAIS.w, 5);
    drawShadow(ctx, c, DAIS.x + DAIS.w / 2, DAIS_Y + 24, DAIS.w / 2 - 20, 7);
  }

  _podium(ctx, c) {
    for (const s of STEPS) {
      const top = DAIS_Y - s.h;
      rr(ctx, s.x, top, s.w, s.h, 5);
      ctx.fillStyle = mix(c.raised, c.label, 0.30);   // the block, darker than the backdrop
      ctx.fill();
      ctx.strokeStyle = mix(c.raised, c.label, 0.55);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = mix(c.raised, c.label, 0.48);   // the top surface
      ctx.fillRect(s.x, top, s.w, 7);
      const col = this._medalCol(c, s.rank);
      const discY = top + s.h / 2;                  // the medal sits in the middle of its own step face
      ctx.beginPath();
      ctx.arc(s.x + s.w / 2, discY, 14, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = font(c, 800, 17, true);
      ctx.fillStyle = inkOn(c, col);
      ctx.fillText(String(s.rank), s.x + s.w / 2, discY + 1);
    }
  }

  _winners(ctx, c) {
    this._awarded.forEach((slot, m) => {
      if (this._hop && this._hop.slot === slot) return;   // still on the way
      const step = this._stepFor(m + 1);
      const x = step.x + step.w / 2;
      const y = DAIS_Y - step.h;
      const spec = figureFor(this, { role: 'student', pose: 'cheer', x, y, height: WINNER_H, i: slot });
      drawShadow(ctx, c, x, y + 2, 18, 6);
      drawFigure(ctx, c, spec, spec.look);
    });
  }

  _drawLine(ctx, c) {
    this._lineFigs = drawFigureRow(ctx, c, {
      x: ROW.x, y: ROW.y, w: ROW.w, top: ROW.top, height: ROW.height, gap: ROW.gap,
      n: RUNNERS, role: 'student', pose: 'stand', facing: 0, looks: this._lineLooks(c),
    });
  }

  _flyer(ctx, c) {
    const h = this._hop;
    if (!h) return;
    const u = clamp01((h.t - 0.2) / (HOP - 0.2));
    const e = inOutSine(u);
    const x = h.from.x + (h.to.x - h.from.x) * e;
    const y = h.from.y + (h.to.y - h.from.y) * e - 26 * Math.sin(Math.PI * u);
    const spec = figureFor(this, { role: 'student', pose: 'stand', x, y, height: WINNER_H, i: h.slot });
    drawFigure(ctx, c, spec, spec.look);
  }

  _card(ctx, c) {
    const showProduct = this.stage >= 1;             // the product line is hidden on the setup mount
    const h = showProduct ? CARD_H_FULL : CARD_H_SLOTS;
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, h, 1, { accent: c.accent });
    pill(ctx, c, 'medal slots', CARD.x + 12, CARD.y + 22, { size: 14, bg: c.accent, align: 'left' });
    const items = this._chipTexts().map((t, k) => ({ text: t, bg: this._medalCol(c, k + 1) }));
    chipRow(ctx, c, items, CARD.x + 14, CARD.y + 76, { size: 30, gap: 12, align: 'left' });
    if (!showProduct) return;
    const full = this._awarded.length >= 3;
    const u = (this.age - this._popAt) / 0.35;
    const pop = full && u >= 0 && u <= 1 ? popAt(this.age, this._popAt) : null;
    const text = PRODUCT + (full ? RESULT : '');
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = c.label;
    if (pop) {
      ctx.translate(CARD.x + 16, CARD.y + 130);
      ctx.scale(pop.scale, pop.scale);
      ctx.fillText(text, 0, 0);
    } else {
      ctx.fillText(text, CARD.x + 16, CARD.y + 130);
    }
    ctx.restore();
  }

  _hint(ctx, c) {
    const m = this._awarded.length;
    if (m >= 3) return;                              // the slots have stopped: no prompt
    if (this.clock - this._awardedAt < 1.3) return;  // the medal name is in the air: no prompt under it
    const s = 1 + 0.03 * Math.sin(this.age * 4);
    pill(ctx, c, `tap a runner to award the ${MEDAL_NAME[m]} medal`, 189, 40, { size: 15, bg: c.accent, scale: s });
  }
}
