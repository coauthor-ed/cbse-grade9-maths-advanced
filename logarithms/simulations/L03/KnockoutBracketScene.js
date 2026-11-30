/**
 * KnockoutBracketScene - L03 s01 hook (3 beats): a 32-team cricket knockout, one round a day.
 * The bracket is mirrored top and bottom: 16 team badges along the top edge, 16 along the bottom, and each
 * round moves the winners one row in towards the trophy in the middle. The upper badge of every pair wins
 * (the teams have no names: only the halving matters).
 * Beat 0: the 32-team bracket, unplayed (bracket); the chip "32 teams". No counter, no button yet.
 * Beat 1: the day counter (counter) and the "play round" button, woven into the middle band. Each tap plays a
 *         round: 32, 16, 8, 4, 2, 1. The counter stops at day 5 and the champion takes the trophy.
 * Beat 2: the finished bracket, day 5 (no button).
 * The bracket drawing is exported (lowercase helpers) for KnockoutBracketScene-64.js. Colours are tokens only.
 * ASCII only.
 */
import { SvgScene, shade, glossOf } from 'simulations/base/kit/SimSvg.js';

const TEAMS = 32;
const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const f1 = (v) => v.toFixed(1);

/** Rounds n teams need (n a power of two). */
export const koRoundsOf = (n) => Math.round(Math.log2(n));

/** Rounds team t survives (trailing zero bits; team 0 is the champion). */
function winsOf(t, R) { let z = 0; while (z < R && t % 2 ** (z + 1) === 0) z += 1; return z; }

/**
 * koGeometry(box, n, orient): slot positions for an n-team mirrored bracket in box { x, y, w, h }.
 * orient 'v': leaves along the top and bottom edges, rounds move in vertically; 'h': leaves down the left and
 * right edges. slot(k, i): round k (0 = the leaves), slot i in 0 .. n / 2^k - 1; k >= R is the centre.
 */
export function koGeometry(box, n, orient = 'v') {
  const R = koRoundsOf(n), half = n / 2, V = orient === 'v';
  const len = V ? box.w : box.h, depth = (V ? box.h : box.w) / 2;
  const du = len / half, dv = depth / R;
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  const pt = (u, v, a) => (V ? { x: box.x + u, y: a ? box.y + v : box.y + box.h - v } : { x: a ? box.x + v : box.x + box.w - v, y: box.y + u });
  const slot = (k, i) => {
    if (k >= R) return { x: cx, y: cy };
    const m = n / 2 ** k, a = i < m / 2, j = a ? i : i - m / 2;
    return pt((j + 0.5) * du * 2 ** k, k * dv, a);
  };
  const r = Math.max(4, Math.min(13, du * 0.36, dv * 0.4));
  return { R, V, du, dv, r, cx, cy, slot };
}

/** The trophy at the centre (flat gold, one darker gold), scale s. */
export function koTrophySvg(cx, cy, s = 1, o = {}) {
  const gold = 'var(--sim-gold)', deep = shade('var(--sim-gold)', 70);
  const pad = `color-mix(in oklab, var(--sim-gold) 24%, var(--sim-bg-surface))`;
  return `<g class="ko-cup${o.cls ? ' ' + o.cls : ''}" transform="translate(${f1(cx)},${f1(cy)}) scale(${s})" aria-hidden="true">`
    + (o.disc === false ? '' : `<circle cx="0" cy="1.5" r="15" style="fill:${deep}"/><circle cx="0" cy="0" r="15" style="fill:${pad};stroke:${gold};stroke-width:2.5"/>`)
    + `<path d="M-6,-10.6 c-3.7,0.3 -4,4.4 -0.9,5.1 M6,-10.6 c3.7,0.3 4,4.4 0.9,5.1" style="fill:none;stroke:${gold};stroke-width:2;stroke-linecap:round"/>`
    + `<path d="M-6.5,-11 h13 v1.2 c0,6 -2.9,8.6 -6.5,8.6 c-3.6,0 -6.5,-2.6 -6.5,-8.6 z" style="fill:${gold}"/>`
    + `<path d="M-1.9,-1.8 h3.8 v4.8 h-3.8 z" style="fill:${deep}"/>`
    + `<path d="M-6,3 h12 l-1.5,4.4 h-9 z" style="fill:${deep}"/></g>`;
}

/**
 * koBracketSvg(G, n, day, o): the bracket after `day` rounds as SVG markup (paths, empty slots, badges).
 * o.fresh: the badges that moved this paint pop in. o.trophy (true): the trophy waits at the centre until the
 * champion takes it. o.narr: focus id on the whole group.
 */
