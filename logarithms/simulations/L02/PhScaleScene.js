/**
 * PhScaleScene - one file, two mounts, told apart by beat count.
 * Picture: the times-10 ruler of [H+] (steps -14..0; phone -8..0) with its step row, the pH scale under it (pH k
 * sits under step -k), and a pH meter dipped in a beaker, its display reading the pH.
 * blk-l02-s05 (3 beats, steps 0-2):
 *   0: pure water, the meter reads pH 7 (ph7); the [H+] marker "[H+] = 10^-7" at step -7 (step-7); card pH = -log[H+].
 *   1: lemon juice (meter pH 2), its marker at step -2; three working lines (line1..line3), then the chip
 *      "1,00,000 x as many hydrogen ions".
 *   2: on the pH scale (phruler) an arrow to smaller pH, "smaller pH: x10 [H+] each step"; x10 hops from step -7 to
 *      step -2 and a "5 steps" bracket; lemon juice at pH 2 (ph2) and water both marked.
 * blk-l07-s07 (2 beats, steps 3-4):
 *   3: the meter reads pH 4; an arrow from pH 4 back up to step -4: "[H+] = 10^-4" (read the ruler backwards).
 *   4: card "log_b N = k means N = b^k" with the pH 4 example beside it.
 * No controls, no frame loop. Colours are tokens only. ASCII only.
 */
import { SvgScene, chip, fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, powersRulerSvg, powerMarkerSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { na, tagFirst, tagTop } from 'simulations/base/kit/SimNarration.js';
import { LOG_CAST_CSS, workingLines, logHtml } from '../shared/LogCast.js';

const MAP_A = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);   // blk-l02-s05
const MAP_B = [3, 4].map((i) => [{ idx: i, dwellMs: null }]);      // blk-l07-s07
const MINUS = '\u2212';
const TIMES = '\u00d7';
const SUP = (t) => `<sup class="sim-sup">${t}</sup>`;
const HP = `[H${SUP('+')}]`;
const tenTo = (k) => `10${SUP(MINUS + k)}`;
const LEMON = 'var(--sim-series-2)';
const WATER = 'var(--sim-water)';
const SOME = 'var(--sim-series-8)';

const LINES_L02 = [
  { math: '10^{-2} \u00f7 10^{-7} = 10^{-2-(-7)}', why: 'to divide powers of 10, subtract the powers' },
  { math: '= 10^5', why: 'work out the power' },
  { math: '= 100000', why: 'written out in full' },
];
const LINES_L07 = [
  { math: 'log_10[H^{+}] = -4', why: 'what pH 4 means' },
  { math: '[H^{+}] = 10^{-4}', why: 'log form to power form' },
];

const CSS = POWERS_RULER_CSS + LOG_CAST_CSS + `
.sv-stage .sv-chip:not(.sv-chip--big) { font-size: 18px; }
.sv-stage .sv-chip--big { font-size: 24px; }
.sv-stage .lc-m i { font-style: normal; }
.ph-cap { position: absolute; transform: translateY(-50%); white-space: nowrap; font: 700 17px var(--sim-font); color: var(--sim-label-muted); }
.ph-card { position: absolute; padding: 10px 18px 12px; border-radius: 16px; background: var(--sim-bg-surface);
  border: 2.5px solid color-mix(in oklab, var(--sim-label) 22%, transparent); box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-label) 14%, transparent); }
.ph-card__k { display: block; font: 800 17px var(--sim-font); letter-spacing: 0.06em; text-transform: uppercase; color: var(--sim-label-muted); margin-bottom: 4px; }
.ph-card__r { display: block; font: 600 var(--fs, 24px) var(--sim-font-display, var(--sim-font)); color: var(--sim-label); line-height: 1.4; white-space: nowrap; }
.ph-card__r--sm { --fs: 20px; color: var(--sim-label-muted); }
.ph-card--tight { padding: 8px 10px 10px; }
.ph-card--tight .ph-card__r { --fs: 20px; }
.ph-card--tight .ph-card__r--sm { --fs: 18px; }
.ph-card .sim-sup, .ph-card sup { font-size: max(17px, 0.66em); line-height: 0; vertical-align: 0.5em; }
.ph-card sub { font-size: max(17px, 0.62em); line-height: 0; vertical-align: -0.32em; }
.ph-card i { font-style: italic; }
.ph-disp { position: absolute; transform: translate(-50%, -50%); white-space: nowrap; font: 700 30px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.ph-x10 { position: absolute; transform: translate(-50%, -50%); white-space: nowrap; font: 800 17px var(--sim-font); color: var(--sim-accent); }
`;

