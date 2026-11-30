// FactorialTowerScene-cancel - 8!/5! as two towers; drag the matching 5! tail off BOTH towers.
// The struck chip is the dead end made visible; the product 336 appears only after the release.
import { SvgScene, chip, liveChip, fill } from 'simulations/base/kit/SimSvg.js';
import { MORPH_SVG_CSS, countSvg, termsSvg } from 'simulations/base/kit/SimMorphSvg.js';
import { noteLineHtml } from 'simulations/base/kit/SimLookDom.js';
import { drawTower } from './FactorialTowerKit.js';

const TOP = [8, 7, 6, 5, 4, 3, 2, 1];
const BOT = [5, 4, 3, 2, 1];
const BH = 25, GAP = 3, PITCH = BH + GAP;
const FADE = 0.45, RING = 0.5, COUNT = 1.2;
const DEAD = '8 ÷ 5 = 1.6, then !';
const HINT = 'Drag the 5! tail off both towers';
const LINE_PRE = '8 × 7 × 6 =';
const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);

const CSS = MORPH_SVG_CSS + `
.ft-strike { text-decoration: line-through 3px var(--sim-label-muted); text-decoration-skip-ink: none; }
.ft-dead { opacity: 0.85; }
.ft-hint { animation: ft-pulse 1.6s ease-in-out infinite; }
.ft-note { position: absolute; bottom: 6px; left: 0; right: 0; }
.svs .ft-col { position: absolute; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.svs .ft-col .sv-chip--static { text-align: left; }
@keyframes ft-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
`;

function cardSvg(st) {
  const w = st.W - 4, h = st.H - 14;
  return `<rect x="2" y="9" width="${w}" height="${h}" rx="24" ${fill('color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-deep))')}/>`
    + `<rect x="2" y="2" width="${w}" height="${h}" rx="24" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`;
}

const smooth = (u) => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };

