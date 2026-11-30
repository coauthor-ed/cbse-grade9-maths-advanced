/**
 * PowerStepsScene - the power rule as repeated steps (blk-l06-s01 predict setup, blk-l06-s02 explain, 3 beats).
 * Setup (this.hostRole === 'setup'): FOUR SEPARATE short times-2 rulers (steps 0..3: 1, 2, 4, 8), stacked, each
 *   with 8 lit and the chip "8 at step 3"; the card 8^4 = 8 x 8 x 8 x 8. Not joined: no total, no step 12, no 4096.
 * Beat 0: one long times-2 ruler, steps 0..12, labels only at 1, 8, 64, 512, 4096 (steps 0, 3, 6, 9, 12). The first
 *   3-step move from 1 to 8 lights (hop1), then four of them, x8 each, reach 4096 at step 12, under the brace
 *   "4 x 3 = 12 steps"; the card 8^4 = 8 x 8 x 8 x 8 and the chip log_2 8^4 = 12 (hops).
 * Beat 1: the ruler dims; the book's proof in four numbered lines (proof) and the rule card
 *   log_a M^k = k log_a M, "the exponent comes down" (rule).
 * Beat 2: the worked example log_2(16 sqrt2), four lines (w1..w4); on the ruler 16 sqrt2 = 2^(9/2) at step 4.5 (w4).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, powerMarkerSvg, hopSvg, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { tagFirst, tagTop } from 'simulations/base/kit/SimNarration.js';
import { LOG_CAST_CSS, workingLines, equationCard, logRuler, logHtml } from '../shared/LogCast.js';

const HOP1 = 'hop1';   // the first 3-step move; it is one of the four (hops) too
const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const TIMES = '\u00d7';
const SQRT = '\u221a';
const PROOF = [
  { math: 'x = log_a M^k', why: 'name the first log x' },
  { math: 'y = log_a M', why: 'name the second log y' },
  { math: 'a^x = M^k and a^y = M', why: 'log form to power form' },
  { math: 'a^x = (a^y)^k = a^{ky}, so x = ky', why: 'write M as a power of a' },
];
const EXAMPLE = [
  { math: `16${SQRT}2 = 2^4 * 2^{1/2}`, why: 'write both as powers of 2' },
  { math: '= 2^{9/2}', why: 'add the powers' },
  { math: 'log_2 2^{9/2} = (9/2) log_2 2', why: 'power rule' },
  { math: '= 9/2', why: 'the log of the base is 1' },
];

const SCENE_CSS = `
.ps-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.sv-stage .sv-chip.sv-chip--sm { font-size: 18px; }
.sv-stage .ps-big { font-size: 24px; padding: 4px 16px; }
.sv-stage .ps-set { font-size: var(--ps-chip, 22px); }
.ps-cap { position: absolute; transform: translate(-100%, -50%); font: 800 var(--ps-cap, 18px) var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.ps-dim { opacity: 0.32; }
.ps-card { position: absolute; transform: translateX(-50%); padding: 8px 20px 12px; border-radius: 16px; background: var(--sim-bg-surface); text-align: center;
  border: 2.5px solid var(--sim-accent); box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-accent) 45%, transparent); color: var(--sim-label); }
.ps-kick { display: block; font: 800 17px var(--sim-font); letter-spacing: 0.06em; text-transform: uppercase; color: var(--sim-label-muted); margin-bottom: 2px; }
.ps-eq { font: 600 var(--ps-size, 26px) var(--sim-font-display, var(--sim-font)); white-space: nowrap; }
.ps-eq sub { font-size: max(17px, 0.62em); line-height: 0; vertical-align: -0.32em; }
.ps-eq sup { font-size: max(17px, 0.66em); line-height: 0; vertical-align: 0.5em; }
.ps-eq i { font-style: italic; }
.ps-say { display: block; margin-top: 4px; font: 700 18px var(--sim-font); color: var(--sim-label-muted); }
.sv-stage .ps-in { animation: ps-in 0.45s ease both; animation-delay: var(--d, 0s); }
@keyframes ps-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .sv-stage .ps-in { animation: none; } }
`;

export class PowerStepsScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP, 1: [[{ idx: 0, dwellMs: null }]] };
  static WIDTH = 860;
  static HEIGHT = 400;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 540;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  // Answer-free: the predict setup shares this label.
  static ARIA_LABEL = 'Times-2 rulers, where 8 sits at step 3, and the power 8 to the 4, which is 8 times 8 times 8 times 8. '
    + 'In the explanation, one long times-2 ruler counts the steps of the four 8s, then the proof of the power rule, log base a of M to the k equals k log base a of M, and the worked example log base 2 of 16 root 2.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  get _setupMount() { return this.hostRole === 'setup'; }

  stageHeight(st) {
    if (this._setupMount) return st.portrait ? 500 : 284;
    return st.portrait ? 540 : 400;
  }

  paint(st) {
    if (this._setupMount) return this._setup(st);
    const P = st.portrait, W = st.W, s = this.stepIndex, fresh = this.arrivalStep();
    const L = P ? { P, W, rY: 470, ls: 20, lift: 56, lift1: 96, braceY: 312, cardSize: 22, resY: 212, resX: W / 2, lineSize: 19, lw: W - 8, ruleY: 248 }
      : { P, W, rY: 312, ls: 24, lift: 60, lift1: 60, braceY: 176, cardSize: 26, resY: 42, resX: W - 170, lineSize: 22, lw: 700, ruleY: 184 };
    const pr = powersRuler({ rect: { x: 10, y: L.rY - 60, w: W - 20, h: 120 }, at: 0.5, base: 2, kMin: 0, kMax: 12, zone: false, labelSize: L.ls });
    // Labels only at the multiples of 3 (1, 8, 64, 512, 4096), written without grouping, as the slide does.
    pr.ticks = pr.ticks.map((t) => ({ ...t, label: t.v % 3 === 0 ? String(2 ** t.v) : null }));
    const ruler = logRuler(pr, { lit: s === 0 ? [3, 12] : [], narr: s === 0 ? { steps: { 3: `${HOP1} hops`, 12: 'hops' } } : undefined });
    const rulerSvg = s === 1 ? `<g class="ps-dim">${ruler.svg}</g>` : ruler.svg;
    const rulerOver = s === 1 ? `<div class="ps-grp ps-dim">${ruler.over}</div>` : ruler.over;
    if (s === 0) return this._hops(L, pr, rulerSvg, rulerOver, fresh === 0);
    if (s === 1) return this._proof(L, rulerSvg, rulerOver, fresh === 1);
    return this._example(L, pr, rulerSvg, rulerOver, fresh === 2);
  }

  _hops(L, pr, svg, over, anim) {
    const D = (d, h) => (anim ? `<div class="ps-grp ps-in" style="--d:${d}s">${h}</div>` : h);
    const Ds = (d, h) => (anim ? `<g class="ps-in" style="--d:${d}s">${h}</g>` : h);
    // Four moves of 3 steps (x8 each); the first one is hop1 as well.
    for (let i = 0; i < 4; i++) {
      const id = i === 0 ? `${HOP1} hops` : 'hops', d = i === 0 ? 0.2 : 1.0 + 0.35 * i;
      const h = hopSvg(pr, 3 * i, 3 * i + 3, { tone: i === 0 ? 'accent' : 2, lift: i === 0 ? L.lift1 : L.lift, text: i === 0 ? `${TIMES}8: 3 steps` : `${TIMES}8` });
      svg += Ds(d, `<g data-narr="${id}">${h.svg}</g>`);
      over += D(d, tagFirst(h.over, id));
    }
    // The brace over all four: 4 x 3 = 12 steps.
    const xa = pr.x(0), xb = pr.x(12), by = L.braceY;
    svg += Ds(2.4, `<path data-narr="hops" d="M${xa} ${by + 14}Q${xa} ${by} ${xa + 14} ${by}L${xb - 14} ${by}Q${xb} ${by} ${xb} ${by + 14}" style="fill:none;stroke:var(--sim-series-2);stroke-width:4;stroke-linecap:round"/>`);
    over += D(2.4, tagFirst(chip(`4 ${TIMES} 3 = 12 steps`, (xa + xb) / 2, by - 2, { tone: 2, cls: 'ps-big' }), 'hops'));
    // The power and its step.
    const card = equationCard(L.P ? L.W / 2 : 190, L.P ? 104 : 8, '8^4 = 8 * 8 * 8 * 8', { size: L.cardSize, kicker: null, args: false, narr: 'hops' });
    over += D(0.9, card.over);
    over += D(2.9, tagFirst(chip(logHtml('log_2 8^4 = 12'), L.resX, L.P ? L.resY : L.resY + 8, { tone: 'accent', math: true, cls: 'ps-big' }), 'hops'));
    return { svg, over };
  }

  _proof(L, svg, over, anim) {
    const lx = (L.W - L.lw) / 2;
    const wl = workingLines(lx, 8, L.lw, PROOF, { size: L.lineSize, narr: PROOF.map(() => 'proof'), fresh: anim ? 0 : null });
    over += wl.over;
    const y = Math.max(L.ruleY, 8 + wl.height + 10);
    over += `<div data-narr="rule" class="ps-card${anim ? ' lc-in' : ''}" style="left:${L.W / 2}px;top:${y}px;--ps-size:${L.cardSize}px;--d:1.7s">`
      + `<span class="ps-kick">power rule</span><span class="ps-eq">${logHtml('log_a M^k = k log_a M')}</span>`
      + '<span class="ps-say">the exponent comes down</span></div>';
    return { svg, over };
  }

  _example(L, pr, svg, over, anim) {
    const lx = (L.W - L.lw) / 2;
    const wl = workingLines(lx, 8, L.lw, EXAMPLE, { size: L.lineSize, narr: ['w1', 'w2', 'w3', 'w4'], fresh: anim ? 0 : null });
    over += wl.over;
    // 16 sqrt2 = 2^(9/2) sits at step 4.5, between 8 and 64.
    const m = powerMarkerSvg(pr, 16 * Math.SQRT2, { text: logHtml(`16${SQRT}2 = 2^{9/2}`), math: true, tone: 'accent', lift: L.P ? 70 : 64, pop: anim ? 1.6 : undefined });
    svg += tagTop(m.svg, 'w4');
    over += tagTop(m.over, 'w4');
    return { svg, over };
  }

  _setup(st) {
    const P = st.portrait, W = st.W;
    // The poe-predict host scales the frame by width (about 0.8 at 1280x720): text grows with W / 680.
    const k = P ? 1 : W / 680, ls = Math.round((P ? 20 : 19) * k), chipPx = Math.round((P ? 18 : 17.5) * k);
    let svg = '', over = '';
    const card = equationCard(P ? W / 2 : 150, P ? 8 : 104, '8^4 = 8 * 8 * 8 * 8', { size: Math.round((P ? 26 : 24) * k), kicker: null, args: false });
    over += card.over;
    for (let i = 0; i < 4; i++) {
      const y = P ? 146 + i * 100 : 30 + i * 68;
      const rect = P ? { x: 0, y: y - 60, w: W - 4, h: 120 } : { x: 340, y: y - 60, w: 340, h: 120 };
      const pr = powersRuler({ rect, at: 0.5, base: 2, kMin: 0, kMax: 3, zone: false, labelSize: ls, steps: false });
      const r = logRuler(pr, { lit: [3] });
      svg += r.svg;
      over += r.over;
      const cx = P ? pr.x(3) - 70 : pr.x1 + 104, cy = P ? y - 30 : y + 4;
      over += chip('8 at step 3', cx, cy, { tone: 'accent', cls: 'ps-set' }).replace('style="', `style="--ps-chip:${chipPx}px;`);
    }
    return { svg, over };
  }
}
