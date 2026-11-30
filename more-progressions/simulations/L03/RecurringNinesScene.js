/**
 * RecurringNinesScene - L03 blk-l03-s05 (1 beat). 0.999... = 1.
 *   The running totals 0.9, 0.99, 0.999 grow as bars (series-3) on a 0 to 1 scale, to scale, against a dashed accent
 *   line at 1. A dashed frame round 0.9 to 1 leads to an inset that shows that last tenth ten times larger: in each
 *   row the gap to 1 (series-2) is 0.1, then 0.01, then 0.001 (never thinner than 3 px, always labelled).
 *   The sum (9/10)/(1 - 1/10) = (9/10)/(9/10) = 1, and the hero 0.999... = 1.
 * CSS animations on the final DOM. Skip / Replay inside the figure. ProgKit colours only. ASCII only.
 */
import { SvgScene, fill, shade } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, mathText, mathW, roleCol, roleInk, pkButton, REPLAY_ICON } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const MAIN = [[{ idx: 0, dwellMs: null }]];
const TOTALS = [0.9, 0.99, 0.999];
const LABELS = ['0.9', '0.99', '0.999'];
const GAPS = ['0.1', '0.01', '0.001'];
const T0 = 0.3, STEP = 0.45;
/** Phone: the host shows this scene at about 0.8 scale, so its buttons grow to stay at least 44 px tall. */
const PHONE_BTN_CSS = '.sim-dom-root--portrait .pk-btn { min-height: 58px; min-width: 58px; } .sim-dom-root--portrait .pk-btn--icon { width: 58px; height: 58px; }';
const T_INSET = T0 + 3 * STEP + 0.1, T_SUM = T_INSET + 3 * STEP, RUN = T_SUM + 0.9;

export class RecurringNinesScene extends SvgScene {
  static WIDTH = 560;
  static HEIGHT = 510;
  static PORTRAIT_WIDTH = 390;
  static PORTRAIT_HEIGHT = 370;
  static MIN_SCALE = 0.62;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAIN;
  static BEAT_MAPS = { 1: MAIN };
  static ARIA_LABEL = 'Bars for the running totals 0.9, 0.99 and 0.999 on a scale from 0 to 1, with a dashed line at 1. An inset shows the part from 0.9 to 1 ten times larger: the gap to 1 is 0.1, then 0.01, then 0.001. 9/10 over 1 - 1/10 = 9/10 over 9/10 = 1, so 0.999... = 1.';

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

  css() { return PROG_KIT_CSS + PHONE_BTN_CSS; }

  enter() { this.kick(); }

  kick() {
    this.stopGo?.();
    this.anim = !reduced();
    this.going = this.anim;
    if (this.going) this.stopGo = this.after(RUN, () => { this.going = false; this.anim = false; this.repaint(); });
  }

  stageHeight(st) { return st.portrait ? (this.constructor.PORTRAIT_HEIGHT - 24) : (this.constructor.HEIGHT - 24); }

