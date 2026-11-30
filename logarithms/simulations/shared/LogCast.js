/**
 * LogCast - the course cast for logarithms (overlay HTML + SVG for an SvgScene). Doc: LogCast.md.
 *   LOG_TONE                          course colours: root chips series-2, the number inside series-5
 *   logHtml(src, o)                   one line of maths as HTML: log_2 x, x^2, (x-4)(x+2), {{slot}}, [[lit part]]
 *   workingLines(x, y, w, lines, o)   numbered lines, one move each with its reason; check rows; a final line
 *   equationCard(x, y, src, o)        the first line, its "number inside" slots, one row per root under them
 *   rootChip(math, o)                 a candidate root chip (idle / kept / out), inline HTML
 *   logRuler(pr, o)                   the kit's powersRulerSvg with the course words: box "no place" / "not defined"
 *   insideCheck(pr, value, o)         the number inside on the powers ruler: lands on a step (tick), or falls into no place
 *   markHtml(mark, size)              the tick / cross used on every check
 *   LOG_CAST_CSS                      add to the scene's css() (with POWERS_RULER_CSS)
 * The ruler itself is the kit's powersRuler / powersRulerSvg (SimNumberLine.js). Colours are tokens only. ASCII only.
 */
import { esc } from 'simulations/base/SimUi.js';
import { supHtml, subHtml } from 'simulations/base/kit/SimText.js';
import { powerMarkerSvg, powersRulerSvg } from 'simulations/base/kit/SimNumberLine.js';
import { na, tagTop } from 'simulations/base/kit/SimNarration.js';

export const LOG_TONE = { root: 2, inside: 5 };
const MINUS = '\u2212';
const sCol = (t) => `var(--sim-series-${t})`;
/** A narr option: a string tags every part, an array tags part i with ids[i] ('' or missing: none, '-': hide). */
const pick = (ids, i) => (Array.isArray(ids) ? ids[i] : ids);

// ---- maths text ----

/** Read a group after ^ or _: {..} (nested braces) or a run of letters / digits. Returns [text, next index]. */
function group(s, i) {
  if (s[i] === '{') {
    let d = 0, j = i;
    for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}' && --d === 0) break; }
    return [s.slice(i + 1, j), j + 1];
  }
  let j = i;
  if (s[j] === '-') j++;
  while (j < s.length && /[0-9a-z]/i.test(s[j])) j++;
  return [s.slice(i, j), j];
}

/**
 * logHtml(src, o): 'log_2 x + log_2(x-2) = 3' -> HTML. 'log' and 'ln' upright; _b subscript, ^k superscript
 * (a run of letters / digits, or {..}); single letters italic, words upright ('or', 'not defined'); '-' a true
 * minus, '*' a times sign, '!=' not equal. '{{..}}' marks the number inside (class lc-arg; o.args: tint it),
 * '[[..]]' a lit part (class lc-lit, accent underlay). Everything is escaped.
 * Focus ids (data-narr): o.litNarr on the lit parts, o.argNarr on the {{..}} parts (a string: every one; an array:
 * the i-th part in reading order gets ids[i]).
 */
export function logHtml(src, o = {}) {
  const s = String(src ?? '');
  const cnt = o._cnt ?? { lit: 0, arg: 0 };
  let out = '', i = 0;
  while (i < s.length) {
    if (s.startsWith('{{', i)) {
      const j = s.indexOf('}}', i + 2);
      const end = j < 0 ? s.length : j;
      out += `<span${na(pick(o.argNarr, cnt.arg++))} class="lc-arg${o.args ? ' lc-arg--on' : ''}">${logHtml(s.slice(i + 2, end))}</span>`;
      i = end + 2;
      continue;
    }
    if (s.startsWith('[[', i)) {
      const j = s.indexOf(']]', i + 2);
      const end = j < 0 ? s.length : j;
      out += `<span${na(pick(o.litNarr, cnt.lit++))} class="lc-lit">${logHtml(s.slice(i + 2, end))}</span>`;
      i = end + 2;
      continue;
    }
    const ch = s[i];
    if (ch === '^' || ch === '_') {
      const [g, j] = group(s, i + 1);
      const inner = logHtml(g);
      out += ch === '^' ? `<sup class="sim-sup">${inner}</sup>` : `<sub class="sim-sub">${inner}</sub>`;
      i = j;
      continue;
    }
    if (/[a-z]/i.test(ch)) {
      let j = i;
      while (j < s.length && /[a-z]/i.test(s[j])) j++;
      const w = s.slice(i, j);
      out += w.length === 1 ? `<i>${esc(w)}</i>` : `<span class="lc-word">${esc(w)}</span>`;
      i = j;
      continue;
    }
    if (s.startsWith('!=', i)) { out += '\u2260'; i += 2; continue; }
    out += ch === '-' ? MINUS : ch === '*' ? '\u00d7' : esc(ch);
    i++;
  }
  return out;
}

