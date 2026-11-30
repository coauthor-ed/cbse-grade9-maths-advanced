/**
 * BetweenStepsScene - numbers between the steps of the times-10 ruler (blk-l01-s05, 2 beats).
 * Beat 0: steps 0..3 labelled 1, 10, 100, 1,000; an arc from step 1 to the half step marks "x3.2" and a faint mark
 * reads 32 there; a "40" marker settles at log10 40 = 1.602, a little past halfway, with a bracket "between
 * step 1 and step 2" under it (m40).
 * Beat 1: the ruler zooms out to steps -10..10 (step numbers -10, -5, 0, 5, 10 only), the end values as chips
 * under the ends (endleft, endright); the class (40) stays at 1.602 (m40) and India, 140 crore, sits at 9.146
 * (india). The phone staggers the two marker chips and the two end chips by hand.
 * Labels and step numbers are drawn here (each beat shows only its own); track and ticks are the kit powers ruler.
 * Colours are tokens only. ASCII only.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, markerSvg, hopSvg, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, logRuler } from '../shared/LogCast.js';
import { esc } from 'simulations/base/SimUi.js';
import { tagFirst } from 'simulations/base/kit/SimNarration.js';

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);
const MINUS = String.fromCharCode(8722);
const TIMES = String.fromCharCode(215);
const LABELS = ['1', '10', '100', '1,000'];
const K40 = Math.log10(40), KIN = Math.log10(1.4e9), K32 = Math.log10(10 * Math.sqrt(10));   // 31.6, half a step past 10 (the slide rounds it to 32)

const SCENE_CSS = `
.sv-stage .sv-chip.sv-chip--sm { font-size: 17px; }
.bss-cap { position: absolute; transform: translateX(-50%); font-weight: 800; color: var(--sim-label-muted); white-space: nowrap; line-height: 1.2; }
`;

export class BetweenStepsScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static WIDTH = 740;
  static HEIGHT = 340;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 486;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'A times-10 ruler with steps 0 to 3 labelled 1, 10, 100 and 1,000. Half a step multiplies by about 3.2, so 32 sits halfway between step 1 and step 2. The class of 40 sits a little past halfway, between step 1 and step 2. Then the ruler zooms out to steps minus 10 to 10: its ends read 0.0000000001 and 10,00,00,00,000. The class stays between step 1 and step 2, and India, 140 crore, sits between step 9 and step 10.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    // Phone: the frame stays taller than 0.8 aspect, or the phone theatre would shrink it.
    return { P, W, size: P ? 19 : 20, rulerY: P ? 300 : 206, capY: P ? 12 : 14 };
  }

  stageHeight(st) { return st.portrait ? 486 : 340; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    let svg = '', over = `<span class="bss-cap" style="left:${L.W / 2}px;top:${L.capY}px;font-size:${L.P ? 19 : 20}px">the times-10 ruler</span>`;
    const wide = s >= 1;
    const pad = wide ? (L.P ? 40 : 96) : L.P ? 54 : 70;
    const pr = powersRuler({ rect: { x: 0, y: L.rulerY - 60, w: L.W, h: 120 }, at: 0.5, base: 10, kMin: wide ? -10 : 0, kMax: wide ? 10 : 3,
      pad, zone: false, steps: false, labelSize: L.size, indian: true });
    pr.ticks = pr.ticks.map((t) => ({ ...t, label: null }));
    const base = logRuler(pr, { steps: false });
    const zoom = wide && fresh === 1 ? ' class="sv-pop" style="--d:0.1s"' : '';
    svg += `<g${zoom}>${base.svg}</g>`;
    const ly = pr.y + 22 + L.size * 0.8;
    const txt = (x, y, t, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" style="fill:${o.muted ? 'var(--sim-label-muted)' : 'var(--sim-label)'};font-size:${o.px ?? L.size}px;font-weight:${o.w ?? 700}">${esc(t)}</text>`;

    if (!wide) {
      const rowY = ly + 32;
      for (let k = 0; k <= 3; k++) { svg += txt(pr.x(k), ly, LABELS[k]); svg += txt(pr.x(k), rowY, String(k), { muted: true, px: 17 }); }
      // Half a step: about x3.2, at 32 (a faint dashed mark).
      const xh = pr.x(K32);
      svg += `<line x1="${xh}" y1="${pr.y - 11}" x2="${xh}" y2="${pr.y + 11}" style="stroke:var(--sim-label-muted);stroke-width:3;stroke-dasharray:4 3"/>`
        + txt(xh, ly, '32', { muted: true });
      const half = hopSvg(pr, 1, K32, { tone: 'accent', text: TIMES + '3.2', lift: 22, draw: fresh === 0 });
      svg += half.svg; over += half.over;

      // The class: 40, a little past halfway; a bracket under the row, "between step 1 and step 2".
      const m = this._pin(pr, K40, '40', L.P ? 104 : 82, L, fresh === 0 ? 0.9 : null);
      const by = rowY + 14, xa = pr.x(1), xb = pr.x(2);
      const brk = `<path d="M${xa} ${by - 8}Q${xa} ${by} ${xa + 10} ${by}L${xb - 10} ${by}Q${xb} ${by} ${xb} ${by - 8}" style="fill:none;stroke:var(--sim-accent);stroke-width:4;stroke-linecap:round"/>`;
      const pop = fresh === 0 ? ' class="sv-pop" style="--d:1.3s"' : '';
      svg += `<g data-narr="m40">${m.svg}</g><g data-narr="m40"${pop}>${brk}</g>`;
      over += tagFirst(m.over, 'm40') + tagFirst(chip('between step 1 and step 2', (xa + xb) / 2, by + 20, { tone: 'accent', size: 'sm', cls: fresh === 0 ? 'sv-pop' : '', delay: fresh === 0 ? 1.3 : undefined }), 'm40');
      return { svg, over };
    }

    // Zoomed out: step numbers -10, -5, 0, 5, 10 only; the end values as chips under the ends.
    const rowY = pr.y + 40;
    for (const k of [-10, -5, 0, 5, 10]) {
      const t = txt(pr.x(k), rowY, k < 0 ? MINUS + -k : String(k), { px: 18, w: 800 });
      svg += k === -10 ? `<g data-narr="endleft">${t}</g>` : k === 10 ? `<g data-narr="endright">${t}</g>` : t;
    }
    const endY = rowY + (L.P ? 34 : 34), endY2 = rowY + (L.P ? 76 : 34);
    const ends = [
      { id: 'endleft', k: -10, text: '0.0000000001', y: endY, d: 0.5 },
      { id: 'endright', k: 10, text: '10,00,00,00,000', y: endY2, d: 0.8 },
    ];
    for (const e of ends) {
      const half = (e.text.length * 17 * 0.58 + 28) / 2, x = Math.max(half + 4, Math.min(L.W - half - 4, pr.x(e.k)));
      svg += `<line data-narr="${e.id}" x1="${pr.x(e.k)}" y1="${rowY + 6}" x2="${pr.x(e.k)}" y2="${e.y - 14}" style="stroke:var(--sim-label-muted);stroke-width:2;opacity:0.6"/>`;
      over += tagFirst(chip(e.text, x, e.y, { tone: 'plain', size: 'sm', cls: fresh === 1 ? 'sv-pop' : '', delay: fresh === 1 ? e.d : undefined }), e.id);
    }
    const m40 = this._pin(pr, K40, 'class: 40', L.P ? 70 : 70, L, fresh === 1 ? 0.6 : null);
    const mIn = this._pin(pr, KIN, 'India: 140 crore', L.P ? 150 : 70, L, fresh === 1 ? 1.0 : null, 2);
    svg += `<g data-narr="m40">${m40.svg}</g><g data-narr="india">${mIn.svg}</g>`;
    over += tagFirst(m40.over, 'm40') + tagFirst(mIn.over, 'india');
    return { svg, over };
  }

  /** A pin at step k with its chip kept inside the stage (the width is estimated from the text). */
  _pin(pr, k, text, lift, L, pop, tone = 'accent') {
    const m = markerSvg(pr, k, { lift, pop: pop ?? undefined, tone });
    const half = (text.length * 18 * 0.56 + 30) / 2;
    const x = Math.max(half + 6, Math.min(L.W - half - 6, pr.x(k)));
    return { svg: m.svg, over: chip(text, x, pr.y - lift - 37, { tone, cls: `nl-pchip${pop != null ? ' sv-pop' : ''}`, delay: pop ?? undefined }) };
  }
}
