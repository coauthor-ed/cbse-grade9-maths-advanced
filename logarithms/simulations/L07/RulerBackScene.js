/**
 * RulerBackScene - read log_3(2x+1) = 2 backwards on the times-3 ruler (blk-l07-s01, 3 beats).
 * Beat 0: the first line; the times-3 ruler, steps 0..3 labelled 1, 3, 9, 27 (ruler); the chip "2x+1" slides
 * from step 0 onto step 2 and the 9 under step 2 lights (step2).
 * Beat 1: four working lines write in, each with its reason (line1..line4); a 9 flies from the ruler into
 * line 2, where it stays lit.
 * Beat 2: x = 4 drops into the first line (the number inside reads 9); the chip on the ruler becomes
 * 2(4)+1 = 9 and keeps step 2 with a tick; the check row ticks (check).
 * Layout: landscape (side panel): card and ruler in a left column, lines on the right; portrait: card, ruler, lines
 * top to bottom. The stage height is fixed (the tallest beat). No "no place" box:
 * nothing on this slide is 0 or negative. Colours are tokens only. ASCII only.
 */
import { SvgScene, chip } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, powerMarkerSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, LOG_TONE, workingLines, equationCard, insideCheck, logRuler, logHtml } from '../shared/LogCast.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const EQ = 'log_3({{2x+1}}) = 2';
const LINES = [
  { math: '2x+1 = 3^2', why: 'log form to power form' },
  { math: '2x+1 = [[9]]', why: 'step 2 of the ruler' },
  { math: '2x = 8', why: 'take 1 from both sides' },
  { math: 'x = 4', why: 'divide both sides by 2' },
];
const LINE_IDS = ['line1', 'line2', 'line3', 'line4'];
const CHECKS = [{ label: 'x = 4:', math: '2(4)+1 = 9, log_3 9 = 2', mark: 'ok', why: 'inside is positive', narr: 'check' }];

const SCENE_CSS = `
.rbs-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.sv-stage .rbs-slide { animation: rbs-slide 0.9s cubic-bezier(0.3, 0.7, 0.3, 1) both; animation-delay: 0.2s; }
@keyframes rbs-slide { from { translate: var(--from, 0px) 0; } to { translate: 0 0; } }
.sv-stage .rbs-fly { animation: rbs-fly 1.3s ease-in-out both; animation-delay: 0.45s; pointer-events: none; }
@keyframes rbs-fly { 0% { translate: 0 0; opacity: 0; } 12% { opacity: 1; } 70% { translate: var(--dx) var(--dy); opacity: 1; } 100% { translate: var(--dx) var(--dy); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .sv-stage .rbs-slide { animation: none; } .sv-stage .rbs-fly { display: none; } }
`;

