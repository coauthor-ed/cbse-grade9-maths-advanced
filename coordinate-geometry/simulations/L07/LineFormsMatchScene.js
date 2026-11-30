import { ArcadeMatchScene } from 'simulations/base/kit/ArcadeMatchScene.js';
import { W, rr, font, mix, darken, lighten, luma, outBack } from 'simulations/base/kit/SimLook.js';
import { drawFigure, figureFor } from 'simulations/base/kit/SimFigure.js';
import { LINE_FORMS_MATCH_DECK } from '../L03/GridDashDeck.js';

// The engine's range set is a counter band, bunting and a floor; between the
// bunting and the floor it leaves the whole gallery as bare backdrop, so the
// targets read as discs floating in a void. This scene owns the booth wall
// they stand in front of.
const WALL_TOP = 104;
const WALL_BOT = 372;
// The valance: a straight band across the top of the wall with a scalloped
// fringe hanging under it, and a flat shadow the same shape 4 px lower, so a
// dark rim shows under the cloth. The fringe discs overlap, so its lower edge
// is one continuous wave and not a row of separate bumps.
const VAL_BAND = 6;
const VAL_R = 9;
const VAL_STEP = 16;

// Where the targets stand and where their answer card hangs below them. The
// engine's own spots are a staggered 2-2-2 with only 50 px between the rows;
// an answer card needs more room than that, so the gallery is a 3 x 2 grid, the
// columns 220 px apart and the rows 118 px apart. No card reaches another
// target, the bunting above or the prompt card below.
//
// The ORDER is the engine's lane order, and it matters. The engine keeps at
// most three targets on the range and hands out lanes round-robin, so the
// lanes on screen together are usually three neighbours here. Read in rows,
// lanes 0-2 would all be the top row: the learner would see three targets
// bunched at the top, the lower wall empty, and one answer card sitting
// directly above another target. The order is therefore woven - top-left,
// bottom-middle, top-right, bottom-left, top-middle, bottom-right - so that
// every three live targets use all three columns and both rows, and no card
// ever hangs over another target.
const SPOTS = [
  [120, 154], [340, 274], [560, 154],
  [120, 274], [340, 154], [560, 274],
];
const PLATE_W = 196;
const PLATE_TEXT_W = 172;
// The ring, the peg and the answer card below it are one unit. The ring is
// 24 px across, the card hangs 12 px under it on a short peg, and the card is
// 46 px tall (2 px between its lines, so two lines of 16 px fit, and one line
// of 16 px sits centred in it). Row 1's ring starts at 130 (below the valance
// at 123) and its card ends at 236; row 2's ring starts at 254 and its card
// ends at 356, on the wall's skirting at 362 - nothing spills off the wall
// and nothing overlaps.
const RING_R = 24;
const PLATE_GAP = 12;
const PLATE_H = 46;
const PLATE_LEAD = 2;
// The wall's skirting board. It is 10 px tall, so the second row's answer
// card (ending at 354) rests above it instead of cutting into it.
const RAIL_H = 10;

// Match the form: what you know about a line, or a line written in one form,
// and the form (or the reading) that goes with it.
export class LineFormsMatchScene extends ArcadeMatchScene {
  static ARIA_LABEL = 'Match the form: a card shows what you know about a line, or a line written in one form; pick the form that fits, or what that form tells you.';
  static CONFIG = { ...LINE_FORMS_MATCH_DECK, title: 'Match the Form', ask: 'Pick the form that matches', skin: 'range', rounds: 12 };

  // The menu row previews the deck with the three forms the game is about; the
  // deck's own prompts are long sentences and would be shrunk to 12 px here.
  menuSample() {
    return (this.cfg.pairs || []).slice(0, 3).map((x) => ({ name: x.answer, art: false }));
  }

  // The gallery wall, drawn under the engine's set (bunting and floor stay on
  // top) and under the targets, so it fills the band the engine leaves bare.
  drawPlay(ctx, c, t) {
    this._booth(ctx, c);
    super.drawPlay(ctx, c, t);
    this._keeper(ctx, c, t);
  }