  paint(st) {
    const out = { svg: '', over: '' };
    const add = (r) => { out.svg += r.svg ?? ''; out.over += r.over ?? ''; };
    const k = { W: st.W, H: st.H, P: st.portrait, a: this.anim, add };
    this.paintAll(k);
    const P = k.P, x = st.W - (P ? 33 : 62), y = P ? 33 : 30;
    out.over += this.going
      ? pkButton('skip', 'Skip', P ? st.W - 48 : x, y, { aria: 'Skip' })
      : pkButton('replay', P ? REPLAY_ICON : 'Replay', x, y, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }

  fade(k, d) { return k.a ? { cls: 'pk-in', style: `--d:${d.toFixed(2)}s` } : {}; }

  paintAll(k) {
    const { W, P, a, add } = k;
    const g = P
      ? { x0: 30, w: 220, y0: 80, bh: 22, dy: 30, ls: 26, iy0: 192, ibh: 14, idy: 22, hs: 38, fy: 312, fs: 26 }
      : { x0: 64, w: 364, y0: 108, bh: 34, dy: 50, ls: 32, iy0: 302, ibh: 22, idy: 34, hs: 52, fy: 444, fs: 38 };
    const xOf = (v) => g.x0 + v * g.w, x1 = xOf(1), x9 = xOf(0.9);
    const c = roleCol('total'), rc = roleCol('ratio'), muted = 'var(--sim-label-muted)', acc = 'var(--sim-accent)';
    const yEnd = g.y0 + 2 * g.dy + g.bh;
    let svg = '';
    // Main bars, 0 to 1, to scale.
    TOTALS.forEach((v, i) => {
      const y = g.y0 + i * g.dy, d = T0 + i * STEP;
      svg += `<rect x="${n1(g.x0)}" y="${n1(y)}" width="${n1(g.w)}" height="${g.bh}" rx="4" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`;
      svg += `<rect x="${n1(g.x0)}" y="${n1(y)}" width="${n1(v * g.w)}" height="${g.bh}"${a ? ' class="pk-growx"' : ''} ${fill(c, `stroke:${shade(c, 70)};stroke-width:1.5;--d:${d.toFixed(2)}s`)}/>`;
      add(mathText(x1 + 16, y + g.bh / 2, LABELS[i], { size: g.ls, anchor: 'start', tone: 'total', ...this.fade(k, d + 0.3) }));
    });
    // Scale: 0 under the left end; the dashed line at 1 with its value on top.
    svg += `<path d="M${n1(g.x0)} ${n1(yEnd + 8)}H${n1(x1)}" style="fill:none;stroke:${muted};stroke-width:2"/>`;
    svg += `<path d="M${n1(g.x0)} ${n1(yEnd + 8)}v10" style="fill:none;stroke:${muted};stroke-width:2"/>`;
    if (!P) add(mathText(g.x0, yEnd + 32, '0', { size: 28, color: muted }));
    svg += `<path d="M${n1(x1)} ${n1(g.y0 - 16)}V${n1(yEnd + 16)}" style="fill:none;stroke:${acc};stroke-width:3.5;stroke-dasharray:9 6"/>`;
    add(mathText(x1, g.y0 - (P ? 30 : 34), '1', { size: P ? 28 : 34, color: acc }));
    // The frame round 0.9 to 1 and the leader lines to the inset.
    const fi = a ? ` class="pk-svgin" style="--d:${T_INSET.toFixed(2)}s"` : '';
    const ix0 = g.x0, ix1 = x1, iTop = g.iy0 - 12, iBot = g.iy0 + 2 * g.idy + g.ibh + 12;
    const ixOf = (v) => ix0 + (v - 0.9) / 0.1 * (ix1 - ix0);
    svg += `<g${fi}><rect x="${n1(x9 - 4)}" y="${n1(g.y0 - 8)}" width="${n1(x1 - x9 + 8)}" height="${n1(yEnd - g.y0 + 16)}" rx="6" style="fill:none;stroke:var(--sim-label);stroke-width:2.5;stroke-dasharray:5 4"/>`
      + `<path d="M${n1(x9 - 4)} ${n1(yEnd + 8)}L${n1(ix0 - 12)} ${n1(iTop)}M${n1(x1 + 4)} ${n1(yEnd + 8)}L${n1(ix1 + 12)} ${n1(iTop)}" style="fill:none;stroke:${muted};stroke-width:2"/>`
      + `<rect x="${n1(ix0 - 12)}" y="${n1(iTop)}" width="${n1(ix1 - ix0 + 24)}" height="${n1(iBot - iTop)}" rx="10" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-label);stroke-width:2.5')}/>`;
    // Inset rows: the fill from 0.9 (series-3) and the gap to 1 (series-2, at least 3 px).
    TOTALS.forEach((v, i) => {
      const y = g.iy0 + i * g.idy, d = T_INSET + 0.2 + i * STEP;
      const fx = ixOf(v), gw = Math.max(3, ix1 - fx);
      if (fx > ix0) svg += `<rect x="${n1(ix0)}" y="${n1(y)}" width="${n1(Math.min(fx, ix1 - 3) - ix0)}" height="${g.ibh}" ${fill(c, `stroke:${shade(c, 70)};stroke-width:1.5`)}/>`;
      svg += `<rect x="${n1(ix1 - gw)}" y="${n1(y)}" width="${n1(gw)}" height="${g.ibh}"${a ? ' class="pk-svgin"' : ''} ${fill(`color-mix(in oklab, ${rc} 35%, var(--sim-bg-surface))`, `stroke:${rc};stroke-width:2.5;--d:${d.toFixed(2)}s`)}/>`;
    });
    svg += `<path d="M${n1(x1)} ${n1(iTop + 4)}V${n1(iBot - 4)}" style="fill:none;stroke:${acc};stroke-width:3.5;stroke-dasharray:9 6"/></g>`;
    add({ svg });
    // Inset scale ends and the gap labels at the right.
    add(mathText(ix0, iBot + (P ? 18 : 22), '0.9', { size: P ? 24 : 28, color: muted, ...this.fade(k, T_INSET) }));
    add(mathText(ix1, iBot + (P ? 18 : 22), '1', { size: P ? 24 : 28, color: acc, ...this.fade(k, T_INSET) }));
    GAPS.forEach((t, i) => add(mathText(x1 + 16, g.iy0 + i * g.idy + g.ibh / 2, t, { size: P ? 24 : 30, anchor: 'start', color: roleInk('ratio'), ...this.fade(k, T_INSET + 0.3 + i * STEP) })));
    // The sum, then the hero.
    let fs = g.fs;
    const sum = '{{a:9/10}}/{1 - {r:1/10}} = {9/10}/{9/10} = {total:1}', room = W - 24;
    if (mathW(sum, fs) > room) fs = Math.floor(fs * room / mathW(sum, fs));
    add(mathText(W / 2, g.fy, sum, { size: fs, ...this.fade(k, T_SUM) }));
    add(mathText(P ? 16 : 24, P ? 30 : 38, '0.999... = 1', { size: g.hs, anchor: 'start', tone: 'total', ...this.fade(k, T_SUM + 0.4) }));
  }
}
