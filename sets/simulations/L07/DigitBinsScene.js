/**
 * DigitBinsScene - sets bundle, L07 blk-l07-s04. Ten open bins labelled 0-9; one printed digit at a
 * time slides out of the chute into the bin with the same label. A counter chip above the bins steps
 * when the digit is new and does not step when it has been seen before; a strip under the bins holds
 * the digits of the square root of two as they are printed, starting at "1.".
 * Beat 0: the ten labels fly in, nothing drops until Run is tapped. Beat 1: the stream runs (Run
 * pauses and resumes). Beat 2: the stream is finished and the ten labels are written out together and
 * become the roster {0, 1, 2, 3, 4, 5, 6, 7, 8, 9}.
 * One colour for the digits: a tile is a member, and a repeat reaches its bin as a pale +0 and fades.
 * Run or Pause and Reset sit in the head row, next to what they drive.
 */
import { SvgScene, chip, liveChip, fill, stroke, tone, cushionRect } from 'simulations/base/kit/SimSvg.js';
import { flyTo, flyMany } from 'simulations/base/kit/SimFlySvg.js';
import { tabularSvg, countSvg } from 'simulations/base/kit/SimMorphSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const DIGITS = '4142135623730950488016887242096980785696';   // the fixed 40-digit stretch of sqrt 2
const N = DIGITS.length;
const LABELS = '0123456789';
const LEAD = 0.75, DROP = 0.38, FLY = 0.25;                  // seconds: lead-in, gap between drops, flight
const LAND = (i) => LEAD + i * DROP + FLY;                   // when drop i reaches its bin
const INTRO = 1.5, NEXT_LEN = 0.8;
// The stream stops once the last drop's fade has finished, so no chip is left hanging in the air
// in the finished state.
const END_U = LAND(N - 1) + NEXT_LEN;
const ROSTER = '{0, 1, 2, 3, 4, 5, 6, 7, 8, 9}';
const HEADS = ['Ten bins, one for each digit', 'A repeat adds nothing', 'Ten members at most'];

// The drop index that first brings each digit in, read straight off the stretch above.
const FIRST = {};
const NEW_AT = [];
for (let i = 0; i < N; i++) {
  if (FIRST[DIGITS[i]] === undefined) { FIRST[DIGITS[i]] = i; NEW_AT.push(i); }
}

const CSS = `
.db-head { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-1); width: 100%; }
.db-row { display: flex; justify-content: center; gap: var(--sim-space-2); }
.db-btn { appearance: none; min-height: 46px; min-width: 92px; padding: 6px 18px; cursor: pointer; border-radius: var(--look-pill); background: var(--sim-bg-surface); color: var(--sim-label);
  border: calc(2.5px * var(--look-rim)) solid var(--sim-stroke); box-shadow: 0 calc(3px * var(--look-lip)) 0 var(--sim-stroke); font: 700 var(--sim-text-lg)/1.1 var(--sim-font-display, var(--sim-font)); }
.db-btn--go { background: var(--primary-color, var(--sim-accent)); border-color: var(--primary-color, var(--sim-accent)); color: var(--sim-ink-on-accent);
  box-shadow: 0 calc(3px * var(--look-lip)) 0 color-mix(in oklab, var(--primary-color, var(--sim-accent)) 62%, black); }
.db-btn:active { transform: translateY(calc(2px * var(--look-lip))); }
.db-btn:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.db-sqrt { font-family: 'Sim Math', var(--sim-font); }
.db-roster { position: absolute; transform: translate(-50%, -50%); white-space: nowrap; font-family: var(--sim-font-display, var(--sim-font)); font-weight: 700; color: var(--sim-label); animation: sv-pop 0.42s var(--look-spring) both; }
`;

const landedAt = (u) => Math.max(0, Math.min(N, Math.floor((u - LEAD - FLY) / DROP) + 1));

