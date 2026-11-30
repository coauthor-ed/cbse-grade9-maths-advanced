/**
 * PowerLadderScene - a real scale built on steps (blk-l01-s08, closing slide, 2 beats). The file name is kept;
 * the picture is the times-10 ruler of shaking.
 * Beat 0: the ruler, steps 0..8 numbered as steps (no amounts), a "magnitude 5" marker at step 5 (m5).
 * Beat 1: a "magnitude 7" marker at step 7 (m7); a bracket "2 steps" between them (gap); a chip "how many times
 * as strong?" with no answer (the next lesson's predict asks it).
 * Track and ticks are the kit powers ruler; the step numbers are drawn here as the ruler's labels.
 * Colours are tokens only. ASCII only.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, markerSvg, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, logRuler } from '../shared/LogCast.js';
import { tagFirst } from 'simulations/base/kit/SimNarration.js';

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);

const SCENE_CSS = `
.sv-stage .sv-chip.sv-chip--sm { font-size: 17px; }
.pls-cap { position: absolute; transform: translateX(-50%); font-weight: 800; color: var(--sim-label-muted); white-space: nowrap; line-height: 1.2; }
`;

export class PowerLadderScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static WIDTH = 740;
  static HEIGHT = 340;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 486;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'A times-10 ruler of shaking with steps numbered 0 to 8. An earthquake of magnitude 5 sits at step 5. A magnitude 7 earthquake sits at step 7, two steps above it. A question asks how many times as strong its shaking is.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    // Phone: the frame stays taller than 0.8 aspect, or the phone theatre would shrink it.
    return { P, W, rulerY: P ? 320 : 232, capY: P ? 12 : 14 };
  }

  stageHeight(st) { return st.portrait ? 486 : 340; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    const pr = powersRuler({ rect: { x: 0, y: L.rulerY - 60, w: L.W, h: 120 }, at: 0.5, base: 10, kMin: 0, kMax: 8,
      pad: L.P ? 40 : 70, zone: false, steps: false, labelSize: 20 });
    pr.ticks = pr.ticks.map((t) => ({ ...t, label: null }));
    let svg = logRuler(pr, { steps: false }).svg;
    let over = `<span class="pls-cap" style="left:${L.W / 2}px;top:${L.capY}px;font-size:${L.P ? 19 : 20}px">the times-10 ruler of shaking</span>`;

    // The step numbers are this ruler's labels (no amounts).
    const ly = pr.y + 42;
    for (let k = 0; k <= 8; k++) {
      const on = k === 5 || (s >= 1 && k === 7);
      svg += `<text x="${pr.x(k)}" y="${ly}" text-anchor="middle" style="fill:${on ? 'var(--sim-label)' : 'var(--sim-label-muted)'};font-size:20px;font-weight:${on ? 800 : 700}">${k}</text>`;
    }
    if (!L.P) svg += `<text x="${pr.x(0) - 34}" y="${ly}" text-anchor="end" style="fill:var(--sim-label-muted);font-size:18px;font-weight:700">step</text>`;

    const m5 = this._pin(pr, 5, 'magnitude 5', L.P ? 84 : 82, L, fresh === 0 ? 0.3 : null, 'accent');
    svg += `<g data-narr="m5">${m5.svg}</g>`;
    over += tagFirst(m5.over, 'm5');

    if (s >= 1) {
      const m7 = this._pin(pr, 7, 'magnitude 7', L.P ? 168 : 82, L, fresh === 1 ? 0.2 : null, 2);
      svg += `<g data-narr="m7">${m7.svg}</g>`;
      over += tagFirst(m7.over, 'm7');
      // The bracket under the step numbers, "2 steps".
      const xa = pr.x(5), xb = pr.x(7), by = ly + 16, pop = fresh === 1 ? ' class="sv-pop" style="--d:0.8s"' : '';
      svg += `<g data-narr="gap"${pop}><path d="M${xa} ${by - 8}Q${xa} ${by} ${xa + 10} ${by}L${xb - 10} ${by}Q${xb} ${by} ${xb} ${by - 8}" style="fill:none;stroke:var(--sim-accent);stroke-width:4;stroke-linecap:round"/></g>`;
      over += tagFirst(chip('2 steps', (xa + xb) / 2, by + 20, { tone: 'accent', size: 'sm', cls: fresh === 1 ? 'sv-pop' : '', delay: fresh === 1 ? 0.9 : undefined }), 'gap');
      // The question, with no answer.
      const q = 'how many times as strong?', half = (q.length * 18 * 0.56 + 30) / 2;
      const qx = L.P ? L.W / 2 : Math.max(half + 6, Math.min(L.W - half - 6, pr.x(6)));
      over += chip(q, qx, L.P ? 66 : 62, { tone: 'warning', cls: `nl-pchip${fresh === 1 ? ' sv-pop' : ''}`, delay: fresh === 1 ? 1.4 : undefined });
    }
    return { svg, over };
  }

  /** A pin at step k with its chip kept inside the stage (the width is estimated from the text). */
  _pin(pr, k, text, lift, L, pop, tone) {
    const m = markerSvg(pr, k, { lift, pop: pop ?? undefined, tone });
    const half = (text.length * 18 * 0.56 + 30) / 2;
    const x = Math.max(half + 6, Math.min(L.W - half - 6, pr.x(k)));
    return { svg: m.svg, over: chip(text, x, pr.y - lift - 37, { tone, cls: `nl-pchip${pop != null ? ' sv-pop' : ''}`, delay: pop ?? undefined }) };
  }
}
