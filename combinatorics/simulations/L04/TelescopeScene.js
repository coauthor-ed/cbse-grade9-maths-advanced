// TelescopeScene - 1! + 2 x 2! + 3 x 3! + ... + 2025 x 2025! = x! - y!.
// Tap a term card and it splits into its difference pair; the rewritten row below gains that
// pair. One tap on the rewritten row cancels the neighbour pairs, and only the ends survive.
import { SvgScene, chip, cushionRect } from 'simulations/base/kit/SimSvg.js';
import { MORPH_SVG_CSS, transformTermsSvg } from 'simulations/base/kit/SimMorphSvg.js';
import { noteLineHtml } from 'simulations/base/kit/SimLookDom.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);

const LBL_MAX = 21, LBL_MIN = 15;   // term card label size (the frame decides)
const ROW = 17;                 // rewritten row size
const CARDH = 46;               // term card height
const ENDSH = 76;               // ends card height (landscape)
const MORPH = 0.7, POP = 0.7;

const LABEL = 'var(--sim-label)';
const MUTED = 'var(--sim-label-muted)';
const ink = (n) => `var(--sim-series-${n}-ink)`;

// The six cards of the top row. The ellipsis card is never split: the hidden middle
// terms stay hidden.
const CARDS = [
  { label: '1!', pair: '(2! - 1!)', as: '2! - 1!' },
  { label: '2 × 2!', pair: '(3! - 2!)', as: '3! - 2!' },
  { label: '3 × 3!', pair: '(4! - 3!)', as: '4! - 3!' },
  { label: '4 × 4!', pair: '(5! - 4!)', as: '5! - 4!' },
  { label: '…', pair: '', as: '' },
  { label: '2025 × 2025!', pair: '(2026! - 2025!)', as: '2026! - 2025!' },
];
const TAPPABLE = [0, 1, 2, 3, 5];

// Term lists for the morph: the card's own label, and the difference pair it becomes.
const MORPHS = {
  0: [
    [{ p: '1!', id: 'f1', col: ink(3) }],
    [{ p: '2!', id: 'f2', col: ink(3) }, { p: ' - ', id: 'm', col: LABEL }, { p: '1!', id: 'f1', col: ink(3) }],
  ],
  1: [
    [{ p: '2', id: 'k', col: ink(1) }, { p: ' × ', id: 'x', col: LABEL }, { p: '2!', id: 'f2', col: ink(3) }],
    [{ p: '3!', id: 'f3', col: ink(3) }, { p: ' - ', id: 'm', col: LABEL }, { p: '2!', id: 'f2', col: ink(3) }],
  ],
  2: [
    [{ p: '3', id: 'k', col: ink(1) }, { p: ' × ', id: 'x', col: LABEL }, { p: '3!', id: 'f3', col: ink(3) }],
    [{ p: '4!', id: 'f4', col: ink(3) }, { p: ' - ', id: 'm', col: LABEL }, { p: '3!', id: 'f3', col: ink(3) }],
  ],
  3: [
    [{ p: '4', id: 'k', col: ink(1) }, { p: ' × ', id: 'x', col: LABEL }, { p: '4!', id: 'f4', col: ink(3) }],
    [{ p: '5!', id: 'f5', col: ink(3) }, { p: ' - ', id: 'm', col: LABEL }, { p: '4!', id: 'f4', col: ink(3) }],
  ],
  5: [
    [{ p: '2025', id: 'k', col: ink(1) }, { p: ' × ', id: 'x', col: LABEL }, { p: '2025!', id: 'f2025', col: ink(3) }],
    [{ p: '2026!', id: 'f2026', col: ink(3) }, { p: ' - ', id: 'm', col: LABEL }, { p: '2025!', id: 'f2025', col: ink(3) }],
  ],
};

