/**
 * TimesTwoRulerScene - the knockout's halvings become the times-2 ruler (blk-l03-s03, 3 beats).
 * The numbers 1, 2, 4, ..., 64 keep one place on a track in every beat (kit powers ruler geometry, base 2,
 * steps 0..6; the labels and the step row are drawn here so each row can carry its own focus id).
 * Beat 0: six arcs, each "divide by 2", hop from 64 down to 1, one after another; the reading "6 halvings" (halvings).
 *         No step row and no ruler words yet.
 * Beat 1: the same numbers as the times-2 ruler: the title "times-2 ruler" and "x2" arcs from 1 upwards (ruler),
 *         the step row 0..6 on top (steps), the number row 1..64 below (numbers).
 * Beat 2: 64 and its step 6 light (step6); the card "log_2 64 = 6" (logcard) with its small 2 marked (base).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, hopSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, logRuler } from '../shared/LogCast.js';
import { tagFirst } from 'simulations/base/kit/SimNarration.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const DIV = String.fromCharCode(247);
const TIMES = String.fromCharCode(215);
const NUM = [1, 2, 4, 8, 16, 32, 64];

const SCENE_CSS = `
.sv-stage .sv-chip.sv-chip--sm { font-size: 18px; }
.tts-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.sv-stage .tts-in { animation: tts-in 0.45s ease both; animation-delay: var(--d, 0s); }
@keyframes tts-in { from { opacity: 0; } to { opacity: 1; } }
.tts-read { position: absolute; transform: translateX(-50%); white-space: nowrap; text-align: center;
  font: 700 34px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); line-height: 1.15; }
.tts-read small { display: block; font: 800 18px var(--sim-font); color: var(--sim-label-muted); letter-spacing: 0.02em; }
.tts-count { display: inline-block; min-width: 1.3em; padding: 0 8px; margin-right: 8px; border-radius: 12px; color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  background: var(--sim-accent); box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-accent) 60%, black); }
.tts-cap { position: absolute; transform: translate(-100%, -50%); font: 800 18px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.tts-card { position: absolute; transform: translateX(-50%); padding: 6px 26px 10px; border-radius: 16px; background: var(--sim-bg-surface);
  border: 2.5px solid color-mix(in oklab, var(--sim-label) 22%, transparent); box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-label) 14%, transparent);
  font: 600 var(--lc-size) var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap; }
.tts-card sub { font-size: 0.66em; line-height: 0; vertical-align: -0.34em; }
.tts-card .lc-lit { padding: 0 4px; }
`;

export class TimesTwoRulerScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 800;
  static HEIGHT = 372;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 480;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'The numbers 1, 2, 4, 8, 16, 32 and 64 on a track. Six arcs, each dividing by 2, hop from 64 down to 1: six halvings. Then the same numbers become the times-2 ruler: a top row of steps 0 to 6 and a bottom row of numbers 1 to 64, with arcs that multiply by 2 from one step to the next. 64 sits at step 6, so log base 2 of 64 equals 6; the small 2 is the base.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    if (!P) return { P, W, readY: 18, rY: 290, ls: 26, rect: { x: 0, w: W }, pad: 96 };
    return { P, W, readY: 40, rY: 374, ls: 22, rect: { x: 58, w: W - 58 }, pad: 28 };
  }

  stageHeight(st) { return st.portrait ? 480 : 372; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    const pr = powersRuler({ rect: { x: L.rect.x, y: L.rY - 60, w: L.rect.w, h: 120 }, at: 0.5, base: 2, kMin: 0, kMax: 6,
      zone: false, steps: false, pad: L.pad, labelSize: L.ls });
    const bare = { ...pr, ticks: pr.ticks.map((t) => ({ ...t, label: null })) };
    const track = logRuler(bare, { steps: false, arrows: true });
    const numY = L.rY + 22 + L.ls * 0.8, rowY = L.rY - 36;
    let svg = '', over = '';

    // The number row (same place in every beat). Beat 2: 64 lights.
    let nums = '';
    for (let k = 0; k <= 6; k++) {
      const x = pr.x(k), t = String(NUM[k]);
      let g = '';
      if (s >= 2 && k === 6) {
        const w = t.length * L.ls * 0.62 + 20, pop = fresh === 2 ? ' class="sv-pop" style="--d:0.2s"' : '';
        g += `<g data-narr="step6"${pop}><rect x="${(x - w / 2).toFixed(1)}" y="${(numY - L.ls - 4).toFixed(1)}" width="${w.toFixed(1)}" height="${L.ls + 14}" rx="10"`
          + ` style="fill:color-mix(in oklab, var(--sim-accent) 24%, transparent);stroke:var(--sim-accent);stroke-width:2.5"/></g>`;
      }
      g += `<text x="${x}" y="${numY}" text-anchor="middle" style="fill:var(--sim-label);font-size:${L.ls}px;font-weight:700">${t}</text>`;
      nums += k === 6 && s >= 2 ? `<g data-narr="step6">${g}</g>` : g;
    }

    if (s === 0) {
      // Six halvings, right to left, one after another.
      const anim = fresh === 0;
      let hs = '', ho = '';
      for (let i = 0; i < 6; i++) {
        const a = 6 - i, b = 5 - i;
        const lift = L.P ? (i % 2 ? 66 : 34) : 40;
        const h = hopSvg(pr, a, b, { tone: 'accent', text: DIV + '2', lift });
        const d = anim ? ` class="tts-in" style="--d:${(0.3 + 0.4 * i).toFixed(2)}s"` : '';
        hs += `<g${d}>${h.svg}</g>`;
        ho += anim ? `<div class="tts-grp tts-in" style="--d:${(0.3 + 0.4 * i).toFixed(2)}s">${tagFirst(h.over, 'halvings')}</div>` : tagFirst(h.over, 'halvings');
      }
      svg += `<g data-narr="halvings">${track.svg}${nums}${hs}</g>`;
      over += track.over + ho;
      const rd = anim ? ' tts-in' : '';
      over += `<div class="tts-read${rd}" data-narr="halvings" style="left:${L.W / 2}px;top:${L.readY}px;--d:2.8s">`
        + `<span class="tts-count">6</span>halvings<small>64, 32, 16, 8, 4, 2, 1</small></div>`;
      return { svg, over };
    }

    // Beat 1 on: the same numbers as the times-2 ruler. The step row on top, x2 arcs over it.
    const anim = fresh === 1;
    let steps = '';
    for (let k = 0; k <= 6; k++) {
      const lit = s >= 2 && k === 6;
      const t = `<text x="${pr.x(k)}" y="${rowY}" text-anchor="middle" style="fill:${lit ? 'var(--sim-accent)' : 'var(--sim-label-muted)'};font-size:${lit ? 24 : 20}px;font-weight:800">${k}</text>`;
      steps += lit ? `<g data-narr="step6">${t}</g>` : t;
    }
    const hopNl = { x: pr.x, y: rowY - 26 };
    let hs = '', ho = '';
    for (let k = 0; k < 6; k++) {
      const h = hopSvg(hopNl, k, k + 1, { tone: 'accent', text: TIMES + '2', lift: L.P ? (k % 2 ? 62 : 30) : 34 });
      hs += h.svg;
      ho += tagFirst(h.over, 'ruler');
    }
    const fade = (d) => (anim ? ` class="tts-in" style="--d:${d}s"` : '');
    const fadeDiv = (html, d) => (anim ? `<div class="tts-grp tts-in" style="--d:${d}s">${html}</div>` : html);
    svg += `<g data-narr="ruler">${track.svg}<g data-narr="numbers">${nums}</g><g data-narr="steps"${fade(0.3)}>${steps}</g><g${fade(0.8)}>${hs}</g></g>`;
    over += track.over + fadeDiv(ho, 0.8);
    // Row captions at the left end (phone: the room left of the track).
    const cx = pr.x0 - (L.P ? 14 : 24);
    over += fadeDiv(`<span class="tts-cap" data-narr="steps" style="left:${cx}px;top:${rowY - 7}px">step</span>`, 0.3)
      + `<span class="tts-cap" data-narr="numbers" style="left:${cx}px;top:${numY - L.ls * 0.36}px">number</span>`;

    if (s === 1) {
      over += `<div class="tts-read${anim ? ' tts-in' : ''}" data-narr="ruler" style="left:${L.W / 2}px;top:${L.readY + 6}px;--d:0.1s">times-2 ruler`
        + `<small>each step ${TIMES} 2</small></div>`;
    } else {
      const pop = fresh === 2 ? ' lc-pop' : '';
      over += `<div class="tts-card${pop}" data-narr="logcard" style="left:${L.W / 2}px;top:${L.readY}px;--lc-size:${L.P ? 38 : 42}px;--d:0.6s">`
        + `<span class="lc-word">log</span><sub class="sim-sub"><span class="lc-lit" data-narr="base">2</span></sub> 64 = 6</div>`;
    }
    const out = join({ svg, over });
    return { svg: out.svg, over: out.over };
  }
}
