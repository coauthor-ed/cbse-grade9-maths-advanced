/**
 * SquashRulerScene-chapter - L07 s08 "One ruler holds the chapter" (2 beats). Rebuilt on the kit powers ruler
 * (the original is kept at scene-polish-modules/logarithms/scratch/orig-SquashRulerScene-chapter.js).
 * Beat 0: one times-10 ruler (data-narr ruler), steps -6..10, labels 10^k. Six numbers from the chapter sit
 * on it by their step: a pH of 6 (0.000001, step -6), a class of 40, 64 teams, a sound 1000 times the faintest
 * (step 3), 10 lakh (step 6), India's 140 crore (between 9 and 10). Each is a dot on the track with a leader to
 * its two-line chip; chips go into lanes above and below the ruler so none overlap at any width (40 and 64
 * sit a few px apart on a phone). No step decimals are printed: the place on the ruler shows it.
 * Beat 1: the chips give way to a quiet summary card (data-narr summary): the chapter in three lines.
 * The ruler and the six dots stay. Nothing runs (CONTINUOUS false): pops and the card's write-in are CSS,
 * passed only on the paint that starts the beat. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { tagTop } from 'simulations/base/kit/SimNarration.js';
import { powersRuler, powersRulerSvg, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { esc } from 'simulations/base/SimUi.js';

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);

/** The six numbers, in the prose's order. top: the small name; num: the number (Indian grouping). */
const ITEMS = [
  { top: 'pH 6', num: '0.000001', v: 1e-6, tone: 5 },
  { top: 'class', num: '40', v: 40, tone: 2 },
  { top: 'teams', num: '64', v: 64, tone: 3 },
  { top: 'sound', num: '1000 times', v: 1000, tone: 6 },
  { top: '10 lakh', num: '10,00,000', v: 1e6, tone: 4 },
  { top: 'India', num: '140 crore', v: 1.4e9, tone: 1 },
];
const SUMMARY = [
  'A logarithm is the number of steps on a times ruler.',
  'Multiplying numbers adds their steps.',
  'Solving a log equation runs the ruler backwards, and every root is checked in the first line.',
];

const CHIP_H = 48, LANE = 60;
const chipW = (it) => Math.round(Math.max(it.top.length * 8.4, it.num.length * 11.2) + 26);

