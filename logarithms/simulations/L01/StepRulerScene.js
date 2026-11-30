/**
 * StepRulerScene - the times-10 ruler, steps 0..6 (blk-l01-s02 predict setup, blk-l01-s03 explain, 3 beats).
 * Setup (this.hostRole === 'setup'): the ruler from 1 to 10,00,000 with ONLY the two end labels and the step
 * numbers 0..6, and the caption "each step multiplies by 10". No marker, no other label (the predict asks where
 * 1,000 goes).
 * Beat 0: a 1,000 marker drops onto step 3 (step3); x10 arcs join steps 0..3 and the labels 10, 100, 1,000
 * appear (labels: 1, 10, 100, 1,000).
 * Beat 1: every label 1 .. 10,00,000 shows; the row of step numbers lights (steprow); the marker reads 1,000 = 10^3.
 * Beat 2: tags log10 1000 = 3 at step 3 and log10 1000000 = 6 at step 6 (tag6); the whole ruler is "ruler".
 * Labels and the step row are drawn here (not the kit's) so each beat shows only its own labels, the phone can
 * stagger them on two rows, and the setup mount (scaled by width) can draw them larger. Track and ticks are the
 * kit powers ruler. Colours are tokens only. ASCII only.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, markerSvg, hopSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, logRuler, logHtml } from '../shared/LogCast.js';
import { esc } from 'simulations/base/SimUi.js';
import { tagFirst } from 'simulations/base/kit/SimNarration.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const TIMES = String.fromCharCode(215);
const LABELS = ['1', '10', '100', '1,000', '10,000', '1,00,000', '10,00,000'];

const SCENE_CSS = `
.srs-cap { position: absolute; transform: translateX(-50%); font-weight: 800; color: var(--sim-label-muted); white-space: nowrap; line-height: 1.2; }
.sv-stage .sv-chip.sv-chip--sm { font-size: 17px; }
`;

export class StepRulerScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP, 1: [[{ idx: 0, dwellMs: null }]] };
  static WIDTH = 760;
  static HEIGHT = 346;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 486;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'A times-10 ruler with seven equal steps, numbered 0 to 6. Each step to the right multiplies by 10. Step 0 reads 1, step 1 reads 10, step 2 reads 100, step 3 reads 1,000, and so on up to 10,00,000 at step 6. A marker shows 1,000 at step 3. The step number counts the zeros: log base 10 of 1000 is 3, and log base 10 of 1000000 is 6.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  get _setupMount() { return this.hostRole === 'setup'; }

  _layout(st) {
    const P = st.portrait, W = st.W, setup = this._setupMount;
    // The setup host scales the scene by width (lower than the side panel), so its text is drawn larger.
    // (measured: the predict host shows it at about 0.94, so the same sizes serve both mounts)
    // Phone: the frame stays taller than 0.8 aspect (a squarer one would be shrunk into the phone theatre), so the
    // room above the ruler holds the staggered tags.
    const size = P ? 19 : 20, stepPx = 17, capPx = P ? 19 : 20;
    const pad = P ? 54 : 62;
    const rulerY = setup ? (P ? 84 : 100) : P ? 330 : 226;
    const rowY = rulerY + (P ? 96 : 70);
    return { P, W, setup, size, stepPx, capPx, pad, rulerY, rowY, capY: setup ? 10 : P ? 10 : 14, bottom: setup ? rowY + 22 : P ? 486 : rowY + 30 };
  }

  stageHeight(st) { return this._setupMount || st.portrait ? this._layout(st).bottom : 346; }

  paint(st) {
    const L = this._layout(st), setup = L.setup, s = setup ? -1 : this.stepIndex, fresh = setup ? null : this.arrivalStep();
    const pr = powersRuler({ rect: { x: 0, y: L.rulerY - 60, w: L.W, h: 120 }, at: 0.5, base: 10, kMin: 0, kMax: 6, pad: L.pad, zone: false, steps: false, labelSize: L.size, indian: true });
    pr.ticks = pr.ticks.map((t) => ({ ...t, label: null }));
    const base = logRuler(pr, { steps: false });
    let svg = '', over = '';

    // The caption (every beat: the slide says it from the start).
    over += `<span class="srs-cap" style="left:${L.W / 2}px;top:${L.capY}px;font-size:${L.capPx}px">each step multiplies by 10</span>`;

    // Labels: which steps show this beat.
    const shown = s < 0 ? [0, 6] : s === 0 ? [0, 1, 2, 3, 6] : [0, 1, 2, 3, 4, 5, 6];
    const popAt = (k) => (fresh === 0 && k >= 1 && k <= 3 ? 0.7 + 0.3 * (k - 1) : fresh === 1 && k >= 4 && k <= 5 ? 0.3 + 0.3 * (k - 4) : null);
    let labSvg = '';
    for (const k of shown) {
      const x = pr.x(k), low = L.P && k % 2 === 1;
      const by = pr.y + 22 + L.size * 0.8 + (low ? 32 : 0);
      const id = k <= 3 && s >= 0 ? ' data-narr="labels"' : '';
      const d = popAt(k);
      let g = '';
      if (low) g += `<line x1="${x}" y1="${pr.y + 14}" x2="${x}" y2="${by - L.size - 2}" style="stroke:var(--sim-label-muted);stroke-width:2;opacity:0.6"/>`;
      g += `<text x="${x}" y="${by}" text-anchor="middle" style="fill:var(--sim-label);font-size:${L.size}px;font-weight:700">${esc(LABELS[k])}</text>`;
      labSvg += `<g${id}${d != null ? ` class="sv-pop" style="--d:${d}s"` : ''}>${g}</g>`;
    }

    // The row of step numbers (lit on beat 1 and after).
    const lit = s >= 1;
    let row = '';
    if (lit) {
      const x0 = pr.x(0) - 26, x1 = pr.x(6) + 26, h = L.stepPx + 14;
      row += `<g${fresh === 1 ? ' class="sv-pop" style="--d:0.9s"' : ''}><rect x="${x0}" y="${(L.rowY - L.stepPx - 2).toFixed(1)}" width="${x1 - x0}" height="${h}" rx="10" style="fill:color-mix(in oklab, var(--sim-accent) 22%, transparent);stroke:var(--sim-accent);stroke-width:2.5"/></g>`;
    }
    for (let k = 0; k <= 6; k++) {
      row += `<text x="${pr.x(k)}" y="${L.rowY}" text-anchor="middle" style="fill:${lit ? 'var(--sim-label)' : 'var(--sim-label-muted)'};font-size:${L.stepPx}px;font-weight:${lit ? 800 : 700}">${k}</text>`;
    }
    if (!L.P) row += `<text x="${pr.x(0) - 34}" y="${L.rowY}" text-anchor="end" style="fill:var(--sim-label-muted);font-size:${L.stepPx}px;font-weight:700">step</text>`;

    svg += `<g data-narr="ruler">${base.svg}${labSvg}</g><g data-narr="steprow">${row}</g>`;
    over += base.over;

    if (s >= 0) {
      // x10 arcs over steps 0..3 (the phone alternates their height so neighbouring chips clear).
      const parts = [];
      for (let k = 0; k < 3; k++) {
        parts.push(hopSvg(pr, k, k + 1, { tone: 'accent', text: TIMES + '10', lift: L.P && k % 2 ? 50 : 24, draw: fresh === 0 }));
      }
      const arcs = join(...parts);
      svg += arcs.svg; over += arcs.over;

      // The 1,000 marker at step 3; its chip says more as the beats go on.
      const lift = L.P ? 112 : 82;
      const text3 = s === 0 ? '1,000' : s === 1 ? logHtml('1,000 = 10^3') : logHtml('log_10 1000 = 3');
      const m3 = this._marker(pr, 3, text3, lift, L, fresh === 0 ? 0.15 : fresh === 2 ? 0.3 : null);
      svg += `<g data-narr="step3">${m3.svg}</g>`;
      over += tagFirst(m3.over, 'step3');
      if (s >= 2) {
        const m6 = this._marker(pr, 6, logHtml('log_10 1000000 = 6'), L.P ? 196 : 82, L, fresh === 2 ? 0.8 : null);
        svg += `<g data-narr="tag6">${m6.svg}</g>`;
        over += tagFirst(m6.over, 'tag6');
      }
    }
    return { svg, over };
  }

  /** A pin at step k with a chip, the chip kept inside the stage (its width is estimated from the text). */
  _marker(pr, k, html, lift, L, pop) {
    const m = markerSvg(pr, k, { lift, pop: pop ?? undefined, tone: 'accent' });
    const plain = html.replace(/<[^>]*>/g, '');
    const half = (plain.length * 18 * 0.56 + 30) / 2;
    const x = Math.max(half + 6, Math.min(L.W - half - 6, pr.x(k)));
    const over = chip(html, x, pr.y - lift - 37, { tone: 'accent', math: true, cls: `nl-pchip${pop != null ? ' sv-pop' : ''}`, delay: pop ?? undefined });
    return { svg: m.svg, over };
  }
}
