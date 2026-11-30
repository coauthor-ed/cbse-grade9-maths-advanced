/**
 * SumTimesScene - L03 blk-l03-s08 (1 beat). The sum to infinity is 3 times the first term: find r.
 *   A bar from 0, to scale: the first term a as a block (series-1), then 2a/3, 4a/9, 8a/27, ... (each 2/3 of the one
 *   before, alternating series-1 tints) filling towards a dashed accent line S = 3a, three times the length of a.
 *   The scale under the bar reads 0, a, 2a, 3a. Then the lines a/(1 - r) = 3a, 1 - r = 1/3 and the hero r = 2/3 (series-2).
 * Paints from the beat alone. Skip while it fills, Replay after, inside the figure. ASCII only.
 */
import { SvgScene, shade } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, mathText, pkButton, REPLAY_ICON, roleCol } from '../shared/ProgKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const NT = 14;
const T_SEG = 0.3;
const segDelay = (i) => (i < 4 ? i * T_SEG : 4 * T_SEG + (i - 4) * 0.06);
const T_EQ = segDelay(NT) + 0.2;
const RUN = T_EQ + 1.1;

export class SumTimesScene extends SvgScene {
  static WIDTH = 560;
  static HEIGHT = 490;
  static PORTRAIT_WIDTH = 390;
  static PORTRAIT_HEIGHT = 330;
  static MIN_SCALE = 0.62;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static ARIA_LABEL = 'A bar made of the terms of a GP: the first term a, then 2a/3, 4a/9 and so on, each 2/3 of the one before. Together they fill up to a dashed line at 3a, three times the first term. So a/(1 - r) = 3a, 1 - r = 1/3 and r = 2/3.';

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
    this._onAnimEnd = () => {
      if (!this.going) return;
      const live = (this.root.getAnimations?.({ subtree: true }) ?? []).some((an) => an.playState === 'running');
      if (!live) { this.stopGo?.(); this.going = false; this.anim = false; this.repaint(); }
    };
    this.root.addEventListener('animationend', this._onAnimEnd);
  }

  destroy() {
    this.root?.removeEventListener('click', this._onClick);
    this.root?.removeEventListener('animationend', this._onAnimEnd);
    super.destroy();
  }

  css() { return PROG_KIT_CSS; }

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
    const P = st.portrait, W = st.W, a = this.anim;
    const fade = (d) => ({ cls: a ? 'pk-in' : '', style: `--d:${d.toFixed(2)}s` });
    // The bar: 3a long; a is a third of it.
    const x = P ? 22 : 50, w = W - (P ? 62 : 110), y = P ? 76 : 122, h = P ? 40 : 54, ua = w / 3;
    const c = roleCol('term'), edge = shade(c, 70);
    let svg = `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${h}" rx="4" style="fill:var(--sim-bg-surface);stroke:var(--sim-stroke);stroke-width:2"/>`;
    let at = x, len = ua;
    const mids = [];
    for (let i = 0; i < NT; i++) {
      const sw = Math.max(1.5, len), tint = i === 0 ? 75 : i % 2 ? 40 : 60;
      svg += `<rect x="${n1(at)}" y="${n1(y)}" width="${n1(sw)}" height="${h}"${a ? ' class="pk-growx"' : ''} style="fill:color-mix(in oklab, ${c} ${tint}%, var(--sim-bg-surface));stroke:${edge};stroke-width:${i < 6 ? 2 : 1};--d:${segDelay(i).toFixed(2)}s"/>`;
      mids.push(at + sw / 2);
      at += sw; len *= 2 / 3;
    }
    // Term labels above the first three blocks, dots over the rest.
    const ls = P ? 26 : 30, ly = y - (P ? 28 : 38);
    ['{a:a}', '{a:{2a}/{3}}', '{a:{4a}/{9}}'].forEach((src, i) => add(mathText(mids[i], ly, src, { size: i ? ls : ls + 8, ...fade(a ? segDelay(i) + 0.2 : 0) })));
    add(mathText((mids[3] + x + w) / 2 - (P ? 10 : 14), y - (P ? 14 : 20), '...', { size: ls, color: 'var(--sim-label-muted)', ...fade(a ? segDelay(3) : 0) }));
    // The sum line at 3a (accent, dashed).
    const lx = x + w;
    svg += `<path d="M${n1(lx)} ${n1(y - (P ? 34 : 50))}V${n1(y + h + 14)}" style="fill:none;stroke:var(--sim-accent);stroke-width:3.5;stroke-dasharray:9 7"/>`;
    add(mathText(lx, y - (P ? 50 : 68), 'S = 3a', { size: P ? 28 : 34, anchor: P ? 'end' : 'middle', color: 'var(--sim-accent)' }));
    // Scale: 0, a, 2a, 3a.
    const by = y + h + 8;
    svg += `<path d="M${n1(x)} ${n1(by)}H${n1(x + w)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2"/>`;
    ['0', 'a', '2a', '3a'].forEach((t, i) => {
      const tx = x + i * ua;
      svg += `<path d="M${n1(tx)} ${n1(by)}v10" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2"/>`;
      add(mathText(tx, by + (P ? 28 : 32), t, { size: P ? 26 : 30, color: 'var(--sim-label-muted)' }));
    });
    add({ svg });
    // The working.
    if (P) {
      add(mathText(24, 196, '{a}/{1 - r} = 3a', { size: 30, anchor: 'start', parts: ['a', 'r'], ...fade(a ? T_EQ : 0) }));
      add(mathText(24, 262, '1 - r = 1/3', { size: 34, anchor: 'start', parts: ['r'], ...fade(a ? T_EQ + 0.4 : 0) }));
      add(mathText(296, 210, 'r = 2/3', { size: 54, tone: 'r', ...fade(a ? T_EQ + 0.8 : 0) }));
    } else {
      add(mathText(W / 2, 282, '{a}/{1 - r} = 3a', { size: 40, parts: ['a', 'r'], ...fade(a ? T_EQ : 0) }));
      add(mathText(W / 2, 356, '1 - r = 1/3', { size: 44, parts: ['r'], ...fade(a ? T_EQ + 0.4 : 0) }));
      add(mathText(W / 2, 428, 'r = 2/3', { size: 64, tone: 'r', ...fade(a ? T_EQ + 0.8 : 0) }));
    }
    out.over += this.going
      ? pkButton('skip', 'Skip', W - (P ? 46 : 62), P ? 282 : st.H - 34, { aria: 'Skip' })
      : pkButton('replay', P ? REPLAY_ICON : 'Replay', W - (P ? 30 : 62), P ? 282 : st.H - 34, { icon: P, aria: 'Replay' });
    this.anim = false;
    return out;
  }
}