const WCH = {
  ' ': 0.28, '(': 0.34, ')': 0.34, '-': 0.34, '+': 0.58, '=': 0.58, '!': 0.30,
  'x': 0.52, 'y': 0.52, '×': 0.60, '…': 0.90, '.': 0.28,
  '0': 0.62, '1': 0.62, '2': 0.62, '3': 0.62, '4': 0.62, '5': 0.62,
  '6': 0.62, '7': 0.62, '8': 0.62, '9': 0.62,
};
// A rough guess, used only when the page cannot measure a text run. The scene
// font is monospace, so every glyph is about 0.6 em: this table badly
// under-measures '!' and the brackets, and a guessed width ran the terms of the
// rewritten row into their operators.
const guess = (s, size) => {
  let w = 0;
  for (const ch of s) w += (WCH[ch] !== undefined ? WCH[ch] : 0.56) * size;
  return w;
};

const CSS = MORPH_SVG_CSS + `
.ft-note { position: absolute; bottom: 6px; left: 0; right: 0; }
.ft-hint { animation: ft-pulse 1.6s ease-in-out infinite; }
@keyframes ft-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }
`;

const txt = (s, x, y, size, col, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.anchor || 'middle'}"`
  + ` dominant-baseline="central" style="fill:${col || LABEL};font:700 ${size}px var(--sim-font)">${s}</text>`;

