/**
 * StepsAddScene - blk-l03-s10 (2 beats): the steps add while the numbers multiply, on the times-2 ruler 0 .. 7.
 * Beat 0: 4 sits at step 2 (n4: its label lit and a "2 steps" bracket from 1), 32 sits at step 5 (n32: label lit,
 *         a "5 steps" bracket from 1), and their product 128 sits at step 7 (n128: label lit, chip "4 x 32 = 128").
 *         Over the ruler two joined runs of x2 hops, 2 then 5 more, land on 128, with the chip "2 + 5 = 7" (sum).
 *         The landing label is the PRODUCT (128), never the sum of the numbers.
 * Beat 1: the same picture (no cue).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, hopSvg, spanSvg, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, logRuler } from '../shared/LogCast.js';
import { tagFirst } from 'simulations/base/kit/SimNarration.js';

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);
const TIMES = String.fromCharCode(215);
const RUN_A = 2, RUN_B = 5;   // tones: run A series-2 (the 4), run B series-3 (the 32)

const SCENE_CSS = `
.sv-stage .sv-chip.sv-chip--sm { font-size: 18px; }
.sv-stage .sa-big { font-size: 26px; }
.sa-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.sv-stage .sa-in { animation: sa-in 0.45s ease both; animation-delay: var(--d, 0s); }
@keyframes sa-in { from { opacity: 0; } to { opacity: 1; } }
.sa-cap { position: absolute; transform: translate(-100%, -50%); font: 800 18px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { .sv-stage .sa-in { animation: none; } }
`;

export class StepsAddScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static WIDTH = 800;
  static HEIGHT = 372;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 490;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'The times-2 ruler with steps 0 to 7 above the numbers 1, 2, 4, 8, 16, 32, 64 and 128. 4 sits at step 2 and 32 sits at step 5. '
    + 'Over the ruler, 2 hops of times 2 and then 5 more hops join and land on step 7, where the product 4 times 32 equals 128 sits. The chip reads 2 plus 5 equals 7: the steps add while the numbers multiply.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  stageHeight(st) { return st.portrait ? 490 : 372; }

  testState() { return { stage: this.stepIndex, lit: [4, 32, 128], steps: [2, 5, 7], sum: '2 + 5 = 7', product: 128 }; }

  _layout(st) {
    const P = st.portrait;
    if (!P) return { P, W: st.W, rY: 210, ls: 24, pad: 70, sumY: 88, lift: 22, dA: 64, dB: 106, prodX: st.W - 96, prodY: 290 };
    return { P, W: st.W, rY: 222, ls: 19, pad: 16, sumY: 118, lift: 18, dA: 64, dB: 122, prodX: st.W - 92, prodY: 430 };
  }

  paint(st) {
    const L = this._layout(st), fresh = this.arrivalStep();
    const anim = fresh === 0;
    const pr = powersRuler({ rect: { x: L.P ? 44 : 0, y: L.rY - 60, w: L.P ? L.W - 54 : L.W, h: 120 }, at: 0.5, base: 2, kMin: 0, kMax: 7, zone: false, pad: L.pad, labelSize: L.ls });
    const ruler = logRuler(pr, { steps: 'above', lit: [2, 5, 7], narr: { steps: { 2: 'n4', 5: 'n32', 7: 'n128' } } });
    const D = { n4: 0.3, n32: 0.9, n128: 1.5, sum: 2.1 };
    const wrapSvg = (svg, d) => (anim ? `<g class="sa-in" style="--d:${d}s">${svg}</g>` : svg);
    const wrapOver = (html, d) => (anim ? `<div class="sa-grp sa-in" style="--d:${d}s">${html}</div>` : html);
    let svg = ruler.svg, over = ruler.over;

    // Under the ruler: the steps of 4 and of 32, each counted from 1.
    const nl = { x: pr.x, y: pr.y + L.ls * 0.9 };
    const s4 = spanSvg(nl, 0, 2, { text: '4: 2 steps', tone: RUN_A, drop: L.dA });
    const s32 = spanSvg(nl, 0, 5, { text: '32: 5 steps', tone: RUN_B, drop: L.dB });
    svg += wrapSvg(`<g data-narr="n4">${s4.svg}</g>`, D.n4) + wrapSvg(`<g data-narr="n32">${s32.svg}</g>`, D.n32);
    over += wrapOver(tagFirst(s4.over, 'n4'), D.n4) + wrapOver(tagFirst(s32.over, 'n32'), D.n32);

    // The product at step 7 (the landing label is the product, never a sum of the numbers).
    const prod = chip(`4 ${TIMES} 32 = 128`, L.prodX, L.prodY, { tone: 'accent', cls: 'sa-big' });
    const lead = `<path data-narr="n128" d="M${pr.x(7)} ${pr.y + L.ls + 30}V${L.prodY - 22}" style="fill:none;stroke:var(--sim-accent);stroke-width:2.5;stroke-dasharray:4 5"/>`;
    svg += wrapSvg(lead, D.n128);
    over += wrapOver(tagFirst(prod, 'n128'), D.n128);

    // Over the ruler: 2 hops then 5 more, joined, landing on step 7; the chip "2 + 5 = 7".
    const hopNl = { x: pr.x, y: pr.y - 50 };
    let hs = '';
    for (let k = 0; k < 7; k++) hs += hopSvg(hopNl, k, k + 1, { tone: k < 2 ? RUN_A : RUN_B, lift: L.lift }).svg;
    const sum = chip('2 + 5 = 7', L.W / 2, L.sumY, { tone: 'accent', cls: 'sa-big' });
    svg += wrapSvg(`<g data-narr="sum">${hs}</g>`, D.sum);
    over += wrapOver(tagFirst(sum, 'sum'), D.sum);
    // Row captions at the left end.
    const cx = pr.x0 - (L.P ? 12 : 22);
    over += `<span class="sa-cap" style="left:${cx}px;top:${pr.y - 37}px">step</span>`;
    return { svg, over };
  }
}
