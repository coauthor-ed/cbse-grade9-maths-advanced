/**
 * ListPrinterBase - the machine drawn by the L07 list-printer scenes of courses/sets:
 *   ListPrinterScene       (blk-l07-s01, the three jobs and their three endings)
 *   ListPrinterScene-empty (blk-l07-s05, beat 0: Job 3 and its blank paper)
 * Helpers only: the job table, the machine's markup and its sheet. The machine is flat CSS: a printer
 * with one big counter, and a sheet of paper under its slot, newest line at the top.
 */

/** One printed line every 90 ms. */
export const LINE_S = 0.09;

const NAMES = [
  'Aarav', 'Aditi', 'Aisha', 'Ananya', 'Arjun', 'Bhavna', 'Chetan', 'Deepa', 'Dev', 'Divya',
  'Farah', 'Gaurav', 'Harini', 'Imran', 'Isha', 'Jaya', 'Kabir', 'Kavya', 'Lakshmi', 'Manish',
  'Meera', 'Naina', 'Nikhil', 'Omkar', 'Pooja', 'Priya', 'Rahul', 'Rani', 'Rohan', 'Sahil',
  'Sana', 'Shreya', 'Simran', 'Tara', 'Tenzin', 'Uma', 'Varun', 'Vikram', 'Yash', 'Zoya',
];

/** The three jobs. member(k) is the k-th printed member; total is where a finite job stops. */
export const JOBS = [
  { id: 'students', no: 1, title: 'Students of your class', short: 'Your class', kind: 'finite', total: 40, member: (k) => NAMES[k] ?? '', tone: 1 },
  { id: 'multiples', no: 2, title: 'Multiples of 5 greater than 20', short: 'Multiples of 5', kind: 'endless', total: null, member: (k) => String(25 + 5 * k), tone: 2 },
  { id: 'primes', no: 3, title: 'Prime numbers that are composite', short: 'Prime and composite', kind: 'none', total: 0, member: () => '', tone: 5 },
];

