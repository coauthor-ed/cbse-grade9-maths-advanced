// StopAntGame - blk-l02-s10b, mini-game@1 on GameFrame. Five rounds; each shows a ruler with an ant at 0, the first hop
// a (series-1, given) and a flag. The learner picks the common ratio r from five chips (1/2, 1/3, 1/4, 2/3, 3/4, shuffled
// with Math.random) and taps Go: the ant hops (the first 5 hops animated, 0.4 s each, then the rest in one 0.4 s move),
// every hop r times the one before, and a dashed accent line appears at the sum to infinity S = a / (1 - r).
// "Hit" when S is the flag; otherwise a short reason ("S = 6: past the flag at 4." / "S = 3: stops short of 4.").
// Rounds (lead-checked): a 3 flag 6 (r 1/2); a 2 flag 3 (r 1/3); a 3 flag 4 (r 1/4); a 1 flag 3 (r 2/3); a 1 flag 4 (r 3/4).
// The start state never shows S (no line, no value; the formula is written with r as a letter). Retries free, no clock.
// Win (checkObjective, real): all five rounds hit; finishGame -> the host's verdict. GameFrame's own Quill is removed.
// Ruler: 0 to 4a + 1 (4a is the largest S any chip gives), so every S lands on the ruler, to scale.
// Control names: .sa-chip (data-r), .sa-go, .sa-next. Colours are tokens only. ASCII only.
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { PROG_KIT_CSS, mathHtml, mathText } from '../shared/ProgKit.js';

