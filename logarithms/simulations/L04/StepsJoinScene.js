/**
 * StepsJoinScene - multiplying adds steps on the times-2 ruler (blk-l04-s03, 3 beats).
 * The times-2 ruler, steps 0..8 on top, numbers 1..256 below, in the same place in every beat.
 * Beat 0: three x2 hops from 1 to 8 (run3, "3 steps"), then five more x2 hops from 8 to 256 (run5, "x32: 5 more steps");
 *         256 lights at step 8 with the reading "8 x 32 = 256, step 3 + 5 = 8" and the card log_2(8 x 32) = 3 + 5 = 8 (n256).
 *         The landing label is the PRODUCT 256, never a sum of the numbers.
 * Beat 1: the product rule card (rule); the card "64 x 512: step 6 + 9 = 15, 2^15 = 32768" (big).
 * Beat 2: the rule stays; the proof card "MN = a^y x a^z = a^(y+z), so log_a(MN) = y + z" (proof).
 * Colours are tokens only. ASCII only.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { powersRuler, hopSvg, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, logRuler, logHtml } from '../shared/LogCast.js';
import { tagFirst, na } from 'simulations/base/kit/SimNarration.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const TIMES = String.fromCharCode(215);
const RUN3 = 2, RUN5 = 4;   // series tones of the two runs

/** One line of maths; 'MN' is two italic letters (logHtml would set a two-letter run upright). */
const mh = (src) => src.split('MN').map((p) => logHtml(p)).join('<i>M</i><i>N</i>');

/** The number row 1..256, drawn here so no label thins out on a phone; ids[k]: lit with an accent underlay and tagged. */
function numberRow(pr, L, ids) {
  const y = L.rY + 22 + L.ls * 0.8;
  let svg = '';
  for (let k = 0; k <= 8; k++) {
    const x = pr.x(k), t = String(2 ** k), id = ids[k];
    let g = '';
    if (id) {
      const w = t.length * L.ls * 0.62 + 16;
      g += `<rect x="${(x - w / 2).toFixed(1)}" y="${(y - L.ls - 2).toFixed(1)}" width="${w.toFixed(1)}" height="${L.ls + 12}" rx="10" style="fill:color-mix(in oklab, var(--sim-accent) 24%, transparent);stroke:var(--sim-accent);stroke-width:2.5"/>`;
    }
    g += `<text x="${x}" y="${y}" text-anchor="middle" style="fill:var(--sim-label);font-size:${L.ls}px;font-weight:800">${t}</text>`;
    svg += id ? `<g data-narr="${id}">${g}</g>` : g;
  }
  return svg;
}

const SCENE_CSS = `
.sv-stage .sv-chip.sj-chip { font-size: 19px; padding: 3px 12px; }
.sv-stage .sj-fade { animation: sj-fade 0.4s ease both; animation-delay: var(--d, 0s); }
@keyframes sj-fade { from { opacity: 0; } to { opacity: 1; } }
.sj-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.sj-cap { position: absolute; transform: translate(-100%, -50%); font: 800 18px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.sj-card { text-align: center; }
.sj-eq { font: 600 var(--lc-size) var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap; line-height: 1.5; }
.sj-card--rule { border-color: var(--sim-accent); box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-accent) 45%, transparent); }
.sj-read { position: absolute; transform: translateX(-50%); text-align: center; white-space: nowrap; padding: 4px 14px 6px; border-radius: 14px;
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); border: 2.5px solid var(--sim-accent);
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-accent) 45%, transparent);
  font: 700 23px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); line-height: 1.2; }
.sj-read small { display: block; font: 800 18px var(--sim-font); color: var(--sim-label-muted); }
`;

