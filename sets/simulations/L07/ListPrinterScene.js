/**
 * ListPrinterScene - blk-l07-s01, "A Machine That Prints Lists" (courses/sets, L07).
 *
 * The printer is the hero, with one big counter and the paper under its slot. A tap on a job starts
 * it. Job 1 prints the 40 names of a class and stops by itself. Job 2 prints 25, 30, 35, ... and has
 * no end: it pauses after 120 more lines so that the scene comes to rest, says so, and carries on from
 * the same place when asked. Job 3 prints nothing. The three endings are shown and not yet named.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { withClock } from 'simulations/base/kit/SimClock.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { JOBS, LINE_S, LP_CSS, machineHtml } from './ListPrinterBase.js';
import { PHONE_TARGETS } from '../L02/PhoneTargets.js';

const BATCH = 120;   // lines Job 2 prints before it pauses, so that the scene can come to rest
const BEAT_JOB = [null, 'students', 'multiples', 'primes'];
const job = (id) => JOBS.find((j) => j.id === id) ?? null;

export class ListPrinterScene extends withBeats(withClock(DomSimulation)) {
  static WIDTH = 700;
  static HEIGHT = 440;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 560;
  static FIT = true;
  static BEAT_STEP_MAP = [0, 1, 2, 3].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'A printing machine with a big counter, a sheet of paper under its slot, and three jobs to start.';
  static CONTROLS = [];

  async setup() {
    this._lpNow = { id: null, count: 0, run: null, shown: -1 };
    await super.setup();
    this.render({
      css: PHONE_TARGETS + SIM_LOOK_DOM_CSS + LP_CSS, rootClass: 'sl-backdrop sl-backdrop--grid',
      html: `<div class="lp"><div class="lp-head"><span class="lp-title" data-title></span></div>
        <div class="lp-body"><div class="lp-machine" data-machine></div>
        <div class="lp-side" role="group" aria-label="Jobs">${JOBS.map((j) => `<button type="button" class="lp-job" data-job="${j.id}" aria-pressed="false" style="--lp-c:var(--sim-series-${j.tone});--lp-i:var(--sim-ink-on-${j.tone})"><span class="lp-no">${j.no}</span><span class="lp-name">${j.short}</span></button>`).join('')}
        <button type="button" class="lp-act" data-act hidden></button></div></div></div>`,
    });
    applyToneInks(this.root);
    this._lpClick = (e) => {
      const b = e.target?.closest?.('[data-job]');
      if (b) { this.startJob(b.getAttribute('data-job')); return; }
      if (e.target?.closest?.('[data-act]')) this.act();
    };
    this.root.addEventListener('click', this._lpClick);
    this.onStep(this.stepIndex ?? 0);
  }

  destroy() {
    this.root?.removeEventListener?.('click', this._lpClick);
    super.destroy();
  }

  onStep(step) {
    this.clockReset();
    const now = this._lpNow;
    now.id = null; now.count = 0; now.run = null;
    const id = BEAT_JOB[step];
    if (id) this.startJob(id); else this.show();
  }

  /** A tap on a job, or a beat that names one. */
  startJob(id) {
    const now = this._lpNow, j = job(id);
    if (!j || (now.id === id && now.run)) return;
    now.id = id; now.count = 0; now.run = null;
    if (j.kind === 'finite') this.runTo(0, j.total);
    else if (j.kind === 'endless') this.runTo(0, BATCH);
    else this.show();
  }

  runTo(base, limit) {
    const now = this._lpNow;
    now.run = { base, limit, len: (limit - base) * LINE_S };
    this.show();
    this.play(now.run.len);
  }

  /** The action under the jobs: Stop while Job 2 runs, Keep printing after it pauses, Print again after Job 1. */
  act() {
    const now = this._lpNow, j = job(now.id);
    if (!j) return;
    if (now.run) {
      if (j.kind !== 'endless') return;
      now.run = null;
      this.clockReset();
      this.show();
      return;
    }
    if (j.kind === 'finite') { now.count = 0; this.runTo(0, j.total); }
    else if (j.kind === 'endless') this.runTo(now.count, now.count + BATCH);
  }

  animate(st, t) {
    const now = this._lpNow;
    const run = now?.run;
    if (!run) return;
    const c = Math.min(run.limit, run.base + 1 + Math.floor(t / LINE_S));
    if (t >= run.len - 1e-6) {
      now.count = run.limit;
      now.run = null;
      this.show();
      return;
    }
    if (c !== now.count) { now.count = c; this.show(); }
  }

  /** The one paint: everything on screen comes from { id, count, run }. */
  show() {
    const now = this._lpNow, j = job(now.id);
    const running = !!now.run;
    const el = (s) => this.root?.querySelector?.(s);
    const title = el('[data-title]');
    if (title) title.textContent = j ? `Job ${j.no}: ${j.title}` : 'Tap a job to start it';
    const machine = el('[data-machine]');
    if (machine) {
      let state = 'waiting', end = null, blank = 'Nothing printed yet';
      if (j?.kind === 'finite') { state = running ? 'printing' : 'stopped'; if (!running && now.count >= j.total) end = { text: 'It stopped by itself', tone: 3 }; }
      if (j?.kind === 'endless') { state = running ? 'printing' : 'paused'; if (!running) end = { text: 'The list goes on', tone: 2 }; }
      if (j?.kind === 'none') { state = 'stopped'; blank = '0 members'; }
      machine.innerHTML = machineHtml({ job: j, count: now.count, state, end, blank });
    }
    for (const b of this.root?.querySelectorAll?.('[data-job]') ?? []) b.setAttribute('aria-pressed', String(b.getAttribute('data-job') === now.id));
    const a = el('[data-act]');
    if (a) {
      const text = j?.kind === 'endless' ? (running ? 'Stop' : 'Keep printing') : (j?.kind === 'finite' && !running ? 'Print again' : '');
      a.textContent = text;
      a.hidden = !text;
    }
    if (this._lpFit !== !!a?.hidden) { this._lpFit = !!a?.hidden; this.relayout(); }
  }

  testState() {
    const now = this._lpNow;
    return { stage: this.stepIndex ?? 0, job: now.id, counter: now.count, running: !!now.run };
  }
}
