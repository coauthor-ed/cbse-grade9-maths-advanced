/**
 * KilobyteBridgeScene - ten doublings make about 1000 (blk-l06-s04, 3 beats).
 * Two kit powers rulers on ONE shared scale, starting together at 1: the times-2 ruler (steps 0..10, 1 .. 1024)
 * over the times-10 ruler (steps 0..3, 1 .. 1000). Step k of the times-2 ruler sits where the times-10 ruler reads
 * k x 0.301, so step 10 (1024) lands about 2 px past step 3 (1000): a lens and a close-up panel show the gap.
 * Beat 0: both rulers, 1024 and 1000 lit, the close up (top10, bot3).
 * Beat 1: the 2 of the times-2 ruler lights and drops onto step 0.301 of the times-10 ruler; the chip
 *   "10 log 2 = 3 (about), so log 2 = 0.3 (about)" (mark2 on the label, the marker and its chip).
 * Beat 2: the chips "2^10 = 1024 bytes = 1 kibibyte" (kib) and "10^3 = 1000 bytes = 1 kilobyte".
 * Layout: landscape 680 wide (content-block side panel), portrait 380. Colours are tokens only. ASCII only.
 */
import { SvgScene, stroke, fill } from 'simulations/base/kit/SimSvg.js';
import { powersRuler, powersRulerSvg, powerMarkerSvg, join, POWERS_RULER_CSS } from 'simulations/base/kit/SimNumberLine.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const L2 = Math.log10(2);
const APPROX = '\u2248';
const r1 = (v) => (Math.round(v * 10) / 10).toString();
const TOP_TONE = 1, BOT_TONE = 2;

/** A chip span with the kit chip look and an optional focus id (accent or plain only). */
function kchip(html, x, y, o = {}) {
  const t = o.tone ?? 'accent';
  const look = t === 'plain' ? '' : `--c:var(--sim-${t});--ci:var(--sim-ink-on-${t}, var(--sim-bg-deep));`;
  const cls = ['sv-chip', 'kbs-chip', t === 'plain' ? 'sv-chip--plain' : '', o.pop != null ? 'sv-pop' : '', o.cls ?? ''].filter(Boolean).join(' ');
  return `<span${o.narr ? ` data-narr="${o.narr}"` : ''} class="${cls}" style="left:${r1(x)}px;top:${r1(y)}px;${look}${o.pop != null ? `--d:${o.pop}s` : ''}">${html}</span>`;
}
/** Rough chip width at the scene chip size (19 px), for keeping a chip inside the stage. */
const chipW = (chars) => chars * 10.2 + 28;
const sup = (b, e) => `${b}<sup class="sim-sup">${e}</sup>`;

const CSS = `
.sv-stage .kbs-chip { font-size: 19px; font-weight: 700; }
.sv-stage .kbs-chip .sim-sup { font-size: max(17px, 0.72em); line-height: 1; vertical-align: 0.45em; }
.kbs-name { position: absolute; font: 800 17px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; line-height: 1; }
.kbs-cap { position: absolute; font: 800 17px var(--sim-font); color: var(--sim-label-muted); white-space: nowrap; line-height: 1; }
.kbs-lab { position: absolute; transform: translate(-50%, -50%); font: 800 19px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap; line-height: 1; }
.kbs-lab small { font: 700 17px var(--sim-font); color: var(--sim-label-muted); margin-left: 6px; }
`;

