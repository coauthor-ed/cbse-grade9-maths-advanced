// ChooserKit - the shared gate chain for the L07 tool-chooser family
// (ToolChooserScene and ToolChooserScene-problems). A helper class the scenes
// instantiate: it owns the three gate cards, the six branch buttons, the four
// tool cards and the walk state. No scene class, no timers, no DOM calls at
// import time. CSS uses DOM-kit tokens only (docs/dom-scene-kit.md).

// The three gates, in the order the chain asks them. 'next' = the branch
// continues down the chain; anything else is the tool card the branch lands on.
export const GATES = [
  { q: 'Can things repeat?', swap: '', yes: 'nr', no: 'next' },
  { q: 'Does order matter?', swap: 'Swap two of the things - does the outcome change?', yes: 'next', no: 'ncr' },
  { q: 'Are all n used?', swap: '', yes: 'nf', no: 'npr' },
];

// The four tools the chain lands on (the slide's own notation).
export const TOOLS = [
  { id: 'nr', symbol: 'nʳ', meaning: 'repeats allowed' },
  { id: 'ncr', symbol: 'ⁿCᵣ', meaning: 'order does not matter' },
  { id: 'nf', symbol: 'n!', meaning: 'all n used' },
  { id: 'npr', symbol: 'ⁿPᵣ', meaning: 'only r of n used' },
];

// A DOM element: el('div', 'ck-wrap').
function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = String(text);
  return node;
}

// Add or drop one class name.
export function setClass(node, name, on) {
  if (!node) return;
  const cur = String(node.className || '').split(/\s+/).filter(Boolean);
  const has = cur.indexOf(name) >= 0;
  if (on === has) return;
  node.className = (on ? cur.concat([name]) : cur.filter(c => c !== name)).join(' ');
}

// Write the landing chip on a landed tool card. kind: 'count' | 'miss' | ''.
export function landChip(chip, kind, text) {
  if (!chip) return;
  chip.textContent = text == null ? '' : String(text);
  chip.className = 'ck-land' + (kind ? ' ck-land--' + kind : '');
}

// The gate chain. opts:
//   onLand(toolId, chip, card) - the scene fills the landing chip.
//   revealTools (default true) - when false the tool cards show a "?" and the
//   symbol and its meaning appear only on the card the chip lands on.
//   chipOnLand (default true) - when false a landing lights the tool card
//   without putting a chip on it.
//   afterChain - an element the scene puts between the chain and the buttons.
//   beforeChain - an element the scene puts above the chain.
export class ChooserChain {
  constructor(host, opts = {}) {
    this.host = host;
    this.opts = opts || {};
    this.walked = [null, null, null];
    this.landedId = null;
    this.liveGate = 0;
    this._gates = [];
    this._tools = {};
  }

  renderChain() {
    const wrap = el('div', 'ck-wrap');

    const prob = el('div', 'sim-card ck-problem ck-off');
    prob.dataset.problem = 'problem';
    prob.appendChild(el('p', 'ck-problem-kicker', 'Problem'));
    this._problemText = el('p', 'ck-problem-text', '');
    prob.appendChild(this._problemText);
    wrap.appendChild(prob);
    this._problemEl = prob;

    if (this.opts.beforeChain) wrap.appendChild(this.opts.beforeChain);

    const chain = el('div', 'ck-chain');
    this._chainEl = chain;

    GATES.forEach((g, i) => {
      // the gate card
      const card = el('article', 'sim-card ck-gate ck-g' + i);
      card.dataset.gate = String(i);
      const head = el('div', 'ck-gate-head');
      head.appendChild(el('span', 'sim-tag', 'Gate ' + (i + 1)));
      const hint = el('span', 'sim-tag ck-hint ck-off', 'answer Yes or No');
      hint.dataset.hint = String(i);
      head.appendChild(hint);
      card.appendChild(head);
      card.appendChild(el('h3', 'sim-title ck-q', g.q));
      if (g.swap) card.appendChild(el('p', 'ck-swap', g.swap));
      chain.appendChild(card);
      this._gates[i] = { card, hint, yes: null, no: null };

      // the two branch buttons: the landing one points right, the one that
      // goes on down the chain points down. No button ever names a tool.
      ['yes', 'no'].forEach(k => {
        const target = g[k];
        const b = el('button', 'ck-br ck-b' + i + k, (k === 'yes' ? 'Yes' : 'No') + (target === 'next' ? ' ↓' : ' →'));
        b.type = 'button';
        b.dataset.gate = String(i);
        b.dataset.answer = k;
        b.setAttribute('aria-label', (k === 'yes' ? 'Yes' : 'No') + ' at gate ' + (i + 1));
        b.addEventListener('click', () => this.answerGate(i, k === 'yes'));
        chain.appendChild(b);
        this._gates[i][k] = b;
      });

      // the tool card(s) this gate can land on
      const lands = TOOLS.filter(t => g.yes === t.id || g.no === t.id);
      lands.forEach(t => chain.appendChild(this._toolCard(t)));
    });

    wrap.appendChild(chain);
    if (this.opts.afterChain) wrap.appendChild(this.opts.afterChain);

    const foot = el('div', 'ck-actions');
    const reset = el('button', 'ck-btn', 'Reset');
    reset.type = 'button';
    reset.dataset.reset = 'reset';
    reset.addEventListener('click', () => this.reset());
    foot.appendChild(reset);
    wrap.appendChild(foot);

    this.host.appendChild(wrap);
    this._refresh();
  }