export class PhScaleScene extends SvgScene {
  static BEAT_STEP_MAP = MAP_A;
  static BEAT_MAPS = { 3: MAP_A, 2: MAP_B };
  static WIDTH = 860;
  static HEIGHT = 410;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 652;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'A pH meter dipped in a beaker, and the times-10 ruler of the amount of hydrogen ions, [H+], with steps 0 down to minus 14. Under it the pH scale: pH k sits under step minus k. Pure water has [H+] = 10 to the minus 7, at step minus 7, so pH 7, from pH = minus log [H+]. Lemon juice has pH 2, [H+] = 10 to the minus 2: 10 to the minus 2 divided by 10 to the minus 7 is 10 to the 5, so lemon juice has 1,00,000 times as many hydrogen ions. Each step to a smaller pH multiplies [H+] by 10; lemon juice is 5 steps from water. Read backwards: pH 4 means [H+] = 10 to the minus 4, because log base b of N = k means N = b to the k.';

  css() { return CSS; }

  stageHeight(st) { return st.portrait ? 628 : 410; }

  testState() {
    const s = this.stepIndex;
    return { stage: s, mount: s >= 3 ? 'l07' : 'l02', meter: s === 0 ? 7 : s <= 2 ? 2 : 4 };
  }

  _layout(st) {
    const P = !!st.portrait, W = st.W;
    if (P) {
      return { P, W, kMin: -8, rX: 44, rPad: 22, rY: 522, capX: 4,
        meter: { x: 30, y: 6, w: 120, h: 72 }, beakA: { cx: 90, top: 96, w: 96, h: 78 }, beakB: { cx: 250, top: 104, w: 80, h: 70 },
        right: { x: 6, y: 216, w: W - 12 }, lift: 46, liftB: 96 };
    }
    return { P, W, kMin: -14, rX: 64, rPad: 30, rY: 292, capX: 8,
      meter: { x: 40, y: 6, w: 132, h: 88 }, beakA: { cx: 106, top: 114, w: 104, h: 96 }, beakB: { cx: 250, top: 128, w: 86, h: 82 },
      right: { x: 336, y: 6, w: W - 336 - 12 }, lift: 46, liftB: 92 };
  }

  /** A beaker with its liquid; the label chip under it. */
  _beaker(b, col, label, narr, labelY) {
    const x0 = b.cx - b.w / 2, x1 = b.cx + b.w / 2, y0 = b.top, y1 = b.top + b.h, lip = 8;
    const lq = y0 + b.h * 0.34;
    let svg = `<path d="M${x0 + 4} ${lq} H${x1 - 4} V${y1 - 12} Q${x1 - 4} ${y1 - 4} ${x1 - 12} ${y1 - 4} H${x0 + 12} Q${x0 + 4} ${y1 - 4} ${x0 + 4} ${y1 - 12} Z" ${fill(`color-mix(in oklab, ${col} 70%, transparent)`)}/>`;
    svg += `<path d="M${x0 + 4} ${lq} H${x1 - 4}" ${stroke(col, 3)}/>`;
    svg += `<path d="M${x0 - lip} ${y0} H${x0} V${y1 - 10} Q${x0} ${y1} ${x0 + 10} ${y1} H${x1 - 10} Q${x1} ${y1} ${x1} ${y1 - 10} V${y0} H${x1 + lip}" ${stroke('var(--sim-stroke)', 3)}/>`;
    svg += `<path d="M${x0 + 12} ${y0 + 14} V${y1 - 18}" ${stroke('color-mix(in oklab, var(--sim-glass) 70%, transparent)', 4)}/>`;
    const over = label ? tagFirst(chip(label, b.cx, labelY, { tone: 'plain' }), narr) : '';
    return { svg, over };
  }