/** The tick or cross of a check, as inline SVG (good / bad tokens; ink: true draws in the text colour, for use on a filled chip). mark: 'ok' | 'bad'. */
export function markHtml(mark, size = 26, ink = false) {
  const ok = mark === 'ok', c = ink ? 'currentColor' : ok ? 'var(--sim-good)' : 'var(--sim-bad)';
  const path = ok ? 'M7 13.5l4 4 8-9' : 'M8.5 8.5l9 9M17.5 8.5l-9 9';
  return `<svg class="lc-mark" viewBox="0 0 26 26" width="${size}" height="${size}" role="img" aria-label="${ok ? 'passes' : 'fails'}">`
    + `<circle cx="13" cy="13" r="12" style="fill:color-mix(in oklab, ${c} 18%, transparent);stroke:${c};stroke-width:2.5"/>`
    + `<path d="${path}" style="fill:none;stroke:${c};stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round"/></svg>`;
}

// ---- working lines ----

/**
 * workingLines(x, y, w, lines, o) -> { over, height }. A block at (x, y), w wide, laid out by the browser.
 * lines: [{ math, why, mark }]: numbered 1, 2, 3; why is the reason in a few words; mark 'ok' | 'bad' puts a tick
 * or cross at the row's end. o.shown: rows visible (default all); o.fresh: rows from this index write in, one by
 * one (pass it only on the paint that starts the move); o.stack: reason under the maths (default w < 470);
 * o.size (22); o.checks: [{ label, math, mark, why }] rows under a "check in the first line" rule; o.checkFresh;
 * o.final: math of the boxed last line ('x = 4'); o.finalFresh. height is the block's reserved height in px.
 * o.start: the first line's number (1). Focus ids (data-narr, on the row itself): lines[i].narr or o.narr[i];
 * checks[i].narr or o.checkNarr[i]; o.finalNarr on the boxed line.
 */
export function workingLines(x, y, w, lines, o = {}) {
  const size = o.size ?? 22, stack = o.stack ?? w < 470;
  const shown = Math.min(lines.length, o.shown ?? lines.length);
  const rowH = stack ? Math.round(size * 1.6 + 26) : Math.round(size * 1.85);
  const start = o.start ?? 1;
  let d = 0;
  /** One row's opening tag: classes, then one style attribute (height, and the write-in delay when fresh). */
  const open = (cls, fresh, i, id) => {
    const on = fresh != null && i >= fresh;
    const st = `height:${rowH}px${on ? `;--d:${(0.18 + 0.32 * d++).toFixed(2)}s` : ''}`;
    return `<div${na(id)} class="${cls}${stack ? ' lc-row--stack' : ''}${on ? ' lc-in' : ''}" style="${st}">`;
  };
  let html = '';
  for (let i = 0; i < shown; i++) {
    const L = lines[i];
    html += open('lc-row', o.fresh, i, L.narr ?? o.narr?.[i])
      + `<span class="lc-n">${start + i}</span><span class="lc-m">${logHtml(L.math)}</span>`
      + (L.why ? `<span class="lc-why">${esc(L.why)}</span>` : '<span></span>')
      + (L.mark ? `<span class="lc-endmark">${markHtml(L.mark, 24)}</span>` : '')
      + '</div>';
  }
  let h = shown * rowH;
  const checks = o.checks ?? [];
  if (checks.length) {
    d = 0;
    html += `<div class="lc-rule${o.checkFresh != null ? ' lc-in' : ''}" style="--d:0.1s">check in the first line</div>`;
    h += 38;
    checks.forEach((c, i) => {
      html += open('lc-row lc-row--check', o.checkFresh, i, c.narr ?? o.checkNarr?.[i])
        + `<span class="lc-n lc-n--check">${markHtml(c.mark ?? 'ok', Math.round(size * 1.1))}</span>`
        + `<span class="lc-m">${c.label ? `<span class="lc-label">${logHtml(c.label)}</span>` : ''}${logHtml(c.math)}</span>`
        + (c.why ? `<span class="lc-why">${esc(c.why)}</span>` : '<span></span>') + '</div>';
      h += rowH;
    });
  }
  if (o.final) {
    html += `<div${na(o.finalNarr)} class="lc-final${o.finalFresh ? ' lc-in' : ''}" style="--d:${(0.2 + 0.32 * d).toFixed(2)}s">${logHtml(o.final)}</div>`;
    h += Math.round(size * 2.3) + 10;
  }
  return { over: `<div class="lc-lines" style="left:${x}px;top:${y}px;width:${w}px;--lc-size:${size}px">${html}</div>`, height: h };
}

