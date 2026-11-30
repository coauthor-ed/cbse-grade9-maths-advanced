// ClubKit - shared pieces for the L05 club-election scene family
// (ClubElectionScene, ClubElectionScene-count, ClubElectionScene-committee).
// Constants and small HTML builders only: no scene class, no DOM calls at import time.
// CSS uses DOM-kit tokens only (docs/dom-scene-kit.md); no hex, no new --sim-* tokens.
import { esc } from 'simulations/base/SimUi.js';
import { fmtNum } from 'simulations/base/kit/SimText.js';

// The club's 12 members; the first three are the lesson's cast (Aarav, Bhavna, Chirag).
export const MEMBERS = [
  'Aarav', 'Bhavna', 'Chirag', 'Devika', 'Ishaan', 'Kavya',
  'Meera', 'Rahul', 'Sara', 'Tanvi', 'Uday', 'Zoya',
];

// The three posts, in reading order.
export const POSTS = ['President', 'Vice-President', 'Secretary'];

// All orderings of a small list (3 items -> 6).
export function permutations(items) {
  if (items.length <= 1) return [items.slice()];
  const out = [];
  for (let i = 0; i < items.length; i++) {
    const rest = items.slice(0, i).concat(items.slice(i + 1));
    for (const p of permutations(rest)) out.push([items[i]].concat(p));
  }
  return out;
}

// One chip. o.item: draggable member chip (data-item for simPick).
// o.lit: accent state (the order on show / the count lit). o.count: numeric chip.
export function chipHtml(text, o = {}) {
  const cls = ['ck-chip', o.lit ? 'ck-chip--lit' : '', o.count ? 'ck-chip--count' : '']
    .filter(Boolean).join(' ');
  const item = o.item ? ' data-item="' + esc(text) + '"' : '';
  return '<span class="' + cls + '"' + item + ' data-chip="' + esc(text) + '">' + esc(text) + '</span>';
}

// A labelled post card with a .ck-slot holder. o.inner: static slot content.
// o.count: numeric choices chip under the slot. o.attrs: extra attributes for the card.
export function postCardHtml(label, o = {}) {
  return '<article class="sim-card ck-post"' + (o.attrs || '') +
    ' data-bin="' + esc(label) + '" aria-label="' + esc(label) + ' post card">' +
    '<h3 class="sim-title">' + esc(label) + '</h3>' +
    '<div class="ck-slot">' + (o.inner || '') + '</div>' +
    (o.count != null
      ? '<div class="ck-postcount">' + chipHtml(String(o.count), { count: true }) +
        '<span class="ck-unit">choices</span></div>'
      : '') +
    '</article>';
}

// Product line under a fill row: "12 x 11 x 10" that completes to "= 1,320" when done.
export function productLineHtml() {
  return '<p class="ck-product" data-product aria-live="polite"></p>';
}

export function setProduct(el, factors, done) {
  if (!el) return;
  const lhs = factors.join(' <span class="ck-times">\u00d7</span> ');
  el.innerHTML = done
    ? lhs + ' <span class="ck-times">=</span> <strong class="ck-total">' + fmtNum(factors.reduce((a, b) => a * b, 1)) + '</strong>'
    : lhs + ' <span class="ck-times">= ?</span>';
}

export const CLUB_KIT_CSS = [
  '.ck-chip { display: inline-flex; align-items: center; justify-content: center; padding: var(--sim-space-1) var(--sim-space-3); border: var(--sim-border); border-radius: var(--sim-radius-pill); background: var(--sim-bg-cell); color: var(--sim-label); font-size: var(--sim-text-md); line-height: 1.25; }',
  '.ck-chip--lit { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); font-weight: 600; }',
  '.ck-chip--count { font-variant-numeric: tabular-nums; }',
  '.ck-pool { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); align-content: flex-start; }',
  '.ck-post .ck-slot { min-height: 52px; display: flex; align-items: center; justify-content: center; border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-cell); }',
  '.ck-postcount { display: flex; align-items: center; gap: var(--sim-space-2); margin-top: var(--sim-space-2); }',
  '.ck-unit { color: var(--sim-label-muted); font-size: var(--sim-text-sm); }',
  '.ck-product { font-size: var(--sim-text-lg); font-variant-numeric: tabular-nums; margin: 0; }',
  '.ck-times { color: var(--sim-label-muted); padding: 0 var(--sim-space-1); }',
  '.ck-total { font-size: var(--sim-text-xl); }',
  '.ck-actions { display: flex; align-items: center; gap: var(--sim-space-3); flex-wrap: wrap; }',
  '.ck-btn { font-size: var(--sim-text-md); padding: var(--sim-space-2) var(--sim-space-4); border: var(--sim-border); border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); color: var(--sim-label); cursor: pointer; }',
  '.ck-btn:disabled { opacity: 0.5; cursor: default; }',
  '.ck-btn--accent { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface)); font-weight: 600; }',
].join('\n');
