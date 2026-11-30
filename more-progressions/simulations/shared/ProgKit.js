/**
 * ProgKit - the course cast for more-progressions (SVG + overlay HTML for an SvgScene). Doc: ProgKit.md.
 *   TONE, DIM, roleInk(role), roleCol(role)   colours by role: a / terms series-1, r / ratio series-2, S / total series-3, d1..d3 series-4..6
 *   mathHtml(src, o) / mathW(src, size)       one line of maths as HTML (true minus, italic letters, sup / sub, stacked fractions) / its width
 *   mathText(x, y, src, o)                    that line on the overlay -> { svg, over, width, height }
 *   termChips(terms, o)                       a strip of term chips joined by ',' (sequence) or '+' (series) -> { svg, over, boxes, at(i), width, height }
 *   ratioArc(a, b, text, o)                   an arc with an arrowhead from chip a to chip b and a flat label 'x 3'
 *   shiftRows(rowA, rowB, o)                  S and rS: two rows of chips, row B one column to the right; match / cancel / left
 *   totalBar(value, o)                        a horizontal running-total bar with a scale, segments and a dashed line
 *   formulaCard(lines, o)                     a flat card of maths lines
 *   mark(x, y, kind, o)                       a tick ('fits') or cross ('fails') badge
 *   pkButton(act, label, x, y, o), REPLAY_ICON   a real button inside the figure (Replay, Skip, choices)
 *   PROG_KIT_CSS                              add to the scene's css()
 * Every function returns { svg, over, ... } (svg into the stage svg, over into the overlay). Design px at scale 1.
 * Colours are tokens only. ASCII only. Labels and chips never look like buttons (no lip, no shadow).
 */
import { fill, shade } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import { na } from 'simulations/base/kit/SimNarration.js';

/** Series numbers by role (whole course). */
export const TONE = { term: 1, a: 1, t: 1, ratio: 2, r: 2, total: 3, S: 3, d1: 4, d2: 5, d3: 6 };
export const DIM = 0.45;

const F = 'var(--sim-font-display, var(--sim-font))';
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const has = (v, k) => v === true || (Array.isArray(v) ? v.includes(k) : v === k);
const col = (t) => (typeof t === 'number' ? `var(--sim-series-${t})` : t);
const ink = (t) => (typeof t === 'number' ? `var(--sim-series-${t}-ink, var(--sim-label))` : 'var(--sim-label)');
/** Text colour of a role on the paper ('a' 'r' 'S' 'term' 'ratio' 'total' 'd1' 'd2' 'd3'); other roles: the label colour. */
export const roleInk = (role) => (TONE[role] ? ink(TONE[role]) : 'var(--sim-label)');
/** Fill colour of a role (a series token), or null. */
export const roleCol = (role) => (TONE[role] ? col(TONE[role]) : null);

const MINUS = '\u2212', TIMES = '\u00d7', ELL = '\u2026';
const FORCED = /^\{(a|r|S|t|term|ratio|total|d1|d2|d3|plain):/;
const LETTER_ROLE = { a: 'a', r: 'r', S: 'S' };

const chW = (ch) => (ch === ' ' ? 0.26 : '()[],'.includes(ch) ? 0.34 : '.'.includes(ch) ? 0.28 : /[0-9]/.test(ch) ? 0.58
  : /[mwMW]/.test(ch) ? 0.82 : /[ilj]/.test(ch) ? 0.32 : /[A-Z]/.test(ch) ? 0.66 : 0.56);

/** Index of the bracket matching s[i] ('(' or '{'), or -1. */
function closeOf(s, i) {
  const open = s[i], close = open === '(' ? ')' : '}';
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === open) depth++;
    else if (s[j] === close && --depth === 0) return j;
  }
  return -1;
}

/**
 * parse(src, o) -> { html, w } (w in em). Grammar: numbers (3, 0.36, 3/2 stacked unless o.frac === false), letters
 * (italic; a run of 3+ letters is an upright word), '-' a true minus, '*' or ' x ' (spaces round it) a times sign,
 * '...' an ellipsis, '^' a superscript and '_' a subscript (the next number, letter, (group) or {group}),
 * '{num}/{den}' a big stacked fraction, '{a:5}' text forced into a role colour.
 */