// ---- equation card and roots ----

/**
 * rootChip(math, o) -> inline HTML: a candidate root ('x = 4'). o.state: 'idle' (default) | 'kept' (tick) |
 * 'out' (struck through, cross); o.tone (LOG_TONE.root); o.fresh: pops in, after o.delay seconds; o.narr: focus id.
 */
export function rootChip(math, o = {}) {
  const st = o.state ?? 'idle', t = o.tone ?? LOG_TONE.root;
  return `<span${na(o.narr)} class="lc-root lc-root--${st}${o.fresh ? ' lc-pop' : ''}" style="--c:${sCol(t)}${o.fresh && o.delay ? `;--d:${o.delay}s` : ''}">`
    + `<span class="lc-root__m">${logHtml(math)}</span>${st === 'idle' ? '' : markHtml(st === 'kept' ? 'ok' : 'bad', 22)}</span>`;
}

/**
 * equationCard(x, y, src, o) -> { over, height }: a card centred on x, top at y. src marks each number inside with
 * {{..}}: 'log_2 {{x}} + log_2({{x-2}}) = 3'. o.rows: [{ root: 'x = 4', state, values: ['4', '2'], marks: ['ok', 'ok'] }]:
 * one line per root under the equation, its root chip at the left and each value straight under its slot (values
 * omitted: the chip alone, nothing checked - a predict setup leaks no verdict). o.args: tint the slots;
 * o.kicker ('first line'); o.kickerSize (17 px; a width-scaled host passes more); o.size (26); o.fresh: the values of this row and every row after it pop in, row by
 * row; o.freshRoot: the root chips from this row on pop in (after o.rootDelay seconds, default 0).
 * Focus ids (data-narr): rows[i].narr on the root chip; rows[i].valueNarr on its values (a string, or one id per
 * slot); o.slotNarr on the slots of the equation ({{..}}, one id per slot, or a string); o.litNarr on its [[..]]
 * parts (a string, or one id per part); o.narr on the card.
 */
export function equationCard(x, y, src, o = {}) {
  const size = o.size ?? 26, rows = o.rows ?? [];
  const parts = [];
  const re = /\{\{(.*?)\}\}/g;
  let last = 0, m;
  while ((m = re.exec(src))) {
    if (m.index > last) parts.push({ t: src.slice(last, m.index) });
    parts.push({ t: m[1], slot: true });
    last = m.index + m[0].length;
  }
  if (last < src.length) parts.push({ t: src.slice(last) });
  const anyValues = rows.some((r) => r.values);
  const cellH = Math.round(size * 1.35);
  const head = '<span class="lc-col lc-col--lead"><span class="lc-cell lc-cell--eq"></span>'
    + rows.map((r, i) => `<span class="lc-cell" style="height:${cellH}px">${rootChip(r.root, { state: r.state, fresh: o.freshRoot != null && i >= o.freshRoot, delay: o.rootDelay, narr: r.narr })}</span>`).join('') + '</span>';
  let si = 0;
  const cnt = { lit: 0, arg: 0 };
  const cols = parts.map((p) => {
    const idx = p.slot ? si++ : -1;
    const top = p.slot ? `<span${na(pick(o.slotNarr, idx))} class="lc-arg${o.args === false ? '' : ' lc-arg--on'}">${logHtml(p.t, { litNarr: o.litNarr, _cnt: cnt })}</span>`
      : logHtml(p.t, { litNarr: o.litNarr, _cnt: cnt });
    const cells = anyValues ? rows.map((r, i) => {
      const v = p.slot && r.values ? r.values[idx] : null, mk = r.marks?.[idx];
      if (v == null) return `<span class="lc-cell" style="height:${cellH}px"></span>`;
      const pop = o.fresh != null && i >= o.fresh, dl = 0.15 + 0.25 * idx + 0.6 * (i - (o.fresh ?? 0));
      return `<span class="lc-cell" style="height:${cellH}px"><span${na(pick(r.valueNarr, idx))} class="lc-val${mk ? ` lc-val--${mk}` : ''}${pop ? ' lc-pop' : ''}"${pop ? ` style="--d:${dl.toFixed(2)}s"` : ''}>${logHtml(v)}</span></span>`;
    }).join('') : rows.map(() => `<span class="lc-cell" style="height:${cellH}px"></span>`).join('');
    return `<span class="lc-col${p.slot ? ' lc-col--slot' : ''}"><span class="lc-cell lc-cell--eq"><span class="lc-t">${top}</span></span>${cells}</span>`;
  }).join('');
  const kicker = o.kicker === undefined ? 'first line' : o.kicker;
  const height = Math.round(size * 1.6) + rows.length * cellH + (kicker ? Math.max(26, Math.round((o.kickerSize ?? 17) * 1.25) + 4) : 0) + 26;
  return {
    over: `<div${na(o.narr)} class="lc-card" style="left:${x}px;top:${y}px;--lc-size:${size}px">${kicker ? `<span class="lc-kicker"${o.kickerSize ? ` style="font-size:${o.kickerSize}px"` : ''}>${esc(kicker)}</span>` : ''}`
      + `<div class="lc-eq">${rows.length ? head : ''}${cols}</div></div>`,
    height,
  };
}