  /** The pH meter: body, display reading pH k, a rod down into beaker A. */
  _meter(L, k, narr) {
    const m = L.meter, b = L.beakA, rx = b.cx;
    let svg = `<path d="M${rx} ${m.y + m.h} V${b.top + b.h - 22}" ${stroke('var(--sim-label-muted)', 6)}/>`;
    svg += `<circle cx="${rx}" cy="${b.top + b.h - 20}" r="7" ${fill('var(--sim-label-muted)')}/>`;
    svg += `<rect x="${m.x}" y="${m.y}" width="${m.w}" height="${m.h}" rx="16" ${fill('var(--sim-shape-alt)', 'stroke:var(--sim-stroke);stroke-width:2.5')}/>`;
    svg += `<rect${na(narr)} x="${m.x + 12}" y="${m.y + 12}" width="${m.w - 24}" height="${m.h - 24}" rx="10" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`;
    const over = `<span${na(narr)} class="ph-disp" style="left:${m.x + m.w / 2}px;top:${m.y + m.h / 2 + 1}px">pH ${k}</span>`;
    return { svg, over };
  }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex, fresh = this.arrivalStep();
    const l07 = s >= 3;
    let svg = '', over = '';

    // ---- the ruler, its step row and the pH scale under it ----
    const pr = powersRuler({ rect: { x: L.rX, y: L.rY - 60, w: L.W - L.rX - 6, h: 120 }, at: 0.5, base: 10, kMin: L.kMin, kMax: 0,
      labels: 'pow', zone: false, labelSize: 20, pad: L.rPad, steps: false });
    const ticks = pr.ticks.map((t) => ({ ...t, label: null, step: false }));
    const r = powersRulerSvg({ ...pr, ticks }, { steps: false });
    svg += r.svg; over += r.over;
    const sy = L.rY + 34, phTop = L.rY + 50, phH = 40, phMid = phTop + phH / 2;
    over += `<span class="ph-cap" style="left:${L.capX}px;top:${sy - 6}px">step</span>`;
    for (let k = L.kMin; k <= 0; k++) svg += `<text x="${pr.x(k).toFixed(1)}" y="${sy}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:17px">${k < 0 ? MINUS + -k : 0}</text>`;
    // pH scale: a band, pH k under step -k (b2: an arrowhead toward smaller pH)
    const bx0 = pr.x(L.kMin) - 20, bx1 = pr.x(0) + 20, arrow = s === 2;
    const marks = { 7: s <= 2 ? 'ph7' : '', 2: s >= 1 && s <= 2 ? 'ph2' : '', 4: l07 ? 'ph4' : '' };
    let band = `<rect x="${bx0.toFixed(1)}" y="${phTop}" width="${(bx1 - bx0).toFixed(1)}" height="${phH}" rx="12" ${fill(arrow ? 'color-mix(in oklab, var(--sim-warning) 22%, var(--sim-bg-surface))' : 'var(--sim-bg-surface)', `stroke:${arrow ? 'var(--sim-warning)' : 'var(--sim-stroke)'};stroke-width:2.5`)}/>`;
    if (arrow) band += `<path d="M${(bx1 + 4).toFixed(1)} ${phTop - 6} L${(bx1 + 18).toFixed(1)} ${phMid} L${(bx1 + 4).toFixed(1)} ${phTop + phH + 6} Z" ${fill('var(--sim-warning)')}/>`;
    let bandText = '';
    for (let k = 0; k <= -L.kMin; k++) {
      const x = pr.x(-k), on = (k === 7 && s <= 2) || (k === 2 && s >= 1 && s <= 2) || (k === 4 && l07);
      if (on) band += `<rect${na(marks[k])} x="${(x - 17).toFixed(1)}" y="${phTop + 4}" width="34" height="${phH - 8}" rx="9" ${fill('color-mix(in oklab, var(--sim-accent) 28%, transparent)', 'stroke:var(--sim-accent);stroke-width:2.5')}/>`;
      bandText += `<text${on ? na(marks[k]) : ''} x="${x.toFixed(1)}" y="${phMid + 7}" text-anchor="middle" style="fill:var(--sim-label);font-size:19px">${k}</text>`;
    }
    svg += `<g data-narr="phruler">${band}${bandText}</g>`;
    over += `<span data-narr="phruler" class="ph-cap" style="left:${L.capX}px;top:${phMid}px">pH</span>`;

