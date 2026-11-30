/**
 * TwoFormsScene - one fact, two forms: b^x = a <=> log_b a = x (blk-l03-s05, 3 beats).
 * Beat 0: one card, the exponential form (expform) on the left, the logarithmic form (logform) on the right,
 *         a double arrow between them.
 * Beat 1: the same card with its three numbers coloured the same on both sides: the base b (base), the power x
 *         (power), the number a, inside the log (argument). Under it the example 3^4 = 81 <=> log_3 81 = 4 and a
 *         times-3 ruler 1, 3, 9, 27, 81 with step 4 lit (step4: the example card, the ruler, the lit 81).
 * Beat 2: two cards: 16^(1/2) = 4 <=> log_16 4 = 1/2 (half) and 2^-3 = 1/8 <=> log_2(1/8) = -3 (neg); a times-2
 *         ruler with 1/8 three steps left of 1, three arcs each "divide by 2" (neg).
 * Fractions are inline (1/2, 1/8), never stacked. Card markup is built here so the focus ids sit on the
 * sub / sup parts. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, hopSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, logRuler } from '../shared/LogCast.js';
import { tagFirst } from 'simulations/base/kit/SimNarration.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const IFF = String.fromCharCode(8660);
const IFF_V = String.fromCharCode(8661);
const MINUS = String.fromCharCode(8722);
const DIV = String.fromCharCode(247);
/** The three parts' colours (series tokens): base, power, argument (the number inside: the cast's series-5). */
const TONE = { base: 1, power: 3, argument: 5 };

const SCENE_CSS = `
.sv-stage .sv-chip.sv-chip--sm { font-size: 18px; }
.tf-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.sv-stage .tf-in { animation: tf-in 0.45s ease both; animation-delay: var(--d, 0s); }
@keyframes tf-in { from { opacity: 0; translate: 0 -6px; } to { opacity: 1; translate: 0 0; } }
.tf-card { position: absolute; transform: translateX(-50%); display: flex; align-items: center; gap: 0.5em; padding: 6px 22px 10px;
  border-radius: 16px; background: var(--sim-bg-surface); border: 2.5px solid color-mix(in oklab, var(--sim-label) 22%, transparent);
  box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-label) 14%, transparent); white-space: nowrap;
  font: 600 var(--tf-size) var(--sim-font-display, var(--sim-font)); color: var(--sim-label); line-height: 1.5; }
.tf-card i { font-style: italic; }
.tf-card sub { font-size: max(17px, 0.64em); line-height: 0; vertical-align: -0.34em; }
.tf-card sup { font-size: max(17px, 0.64em); line-height: 0; vertical-align: 0.62em; }
.tf-side { padding: 0 6px; border-radius: 10px; }
.tf-iff { color: var(--sim-accent); font-weight: 700; font-size: 1.15em; }
.tf-card--col { flex-direction: column; gap: 0.1em; padding: 10px 28px 12px; }
.tf-side--cap { display: inline-flex; flex-direction: column; align-items: center; }
.tf-side--cap small { font: 800 19px var(--sim-font); color: var(--sim-label-muted); line-height: 1.1; margin-top: 2px; }
.tf-p { padding: 0 3px; border-radius: 6px; background: color-mix(in oklab, var(--c) 22%, transparent); box-shadow: inset 0 -3px 0 var(--c); }
.tf-key { position: absolute; transform: translateX(-50%); display: flex; gap: 14px; white-space: nowrap; font: 800 18px var(--sim-font); color: var(--sim-label); }
.tf-key span { display: inline-flex; align-items: center; gap: 6px; }
.tf-key b { width: 14px; height: 14px; border-radius: 4px; background: color-mix(in oklab, var(--c) 40%, transparent); box-shadow: inset 0 -3px 0 var(--c); }
.tf-cap { position: absolute; font: 800 18px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; transform: translate(-100%, -50%); }
`;

/** A part of a card: coloured (and tagged) once the beat names the parts. */
function part(html, role, on, narr) {
  if (!on) return html;
  return `<span class="tf-p"${narr ? ` data-narr="${narr}"` : ''} style="--c:var(--sim-series-${TONE[role]})">${html}</span>`;
}