// ---- the number inside on the ruler ----

/**
 * insideCheck(pr, value, o) -> powerMarkerSvg's { svg, over, place, k, x, y } plus ok. The number inside, as a
 * marker on the powers ruler: positive -> it lands on its step (tone good; o.text, default the value);
 * a tick rides in its chip (o.tick false: none); 0 or negative -> it falls into the "no place" box (tone bad;
 * o.fall animates it, o.slot / o.of share the box).
 * o.tone overrides; the verdict is the ruler's own: ok = place is 'step' or 'between'.
 * The chip's words: o.math (logHtml source: '2(4)+1 = 9', 'log_3 4'), else o.text (plain, escaped), else the value.
 * o.narr: focus id on the marker's visible parts (pin, ball, chip).
 */
export function insideCheck(pr, value, o = {}) {
  const ok = value > 0;
  const num = typeof o.math === 'string' ? logHtml(o.math) : esc(o.text ?? (value < 0 ? MINUS + Math.abs(value) : String(value)));
  const text = ok && o.tick !== false ? `${num} <span class="lc-chipmark">${markHtml('ok', 16, true)}</span>` : num;
  const { narr, math, ...mo } = o;
  const r = powerMarkerSvg(pr, value, { lift: 46, ...mo, text, math: true, tone: o.tone ?? (ok ? 'good' : 'bad') });
  return { ...r, svg: tagTop(r.svg, narr), over: tagTop(r.over, narr), ok: r.place === 'step' || r.place === 'between' };
}

/** The ruler with the course's words: powersRulerSvg, box words 'no place' / 'not defined' unless o overrides.
 * o.narr: { zone: id (the box and its words), steps: { k: id } (step k's label and its lit underlay) }. */
export function logRuler(pr, o = {}) {
  const { narr, ...ro } = o;
  return powersRulerSvg(pr, { zoneText: 'no place', zoneSub: 'not defined', zoneNarr: narr?.zone, stepNarr: narr?.steps, ...ro });
}