export class DigitBinsScene extends SvgScene {
  static WIDTH = 680;
  static HEIGHT = 495;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 560;
  static BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL =
    'Ten open bins labelled 0 to 9 stand in a row under a chute. One printed digit at a time slides out '
    + 'of the chute into the bin with the same label; a counter chip above the bins shows how many '
    + 'different digits have been printed, and a strip below holds the printed digits of the square root '
    + 'of two, starting at 1 point. Run starts or pauses the stream; Reset empties the bins.';
  static CONTROLS = [];

  constructor(container, config) {
    super(container, config);
    this._u0 = 0;         // the run time (s) the settled state sits at
    this._flow = false;   // the stream is running
  }

  css() { return PHONE_TARGETS + CSS; }
  stageHeight(st) { return this._lay(st).H; }

  async setup() {
    await super.setup();
    this._dbClick = (e) => {
      const b = e.target?.closest?.('[data-db]');
      if (!b) return;
      if (b.getAttribute('data-db') === 'reset') this._reset();
      else if (this._flow) this._pause();
      else this._run();
    };
    this.root.addEventListener('click', this._dbClick);
  }

  destroy() { this.root?.removeEventListener?.('click', this._dbClick); super.destroy(); }

  // ---- layout ------------------------------------------------------------------------------

  _lay(st) {
    const W = st.W;
    if (st.portrait) {
      const bw = (W - 20 - 9 * 3) / 10;
      return {
        P: true, W, H: 360,
        chute: { x: 8, y: 6, w: 60, h: 46 }, mouth: { x: 38, y: 60 },
        count: { x: 76, y: 12, w: W - 86, h: 34 }, countLabel: 'different digits',
        binX0: 10, binW: bw, binGap: 3, binTop: 82, binH: 112,
        tileW: Math.min(30, bw - 6), tileH: 22,
        labelY: 212, rosterY: 250, rosterSize: 17,
        strip: { x: 8, y: 268, w: W - 16, h: 74 },
        stripX: 52, stripY: 300, lineH: 20, per: 21, stripSize: 16,
        floor: 350,
      };
    }
    const x0 = 110, x1 = W - 12, gap = 6;
    const bw = (x1 - x0 - 9 * gap) / 10;
    return {
      P: false, W, H: 362,
      chute: { x: 12, y: 8, w: 84, h: 56 }, mouth: { x: 54, y: 78 },
      count: { x: Math.round(W * 0.42), y: 16, w: Math.round(W * 0.54), h: 36 }, countLabel: 'different digits so far',
      binX0: x0, binW: bw, binGap: gap, binTop: 92, binH: 126,
      tileW: Math.min(36, bw - 8), tileH: 24,
      labelY: 236, rosterY: 276, rosterSize: 20,
      strip: { x: 10, y: 296, w: W - 20, h: 48 },
      stripX: 54, stripY: 326, lineH: 0, per: 0, stripSize: 16,
      floor: 352,
    };
  }

  _binX(L, i) { return L.binX0 + i * (L.binW + L.binGap) + L.binW / 2; }
  _tileY(L) { return L.binTop + L.binH - 16; }

  /**
   * The run time of the stream. It advances only while the stream is running: the clock also runs for
   * the beat-0 label fly-in and for the beat-2 roster, and neither of those may print a digit.
   */
  _u(t) {
    const c = t ?? this.clock ?? 0;
    return this._u0 + (this._flow ? c : 0);
  }

  // ---- beats -------------------------------------------------------------------------------

  enter(step) {
    const s = step ?? 0;
    this._flow = false;
    this._u0 = 0;
    if (s === 0) { this.play(INTRO); return; }
    if (s === 1) { this._run(); return; }
    this._u0 = END_U;
  }

  _run() {
    if (this._flow) return;
    if (this._u0 >= END_U - 1e-6) { this._flow = false; this.repaint(); this.requestUiUpdate?.(); return; }
    this._flow = true;
    const len = END_U - this._u0;
    this.repaint();
    this.play(len);
    this.after(len, () => this._end());
  }

