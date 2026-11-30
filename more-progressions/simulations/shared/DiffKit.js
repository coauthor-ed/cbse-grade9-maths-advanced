/**
 * DiffKit - the course cast for difference tables (more-progressions L04, L05). Plain functions for an SvgScene, like ProgKit.
 *   diffTable(rows, o)      a staggered table: each difference centred BETWEEN the two numbers it comes from -> geometry
 *   cnkChip(n, k, o)        a flat C(n, k) label, optional value: 'C(4, 2) = 6'
 *   DIFF_ROLE, DIFF_KIT_CSS role per row ('term', 'd1', 'd2', 'd3'; the S row 'total'); add DIFF_KIT_CSS after PROG_KIT_CSS
 * Doc: DiffKit.md. Every function returns { svg, over, ... } (svg into the stage svg, over into the overlay). Design px at scale 1.
 * Colours are tokens only (ProgKit roles). ASCII only. Cells and tags are flat labels, never buttons.
 */
import { esc } from 'simulations/base/SimUi.js';
import { na } from 'simulations/base/kit/SimNarration.js';
import { DIM, mathHtml, mathW, mathText, roleInk, roleCol } from './ProgKit.js';

/** Role of table row r (0 terms, 1..3 differences); the S row is r = -1. */
export const DIFF_ROLE = ['term', 'd1', 'd2', 'd3'];
const roleOf = (r) => (r < 0 ? 'total' : DIFF_ROLE[r] ?? 'd3');
const TAGS = ['b', 'a', 'd', 'd_1'];

const n1 = (v) => (Math.round(v * 10) / 10).toString();
const F = 'var(--sim-font-display, var(--sim-font))';

/** A cell set: true (all), a function (r, i), a list of [r, i] pairs, or { r: true | [i, ...] }. -> (r, i) => bool */
function pick(spec) {
  if (spec == null || spec === false) return () => false;
  if (spec === true) return () => true;
  if (typeof spec === 'function') return spec;
  if (Array.isArray(spec)) return (r, i) => spec.some((p) => p[0] === r && p[1] === i);
  return (r, i) => { const v = spec[r]; return v === true || (Array.isArray(v) && v.includes(i)); };
}

/**
 * diffTable(rows, o): rows[0] the terms, rows[1] the first differences, ... (numbers or sources; '...' a dots gap).
 * Row r is shifted r half-columns right, so difference (r, i) sits centred between (r - 1, i) and (r - 1, i + 1).
 * o: x (centre of the first term; or o.cx: the terms row centred on cx), y (terms row centre), size (34, cell text),
 *   colW (column pitch, 2.2 size), dy (row pitch, 2.1 size), cellW (cell width; default fits the widest number, at most colW - 6),
 *   labels (one per row, plain words, '\n' breaks a line; right-aligned before the row's first cell), labelSize (26),
 *   tags (true: b, a, d, d_1 | a list of sources | { r: source }) shown as 'b =' before the first cell of the row, tagSize (30),
 *   lit (cell set; every other cell 0.45), dim (cell set 0.45), hidden (cell set: dashed '?'), extra (cell set: dashed outline,
 *   new cells added at the right), hero (cell set ringed), ring (row indices: one outline round the whole row),
 *   links (cell set: two subtraction strokes from the two numbers above down to that difference),
 *   adds (cell set: adding back, a stroke from the left neighbour and one from the cell below-left into that cell),
 *   delay ((r, i) -> seconds | null: the cell pops in then; its strokes draw just before), dimRows (row indices 0.45),
 *   sumRow (values: the S row ON TOP, series-3; its differences are the terms), sumShift (half-columns; default -1 when
 *   sumRow has one more value than the terms (it starts with S_0 = 0), else +1: S_1 between t_1 and t_2),
 *   above ({ 'r,i': source }: a small muted label above a cell, e.g. 't_8').
 *   narr (a data-narr id for every cell, or a fn (r, i) -> id; '-' hides a cell).
 * The S row is row -1 in every cell set and in cell(-1, j).
 * Returns { svg, over, cell(r, i) -> { cx, cy, w, h, top, bottom, left, right }, rowY(r), colX(r, i), colW, cellW, h,
 *   left, right, top, bottom }.
 */