    // ---- props: the meter and the beaker(s) ----
    const labY = L.beakA.top + L.beakA.h + 22;
    if (s === 0) {
      const a = this._beaker(L.beakA, WATER, 'pure water', '', labY);
      const m = this._meter(L, 7, 'ph7');
      svg += a.svg + m.svg; over += a.over + m.over;
    } else if (!l07) {
      const a = this._beaker(L.beakA, LEMON, 'lemon juice', s === 2 ? 'ph2' : '', labY);
      const b = this._beaker(L.beakB, WATER, 'water', '', labY);
      const m = this._meter(L, 2, s === 2 ? 'ph2' : '');
      svg += a.svg + b.svg + m.svg; over += a.over + b.over + m.over;
      over += tagFirst(chip('pH 7', L.beakB.cx, L.beakB.top - 22, { tone: 'plain', size: 'big' }), 'ph7');
    } else {
      const a = this._beaker(L.beakA, SOME, '', '', labY);
      const m = this._meter(L, 4, 'ph4');
      svg += a.svg + m.svg; over += a.over + m.over;
    }

    // ---- markers on the ruler ----
    const marker = (k, tone, narr, lift, pop) => {
      const mk = powerMarkerSvg(pr, 10 ** k, { text: `${HP} = ${tenTo(-k)}`, math: true, tone, lift, pop });
      return { svg: tagTop(mk.svg, narr), over: tagTop(mk.over, narr) };
    };
    const lift = s === 2 ? L.liftB : L.lift;
    const parts = [];
    if (s <= 2) {
      parts.push(marker(-7, 1, 'step-7', lift, fresh === 0 ? 0.5 : undefined));
    }
    if (s === 1 || s === 2) parts.push(marker(-2, 2, s === 2 ? 'ph2' : '', lift, fresh === 1 ? 0.3 : undefined));
    if (l07) parts.push(marker(-4, 'accent', 'step-4', L.lift, fresh === 3 ? 0.9 : undefined));
    const mk = join(...parts); svg += mk.svg; over += mk.over;