export function koBracketSvg(G, n, day, o = {}) {
  const { R, V, slot, r } = G;
  let lines = '', won = '', rings = '', out = '', live = '';
  for (let k = 0; k < R; k += 1) {
    const m = n / 2 ** k;
    for (let i = 0; i < m; i += 1) {
      const a = slot(k, i), b = slot(k + 1, Math.floor(i / 2));
      const d = V ? `M${f1(a.x)} ${f1(a.y)}V${f1((a.y + b.y) / 2)}H${f1(b.x)}V${f1(b.y)}`
        : `M${f1(a.x)} ${f1(a.y)}H${f1((a.x + b.x) / 2)}V${f1(b.y)}H${f1(b.x)}`;
      if (k < day && i % 2 === 0) won += `<path d="${d}" class="ko-won" style="fill:none;stroke:var(--sim-series-1);stroke-width:${f1(Math.max(3, r * 0.42))};stroke-linecap:round;stroke-linejoin:round"/>`;
      else lines += `<path d="${d}" class="ko-line" style="fill:none;stroke:var(--sim-muted);stroke-width:2;stroke-linecap:round;stroke-linejoin:round"/>`;
    }
  }
  for (let k = day + 1; k < R; k += 1) {
    const m = n / 2 ** k;
    for (let i = 0; i < m; i += 1) { const p = slot(k, i); rings += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r * 0.62)}" class="ko-slot" style="fill:var(--sim-bg-surface);stroke:var(--sim-muted);stroke-width:2"/>`; }
  }
  const col = 'var(--sim-series-1)';
  for (let t = 0; t < n; t += 1) {
    const w = winsOf(t, R), alive = w >= day, k = alive ? day : w;
    const p = slot(k, Math.floor(t / 2 ** k));
    if (!alive) { out += `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r * 0.86)}" class="ko-out" style="fill:color-mix(in oklab, var(--sim-muted) 45%, var(--sim-bg-surface));stroke:var(--sim-muted);stroke-width:1.5"/>`; continue; }
    if (k >= R) continue;   // the champion is drawn with the trophy
    const pop = o.fresh && day > 0 ? ' class="sv-pop"' : '';
    live += `<g${pop}><circle cx="${f1(p.x)}" cy="${f1(p.y + 2)}" r="${f1(r)}" style="fill:${shade(col, 62)}"/>`
      + `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r)}" style="fill:${col};stroke:${shade(col, 70)};stroke-width:1.5"/>`
      + `<circle cx="${f1(p.x - r * 0.32)}" cy="${f1(p.y - r * 0.34)}" r="${f1(r * 0.28)}" style="fill:${glossOf(col, 45)};opacity:0.7"/></g>`;
  }
  let cup = '';
  if (o.trophy !== false) {
    const s = Math.max(0.9, r / 8.5);
    if (day >= R) {
      const pop = o.fresh ? ' class="sv-pop"' : '';
      cup = `<g${pop}><circle cx="${f1(G.cx)}" cy="${f1(G.cy)}" r="${f1(19 * s)}" style="fill:color-mix(in oklab, var(--sim-gold) 30%, transparent)"/>${koTrophySvg(G.cx, G.cy, s * 1.15)}</g>`;
    } else cup = koTrophySvg(G.cx, G.cy, s);
  }
  const na = o.narr ? ` data-narr="${o.narr}"` : '';
  return `<g class="ko-bracket"${na}>${lines}${won}${rings}${out}${live}${cup}</g>`;
}

const CSS = `
.kb-band { position: absolute; display: flex; align-items: center; gap: 12px; transform: translateY(-50%); }
.kb-band--col { flex-direction: column; align-items: flex-start; gap: 10px; }
.kb-day { display: inline-flex; align-items: baseline; gap: 8px; padding: 2px 16px 4px; border-radius: 14px; white-space: nowrap;
  background: var(--sim-bg-surface); border: 2.5px solid var(--sim-series-1); box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-series-1) 55%, black);
  font: 700 22px var(--sim-font-display, var(--sim-font)); color: var(--sim-label-muted); }
.kb-day b { font: 700 32px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); min-width: 0.7em; text-align: center; }
.kb-teams { padding: 3px 14px; border-radius: 999px; white-space: nowrap; background: color-mix(in oklab, var(--sim-label) 8%, var(--sim-bg-surface));
  border: 2px solid color-mix(in oklab, var(--sim-label) 22%, transparent); font: 700 20px var(--sim-font); color: var(--sim-label); }
.kb-teams b { font-family: var(--sim-font-display, var(--sim-font)); font-weight: 700; }
.kb-play { position: absolute; transform: translateY(-50%); padding: 8px 20px 9px; border-radius: 14px; border: 0; cursor: pointer; white-space: nowrap;
  background: var(--sim-accent); color: var(--sim-ink-on-accent, var(--sim-bg-deep)); font: 700 22px var(--sim-font-display, var(--sim-font));
  box-shadow: 0 5px 0 color-mix(in oklab, var(--sim-accent) 58%, black); touch-action: manipulation; }
.kb-play:active { translate: 0 3px; box-shadow: 0 2px 0 color-mix(in oklab, var(--sim-accent) 58%, black); }
.kb-play:focus-visible { outline: 3px solid var(--sim-label); outline-offset: 3px; }
.kb-play[disabled] { opacity: 0.45; cursor: default; }
.kb-play .kb-tri { display: inline-block; width: 0; height: 0; margin-left: 10px; border-left: 13px solid currentColor; border-top: 8px solid transparent; border-bottom: 8px solid transparent; vertical-align: 1px; }
.sv-stage .kb-in { animation: kb-in 0.45s cubic-bezier(0.34, 1.4, 0.64, 1) both; animation-delay: var(--d, 0s); }
@keyframes kb-in { from { opacity: 0; scale: 0.7; } to { opacity: 1; scale: 1; } }
.sv-stage .kb-tick { animation: kb-tick 0.4s cubic-bezier(0.34, 1.56, 0.64, 1); display: inline-block; }
@keyframes kb-tick { from { scale: 1.5; } to { scale: 1; } }
@media (prefers-reduced-motion: reduce) { .sv-stage .kb-in, .sv-stage .kb-tick { animation: none; } }
`;