function parse(s, o, depth = 0) {
  let html = '', w = 0, i = 0;
  const coloured = (role) => o.parts && TONE[role] && (o.parts === true || o.parts.includes(role));
  const wrapRole = (role, h) => (coloured(role) ? `<span style="color:${roleInk(role)}">${h}</span>` : h);
  const script = (j) => {
    // The atom after ^ or _: (group) without its brackets, {group}, a number, or one letter.
    if (s[j] === '(' || s[j] === '{') { const e = closeOf(s, j); if (e > 0) return { inner: s.slice(j + 1, e), end: e + 1 }; }
    const m = s.slice(j).match(/^(\d+(?:\.\d+)?|[a-zA-Z])/);
    return m ? { inner: m[1], end: j + m[1].length } : { inner: '', end: j };
  };
  while (i < s.length) {
    const ch = s[i];
    if (ch === '{') {
      const f = s.slice(i).match(FORCED);
      const e = closeOf(s, i);
      if (f && e > 0) {
        const p = parse(s.slice(i + f[0].length, e), { ...o, parts: false }, depth + 1);
        html += f[1] === 'plain' ? p.html : `<span style="color:${roleInk(f[1])}">${p.html}</span>`; w += p.w; i = e + 1; continue;
      }
      if (e > 0 && s[e + 1] === '/' && s[e + 2] === '{') {
        const e2 = closeOf(s, e + 2);
        const a = parse(s.slice(i + 1, e), o, depth + 1), b = parse(s.slice(e + 3, e2), o, depth + 1);
        html += `<span class="pk-frac pk-frac--big"><span>${a.html}</span><span>${b.html}</span></span>`;
        w += Math.max(a.w, b.w) * 0.84 + 0.2; i = e2 + 1; continue;
      }
      if (e > 0) { const p = parse(s.slice(i + 1, e), o, depth + 1); html += p.html; w += p.w; i = e + 1; continue; }
    }
    if (ch === '^' || ch === '_') {
      const sc = script(i + 1), p = parse(sc.inner, o, depth + 1), tag = ch === '^' ? 'sup' : 'sub';
      html += `<${tag} class="pk-${tag}">${p.html}</${tag}>`; w += p.w * 0.66 + 0.04; i = sc.end; continue;
    }
    const num = s.slice(i).match(/^\d+(?:\.\d+)?(?:\/\d+)?/);
    if (num) {
      const t = num[0];
      if (t.includes('/') && o.frac !== false) {
        const [a, b] = t.split('/');
        html += `<span class="pk-frac"><span>${esc(a)}</span><span>${esc(b)}</span></span>`;
        w += Math.max(a.length, b.length) * 0.58 * 0.66 + 0.16;
      } else {
        html += esc(t);
        for (const c of t) w += chW(c);
      }
      i += t.length; continue;
    }
    if (s.startsWith('...', i)) { html += ELL; w += 1.0; i += 3; continue; }
    if (ch === 'x' && s[i - 1] === ' ' && s[i + 1] === ' ') { html += TIMES; w += 0.62; i++; continue; }
    const word = s.slice(i).match(/^[a-zA-Z]{3,}/);
    if (word) { html += `<span class="pk-word">${esc(word[0])}</span>`; for (const c of word[0]) w += chW(c); i += word[0].length; continue; }
    if (/[a-zA-Z]/.test(ch)) {
      const role = LETTER_ROLE[ch];
      html += wrapRole(role, `<i>${esc(ch)}</i>`); w += chW(ch) + 0.04; i++; continue;
    }
    if (ch === '-') { html += MINUS; w += 0.62; i++; continue; }
    if (ch === '*') { html += TIMES; w += 0.62; i++; continue; }
    if ('+=<>'.includes(ch)) { html += esc(ch); w += 0.62; i++; continue; }
    html += esc(ch); w += chW(ch); i++;
  }
  return { html, w };
}

/**
 * mathHtml(src, o): 'S_n = {a(1 - r^n)}/{1 - r}' -> HTML. o.parts: true (a series-1, r series-2, S series-3) or a
 * role list ['a', 'r']; o.frac false: '3/2' stays inline. o.tone: a role whose ink colours the whole line.
 */
export function mathHtml(src, o = {}) {
  const p = parse(String(src ?? ''), o);
  return `<span class="pk-math"${o.tone ? ` style="color:${roleInk(o.tone)}"` : ''}>${p.html}</span>`;
}