/** One card: the two sides and the double arrow. o: size, narr (card), lnarr / rnarr (the sides), cls, d. */
function card(x, y, left, right, o) {
  const n = (id) => (id ? ` data-narr="${id}"` : '');
  if (o.caps) {
    left = `<span>${left}</span><small>${o.caps[0]}</small>`;
    right = `<span>${right}</span><small>${o.caps[1]}</small>`;
  }
  return `<div class="tf-card${o.col ? ' tf-card--col' : ''}${o.cls ? ' ' + o.cls : ''}"${n(o.narr)} style="left:${x}px;top:${y}px;--tf-size:${o.size}px${o.d != null ? `;--d:${o.d}s` : ''}">`
    + `<span class="tf-side${o.caps ? ' tf-side--cap' : ''}"${n(o.lnarr)}>${left}</span><span class="tf-iff">${o.col ? IFF_V : IFF}</span>`
    + `<span class="tf-side${o.caps ? ' tf-side--cap' : ''}"${n(o.rnarr)}>${right}</span></div>`;
}

const LOG = '<span class="lc-word">log</span>';

export class TwoFormsScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 800;
  static HEIGHT = 380;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 480;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'A card: b to the power x equals a, if and only if, log base b of a equals x. The base b, the power x and the number a are coloured the same on both sides; a sits inside the log and is called the argument. Example: 3 to the power 4 equals 81, so log base 3 of 81 equals 4, and on a times-3 ruler 1, 3, 9, 27, 81, the number 81 sits at step 4. Then two cards: 16 to the power one half equals 4, so log base 16 of 4 equals one half; 2 to the power minus 3 equals one eighth, so log base 2 of one eighth equals minus 3. On a times-2 ruler, one eighth sits three steps left of 1, each step dividing by 2.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    if (!P) return { P, W, top: 10, big: 36, ex: 104, exSize: 28, cardsY: 100, cs: 25, rY: 270, ls: 24, rect: { x: 70, w: W - 90 } };
    return { P, W, top: 12, big: 30, ex: 100, exSize: 25, cardsY: 92, cs: 21, rY: 322, ls: 22, rect: { x: 10, w: W - 20 } };
  }

  stageHeight(st) { return st.portrait ? 480 : 380; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    const on = s >= 1, tag = s === 1;
    let over = '', svg = '';

    // The general card. Beat 0 tags the two forms; beat 1 tags the three parts (coloured from beat 1 on).
    const b = (narr) => part('<i>b</i>', 'base', on, tag ? narr : null);
    const x = (narr) => part('<i>x</i>', 'power', on, tag ? narr : null);
    const a = (narr) => part('<i>a</i>', 'argument', on, tag ? narr : null);
    const left = `${b('base')}<sup>${x('power')}</sup> = ${a('argument')}`;
    const right = `${LOG}<sub>${b('base')}</sub> ${a('argument')} = ${x('power')}`;
    // Beat 0: the card alone, large and in the middle, each side named under it; beat 1 on: at the top.
    over += s === 0
      ? card(L.W / 2, L.P ? 90 : 104, left, right, { size: L.P ? 40 : 50, col: L.P, lnarr: 'expform', rnarr: 'logform', caps: ['exponential form', 'logarithmic form'] })
      : card(L.W / 2, L.top, left, right, { size: L.big });

    if (s === 1) {
      const anim = fresh === 1;
      // The key under the card: what each colour is.
      over += `<div class="tf-key${anim ? ' tf-in' : ''}" style="left:${L.W / 2}px;top:${L.top + L.big * 1.6 + 26}px;--d:0.2s">`
        + `<span style="--c:var(--sim-series-${TONE.base})"><b></b>base</span><span style="--c:var(--sim-series-${TONE.power})"><b></b>power</span>`
        + `<span style="--c:var(--sim-series-${TONE.argument})"><b></b>argument</span></div>`;
      // Example card and the times-3 ruler: one group (step4), so both dim while the parts are named.
      const ex = card(L.W / 2, L.ex + (L.P ? 34 : 30), `${part('3', 'base', true)}<sup>${part('4', 'power', true)}</sup> = ${part('81', 'argument', true)}`,
        `${LOG}<sub>${part('3', 'base', true)}</sub> ${part('81', 'argument', true)} = ${part('4', 'power', true)}`,
        { size: L.exSize, narr: 'step4', cls: anim ? 'tf-in' : '', d: 0.5 });
      over += ex;
      const pr = powersRuler({ rect: { x: L.rect.x, y: L.rY - 60, w: L.rect.w, h: 120 }, at: 0.5, base: 3, kMin: 0, kMax: 4, zone: false, labelSize: L.ls });
      const r = logRuler(pr, { lit: [4], stepWord: L.P ? null : 'step', narr: { steps: { 4: 'step4' } } });
      const cap = `<span class="tf-cap" data-narr="step4" style="left:${pr.x1 + 10}px;top:${L.P ? L.rY + 100 : L.rY - 40}px">times-3 ruler</span>`;
      svg += `<g data-narr="step4"${anim ? ' class="tf-in" style="--d:0.9s"' : ''}>${r.svg}</g>`;
      over += anim ? `<div class="tf-grp tf-in" style="--d:0.9s">${r.over}${cap}</div>` : r.over + cap;
    }

    if (s === 2) {
      const anim = fresh === 2;
      const h1 = card(L.P ? L.W / 2 : L.W * 0.27, L.cardsY + (L.P ? 0 : 6),
        `16<sup>1/2</sup> = 4`, `${LOG}<sub>16</sub> 4 = 1/2`, { size: L.cs, narr: 'half', cls: anim ? 'tf-in' : '', d: 0.2 });
      const h2 = card(L.P ? L.W / 2 : L.W * 0.73, L.cardsY + (L.P ? 66 : 6),
        `2<sup>${MINUS}3</sup> = 1/8`, `${LOG}<sub>2</sub>(1/8) = ${MINUS}3`, { size: L.cs, narr: 'neg', cls: anim ? 'tf-in' : '', d: 0.6 });
      over += h1 + h2;
      // The times-2 ruler, steps -3..1, fractions inline; three arcs from 1 down to 1/8.
      const pr = powersRuler({ rect: { x: L.rect.x, y: L.rY - 60, w: L.rect.w, h: 120 }, at: 0.5, base: 2, kMin: -3, kMax: 1, zone: false, labelSize: L.ls });
      const pr2 = { ...pr, ticks: pr.ticks.map((t) => ({ ...t, label: t.v < 0 ? '1/' + 2 ** -t.v : String(2 ** t.v) })) };
      const r = logRuler(pr2, { lit: [-3], stepWord: L.P ? null : 'step', narr: { steps: { '-3': 'neg' } } });
      let hs = '', ho = '';
      for (let i = 0; i < 3; i++) {
        const h = hopSvg(pr, -i, -i - 1, { tone: 'accent', text: DIV + '2', lift: 38 });
        const d = anim ? ` class="tf-in" style="--d:${(1.2 + 0.45 * i).toFixed(2)}s"` : '';
        hs += `<g data-narr="neg"${d}>${h.svg}</g>`;
        const o = tagFirst(h.over, 'neg');
        ho += anim ? `<div class="tf-grp tf-in" style="--d:${(1.2 + 0.45 * i).toFixed(2)}s">${o}</div>` : o;
      }
      const cap = `<span class="tf-cap" style="left:${pr.x1 + 10}px;top:${L.P ? L.rY + 100 : L.rY - 40}px">times-2 ruler</span>`;
      svg += `<g${anim ? ' class="tf-in" style="--d:0.9s"' : ''}>${r.svg}</g>${hs}`;
      over += (anim ? `<div class="tf-grp tf-in" style="--d:0.9s">${r.over}${cap}</div>` : r.over + cap) + ho;
    }

    const out = join({ svg, over });
    return { svg: out.svg, over: out.over };
  }
}