  _end() {
    this._u0 = END_U;
    this._flow = false;
    this.repaint();
    this.requestUiUpdate?.();
  }

  _pause() {
    if (!this._flow) return;
    const n = landedAt(this._u());
    this._flow = false;
    this.clockReset();
    this._u0 = n > 0 ? LAND(n - 1) : 0;
    this.repaint();
  }

  _reset() {
    this._flow = false;
    this.clockReset();
    this._u0 = 0;
    this.repaint();
    this.requestUiUpdate?.();
  }

  /** A tap on the chute starts the stream or pauses it (phones have no control bar in reach). */
  pointerDown(p) {
    const c = this._lay(this.sv).chute;
    if (p.x >= c.x - 8 && p.x <= c.x + c.w + 8 && p.y >= c.y - 8 && p.y <= c.y + c.h + 22) {
      if (this._flow) this._pause(); else this._run();
      this.requestUiUpdate?.();
    }
    return false;
  }

  // ---- the picture -------------------------------------------------------------------------

  paint(st) {
    const L = this._lay(st);
    const over = this.stepIndex === 2 ? `<span class="db-roster" style="left:${L.W / 2}px;top:${L.rosterY}px;font-size:${L.rosterSize + 4}px">${ROSTER}</span>` : '';
    return { svg: this._frames(L), over, head: this._headHtml() };
  }

  _headHtml() {
    const s = this.stepIndex ?? 0;
    const ended = this._u0 >= END_U - 1e-6;
    return `<div class="db-head">${chip(HEADS[s] ?? '', 0, 0, { static: true, size: 'big', tone: 'plain' })}<div class="db-row">`
      + `<button type="button" class="db-btn db-btn--go" data-db="run"${ended ? ' hidden' : ''}>${this._flow ? 'Pause' : 'Run'}</button>`
      + `<button type="button" class="db-btn" data-db="reset">Reset</button></div></div>`;
  }

  /** The furniture: chute, ten bins with their capacity ladder, the counter card and the strip frame. */
  _frames(L) {
    let s = '';
    const c = L.chute;
    s += cushionRect(c.x, c.y, c.w, c.h, 12, tone(1), { lift: 5 });
    s += `<text x="${(c.x + c.w / 2).toFixed(1)}" y="${(c.y + c.h / 2 + 6).toFixed(1)}" text-anchor="middle"`
      + ` style="fill:var(--sim-ink-on-1);font-size:16px;font-weight:800">print</text>`;
    s += `<path d="M${(c.x + 8).toFixed(1)} ${c.y + c.h}v13h${c.w - 16}v-13" ${stroke(tone(1), 4)}/>`;

    for (let i = 0; i < 10; i++) s += this._binSvg(L, i);

    const k = L.count;
    s += cushionRect(k.x, k.y, k.w, k.h, k.h / 2, 'var(--sim-bg-surface)', { lift: 3, gloss: false });
    s += `<text x="${k.x + 16}" y="${(k.y + k.h / 2 + 6).toFixed(1)}"`
      + ` style="fill:var(--sim-label-muted);font-size:16px;font-weight:700">${L.countLabel}</text>`;

    const f = L.strip;
    s += cushionRect(f.x, f.y, f.w, f.h, 12, 'var(--sim-bg-surface)', { lift: 3, gloss: false });
    s += cushionRect(f.x + 8, f.y + f.h / 2 - 14, 32, 28, 8, tone(1), { lift: 2 });
    s += `<text x="${f.x + 24}" y="${(f.y + f.h / 2 + 6).toFixed(1)}" text-anchor="middle"`
      + ` class="db-sqrt" style="fill:var(--sim-ink-on-1);font-size:16px;font-weight:800">\u221a2</text>`;
    return s;
  }