/** Estimated width of mathHtml(src) at `size` px. */
export function mathW(src, size = 32, o = {}) { return parse(String(src ?? ''), o).w * size; }

/** mathText(x, y, src, o): one line on the overlay. o: size (32), anchor ('middle' | 'start' | 'end'), color, tone, parts, frac, dim, cls, style, narr (a data-narr id, or '-' to hide). */
export function mathText(x, y, src, o = {}) {
  const size = o.size ?? 32, width = mathW(src, size, o);
  const tr = o.anchor === 'start' ? 'translate(0,-50%)' : o.anchor === 'end' ? 'translate(-100%,-50%)' : 'translate(-50%,-50%)';
  const color = o.color ?? (o.tone ? roleInk(o.tone) : 'var(--sim-label)');
  const over = `<span class="pk-lab${o.cls ? ' ' + o.cls : ''}"${na(o.narr)} style="left:${n1(x)}px;top:${n1(y)}px;transform:${tr};font-size:${Math.round(size)}px;`
    + `color:${color}${o.dim ? `;opacity:${DIM}` : ''}${o.style ? ';' + o.style : ''}">${mathHtml(src, { ...o, tone: null })}</span>`;
  return { svg: '', over, width, height: size * 1.2 };
}

/** Chip body for a term: a negative term in a sequence shows its minus in the sign colour (never boxed). */
function chipBody(t, o) {
  const neg = /^-/.test(t);
  if (!neg) return mathHtml(t, o);
  return `<span class="pk-math"><span style="color:${roleInk(o.signTone ?? 'r')}">${MINUS}</span></span>${mathHtml(t.slice(1), o)}`;
}

/**
 * termChips(terms, o): a strip of chips centred on (o.x, o.y) (o.anchor 'start': o.x is the left end).
 * terms: source strings or numbers ('5', '-2', '-1/2', '...', 'ar^2'). '...' is a dots gap (no box).
 * o: size (36), joiner (',' sequence | '+' series: a negative term then shows as a minus joiner | '' none), gap,
 *   colW (every chip this wide, for column work), tone (role or series number, 'term'), tags (true: t_1.. | array of sources),
 *   startIndex (1), tagSize (26), tagColor (label-muted), lit (indices; the rest 0.45), dim (all 0.45), hidden (indices: '?' dashed),
 *   hero (indices ringed), signTone ('r'), dotsW (width of a '...' gap), cls / style ({ index: string }),
 *   narr (a data-narr id for every chip, an array per index, or a fn (i) -> id; '-' hides).
 * Returns { svg, over, boxes: [{ i, cx, cy, w, h, top, bottom, left, right }], at(i), width, height }.
 */