    // ---- the beat's words, top right (phone: under the props) ----
    const R = L.right;
    if (s === 0) {
      const w = L.P ? R.w : 330, x = L.P ? R.x : R.x + (R.w - w) / 2;
      over += `<div class="ph-card${fresh === 0 ? ' sv-pop' : ''}" style="left:${x}px;top:${R.y + (L.P ? 4 : 30)}px;width:${w}px${fresh === 0 ? ';--d:1s' : ''}">`
        + '<span class="ph-card__k">formula</span>'
        + `<span class="ph-card__r">pH = ${MINUS}log${HP}</span>`
        + `<span class="ph-card__r ph-card__r--sm">water: ${MINUS}log ${tenTo(7)} = 7</span></div>`;
    }
    if (s === 1) {
      // phone: the long reason would be cut, so line 1 says it shorter
      const lines = L.P ? [{ ...LINES_L02[0], why: 'divide: subtract the powers' }, ...LINES_L02.slice(1)] : LINES_L02;
      const wl = workingLines(R.x, R.y, R.w, lines, { size: L.P ? 20 : 22, stack: true, fresh: fresh === 1 ? 0 : null, narr: ['line1', 'line2', 'line3'] });
      over += wl.over;
      // beside lines 2 and 3 (their maths is short), clear of the markers on the ruler
      const cx = L.P ? L.W - 92 : R.x + R.w - 130, cy = L.P ? R.y + wl.height - 44 : R.y + wl.height - 34;
      over += chip(`1,00,000 ${TIMES} as many<br>hydrogen ions`, cx, cy, { tone: 2, math: true, cls: fresh === 1 ? 'sv-pop' : '', delay: fresh === 1 ? 1.4 : undefined });
    }
    if (s === 2) {
      const cx = L.P ? L.W / 2 : R.x + R.w / 2;
      over += tagFirst(chip(`smaller pH: ${TIMES}10 ${HP} each step`, cx, R.y + (L.P ? 24 : 40), { tone: 'warning', size: 'big', math: true, cls: fresh === 2 ? 'sv-pop' : '', delay: fresh === 2 ? 0.2 : undefined }), 'phruler');
      over += chip('smaller pH: more acidic', cx, R.y + (L.P ? 74 : 92), { tone: 'plain', cls: fresh === 2 ? 'sv-pop' : '', delay: fresh === 2 ? 0.5 : undefined });
      // x10 hops from step -7 to step -2, and the 5 steps bracket over them
      const ty = L.rY - 8;
      let hops = '', words = '';
      for (let k = -7; k < -2; k++) {
        const a = pr.x(k), b = pr.x(k + 1), m = (a + b) / 2;
        hops += `<path d="M${(a + 3).toFixed(1)} ${ty} Q${m.toFixed(1)} ${ty - 34} ${(b - 3).toFixed(1)} ${ty}" ${stroke('var(--sim-accent)', 3)}/>`
          + `<path d="M${(b - 3).toFixed(1)} ${ty} l-10 -5 l3 9 z" ${fill('var(--sim-accent)')}/>`;
        if (!L.P) words += `<span class="ph-x10" style="left:${m.toFixed(1)}px;top:${ty - 30}px">${TIMES}10</span>`;
      }
      const by = ty - (L.P ? 40 : 62), x7 = pr.x(-7), x2 = pr.x(-2);
      hops += `<path d="M${x7.toFixed(1)} ${by + 8} V${by} H${x2.toFixed(1)} V${by + 8}" ${stroke('var(--sim-label)', 2.5)}/>`;
      svg += `<g${fresh === 2 ? ' class="sv-pop" style="--d:0.8s"' : ''}>${hops}</g>`;
      over += words + chip(L.P ? `5 steps, ${TIMES}10 each` : '5 steps', (x7 + x2) / 2, by, { tone: 'accent', cls: fresh === 2 ? 'sv-pop' : '', delay: fresh === 2 ? 1 : undefined });
    }
    if (l07) {
      // pH 4 back up to step -4: read the ruler backwards
      const x = pr.x(-4);
      const ay0 = phTop - 2, ay1 = L.rY + 8;
      svg += `<g data-narr="step-4"${fresh === 3 ? ' class="sv-pop" style="--d:0.4s"' : ''}><path d="M${(x + 22).toFixed(1)} ${ay0} Q${(x + 40).toFixed(1)} ${(ay0 + ay1) / 2} ${(x + 8).toFixed(1)} ${ay1 + 4}" ${stroke('var(--sim-accent)', 4)}/>`
        + `<path d="M${(x + 5).toFixed(1)} ${ay1 + 1} l13 2 l-6 9 z" ${fill('var(--sim-accent)')}/></g>`;
    }
    if (s === 3) {
      const wl = workingLines(R.x, R.y + (L.P ? 0 : 6), R.w, LINES_L07, { size: L.P ? 20 : 22, stack: L.P, fresh: fresh === 3 ? 0 : null });
      over += wl.over;
      over += chip('read the ruler backwards', L.P ? L.W / 2 : R.x + R.w / 2, R.y + wl.height + (L.P ? 26 : 40), { tone: 'accent', cls: fresh === 3 ? 'sv-pop' : '', delay: fresh === 3 ? 1.2 : undefined });
    }
    if (s === 4) {
      const pop = fresh === 4;
      // two cards side by side (phone too: each about 180 px)
      const gap = L.P ? 10 : 14, w = L.P ? (R.w - gap) / 2 : 230;
      const x1 = R.x, x2 = R.x + w + gap, y2 = R.y + (L.P ? 0 : 20);
      over += `<div class="ph-card${L.P ? ' ph-card--tight' : ''}${pop ? ' sv-pop' : ''}" style="left:${x1}px;top:${R.y + (L.P ? 0 : 20)}px;width:${w}px${pop ? ';--d:0.2s' : ''}">`
        + '<span class="ph-card__k">one move</span>'
        + `<span class="ph-card__r">${logHtml('log_b N = k')}</span><span class="ph-card__r ph-card__r--sm">means</span><span class="ph-card__r">${logHtml('N = b^k')}</span></div>`;
      over += `<div class="ph-card${L.P ? ' ph-card--tight' : ''}${pop ? ' sv-pop' : ''}" style="left:${x2}px;top:${y2}px;width:${L.P ? w : R.w - w - gap}px${pop ? ';--d:0.6s' : ''}">`
        + '<span class="ph-card__k">example</span>'
        + `<span class="ph-card__r">log<sub>10</sub>${HP} = ${MINUS}4</span><span class="ph-card__r ph-card__r--sm">means</span><span class="ph-card__r">${HP} = ${tenTo(4)}</span></div>`;
    }
    return { svg, over };
  }
}