export class StepsJoinScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 800;
  static HEIGHT = 410;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'The times-2 ruler with steps 0 to 8 on top and the numbers 1, 2, 4, 8, 16, 32, 64, 128 and 256 below. Three hops of times 2 take 1 to 8: 3 steps. Five more hops of times 2, which is times 32, take 8 to 256. So 8 times 32 equals 256, at step 3 plus 5, which is 8, and log base 2 of 8 times 32 equals 8. Then the product rule: log base a of M N equals log base a of M plus log base a of N. 64 times 512 sits at step 6 plus 9, which is 15, so it equals 2 to the 15, which is 32768. Last, the one-line proof: M N equals a to the y times a to the z, which is a to the y plus z, so log base a of M N equals y plus z.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    if (!P) return { P, W, rect: { x: 40, w: W - 40 }, pad: 64, rY: 300, ls: 20, sl: 20, lift: 24, size: 25, small: 22, cards: [10, 104], logY: 60 };
    return { P, W, rect: { x: 0, w: W }, pad: 20, rY: 352, ls: 18, sl: 18, lift: 18, size: 21, small: 19, cards: [8, 104], logY: 92 };
  }

  stageHeight(st) { return st.portrait ? 520 : 410; }

  /** A card centred on x: an optional kicker and one or more lines of maths. */
  _card(x, y, lines, o) {
    const cls = `lc-card sj-card${o.rule ? ' sj-card--rule' : ''}${o.fresh ? ' lc-in' : ''}`;
    return `<div${na(o.narr)} class="${cls}" style="left:${x}px;top:${y}px;--lc-size:${o.size}px;--d:${o.d ?? 0}s">`
      + (o.kicker ? `<span class="lc-kicker">${esc(o.kicker)}</span>` : '')
      + lines.map((l) => `<div class="sj-eq">${mh(l)}</div>`).join('') + '</div>';
  }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    const a0 = fresh === 0;
    const pr = powersRuler({ rect: { x: L.rect.x, y: L.rY - 60, w: L.rect.w, h: 120 }, at: 0.5, base: 2, kMin: 0, kMax: 8,
      zone: false, steps: false, pad: L.pad, labelSize: L.ls });
    const rowY = L.rY - 36;
    const fade = (d, on) => (on ? ` class="sj-fade" style="--d:${d}s"` : '');
    const fadeDiv = (html, d, on) => (on ? `<div class="sj-grp sj-fade" style="--d:${d}s">${html}</div>` : html);
    let svg = '', over = '';

    // The ruler: the number row (256 lit), the step row on top (8 lit).
    const r = logRuler({ ...pr, ticks: pr.ticks.map((t) => ({ ...t, label: null })) }, { steps: false, arrows: !L.P });
    const nums = numberRow(pr, L, { 8: 'n256' });
    let steps = '';
    for (let k = 0; k <= 8; k++) {
      const lit = k === 8;
      const t = `<text x="${pr.x(k)}" y="${rowY}" text-anchor="middle" style="fill:${lit ? 'var(--sim-accent)' : 'var(--sim-label-muted)'};font-size:${lit ? L.sl + 4 : L.sl}px;font-weight:800">${k}</text>`;
      steps += lit ? `<g data-narr="n256">${t}</g>` : t;
    }
    svg += r.svg + nums + steps;
    over += r.over;
    if (!L.P) {
      const cx = pr.x0 - 26;
      over += `<span class="sj-cap" style="left:${cx}px;top:${rowY - 7}px">step</span>`
        + `<span class="sj-cap" style="left:${cx}px;top:${L.rY + 22 + L.ls * 0.45}px">number</span>`;
    }

    // The two runs of x2 hops over the step row, each with its chip.
    const hopNl = { x: pr.x, y: rowY - 22 };
    const chipY = hopNl.y - 8 - L.lift - 24;
    const run = (from, to, tone, id, text, d0) => {
      let hs = '';
      for (let k = from; k < to; k++) {
        const h = hopSvg(hopNl, k, k + 1, { tone, lift: L.lift });
        hs += `<g${fade((d0 + 0.3 * (k - from)).toFixed(2), a0)}>${h.svg}</g>`;
      }
      svg += `<g data-narr="${id}">${hs}</g>`;
      const c = chip(text, (pr.x(from) + pr.x(to)) / 2, chipY, { tone, cls: 'sj-chip' });
      over += fadeDiv(tagFirst(c, id), (d0 + 0.3 * (to - from)).toFixed(2), a0);
    };
    run(0, 3, RUN3, 'run3', '3 steps', 0.2);
    run(3, 8, RUN5, 'run5', L.P ? `${TIMES}32: 5 steps` : `${TIMES}32: 5 more steps`, 1.4);

    // The landing: 8 x 32 = 256, the product, at step 3 + 5 = 8.
    const rx = Math.min(L.W - (L.P ? 92 : 112), pr.x(8));
    const readY = L.rY + 22 + L.ls * 0.8 + 16;
    over += fadeDiv(`<div class="sj-read" data-narr="n256" style="left:${rx}px;top:${readY}px">8 ${TIMES} 32 = 256<small>step 3 + 5 = 8</small></div>`, 3.2, a0);

    // The cards on top.
    const cx = L.W / 2;
    if (s === 0) {
      over += this._card(cx, L.logY, ['log_2(8 * 32) = 3 + 5 = 8'], { size: L.size, narr: 'n256', fresh: a0, d: 3.4 });
    } else {
      over += this._card(cx, L.cards[0], ['log_a(MN) = log_a M + log_a N'], { size: L.size, kicker: 'product rule', rule: true, narr: 'rule', fresh: fresh === 1, d: 0.15 });
      if (s === 1) {
        const lines = L.P ? ['64 * 512: step 6 + 9 = 15', '64 * 512 = 2^{15} = 32768'] : ['64 * 512: step 6 + 9 = 15, so 64 * 512 = 2^{15} = 32768'];
        over += this._card(cx, L.cards[1], lines, { size: L.small, narr: 'big', fresh: fresh === 1, d: 0.6 });
      } else {
        const lines = L.P ? ['MN = a^y * a^z = a^{y+z}', 'so log_a(MN) = y + z'] : ['MN = a^y * a^z = a^{y+z},  so  log_a(MN) = y + z'];
        over += this._card(cx, L.cards[1], lines, { size: L.small, kicker: L.P ? 'why it works' : null, narr: 'proof', fresh: fresh === 2, d: 0.2 });
      }
    }
    return { svg, over };
  }
}