export function termChips(terms, o = {}) {
  const size = o.size ?? 36, pad = size * 0.32, h = Math.round(size * 1.5), y = o.y ?? 0;
  const joiner = o.joiner ?? ',', series = joiner === '+';
  const jw = o.gap ?? (joiner === ',' ? size * 0.55 : joiner === '+' ? size * 1.05 : size * 0.4);
  const src = terms.map((t) => String(t));
  const shown = src.map((t) => (series && /^-/.test(t) ? t.slice(1) : t));
  const isDots = (t) => t === '...';
  const ws = shown.map((t) => (isDots(t) ? (o.dotsW ?? size * 1.4) : o.colW ?? Math.max(size * 1.5, mathW(t, size, o) + pad * 2)));
  const total = ws.reduce((a, b) => a + b, 0) + jw * (src.length - 1);
  let x = o.anchor === 'start' ? (o.x ?? 0) : (o.x ?? 0) - total / 2;
  const c = col(typeof o.tone === 'number' ? o.tone : TONE[o.tone ?? 'term']);
  const on = (i) => !o.dim && (o.lit == null || has(o.lit, i));
  const narrOf = (i) => (typeof o.narr === 'function' ? o.narr(i) : Array.isArray(o.narr) ? o.narr[i] : o.narr);
  let over = '';
  const boxes = [];
  src.forEach((t, i) => {
    if (i > 0) {
      const neg = series && /^-/.test(t);
      const g = joiner === ',' ? ',' : joiner === '+' ? (neg ? MINUS : '+') : '';
      const gx = joiner === ',' ? x + jw * 0.3 : x + jw / 2;
      const gc = neg ? roleInk(o.signTone ?? 'r') : 'var(--sim-label)';
      if (g) over += `<span class="pk-join${o.cls?.join ? ' ' + o.cls.join : ''}" style="left:${n1(gx)}px;top:${n1(joiner === ',' ? y + size * 0.3 : y)}px;font-size:${size}px;color:${gc}${on(i) || on(i - 1) ? '' : `;opacity:${DIM}`}">${g}</span>`;
      x += jw;
    }
    const w = ws[i], cx = x + w / 2;
    const b = { i, cx, cy: y, w, h, top: y - h / 2, bottom: y + h / 2, left: x, right: x + w };
    boxes.push(b);
    const op = on(i) ? '' : `;opacity:${DIM}`;
    const extra = (o.style?.[i] ? ';' + o.style[i] : '') + op;
    const cls = (k) => [k, has(o.hero, i) ? 'pk-chip--hero' : '', o.cls?.[i] ?? ''].filter(Boolean).join(' ');
    if (isDots(shown[i])) {
      over += `<span class="${cls('pk-dots')}"${na(narrOf(i))} style="left:${n1(cx)}px;top:${n1(y)}px;font-size:${size}px${extra}">${ELL}</span>`;
    } else if (has(o.hidden, i)) {
      over += `<span class="${cls('pk-chip pk-chip--hidden')}"${na(narrOf(i))} style="left:${n1(cx)}px;top:${n1(y)}px;width:${n1(w)}px;height:${h}px;font-size:${size}px;--c:${c}${extra}">?</span>`;
    } else {
      over += `<span class="${cls('pk-chip')}"${na(narrOf(i))} style="left:${n1(cx)}px;top:${n1(y)}px;width:${n1(w)}px;height:${h}px;font-size:${size}px;--c:${c}${extra}">${chipBody(shown[i], o)}</span>`;
    }
    if (o.tags) {
      const tag = Array.isArray(o.tags) ? o.tags[i] : `t_${(o.startIndex ?? 1) + i}`;
      if (tag && !isDots(shown[i])) over += mathText(cx, y - h / 2 - (o.tagSize ?? 26) * 0.75, tag, { size: o.tagSize ?? 26, color: o.tagColor ?? 'var(--sim-label-muted)', dim: !on(i), cls: o.cls?.[i] ?? '', style: o.style?.[i] }).over;
    }
    x += w;
  });
  const at = (i) => boxes[Math.max(0, Math.min(boxes.length - 1, i < 0 ? boxes.length + i : i))];
  return { svg: '', over, boxes, at, width: total, height: h };
}

/**
 * ratioArc(a, b, text, o): an arc from a to b ({ x, y }: a chip's top centre, or bottom with o.below) with an arrowhead at
 * b and a flat label at its apex. text: maths source; a leading 'x ' is the times sign ('x 3', 'x (-1/2)'); '' no label.
 * o: below, lift (30), tone ('ratio'), size (26), draw (draws itself on, delay o.d s), dim, labelDy.
 * Returns { svg, over, apex: { x, y } }.
 */