  _binSvg(L, i) {
    const x = L.binX0 + i * (L.binW + L.binGap), y = L.binTop, w = L.binW, h = L.binH, r = Math.min(8, w / 4);
    const lit = this.stepIndex === 1 && i === 4;
    let s = `<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${h}" rx="${r.toFixed(1)}"`
      + ` ${fill(lit ? `color-mix(in oklab, ${tone(1)} 18%, var(--sim-bg-surface))` : 'var(--sim-bg-surface)')}/>`;
    s += `<path d="M${x.toFixed(1)} ${y}V${(y + h - r).toFixed(1)}q0 ${r.toFixed(1)} ${r.toFixed(1)} ${r.toFixed(1)}`
      + `h${(w - 2 * r).toFixed(1)}q${r.toFixed(1)} 0 ${r.toFixed(1)} -${r.toFixed(1)}V${y}" ${stroke(lit ? tone(1) : 'var(--sim-stroke)', lit ? 5 : 3.5)}/>`;
    return s;
  }

  animate(st, t) {
    const L = this._lay(st);
    const u = this._u(t);
    const fresh = this._drop(L, u);
    this._labels(L);
    this._tiles(L, u, fresh);
    this._counter(L, u);
    this._strip(L, u);
  }

  /** The ten bin labels: they fly in staggered on beat 0 and rest everywhere else. */
  _labels(L) {
    const live = this.live;
    const intro = this.stepIndex === 0;
    const items = LABELS.split('').map((d, i) => ({
      key: 'lab' + d,
      from: intro ? { x: this._binX(L, i), y: L.binTop - 30 } : null,
      to: { x: this._binX(L, i), y: L.labelY },
      delay: intro ? 0.1 + i * 0.05 : 0,
    }));
    const pos = flyMany(live, items, { preset: 'smooth' });
    pos.forEach((p, i) => this._pill(live, 'lab' + LABELS[i], p.x, p.y, LABELS[i], L));
  }

  _pill(live, key, x, y, text, L) {
    const w = Math.max(20, Math.min(28, L.binW - 6)), h = 24, r = h / 2;
    const el = live.shape(key, 'g', { html: cushionRect(-w / 2, -h / 2, w, h, r, 'var(--sim-bg-surface)', { lift: 2, gloss: false })
      + `<rect x="${(-w / 2).toFixed(1)}" y="${(-h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="${r}" ${stroke('var(--sim-stroke)', 2)}/>`
      + `<text x="0" y="1" text-anchor="middle" dominant-baseline="central"`
      + ` style="fill:var(--sim-label);font-size:16px;font-weight:800">${esc(text)}</text>` });
    live.attrs(el, { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` });
    return el;
  }

  /** One tile sits in the bin of the digit it names, and never more than one. */
  _tiles(L, u, skip) {
    const n = landedAt(u), seen = new Set();
    for (let i = 0; i < n; i++) {
      const d = DIGITS[i];
      if (seen.has(d)) continue;
      seen.add(d);
      if (d === skip) continue;
      this._tile(this.live, 'tile' + d, this._binX(L, Number(d)), this._tileY(L), d, L);
    }
  }

  _tile(live, key, x, y, d, L) {
    const w = L.tileW, h = L.tileH, n = 1;
    const el = live.shape(key, 'g', { html: cushionRect(-w / 2, -h / 2, w, h, 6, tone(n), { lift: 2 })
      + `<text x="0" y="1" text-anchor="middle" dominant-baseline="central"`
      + ` style="fill:var(--sim-ink-on-${n});font-size:17px;font-weight:800">${d}</text>` });
    live.attrs(el, { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` });
    return el;
  }