  _toolCard(t) {
    const card = el('article', 'sim-card ck-tool ck-t-' + t.id);
    card.dataset.tool = t.id;
    const sym = el('span', 'ck-tool-symbol', this.opts.revealTools === false ? '?' : t.symbol);
    const mean = el('span', 'ck-tool-meaning' + (this.opts.revealTools === false ? ' ck-off' : ''), t.meaning);
    card.appendChild(sym);
    card.appendChild(mean);
    if (this.opts.revealTools === false) setClass(card, 'ck-tool--unknown', true);
    this._tools[t.id] = { card, sym, mean, symbol: t.symbol, chips: [] };
    return card;
  }

  // The problem card on top of the chain (this variant's own card).
  setProblem(text) {
    if (!this._problemText) return;
    this._problemText.textContent = text == null ? '' : String(text);
    setClass(this._problemEl, 'ck-off', !text);
  }

  // Put the chain into a known state: walked answers, the live gate, nothing lit.
  setWalk(walked, liveGate) {
    this.walked = [0, 1, 2].map(i => (walked && walked[i]) || null);
    this.landedId = null;
    this.liveGate = liveGate == null ? 0 : liveGate;
    this._clearLanding();
    this._refresh();
  }

  reset() {
    this.setWalk([null, null, null], 0);
  }

  // Answer the live gate. Lights the branch and either wakes the next gate
  // or lands on a tool card.
  answerGate(i, yes) {
    if (i !== this.liveGate) return false;
    if (this.walked[i]) return false;
    const g = GATES[i];
    const target = yes ? g.yes : g.no;
    this.walked[i] = yes ? 'yes' : 'no';
    this.liveGate = target === 'next' ? i + 1 : -1;
    this._refresh();
    if (target !== 'next') this.landOn(target);
    return true;
  }

  // Light a tool card and put the landing chip on it.
  landOn(toolId) {
    const rec = this._tools[toolId];
    if (!rec) return null;
    this.landedId = toolId;
    if (this.opts.revealTools === false) {
      rec.sym.textContent = rec.symbol;
      setClass(rec.mean, 'ck-off', false);
      setClass(rec.card, 'ck-tool--unknown', false);
    }
    setClass(rec.card, 'ck-tool--lit', true);
    rec.chips.forEach(c => { c.textContent = ''; setClass(c, 'ck-off', true); });
    if (this.opts.chipOnLand === false) {
      if (this.opts.onLand) this.opts.onLand(toolId, null, rec.card);
      return null;
    }
    const chip = el('span', 'ck-land', '');
    rec.card.appendChild(chip);
    rec.chips.push(chip);
    if (this.opts.onLand) this.opts.onLand(toolId, chip, rec.card);
    return chip;
  }

  _clearLanding() {
    Object.keys(this._tools).forEach(id => {
      const rec = this._tools[id];
      setClass(rec.card, 'ck-tool--lit', false);
      setClass(rec.card, 'ck-tool--miss', false);
      rec.chips.forEach(c => { c.textContent = ''; setClass(c, 'ck-off', true); });
      if (this.opts.revealTools === false) {
        rec.sym.textContent = '?';
        setClass(rec.mean, 'ck-off', true);
        setClass(rec.card, 'ck-tool--unknown', true);
      }
    });
  }

  _refresh() {
    GATES.forEach((g, i) => {
      const A = this._gates[i];
      const ans = this.walked[i];
      const live = this.liveGate === i;
      setClass(A.card, 'ck-gate--live', live);
      setClass(A.card, 'ck-gate--pending', !live && ans === null);
      setClass(A.hint, 'ck-off', !live);
      ['yes', 'no'].forEach(k => {
        const b = A[k];
        b.disabled = !live || ans !== null;
        setClass(b, 'ck-br--lit', ans === k);
      });
    });
  }
}