export function ratioArc(a, b, text, o = {}) {
  const s = o.below ? 1 : -1, lift = (o.lift ?? 30) * s, c = roleCol(o.tone ?? 'ratio') ?? col(o.tone);
  const dx = b.x > a.x ? 7 : -7, ax = a.x + dx, bx = b.x - dx, ay = a.y + 3 * s, by = b.y + 3 * s;
  const base = s < 0 ? Math.min(ay, by) : Math.max(ay, by), mx = (ax + bx) / 2, my = base + lift * 2;
  const d = `M${n1(ax)} ${n1(ay)}Q${n1(mx)} ${n1(my)} ${n1(bx)} ${n1(by)}`;
  const ux = bx - mx, uy = by - my, ul = Math.hypot(ux, uy) || 1, hx = ux / ul, hy = uy / ul, hl = 11;
  const p1 = `${n1(bx - hl * hx + hl * 0.55 * hy)} ${n1(by - hl * hy - hl * 0.55 * hx)}`, p2 = `${n1(bx - hl * hx - hl * 0.55 * hy)} ${n1(by - hl * hy + hl * 0.55 * hx)}`;
  const len = Math.round(Math.hypot(bx - ax, by - ay) + Math.abs(lift) * 2.2);
  const dl = o.d ?? 0, op = o.dim ? `;opacity:${DIM}` : '';
  const svg = `<g style="${op.slice(1)}"><path d="${d}"${o.draw ? ' class="sv-draw"' : ''} style="fill:none;stroke:${c};stroke-width:3.5;stroke-linecap:round;--len:${len};--dur:0.45s;--d:${dl}s"/>`
    + `<path d="M${p1}L${n1(bx)} ${n1(by)}L${p2}"${o.draw ? ' class="pk-svgin"' : ''} style="fill:none;stroke:${c};stroke-width:3.5;stroke-linecap:round;stroke-linejoin:round;--d:${(dl + 0.35).toFixed(2)}s"/></g>`;
  const apex = { x: mx, y: base + lift };
  let over = '';
  if (text) {
    const src = String(text).replace(/^x /, '* ');
    const size = o.size ?? 26, ly = apex.y + s * (size * 0.62) + (o.labelDy ?? 0);
    over = `<span class="pk-rlab${o.draw ? ' pk-in' : ''}" style="left:${n1(mx)}px;top:${n1(ly)}px;font-size:${size}px;--c:${c};color:${roleInk(o.tone ?? 'ratio')};--d:${(dl + 0.2).toFixed(2)}s${op}">${mathHtml(src)}</span>`;
  }
  return { svg, over, apex };
}

/**
 * shiftRows(rowA, rowB, o): two series rows in columns; row B sits one column to the right of row A (column c of row B
 * holds rowB[c - 1]). Every chip is one width, so equal terms line up.
 * o: x (left edge), y (centre of row A), dy (row gap, 1.9 size), size (34), colW, jw (joiner width), labels (['S =', '2S =']: maths,
 *   right-aligned in a label column labW wide), labTone (['total', 'total']), match (columns ringed in both rows),
 *   cancel (columns faded and struck in both rows), left ([[row, index]] chips that stay: ringed hero), dim (rows 0.45: [0] / [1]),
 *   cls / style (per row: { a: {index: cls}, b: {...} }), sub (a minus sign between the rows, o.sub true; '-' on the left).
 * Returns { svg, over, colX(c), rowY: [ya, yb], cols, width, height, A: boxes, B: boxes }.
 */
export function shiftRows(rowA, rowB, o = {}) {
  const size = o.size ?? 34, pad = size * 0.32, dy = o.dy ?? size * 1.9, ya = o.y ?? 0, yb = ya + dy;
  const all = [...rowA, ...rowB].map(String).filter((t) => t !== '...');
  const colW = o.colW ?? Math.max(size * 1.5, ...all.map((t) => mathW(t.replace(/^-/, ''), size) + pad * 2));
  const jw = o.jw ?? size * 1.0, labW = o.labels ? (o.labW ?? size * 2.6) : 0, x0 = (o.x ?? 0) + labW;
  const cols = Math.max(rowA.length, rowB.length + 1);
  const colX = (c) => x0 + c * (colW + jw) + colW / 2;
  const state = (row, c, i) => {
    const cls = [];
    if (has(o.match, c)) cls.push('pk-chip--match');
    if (has(o.cancel, c)) cls.push('pk-chip--gone');
    if ((o.left ?? []).some(([r, k]) => r === row && k === i)) cls.push('pk-chip--hero');
    const extra = o.cls?.[row ? 'b' : 'a']?.[i];
    if (extra) cls.push(extra);
    return cls.join(' ');
  };
  const rowOut = (terms, row, y, c0) => {
    const cls = {}, style = o.style?.[row ? 'b' : 'a'] ?? {};
    terms.forEach((t, i) => { cls[i] = state(row, c0 + i, i); });
    const r = termChips(terms, { size, joiner: '+', colW, gap: jw, anchor: 'start', x: x0 + c0 * (colW + jw), y, cls, style, dim: o.dim?.[row], dotsW: colW });
    return r;
  };
  const A = rowOut(rowA, 0, ya, 0), B = rowOut(rowB, 1, yb, 1);
  let over = A.over + B.over;
  if (o.labels) {
    o.labels.forEach((l, k) => {
      if (l) over += mathText(x0 - size * 0.3, k ? yb : ya, l, { size, anchor: 'end', tone: o.labTone?.[k] ?? null, parts: true, dim: o.dim?.[k], cls: o.labCls?.[k] }).over;
    });
  }
  return { svg: '', over, colX, rowY: [ya, yb], cols, colW, width: labW + cols * colW + (cols - 1) * jw, height: dy + size * 1.5, A: A.boxes, B: B.boxes };
}

