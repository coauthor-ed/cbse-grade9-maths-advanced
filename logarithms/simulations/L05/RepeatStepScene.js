/**
 * RepeatStepScene - the same step again and again (blk-l05-s07, 2 beats). log alone = base 10; log 2 = a.
 * Beat 0: the times-10 ruler, steps 0..2 (1, 10, 100); five equal hops of a (0.301) from 1: 2, 4, 8, 16, 32 at
 * steps 0.301 .. 1.505, each hop labelled a; 1.505 in the step row under 32; chip "log 32 = 5a = 1.505"
 * (hops: the five hops with their chips and numbers). A card "32 = 2 x 2 x 2 x 2 x 2" fills the band above.
 * Beat 1: the times-2 ruler appears above, aligned at 1: steps 0..5 (1 .. 32) land on the same places as the
 * hop ends, so 32 sits at step 5 there; a dashed line joins the two 32s (ruler2, ruler10). No formula for the link.
 * The times-2 ruler is built so pr2.x(0) = pr10.x(0) and pr2.x(5) = pr10.x(5 log 2). Colours are tokens only. ASCII only.
 */
import { SvgScene, chip, stroke } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, hopSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { tagTop } from 'simulations/base/kit/SimNarration.js';
import { LOG_CAST_CSS, logRuler, logHtml } from '../shared/LogCast.js';

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);
const A = Math.log10(2);
const HOPS = [2, 4, 8, 16, 32];

const SCENE_CSS = `
.sv-stage .rss-cap { position: absolute; transform: translate(0, -50%); font: 700 17px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.sv-stage .rss-cap--end { transform: translate(-100%, -50%); }
.sv-stage .rss-chip { font-size: 18px; }
.sv-stage .sv-chip--sm { font-size: 18px; }
.rss-card { position: absolute; transform: translate(-50%, -50%); padding: 6px 18px; border-radius: 14px; background: var(--sim-bg-surface);
  border: 2.5px solid color-mix(in oklab, var(--sim-label) 22%, transparent); font: 600 24px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap; }
.sv-stage .rss-in { animation: rss-in 0.5s ease-out both; animation-delay: var(--d, 0s); }
@keyframes rss-in { from { opacity: 0; translate: 0 -6px; } to { opacity: 1; translate: 0 0; } }
@media (prefers-reduced-motion: reduce) { .sv-stage .rss-in { animation: none; } }
`;