export const CHOOSER_KIT_CSS = [
  '.ck-wrap { display: flex; flex-direction: column; gap: var(--sim-space-3); }',
  '.ck-off { display: none; }',
  '.ck-problem { border-color: var(--sim-accent); }',
  '.ck-problem-kicker { margin: 0 0 var(--sim-space-1); font-size: var(--sim-text-sm); color: var(--sim-label-muted); }',
  '.ck-problem-text { margin: 0; font-size: var(--sim-text-lg); }',
  '.ck-chain { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.62fr) minmax(0, 0.95fr); gap: var(--sim-space-2) var(--sim-space-3); align-items: start; }',
  '.ck-g0 { grid-column: 1; grid-row: 1 / span 2; }',
  '.ck-g1 { grid-column: 1; grid-row: 3 / span 2; }',
  '.ck-g2 { grid-column: 1; grid-row: 5 / span 2; }',
  '.ck-b0y { grid-column: 2; grid-row: 1; }',
  '.ck-b0n { grid-column: 2; grid-row: 2; }',
  '.ck-b1y { grid-column: 2; grid-row: 4; }',
  '.ck-b1n { grid-column: 2; grid-row: 3; }',
  '.ck-b2y { grid-column: 2; grid-row: 5; }',
  '.ck-b2n { grid-column: 2; grid-row: 6; }',
  '.ck-t-nr { grid-column: 3; grid-row: 1; }',
  '.ck-t-ncr { grid-column: 3; grid-row: 3; }',
  '.ck-t-nf { grid-column: 3; grid-row: 5; }',
  '.ck-t-npr { grid-column: 3; grid-row: 6; }',
  '.ck-gate { display: flex; flex-direction: column; gap: var(--sim-space-2); }',
  '.ck-gate-head { display: flex; align-items: center; gap: var(--sim-space-2); flex-wrap: wrap; }',
  '.ck-gate--live { border-color: var(--sim-accent); }',
  '.ck-gate--pending { opacity: 0.55; }',
  '.ck-q { font-size: var(--sim-text-lg); margin: 0; }',
  '.ck-swap { margin: 0; font-size: var(--sim-text-sm); color: var(--sim-label-muted); }',
  '.ck-hint { animation: ck-pulse 1.6s ease-in-out infinite; }',
  '@keyframes ck-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }',
  '.ck-br { font: inherit; font-size: var(--sim-text-md); padding: var(--sim-space-2) var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-pill); background: var(--sim-bg-cell); color: var(--sim-label); cursor: pointer; }',
  '.ck-br:disabled { opacity: 0.45; cursor: default; }',
  '.ck-br--lit { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); font-weight: 600; }',
  '.ck-tool { display: flex; flex-direction: column; align-items: center; gap: var(--sim-space-1); text-align: center; }',
  '.ck-tool--unknown { border-style: dashed; }',
  '.ck-tool--lit { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface)); }',
  '.ck-tool--miss { border-color: var(--sim-error); }',
  '.ck-tool-symbol { font-size: var(--sim-text-xl); font-weight: 600; }',
  '.ck-tool-meaning { font-size: var(--sim-text-sm); color: var(--sim-label-muted); }',
  '.ck-land { display: inline-block; font-size: var(--sim-text-sm); padding: var(--sim-space-1) var(--sim-space-2); border-radius: var(--sim-radius-pill); border: var(--sim-border); background: var(--sim-bg-cell); color: var(--sim-label); }',
  '.ck-land--count { border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface)); font-weight: 600; animation: ck-roll 420ms ease-out both; }',
  '.ck-land--miss { border-color: var(--sim-error); color: var(--sim-label); }',
  '@keyframes ck-roll { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }',
  '.ck-actions { display: flex; gap: var(--sim-space-2); flex-wrap: wrap; }',
  '.ck-btn { font: inherit; font-size: var(--sim-text-md); padding: var(--sim-space-2) var(--sim-space-4); border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); color: var(--sim-label); cursor: pointer; }',
  '@media (prefers-reduced-motion: reduce) { .ck-hint { animation: none; } .ck-land--count { animation: none; } }',
  '.sim-dom-root--portrait .ck-chain { grid-template-columns: minmax(0, 1fr); }',
  '.sim-dom-root--portrait .ck-chain > * { grid-column: 1; grid-row: auto; }',
].join('\n');