export class KnockoutBracketScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 800;
  static HEIGHT = 400;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 560;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'A knockout bracket for 32 teams: 16 blank team badges along the top edge and 16 along the bottom, with a trophy in the middle. '
    + 'In each round the upper badge of every pair moves one row in towards the trophy and the lower badge is greyed out. A play round button plays one round, '
    + 'one round a day: 32 teams, then 16, 8, 4, 2 and one champion. The day counter stops at day 5.';

  css() { return CSS; }

  async setup() {
    this._day = 0;
    this._fresh = false;
    await super.setup();
    this._click = (e) => {
      const b = e.target?.closest?.('.kb-play');
      if (!b || e.detail !== 0) return;   // keyboard: Enter / Space (a pointer press already played in pointerDown)
      this._play();
      this.sv?.wrap?.querySelector('.kb-play:not([disabled])')?.focus();   // the repaint replaced the button: keep focus on it
    };
    this.sv?.wrap?.addEventListener('click', this._click);
  }

  destroy() {
    this.sv?.wrap?.removeEventListener('click', this._click);
    super.destroy();
  }

  enter(step) {
    if (step === 0 || (step === 1 && this._day >= koRoundsOf(TEAMS))) this._day = 0;
    if (step === 2) this._day = koRoundsOf(TEAMS);
    this._fresh = false;
  }

  /** A press anywhere on the picture plays a round in beat 1 (phones). */
  pointerDown() { if (this.stepIndex === 1) this._play(); return false; }

  _play() {
    if (this.stepIndex !== 1 || this._day >= koRoundsOf(TEAMS)) return;
    this._day += 1;
    this._fresh = true;
    this.repaint();
    this._fresh = false;
    if (this._day === koRoundsOf(TEAMS)) this.celebrate(this.sv.W / 2, this.sv.H / 2);
  }

  testState() {
    return { stage: this.stepIndex, day: this._day, live: TEAMS / 2 ** this._day, total: TEAMS, done: this._day >= koRoundsOf(TEAMS) };
  }

  stageHeight(st) { return st.portrait ? 560 : 400; }

  paint(st) {
    const P = st.portrait, s = this.stepIndex, fresh = this.arrivalStep(), R = koRoundsOf(TEAMS);
    const box = P ? { x: 8, y: 14, w: st.W - 16, h: st.H - 28 } : { x: 16, y: 18, w: st.W - 32, h: st.H - 36 };
    const G = koGeometry(box, TEAMS, 'v');
    const day = this._day, left = TEAMS / 2 ** day;
    const svg = koBracketSvg(G, TEAMS, day, { fresh: this._fresh, narr: 'bracket' });
    // The middle band: the counter and the teams left on the left of the trophy, the button on the right.
    const teams = s === 0 ? `<b>${TEAMS}</b> teams` : day >= R ? '<b>1</b> champion' : `<b>${left}</b> teams left`;
    const inA = fresh === 1 ? ' kb-in' : '';
    let band = '';
    if (s >= 1) band += `<span class="kb-day${inA}" data-narr="counter" style="--d:0.2s">day <b${this._fresh ? ' class="kb-tick"' : ''}>${day}</b></span>`;
    band += `<span class="kb-teams">${teams}</span>`;
    const bx = P ? 12 : 30;
    let over = `<div class="kb-band${P ? ' kb-band--col' : ''}" style="left:${bx}px;top:${f1(G.cy)}px">${band}</div>`;
    if (s === 1) {
      const done = day >= R, bw = P ? 140 : 190;
      over += `<button type="button" class="kb-play${inA}" style="left:${f1(st.W - bw - (P ? 6 : 30))}px;top:${f1(G.cy)}px;--d:0.4s;${P ? 'font-size:20px;padding:7px 14px 8px' : ''}"`
        + `${done ? ' disabled' : ''} aria-label="play round">play round<span class="kb-tri" aria-hidden="true"></span></button>`;
    }
    return { svg, over };
  }
}