export class RepeatStepScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static WIDTH = 800;
  static HEIGHT = 368;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 500;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'The times-10 ruler with steps 0, 1, 2 labelled 1, 10, 100. From 1, five equal hops of a, the step of 2, land on 2, 4, 8, 16 and 32, so 32 sits at step 5a, which is 1.505. Then the times-2 ruler appears above it, aligned at 1, with steps 0 to 5 labelled 1, 2, 4, 8, 16, 32: its steps fall exactly on the hop ends, and its 32 at step 5 sits right above the 32 of the times-10 ruler, joined by a dashed line.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    if (!P) return { P, W, y2: 66, y10: 262, pad: 62, rect: { x: 0, w: W }, bottom: 368 };
    return { P, W, y2: 84, y10: 312, pad: 28, rect: { x: 2, w: W - 4 }, bottom: 500 };
  }

  stageHeight(st) { return this._layout(st).bottom; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep(), P = L.P;
    let over = '';
    const size = P ? 20 : 22;

    // ---- the times-10 ruler and its five hops of a ----
    const pr = powersRuler({ rect: { x: L.rect.x, y: L.y10 - 60, w: L.rect.w, h: 120 }, at: 0.5, base: 10, kMin: 0, kMax: 2,
      labelSize: size, zone: false, pad: L.pad });
    const r10 = logRuler(pr, { stepWord: P ? null : 'step' });
    const ly = L.y10 + 22 + size * 0.8;
    const sy = ly + 30;   // the kit's step row
    let cap10 = P ? `<span class="rss-cap" style="left:${pr.x0 - 14}px;top:${L.y10 - 104}px">times-10 ruler</span>`
      : `<span class="rss-cap rss-cap--end" style="left:${pr.x1}px;top:${L.y10 - 26}px">times-10 ruler</span>`;
    let hopsSvg = '', hopsOver = '';
    const lift = P ? 44 : 64;
    HOPS.forEach((n, i) => {
      const a = i * A, b = (i + 1) * A, anim = fresh === 0, d = 0.25 + 0.3 * i;
      const h = hopSvg(pr, a, b, { tone: 2, lift });
      hopsSvg += `<g class="${anim ? 'rss-in' : ''}" style="${anim ? `--d:${d.toFixed(2)}s` : ''}">${h.svg}`
        + `<text x="${pr.x(b).toFixed(1)}" y="${(P ? sy + 28 : ly).toFixed(1)}" text-anchor="middle" style="fill:var(--sim-series-2);font-size:${size}px;font-weight:900">${n}</text></g>`;
      hopsOver += chip('a', (pr.x(a) + pr.x(b)) / 2, pr.y - 8 - lift - 4, { tone: 2, math: false, cls: `rss-chip${anim ? ' rss-in' : ''}`, delay: anim ? d : undefined });
    });
    const x32 = pr.x(5 * A);
    hopsSvg += `<text x="${x32.toFixed(1)}" y="${sy}" text-anchor="middle" style="fill:var(--sim-series-2);font-size:17px;font-weight:900">1.505</text>`;
    const anim0 = fresh === 0;
    const chip5 = chip(logHtml('log 32 = 5a = 1.505'), P ? L.W / 2 : Math.min(L.W - 104, x32 + 116), P ? sy + 66 : L.y10 - 64,
      { tone: 'accent', math: true, cls: `rss-chip${anim0 ? ' rss-in' : ''}`, delay: anim0 ? 1.8 : undefined });
    const parts = [
      { svg: `<g data-narr="ruler10">${r10.svg}</g>`, over: tagTop(r10.over, 'ruler10') + tagTop(cap10, 'ruler10') },
      { svg: tagTop(hopsSvg, 'hops'), over: tagTop(hopsOver + chip5, 'hops') },
    ];

    // ---- beat 0: the card in the band the times-2 ruler takes next ----
    if (s === 0) over += `<div class="rss-card${anim0 ? ' rss-in' : ''}" style="left:${L.W / 2}px;top:${P ? L.y2 + 30 : L.y2 + 20}px">${logHtml('32 = 2*2*2*2*2')}</div>`;

    // ---- beat 1: the times-2 ruler above, aligned at 1; 32 at step 5 over 32 at step 1.505 ----
    if (s >= 1) {
      const pad2 = 34, x0 = pr.x(0);
      const pr2 = powersRuler({ rect: { x: x0 - pad2, y: L.y2 - 60, w: (x32 - x0) + 2 * pad2, h: 120 }, at: 0.5, base: 2, kMin: 0, kMax: 5,
        labelSize: size, zone: false, pad: pad2 });
      const r2 = logRuler(pr2, { stepWord: P ? null : 'step', lit: [5] });
      const anim = fresh === 1, cls = anim ? ' class="rss-in"' : '';
      const sy2 = L.y2 + 22 + size * 0.8 + 30;
      const join32 = `<line x1="${x32.toFixed(1)}" y1="${sy2 + 12}" x2="${x32.toFixed(1)}" y2="${(L.y10 - 10).toFixed(1)}" ${stroke('var(--sim-accent)', 3, 'stroke-dasharray:7 7')}/>`;
      const cap2 = P ? `<span class="rss-cap" style="left:${x0 - 14}px;top:${L.y2 - 34}px">times-2 ruler</span>`
        : `<span class="rss-cap" style="left:${x32 + 52}px;top:${L.y2}px">times-2 ruler</span>`;
      parts.push({ svg: `<g data-narr="ruler2"${cls}>${r2.svg}</g><g data-narr="ruler2"${anim ? ' class="rss-in" style="--d:0.6s"' : ''}>${join32}</g>`,
        over: tagTop(r2.over + cap2, 'ruler2') });
    }
    const out = join(...parts);
    return { svg: out.svg, over: over + out.over };
  }
}
