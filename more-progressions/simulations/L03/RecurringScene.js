/**
 * RecurringScene - L03 blk-l03-s04 (2 beats). A recurring decimal split into a GP and summed.
 *   b0 a place-value strip 0 . 7 7 7 7 ... (headers 1/10, 1/100, 1/1000); each 7 drops into its own term row, so
 *      0.7 + 0.07 + 0.007 + ... (terms series-1, zeros muted); elbow arcs x 1/10 (series-2) from row to row;
 *      a = 7/10 by the first row; hero 0.777... = (7/10)/(1 - 1/10) = 7/9.
 *   b1 the strip 0 . 2 7 2 7 2 7 ... read in pairs; each pair 27 drops into its row: 0.27 + 0.0027 + ...;
 *      arc x 1/100; a = 27/100; hero 0.2727... = (27/100)/(99/100) = 27/99 = 3/11.
 * Portrait: the strip of b1 shows 4 cells; a sits by the last row; the hero is one line fitted to the width.
 * The drops are CSS animations on the final DOM. Every beat paints from its own state. Skip / Replay inside the figure.
 * ProgKit colours only. ASCII only.
 */
import { SvgScene, fill } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, mathText, mathW, roleCol, pkButton, REPLAY_ICON } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const MAIN = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const T0 = 0.3, STEP = 0.45;

/** Per beat: the repeating group, how many strip cells, how many term rows, the arc label, a, the hero lines. */
const BEATS = [
  {
    group: '7', cells: 4, rows: 3, arc: 'x 1/10', a: 'a = {a:7/10}', heads: ['1/10', '1/100', '1/1000'],
    hero: '0.777... = {{a:7/10}}/{1 - {r:1/10}} = {total:{7}/{9}}',
      },
  {
    group: '27', cells: 6, rows: 2, arc: 'x 1/100', a: 'a = {a:27/100}', heads: [],
    hero: '0.2727... = {{a:27/100}}/{99/100} = {27}/{99} = {total:{3}/{11}}',
      },
];

const CSS = `
.rc-drop { animation: rc-drop 0.55s cubic-bezier(.3,.7,.4,1) both; animation-delay: var(--d, 0s); }
@keyframes rc-drop { from { transform: translate(-50%, calc(-50% - var(--dy, 0px))); opacity: 0.2; } }
@media (prefers-reduced-motion: reduce) { .rc-drop { animation: none; } }
`;