export const LP_CSS = `
.lp { display: flex; flex-direction: column; gap: var(--sim-space-2); padding: var(--sim-space-2) var(--sim-space-3) var(--sim-space-3); box-sizing: border-box; }
.lp-head { display: flex; justify-content: center; min-height: 34px; }
.lp-title { font: 700 var(--sim-text-xl)/1.15 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); text-align: center; }
.lp-body { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: var(--sim-space-4); align-items: start; }
.lp-machine { min-width: 0; }
.lp-printer { position: relative; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: var(--sim-space-3);
  padding: var(--sim-space-2) var(--sim-space-4); border-radius: var(--look-pill-md, var(--sim-radius-lg)); box-sizing: border-box;
  background: var(--sim-bg-cell); border: calc(3px * var(--look-rim)) solid var(--sim-stroke);
  box-shadow: 0 calc(5px * var(--look-lip)) 0 var(--sim-stroke); }
.lp-reading { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.lp-cap { font: 700 var(--sim-text-md)/1.15 var(--sim-font); color: var(--sim-label-muted); }
.lp-state { font: 800 var(--sim-text-lg)/1.15 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.lp-count { font: 700 56px/1.05 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); font-variant-numeric: tabular-nums; }
.lp-paper { position: relative; margin: 0 var(--sim-space-4); height: 248px; overflow: hidden; box-sizing: border-box;
  padding: var(--sim-space-3) var(--sim-space-4) 0; background: var(--sim-bg-surface);
  border: calc(2px * var(--look-rim)) solid var(--sim-stroke); border-top: 0; border-radius: 0 0 var(--sim-radius-md) var(--sim-radius-md); }
.lp-lines { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.lp-lines li { font: 700 var(--sim-text-xl)/30px var(--sim-font-display, var(--sim-font)); color: var(--sim-label); font-variant-numeric: tabular-nums;
  border-bottom: calc(1.5px * var(--look-rim)) solid color-mix(in oklab, var(--sim-stroke) 40%, var(--sim-bg-surface)); }
.lp-blank { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; text-align: center; padding: var(--sim-space-3);
  font: 700 var(--sim-text-xl)/1.2 var(--sim-font-display, var(--sim-font)); color: var(--sim-label-muted); }
.lp-end { position: absolute; left: 50%; bottom: var(--sim-space-3); transform: translateX(-50%); white-space: nowrap;
  padding: 4px 16px; border-radius: var(--look-pill); background: color-mix(in oklab, var(--lp-c) 24%, var(--sim-bg-surface));
  border: calc(2.5px * var(--look-rim)) solid var(--lp-c); color: var(--sim-label);
  font: 700 var(--sim-text-lg)/1.2 var(--sim-font-display, var(--sim-font)); animation: lp-in 0.42s var(--look-spring) both; }
@keyframes lp-in { from { opacity: 0; scale: 0.6; } to { opacity: 1; scale: 1; } }
.lp-side { display: flex; flex-direction: column; gap: var(--sim-space-2); min-width: 0; }
.lp-job { --lp-c: var(--sim-stroke); appearance: none; display: flex; align-items: center; gap: var(--sim-space-2); width: 100%; min-height: 64px; box-sizing: border-box; margin: 0;
  padding: var(--sim-space-2) var(--sim-space-3); text-align: left; cursor: pointer; border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); border: calc(2.5px * var(--look-rim)) solid var(--lp-c); color: var(--sim-label);
  box-shadow: 0 calc(3px * var(--look-lip)) 0 var(--lp-c); transition: transform 0.12s var(--look-spring), background-color 0.12s ease; }
.lp-job[aria-pressed="true"] { background: color-mix(in oklab, var(--lp-c) 24%, var(--sim-bg-surface)); transform: translateY(calc(2px * var(--look-lip)));
  box-shadow: 0 calc(1px * var(--look-lip)) 0 var(--lp-c); }
.lp-no { flex: none; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  background: var(--lp-c); color: var(--lp-i); font: 700 var(--sim-text-lg)/1 var(--sim-font-display, var(--sim-font)); }
.lp-name { min-width: 0; font: 700 var(--sim-text-md)/1.15 var(--sim-font); }
.lp-act { appearance: none; min-height: 46px; padding: 6px 18px; cursor: pointer; align-self: center; border-radius: var(--look-pill);
  background: var(--sim-bg-surface); color: var(--sim-label); border: calc(2.5px * var(--look-rim)) solid var(--sim-stroke);
  box-shadow: 0 calc(3px * var(--look-lip)) 0 var(--sim-stroke); font: 700 var(--sim-text-md)/1.1 var(--sim-font-display, var(--sim-font)); }
.lp-act[hidden] { display: none; }
.lp-act:active, .lp-job:active { transform: translateY(calc(2px * var(--look-lip))); }
.lp-job:focus-visible, .lp-act:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.sim-dom-root--portrait .lp { padding: var(--sim-space-2); }
.sim-dom-root--portrait .lp-title { font-size: var(--sim-text-lg); }
.sim-dom-root--portrait .lp-body { grid-template-columns: minmax(0, 1fr); gap: var(--sim-space-2); }
.sim-dom-root--portrait .lp-paper { height: 196px; }
.sim-dom-root--portrait .lp-side { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--sim-space-1); }
.sim-dom-root--portrait .lp-job { flex-direction: column; align-items: center; gap: 2px; min-height: 86px; padding: 6px 4px; text-align: center; }
.sim-dom-root--portrait .lp-act { grid-column: 1 / -1; }
@media (prefers-reduced-motion: reduce) { .lp-end { animation: none; } .lp-job { transition: none; } }
`;

/** How many paper lines fit: the sheet shows the newest ones. */
const SHOWN = 7, SHOWN_END = 5;

/**
 * The printer and its paper.
 * o: { job, count, state, end: { text, tone }, blank }
 */
export function machineHtml(o) {
  const job = o.job, n = o.count ?? 0;
  const lines = [];
  if (job && job.kind !== 'none') {
    const room = o.end ? SHOWN_END : SHOWN;
    for (let k = n - 1; k >= 0 && k >= n - room; k--) {
      const age = n - 1 - k;
      lines.push(`<li style="opacity:${(1 - age * 0.09).toFixed(2)}">${job.member(k)}</li>`);
    }
  }
  const blank = !lines.length ? `<div class="lp-blank">${o.blank ?? ''}</div>` : '';
  const end = o.end ? `<div class="lp-end" style="--lp-c:var(--sim-series-${o.end.tone})">${o.end.text}</div>` : '';
  return `<div class="lp-printer"><span class="lp-reading"><span class="lp-cap">members printed</span><span class="lp-state">${o.state ?? ''}</span></span>`
    + `<span class="lp-count" data-count>${n}</span></div>`
    + `<div class="lp-paper"><ol class="lp-lines">${lines.join('')}</ol>${blank}${end}</div>`;
}