export class RulerBackScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 860;
  static HEIGHT = 410;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 690;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'The equation log base 3 of 2x plus 1 equals 2. A times-3 ruler with steps 0 to 3 reads 1, 3, 9, 27. The number 2x plus 1 sits at step 2, which reads 9. Four numbered working lines: 2x plus 1 equals 3 squared; 2x plus 1 equals 9; 2x equals 8; x equals 4. The check in the first line: 2 times 4 plus 1 is 9, and log base 3 of 9 is 2, so x equals 4 stands.';

  css() { return POWERS_RULER_CSS + LOG_CAST_CSS + SCENE_CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W, size = P ? 19 : 22, cardSize = P ? 24 : 28;
    if (!P) {
      // Landscape (content-block side panel, 2.1:1, so the panel is about 0.6 of the column at 1280x720 and the scene
      // reads at about 0.85): card over ruler in a left column, the working lines on the right, centred.
      const H = 410, colW = 340, lsize = 24;
      const lw = W - colW - 20, lx = colW + 10;
      const h = workingLines(lx, 0, lw, LINES, { size: lsize, stack: false, checks: CHECKS }).height;
      return { P, W, H, size: lsize, stack: false, cardSize, cx: colW / 2, rulerY: H - 74, rRect: { x: 56, w: colW - 56 },
        lx, lw, linesY: Math.round((H - h) / 2), bottom: H };
    }
    const cardH = equationCard(W / 2, 4, EQ, { rows: [{ root: 'x = 4', values: ['9'] }], size: cardSize }).height;
    const rulerY = 4 + cardH + (P ? 108 : 104);
    const lw = P ? W - 8 : Math.min(W - 40, 600), lx = (W - lw) / 2;
    const linesY = rulerY + (P ? 84 : 88);
    const h = workingLines(lx, linesY, lw, LINES, { size, checks: CHECKS }).height;
    return { P, W, size, stack: lw < 470, cardSize, cx: W / 2, rulerY, rRect: { x: 0, w: W }, lx, lw, linesY, bottom: linesY + h + 14 };
  }

  stageHeight(st) { return this._layout(st).bottom; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    const solved = s >= 2;

    const rows = solved ? [{ root: 'x = 4', state: 'kept', values: ['9'], marks: ['ok'], valueNarr: 'check' }] : [];
    let over = equationCard(L.cx, 4, EQ, { rows, size: L.cardSize, fresh: fresh === 2 ? 0 : null, freshRoot: fresh === 2 ? 0 : null }).over;

    // The ruler: the label row starts right of a "step" caption in landscape.
    const pr = powersRuler({ rect: { x: L.rRect.x, y: L.rulerY - 60, w: L.rRect.w, h: 120 }, at: 0.5, base: 3, kMin: 0, kMax: 3,
      labelSize: L.P ? 21 : 22, zone: false });
    const ruler = logRuler(pr, { stepWord: L.P ? null : 'step' });
    const parts = [{ svg: `<g data-narr="ruler">${ruler.svg}</g>`, over: ruler.over }];

    // The 9 under step 2 lights (after the chip has slid there on beat 0).
    const lab = ruler.at.label[2], size = pr.labelSize, bw = size * 0.62 + 30, bh = size + 16;
    const pop = fresh === 0 ? ' class="sv-pop"' : '', popD = fresh === 0 ? '--d:1.05s;' : '';
    parts.unshift({ svg: `<rect data-narr="step2"${pop} x="${(lab.x - bw / 2).toFixed(1)}" y="${(lab.y - bh / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="10"`
      + ` style="${popD}fill:color-mix(in oklab, var(--sim-accent) 24%, transparent);stroke:var(--sim-accent);stroke-width:2.5"/>`, over: '' });

    if (!solved) {
      // The number inside, 2x+1, at step 2; beat 0 slides it there from step 0.
      const m = powerMarkerSvg(pr, 9, { text: logHtml('2x+1'), math: true, tone: LOG_TONE.inside, lift: 50 });
      if (fresh === 0) {
        // the pin and its chip slide together from step 0 (a group each; the chip's group is a 0x0 anchor)
        const from = `--from:${(pr.x(0) - pr.x(2)).toFixed(1)}px`;
        parts.push({ svg: `<g class="rbs-slide" style="${from}">${m.svg}</g>`, over: `<div class="rbs-grp rbs-slide" style="${from}">${m.over}</div>` });
      } else parts.push(m);
    } else {
      parts.push(insideCheck(pr, 9, { math: '2(4)+1 = 9', lift: 50, pop: fresh === 2 ? 0.6 : undefined, narr: 'check' }));
    }

    if (s >= 1) {
      const wl = workingLines(L.lx, L.linesY, L.lw, LINES, {
        size: L.size, stack: L.stack, fresh: fresh === 1 ? 0 : null, narr: LINE_IDS,
        checks: solved ? CHECKS : [], checkFresh: fresh === 2 ? 0 : null,
      });
      over += wl.over;
      if (fresh === 1) {
        // A 9 flies from the ruler's step 2 into line 2 (it lands where line 2's lit 9 sits).
        const stack = L.stack, rowH = stack ? Math.round(L.size * 1.6 + 26) : Math.round(L.size * 1.85);
        const tx = L.lx + L.size * 1.45 + 12 + L.size * 3.37, ty = L.linesY + rowH + (stack ? L.size * 0.9 : rowH / 2);
        over += `<div class="rbs-grp" data-narr-hide="" style="--dx:${(tx - lab.x).toFixed(1)}px;--dy:${(ty - lab.y).toFixed(1)}px">`
          + `${chip('9', lab.x, lab.y, { tone: 'accent', cls: 'rbs-fly' })}</div>`;
      }
    }
    const out = join(...parts);
    return { svg: out.svg, over: over + out.over };
  }
}