export class TelescopeScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'A row of six cards: one factorial, two times two factorial, three times three factorial, four times four factorial, an ellipsis, and two thousand and twenty five times two thousand and twenty five factorial. Tapping a card splits it into its difference pair, and the rewritten row below gains that pair. One tap on the rewritten row cancels the neighbour pairs, leaving 2026 factorial minus 1 factorial, so x equals 2026 and y equals 1.';

  _split = {};                 // card index -> true
  _cancelled = false;
  _morph = -1;                // the card whose morph is running now
  _g = null;

  css() { return CSS; }

  stageHeight(st) { return st.portrait ? 370 : 260; }

  // Real width of a text run, measured on a real text node in the stage's own
  // font: the letters here are wide, and a guessed width ran the terms of the
  // rewritten row into their operators.
  _tw(s, size) {
    const svg = this.sv?.wrap?.querySelector?.('.sv-main');
    if (!svg) return guess(s, size);
    let t = null;
    try {
      t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('x', '0');
      t.setAttribute('y', '0');
      t.setAttribute('style', `font:700 ${size}px var(--sim-font)`);
      t.textContent = s;
      svg.appendChild(t);
      const w = t.getComputedTextLength();
      if (w > 0) return w;
    } catch (e) {
      // the container cannot measure a text run: fall back to the guess
    } finally {
      try { if (t) (t.remove ? t.remove() : svg.removeChild(t)); } catch (e) { /* noop */ }
    }
    return guess(s, size);
  }

  // The top row has to hold the split labels too, so the label size steps down
  // until the measured row fits the frame.
  _fitLabels(st, p) {
    const gap = 10;
    const avail = st.W - 20;
    const rows = p ? [[0, 1, 2], [3, 4, 5]] : [[0, 1, 2, 3, 4, 5]];
    let last = null;
    for (let lbl = LBL_MAX; lbl >= LBL_MIN; lbl -= 1) {
      const w = CARDS.map((c, i) => {
        const own = Math.round(this._tw(c.label, lbl)) + 22;
        if (!TAPPABLE.includes(i)) return own;
        const split = Math.round(this._tw(c.as, lbl) * 1.06) + 14;
        return Math.max(own, split);
      });
      last = { w, lbl, gap };
      const fits = rows.every((r) => r.reduce((a, i) => a + w[i], 0) + gap * (r.length - 1) <= avail);
      if (fits) return last;
    }
    return last;
  }

  async setup() {
    await super.setup();
    this.sv.wrap.addEventListener('click', (e) => this._onClick(e));
    this.sv.wrap.addEventListener('pointerdown', (e) => this._onClick(e));
    // The card labels are measured, so lay out again once the font has arrived.
    try {
      if (document.fonts?.ready?.then) {
        document.fonts.ready.then(() => { try { this.repaint(); } catch (e) { /* noop */ } });
      }
    } catch (e) { /* noop */ }
  }

  repaint() {
    super.repaint();
    this._bindTaps();
  }

  _bindTaps() {
    for (const el of this.sv?.wrap?.querySelectorAll?.('[data-region]') ?? []) {
      if (typeof el.click !== 'function') {
        el.click = () => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      }
    }
  }

  enter(step) {
    if (step >= 2) {
      this._cancelled = true;
      this._morph = -1;
    }
  }

  _onClick(e) {
    const el = e.target && e.target.closest ? e.target.closest('[data-region]') : null;
    if (!el) return;
    const r = el.getAttribute('data-region') || '';
    if (r.indexOf('card-') === 0) this._splitCard(parseInt(r.slice(5), 10));
    else if (r === 'row') this._cancel();
  }

  _splitCard(i) {
    if (!TAPPABLE.includes(i) || this._split[i]) return;
    this._split[i] = true;
    this._morph = i;
    this._morphAt = Date.now();
    this.play(MORPH);
    this.repaint();
    this.after(MORPH + 0.05, () => { this._morph = -1; this.repaint(); });
  }

  _cancel() {
    if (this._cancelled || !this._rewritten().length) return;
    this._cancelled = true;
    this.repaint();
    this.play(POP);
    this.after(POP, () => this.celebrate());
  }

  // The pairs the learner has made, in the order of the cards they came from.
  _rewritten() {
    const parts = [];
    for (const i of TAPPABLE) {
      // The hidden middle terms are still in the sum, so the row keeps the
      // ellipsis even when only the last card was split.
      if (i === 5 && (parts.length || this._split[5])) parts.push({ s: '...', pre: ' + ' });
      if (!this._split[i]) continue;
      parts.push({ s: CARDS[i].pair, pre: parts.length ? ' + ' : '' });
    }
    return parts;
  }

  geo(st) {
    const p = st.portrait;
    // A card is sized for the widest label it will ever hold: its own term or the
    // difference pair it turns into (2025 x 2025! becomes 2026! - 2025!). The
    // widths are measured and the label size steps down until the row fits, so
    // no card jumps when another one splits and no label runs past its card.
    const fit = this._fitLabels(st, p);
    const w = fit.w;
    const gap = fit.gap;
    const rowA = p ? [0, 1, 2] : null;
    const boxes = [];
    if (p) {
      const wA = w[0] + w[1] + w[2] + 2 * gap;
      const wB = w[3] + w[4] + w[5] + 2 * gap;
      let x = Math.round((st.W - wA) / 2);
      for (const i of rowA) { boxes.push({ i, x, y: 16, w: w[i] }); x += w[i] + gap; }
      x = Math.round((st.W - wB) / 2);
      for (const i of [3, 4, 5]) { boxes.push({ i, x, y: 16 + CARDH + 12, w: w[i] }); x += w[i] + gap; }
    } else {
      const total = w.reduce((a, b) => a + b, 0) + gap * (CARDS.length - 1);
      let x = Math.round((st.W - total) / 2);
      for (const i of [0, 1, 2, 3, 4, 5]) { boxes.push({ i, x, y: 16, w: w[i] }); x += w[i] + gap; }
    }
    const rowY = p ? 136 : 96;
    const rowX = p ? 14 : 22;
    const lineH = p ? 22 : 27;
    // In landscape the rewritten row stays clear of the ends card; it wraps to
    // a second line there when the narrow frame needs it.
    const maxW = p ? st.W - 28 : st.W - 180 - rowX - 12;
    const rl = this._rowLayout({ rowX, rowY, maxW, lineH });
    // In portrait the ends card sits under the rewritten row, so its top
    // follows the row's last line: a three-line row never runs under it.
    const ends = p
      ? { x: 16, y: Math.max(198, rl.lastY + lineH / 2 + 8), w: st.W - 32, h: ENDSH }
      : { x: st.W - 180, y: 84, w: 158, h: ENDSH };
    return {
      W: st.W, portrait: p, boxes, rowX, rowY, maxW, lbl: fit.lbl,
      lineH, ends, rowLayout: rl,
      chipX: p ? [120, 258] : [ends.x + 44, ends.x + 126], chipY: p ? ends.y + 94 : 186,
      hintX: st.W / 2, hintY: p ? 310 : 186,
    };
  }

  _cardSvg(g) {
    let out = '';
    for (const b of g.boxes) {
      const c = CARDS[b.i];
      const tappable = TAPPABLE.includes(b.i);
      const region = tappable ? `card-${b.i}` : '';
      let s = `<g${region ? ` data-region="${region}"` : ''} style="cursor:${tappable ? 'pointer' : 'default'}">`
        + cushionRect(b.x, b.y, b.w, CARDH, 12, 'var(--sim-bg-surface)', { lift: 3 })
        + `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${CARDH}" rx="12" style="fill:none;stroke:${tappable ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:2"/>`;
      if (!this._split[b.i]) s += txt(c.label, b.x + b.w / 2, b.y + CARDH / 2, g.lbl, LABEL);
      else s += `<rect x="${b.x - 3}" y="${b.y - 3}" width="${b.w + 6}" height="${CARDH + 6}" rx="14" style="fill:color-mix(in oklab, var(--sim-accent) 12%, transparent);stroke:var(--sim-accent);stroke-width:2"/>`;
      out += s + '</g>';
    }
    return out;
  }

  // The rewritten row, laid out once: every term is measured on a real text
  // node in the stage's own font and every '+' is its own mark, so a term never
  // runs into its operator. One operator per break, drawn at the end of the
  // line its left term closes.
  _rowLayout(g) {
    const parts = this._rewritten();
    const GAPA = 8, GAPB = 9;
    const wSep = this._tw('+', ROW);
    const lines = [];
    let cur = { y: g.rowY, items: [] };
    let x = g.rowX;
    for (let i = 0; i < parts.length; i++) {
      const w = this._tw(parts[i].s, ROW);
      const sep = i < parts.length - 1;
      const need = w + (sep ? GAPA + wSep + GAPB : 0);
      if (cur.items.length && x + need > g.rowX + g.maxW) {
        // the term starts the next line; its operator stays on the line above
        lines.push(cur);
        cur = { y: cur.y + g.lineH, items: [] };
        x = g.rowX;
      }
      cur.items.push({ s: parts[i].s, x, w, sepX: sep ? x + w + GAPA : null });
      x += w;
      if (sep) x += GAPA + wSep + GAPB;
    }
    lines.push(cur);
    return { lines, lastY: cur.y };
  }

  _rowSvg(g) {
    const parts = this._rewritten();
    if (!parts.length) {
      // Before the first split the row is a quiet empty slot, not a bare band.
      const w = g.maxW, y = g.rowY;
      return `<g>`
        + cushionRect(g.rowX, y - 17, w, 34, 10, 'var(--sim-bg-surface)', { lift: 2 })
        + `<rect x="${g.rowX}" y="${y - 17}" width="${w}" height="34" rx="10" style="fill:none;stroke:var(--sim-stroke);stroke-width:1.5;stroke-dasharray:7 6"/>`
        + txt('the sum, rewritten', g.rowX + 14, y, 15, MUTED, { anchor: 'start' })
        + '</g>';
    }
    // The terms are measured, not guessed, and every '+' is its own mark: a
    // guessed width ran the terms into their operators. One operator per
    // break: it is drawn once, at the end of the line its left term closes.
    const L = g.rowLayout;
    let out = '';
    for (const line of L.lines) {
      for (const it of line.items) {
        out += txt(it.s, it.x, line.y, ROW, this._cancelled ? MUTED : LABEL, { anchor: 'start' });
        if (this._cancelled && it.s !== '...') {
          out += `<line x1="${it.x + 1}" y1="${line.y}" x2="${it.x + it.w - 1}" y2="${line.y}" style="stroke:${MUTED};stroke-width:2.5;stroke-linecap:round"/>`;
        }
        if (it.sepX !== null) out += txt('+', it.sepX, line.y, ROW, MUTED, { anchor: 'start' });
      }
    }
    const top = g.rowY - g.lineH / 2, bot = L.lastY + g.lineH / 2;
    return `<g data-region="row" style="cursor:pointer">`
      + `<rect x="${g.rowX - 6}" y="${top}" width="${g.maxW + 12}" height="${bot - top}" fill="transparent"/>`
      + out + '</g>';
  }

  _endsSvg(g) {
    const e = g.ends;
    let s = cushionRect(e.x, e.y, e.w, e.h, 14, 'var(--sim-bg-surface)', { lift: 3 })
      + `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="14" style="fill:none;stroke:${this._cancelled ? 'var(--sim-accent)' : 'var(--sim-stroke)'};stroke-width:2"/>`
      + txt('the sum', e.x + e.w / 2, e.y + 18, 14, MUTED);
    if (this._cancelled) s += txt('2026! - 1!', e.x + e.w / 2, e.y + e.h / 2 + 6, 22, LABEL);
    else s += txt('?', e.x + e.w / 2, e.y + e.h / 2 + 6, 26, MUTED);
    return s;
  }

  paint(st) {
    const g = this._g = this.geo(st);
    let svg = this._cardSvg(g) + this._rowSvg(g) + this._endsSvg(g);
    let over = '';
    if (this._cancelled) {
      over += chip('x = 2026', g.chipX[0], g.chipY, { tone: 1 });
      over += chip('y = 1', g.chipX[1], g.chipY, { tone: 3 });
    } else if (!this._rewritten().length) {
      over += chip('Tap a card to split it', g.hintX, g.hintY, { tone: 2, cls: 'ft-hint' });
    } else {
      over += chip('Now tap the row to cancel', g.hintX, g.hintY, { tone: 2, cls: 'ft-hint' });
    }
    over += noteLineHtml([{ text: 'The middle terms are never written out, and 45 stays in the prose.' }])
      .replace('sl-note-line', 'sl-note-line ft-note');
    return { svg, over, head: '' };
  }

  animate(st, t) {
    const g = this._g;
    if (!g) return;
    for (const i of TAPPABLE) {
      if (!this._split[i]) continue;
      const b = g.boxes.find((q) => q.i === i);
      if (!b) continue;
      const m = MORPHS[i];
      // After the cancel the ends card owns the answer, so the split cards fade
      // back to muted: nothing bright contradicts "2026! - 1!".
      const target = this._cancelled ? m[1].map((p) => ({ ...p, col: MUTED })) : m[1];
      const wall = (Date.now() - (this._morphAt || 0)) / 1000;
      const u = i === this._morph ? Math.min(1, Math.max(t, wall) / MORPH) : 1;
      transformTermsSvg(this.live, `c${i}`, m[0], target, b.x + b.w / 2, b.y + CARDH / 2 + g.lbl * 0.42, u, { size: g.lbl, align: 'center' });
    }
  }

  testState() {
    return {
      stage: this.stepIndex,
      cards: CARDS.map((c, i) => (this._split[i] ? c.as : c.label)),
      row: this._rewritten().map((p) => p.s).join(' + '),
      cancelled: this._cancelled,
      struckPairs: this._cancelled && this._rewritten().length > 0,
      ends: this._cancelled ? '2026! - 1!' : '?',
      x: this._cancelled ? '2026' : '',
      y: this._cancelled ? '1' : '',
    };
  }
}