/**
 * totalBar(value, o): a horizontal running-total bar from (o.x, o.y) (top-left), o.w px wide for o.max.
 * o: h (40), max, ticks (values with a number under the scale; [] none), segments (values: each its own series-3 tint step;
 *   default one segment = value), line (a value: dashed accent line), lineLabel (maths source above the line),
 *   label (maths source right of the track, o.labelAt 'fill': right of the fill; default the value; '' none), labelSize (44), grow (animate, delay o.d), dim.
 * A tiny segment is drawn at least 5 px wide. Returns { svg, over, xOf(v), end: { x, y } }.
 */
export function totalBar(value, o = {}) {
  const x = o.x ?? 0, y = o.y ?? 0, w = o.w ?? 400, h = o.h ?? 40, max = o.max ?? value, xOf = (v) => x + (v / max) * w;
  const c = roleCol('total'), op = o.dim ? `;opacity:${DIM}` : '';
  let svg = `<g style="${op.slice(1)}"><rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${h}" rx="4" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`;
  const segs = o.segments ?? [value];
  let at = x;
  segs.forEach((v, k) => {
    const sw = Math.max(5, (v / max) * w), tint = Math.max(30, 100 - k * 22);
    const cc = `color-mix(in oklab, ${c} ${tint}%, var(--sim-bg-surface))`;
    svg += `<rect x="${n1(at)}" y="${n1(y)}" width="${n1(sw)}" height="${h}"${o.grow ? ' class="pk-growx"' : ''} ${fill(cc, `stroke:${shade(c, 70)};stroke-width:1.5;--d:${((o.d ?? 0) + k * 0.4).toFixed(2)}s`)}/>`;
    at += sw;
  });
  // Scale: a base line with ticks.
  const by = y + h + 8;
  svg += `<path d="M${n1(x)} ${n1(by)}H${n1(x + w)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2"/>`;
  let over = '';
  for (const t of o.ticks ?? [0, max]) {
    const tx = xOf(t);
    svg += `<path d="M${n1(tx)} ${n1(by)}v10" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2"/>`;
    over += mathText(tx, by + 30, String(t), { size: 26, color: 'var(--sim-label-muted)', dim: o.dim }).over;
  }
  if (o.line != null) {
    const lx = xOf(o.line);
    svg += `<path d="M${n1(lx)} ${n1(y - 16)}V${n1(y + h + 16)}" style="fill:none;stroke:var(--sim-accent);stroke-width:3;stroke-dasharray:8 6"/>`;
    if (o.lineLabel) over += mathText(lx, y - 36, o.lineLabel, { size: 28, color: 'var(--sim-accent)', dim: o.dim }).over;
  }
  svg += '</g>';
  const end = { x: at, y: y + h / 2 };
  const label = o.label ?? String(value);
  if (label) over += mathText((o.labelAt === 'fill' ? at : x + w) + 16, end.y, label, { size: o.labelSize ?? 44, anchor: 'start', tone: 'total', dim: o.dim, cls: o.grow ? 'pk-in' : '', style: `--d:${((o.d ?? 0) + segs.length * 0.4).toFixed(2)}s` }).over;
  return { svg, over, xOf, end };
}

/**
 * formulaCard(lines, o): a flat card, (o.x, o.y) top-left (o.cx: centred on cx), o.w wide; lines are maths sources
 * (o.html: raw scene HTML lines instead). o: title, size (34), tone (edge role; default the stroke), parts (true), dim, cls, hero (ring).
 * Returns { svg, over, h }.
 */
