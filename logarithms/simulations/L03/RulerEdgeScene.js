/**
 * RulerEdgeScene - where the ruler stops, and which bases are allowed (blk-l03-s07, 3 beats).
 * Beat 0: the times-2 ruler, steps -3..3 (phone -3..1), with the hatched "no place" box at its left end. Three
 *         arcs, each "divide by 2", go left from 1; 1/2, 1/4, 1/8 light, and the reading 2^-1 = 1/2, 2^-2 = 1/4,
 *         2^-3 = 1/8 sits on top (left-steps). The chips 0 and -4 fall into the box (zone).
 * Beat 1: three short rulers, times-2, times-10 and times-5 (a times-1/2 ruler is left out: the kit ruler needs a
 *         base above 1), steps -1..2 lined up; a band down step 0 and the 1 on each lit, with log_2 1 = 0,
 *         log_10 1 = 0, log_5 1 = 0 (step0).
 * Beat 2: a times-1 ruler: every label reads 1 and every arc is "x 1"; a "5?" chip with no step to land on
 *         (base1); the chip "(-2)^(1/2): not a real number" (negbase).
 * Fractions are inline (1/2), never stacked. Colours are tokens only. ASCII only.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, hopSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, logRuler, insideCheck, logHtml } from '../shared/LogCast.js';
import { tagFirst } from 'simulations/base/kit/SimNarration.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const MINUS = String.fromCharCode(8722);
const DIV = String.fromCharCode(247);
const TIMES = String.fromCharCode(215);
const RULERS = [
  { base: 2, lab: { '-1': '1/2', 0: '1', 1: '2', 2: '4' }, log: 'log_2 1 = 0' },
  { base: 10, lab: { '-1': '0.1', 0: '1', 1: '10', 2: '100' }, log: 'log_10 1 = 0' },
  { base: 5, lab: { '-1': '1/5', 0: '1', 1: '5', 2: '25' }, log: 'log_5 1 = 0' },
];

const SCENE_CSS = `
.sv-stage .sv-chip.sv-chip--sm { font-size: 18px; }
.sv-stage .sv-chip.re-big { font-size: 23px; padding: 4px 16px; }
.re-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.sv-stage .re-in { animation: re-in 0.45s ease both; animation-delay: var(--d, 0s); }
@keyframes re-in { from { opacity: 0; translate: 0 -6px; } to { opacity: 1; translate: 0 0; } }
.re-read { position: absolute; transform: translateX(-50%); display: flex; flex-wrap: wrap; justify-content: center; column-gap: 26px; row-gap: 2px;
  font: 600 25px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap; }
.re-read sup { font-size: max(17px, 0.66em); line-height: 0; vertical-align: 0.55em; }
.re-read sub { font-size: max(17px, 0.66em); line-height: 0; vertical-align: -0.3em; }
.re-read .lc-word { margin: 0 0.06em; }
.re-cap { position: absolute; transform: translateY(-50%); font: 800 19px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.re-cap--r { transform: translate(-100%, -50%); }
.re-log { position: absolute; transform: translateY(-50%); font: 600 24px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap; }
.re-log sub { font-size: max(17px, 0.66em); line-height: 0; vertical-align: -0.3em; }
.re-note { position: absolute; transform: translateX(-50%); font: 800 18px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; text-align: center; }
`;

export class RulerEdgeScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 800;
  static HEIGHT = 380;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 500;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'A times-2 ruler with steps minus 3 to 3. Going left from 1, each step divides by 2: 2 to the minus 1 is one half, 2 to the minus 2 is one quarter, 2 to the minus 3 is one eighth. A hatched box at the left end holds 0 and minus 4: they have no place on the ruler, so their logs are not defined. Then three rulers, times-2, times-10 and times-5, each with 1 at step 0: log of 1 is 0 in every base. Last, a times-1 ruler where every step multiplies by 1, so every label reads 1 and no step reaches 5; and a chip: minus 2 to the power one half is not a real number.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  stageHeight(st) { return st.portrait ? 500 : 380; }

  paint(st) {
    const s = this.stepIndex, fresh = this.arrivalStep(), P = st.portrait, W = st.W;
    if (s === 0) return this._edge(P, W, fresh === 0);
    if (s === 1) return this._stepZero(P, W, fresh === 1);
    return this._baseOne(P, W, fresh === 2);
  }

  /** Beat 0: steps left of 1, and the no-place box. */
  _edge(P, W, anim) {
    const rY = P ? 290 : 246, ls = P ? 21 : 25, kMax = P ? 1 : 3;
    const pr = powersRuler({ rect: { x: 0, y: rY - 60, w: W, h: 120 }, at: 0.5, base: 2, kMin: -3, kMax,
      zoneW: P ? 70 : 128, zoneGap: P ? 26 : 48, pad: P ? 24 : 34, labelSize: ls });
    const pr2 = { ...pr, ticks: pr.ticks.map((t) => ({ ...t, label: t.v < 0 ? '1/' + 2 ** -t.v : String(2 ** t.v) })) };
    const r = logRuler(pr2, { lit: [-1, -2, -3], zoneText: 'no place', zoneSub: '0 and below',
      narr: { zone: 'zone', steps: { '-1': 'left-steps', '-2': 'left-steps', '-3': 'left-steps' } } });
    let svg = r.svg, over = r.over;
    for (let i = 0; i < 3; i++) {
      const h = hopSvg(pr, -i, -i - 1, { tone: 'accent', text: DIV + '2', lift: P ? (i % 2 ? 62 : 32) : 38 });
      const d = (0.3 + 0.45 * i).toFixed(2);
      svg += `<g data-narr="left-steps"${anim ? ` class="re-in" style="--d:${d}s"` : ''}>${h.svg}</g>`;
      const o = tagFirst(h.over, 'left-steps');
      over += anim ? `<div class="re-grp re-in" style="--d:${d}s">${o}</div>` : o;
    }
    const eq = (k, f) => `<span>2<sup>${MINUS}${k}</sup> = ${f}</span>`;
    over += `<div class="re-read${anim ? ' re-in' : ''}" data-narr="left-steps" style="left:${W / 2}px;top:${P ? 76 : 34}px;width:${W - 20}px;--d:1.6s">`
      + `${eq(1, '1/2')}${eq(2, '1/4')}${eq(3, '1/8')}</div>`;
    // 0 and -4 fall into the box.
    for (const [i, v] of [[0, 0], [1, -4]]) {
      const m = insideCheck(pr, v, { slot: i, of: 2, fall: anim, pop: anim ? 2.4 + 0.4 * i : undefined, narr: 'zone' });
      svg += m.svg;
      over += m.over;
    }
    return join({ svg, over });
  }

  /** Beat 1: three rulers, 1 at step 0 on each. */
  _stepZero(P, W, anim) {
    const x0 = P ? 92 : 130, x1 = P ? W - 6 : 600, ys = P ? [128, 218, 308] : [110, 200, 290], ls = P ? 21 : 23;
    let svg = '', over = '';
    let band = null;
    RULERS.forEach((R, i) => {
      const y = ys[i];
      const pr = powersRuler({ rect: { x: x0, y: y - 60, w: x1 - x0, h: 120 }, at: 0.5, base: R.base, kMin: -1, kMax: 2, zone: false, steps: false, pad: 28, labelSize: ls });
      const pr2 = { ...pr, ticks: pr.ticks.map((t) => ({ ...t, label: R.lab[t.v] })) };
      const r = logRuler(pr2, { lit: [0], steps: false, arrows: false, narr: { steps: { 0: 'step0' } } });
      const d = anim ? ` class="re-in" style="--d:${(0.2 + 0.3 * i).toFixed(2)}s"` : '';
      svg += `<g${d}>${r.svg}</g>`;
      over += r.over + `<span class="re-cap re-cap--r" style="left:${x0 - 6}px;top:${y}px">times-${R.base}</span>`;
      if (i === 0) {
        band = pr.x(0);
        // One step row over the top ruler (the three rulers share it).
        for (let k = -1; k <= 2; k++) {
          svg += `<text x="${pr.x(k)}" y="${y - 30}" text-anchor="middle" style="fill:${k === 0 ? 'var(--sim-accent)' : 'var(--sim-label-muted)'};font-size:${k === 0 ? 21 : 18}px;font-weight:800"${k === 0 ? ' data-narr="step0"' : ''}>${k < 0 ? MINUS + -k : k}</text>`;
        }
        over += `<span class="re-cap re-cap--r" style="left:${x0 - 6}px;top:${y - 36}px">step</span>`;
      }
      const lx = P ? null : x1 + 24;
      const lg = `<span class="re-log${anim ? ' re-in' : ''}" data-narr="step0" style="left:${lx ?? 0}px;top:${y}px;--d:${(1.2 + 0.3 * i).toFixed(2)}s">${logHtml(R.log)}</span>`;
      if (!P) over += lg;
    });
    // The band down step 0, behind everything.
    const top = ys[0] - 52, bot = ys[2] + 50;
    svg = `<g data-narr="step0"${anim ? ' class="re-in" style="--d:0.9s"' : ''}><rect x="${band - 30}" y="${top}" width="60" height="${bot - top}" rx="16"`
      + ` style="fill:color-mix(in oklab, var(--sim-accent) 12%, transparent);stroke:color-mix(in oklab, var(--sim-accent) 60%, transparent);stroke-width:2.5;stroke-dasharray:8 6"/></g>` + svg;
    if (P) {
      over += `<div class="re-read${anim ? ' re-in' : ''}" data-narr="step0" style="left:${W / 2}px;top:${ys[2] + 70}px;width:${W - 16}px;font-size:23px;--d:1.2s">`
        + RULERS.map((R) => `<span>${logHtml(R.log)}</span>`).join('') + '</div>';
    }
    return join({ svg, over });
  }

  /** Beat 2: the times-1 ruler, and a negative base. */
  _baseOne(P, W, anim) {
    const rY = P ? 236 : 180, ls = P ? 22 : 25, kMax = P ? 4 : 5;
    const rect = P ? { x: 0, w: W - 70 } : { x: 20, w: W - 170 };
    const pr = powersRuler({ rect: { x: rect.x, y: rY - 60, w: rect.w, h: 120 }, at: 0.5, base: 2, kMin: 0, kMax, zone: false, pad: 30, labelSize: ls });
    const pr2 = { ...pr, ticks: pr.ticks.map((t) => ({ ...t, label: '1' })) };
    const r = logRuler(pr2, { stepWord: P ? null : 'step' });
    let svg = `<g data-narr="base1">${r.svg}`, over = tagFirst(r.over, 'base1');
    let ho = '';
    for (let k = 0; k < kMax; k++) {
      const h = hopSvg(pr, k, k + 1, { tone: 'accent', text: TIMES + '1', lift: P ? (k % 2 ? 60 : 30) : 36 });
      svg += h.svg;
      ho += tagFirst(h.over, 'base1');
    }
    svg += '</g>';
    over += anim ? `<div class="re-grp re-in" style="--d:0.4s">${ho}</div>` : ho;
    over += `<span class="re-cap" data-narr="base1" style="left:${pr.x0 - 12}px;top:${P ? 60 : 44}px">times-1 ruler: every step ${TIMES} 1</span>`;
    // 5 has nowhere to land: past the ruler's end, with no tick under it.
    const fx = P ? W - 36 : W - 72, fy = P ? rY - 170 : rY - 34;
    const five = tagFirst(chip('5 ?', fx, fy, { tone: 'bad', cls: 're-big' }), 'base1');
    over += anim ? `<div class="re-grp re-in" style="--d:1.2s">${five}</div>` : five;
    over += `<span class="re-note${anim ? ' re-in' : ''}" data-narr="base1" style="left:${fx - (P ? 30 : 0)}px;top:${fy + 24}px;--d:1.2s">no step<br>reaches 5</span>`;
    // A negative base.
    const ny = P ? 420 : 318;
    const neg = tagFirst(chip(`${logHtml('(-2)^{1/2}')}: not a real number`, W / 2, ny, { tone: 'bad', math: true, cls: 're-big' }), 'negbase');
    over += anim ? `<div class="re-grp re-in" style="--d:2.0s">${neg}</div>` : neg;
    return join({ svg, over });
  }
}