export const LOG_CAST_CSS = `
.lc-lines { position: absolute; display: flex; flex-direction: column; }
.lc-lines > * { flex: none; }
.lc-row { display: grid; grid-template-columns: calc(var(--lc-size) * 1.45) auto minmax(0, 1fr) auto; align-items: center; column-gap: 12px; }
.lc-row--stack { grid-template-columns: calc(var(--lc-size) * 1.45) minmax(0, 1fr) auto; grid-template-rows: auto auto; align-content: center; row-gap: 0; }
.lc-row--stack .lc-why { grid-column: 2; grid-row: 2; text-align: left; margin-top: 4px; line-height: 1.1; }
.lc-row--stack .lc-m { line-height: 1.3; }
.lc-row--stack .lc-endmark { grid-column: 3; grid-row: 1 / span 2; }
.lc-n { display: inline-flex; align-items: center; justify-content: center; width: calc(var(--lc-size) * 1.15); height: calc(var(--lc-size) * 1.15); border-radius: 50%;
  background: color-mix(in oklab, var(--sim-label) 10%, transparent); color: var(--sim-label); font: 800 17px var(--sim-font-display, var(--sim-font)); }
.lc-n--check { background: none; }
.lc-m { font: 600 var(--lc-size) var(--sim-font-display, var(--sim-font)); color: var(--sim-label); white-space: nowrap; line-height: 1.2; }
.lc-why { font: 700 17px var(--sim-font); color: var(--sim-label-muted); text-align: right; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lc-endmark { display: inline-flex; }
.lc-chipmark { display: inline-flex; vertical-align: -2px; margin-left: 2px; }
.lc-chipmark circle { fill: none !important; stroke: none !important; }
.lc-rule { margin: 6px 0 4px; padding-top: 8px; border-top: 2px dashed color-mix(in oklab, var(--sim-label) 35%, transparent);
  font: 800 17px var(--sim-font); color: var(--sim-label-muted); line-height: 18px; flex: none; }
.lc-label { font: 800 17px var(--sim-font); color: var(--sim-label-muted); margin-right: 10px; }
.lc-final { align-self: flex-start; margin-top: 8px; padding: 4px 18px; border-radius: 12px; border: 2.5px solid var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, transparent); font: 700 calc(var(--lc-size) * 1.15) var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.lc-m i, .lc-card i, .lc-final i, .lc-root i { font-style: italic; }
.lc-word { font-style: normal; margin: 0 0.06em; }
.lc-m sub, .lc-card sub, .lc-final sub, .lc-root sub { font-size: max(17px, 0.62em); line-height: 0; vertical-align: -0.32em; }
.lc-m sup, .lc-card sup, .lc-final sup, .lc-root sup { font-size: max(17px, 0.66em); line-height: 0; vertical-align: 0.5em; }
.sv-stage .sv-chip .sim-sub, .sv-stage .sv-chip .sim-sup { font-size: max(17px, 0.72em); }
.lc-arg--on { padding: 0 3px; border-radius: 6px; background: color-mix(in oklab, var(--sim-series-5) 20%, transparent); box-shadow: inset 0 -3px 0 var(--sim-series-5); }
.lc-lit { padding: 0 3px; border-radius: 6px; background: color-mix(in oklab, var(--sim-accent) 24%, transparent); box-shadow: inset 0 0 0 2px var(--sim-accent); }
.lc-card { position: absolute; transform: translateX(-50%); padding: 8px 18px 12px; border-radius: 16px; background: var(--sim-bg-surface);
  border: 2.5px solid color-mix(in oklab, var(--sim-label) 22%, transparent); box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-label) 14%, transparent); }
.lc-kicker { display: block; font: 800 17px var(--sim-font); letter-spacing: 0.06em; text-transform: uppercase; color: var(--sim-label-muted); margin-bottom: 2px; }
.lc-eq { display: flex; align-items: flex-start; white-space: pre; font: 600 var(--lc-size) var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.lc-col { display: flex; flex-direction: column; align-items: center; }
.lc-col--lead { align-items: flex-start; margin-right: 12px; }
.lc-cell { display: flex; align-items: center; justify-content: center; }
.lc-cell--eq { height: calc(var(--lc-size) * 1.6); }
.lc-t { display: inline; white-space: pre; }
.lc-val { min-width: 1.6em; padding: 0 8px; border-radius: 10px; text-align: center; font-size: max(17px, 0.82em); line-height: 1.35;
  background: color-mix(in oklab, var(--sim-series-5) 16%, transparent); border: 2px solid color-mix(in oklab, var(--sim-series-5) 70%, transparent); }
.lc-val--ok { background: color-mix(in oklab, var(--sim-good) 16%, transparent); border-color: var(--sim-good); }
.lc-val--bad { background: color-mix(in oklab, var(--sim-bad) 14%, transparent); border-color: var(--sim-bad); }
.lc-root { display: inline-flex; align-items: center; gap: 6px; padding: 1px 10px; border-radius: 999px; white-space: nowrap;
  background: color-mix(in oklab, var(--c) 18%, var(--sim-bg-surface)); border: 2.5px solid var(--c); box-shadow: 0 3px 0 color-mix(in oklab, var(--c) 60%, black);
  font: 700 max(17px, calc(var(--lc-size, 24px) * 0.78)) var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.lc-root--kept { border-color: var(--sim-good); box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-good) 60%, black); }
.lc-root--out { box-shadow: none; border-style: dashed; border-color: var(--sim-bad); background: color-mix(in oklab, var(--sim-bad) 10%, var(--sim-bg-surface)); }
.lc-root--out .lc-root__m { color: var(--sim-label); text-decoration: line-through; text-decoration-thickness: 3px; text-decoration-color: var(--sim-bad); }
.lc-in { animation: lc-in 0.45s cubic-bezier(0.34, 1.4, 0.64, 1) both; animation-delay: var(--d, 0s); }
@keyframes lc-in { from { opacity: 0; translate: 0 -8px; } to { opacity: 1; translate: 0 0; } }
.lc-pop { animation: lc-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both; animation-delay: var(--d, 0s); }
@keyframes lc-pop { from { opacity: 0; scale: 0.5; } to { opacity: 1; scale: 1; } }
@media (prefers-reduced-motion: reduce) { .lc-in, .lc-pop { animation: none; } }
`;
