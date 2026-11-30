// ShelfKit - shared pieces for the L05 glue-and-zone scene family
// (GlueShelfScene and GlueShelfScene-zone): name chips, book spines, the
// taped block, chairs, shelf slots, the count ledger, the action button and
// the shared CSS. Builders and CSS only: no scene class, no timers, no DOM
// calls at import time.
import { fmtNum } from 'simulations/base/kit/SimText.js';
import { mulberry32 } from 'simulations/base/kit/SimLook.js';

// A DOM element: el('div', 'sk-unit', 'B1').
export function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = String(text);
  return node;
}

// A count the way the slides write it: 1,440 / 5,040.
export function countText(n) {
  return fmtNum(n);
}

// One name chip (a person on a chair): B1..B5, G1, G2. Never a drawn person.
export function chipEl(code, o = {}) {
  const c = el('span', 'sk-chip' + (o.girl ? ' sk-chip--girl' : ''), code);
  c.dataset.chip = code;
  return c;
}

// One book spine: MA1..MA3 maths, SA1..SA5 / S1..S3 science.
export function spineEl(code, o = {}) {
  const s = el('span', 'sk-spine ' + (o.maths ? 'sk-spine--maths' : 'sk-spine--sci'), code);
  s.dataset.spine = code;
  return s;
}

// The taped block: its members stay visible inside it.
export function blockEl(members, o = {}) {
  const b = el('span', 'sk-block');
  if (o.id) b.id = o.id;
  b.dataset.block = o.id || 'block';
  for (const m of members) b.appendChild(m);
  b.appendChild(el('span', 'sk-tape'));
  return b;
}

// One chair: a back and a seat pan, drawn under the row of units.
export function chairEl() {
  return el('span', 'sk-chair');
}

// A unit holder in a row of units. o.wide: the cell covers two chairs.
export function unitCell(o = {}) {
  const c = el('div', 'sk-unit' + (o.wide ? ' sk-unit--wide' : ''));
  if (o.id) c.id = o.id;
  return c;
}

// An empty slot on the shelf.
export function slotEl() {
  return el('div', 'sk-slot');
}

// The count ledger: two rows and a total row, in kit field markup.
// rows: [{ id, label }]. Every value starts as the kit's dashed "?" state.
export function ledgerEl(o = {}) {
  const card = el('article', 'sim-card sk-ledger');
  if (o.id) card.id = o.id;
  card.appendChild(el('h3', 'sim-title', o.title || 'Count'));
  const rows = [];
  for (const r of o.rows || []) {
    const field = el('div', 'sim-field sim-field--missing sk-ledrow');
    if (r.id) field.id = r.id;
    field.appendChild(el('span', 'sim-field__label', r.label));
    const value = el('span', 'sim-field__value');
    if (r.id) value.id = r.id + '-v';
    value.appendChild(el('span', 'sim-q', '?'));
    field.appendChild(value);
    card.appendChild(field);
    rows.push({ id: r.id, field, value });
  }
  const totalField = el('div', 'sim-field sim-field--missing sk-ledrow sk-ledrow--total');
  totalField.id = 'ledger-total';
  totalField.appendChild(el('span', 'sim-field__label', 'Total'));
  const totalValue = el('span', 'sim-field__value');
  totalValue.id = 'ledger-total-v';
  totalValue.appendChild(el('span', 'sim-q', '?'));
  totalField.appendChild(totalValue);
  card.appendChild(totalField);

  const set = (field, value, text) => {
    value.textContent = text;
    field.classList.remove('sim-field--missing');
    field.classList.add('sk-ledrow--set');
  };
  return {
    card,
    rows,
    totalField,
    totalValue,
    setRow(i, text) { if (rows[i]) set(rows[i].field, rows[i].value, text); },
    setTotal(text) { set(totalField, totalValue, text); },
  };
}