export function diffTable(rows, o = {}) {
  const size = o.size ?? 34, colW = o.colW ?? Math.round(size * 2.2), dy = o.dy ?? Math.round(size * 2.1);
  const h = Math.round(size * 1.5);
  const S = o.sumRow ? o.sumRow.map(String) : null;
  const R = rows.map((row) => row.map(String));
  const all = [...R.flat(), ...(S ?? [])].filter((t) => t !== '...');
  const natural = Math.max(size * 1.4, ...all.map((t) => mathW(t, size) + size * 0.5));
  const cellW = o.cellW ?? Math.min(colW - 6, natural);
  const nCols = R[0].length;
  const x0 = o.cx != null ? o.cx - ((nCols - 1) * colW) / 2 : (o.x ?? 0);
  const y0 = o.y ?? 0;
  const sumShift = o.sumShift ?? (S && S.length === nCols + 1 ? -1 : 1);
  const colX = (r, i) => x0 + (i + (r < 0 ? sumShift / 2 : r / 2)) * colW;
  const rowY = (r) => y0 + r * dy;
  const cell = (r, i) => {
    const cx = colX(r, i), cy = rowY(r);
    return { cx, cy, w: cellW, h, top: cy - h / 2, bottom: cy + h / 2, left: cx - cellW / 2, right: cx + cellW / 2 };
  };
  const isLit = o.lit != null ? pick(o.lit) : () => true;
  const isDim = pick(o.dim), isHidden = pick(o.hidden), isExtra = pick(o.extra), isHero = pick(o.hero);
  const isLink = pick(o.links), isAdd = pick(o.adds);
  const dimRow = (r) => (o.dimRows ?? []).includes(r);
  const dimmed = (r, i) => !isLit(r, i) || isDim(r, i) || dimRow(r);
  const delay = typeof o.delay === 'function' ? o.delay : () => null;
  const narrId = typeof o.narr === 'function' ? o.narr : o.narr ? () => o.narr : () => null;
  let svg = '', over = '';

  const lines = []; // [r, values] in paint order: S row, then terms down.
  if (S) lines.push([-1, S]);
  R.forEach((row, r) => lines.push([r, row]));

  for (const [r, row] of lines) {
    const role = roleOf(r), c = roleCol(role);
    row.forEach((t, i) => {
      const b = cell(r, i), d = delay(r, i), dm = dimmed(r, i), nn = narrId(r, i);
      const anim = d != null ? ` pk-pop` : '';
      const st = `${d != null ? `;--d:${d.toFixed(2)}s` : ''}${dm ? `;opacity:${DIM}` : ''}`;
      if (t === '...') {
        over += `<span class="pk-dots${d != null ? ' pk-in' : ''}"${na(nn)} style="left:${n1(b.cx)}px;top:${n1(b.cy)}px;font-size:${size}px${st}">\u2026</span>`;
        return;
      }
      const cls = ['pk-chip', isHidden(r, i) ? 'pk-chip--hidden' : '', isExtra(r, i) ? 'dk-extra' : '', isHero(r, i) ? 'pk-chip--hero' : ''].filter(Boolean).join(' ');
      const body = isHidden(r, i) ? '?' : mathHtml(t);
      over += `<span class="${cls}${anim}"${na(nn)} style="left:${n1(b.cx)}px;top:${n1(b.cy)}px;width:${n1(b.w)}px;height:${h}px;font-size:${size}px;--c:${c}${st}">${body}</span>`;
      const ab = o.above?.[`${r},${i}`];
      if (ab) over += mathText(b.cx, b.top - 20, ab, { size: Math.max(26, size * 0.72), color: 'var(--sim-label-muted)', dim: dm, cls: d != null ? 'pk-in' : '', style: d != null ? `--d:${d.toFixed(2)}s` : '' }).over;
      // Strokes: subtraction (from the two numbers above) and adding back (from the left and from below-left).
      const sd = d != null ? Math.max(0, d - 0.2) : null;
      const sa = sd != null ? ` class="pk-svgin"` : '';
      const ss = `fill:none;stroke:${c};stroke-width:3;stroke-linecap:round${sd != null ? `;--d:${sd.toFixed(2)}s` : ''}${dm ? `;opacity:${DIM}` : ''}`;
      if (isLink(r, i) && r > 0) {
        const p = cell(r - 1, i), q = cell(r - 1, i + 1);
        svg += `<path d="M${n1(p.cx + 2)} ${n1(p.bottom + 4)}L${n1(b.cx - b.w * 0.2)} ${n1(b.top - 4)}M${n1(q.cx - 2)} ${n1(q.bottom + 4)}L${n1(b.cx + b.w * 0.2)} ${n1(b.top - 4)}"${sa} style="${ss}"/>`;
      }
      if (isAdd(r, i) && i > 0) {
        const l = cell(r, i - 1), u = cell(r + 1, i - 1);
        const hx = b.left - 5, hy = b.cy, ux = b.cx - b.w * 0.18, uy = b.bottom + 5;
        svg += `<path d="M${n1(l.right + 5)} ${n1(l.cy)}L${n1(hx)} ${n1(hy)}M${n1(hx - 7)} ${n1(hy - 6)}L${n1(hx)} ${n1(hy)}L${n1(hx - 7)} ${n1(hy + 6)}`
          + `M${n1(u.cx + 4)} ${n1(u.top - 5)}L${n1(ux)} ${n1(uy)}M${n1(ux - 9)} ${n1(uy + 2)}L${n1(ux)} ${n1(uy)}L${n1(ux - 1)} ${n1(uy + 9)}"${sa} style="${ss};stroke-linejoin:round"/>`;
      }
    });
    // Lead: tag ('b =') and label before the first cell.
    const first = cell(r, 0), fdim = dimmed(r, 0) || dimRow(r), fd = delay(r, 0);
    const anim = fd != null ? { cls: 'pk-in', style: `--d:${fd.toFixed(2)}s` } : {};
    let lx = first.left - 10 - ((o.ring ?? []).includes(r) ? 10 : 0);
    const tag = r < 0 ? (o.sumTag ?? null) : o.tags === true ? TAGS[r] : Array.isArray(o.tags) ? o.tags[r] : o.tags?.[r];
    if (tag) {
      const ts = o.tagSize ?? Math.max(26, Math.round(size * 0.88)), src = `${tag} =`;
      over += mathText(lx, first.cy, src, { size: ts, anchor: 'end', tone: role, dim: fdim, ...anim }).over;
      lx -= mathW(src, ts) + 14;
    }
    const lab = r < 0 ? o.sumLabel : o.labels?.[r];
    if (lab) {
      const ls = o.labelSize ?? 26;
      over += `<span class="pk-lab dk-lead${anim.cls ? ' pk-in' : ''}" style="left:${n1(lx)}px;top:${n1(first.cy)}px;transform:translate(-100%,-50%);font-size:${ls}px;color:${roleInk(role)}${fdim ? `;opacity:${DIM}` : ''}${anim.style ? ';' + anim.style : ''}">${esc(lab).replace(/\n/g, '<br>')}</span>`;
    }
  }
  // Ring round whole rows (the row of equal numbers).
  for (const r of o.ring ?? []) {
    const row = r < 0 ? S : R[r];
    if (!row) continue;
    const a = cell(r, 0), z = cell(r, row.length - 1), pad = 9, d = delay(r, row.length - 1);
    svg += `<rect x="${n1(a.left - pad)}" y="${n1(a.top - pad)}" width="${n1(z.right - a.left + pad * 2)}" height="${n1(h + pad * 2)}" rx="${n1(h / 2 + pad)}"`
      + `${d != null ? ' class="pk-svgin"' : ''} style="fill:none;stroke:var(--sim-label);stroke-width:3;--d:${((d ?? 0) + 0.4).toFixed(2)}s"/>`;
  }
  const lastCol = (r) => (r < 0 ? S.length : R[r].length) - 1;
  const ids = lines.map(([r]) => r);
  const left = Math.min(...ids.map((r) => cell(r, 0).left)), right = Math.max(...ids.map((r) => cell(r, lastCol(r)).right));
  const top = rowY(ids[0]) - h / 2, bottom = rowY(ids[ids.length - 1]) + h / 2;
  return { svg, over, cell, rowY, colX, colW, cellW, h, left, right, top, bottom };
}

