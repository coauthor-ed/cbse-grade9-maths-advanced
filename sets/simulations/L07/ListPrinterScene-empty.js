/**
 * ListPrinterScene-empty - blk-l07-s05, "The Job That Printed Nothing" (courses/sets, L07).
 * One small idea per beat, each a picture of "nothing":
 *   b0 the blank paper of Job 3, and the two ways to write the empty set.
 *   b1 the canteen's two rings apart: the overlap has no place to be, A n B = empty.
 *   b2 two boxes: even primes holds the 2; composites with at most 2 factors holds nothing.
 *   b3 two boxes: {0} holds a 0 and counts 1; the empty set holds nothing and counts 0.
 * Tap a box in b2 or b3 to look in it: the other dims.
 */
import { SvgScene, chip, fill, stroke, tone, cushionRect } from 'simulations/base/kit/SimSvg.js';
import { vennSpec, vennSvg, VENN_CSS } from 'simulations/base/kit/SimVenn.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const EMPTY = '\u2205', CAP = '\u2229';
const HEADS = ['Job 3: nothing printed', 'Veg and chicken: no overlap', 'One looks empty, one is', `${EMPTY} is not {0}`];
const BOXES = {
  2: [
    { id: 'a', name: 'even primes', set: '{2}', items: ['2'], n: 1, tone: 3 },
    { id: 'b', name: 'composite, at most 2 factors', set: EMPTY, items: [], n: 0, tone: 5 },
  ],
  3: [
    { id: 'a', name: 'a box holding 0', set: '{0}', items: ['0'], n: 1, tone: 3 },
    { id: 'b', name: 'an empty box', set: EMPTY, items: [], n: 0, tone: 5 },
  ],
};

const CSS = VENN_CSS + `
.le-m { font-family: 'Sim Math', var(--sim-font-display, var(--sim-font)); }
.le-big { position: absolute; transform: translate(-50%, -50%); white-space: nowrap; font: 700 var(--le-s, 40px)/1.1 'Sim Math', var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.le-word { position: absolute; transform: translate(-50%, -50%); text-align: center; font: 700 var(--sim-text-md)/1.15 var(--sim-font); color: var(--sim-label); width: var(--le-w, 150px); }
.le-pop { animation: sv-pop 0.42s var(--look-spring) both; }
.le-hit { position: absolute; background: none; border: 0; padding: 0; cursor: pointer; pointer-events: auto; border-radius: var(--sim-radius-lg); }
.le-hit:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
`;