export function formulaCard(lines, o = {}) {
  const size = o.size ?? 34, w = o.w ?? 400, x = o.cx != null ? o.cx - w / 2 : (o.x ?? 0), y = o.y ?? 0;
  const lh = size * 1.9, h = (o.title ? 40 : 14) + lines.length * lh + 10;
  const edge = o.tone ? roleCol(o.tone) : 'var(--sim-stroke)';
  const body = lines.map((l) => `<div class="pk-card__line" style="height:${n1(lh)}px">${o.html ? l : mathHtml(l, { parts: o.parts ?? true })}</div>`).join('');
  const over = `<div class="pk-card${o.hero ? ' pk-card--hero' : ''}${o.cls ? ' ' + o.cls : ''}" style="left:${n1(x)}px;top:${n1(y)}px;width:${n1(w)}px;font-size:${size}px;--c:${edge}${o.dim ? `;opacity:${DIM}` : ''}">`
    + (o.title ? `<span class="pk-card__title">${esc(o.title)}</span>` : '') + body + '</div>';
  return { svg: '', over, h };
}

/** mark(x, y, kind, o): a tick ('fits') or cross ('fails') badge centred on (x, y) in the SVG. o: r (18), dim, cls. */
export function mark(x, y, kind, o = {}) {
  const r = o.r ?? 18, k = r / 11, op = o.dim ? `opacity:${DIM}` : '';
  const c = kind === 'fits' ? 'var(--sim-good)' : 'var(--sim-bad)';
  const path = kind === 'fits'
    ? `M${n1(x - 5.5 * k)} ${n1(y + 0.5 * k)}L${n1(x - 1.9 * k)} ${n1(y + 4.1 * k)}L${n1(x + 5.5 * k)} ${n1(y - 3.9 * k)}`
    : `M${n1(x - 4.5 * k)} ${n1(y - 4.5 * k)}L${n1(x + 4.5 * k)} ${n1(y + 4.5 * k)}M${n1(x + 4.5 * k)} ${n1(y - 4.5 * k)}L${n1(x - 4.5 * k)} ${n1(y + 4.5 * k)}`;
  const svg = `<g class="pk-mark${o.cls ? ' ' + o.cls : ''}" style="${op}${o.d != null ? `;--d:${o.d}s` : ''}"><circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" ${fill(c, `stroke:${shade(c, 70)};stroke-width:1.5`)}/>`
    + `<path d="${path}" style="fill:none;stroke:var(--sim-bg-surface);stroke-width:${n1(r * 0.27)};stroke-linecap:round;stroke-linejoin:round"/></g>`;
  return { svg, over: '' };
}

/** The replay arrow, drawn (no font glyph needed). */
export const REPLAY_ICON = '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" style="display:block;margin:auto"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" style="fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round"/><path d="M19.8 3.8v4.6h-4.6" style="fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round"/></svg>';

/** pkButton(act, label, x, y, o): a real button (classes sv-hit tap btn) centred on (x, y). o: icon (square 50 px), aria, val, pressed, cls. */
export function pkButton(act, label, x, y, o = {}) {
  return `<button type="button" class="sv-hit tap btn pk-btn${o.icon ? ' pk-btn--icon' : ''}${o.cls ? ' ' + o.cls : ''}" data-act="${esc(act)}"`
    + `${o.val != null ? ` data-val="${esc(String(o.val))}"` : ''}${o.pressed != null ? ` aria-pressed="${o.pressed ? 'true' : 'false'}"` : ''}`
    + `${o.aria ? ` aria-label="${esc(o.aria)}"` : ''} style="left:${n1(x)}px;top:${n1(y)}px">${label}</button>`;
}

