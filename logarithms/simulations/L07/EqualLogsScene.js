/**
 * EqualLogsScene - L07 s05 "Equal logs, equal numbers" (3 beats).
 * Beat 0: log_5(2x+1) = log_5(x+4). One times-5 ruler (data-narr ruler), steps 0..2. The pins "2x+1" (above)
 * and "x+4" (below) slide as x runs 0, 1, 2, 3 (values 1, 3, 5, 7 and 4, 5, 6, 7) and meet at 7, the spot
 * log_5 7 between steps 1 and 2 (meet). Rest state = the meeting, so a still or reduced motion reads it.
 * Lines: 2x+1 = x+4; x = 3; log_5 7 = log_5 7.
 * Beat 1: 2 log_3 x = log_3(x+6). The 2 in front moves up as a power (coef: the lit 2 in the first line and
 * the big move card); lines 1-4 down to x = 3 or x = -2.
 * Beat 2: the move card gives way to a times-3 ruler. At x = -2 the later line (line 1) has log_3 4: 4 lands
 * between steps 1 and 2 (later); the first line has log_3(-2): -2 falls into the no-place box (first).
 * Boxed answer x = 3.
 * Nothing runs (CONTINUOUS false): the slide, the write-ins and the fall are CSS, passed only on the paint
 * that starts the beat. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { tagTop } from 'simulations/base/kit/SimNarration.js';
import { powersRuler, powerMarkerSvg, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, workingLines, equationCard, logRuler, logHtml, insideCheck } from '../shared/LogCast.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const EQ_A = 'log_5({{2x+1}}) = log_5({{x+4}})';
const EQ_B = '[[2]]log_3 {{x}} = log_3({{x+6}})';
const LINES_A = [
  { math: '2x+1 = x+4', why: 'equal logs, equal numbers' },
  { math: 'x = 3', why: 'take x and 1 from both sides' },
  { math: 'log_5 7 = log_5 7', why: 'both sides at x = 3' },
];
const LINES_B = [
  { math: 'log_3 x^2 = log_3(x+6)', why: 'the 2 moves up as a power' },
  { math: 'x^2 = x+6', why: 'equal logs, equal numbers' },
  { math: '(x-3)(x+2) = 0', why: 'factorise' },
  { math: 'x = 3 or x = -2', why: 'each factor equal to 0' },
];
const FINAL = 'x = 3';
const XS = [0, 1, 2, 3];
const L5 = (v) => Math.log(v) / Math.log(5);
const SLIDE_S = 2.6, SLIDE_D = 0.5;

const grp = (id, html, cls = '', style = '') => `<div class="el-grp ${cls}"${id ? ` data-narr="${id}"` : ''}${style ? ` style="${style}"` : ''}>${html}</div>`;

export class EqualLogsScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 800;
  static HEIGHT = 386;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 636;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'First: log base 5 of 2x plus 1 equals log base 5 of x plus 4. On a times-5 ruler with steps 0, 1, 2 reading 1, 5, 25, a pin for 2x plus 1 and a pin for x plus 4 slide as x goes 0, 1, 2, 3 and meet at 7, the spot log base 5 of 7 between 5 and 25; so 2x plus 1 equals x plus 4 and x equals 3. Then: 2 log base 3 of x equals log base 3 of x plus 6. The 2 in front moves up as a power: log base 3 of x squared. Lines: x squared equals x plus 6; x minus 3 times x plus 2 equals 0; x equals 3 or minus 2. On a times-3 ruler, at x equals minus 2 the later line has log base 3 of 4, and 4 lands between steps 1 and 2; the first line has log base 3 of minus 2, and minus 2 falls into the no place box. The answer is x equals 3.';

  css() {
    return POWERS_RULER_CSS + LOG_CAST_CSS + `
.el-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.sv-stage .el-slide { animation: el-slide ${SLIDE_S}s ease-in-out both; animation-delay: ${SLIDE_D}s; }
@keyframes el-slide {
  0%, 10% { translate: var(--d0) 0; }
  25%, 35% { translate: var(--d1) 0; }
  50%, 60% { translate: var(--d2) 0; }
  78%, 100% { translate: 0 0; }
}
.el-x { position: absolute; display: inline-flex; align-items: center; gap: 6px; padding: 2px 12px; border-radius: 999px; white-space: nowrap;
  background: var(--sim-bg-surface); border: 2.5px solid color-mix(in oklab, var(--sim-label) 30%, transparent);
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-label) 18%, transparent);
  font: 700 20px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.el-x i { font-style: italic; }
.el-xv { display: inline-grid; min-width: 0.7em; }
.el-xv > span { grid-area: 1 / 1; opacity: 0; }
.el-xv > span.el-last { opacity: 1; }
.el-xv > span.el-win { animation: el-win var(--w) linear; animation-delay: var(--t); }
.el-xv > span.el-last.el-run { animation: el-late 0.12s linear both; animation-delay: var(--t); }
@keyframes el-win { 0%, 100% { opacity: 1; } }
@keyframes el-late { from { opacity: 0; } to { opacity: 1; } }
.el-meet { position: absolute; transform: translate(-50%, -50%); padding: 3px 14px; border-radius: 12px; white-space: nowrap;
  background: color-mix(in oklab, var(--sim-accent) 18%, var(--sim-bg-surface)); border: 2.5px solid var(--sim-accent);
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-accent) 55%, black);
  font: 700 19px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.el-meet sub, .el-meet sup { font-size: max(17px, 0.72em); }
.el-meet .el-k { font: 800 17px var(--sim-font); color: var(--sim-label-muted); margin-right: 6px; }
.el-lift { position: absolute; transform: translateX(-50%); padding: 12px 26px 16px; border-radius: 18px; white-space: nowrap; text-align: center;
  background: var(--sim-bg-surface); border: 2.5px solid color-mix(in oklab, var(--sim-label) 22%, transparent);
  box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-label) 14%, transparent); }
.el-lift .lc-m { font-size: var(--big); }
.el-lift .el-cap { display: block; margin-top: 6px; font: 700 17px var(--sim-font); color: var(--sim-label-muted); }
.el-lift .el-arrow { margin: 0 0.35em; color: var(--sim-label-muted); }
.sv-stage .el-rise { display: inline-block; animation: el-rise 0.9s cubic-bezier(0.34, 1.3, 0.64, 1) both; animation-delay: 0.5s; }
@keyframes el-rise { from { translate: -2.6em 0.9em; opacity: 0.25; } to { translate: 0 0; opacity: 1; } }
.el-cap2 { position: absolute; white-space: nowrap; font: 800 17px var(--sim-font); color: var(--sim-label-muted); }
.el-cap2 .lc-m { font-size: 18px; margin-left: 4px; }
.el-cap2--mid { transform: translateX(-50%); }
@media (prefers-reduced-motion: reduce) { .sv-stage .el-slide, .sv-stage .el-rise, .el-xv > span { animation: none !important; } }
`;
  }

  _layout(st) {
    const P = st.portrait, W = st.W;
    if (P) {
      const lw = W - 8;
      const size = 19, cardSize = 21;
      const cardH = equationCard(W / 2, 4, EQ_A, { size: cardSize }).height;
      const linesY = 4 + cardH + 12;
      const tallLines = workingLines(0, 0, lw, LINES_B, { size, final: FINAL }).height;
      const regionY = linesY + tallLines + 10;
      const rulerB = regionY + 128;
      const H = rulerB + 92;
      const aEnd = linesY + workingLines(0, 0, lw, LINES_A, { size }).height;
      const rulerA = Math.round(aEnd + 142 + Math.max(0, (H - aEnd - 292) / 2));
      return { P, W, lw, lx: (W - lw) / 2, size, cardSize, linesY, regionY, rulerA, rulerB, H,
        cx: W / 2, rx: 0, rw: W, padA: 30, zoneW: 66, liftY: regionY + 26, capFx: 4, downLift: 96 };
    }
    // Landscape (side panel, height-bound): the working lines in a left column; the first line and the
    // ruler (or the move card) in a right column. The meet chip sits right of the pins.
    const size = 22, cardSize = 24, lx = 10, lw = 306;
    const rx = lx + lw + 16, rw = W - rx - 8, cx = rx + rw / 2;
    const linesY = 8;
    const cardH = equationCard(cx, 4, EQ_A, { size: cardSize }).height;
    const top = 4 + cardH + 6;
    const tallLines = workingLines(0, 0, lw, LINES_B, { size, final: FINAL }).height;
    const H = Math.max(linesY + tallLines + 8, top + 134 + 128);
    const rulerA = H - 128, rulerB = H - 104;
    const liftY = Math.round(top + (H - top - 104) / 2);
    return { P, W, lw, lx, size, cardSize, linesY, regionY: top, rulerA, rulerB, H,
      cx, rx, rw, padA: 64, zoneW: 96, liftY, capFx: rx + 4, downLift: 84 };
  }

  stageHeight(st) { return this._layout(st).H; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    return s === 0 ? this._beat0(L, fresh === 0) : this._beatB(L, s, fresh);
  }

  _beat0(L, anim) {
    const card = equationCard(L.cx, 4, EQ_A, { size: L.cardSize });
    const wl = workingLines(L.lx, L.linesY, L.lw, LINES_A, { size: L.size, fresh: anim ? 0 : null });
    const y = L.rulerA;
    const pr = powersRuler({ rect: { x: L.rx, y: y - 60, w: L.rw, h: 120 }, at: 0.5, base: 5, kMin: 0, kMax: 2, zone: false,
      pad: L.padA, labelSize: L.P ? 18 : 20 });
    const ruler = logRuler(pr, { stepWord: L.P ? null : 'step' });
    const km = L5(7), xm = pr.x(km);
    // a pin and its chip slide together; offsets from the rest spot (x = 3) for x = 0, 1, 2
    const pin = (vals, o) => {
      const m = powerMarkerSvg(pr, 7, { text: logHtml(o.text), math: true, tone: o.tone, lift: o.lift, below: o.below });
      const vars = vals.slice(0, 3).map((v, i) => `--d${i}:${(pr.x(L5(v)) - xm).toFixed(1)}px`).join(';');
      return { svg: `<g class="${anim ? 'el-slide' : ''}" style="${vars}">${m.svg}</g>`, over: grp('', m.over, anim ? 'el-slide' : '', vars) };
    };
    const up = pin(XS.map((x) => 2 * x + 1), { text: '2x+1', tone: 2, lift: 62 });
    const dn = pin(XS.map((x) => x + 4), { text: 'x+4', tone: 5, lift: L.downLift, below: true });
    // x stepper: x = 0, 1, 2, 3 in time with the slide (rest: 3)
    const seg = SLIDE_S / 4;
    const xv = XS.map((x, i) => {
      if (i < 3) return `<span class="${anim ? 'el-win' : ''}" style="--t:${(SLIDE_D + (i === 0 ? -SLIDE_D : seg * i - 0.1)).toFixed(2)}s;--w:${(i === 0 ? SLIDE_D + seg - 0.1 : seg).toFixed(2)}s">${x}</span>`;
      return `<span class="el-last${anim ? ' el-run' : ''}" style="--t:${(SLIDE_D + seg * 3 - 0.1).toFixed(2)}s">${x}</span>`;
    }).join('');
    const stepper = `<div class="el-x" style="left:${pr.x0 - 10}px;top:${y - 132}px"><i>x</i> = <span class="el-xv">${xv}</span></div>`;
    // the meeting: a ring on the track and its chip, after the slide
    const ring = `<circle cx="${xm}" cy="${y}" r="20" class="${anim ? 'sv-pop' : ''}" style="fill:none;stroke:var(--sim-accent);stroke-width:4;--d:${(SLIDE_D + SLIDE_S).toFixed(2)}s"/>`;
    const mx = Math.min(L.W - 92, xm + (L.P ? 92 : 118)), my = y - 44;
    const meet = `<span class="el-meet${anim ? ' lc-pop' : ''}" style="left:${mx}px;top:${my}px;--d:${(SLIDE_D + SLIDE_S).toFixed(2)}s"><span class="el-k">both</span>${logHtml('= 7, log_5 7')}</span>`;
    const svg = `<g data-narr="ruler">${ruler.svg}</g>` + up.svg + dn.svg + `<g data-narr="meet">${ring}</g>`;
    const over = card.over + wl.over + tagTop(ruler.over, 'ruler') + up.over + dn.over + stepper + tagTop(meet, 'meet');
    return { svg, over };
  }

  _beatB(L, s, fresh) {
    const card = equationCard(L.cx, 4, EQ_B, { size: L.cardSize, litNarr: ['coef'], slotNarr: s >= 2 ? ['first'] : null }).over;
    const wl = workingLines(L.lx, L.linesY, L.lw, LINES_B, {
      size: L.size, fresh: fresh === 1 ? 0 : null, final: s >= 2 ? FINAL : null, finalFresh: fresh === 2, narr: s >= 2 ? ['later'] : null,
    });
    let over = card + wl.over;
    let svg = '';
    if (s === 1) {
      const big = L.P ? 30 : 36;
      const lift = `<div class="el-lift" style="left:${L.cx}px;top:${L.liftY}px;--big:${big}px">`
        + `<span class="lc-m">${logHtml('[[2]]log_3 x')}<span class="el-arrow">=</span>${logHtml('log_3 x')}<sup class="sim-sup"><span class="lc-lit${fresh === 1 ? ' el-rise' : ''}">2</span></sup></span>`
        + '<span class="el-cap">the 2 in front moves up as a power</span></div>';
      over += tagTop(lift, 'coef');
    } else {
      const y = L.rulerB, anim = fresh === 2;
      const pr = powersRuler({ rect: { x: L.rx, y: y - 60, w: L.rw, h: 120 }, at: 0.5, base: 3, kMin: 0, kMax: 3,
        zoneW: L.zoneW, labelSize: L.P ? 18 : 20 });
      const ruler = logRuler(pr, { stepWord: null });
      const later = insideCheck(pr, 4, { pop: anim ? 0.35 : undefined });
      const first = insideCheck(pr, -2, { fall: anim, pop: anim ? 0.7 : undefined });
      const xl = pr.x(L5(4) / L5(3));
      const capL = `<span class="el-cap2 el-cap2--mid${anim ? ' lc-pop' : ''}" style="left:${xl}px;top:${y - 124}px;--d:0.35s">later line${'<span class="lc-m">' + logHtml('log_3 4') + '</span>'}</span>`;
      const capF = `<span class="el-cap2${anim ? ' lc-pop' : ''}" style="left:${L.capFx}px;top:${y - 70}px;--d:0.7s">first line${'<span class="lc-m">' + logHtml('log_3(-2)') + '</span>'}</span>`;
      svg += ruler.svg + `<g data-narr="later">${later.svg}</g><g data-narr="first">${first.svg}</g>`;
      over += ruler.over + tagTop(later.over + capL, 'later') + tagTop(first.over + capF, 'first');
    }
    return { svg, over };
  }
}
