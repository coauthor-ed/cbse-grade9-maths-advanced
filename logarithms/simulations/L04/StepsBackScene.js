/**
 * StepsBackScene - dividing takes steps back on the times-2 ruler (blk-l04-s04, 2 beats).
 * The times-2 ruler, steps 0..8 on top, numbers 1..256 below, in the same place in both beats.
 * Beat 0: 256 lights at step 8 (n256); five hops of /2 go back from step 8 to step 3, with the chip "/32: 5 steps back"
 *         (back5); 8 lights at step 3 with the reading "256 / 32 = 8, step 8 - 5 = 3" (n8); the quotient rule card (rule).
 * Beat 1: the rule stays; the proof card "M/N = a^y / a^z = a^(y-z), so log_a(M/N) = y - z" (proof).
 * Fractions are inline (M/N). Colours are tokens only. ASCII only.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { powersRuler, hopSvg, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, logRuler, logHtml } from '../shared/LogCast.js';
import { tagFirst, na } from 'simulations/base/kit/SimNarration.js';

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);
const DIV = String.fromCharCode(247);
const MINUS = String.fromCharCode(8722);
const BACK = 4;   // series tone of the run back

/** One line of maths; '/' is set as a division slash with a little room. */
const mh = (src) => src.split('/').map((p) => logHtml(p)).join('<span class="sb-sl">/</span>');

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
.sv-stage .sv-chip.sb-chip { font-size: 19px; padding: 3px 12px; }
.sv-stage .sb-fade { animation: sb-fade 0.4s ease both; animation-delay: var(--d, 0s); }
@keyframes sb-fade { from { opacity: 0; } to { opacity: 1; } }
.sb-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.sb-cap { position: absolute; transform: translate(-100%, -50%); font: 800 18px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; }
.sb-card { text-align: center; }
.sb-eq { font: 600 var(--lc-size) var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap; line-height: 1.5; }
.sb-sl { margin: 0 0.08em; }
.sb-card--rule { border-color: var(--sim-accent); box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-accent) 45%, transparent); }
.sb-read { position: absolute; transform: translateX(-50%); text-align: center; white-space: nowrap; padding: 4px 14px 6px; border-radius: 14px;
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); border: 2.5px solid var(--sim-accent);
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-accent) 45%, transparent);
  font: 700 23px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); line-height: 1.2; }