export const PROG_KIT_CSS = `
.pk-lab { position: absolute; white-space: nowrap; line-height: 1; pointer-events: none; font-family: ${F}; font-weight: 800; }
.pk-math { white-space: nowrap; }
.pk-math i { font-style: italic; padding-right: 0.04em; }
.pk-word { font-style: normal; }
.pk-sup, .pk-sub { font-size: 0.64em; line-height: 0; }
.pk-sup { vertical-align: 0.78em; }
.pk-sub { vertical-align: -0.28em; }
.pk-frac { display: inline-flex; flex-direction: column; align-items: center; vertical-align: middle; font-size: 0.66em; line-height: 1.04; margin: 0 0.08em; }
.pk-frac > span { display: block; padding: 0 0.1em; }
.pk-frac > span + span { border-top: 0.09em solid currentColor; }
.pk-frac--big { font-size: 0.84em; line-height: 1.16; }
.pk-frac--big > span + span { border-top-width: 0.07em; padding-top: 0.06em; }
.pk-chip { position: absolute; transform: translate(-50%, -50%); box-sizing: border-box; display: flex; align-items: center; justify-content: center;
  padding-bottom: 6px; white-space: nowrap; line-height: 1; font-family: ${F}; font-weight: 800; pointer-events: none; color: var(--sim-label);
  border-radius: calc(10px * var(--look-radius, 1)); border: 2.5px solid color-mix(in oklab, var(--c) 55%, var(--sim-label));
  background: color-mix(in oklab, var(--c) 24%, var(--sim-bg-surface)); box-shadow: inset 0 -7px 0 var(--c);
  transition: opacity 0.4s ease; }
.pk-chip--hidden { background: var(--sim-bg-surface); border-style: dashed; box-shadow: none; color: var(--c); }
.pk-chip--hero { outline: 3px solid var(--sim-label); outline-offset: 4px; }
.pk-chip--match { outline: 3px solid var(--sim-accent); outline-offset: 3px; }
.pk-chip--gone { opacity: 0.3; }
.pk-chip--gone::after { content: ''; position: absolute; left: -6%; right: -6%; top: 50%; border-top: 3px solid var(--sim-label); transform: rotate(-14deg); }
.pk-dots { position: absolute; transform: translate(-50%, -50%); font-family: ${F}; font-weight: 800; line-height: 1; color: var(--sim-label-muted); pointer-events: none; }
.pk-join { position: absolute; transform: translate(-50%, -50%); font-family: ${F}; font-weight: 800; line-height: 1; pointer-events: none; }
.pk-rlab { position: absolute; transform: translate(-50%, -50%); white-space: nowrap; line-height: 1; padding: 0.12em 0.32em 0.16em; pointer-events: none;
  font-family: ${F}; font-weight: 800; border-radius: calc(8px * var(--look-radius, 1)); background: var(--sim-bg-surface); border: 2px solid var(--c); }
.pk-card { position: absolute; box-sizing: border-box; padding: 6px 16px; border-radius: calc(12px * var(--look-radius, 1)); background: var(--sim-bg-surface);
  border: 2.5px solid var(--c); pointer-events: none; }
.pk-card--hero { outline: 3px solid var(--sim-label); outline-offset: 3px; }
.pk-card__title { display: block; font: 800 26px/1.4 var(--sim-font); color: var(--sim-label-muted); }
.pk-card__line { display: flex; align-items: center; justify-content: center; font-family: ${F}; font-weight: 800; color: var(--sim-label); white-space: nowrap; }
.pk-btn { position: absolute; transform: translate(-50%, -50%); min-height: 48px; min-width: 48px; padding: 6px 16px; cursor: pointer; white-space: nowrap;
  border-radius: calc(12px * var(--look-radius, 1)); font: 800 26px/1.1 ${F};
  background: var(--sim-bg-surface); color: var(--sim-label); border: 2.5px solid var(--sim-stroke);
  box-shadow: 0 calc(3px * var(--look-lip, 1)) 0 var(--sim-stroke); }
.pk-btn--icon { padding: 0; width: 50px; height: 50px; }
.pk-btn:active { transform: translate(-50%, calc(-50% + 3px)); box-shadow: none; }
.pk-btn:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 3px; }
.pk-btn[aria-pressed="true"] { border-color: var(--sim-label); background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); }
.pk-in { animation: pk-in 0.4s ease both; animation-delay: var(--d, 0s); }
@keyframes pk-in { from { opacity: 0; } }
.pk-pop { animation: pk-pop 0.4s ease-out both; animation-delay: var(--d, 0s); }
@keyframes pk-pop { from { transform: translate(-50%, -50%) scale(0.4); opacity: 0; } }
svg .pk-svgin, svg .pk-mark { animation: pk-in 0.3s ease both; animation-delay: var(--d, 0s); }
svg .pk-growx { transform-box: fill-box; transform-origin: left; animation: pk-growx 0.4s ease-out both; animation-delay: var(--d, 0s); }
@keyframes pk-growx { from { transform: scaleX(0); } }
@media (prefers-reduced-motion: reduce) { .pk-in, .pk-pop, svg .pk-svgin, svg .pk-mark, svg .pk-growx { animation: none; } .pk-chip { transition: none; } }
`;