  /**
   * The range keeper: a person at the right of the range, on the floor in
   * front of the wall, holding the clipboard of forms. The wall is the game's
   * subject, so the keeper stands at its edge and never covers a target: her
   * head is below the wall's foot rail and her feet are on the floor line.
   * She is the one face in the picture and the hands that hold the list.
   */
  _keeper(ctx, c, t) {
    const spec = figureFor(this, {
      role: 'shopkeeper', pose: 'carry', i: 1, x: 604, y: 508, height: 126,
      facing: -1, look: { t },
    });
    drawFigure(ctx, c, spec, spec.look, {
      between: (g, sk) => {
        // the clipboard, held in both hands
        const h0 = sk.anchors.hand[0], h1 = sk.anchors.hand[1];
        const cx = (h0.x + h1.x) / 2, cy = (h0.y + h1.y) / 2;
        g.save();
        g.translate(cx, cy);
        g.rotate(-0.16);
        g.fillStyle = mix(c.bgSurface, c.s5, 0.22);
        rr(g, -15, -19, 30, 38, 3); g.fill();
        g.strokeStyle = c.stroke; g.lineWidth = 2;
        rr(g, -15, -19, 30, 38, 3); g.stroke();
        g.fillStyle = mix(c.stroke, c.label, 0.4);
        g.fillRect(-10, -12, 20, 2.5);
        g.fillRect(-10, -6, 14, 2.5);
        g.fillRect(-10, 0, 18, 2.5);
        g.restore();
      },
    });
  }

