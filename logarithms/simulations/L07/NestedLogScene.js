/**
 * NestedLogScene - L07 n02 "A log inside a log" (2 beats). log_2(log_3 x) = 2.
 * Two stacked panels make the nesting visible: the outer panel (outside log, the times-2 ruler) and under
 * it the inner panel (inside log, the times-3 ruler, tinted like the card's number inside).
 * Beat 0: the outer panel (data-narr outer): the number inside, log_3 x, pinned at step 2; step 2 reads 4 (lit).
 * Line 1: log_3 x = 2^2 = 4.
 * The inner panel and its bare times-3 ruler stand unlit from beat 0 (so the lower stage is never empty).
 * Beat 1: an arrow carries that 4 down to step 4 of the inner times-3 ruler (inner): step 4 reads 81 (lit).
 * Line 2: x = 3^4 = 81; the check row under "check in the first line" (check).
 * Both rulers end at the same x, so the 4 drops straight down. Nothing runs (CONTINUOUS false): pops, the
 * arrow draw and write-ins are CSS on the paint that starts the beat. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { tagTop } from 'simulations/base/kit/SimNarration.js';
import { powersRuler, powerMarkerSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { LOG_CAST_CSS, LOG_TONE, workingLines, equationCard, logRuler, logHtml } from '../shared/LogCast.js';

const MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);
const EQ = 'log_2({{log_3 x}}) = 2';
const L1 = { math: 'log_3 x = 2^2 = 4', why: 'undo the outside log' };
const L2 = { math: 'x = 3^4 = 81', why: 'undo the inside log' };
const CHECKS = [{ label: 'x = 81:', math: 'log_3 81 = 4, log_2 4 = 2', mark: 'ok', narr: 'check' }];

/** A rimmed panel (flat fill, solid lip). tint: a series number, or null for the plain surface. */
function panelSvg(x, y, w, h, tint) {
  const rim = tint ? `var(--sim-series-${tint})` : 'color-mix(in oklab, var(--sim-label) 24%, transparent)';
  const bg = tint ? `color-mix(in oklab, var(--sim-series-${tint}) 9%, var(--sim-bg-surface))` : 'var(--sim-bg-surface)';
  const lip = tint ? `color-mix(in oklab, var(--sim-series-${tint}) 45%, transparent)` : 'color-mix(in oklab, var(--sim-label) 14%, transparent)';
  return `<rect x="${x}" y="${y + 4}" width="${w}" height="${h}" rx="18" style="fill:${lip}"/>`
    + `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" style="fill:${bg};stroke:${rim};stroke-width:2.5"/>`;
}