// The kit's cushion paints a bright gloss bar across the top of every block; at
// 19px in a 25px block that bar lands on the digit, so 6 reads as a struck 5 and
// 1 looks crossed out. Drop the gloss: flat faces over one darker cushion shade
// still read as blocks, and the numbers stay crisp in both themes.
const flatBlocks = (svg) => svg.replace(/<rect[^>]*opacity:0\.7"\/>/g, '');

export class FactorialTowerSceneCancel extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = '8 factorial over 5 factorial as two block towers. Drag the matching five-block tail off both towers; eight, seven and six survive, and eight times seven times six is 336.';

  _cancelled = false;
  _ds = { on: false, x: 0, y: 0, x0: 0, y0: 0, moved: false };   // NOT _drag: the SvgScene base owns _drag as its own grab flag
  _g = null;

  css() { return CSS; }
  stageHeight(st) { return st.portrait ? 480 : 440; }

  geo(st) {
    const portrait = !!st.portrait;
    const bw = portrait ? 56 : 84;
    const cx = portrait ? 120 : 200;
    const colX = cx + bw / 2 + (portrait ? 20 : 24);
    const cardX = colX - 14, cardW = Math.max(160, st.W - 16 - cardX);
    return {
      W: st.W, H: this.stageHeight(st), portrait, bw, cx, PITCH,
      topX: cx - bw / 2, topY: 12,
      barY: 12 + 8 * PITCH - GAP + 8,
      botY: 12 + 8 * PITCH - GAP + 22,
      lineY: portrait ? 310 : 322,
      plateY: portrait ? 250 : 262,
      plateH: 104,
      survDY: portrait ? 80 : 108,
      colX, cardX, cardW, colW: cardW - 24, colLeft: cardX + 12,
    };
  }

  enter(step) {
    this._ds = { on: false, x: 0, y: 0, x0: 0, y0: 0, moved: false };
    if (step === 2 && !this._cancelled) this._release();
  }

  _tailBlocks() {
    const g = this._g;
    const top = drawTower(TOP, { x: g.topX, y: g.topY, w: g.bw, bh: BH, gap: GAP, region: 'top-' });
    const bot = drawTower(BOT, { x: g.topX, y: g.botY, w: g.bw, bh: BH, gap: GAP, region: 'bot-' });
    top.svg = flatBlocks(top.svg);
    bot.svg = flatBlocks(bot.svg);
    return { top, bot, tails: top.blocks.filter((b) => b.value <= 5).concat(bot.blocks) };
  }

  _hitTail(p) {
    const { tails } = this._tailBlocks();
    return tails.find((b) => p.x >= b.x - 6 && p.x <= b.x + b.w + 6 && p.y >= b.y - 4 && p.y <= b.y + b.h + 4) || null;
  }

  pointerDown(p) {
    if (this._cancelled || !this._hitTail(p)) return false;
    this._ds = { on: true, x: p.x, y: p.y, x0: p.x, y0: p.y, moved: false };
    return true;
  }

  pointerMove(p) {
    if (!this._ds.on) return false;
    this._ds.x = p.x;
    this._ds.y = p.y;
    if (Math.hypot(p.x - this._ds.x0, p.y - this._ds.y0) > 8) this._ds.moved = true;
    return true;
  }

  pointerUp() {
    if (!this._ds.on) return false;
    const moved = this._ds.moved;
    this._ds = { on: false, x: 0, y: 0, x0: 0, y0: 0, moved: false };
    // The cancel is the drag: the stub forbids a tap doing anything, so a
    // down+up with no travel leaves the towers alone.
    if (moved) this._release();
    return true;
  }

  _release() {
    if (this._cancelled) return;
    this._cancelled = true;
    this.repaint();
    this.play(FADE + 0.25 + COUNT);
    this.after(FADE + 0.2 + COUNT, () => this.celebrate());
  }

  paint(st) {
    const g = this._g = this.geo(st);
    const head = chip('8! over 5!', 0, 0, { tone: 'plain', static: true });
    const items = [chip(DEAD, 0, 0, { tone: 'plain', cls: 'ft-strike ft-dead', size: 'big', static: true })];
    if (!this._cancelled) items.push(chip(HINT, 0, 0, { tone: 2, cls: 'ft-hint', static: true }));
    const cardH = g.portrait ? (this._cancelled ? 100 : 170) : (this._cancelled ? 84 : 122);
    this._cardH = cardH;
    const side = `<rect x="${g.cardX.toFixed(1)}" y="4" width="${g.cardW.toFixed(1)}" height="${cardH}" rx="18" ${fill('var(--sim-surface-raised)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`;
    const over = `<div class="ft-col" style="left:${g.colLeft.toFixed(1)}px;top:18px;width:${g.colW.toFixed(1)}px">${items.join('')}</div>`
      + noteLineHtml([{ text: 'The struck chip is the dead end, never a result.' }]).replace('sl-note-line', 'sl-note-line ft-note');
    return { svg: cardSvg(st) + side, over, head };
  }

  animate(st, t) {
    const g = this._g;
    const live = this.live;
    const playing = this.isPlaying();
    const { top, bot, tails } = this._tailBlocks();
    const fadeU = playing ? smooth(t / FADE) : 1;
    const tailAlpha = this._cancelled ? (playing ? 1 - fadeU : 0) : 1;
    const tailY = this._cancelled && playing ? (6 * fadeU).toFixed(1) : '0';
    // Once the fade has run out the tails are gone for good: their blocks leave the
    // DOM, so nothing of the cancelled tower can sit under the result plate.
    const tailGone = this._cancelled && fadeU >= 1;

    // Top tower: survivors in place; the 5..1 tail fades away with the whole bottom tower.
    // Once the tail is gone the survivors pop up and settle in the middle of the panel,
    // so the result line has room to land under them.
    const popU = this._cancelled ? (playing ? Math.max(0, Math.min(1, (t - FADE) / RING)) : 1) : 0;
    const sScale = this._cancelled ? 1 + 0.5 * popU : 1;
    const survShift = this._cancelled ? g.survDY * popU : 0;
    // The product line is measured first: the survivors settle directly over the
    // factors they multiply, so the picture reads 8, 7, 6 -> 8 x 7 x 6 = 336.
    let lineX = 0, wPre = 0, facCx = g.cx;
    if (this._cancelled) {
      wPre = live.measure(LINE_PRE + ' ', { size: 32 }).w;
      lineX = Math.round(g.W / 2 - (wPre + 74) / 2);
      facCx = lineX + live.measure('8 × 7 × 6', { size: 32 }).w / 2;
    }
    const sdx = this._cancelled ? (facCx - g.cx) * popU : 0;
    const pivX = g.cx, pivY = g.topY;
    const tf = `translate(${sdx.toFixed(1)} ${survShift.toFixed(1)}) translate(${pivX} ${pivY}) scale(${sScale.toFixed(3)}) translate(${-pivX} ${-pivY})`;
    live.shape('surv', 'g', { html: `<g transform="${tf}">${top.svg.slice(0, top.svg.lastIndexOf('<g data-region="top-blk-5'))}</g>` });
    live.shape('topTail', 'g', { html: tailGone ? '' : `<g opacity="${tailAlpha.toFixed(3)}" transform="translate(0 ${tailY})">${top.svg.slice(top.svg.lastIndexOf('<g data-region="top-blk-5'))}</g>` });
    live.shape('bot', 'g', { html: tailGone ? '' : `<g opacity="${tailAlpha.toFixed(3)}" transform="translate(0 ${tailY})">${bot.svg}</g>` });

    // Survivors ring once when the tails are released.
    const ringU = playing && this._cancelled ? 1 - popU : 0;
    if (ringU > 0) {
      const rings = top.blocks.slice(0, 3).map((b) => `<rect x="${b.x - 3}" y="${b.y - 3}" width="${b.w + 6}" height="${b.h + 6}" rx="10" style="fill:none;stroke:var(--sim-accent);stroke-width:3;opacity:${(ringU * 0.9).toFixed(3)}"/>`).join('');
      live.shape('rings', 'g', { html: `<g transform="${tf}">${rings}</g>` });
    }

    // Fraction bar (with its 5! label) lives and dies with the bottom tower.
    const bar = `<rect x="${g.topX - 14}" y="${g.barY}" width="${g.bw + 28}" height="5" rx="2.5" ${fill('var(--sim-label)', 'opacity:' + tailAlpha.toFixed(3))}/>`
      + `<text x="${g.topX - 20}" y="${g.barY - 10}" text-anchor="end" style="fill:var(--sim-label);font:700 20px var(--sim-font);opacity:${tailAlpha.toFixed(3)}">8!</text>`
      + `<text x="${g.topX - 20}" y="${g.barY + 24}" text-anchor="end" style="fill:var(--sim-label);font:700 20px var(--sim-font);opacity:${tailAlpha.toFixed(3)}">5!</text>`;
    live.shape('bar', 'g', { html: tailGone ? '' : bar });

    // Drag glow on the matching tails of both towers; a soft resting highlight on beat 1.
    if (this._ds.on || (this.stepIndex === 1 && !this._cancelled)) {
      const a = this._ds.on ? 0.22 : 0.1;
      const glow = tails.map((b, i) => `<rect x="${b.x - 3}" y="${b.y - 3}" width="${b.w + 6}" height="${b.h + 6}" rx="10" style="fill:color-mix(in oklab, var(--sim-accent) ${(a * 100).toFixed(0)}%, transparent);stroke:var(--sim-accent);stroke-width:${this._ds.on ? 2.5 : 1.5};opacity:${this._ds.on ? 1 : 0.6}"/>`).join('');
      live.shape('glow', 'g', { html: glow });
      if (this._ds.on) {
        const label = 'the matching 5! tail';
        const mw = live.measure(label, { size: 16 }).w + 26;
        const half = mw / 2;
        let cx = this._ds.x;
        let cy = this._ds.y - 30;
        // The label must never cover the blocks it names: if it would land on the
        // tower column it is parked beside the tower instead.
        const overTower = cx + half > g.topX - 6 && cx - half < g.topX + g.bw + 6
          && cy + 14 > g.topY - 6 && cy - 14 < g.botY + BH + 6;
        if (overTower) cx = g.topX + g.bw + 18 + half;
        // ... and never over the side card.
        const cardBottom = 4 + (this._cardH || 0);
        if (cx + half > g.cardX && cx - half < g.cardX + g.cardW && cy - 14 < cardBottom) cy = cardBottom + 30;
        cx = Math.max(half, Math.min(g.W - half, cx));
        cy = Math.max(20, Math.min(g.H - 20, cy));
        liveChip(live, 'dch', label, cx, cy, { tone: 2 });
      }
    } else {
      live.shape('glow', 'g', { html: '' });
    }

    // The product line, only once the tails are gone: 8 x 7 x 6 = (count) 336.
    // It waits for the fade to end, so the plate never covers the towers while
    // they are still vanishing - the learner sees both tails go first.
    if (this._cancelled && tailGone) {
      const tt = playing ? Math.max(0, t - FADE) : COUNT;
      const plate = `<rect x="30" y="${g.plateY}" width="${g.W - 60}" height="${g.plateH}" rx="22" ${fill('var(--sim-surface-raised)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`;
      live.shape('plate', 'g', { html: plate });
      termsSvg(live, 'pre', [LINE_PRE], lineX, g.lineY, { size: 32, align: 'left', alpha: 1, label: '8 times 7 times 6 equals' });
      const v = countSvg(live, 'prod', 0, 336, tt, COUNT, lineX + wPre, g.lineY, { size: 38, align: 'left' });
      // The number is hidden while it still reads 0, so no wrong value is ever on screen.
      const pe = live.get('prod');
      if (pe) live.css(pe, { opacity: v >= 1 ? '1' : '0' });
    }
  }

  testState() {
    const g = this._g || this.geo({ W: 680, portrait: false });
    return {
      stage: this.stepIndex,
      cancelled: this._cancelled,
      dragging: this._ds.on,
      top: (this._cancelled ? [8, 7, 6] : TOP).join('-'),
      bottom: this._cancelled ? '' : BOT.join('-'),
      line: this._cancelled ? '8 × 7 × 6 = 336' : '',
      tail: { x: g.topX + g.bw / 2, y: g.topY + 4 * PITCH },
      free: { x: 40, y: g.topY + 2 * PITCH },
    };
  }
}
