/**
 * TilesKit - the shared letter-tile look for the combinatorics L05 LetterTiles scenes.
 *
 * Written by LetterTilesScene-glue (L05 s11); LetterTilesScene (L05 s05) imports it and must not
 * edit it. It carries only what the two scenes share: a tile (a small card with a tag row on top
 * and one capital letter below), an empty slot box, a count chip, and the CSS for all three.
 * Nothing here knows about a board, a beat or a count.
 */

/** The shared look: the tile, the slot box and the count chip. */
export const TILES_CSS = `
.tk-tile { display: flex; flex-direction: column; align-items: center; gap: 2px; width: 60px;
  padding: 4px 2px 6px; border: var(--sim-border); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface); box-shadow: var(--sim-lift); color: var(--sim-label); }
.tk-tile--button { cursor: pointer; font-family: var(--sim-font); }
.tk-tile--button:hover { border-color: var(--sim-accent); }
.tk-tile--vowel { background: color-mix(in oklab, var(--sim-series-2) 14%, var(--sim-bg-surface)); }
.tk-tile--used { opacity: 0.38; box-shadow: none; }
.tk-tag { display: block; min-height: 16px; font-size: 14px; line-height: 1.15; font-weight: 700;
  letter-spacing: 0.02em; color: var(--sim-label-muted); }
.tk-tile--vowel .tk-tag { color: var(--sim-accent); }
.tk-letter { display: block; font-size: 26px; line-height: 1.1; font-weight: 800; }
.tk-slot { display: flex; align-items: center; justify-content: center; width: 60px; height: 62px;
  padding: 0; border: 2px dashed var(--sim-stroke); border-radius: var(--sim-radius-md);
  background: var(--sim-bg-deep); color: var(--sim-label); font-family: var(--sim-font); }
.tk-slot--filled { border-style: solid; background: var(--sim-bg-surface); box-shadow: var(--sim-lift); }
.tk-slot--sel { border-style: solid; border-color: var(--sim-accent); }
.tk-chip { display: inline-flex; align-items: center; justify-content: center; min-width: 34px;
  padding: 2px 10px; border: 2px solid var(--sim-stroke); border-radius: var(--sim-radius-pill);
  background: var(--sim-bg-surface); color: var(--sim-label); font-size: 18px; line-height: 1.3;
  font-weight: 800; font-variant-numeric: tabular-nums; }
.tk-chip--lit { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface)); }
.tk-chip--wait { opacity: 0.45; }
`;

/** A node with a class name. */
export function el(tag, cls) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  return n;
}

/**
 * One letter tile. o: { vowel, used, onTap, id }.
 * With onTap the tile is a button (the learner can press it); without it, a plain card.
 * A vowel tile carries the tag "vowel" in its tag row.
 */
export function letterTile(letter, o = {}) {
  const t = el(o.onTap ? 'button' : 'div', 'tk-tile'
    + (o.vowel ? ' tk-tile--vowel' : '')
    + (o.used ? ' tk-tile--used' : '')
    + (o.onTap ? ' tk-tile--button' : ''));
  if (o.onTap) {
    t.type = 'button';
    t.addEventListener('click', o.onTap);
  }
  const tag = el('span', 'tk-tag');
  tag.textContent = o.vowel ? 'vowel' : '';
  const l = el('span', 'tk-letter');
  l.textContent = letter;
  t.appendChild(tag);
  t.appendChild(l);
  if (o.id) t.id = o.id;
  if (o.used) t.setAttribute('aria-disabled', 'true');
  return t;
}

/**
 * One slot box. o: { letter, selected, onTap, id }.
 * An empty slot is dashed; a filled slot is solid; the selected slot has an accent border.
 */
export function slotBox(o = {}) {
  const s = el(o.onTap ? 'button' : 'div', 'tk-slot'
    + (o.letter ? ' tk-slot--filled' : '')
    + (o.selected ? ' tk-slot--sel' : ''));
  if (o.onTap) {
    s.type = 'button';
    s.addEventListener('click', o.onTap);
  }
  if (o.letter) {
    const l = el('span', 'tk-letter');
    l.textContent = o.letter;
    s.appendChild(l);
  }
  if (o.id) s.id = o.id;
  return s;
}

/** One count chip. o: { lit, wait, id }. */
export function countChip(value, o = {}) {
  const c = el('span', 'tk-chip'
    + (o.lit ? ' tk-chip--lit' : '')
    + (o.wait ? ' tk-chip--wait' : ''));
  c.textContent = String(value);
  if (o.id) c.id = o.id;
  return c;
}