/**
 * cnkChip(n, k, o): a flat label 'C(n, k)' (n, k: numbers or maths sources such as 'n - 1'), with ' = value' when o.value is
 * given (a maths source: 6, 'n - 1', '{(n - 1)(n - 2)}/{2}'). Centred on (o.x, o.y) (o.anchor 'start': o.x is the left end).
 * o: size (32), tone (a role: a bottom bar in that colour; default none), dim, cls, style.
 * Returns { svg, over, width, height, left, right }.
 */
export function cnkChip(n, k, o = {}) {
  const size = o.size ?? 32, src = `C(${n}, ${k})${o.value != null ? ` = ${o.value}` : ''}`;
  const big = /\}\/\{/.test(String(o.value ?? ''));
  const w = mathW(src, size) + size * 0.8, h = Math.round(size * (big ? 2.3 : 1.55));
  const x = o.anchor === 'start' ? (o.x ?? 0) + w / 2 : (o.x ?? 0), y = o.y ?? 0;
  const c = o.tone ? roleCol(o.tone) : null;
  const over = `<span class="dk-cnk${c ? ' dk-cnk--tone' : ''}${o.cls ? ' ' + o.cls : ''}" style="left:${n1(x)}px;top:${n1(y)}px;min-width:${n1(w)}px;height:${h}px;font-size:${size}px`
    + `${c ? `;--c:${c}` : ''}${o.dim ? `;opacity:${DIM}` : ''}${o.style ? ';' + o.style : ''}">${mathHtml(src)}</span>`;
  return { svg: '', over, width: w, height: h, left: x - w / 2, right: x + w / 2 };
}

export const DIFF_KIT_CSS = `
.pk-chip.dk-extra { border-style: dashed; }
.dk-lead { font-family: var(--sim-font); font-weight: 800; line-height: 1.05; text-align: right; white-space: nowrap; }
.dk-cnk { position: absolute; transform: translate(-50%, -50%); box-sizing: border-box; display: flex; align-items: center; justify-content: center;
  padding: 0 0.4em; white-space: nowrap; line-height: 1; font-family: ${F}; font-weight: 800; color: var(--sim-label); pointer-events: none;
  border-radius: calc(10px * var(--look-radius, 1)); border: 2.5px solid var(--sim-stroke); background: var(--sim-bg-surface); }
.dk-cnk--tone { border-color: color-mix(in oklab, var(--c) 55%, var(--sim-label)); background: color-mix(in oklab, var(--c) 14%, var(--sim-bg-surface)); }
`;