export class ListPrinterSceneEmpty extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 430;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 560;
  static BEAT_STEP_MAP = [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'Pictures of nothing: a blank sheet, two rings with no overlap, and pairs of boxes, one holding a member and one holding nothing.';
  static CONTROLS = [];

  css() { return PHONE_TARGETS + CSS; }
  stageHeight(st) { return st.portrait ? 400 : 330; }

  enter() { this._seen = null; }

  async setup() {
    this._seen = null;
    await super.setup();
    this._leClick = (e) => {
      const b = e.target?.closest?.('[data-box]');
      if (!b) return;
      const id = b.getAttribute('data-box');
      this._seen = this._seen === id ? null : id;
      this.repaint();
    };
    this.root.addEventListener('click', this._leClick);
  }

  destroy() { this.root?.removeEventListener?.('click', this._leClick); super.destroy(); }

  paint(st) {
    const s = this.stepIndex ?? 0;
    const head = chip(HEADS[s], 0, 0, { tone: 'plain', size: 'big', static: true, cls: 'le-m' });
    if (s === 0) return { head, ...this.blank(st) };
    if (s === 1) return { head, ...this.rings(st) };
    return { head, ...this.boxes(st, BOXES[s]) };
  }

  blank(st) {
    const W = st.W, cx = W / 2, pw = Math.min(300, W * 0.72), px = cx - pw / 2;
    let svg = `<rect x="${px + 16}" y="96" width="${pw - 32}" height="${st.H - 116}" rx="10" ${fill('var(--sim-bg-surface)')} ${''}/>`;
    svg += `<rect x="${px + 16}" y="96" width="${pw - 32}" height="${st.H - 116}" rx="10" ${stroke('var(--sim-stroke)', 2.5)}/>`;
    svg += cushionRect(px, 16, pw, 84, 16, 'var(--sim-bg-cell)', { lift: 5, gloss: false });
    svg += `<rect x="${px}" y="16" width="${pw}" height="84" rx="16" ${stroke('var(--sim-stroke)', 3)}/>`;
    const over = `<span class="le-word" style="left:${px + 80}px;top:58px;--le-w:130px;color:var(--sim-label-muted)">members printed</span>`
      + `<span class="le-big" style="left:${px + pw - 44}px;top:56px;--le-s:52px">0</span>`
      + `<span class="le-big le-pop" style="left:${cx - 62}px;top:${(st.H + 96) / 2}px;--le-s:64px">${EMPTY}</span>`
      + `<span class="le-big le-pop" style="left:${cx}px;top:${(st.H + 96) / 2}px;--le-s:26px">or</span>`
      + `<span class="le-big le-pop" style="left:${cx + 62}px;top:${(st.H + 96) / 2}px;--le-s:64px">{ }</span>`;
    return { svg, over };
  }

  rings(st) {
    const W = st.W, H = st.H, P = st.portrait;
    const box = { x: 6, y: 6, w: W - 12, h: H - (P ? 84 : 52) };
    const r = Math.min(box.h * 0.36, W * 0.19);
    const cy = box.y + box.h * 0.56, gap = r * 2.5;
    const V = vennSpec({ box: { ...box, rx: 16 }, rings: [
      { id: 'A', label: 'A: veg', cx: W / 2 - gap / 2, cy, r, labelDeg: -90 },
      { id: 'B', label: 'B: chicken', cx: W / 2 + gap / 2, cy, r, labelDeg: -90 },
    ] });
    const v = vennSvg(V, { boxLabel: false, tint: 0.22 });
    const over = v.over
      + chip('0', W / 2, cy, { tone: 'plain' })
      + (P ? `<span class="le-big le-pop" style="left:${W / 2}px;top:${H - 50}px;--le-s:28px">n(A ${CAP} B) = 0</span>`
        + `<span class="le-big le-pop" style="left:${W / 2}px;top:${H - 18}px;--le-s:28px">A ${CAP} B = ${EMPTY}</span>`
        : `<span class="le-big le-pop" style="left:${W / 2}px;top:${H - 22}px;--le-s:28px">n(A ${CAP} B) = 0, so A ${CAP} B = ${EMPTY}</span>`);
    return { svg: v.svg, over };
  }

  boxes(st, list) {
    const W = st.W, H = st.H, gap = 14, bw = (W - gap - 8) / 2, top = 58, bh = H - top - 70;
    let svg = '', over = '';
    list.forEach((b, i) => {
      const x = 4 + i * (bw + gap), cx = x + bw / 2;
      const dim = this._seen && this._seen !== b.id;
      const o = dim ? 'opacity:0.35' : '';
      const c = tone(b.tone);
      svg += `<g style="${o}">`
        + `<rect x="${x}" y="${top}" width="${bw}" height="${bh + 5}" rx="16" ${fill(`color-mix(in oklab, ${c} 62%, black)`)}/>`
        + `<rect x="${x}" y="${top}" width="${bw}" height="${bh}" rx="16" ${fill('var(--sim-bg-surface)')}/>`
        + `<rect x="${x}" y="${top}" width="${bw}" height="${bh}" rx="16" ${stroke(c, this._seen === b.id ? 5 : 3)}/>`
        + `<rect x="${x + 14}" y="${top + 14}" width="${bw - 28}" height="${bh - 28}" rx="10" ${fill(`color-mix(in oklab, ${c} 12%, var(--sim-bg-surface))`)}/></g>`;
      over += `<span class="le-word" style="left:${cx}px;top:24px;--le-w:${bw}px;${o}">${b.name}</span>`;
      if (b.items.length) {
        svg += `<g style="${o}">${cushionRect(cx - 34, top + bh / 2 - 34, 68, 68, 14, c, { lift: 4 })}</g>`;
        over += `<span class="le-big le-pop" style="left:${cx}px;top:${top + bh / 2}px;--le-s:42px;color:var(--sim-ink-on-${b.tone});${o}">${b.items[0]}</span>`;
      } else {
        over += `<span class="le-word" style="left:${cx}px;top:${top + bh / 2}px;--le-w:${bw - 40}px;color:var(--sim-label-muted);${o}">nothing inside</span>`;
      }
      over += `<span class="le-big" style="left:${cx}px;top:${H - 44}px;--le-s:30px;${o}">${b.set}</span>`
        + `<span class="le-big" style="left:${cx}px;top:${H - 14}px;--le-s:20px;${o}">n = ${b.n}</span>`
        + `<button type="button" class="le-hit" data-box="${b.id}" aria-pressed="${this._seen === b.id}" aria-label="Look in the box: ${b.name}" style="left:${x}px;top:${top}px;width:${bw}px;height:${bh}px"></button>`;
    });
    return { svg, over };
  }

  testState() { return { stage: this.stepIndex ?? 0, seen: this._seen }; }
}