export class KilobyteBridgeScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 680;
  static HEIGHT = 434;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 586;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'Two rulers on one shared scale, starting together at 1. The times-2 ruler has steps 0 to 10, reading 1, 2, 4 and so on up to 1024. The times-10 ruler below has steps 0 to 3, reading 1, 10, 100, 1000. Step 10 of the times-2 ruler, 1024, lands just past step 3 of the times-10 ruler, 1000; a close up shows the small gap. Then the 2 of the times-2 ruler sits at step 0.301 of the times-10 ruler: 10 log 2 is about 3, so log 2 is about 0.3. Last, 2 to the power 10 is 1024 bytes, one kibibyte, while 10 cubed is 1000 bytes, one kilobyte.';

  css() { return POWERS_RULER_CSS + CSS; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    const pad = P ? 26 : 30, x0 = pad;
    const u = (W - 2 * pad) / (10 * L2);          // px per times-10 step (one unit of log10)
    const T1 = 68, T2 = 180;                       // the two tracks
    const lens = { x: x0 + 3 * u - 26, y: T1 - 22, w: 52, h: T2 + 44 - (T1 - 22) };
    const panel = P ? { x: 12, y: 284, w: W - 24, h: 150 } : { x: 352, y: 236, w: W - 360, h: 170 };
    const chipX0 = 8, chipW0 = P ? W - 16 : 336;
    const rows = P ? [462, 502, 542] : [292, 334, 376];
    return { P, W, pad, x0, u, T1, T2, lens, panel, chipX0, chipW0, rows, markY: T2 + 72 };
  }

  stageHeight(st) { return st.portrait ? 562 : 410; }

  _rulers(L) {
    const size = 18;
    const top = powersRuler({ rect: { x: 0, y: L.T1 - 60, w: L.x0 + 10 * L2 * L.u + L.pad, h: 120 }, at: 0.5, base: 2, kMin: 0, kMax: 10,
      zone: false, pad: L.pad, labelSize: size, steps: 'above' });
    const bot = powersRuler({ rect: { x: 0, y: L.T2 - 60, w: L.x0 + 3 * L.u + L.pad, h: 120 }, at: 0.5, base: 10, kMin: 0, kMax: 3,
      zone: false, pad: L.pad, labelSize: size, steps: 'above' });
    // Labels by hand, so 2 (step 1) and 1024 (step 10) always show: phone keeps every other label past 32.
    const keep = L.P ? new Set([0, 1, 2, 3, 4, 5, 6, 8, 10]) : null;
    for (const tk of top.ticks) { tk.label = !keep || keep.has(tk.v) ? String(2 ** tk.v) : null; tk.step = true; }
    for (const tk of bot.ticks) { tk.label = String(10 ** tk.v); tk.step = true; }
    return { top, bot };
  }

  testState() {
    const L = this._layout(this.sv), { top, bot } = this._rulers(L);
    return {
      stage: this.stepIndex ?? 0,
      x1024: top.x(10), x1000: bot.x(3), gapPx: top.x(10) - bot.x(3),
      x2: top.x(1), x0301: bot.xOf(2),
      labels: { two: top.ticks[1].label, k1024: top.ticks[10].label, k1000: bot.ticks[3].label },
    };
  }

  /** The close up: both ruler ends magnified, 1024 a little right of 1000. */
  _closeUp(L) {
    const p = L.panel, out = [];
    let over = '';
    out.push(`<rect x="${r1(p.x)}" y="${r1(p.y)}" width="${r1(p.w)}" height="${r1(p.h)}" rx="14" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`);
    over += `<span class="kbs-cap" style="left:${r1(p.x + 14)}px;top:${r1(p.y + 12)}px">close up</span>`;
    const lo = 3 - 0.016, hi = 10 * L2 + 0.016;      // log10 range shown
    const i0 = p.x + 20, i1 = p.x + p.w - 20;
    const zx = (v) => i0 + (v - lo) / (hi - lo) * (i1 - i0);
    const ya = p.y + 62, yb = p.y + p.h - 48;
    const xa = zx(10 * L2), xb = zx(3);
    // the two ruler ends: the times-2 ruler stops at 1024, the times-10 ruler at 1000
    out.push(`<rect x="${r1(i0 - 10)}" y="${r1(ya - 5)}" width="${r1(xa - i0 + 10)}" height="10" rx="5" ${fill(`var(--sim-series-${TOP_TONE})`)}/>`);
    out.push(`<rect x="${r1(i0 - 10)}" y="${r1(yb - 5)}" width="${r1(xb - i0 + 10)}" height="10" rx="5" ${fill(`var(--sim-series-${BOT_TONE})`)}/>`);
    out.push(`<line x1="${r1(xb)}" y1="${r1(ya - 18)}" x2="${r1(xb)}" y2="${r1(yb + 14)}" ${stroke('var(--sim-label-muted)', 2, 'stroke-dasharray:5 5')}/>`);
    out.push(`<g data-narr="top10"><rect x="${r1(xa - 2.5)}" y="${r1(ya - 14)}" width="5" height="28" rx="2.5" ${fill('var(--sim-label)')}/></g>`);
    out.push(`<g data-narr="bot3"><rect x="${r1(xb - 2.5)}" y="${r1(yb - 14)}" width="5" height="28" rx="2.5" ${fill('var(--sim-label)')}/></g>`);
    // the gap between them, an accent bracket
    const gy = (ya + yb) / 2;
    out.push(`<path d="M${r1(xb)} ${r1(gy)}H${r1(xa)}" ${stroke('var(--sim-accent)', 4)}/>`);
    over += `<span data-narr="top10" class="kbs-lab" style="left:${r1(Math.min(xa + 8, i1 - 50))}px;top:${r1(ya - 30)}px">1024<small>step 10</small></span>`;
    over += `<span data-narr="bot3" class="kbs-lab" style="left:${r1(Math.max(xb - 30, i0 + 40))}px;top:${r1(yb + 30)}px">1000<small>step 3</small></span>`;
    over += `<span class="kbs-cap" style="left:${r1(xa + 12)}px;top:${r1(gy - 9)}px">just past</span>`;
    return { svg: out.join(''), over };
  }

  paint(st) {
    const L = this._layout(st), s = this.stepIndex ?? 0, fresh = this.arrivalStep();
    const { top, bot } = this._rulers(L);
    const parts = [];
    let over = '';
    over += `<span class="kbs-name" style="left:8px;top:${L.T1 - 66}px">times-2 ruler</span>`;
    over += `<span class="kbs-name" style="left:${r1(top.x(1) + 14)}px;top:${L.T2 - 66}px">times-10 ruler</span>`;
    // starting together at 1: a dashed line through both 1 ticks
    parts.push({ svg: `<line x1="${r1(L.x0)}" y1="${r1(L.T1)}" x2="${r1(L.x0)}" y2="${r1(L.T2)}" ${stroke('var(--sim-label-muted)', 2, 'stroke-dasharray:5 5')}/>`, over: '' });
    parts.push(powersRulerSvg(top, { tone: TOP_TONE, arrows: false, lit: s >= 1 ? [1, 10] : [10], stepNarr: { 1: 'mark2', 10: 'top10' } }));
    parts.push(powersRulerSvg(bot, { tone: BOT_TONE, arrows: false, lit: [3], stepNarr: { 3: 'bot3' } }));
    // the lens round the two ends, and the close up it opens
    const z = L.lens;
    parts.push({ svg: `<rect x="${r1(z.x)}" y="${r1(z.y)}" width="${r1(z.w)}" height="${r1(z.h)}" rx="14" ${stroke('var(--sim-accent)', 2.5, 'stroke-dasharray:7 6')}/>`
      + `<path d="M${r1(z.x + z.w / 2)} ${r1(z.y + z.h)}L${r1(L.P ? z.x + z.w / 2 : L.panel.x + L.panel.w - 40)} ${r1(L.panel.y)}" ${stroke('var(--sim-accent)', 2.5, 'stroke-dasharray:7 6')}/>`, over: '' });
    parts.push(this._closeUp(L));

    if (s >= 1) {
      // the 2 of the times-2 ruler, read on the times-10 ruler: step 0.301
      const x2 = top.x(1), pop = fresh === 1 ? 0.2 : undefined;
      parts.push({ svg: `<g data-narr="mark2"><line x1="${r1(x2)}" y1="${r1(L.T1 + 8)}" x2="${r1(x2)}" y2="${r1(L.T2)}" ${stroke('var(--sim-accent)', 3, 'stroke-dasharray:6 5')}/></g>`, over: '' });
      const m = powerMarkerSvg(bot, 2, { below: true, lift: 34, tone: 'accent', pop });
      parts.push({ svg: `<g data-narr="mark2">${m.svg}</g>`, over: '' });
      const txt = 'step 0.301 on the times-10 ruler', w = chipW(txt.length);
      over += kchip(txt, Math.max(m.x, L.chipX0 + w / 2), L.markY, { narr: 'mark2', pop });
      const t1 = `10 log 2 ${APPROX} 3, so log 2 ${APPROX} 0.3`;
      over += kchip(t1, L.chipX0 + Math.min(L.chipW0, chipW(t1.length)) / 2, L.rows[0], { tone: 'plain', pop: fresh === 1 ? 0.6 : undefined });
    }
    if (s >= 2) {
      const pop = fresh === 2;
      const t2 = `${sup(2, 10)} = 1024 bytes = 1 kibibyte`, t3 = `${sup(10, 3)} = 1000 bytes = 1 kilobyte`;
      over += kchip(t2, L.chipX0 + chipW(29) / 2, L.rows[1], { narr: 'kib', pop: pop ? 0.2 : undefined });
      over += kchip(t3, L.chipX0 + chipW(29) / 2, L.rows[2], { tone: 'plain', pop: pop ? 0.5 : undefined });
    }
    const out = join(...parts);
    return { svg: out.svg, over: over + out.over };
  }
}
