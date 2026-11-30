/**
 * DiffBase - shared machinery for the L04 difference-table scenes (DiffTableScene, DiffExtendScene, DiffLettersScene).
 * Not a scene by itself. A subclass sets static RUN (seconds of animation per view; RUN[k] 0 = no animation), static SETUP
 * (the view index of the predict setup, or null) and paintView(view, k). Every view paints from its own state, at rest after
 * RUN[view]. Skip / Replay sit inside the figure (not in the setup view). ProgKit + DiffKit colours only. ASCII only.
 * k = { W, H, P (portrait), a (animate this paint), add(part), d(t) (t when animating, else null), fade(t) (mathText o), btn }.
 * paintView may set k.btn = { x, y } to move the Replay / Skip button.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, pkButton, REPLAY_ICON } from '../shared/ProgKit.js';
import { DIFF_KIT_CSS } from '../shared/DiffKit.js';

const reduced = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

export class DiffBase extends SvgScene {
  static WIDTH = 560;
  static HEIGHT = 490;
  static PORTRAIT_WIDTH = 390;
  static PORTRAIT_HEIGHT = 330;
  static MIN_SCALE = 0.62;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static RUN = [1];
  static SETUP = null;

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

  css() { return PROG_KIT_CSS + DIFF_KIT_CSS; }

  /** 0..beats-1 the beats; SETUP the predict setup. A setup mount never leaves the setup picture. */
  get view() {
    const C = this.constructor;
    if (C.SETUP != null && this.hostRole === 'setup') return C.SETUP;
    const last = C.SETUP != null ? C.SETUP : C.RUN.length - 1;
    return Math.max(0, Math.min(last, this.stepIndex ?? 0));
  }

  enter() { this.kick(); }

  kick() {
    this.stopGo?.();
    const run = this.constructor.RUN[this.view] ?? 0;
    this.anim = !reduced() && run > 0;
    this.going = this.anim;
    if (this.going) this.stopGo = this.after(run, () => { this.going = false; this.anim = false; this.repaint(); });
  }

  stageHeight(st) { return st.portrait ? (this.constructor.PORTRAIT_HEIGHT - 24) : (this.constructor.HEIGHT - 24); }

  paint(st) {
    const out = { svg: '', over: '' };
    const add = (r) => { out.svg += r.svg ?? ''; out.over += r.over ?? ''; };
    const a = this.anim;
    const k = {
      W: st.W, H: st.H, P: st.portrait, a, add, btn: null,
      d: (t) => (a ? t : null),
      fade: (t) => (a ? { cls: 'pk-in', style: `--d:${t.toFixed(2)}s` } : {}),
    };
    const v = this.view;
    this.paintView(v, k);
    if (v !== this.constructor.SETUP) {
      const P = k.P, x = k.btn?.x ?? (st.W - (P ? 30 : 62)), y = k.btn?.y ?? (st.H - 30);
      out.over += this.going
        ? pkButton('skip', 'Skip', P ? x - 16 : x, y, { aria: 'Skip' })
        : pkButton('replay', P ? REPLAY_ICON : 'Replay', x, y, { icon: P, aria: 'Replay' });
    }
    this.anim = false;
    return out;
  }

  paintView() {}
}