  /**
   * The chip of the most recent drop: it flies from the chute into the bin with its label. A digit
   * that is new stops on the bin floor; one already there stops at the bin mouth and fades, so the
   * bin does not grow. A landed repeat keeps its place at the bin mouth and fades over NEXT_LEN,
   * even after the next drop has started, so "the repeat reached the bin and added nothing" can be
   * read. Returns the digit the drop token is carrying when it is a new one.
   */
  _drop(L, u) {
    const i = Math.min(N - 1, Math.floor((u - LEAD) / DROP));
    if (i < 0) return null;
    const d = DIGITS[i], fresh = FIRST[d] === i;
    let skip = null;
    if (u < LAND(i) + NEXT_LEN) {
      const to = fresh
        ? { x: this._binX(L, Number(d)), y: this._tileY(L) }
        : { x: this._binX(L, Number(d)), y: L.binTop + 16 };
      const pos = flyTo(this.live, 'drop' + i, { x: L.mouth.x, y: L.mouth.y }, to, { arc: 24, preset: 'smooth' });
      const a = fresh || u < LAND(i) ? 1 : Math.max(0, 1 - (u - LAND(i)) / NEXT_LEN);
      const el = this._tile(this.live, 'drop' + i, pos.x, pos.y, d, L);
      this.live.attrs(el, { opacity: a.toFixed(3) });
      if (fresh) skip = d;
    }
    // The repeats that have landed and are still fading: each rests at its own bin mouth. They are
    // drawn under their own key, so the flight animation of the chip in the air is not disturbed.
    for (let j = i - 1; j >= 0 && u - LAND(j) < NEXT_LEN; j--) {
      const dj = DIGITS[j];
      if (FIRST[dj] === j) continue;        // a new digit is a tile in its bin from here on
      const a = Math.max(0, 1 - (u - LAND(j)) / NEXT_LEN);
      const el = this._tile(this.live, 'fade' + j, this._binX(L, Number(dj)), L.binTop + 16, dj, L);
      this.live.attrs(el, { opacity: a.toFixed(3) });
      liveChip(this.live, 'plus' + j, '+0', this._binX(L, Number(dj)), L.binTop - 12, { tone: 'plain', size: 'sm', alpha: a });
    }
    return skip;
  }

  _counter(L, u) {
    const n = landedAt(u), k = new Set(DIGITS.slice(0, n)).size;
    const kth = k > 0 ? NEW_AT[k - 1] : -1;
    const t0 = kth >= 0 ? Math.max(0, u - LAND(kth)) : 0;
    countSvg(this.live, 'count', Math.max(0, k - 1), k, t0, 0.3, L.count.x + L.count.w - 26, L.count.y + L.count.h / 2 + 9,
      { size: 26, align: 'center', weight: 800 });
  }

  _strip(L, u) {
    const str = '1.' + DIGITS.slice(0, landedAt(u));
    if (!L.per) { tabularSvg(this.live, 'strip', str, L.stripX, L.stripY, { size: L.stripSize }); return; }
    for (let i = 0; i * L.per < str.length; i++) {
      tabularSvg(this.live, 'strip' + i, str.slice(i * L.per, (i + 1) * L.per), L.stripX, L.stripY + i * L.lineH, { size: L.stripSize });
    }
  }

  // ---- the hand-over state the Tests rows read ---------------------------------------------

  testState() {
    const u = this._u(), n = landedAt(u), seen = new Set();
    for (let i = 0; i < n; i++) seen.add(DIGITS[i]);
    const text = this._visibleText();
    return {
      stage: this.stepIndex ?? 0, flow: !!this._flow, u: Number(u.toFixed(3)),
      landed: n, count: seen.size, steps: seen.size, repeats: n - seen.size,
      bins: 10, labels: LABELS, strip: '1.' + DIGITS.slice(0, n),
      hasRoster: text.includes(ROSTER),
      verdictWords: /(finite|infinite|prediction|correct)/i.test(text),
      text,
    };
  }

  /** The text on screen: the live layer parks a hidden measurement probe, so drop it first. */
  _visibleText() {
    const clone = this.root?.cloneNode?.(true);
    if (!clone) return '';
    clone.querySelectorAll?.('.sv-measure').forEach((n) => n.remove());
    return (clone.textContent ?? '').replace(/\s+/g, ' ').trim();
  }
}