const ROUNDS = [
  { a: 3, flag: 6 },
  { a: 2, flag: 3 },
  { a: 3, flag: 4 },
  { a: 1, flag: 3 },
  { a: 1, flag: 4 },
];
const RS = [[1, 2], [1, 3], [1, 4], [2, 3], [3, 4]];
const ANIM_HOPS = 5;
const STEP_MS = 400;
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const gcd = (x, y) => (y ? gcd(y, x % y) : Math.abs(x));
const rSrc = ([p, q]) => `${p}/${q}`;
/** S = a / (1 - p/q) = a q / (q - p), as [num, den] in lowest terms. */
const sumOf = (a, [p, q]) => { const nu = a * q, de = q - p, g = gcd(nu, de); return [nu / g, de / g]; };
const fracStr = ([nu, de]) => (de === 1 ? String(nu) : `${nu}/${de}`);
const shuffled = (n) => { const o = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

const F = 'var(--sim-font-display, var(--sim-font))';
const CSS = `
.sa { background: var(--sim-bg-deep); border-radius: var(--sim-radius-md, 12px); }
.sa .gm-head { display: flex; align-items: baseline; gap: 18px; max-width: none; }
.sa h2 { font-size: 28px; }
.sa .sub { font-size: 20px; }
.sa .sa-dots { display: flex; gap: 8px; margin-left: auto; align-self: center; }
.sa .sa-dot { width: 18px; height: 18px; border-radius: 50%; background: var(--sim-track); border: 2px solid var(--sim-stroke); }
.sa .sa-dot[data-on="1"] { background: var(--sim-good); border-color: var(--sim-good); }
.sa .sa-dot[data-now="1"] { border-color: var(--sim-label); }
.sa .sa-body { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 22px; align-items: start; }
.sa .sa-main { display: flex; flex-direction: column; gap: 6px; }
.sa .sa-fig { position: relative; pointer-events: none; }
.sa .sa-fig svg { display: block; overflow: visible; }
.sa .sa-sum { margin: 0; min-height: 44px; display: flex; align-items: center; font: 800 28px/1.1 ${F}; color: var(--sim-label); white-space: nowrap; }
.sa .sa-side { display: flex; flex-direction: column; gap: 10px; align-items: stretch; }
.sa .sa-ask { margin: 0; font: 800 21px/1.3 var(--sim-font); }
.sa .sa-chips { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.sa .sa-chip { min-height: 56px; padding: 2px 0 6px; font: 800 30px/1 ${F}; color: var(--sim-label);
  border: 2.5px solid color-mix(in oklab, var(--sim-series-2) 55%, var(--sim-label));
  background: color-mix(in oklab, var(--sim-series-2) 14%, var(--sim-bg-surface)); }
.sa .sa-chip[aria-pressed="true"] { background: color-mix(in oklab, var(--sim-series-2) 42%, var(--sim-bg-surface));
  outline: 3px solid var(--sim-label); outline-offset: 2px; }
.sa .sa-go { min-height: 56px; border: 0; background: var(--sim-accent); color: var(--sim-bg-deep); font-size: 22px; font-weight: 800;
  box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label)); }
.sa .sa-next { min-height: 56px; border: 0; background: var(--sim-good); color: var(--sim-bg-deep); font-size: 22px; font-weight: 800; display: none; }
.sa[data-hit="1"] .sa-go { display: none; }
.sa .btn[disabled] { opacity: 0.45; cursor: default; }
.sa .sa-say { margin: 0; min-height: 28px; font: 800 21px/1.3 var(--sim-font); }
.sa .sa-say[data-tone="good"] { color: var(--sim-good); }
.sa .sa-say[data-tone="bad"] { color: var(--sim-bad); }
.sa .sa-draw { stroke-dasharray: var(--len); stroke-dashoffset: var(--len); animation: sa-dash ${STEP_MS}ms linear forwards; }
.sa .sa-fade { animation: sa-fade ${STEP_MS}ms ease-out both; }
.sa .sa-late { animation: sa-fade 300ms ease-out both; }
.sa .sa-ant--hop { animation: sa-hop ${STEP_MS}ms ease-in-out both; }
@keyframes sa-dash { to { stroke-dashoffset: 0; } }
@keyframes sa-fade { from { opacity: 0; } }
@keyframes sa-hop {
  0% { transform: translate(var(--x0), var(--ry)) scale(var(--s)); }
  50% { transform: translate(var(--xm), var(--ym)) scale(var(--s)); }
  100% { transform: translate(var(--x1), var(--ry)) scale(var(--s)); } }
@media (prefers-reduced-motion: reduce) { .sa .sa-draw, .sa .sa-fade, .sa .sa-late, .sa .sa-ant--hop { animation: none; stroke-dashoffset: 0; } }
.sim-dom-root--portrait .sa.gm { gap: 8px; padding-top: 12px; }
.sim-dom-root--portrait .sa .gm-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 10px; align-items: center; }
.sim-dom-root--portrait .sa .gm-head .sub { grid-column: 1 / -1; }
.sim-dom-root--portrait .sa .sa-dots { grid-row: 1; grid-column: 2; margin-left: 0; gap: 6px; }
.sim-dom-root--portrait .sa .sa-dot { width: 16px; height: 16px; }
.sim-dom-root--portrait .sa h2 { font-size: 22px; }
.sim-dom-root--portrait .sa .sub { font-size: 17px; }
.sim-dom-root--portrait .sa .sa-body { display: flex; flex-direction: column; gap: 8px; align-items: stretch; }
.sim-dom-root--portrait .sa .sa-main { gap: 2px; }
.sim-dom-root--portrait .sa .sa-sum { font-size: 24px; min-height: 36px; justify-content: center; }
.sim-dom-root--portrait .sa .sa-side { gap: 8px; }
.sim-dom-root--portrait .sa .sa-ask { display: none; }
.sim-dom-root--portrait .sa .sa-chips { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
.sim-dom-root--portrait .sa .sa-chip { font-size: 26px; min-height: 54px; }
.sim-dom-root--portrait .sa .sa-go, .sim-dom-root--portrait .sa .sa-next { font-size: 19px; min-height: 52px; }
.sim-dom-root--portrait .sa .sa-say { font-size: 17px; min-height: 22px; }
`;

/** The ant: a flat silhouette facing right, feet at y 0, no face. */
const ANT = '<ellipse cx="-9" cy="-10" rx="8.5" ry="6.2"/><ellipse cx="1" cy="-10" rx="4.6" ry="3.6"/><circle cx="8.6" cy="-11" r="4.2"/>'
  + '<path d="M-2 -9L-9 0M1 -9V0M3 -9L9 0M10.5 -14Q13 -20 17.5 -21M9 -14.5Q10 -21 13.5 -23.5" style="fill:none;stroke:var(--sim-label);stroke-width:2;stroke-linecap:round"/>';

export class StopAntGame extends GameBoard {
  static CONTINUOUS = false;
  static OBJECTIVE = { prompt: { en: 'Choose the common ratio r so that the ant gets closer and closer to the flag.' } };
  static ARIA_LABEL = 'Stop the ant. Five rounds. An ant on a ruler makes a first hop a, and each hop after that is r times the one before. Choose r from 1/2, 1/3, 1/4, 2/3 and 3/4 and tap Go: the ant hops and a dashed line marks the sum to infinity S = a / (1 - r). Make S land on the flag in all five rounds.';

  async setup() {
    this.reset();
    this.figP = null;
    await super.setup();
    mountGame(this, {
      css: PROG_KIT_CSS + CSS, check: false,
      onResize: () => { if (this.isPortrait() !== this.figP) this.draw(); },
      html: `<div class="gm sa"><div class="gm-head"><h2>Stop the ant</h2><p class="sub">Pick r so the hops get closer and closer to the flag.</p><div class="sa-dots" aria-hidden="true"></div></div>
        <div class="sa-body"><div class="sa-main"><div class="sa-fig"></div><p class="sa-sum"></p></div>
          <div class="sa-side"><p class="sa-ask">Common ratio <i>r</i></p>
            <div class="sa-chips" role="group" aria-label="common ratio r"></div>
            <button type="button" class="tap btn sa-go">Go</button>
            <p class="sa-say" aria-live="polite"></p>
            <button type="button" class="tap btn sa-next">Next round</button></div></div></div>`,
    });
    // One Quill only: mini-game@1 draws him in its verdict strip, so the frame's corner Quill goes (never on the board).
    this.quill?.destroy?.(); this.quill = null; this._scaleWrap?.classList.remove('gm-quill');
    this._onClick = (e) => {
      const b = e.target?.closest?.('button');
      if (!b || b.disabled) return;
      if (b.dataset.r != null) this.pickR(Number(b.dataset.r));
      else if (b.classList.contains('sa-go')) this.go();
      else if (b.classList.contains('sa-next')) this.next();
    };
    this.root?.addEventListener?.('click', this._onClick);
    this.draw();
  }

  destroy() {
    this.stopTimer();
    this.root?.removeEventListener?.('click', this._onClick);
    super.destroy();
  }

  reset() {
    this.stopTimer?.();
    this.round = 0;
    this.order = shuffled(RS.length);
    this.pick = null;
    this.shown = null;      // { k: hops drawn, from: previous k, done } while the ant moves or after it stops
    this.hits = ROUNDS.map(() => false);
    this.won = false;
  }

  stopTimer() { if (this.timer) { clearTimeout(this.timer); this.timer = null; } }

  busy() { return !!this.timer; }

  isPortrait() { return !!(this.root?.closest?.('.sim-dom-root--portrait') || this.root?.classList?.contains('sim-dom-root--portrait')); }

  get R() { return ROUNDS[this.round]; }

  /** Ruler span and hop list for the picked r: positions S_0 = 0, S_1 = a, ... until a hop is under about 1 px. */
  hopsFor(P, rIdx) {
    const R = this.R, span = 4 * R.a + 1, dims = this.dims(P), ppu = (dims.X1 - dims.X0) / span;
    if (rIdx == null) return { span, pos: [0] };
    const [p, q] = RS[rIdx], r = p / q, pos = [0];
    let hop = R.a;
    while (pos.length < 40 && (pos.length < 2 || hop * ppu >= 1.2)) { pos.push(pos[pos.length - 1] + hop); hop *= r; }
    return { span, pos };
  }

  dims(P) {
    return P
      ? { BW: 300, BH: 136, X0: 24, X1: 284, RY: 92, RH: 32, lift: 44, pole: 64, pen: [24, 18], lab: 17, sLab: 22, aLab: 20, s: 0.85 }
      : { BW: 700, BH: 214, X0: 30, X1: 676, RY: 146, RH: 42, lift: 84, pole: 106, pen: [36, 28], lab: 24, sLab: 30, aLab: 28, s: 1.25 };
  }

  pickR(i) {
    if (this.hits[this.round]) return;
    this.stopTimer();
    this.pick = i;
    this.shown = null;
    this.say('');
    this.draw();
  }

  go() {
    if (this.pick == null || this.hits[this.round] || this.timer) return;
    const N = this.hopsFor(this.figP, this.pick).pos.length - 1;
    this.say('');
    if (reduced()) { this.shown = { k: N, from: N, done: false }; this.finish(); return; }
    this.shown = { k: 0, from: 0, done: false };
    this.tick();
  }

  tick() {
    const N = this.hopsFor(this.figP, this.pick).pos.length - 1, s = this.shown;
    s.from = s.k;
    s.k = s.k < ANIM_HOPS ? Math.min(N, s.k + 1) : N;
    this.draw(true);
    this.timer = setTimeout(() => { this.timer = null; if (s.k >= N) this.finish(); else this.tick(); }, STEP_MS);
  }

  finish() {
    const R = this.R, [nu, de] = sumOf(R.a, RS[this.pick]), S = fracStr([nu, de]);
    this.shown.done = true;
    this.shown.from = this.shown.k;
    if (nu === R.flag * de) {
      this.hits[this.round] = true;
      const last = this.hits.every(Boolean);
      this.say(`S = ${S}: the ant gets closer and closer to the flag.${last ? ' All five flags hit.' : ''}`, 'good');
      this.draw(true);
      if (last) { this.won = true; finishGame(this); }
    } else {
      this.say(nu > R.flag * de ? `S = ${S}: past the flag at ${R.flag}.` : `S = ${S}: stops short of ${R.flag}.`, 'bad');
      this.draw(true);
    }
  }

  next() {
    if (!this.hits[this.round] || this.round >= ROUNDS.length - 1) return;
    this.stopTimer();
    this.round += 1;
    this.order = shuffled(RS.length);
    this.pick = null;
    this.shown = null;
    this.say('');
    this.draw();
  }

  say(text, tone) {
    const el = this.root?.querySelector?.('.sa-say');
    if (!el) return;
    el.textContent = text;
    if (tone) el.dataset.tone = tone; else delete el.dataset.tone;
  }

  /** The ruler, the hops so far, the ant, the flag and (once the ant stops) the dashed S line. anim: this paint starts a move. */
  fig(P, anim) {
    const D = this.dims(P), R = this.R, sh = this.shown, hit = this.hits[this.round];
    const { span, pos } = this.hopsFor(P, sh ? this.pick : null);
    const xOf = (v) => D.X0 + (v * (D.X1 - D.X0)) / span;
    const k = sh ? sh.k : 0, from = sh ? sh.from : 0;
    let svg = '', over = '';
    // Ruler: a flat strip, a tick every 1, a short tick every 0.5; numbers spaced at least about 40 px (the flag always).
    const { RY, RH } = D;
    svg += `<rect x="${D.X0 - 14}" y="${RY}" width="${D.X1 - D.X0 + 28}" height="${RH}" rx="6" style="fill:var(--sim-bg-surface);stroke:var(--sim-stroke);stroke-width:2.5"/>`;
    const ppu = (D.X1 - D.X0) / span, step = [1, 2, 3, 4].find((s) => s * ppu >= (P ? 34 : 44)) ?? 4;
    let ticks = '';
    for (let v = 0; v <= span; v += 0.5) {
      const x = n1(xOf(v)), major = v % 1 === 0;
      ticks += `M${x} ${RY}v${major ? (P ? 10 : 13) : (P ? 5 : 7)}`;
      if (major && (v % step === 0 || v === R.flag) && !(v !== R.flag && Math.abs(v - R.flag) * ppu < (P ? 34 : 44))) {
        over += mathText(xOf(v), RY + RH * 0.64, String(v), { size: D.lab, color: v === R.flag ? 'var(--sim-label)' : 'var(--sim-label-muted)' }).over;
      }
    }
    svg += `<path d="${ticks}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2"/>`;
    // The flag at its mark: pole and pennant (green once hit).
    const xF = xOf(R.flag), top = RY - D.pole;
    svg += `<path d="M${n1(xF)} ${RY}V${top}" style="fill:none;stroke:var(--sim-label);stroke-width:3;stroke-linecap:round"/>`
      + `<path d="M${n1(xF)} ${top}L${n1(xF + D.pen[0])} ${n1(top + D.pen[1] / 2)}L${n1(xF)} ${top + D.pen[1]}Z" style="fill:${hit ? 'var(--sim-good)' : 'var(--sim-label-muted)'};stroke:var(--sim-label);stroke-width:2;stroke-linejoin:round"/>`;
    // Hops: arcs above the ruler, height in step with the hop. Before Go: the given first hop a, dashed and faint.
    const arc = (x0, x1) => { const lift = Math.min(D.lift, (x1 - x0) * 0.55) + 2; return { d: `M${n1(x0)} ${RY - 2}Q${n1((x0 + x1) / 2)} ${n1(RY - 2 - lift * 2)} ${n1(x1)} ${RY - 2}`, lift, len: Math.round((x1 - x0) + lift * 1.6) }; };
    const sw = P ? 3 : 3.5;
    if (!sh || k === 0) {
      const A = arc(xOf(0), xOf(R.a));
      svg += `<path d="${A.d}" style="fill:none;stroke:var(--sim-series-1);stroke-width:${sw};stroke-dasharray:7 7;opacity:0.45"/>`;
    }
    for (let j = 1; j <= k; j++) {
      const A = arc(xOf(pos[j - 1]), xOf(pos[j]));
      const cls = anim && j > from ? (j > ANIM_HOPS ? ' class="sa-fade"' : ' class="sa-draw"') : '';
      svg += `<path d="${A.d}"${cls} style="fill:none;stroke:var(--sim-series-1);stroke-width:${sw};stroke-linecap:round;--len:${A.len}"/>`;
    }
    // The given first hop: a = 3 over its arc.
    const A1 = arc(xOf(0), xOf(R.a));
    over += mathText((xOf(0) + xOf(R.a)) / 2, RY - 2 - A1.lift - D.aLab * 0.75, `{a:a = ${R.a}}`, { size: D.aLab }).over;
    // The ant: at 0, or on the last hop drawn; this paint's move animates along the hop.
    const xA = xOf(pos[Math.min(k, pos.length - 1)]), xB = xOf(pos[Math.min(from, pos.length - 1)]);
    const moving = anim && sh && !sh.done && k > from;
    const lift = moving ? (k - from === 1 ? arc(xB, xA).lift : 6) : 0;
    const antStyle = moving
      ? `--x0:${n1(xB)}px;--x1:${n1(xA)}px;--xm:${n1((xA + xB) / 2)}px;--ym:${n1(RY - lift * 1.1)}px;--ry:${RY}px;--s:${D.s}`
      : `transform:translate(${n1(xA)}px, ${RY}px) scale(${D.s})`;
    svg += `<g class="${moving ? 'sa-ant--hop' : ''}" style="fill:var(--sim-label);${antStyle}">${ANT}</g>`;
    // The sum to infinity: a dashed accent line at S, once the ant has stopped.
    if (sh?.done) {
      const [nu, de] = sumOf(R.a, RS[this.pick]), xS = xOf(nu / de), cls = anim ? ' class="sa-late"' : '';
      svg += `<path d="M${n1(xS)} ${RY + RH}V${top - (P ? 4 : 8)}"${cls} style="fill:none;stroke:var(--sim-accent);stroke-width:3.5;stroke-dasharray:9 7;stroke-linecap:round"/>`;
      const sx = Math.max(D.X0 + 30, Math.min(D.X1 - 20, xS));
      over += mathText(sx, top - D.sLab * (P ? 0.6 : 0.75) - (P ? 4 : 8), `S = ${fracStr([nu, de])}`, { size: D.sLab, color: 'var(--sim-accent)', cls: anim ? 'sa-late' : '' }).over;
    }
    svg = `<svg width="${D.BW}" height="${D.BH}" viewBox="0 0 ${D.BW} ${D.BH}" role="img" aria-label="ruler with the ant and the flag">${svg}</svg>`;
    return `<div style="position:relative;width:${D.BW}px;height:${D.BH}px">${svg}${over}</div>`;
  }

  draw(anim = false) {
    const q = (s) => this.root?.querySelector?.(s);
    if (!q('.sa-fig')) return;
    this.figP = this.isPortrait();
    const P = this.figP, R = this.R, hit = this.hits[this.round], sh = this.shown;
    q('.sa').dataset.hit = hit ? '1' : '0';
    q('.sa-dots').innerHTML = ROUNDS.map((_, i) => `<span class="sa-dot" data-on="${this.hits[i] ? 1 : 0}" data-now="${i === this.round ? 1 : 0}"></span>`).join('');
    q('.sa-chips').innerHTML = this.order.map((i) => `<button type="button" class="tap btn sa-chip" data-r="${i}" aria-pressed="${this.pick === i}" aria-label="r = ${rSrc(RS[i])}"${hit ? ' disabled' : ''}>${mathHtml(rSrc(RS[i]))}</button>`).join('');
    q('.sa-fig').innerHTML = this.fig(P, anim);
    // The formula with this round's a; r stays a letter until the ant has stopped (never the answer).
    const r = sh?.done ? `{r:${rSrc(RS[this.pick])}}` : '{r:r}';
    const tail = sh?.done ? ` = {total:${fracStr(sumOf(R.a, RS[this.pick]))}}` : '';
    q('.sa-sum').innerHTML = mathHtml(`{total:S} = {{a:${R.a}}}/{1 - ${r}}${tail}`, { frac: false });
    q('.sa-go').disabled = this.pick == null || !!this.timer;
    q('.sa-next').style.display = hit && this.round < ROUNDS.length - 1 ? 'block' : 'none';
    this.relayout?.();
  }

  checkObjective() { return this.won ? { ok: true } : null; }

  resetChallenge() {
    super.resetChallenge?.();
    this.reset();
    this.say('');
    this.draw();
  }

  testState() { return { round: this.round, pick: this.pick, shown: this.shown && { ...this.shown }, hits: this.hits.slice(), won: this.won }; }
}