// An action button.
export function buttonEl(label, o = {}) {
  const b = el('button', 'sk-btn' + (o.accent ? ' sk-btn--accent' : ''), label);
  b.type = 'button';
  if (o.id) b.id = o.id;
  if (o.hint) b.setAttribute('aria-label', o.hint);
  if (typeof o.onClick === 'function') b.addEventListener('click', o.onClick);
  return b;
}

// A short hint chip for a beat the learner has to act on.
export function hintEl(text) {
  return el('span', 'sk-hint', text);
}

// count different orders of n things, seeded so a run always looks the same.
export function shuffleOrders(n, count, seed = 7) {
  const rnd = mulberry32(seed);
  const out = [];
  let cur = Array.from({ length: n }, (_, i) => i);
  for (let k = 0; k < count; k++) {
    const next = cur.slice();
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const t = next[i];
      next[i] = next[j];
      next[j] = t;
    }
    if (next.join() === cur.join()) {
      const t = next[0];
      next[0] = next[1];
      next[1] = t;
    }
    out.push(next);
    cur = next;
  }
  return out;
}

export const SHELF_KIT_CSS = [
  // the two columns: board and side card
  '.sk-grid { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: var(--sim-space-4); align-items: start; }',
  '.sk-board { display: grid; gap: var(--sim-space-3); }',
  '.sk-side { display: grid; gap: var(--sim-space-3); }',
  // a row of units, and the chairs they stand over
  '.sk-units { display: flex; align-items: flex-end; gap: var(--sim-space-1); }',
  '.sk-unit { flex: 1 1 0; min-width: 0; display: flex; align-items: flex-end; justify-content: center; }',
  '.sk-unit--wide { flex: 2 1 0; }',
  '.sk-chairs { display: flex; align-items: flex-end; gap: var(--sim-space-1); }',
  '.sk-chair { flex: 1 1 0; height: 34px; margin: 0 3px; border: var(--sim-border); border-bottom-width: 3px; border-radius: var(--sim-radius-sm) var(--sim-radius-sm) 0 0; background: var(--sim-bg-cell); }',
  // a name chip (a person), never a drawn figure
  '.sk-chip { display: inline-flex; align-items: center; justify-content: center; padding: 3px var(--sim-space-2); border: var(--sim-border); border-radius: var(--sim-radius-pill); background: var(--sim-bg-surface); color: var(--sim-label); font-size: var(--sim-text-md); font-weight: 700; white-space: nowrap; }',
  '.sk-chip--girl { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface)); }',
  // a book spine
  '.sk-spine { display: inline-flex; align-items: flex-end; justify-content: center; width: 40px; height: 100px; padding-bottom: var(--sim-space-1); border: var(--sim-border); border-radius: var(--sim-radius-sm) var(--sim-radius-sm) 0 0; color: var(--sim-label); font-size: var(--sim-text-md); font-weight: 700; }',
  '.sk-spine--maths { background: color-mix(in oklab, var(--sim-series-1) 26%, var(--sim-bg-surface)); border-color: var(--sim-series-1); }',
  '.sk-spine--sci { background: color-mix(in oklab, var(--sim-series-2) 26%, var(--sim-bg-surface)); border-color: var(--sim-series-2); }',
  // the taped block: members visible, a band of tape across the top
  '.sk-block { position: relative; display: inline-flex; align-items: flex-end; justify-content: center; gap: 2px; padding: 10px 3px 2px; border: 2px solid var(--sim-series-3); border-radius: var(--sim-radius-sm); background: color-mix(in oklab, var(--sim-series-3) 10%, var(--sim-bg-surface)); }',
  '.sk-tape { position: absolute; inset: 0 0 auto 0; height: 7px; border-radius: var(--sim-radius-sm) var(--sim-radius-sm) 0 0; background: var(--sim-series-3); }',
  // the shelf and its slots
  '.sk-shelf { display: flex; align-items: flex-end; gap: var(--sim-space-2); padding-bottom: var(--sim-space-1); border-bottom: 3px solid var(--sim-stroke); }',
  '.sk-slots { display: flex; align-items: flex-end; gap: var(--sim-space-2); }',
  '.sk-slot { flex: 1 1 0; min-width: 0; height: 100px; border: 1px dashed var(--sim-stroke); border-radius: var(--sim-radius-sm) var(--sim-radius-sm) 0 0; display: flex; align-items: flex-end; justify-content: center; }',
  '.sk-zone { flex: 3 1 0; min-width: 0; display: flex; flex-direction: column; gap: var(--sim-space-1); padding: var(--sim-space-2); border: 2px solid var(--sim-accent); border-radius: var(--sim-radius-md); background: color-mix(in oklab, var(--sim-accent) 8%, var(--sim-bg-surface)); }',
  '.sk-zone__label { font-size: var(--sim-text-md); font-weight: 700; color: var(--sim-label); }',
  '.sk-zone__slots { display: flex; align-items: flex-end; gap: var(--sim-space-2); }',
  '.sk-rest { flex: 5 1 0; min-width: 0; display: flex; align-items: flex-end; gap: var(--sim-space-2); }',
  // the tray of spines waiting to be shelved
  '.sk-tray { display: flex; flex-direction: column; gap: var(--sim-space-1); padding: var(--sim-space-2); border: 1px dashed var(--sim-stroke); border-radius: var(--sim-radius-md); }',
  '.sk-tray__label { font-size: var(--sim-text-md); font-weight: 700; color: var(--sim-label-muted); }',
  '.sk-tray__row { display: flex; align-items: flex-end; gap: var(--sim-space-2); flex-wrap: wrap; }',
  // the ledger
  '.sk-ledrow--total { font-size: var(--sim-text-lg); }',
  '.sk-ledrow--set { background: color-mix(in oklab, var(--sim-good) 12%, var(--sim-bg-deep)); }',
  // the action button and the hint chip
  '.sk-btn { font: inherit; font-size: var(--sim-text-md); font-weight: 700; padding: var(--sim-space-2) var(--sim-space-4); border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); color: var(--sim-label); cursor: pointer; }',
  '.sk-btn--accent { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface)); }',
  '.sk-btn:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }',
  '.sk-hint { align-self: flex-start; display: inline-flex; align-items: center; padding: var(--sim-space-1) var(--sim-space-3); border: 1px solid var(--sim-warning); border-radius: var(--sim-radius-pill); background: color-mix(in oklab, var(--sim-warning) 16%, var(--sim-bg-surface)); color: var(--sim-label); font-size: var(--sim-text-md); font-weight: 700; animation: sk-pulse 1.8s ease-in-out infinite; }',
  // the motion
  '@keyframes sk-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.6; } }',
  '@keyframes sk-hop { 0% { transform: none; } 40% { transform: translateY(-10px); } 100% { transform: none; } }',
  '@keyframes sk-pop { 0% { transform: scale(0.85); opacity: 0.4; } 100% { transform: none; opacity: 1; } }',
  '@keyframes sk-drop { 0% { transform: translateY(-20px); opacity: 0; } 100% { transform: none; opacity: 1; } }',
  '.sk-hop { animation: sk-hop 0.3s ease; }',
  '.sk-pop { animation: sk-pop 0.35s ease; }',
  '.sk-drop { animation: sk-drop 0.35s ease both; }',
  '@media (prefers-reduced-motion: reduce) { .sk-hop, .sk-pop, .sk-drop, .sk-hint { animation: none !important; } }',
  // portrait: one column, tighter pieces
  '.sim-dom-root--portrait .sk-grid { grid-template-columns: minmax(0, 1fr); }',
  '.sim-dom-root--portrait .sk-spine { width: 28px; height: 80px; }',
  '.sim-dom-root--portrait .sk-chair { height: 28px; margin: 0 2px; }',
  '.sim-dom-root--portrait .sk-slot { height: 84px; }',
].join('\n');