export class RecurringScene extends SvgScene {
  static WIDTH = 560;
  static HEIGHT = 490;
  static PORTRAIT_WIDTH = 390;
  static PORTRAIT_HEIGHT = 350;
  static MIN_SCALE = 0.62;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 2: MAIN };
  static ARIA_LABEL = 'A place-value strip. 0.777... splits into 0.7 + 0.07 + 0.007 + ..., a GP with a = 7/10 and r = 1/10, so 0.777... = 7/10 over 1 - 1/10 = 7/9. Then 0.2727... splits into 0.27 + 0.0027 + ..., a = 27/100 and r = 1/100, so it is 27/99 = 3/11.';

  async setup() {
    this.anim = false;
    this.going = false;
    this.stopGo = null;
    await super.setup();
    this._onClick = (e) => {
      const b = e.target?.closest?.('[data-act]');
      if (!b || b.disabled) return;
      if (b.dataset.act === 'replay') { this.kick(); this.repaint(); }
      if (b.dataset.act === 'skip') { this.stopGo?.(); this.going = false; this.anim = false; this.repaint(); }
    };
    this.root.addEventListener('click', this._onClick);
  }

  destroy() {
    this.root?.removeEventListener('click', this._onClick);
    super.destroy();
  }

  css() { return PROG_KIT_CSS + CSS; }

  get view() { return Math.max(0, Math.min(1, this.stepIndex ?? 0)); }

  enter() { this.kick(); }

  kick() {
    this.stopGo?.();
    this.anim = !reduced();
    this.going = this.anim;
    const run = T0 + BEATS[this.view].rows * STEP + 0.7;
    if (this.going) this.stopGo = this.after(run, () => { this.going = false; this.anim = false; this.repaint(); });
  }

  stageHeight(st) { return st.portrait ? (this.constructor.PORTRAIT_HEIGHT - 24) : (this.constructor.HEIGHT - 24); }

  paint(st) {
    const out = { svg: '', over: '' };
    const add = (r) => { out.svg += r.svg ?? ''; out.over += r.over ?? ''; };
    const k = { W: st.W, H: st.H, P: st.portrait, a: this.anim, add };
    this.paintBeat(k, BEATS[this.view]);
    const P = k.P, x = st.W - (P ? 30 : 62), y = 30;
    out.over += this.going
      ? pkButton('skip', 'Skip', P ? st.W - 46 : x, y, { aria: 'Skip' })
      : pkButton('replay', P ? REPLAY_ICON : 'Replay', x, y, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }

  fade(k, d) { return k.a ? { cls: 'pk-in', style: `--d:${d.toFixed(2)}s` } : {}; }

  /** A flat term chip (ProgKit look) centred on (cx, cy): digits each centred in its own place-value column. */
  chip(cx, cy, cw, n, h, size, digits, o = {}) {
    const c = roleCol('term');
    const inner = digits.split('').map((d) => `<span style="display:block;width:${n1(cw)}px;text-align:center">${d}</span>`).join('');
    return `<span class="pk-chip${o.cls ? ' ' + o.cls : ''}" style="left:${n1(cx)}px;top:${n1(cy)}px;width:${n1(cw * n - 6)}px;height:${n1(h)}px;font-size:${size}px;--c:${c}${o.style ? ';' + o.style : ''}">${inner}</span>`;
  }

  /** Plain digit text in the label or muted colour. */
  dig(x, y, s, size, color, o = {}) {
    return mathText(x, y, s, { size, color, frac: false, ...o });
  }

  paintBeat(k, B) {
    const { W, P, a, add } = k;
    const two = B.group.length === 2;
    // Geometry: ones column, the point, then place-value columns.
    const g = P
      ? { cw: two ? 40 : 46, onesX: 34, x1: 80, sy: 64, sh: 46, ds: 32, rowY0: 118, rowDy: 40, cs: 26, ch: 36, hy: 22, hs: 30 }
      : { cw: two ? 56 : 68, onesX: 56, x1: 112, sy: 108, sh: 62, ds: 42, rowY0: 186, rowDy: 56, cs: 34, ch: 50, hy: 46, hs: 40 };
    const cells = P && two ? 4 : B.cells;
    const colX = (c) => g.x1 + g.cw * (c + 0.5);
    const pointX = (g.onesX + g.x1) / 2 + 8;
    const ink = 'var(--sim-label)', muted = 'var(--sim-label-muted)';
    let svg = '';
    // The strip: one ones cell, then the decimal cells; the repeating digits in label ink.
    const cell = (x, w) => `<rect x="${n1(x)}" y="${n1(g.sy - g.sh / 2)}" width="${n1(w)}" height="${n1(g.sh)}" rx="5" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`;
    svg += cell(g.onesX - g.cw / 2, g.cw);
    for (let c = 0; c < cells; c++) svg += cell(g.x1 + g.cw * c, g.cw);
    add({ svg });
    add(this.dig(g.onesX, g.sy, '0', g.ds, ink));
    add(this.dig(pointX - 8, g.sy + g.ds * 0.28, '.', g.ds * 1.3, ink));
    for (let c = 0; c < cells; c++) add(this.dig(colX(c), g.sy, B.group[c % B.group.length], g.ds, ink));
    add(this.dig(g.x1 + g.cw * cells + (P ? 20 : 30), g.sy, '...', g.ds, muted));
    // Place-value headers (b0 only).
    B.heads.forEach((h, c) => add(mathText(colX(c), g.hy, h, { size: g.hs, color: muted })));
    // Term rows: zeros muted, the group as a chip that drops from the strip.
    const n = B.group.length;
    const rows = [];
    for (let r = 0; r < B.rows; r++) {
      const y = g.rowY0 + r * g.rowDy, c0 = r * n, d = T0 + r * STEP;
      const f = this.fade(k, d);
      add(this.dig(g.onesX, y, '0', g.cs, muted, f));
      add(this.dig(pointX - 8, y + g.cs * 0.28, '.', g.cs * 1.3, muted, f));
      for (let c = 0; c < c0; c++) add(this.dig(colX(c), y, '0', g.cs, muted, f));
      const cx = colX(c0) + (n - 1) * g.cw / 2;
      add({ over: this.chip(cx, y, g.cw, n, g.ch, g.cs, B.group, a ? { cls: 'rc-drop', style: `--d:${d.toFixed(2)}s;--dy:${n1(y - g.sy)}px` } : {}) });
      if (r > 0) add(mathText(g.onesX - g.cw / 2 - (P ? 6 : 10), y, '+', { size: g.cs, anchor: 'end', color: ink, ...f }));
      rows.push({ y, left: colX(c0) - g.cw / 2, right: colX(c0 + n - 1) + g.cw / 2, cx });
    }
    // The ... row: one more place to the right.
    const yd = g.rowY0 + B.rows * g.rowDy - (P ? 12 : 16);
    const fd = this.fade(k, T0 + B.rows * STEP);
    add(mathText(g.onesX - g.cw / 2 - (P ? 6 : 10), yd, '+', { size: g.cs, anchor: 'end', color: muted, ...fd }));
    add(this.dig(colX(B.rows * n) + (n - 1) * g.cw / 2, yd, '...', g.cs, muted, fd));
    // Elbow arcs (series-2): from the right of row r to the top of row r + 1's chip.
    const rc = roleCol('ratio');
    let arcs = '';
    for (let r = 0; r + 1 < B.rows; r++) {
      const A = rows[r], Bn = rows[r + 1], d = T0 + (r + 1) * STEP + 0.2;
      const ax = A.right + 6, ay = A.y, bx = Bn.cx, by = Bn.y - g.ch / 2 - 6;
      const path = `M${n1(ax)} ${n1(ay)}Q${n1(bx)} ${n1(ay)} ${n1(bx)} ${n1(by)}`;
      const len = Math.round(Math.abs(bx - ax) + Math.abs(by - ay) + 10);
      arcs += `<path d="${path}"${a ? ' class="sv-draw"' : ''} style="fill:none;stroke:${rc};stroke-width:3.5;stroke-linecap:round;--len:${len};--dur:0.4s;--d:${d.toFixed(2)}s"/>`;
      arcs += `<path d="M${n1(bx - 8)} ${n1(by - 11)}L${n1(bx)} ${n1(by)}L${n1(bx + 8)} ${n1(by - 11)}"${a ? ' class="pk-svgin"' : ''} style="fill:none;stroke:${rc};stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round;--d:${(d + 0.3).toFixed(2)}s"/>`;
      add(mathText(bx + (P ? 12 : 16), (ay + by) / 2 - (P ? 4 : 6), B.arc.replace(/^x /, '* '), { size: P ? 26 : 32, anchor: 'start', tone: 'r', ...this.fade(k, d + 0.2) }));
    }
    add({ svg: arcs });
    // a, by the first row, at the right.
    add(mathText(W - (P ? 10 : 24), rows[P ? B.rows - 1 : 0].y, B.a, { size: P ? 28 : 36, anchor: 'end', ...this.fade(k, T0 + 0.3) }));
    // The hero: one line, fitted to the width.
    const hd = T0 + B.rows * STEP + 0.3;
    let hs = P ? 34 : 46;
    const room = W - (P ? 20 : 36);
    if (mathW(B.hero, hs) > room) hs = Math.floor(hs * room / mathW(B.hero, hs));
    add(mathText(W / 2, P ? 280 : 420, B.hero, { size: hs, ...this.fade(k, hd) }));
  }
}