.sb-read small { display: block; font: 800 18px var(--sim-font); color: var(--sim-label-muted); }
`;

export class StepsBackScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static WIDTH = 800;
  static HEIGHT = 410;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'The times-2 ruler with steps 0 to 8 on top and the numbers 1 to 256 below. 256 sits at step 8. Dividing by 32 takes five hops back, each dividing by 2, to step 8 minus 5, which is 3: the number 8. So 256 divided by 32 equals 8. The quotient rule: log base a of M over N equals log base a of M minus log base a of N. Then the one-line proof: M over N equals a to the y over a to the z, which is a to the y minus z, so log base a of M over N equals y minus z.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    if (!P) return { P, W, rect: { x: 40, w: W - 40 }, pad: 64, rY: 300, ls: 20, sl: 20, lift: 24, size: 25, small: 22, cards: [10, 104] };
    return { P, W, rect: { x: 0, w: W }, pad: 20, rY: 352, ls: 18, sl: 18, lift: 18, size: 21, small: 19, cards: [8, 104] };
  }

  stageHeight(st) { return st.portrait ? 520 : 410; }

  _card(x, y, lines, o) {
    const cls = `lc-card sb-card${o.rule ? ' sb-card--rule' : ''}${o.fresh ? ' lc-in' : ''}`;
    return `<div${na(o.narr)} class="${cls}" style="left:${x}px;top:${y}px;--lc-size:${o.size}px;--d:${o.d ?? 0}s">`
      + (o.kicker ? `<span class="lc-kicker">${esc(o.kicker)}</span>` : '')
      + lines.map((l) => `<div class="sb-eq">${mh(l)}</div>`).join('') + '</div>';
  }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    const a0 = fresh === 0;
    const pr = powersRuler({ rect: { x: L.rect.x, y: L.rY - 60, w: L.rect.w, h: 120 }, at: 0.5, base: 2, kMin: 0, kMax: 8,
      zone: false, steps: false, pad: L.pad, labelSize: L.ls });
    const rowY = L.rY - 36;
    const fadeDiv = (html, d, on) => (on ? `<div class="sb-grp sb-fade" style="--d:${d}s">${html}</div>` : html);
    let svg = '', over = '';

    // The ruler: 256 (step 8) and 8 (step 3) lit.
    const r = logRuler({ ...pr, ticks: pr.ticks.map((t) => ({ ...t, label: null })) }, { steps: false, arrows: !L.P });
    const nums = numberRow(pr, L, { 8: 'n256', 3: 'n8' });
    let steps = '';
    for (let k = 0; k <= 8; k++) {
      const id = k === 8 ? 'n256' : k === 3 ? 'n8' : '';
      const t = `<text x="${pr.x(k)}" y="${rowY}" text-anchor="middle" style="fill:${id ? 'var(--sim-accent)' : 'var(--sim-label-muted)'};font-size:${id ? L.sl + 4 : L.sl}px;font-weight:800">${k}</text>`;
      steps += id ? `<g data-narr="${id}">${t}</g>` : t;
    }
    svg += r.svg + nums + steps;
    over += r.over;
    if (!L.P) {
      const cx = pr.x0 - 26;
      over += `<span class="sb-cap" style="left:${cx}px;top:${rowY - 7}px">step</span>`
        + `<span class="sb-cap" style="left:${cx}px;top:${L.rY + 22 + L.ls * 0.45}px">number</span>`;
    }

    // Five hops back, 8 -> 3, each /2.
    const hopNl = { x: pr.x, y: rowY - 22 };
    let hs = '';
    for (let i = 0; i < 5; i++) {
      const h = hopSvg(hopNl, 8 - i, 7 - i, { tone: BACK, lift: L.lift });
      hs += `<g${a0 ? ` class="sb-fade" style="--d:${(0.5 + 0.3 * i).toFixed(2)}s"` : ''}>${h.svg}</g>`;
    }
    svg += `<g data-narr="back5">${hs}</g>`;
    const c = chip(`${DIV}32: 5 steps back`, (pr.x(3) + pr.x(8)) / 2, hopNl.y - 8 - L.lift - 24, { tone: BACK, cls: 'sb-chip' });
    over += fadeDiv(tagFirst(c, 'back5'), 2.0, a0);

    // The landing: 256 / 32 = 8 at step 8 - 5 = 3.
    const readY = L.rY + 22 + L.ls * 0.8 + 16;
    over += fadeDiv(`<div class="sb-read" data-narr="n8" style="left:${Math.max(L.P ? 92 : 150, pr.x(3))}px;top:${readY}px">256 ${DIV} 32 = 8<small>step 8 ${MINUS} 5 = 3</small></div>`, 2.4, a0);

    // The cards on top.
    const cx = L.W / 2;
    over += this._card(cx, L.cards[0], ['log_a(M/N) = log_a M - log_a N'], { size: L.size, kicker: 'quotient rule', rule: true, narr: 'rule', fresh: a0, d: 2.9 });
    if (s >= 1) {
      const lines = L.P ? ['M/N = a^y / a^z = a^{y-z}', 'so log_a(M/N) = y - z'] : ['M/N = a^y / a^z = a^{y-z},  so  log_a(M/N) = y - z'];
      over += this._card(cx, L.cards[1], lines, { size: L.small, kicker: L.P ? 'why it works' : null, narr: 'proof', fresh: fresh === 1, d: 0.2 });
    }
    return { svg, over };
  }
}