  _booth(ctx, c) {
    const h = WALL_BOT - WALL_TOP;
    const dark = luma(c.bgDeep) < 0.5;
    // A warm fairground wall, not a cool one: the answer card is violet, so
    // the wall behind it is warm and the card reads as a card hung on it.
    // The dark theme needs a warmer, lighter base: over a near-black base the
    // stripes never read and the whole gallery is flat grey-brown.
    const base = mix(c.bgDeep, c.s8, dark ? 0.32 : 0.30);
    ctx.fillStyle = base;
    ctx.fillRect(0, WALL_TOP, W, h);
    // wide fairground stripes, the bunting's four colours muted into the wall
    const cols = [c.s1, c.s3, c.s6, c.s8];
    const amt = dark ? 0.55 : 0.48;
    for (let x = 0; x < W; x += 112) {
      ctx.fillStyle = mix(base, cols[(x / 112) % 4], amt);
      ctx.fillRect(x, WALL_TOP, 56, h);
    }
    // The wall is lit from the front: a warm pool of light in the middle
    // where the targets stand, so the gallery is not flat wallpaper behind
    // the rings. Flat discs, not a gradient: the house style has no gradients.
    // Only the dark theme needs it - the pool is light ON a dark wall, so
    // the tone is the warning colour pulled toward the ink colour (a pale
    // warm wash, not the brown a flat warning tint leaves over the stripes).
    if (dark) {
      ctx.save();
      ctx.globalAlpha = 0.07;
      ctx.fillStyle = mix(c.warning, c.label, 0.4);
      for (const rad of [320, 250, 180, 110]) {
        ctx.beginPath();
        ctx.arc(W / 2, 200, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // A valance hanging from the bunting: a straight band across the top of
    // the wall with a scalloped fringe under it, and the same fringe 4 px
    // lower in a flat shadow, so a dark rim shows under each scallop.
    ctx.fillStyle = darken(base, 0.42);
    for (let x = -VAL_R; x < W + VAL_R; x += VAL_STEP) {
      ctx.beginPath();
      ctx.arc(x + VAL_R, WALL_TOP + VAL_BAND + 4, VAL_R, 0, Math.PI);
      ctx.fill();
    }
    ctx.fillStyle = mix(base, c.warning, 0.34);
    ctx.fillRect(0, WALL_TOP, W, VAL_BAND);
    for (let x = -VAL_R; x < W + VAL_R; x += VAL_STEP) {
      ctx.beginPath();
      ctx.arc(x + VAL_R, WALL_TOP + VAL_BAND, VAL_R, 0, Math.PI);
      ctx.fill();
    }
    // a rail along the foot of the wall, where the posts land
    ctx.fillStyle = darken(base, 0.35);
    ctx.fillRect(0, WALL_BOT - RAIL_H, W, RAIL_H);
    ctx.fillStyle = lighten(base, 0.16);
    ctx.fillRect(0, WALL_BOT - RAIL_H, W, 3);
  }

  // The engine's spots; this scene's gallery is laid out for wide plates.
  // The engine slides a target in from 60 px below its spot, but here that
  // would swing the answer plate down through the row below (the two rows
  // share columns), so a target pops into place with a scale instead.
  _pos(s) {
    const [x, y] = SPOTS[s.lane % SPOTS.length];
    return { x, y, u: Math.min(1, s.age / 0.35) };
  }

  /**
   * The target and its answer card. The engine's own plate is 146 px wide
   * with a 132 px text column, which forces this deck's long answers
   * ("floor hit (-9, 0), wall hit (0, 9)") down to 12 px and breaks them in
   * the middle of a pair. This card is fitted to the answer, so the text stays
   * at 14 px or more and the answer is never broken away from its value.
   *
   * The target is a bullseye mounted on the booth wall and the card hangs on a
   * bracket under it: the two belong together, so the bracket is drawn. The
   * engine's own post ran down to the floor, which here would cross the row
   * below (the two rows share columns).
   */
  _drawTarget(ctx, c, s, pos, a, t) {
    const r = RING_R;
    const { lines, size, w: tw } = this._plateText(ctx, c, s.text);
    const h = PLATE_H;
    // The card hugs its answer: a wide plaque around a short answer reads as
    // an empty banner, and the answer is what the learner is matching.
    const pw = Math.max(132, Math.min(PLATE_W, tw + 30));
    const py = pos.y + r + PLATE_GAP;
    const px = pos.x - pw / 2;
    // the target pops into place rather than sliding up from below
    const u = Math.min(1, s.age / 0.35);
    const sc = 0.72 + 0.28 * outBack(u);
    ctx.save();
    ctx.globalAlpha *= a * Math.min(1, s.age / 0.12);
    ctx.translate(pos.x, pos.y);
    ctx.scale(sc, sc);
    ctx.translate(-pos.x, -pos.y);
    // the rings, with a flat cushion shadow so the target lifts off the wall
    ctx.save();
    ctx.globalAlpha *= 0.3;
    ctx.fillStyle = darken(c.bgDeep, 0.45);
    ctx.beginPath();
    ctx.arc(pos.x + 3, pos.y + 8, r - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // the peg the answer card hangs on, drawn under the target
    ctx.fillStyle = mix(c.stroke, c.label, 0.25);
    ctx.fillRect(pos.x - 4, pos.y + r - 8, 8, PLATE_GAP + 8);
    // The bullseye: a deep red rim, then a pale ring, a red band, a pale ring
    // and a gold centre. The pale ring takes whichever of the ink colour and
    // the surface is lighter, so the target reads as a target in BOTH themes
    // (in the light theme the ink colour is near-black and would turn the
    // whole target into a dark blob).
    const pale = luma(c.label) > luma(c.bgSurface) ? c.label : c.bgSurface;
    const red = mix(c.bgSurface, c.bad, 0.85);
    const gold = mix(c.bgSurface, c.warning, 0.85);
    // The rim, a pale ring, a red band, a pale ring and the gold centre. The
    // radii step down by 5-6 px, so the gold centre is a real disc and not a
    // zero-radius point (which would leave the bullseye without a middle).
    const bands = [
      [darken(red, 0.12), r],
      [pale, r - 6],
      [red, r - 11],
      [pale, r - 16],
      [gold, r - 20],
    ];
    bands.forEach(([col, rad], i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y + (i === 0 ? 4 : 0), rad, 0, Math.PI * 2);
      ctx.fill();
    });
    // the answer card under it
    ctx.save();
    // the card is pinned to the wall, not paint on it: a flat offset shadow
    // behind it, so the answer reads at a glance over the stripes
    ctx.globalAlpha *= 0.28;
    ctx.fillStyle = darken(c.bgDeep, 0.45);
    rr(ctx, px + 4, py + 5, pw, h, 12); ctx.fill();
    ctx.restore();
    ctx.fillStyle = mix(c.bgSurface, c.s5, 0.42);
    rr(ctx, px, py, pw, h, 12); ctx.fill();
    ctx.strokeStyle = mix(c.s5, c.label, 0.35);
    ctx.lineWidth = 2;
    rr(ctx, px, py, pw, h, 12); ctx.stroke();
    ctx.font = font(c, 800, size);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textH = lines.length * size + (lines.length - 1) * PLATE_LEAD;
    lines.forEach((l, i) => ctx.fillText(l, pos.x, py + (h - textH) / 2 + size / 2 + i * (size + PLATE_LEAD)));
    ctx.restore();
    ctx.textAlign = 'left';
    if (a > 0.8 && !s.leaving) {
      this.hit('shot', { x: px, y: pos.y - r, w: pw, h: (py + h) - (pos.y - r) }, s.id);
    }
  }

  /**
   * The answer on its card, in this order:
   *
   * - The whole answer on ONE line, at the largest size from 16 down to 14
   *   where it fits: an equation must not be broken away from its value
   *   ("the line x + y =" / "4" reads as two answers).
   * - Then the split at the comma that is not inside brackets ("floor hit
   *   (-9, 0)" / "wall hit (0, 9)"), so each half of the answer stays whole.
   * - Then the most balanced word break, so a short last word is never left
   *   alone ("A and B cannot" / "both be 0", not "be 0" on its own line).
   */
  _plateText(ctx, c, text) {
    const t = String(text ?? '');
    for (const size of [16, 15, 14]) {
      ctx.font = font(c, 800, size);
      const w = ctx.measureText(t).width;
      if (w <= PLATE_TEXT_W) return { lines: [t], size, w };
    }
    const split = this._splitAtComma(t);
    for (const size of [16, 15, 14]) {
      ctx.font = font(c, 800, size);
      if (split && split.every((l) => ctx.measureText(l).width <= PLATE_TEXT_W)) {
        return { lines: split, size, w: Math.max(...split.map((l) => ctx.measureText(l).width)) };
      }
    }
    for (const size of [16, 15, 14]) {
      ctx.font = font(c, 800, size);
      const two = this._twoLines(ctx, t, PLATE_TEXT_W);
      if (two) {
        return { lines: two, size, w: Math.max(...two.map((l) => ctx.measureText(l).width)) };
      }
    }
    const f = this.fitText(ctx, c, text, PLATE_TEXT_W, 13, 12, 800, false, 2);
    return { lines: f.lines, size: f.size, w: PLATE_TEXT_W };
  }

  /**
   * The most balanced two-line break of an answer that will not fit on one
   * line: the pair of lines whose widths are closest, so a short last word
   * is never left alone ("A and B cannot both" / "be 0" reads worse than
   * "A and B cannot" / "both be 0").
   */
  _twoLines(ctx, text, maxW) {
    const words = String(text ?? '').split(/\s+/).filter(Boolean);
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' ');
      const b = words.slice(i).join(' ');
      const wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
      if (wa > maxW || wb > maxW) continue;
      const score = Math.abs(wa - wb) + (b.length <= 3 ? 80 : 0);
      if (!best || score < best.score) best = { lines: [a, b], score };
    }
    return best ? best.lines : null;
  }

  // The answer in two halves at its first comma that is not inside brackets.
  _splitAtComma(text) {
    let depth = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '(' || ch === '[') depth += 1;
      else if (ch === ')' || ch === ']') depth -= 1;
      else if (ch === ',' && depth === 0) {
        const left = text.slice(0, i).trim();
        const right = text.slice(i + 1).trim();
        if (left && right) return [left, right];
      }
    }
    return null;
  }

  // The engine writes the why card's answer as "prompt = answer", which for
  // an equation prompt ("x - y = -9 = floor hit (-9, 0)") reads as a second
  // equation. The card already says which mix-up it is, so the answer box
  // carries the answer alone.
  //
  // The engine's title is "Not {said}.", where said is the answer the learner
  // tapped. For the short labels that reads fine ("Not slope -2/3."), but for
  // the long ones it is ungrammatical ("Not a is the floor hit, b is the wall
  // hit."). A long tap is named by its first clause instead.
  wrongTry(info) { super.wrongTry(this._answerOnly(info, this._title(info))); }
  slip(info) { super.slip(this._answerOnly(info)); }

  _answerOnly(info, title) {
    const a = info?.item?.answer;
    const out = a ? { ...info, answer: a } : info;
    return title ? { ...out, title } : out;
  }

  // A title that reads as English whatever was tapped.
  _title(info) {
    const said = String(info?.said ?? '').trim();
    if (!said) return '';
    if (said.length <= 26) return `Not ${said}.`;
    const first = said.split(/[,;]/)[0].trim();
    return first.length <= 26 ? `Not ${first}.` : 'Not that one.';
  }
}