export class NestedLogScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP };
  static WIDTH = 800;
  static HEIGHT = 398;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 764;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'The first line: log base 2 of log base 3 of x equals 2. The outer panel, the outside log, holds a times-2 ruler with steps 0, 1, 2 reading 1, 2, 4; the number inside, log base 3 of x, is pinned at step 2, which reads 4. Line 1: log base 3 of x equals 2 squared, which is 4. An arrow carries the 4 down into the inner panel, the inside log: a times-3 ruler with steps 0 to 4 reading 1, 3, 9, 27, 81; step 4 reads 81. Line 2: x equals 3 to the 4, which is 81. The check in the first line: log base 3 of 81 is 4, and log base 2 of 4 is 2.';

  css() {
    return POWERS_RULER_CSS + LOG_CAST_CSS + `
.nl2-grp { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.nl2-kick { position: absolute; white-space: nowrap; font: 800 17px var(--sim-font); letter-spacing: 0.05em; text-transform: uppercase; color: var(--sim-label-muted); }
.nl2-kick b { color: var(--sim-label); font-weight: 800; }
`;
  }

  _layout(st) {
    const P = st.portrait, W = st.W;
    if (P) {
      const size = 19, cardSize = 21;
      const cardH = equationCard(W / 2, 4, EQ, { size: cardSize }).height;
      const px = 4, pw = W - 2 * px;
      const lx = px + 10, lw = pw - 30 - 40;
      const rowH = workingLines(0, 0, lw, [L1], { size }).height;
      const p1 = 4 + cardH + 10;
      const y1 = p1 + 128;
      const line1Y = y1 + 78;
      const p1h = line1Y + rowH + 10 - p1;
      const p2 = p1 + p1h + 40;
      const y2 = p2 + 92;
      const line2Y = y2 + 50;
      const p2h = line2Y + rowH + 10 - p2;
      const checksY = p2 + p2h + 12;
      const H = checksY + workingLines(0, 0, pw - 20, [], { size, checks: CHECKS }).height + 12;
      return { P, W, size, cardSize, px, pw, lx, lw, p1, y1, line1Y, p1h, p2, y2, line2Y, p2h, checksY, H,
        cx: W / 2, pad: 40, ckW: pw - 20, pinLift: 50 };
    }
    // Landscape (side panel, height-bound): the first line and the working in a left column; the two
    // panels, outer over inner, in a right column, so the 4 still drops straight down.
    const size = 22, cardSize = 24, lx = 10, lw = 340;
    const px = lx + lw + 14, pw = W - px - 8;
    const cardH = equationCard(0, 4, EQ, { size: cardSize }).height;
    const rowH = workingLines(0, 0, lw, [L1], { size }).height;
    const line1Y = 4 + cardH + 14, line2Y = line1Y + rowH, checksY = line2Y + rowH;
    const p1 = 4, y1 = p1 + 118, p1h = 200;
    const p2 = p1 + p1h + 24, y2 = p2 + 88, p2h = 136;
    const H = Math.max(p2 + p2h + 10, checksY + workingLines(0, 0, lw, [], { size, checks: CHECKS }).height + 8);
    return { P, W, size, cardSize, px, pw, lx, lw, p1, y1, line1Y, p1h, p2, y2, line2Y, p2h, checksY, H,
      cx: lx + lw / 2, pad: 56, ckW: lw, pinLift: 40 };
  }

  stageHeight(st) { return this._layout(st).H; }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    const pad = L.pad, ls = L.P ? 18 : 20;
    const card = equationCard(L.cx, 4, EQ, { size: L.cardSize });

    // outer panel: the outside log on the times-2 ruler
    const pr1 = powersRuler({ rect: { x: L.px, y: L.y1 - 60, w: L.pw, h: 120 }, at: 0.5, base: 2, kMin: 0, kMax: 2, zone: false, pad, labelSize: ls });
    const a0 = fresh === 0;
    const outer = join(
      logRuler(pr1, { lit: [2], stepWord: L.P ? null : 'step' }),
      powerMarkerSvg(pr1, 4, { text: logHtml('log_3 x'), math: true, tone: LOG_TONE.inside, lift: L.pinLift, pop: a0 ? 0.4 : undefined }),
    );
    const k1 = `<span class="nl2-kick" style="left:${L.px + 16}px;top:${L.p1 + 12}px"><b>outside log</b>: the times-2 ruler</span>`;
    const w1 = workingLines(L.lx, L.line1Y, L.lw, [L1], { size: L.size, fresh: a0 ? 0 : null });
    let svg = `<g data-narr="outer">${panelSvg(L.px, L.p1, L.pw, L.p1h, null)}${outer.svg}</g>`;
    let over = card.over + tagTop(k1 + outer.over, 'outer') + w1.over;

    // inner panel: the inside log on the times-3 ruler; bare and unlit until beat 1 names it
    const pr2 = powersRuler({ rect: { x: L.px, y: L.y2 - 60, w: L.pw, h: 120 }, at: 0.5, base: 3, kMin: 0, kMax: 4, zone: false, pad, labelSize: ls, steps: 'above' });
    const k2 = `<span class="nl2-kick" style="left:${L.px + 16}px;top:${L.p2 + 12}px"><b>inside log</b>: the times-3 ruler</span>`;
    if (s === 0) {
      const bare = logRuler(pr2, {});
      svg += panelSvg(L.px, L.p2, L.pw, L.p2h, LOG_TONE.inside) + bare.svg;
      over += k2 + bare.over;
    } else {
      const a1 = fresh === 1;
      const inner = logRuler(pr2, { lit: [4] });
      const xo = pr1.x(2), xi = pr2.x(4), sy = L.y2 - 35;
      // the 4 read off the outer ruler drops to step 4 of the inner one
      const ay0 = L.y1 + 76, ay1 = sy - 22;
      const arrow = `<path d="M${xo} ${ay0}L${xi} ${ay1}" pathLength="1" class="${a1 ? 'sv-draw' : ''}" style="fill:none;stroke:var(--sim-accent);stroke-width:4;stroke-linecap:round;stroke-dasharray:${a1 ? '1' : '0.06 0.05'};--len:1;--dur:0.6s"/>`
        + `<path d="M${xi - 10} ${ay1 - 12}L${xi} ${ay1 + 2}L${xi + 10} ${ay1 - 12}Z" class="${a1 ? 'sv-pop' : ''}" style="fill:var(--sim-accent);--d:0.55s"/>`;
      const ring = `<circle cx="${xi}" cy="${sy}" r="15" class="${a1 ? 'sv-pop' : ''}" style="fill:color-mix(in oklab, var(--sim-accent) 22%, transparent);stroke:var(--sim-accent);stroke-width:3;--d:0.7s"/>`;
      const w2 = workingLines(L.lx, L.line2Y, L.lw, [L2], { size: L.size, fresh: a1 ? 0 : null, start: 2 });
      svg += `<g data-narr="inner">${panelSvg(L.px, L.p2, L.pw, L.p2h, LOG_TONE.inside)}${ring}${inner.svg}${arrow}</g>`;
      over += tagTop(k2 + inner.over, 'inner') + w2.over;
      over += workingLines(L.lx, L.checksY, L.ckW, [], { size: L.size, checks: CHECKS, checkFresh: a1 ? 0 : null }).over;
    }
    return { svg, over };
  }
}