export class SquashRulerSceneChapter extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static WIDTH = 680;
  static HEIGHT = 392;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 532;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'One times-10 ruler from 10 to the minus 6 up to 10 to the 10, steps minus 6 to 10. Six numbers from the chapter sit on it by their step: a pH of 6, 0.000001, at step minus 6; a class of 40 and 64 teams between steps 1 and 2; a sound 1000 times the faintest at step 3; 10 lakh at step 6; India\'s 140 crore people between steps 9 and 10. Then a summary card: a logarithm is the number of steps on a times ruler; multiplying numbers adds their steps; solving a log equation runs the ruler backwards, and every root is checked in the first line.';

  css() {
    return POWERS_RULER_CSS + `
.sq-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.sq-chip { position: absolute; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; justify-content: center;
  height: ${CHIP_H}px; padding: 0 12px; border-radius: 14px; white-space: nowrap; box-sizing: border-box;
  background: color-mix(in oklab, var(--c) 16%, var(--sim-bg-surface)); border: 2.5px solid var(--c);
  box-shadow: 0 3px 0 color-mix(in oklab, var(--c) 55%, black); }
.sq-chip .t { font: 800 17px var(--sim-font); color: var(--sim-label-muted); line-height: 1.2; }
.sq-chip .n { font: 700 19px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); line-height: 1.2; }
.sq-card { position: absolute; transform: translateX(-50%); box-sizing: border-box; padding: 12px 20px 14px; border-radius: 18px;
  background: var(--sim-bg-surface); border: 2.5px solid color-mix(in oklab, var(--sim-label) 22%, transparent);
  box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-label) 14%, transparent); }
.sq-card .k { display: block; margin-bottom: 6px; font: 800 17px var(--sim-font); letter-spacing: 0.06em; text-transform: uppercase; color: var(--sim-label-muted); }
.sq-row { display: grid; grid-template-columns: 30px minmax(0, 1fr); column-gap: 10px; align-items: start; margin-top: 6px; }
.sq-row .i { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 50%;
  background: color-mix(in oklab, var(--sim-label) 10%, transparent); color: var(--sim-label); font: 800 17px var(--sim-font-display, var(--sim-font)); }
.sq-row .x { font: 600 var(--fs) var(--sim-font); color: var(--sim-label); line-height: 1.35; }
.sq-in { animation: sq-in 0.45s cubic-bezier(0.34, 1.4, 0.64, 1) both; animation-delay: var(--d, 0s); }
@keyframes sq-in { from { opacity: 0; translate: 0 -8px; } to { opacity: 1; translate: 0 0; } }
.sq-pop { animation: sq-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both; animation-delay: var(--d, 0s); }
@keyframes sq-pop { from { opacity: 0; scale: 0.5; } to { opacity: 1; scale: 1; } }
@media (prefers-reduced-motion: reduce) { .sq-in, .sq-pop { animation: none; } }
`;
  }

  /** Lanes: above 1, below 1, above 2, below 2, above 3, below 3. A chip takes the first lane where it clears
   * every chip already there and its leader clears the chips in nearer lanes on its side. */
  _place(pr, W) {
    const order = ITEMS.map((it, i) => ({ it, i, x: pr.x(pr.stepOf(it.v)), w: chipW(it) })).sort((a, b) => a.x - b.x);
    const lanes = [[1, 1], [-1, 1], [1, 2], [-1, 2], [1, 3], [-1, 3], [1, 4], [-1, 4]];   // [side: 1 above / -1 below, level]
    const placed = [];
    const clampX = (c, x) => Math.max(c.w / 2 + 6, Math.min(W - c.w / 2 - 6, x));
    for (const c of order) {
      let cx = clampX(c, c.x);
      lane: for (const [side, level] of lanes) for (const off of (level === 1 ? [0, 20, -20] : [0, 40, -40, 80, -80, 120, -120])) {
        cx = clampX(c, c.x + off);
        const clash = placed.some((p) => {
          if (p.side !== side) return false;
          if (p.level === level) return Math.abs(p.cx - cx) < (p.w + c.w) / 2 + 10;
          if (p.level < level) {   // my leader passes p's lane: where is it there?
            const t = p.level / level, lx = c.x + (cx - c.x) * t;
            if (Math.abs(lx - p.cx) < p.w / 2 + 6) return true;
          }
          if (p.level > level) {   // p's leader passes my lane
            const t = level / p.level, lx = p.x + (p.cx - p.x) * t;
            if (Math.abs(lx - cx) < c.w / 2 + 6) return true;
          }
          return false;
        });
        if (!clash) { placed.push({ ...c, cx, side, level }); break lane; }
      }
      if (!placed.some((p) => p.i === c.i)) placed.push({ ...c, cx: clampX(c, c.x), side: 1, level: 1 + Math.max(0, ...placed.filter((p) => p.side > 0).map((p) => p.level)) });
    }
    return placed;
  }

  _ruler(W, y, P) {
    return powersRuler({ rect: { x: 0, y: y - 60, w: W, h: 120 }, at: 0.5, base: 10, kMin: -6, kMax: 10, labels: 'pow', zone: false,
      pad: P ? 46 : 52, labelSize: P ? 20 : 19 });
  }

  _layout(st) {
    const P = st.portrait, W = st.W;
    const probe = this._place(this._ruler(W, 0, P), W);
    const upN = Math.max(0, ...probe.filter((p) => p.side > 0).map((p) => p.level));
    const dnN = Math.max(0, ...probe.filter((p) => p.side < 0).map((p) => p.level));
    const cardW = Math.min(W - 16, 760), fs = P ? 17 : 19;
    const perLine = Math.max(10, Math.floor((cardW - 80) / (fs * 0.5)));
    const cardRows = SUMMARY.reduce((n, t) => n + Math.ceil(t.length / perLine), 0);
    const cardH = 46 + cardRows * Math.round(fs * 1.35) + SUMMARY.length * 6 + 14;
    const above = Math.max(upN * LANE + 34, cardH + 34);
    const y = 6 + above;
    const below = dnN ? 76 + dnN * LANE + 8 : 84;
    return { P, W, y, cardW, cardH, fs, H: y + below };
  }

  stageHeight(st) { return this._layout(st).H; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep(), y = L.y;
    const pr = this._ruler(L.W, y, L.P);
    const ruler = powersRulerSvg(pr, { stepWord: L.P ? null : 'step' });
    const placed = this._place(pr, L.W);
    let lead = '', dots = '', chips = '';
    const a0 = fresh === 0;
    for (const p of placed) {
      const c = `var(--sim-series-${p.it.tone})`, d = (0.25 + 0.18 * p.i).toFixed(2);
      if (s === 0) {
        const cy = p.side > 0 ? y - 40 - (p.level - 1) * LANE - CHIP_H / 2 + 8 : y + 76 + (p.level - 1) * LANE + CHIP_H / 2;
        const ey = cy + (p.side > 0 ? CHIP_H / 2 : -CHIP_H / 2);
        lead += `<path d="M${p.x.toFixed(1)} ${y}L${p.x.toFixed(1)} ${(y - p.side * 14).toFixed(1)}L${p.cx.toFixed(1)} ${ey.toFixed(1)}" class="${a0 ? 'sv-pop' : ''}" style="fill:none;stroke:${c};stroke-width:3;stroke-linejoin:round;--d:${d}s"/>`;
        chips += `<span class="sq-chip${a0 ? ' sq-pop' : ''}" style="left:${p.cx.toFixed(1)}px;top:${cy.toFixed(1)}px;--c:${c};--d:${d}s"><span class="t">${esc(p.it.top)}</span><span class="n">${esc(p.it.num)}</span></span>`;
      }
      dots += `<circle cx="${p.x.toFixed(1)}" cy="${y}" r="8" class="${a0 ? 'sv-pop' : ''}" style="fill:${c};stroke:var(--sim-bg-deep);stroke-width:3;--d:${d}s"/>`;
    }
    const svg = `<g data-narr="ruler">${ruler.svg}${lead}${dots}</g>`;
    let over = tagTop(ruler.over + chips, 'ruler');
    if (s >= 1) {
      const a1 = fresh === 1;
      const rows = SUMMARY.map((t, i) => `<div class="sq-row${a1 ? ' sq-in' : ''}" style="--d:${(0.15 + 0.3 * i).toFixed(2)}s"><span class="i">${i + 1}</span><span class="x">${esc(t)}</span></div>`).join('');
      over += `<div class="sq-card" data-narr="summary" style="left:${L.W / 2}px;top:${Math.max(4, y - 30 - L.cardH)}px;width:${L.cardW}px;--fs:${L.fs}px"><span class="k">the chapter in three lines</span>${rows}</div>`;
    }
    return { svg, over };
  }
}
