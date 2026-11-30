// FactorialTowerScene-quadratic - (x!)^2 - 25x! + 24 = 0. Tap the x! chips to merge them into
// one y block, then the equation is y^2 - 25y + 24 = 0, factors as (y - 1)(y - 24) = 0, and
// each root card walks back to x. A third card, x = 0, is struck and never counted.
import { SvgScene, chip, cushionRect, tone } from 'simulations/base/kit/SimSvg.js';
import { noteLineHtml } from 'simulations/base/kit/SimLookDom.js';
import { productLine } from '../L03/FactorialTowerKit.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);

const SIZE = 34;                 // equation font size (landscape)
const SUP = 0.62;                // exponent font size (a raised 2, no glyph)
const CHW = 16;                  // chip padding, left and right
const GAPX = 4;                  // gap between equation tokens
const CARDH = 62;                // root card height
const POP = 0.5, RING = 0.4;

const WCH = {
  ' ': 0.28, '(': 0.34, ')': 0.34, '-': 0.34, '+': 0.58, '=': 0.58, '!': 0.28,
  'x': 0.52, 'y': 0.52, '×': 0.60, '−': 0.58,
};
// A rough width guess, only good enough to pick a font size before the real measure.
const guess = (s, size) => {
  let w = 0;
  for (const ch of s) w += (WCH[ch] !== undefined ? WCH[ch] : 0.56) * size;
  return w;
};

const CSS = `
.ft-note { position: absolute; bottom: 6px; left: 0; right: 0; }
.ft-pulse { animation: ft-pulse 1.6s ease-in-out infinite; }
/* A gentle dip: at 0.5 the amber chip faded into the light backdrop and its label
   was unreadable in the light theme. 0.78 keeps the pulse visible and the label clear. */
@keyframes ft-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.78; } }
`;

const txt = (s, x, y, size, col, o = {}) => `<text${o.cls ? ` class="${o.cls}"` : ''} x="${x}" y="${y}" text-anchor="${o.anchor || 'middle'}"`
  + ` dominant-baseline="central" style="fill:${col || 'var(--sim-label)'};font:700 ${size}px var(--sim-font)">${s}</text>`;

export class FactorialTowerSceneQuadratic extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'An equation card reads x factorial squared, minus twenty five x factorial, plus twenty four, equals zero. Two empty slots wait under the equation for the two values it will give. Tapping the two x factorial chips merges them into one block y, so the equation reads y squared minus twenty five y plus twenty four equals zero, which factors as y minus one times y minus twenty four equals zero. Two root cards, y equals one and y equals twenty four, walk back to x equals one and x equals four. A third card, x equals zero, is struck through.';

  _merged = false;
  _walked = { 1: false, 24: false };
  _struck = false;
  _pop = null;                 // { key } - the card or chip that is popping right now
  _g = null;

  css() { return CSS; }

  stageHeight(st) { return st.portrait ? 340 : 330; }

  // Real width of a text run in design px: measured on the scene's own SVG (user units are
  // design px), with the same font the drawn text uses - no font table to tune.
  _tw(s, size) {
    try {
      const main = this.sv?.wrap?.querySelector?.('.sv-main');
      if (main && typeof main.getBBox === 'function') {
        const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.setAttribute('style', `font:700 ${size}px var(--sim-font)`);
        t.textContent = s;
        main.appendChild(t);
        const w = t.getComputedTextLength ? t.getComputedTextLength() : 0;
        main.removeChild(t);
        if (w > 0) return w;
      }
    } catch (e) { /* no layout engine here: the estimate below is the fallback */ }
    return guess(s, size);
  }

  // Width of the whole equation row: the plain runs, the chips (with their padding) and the
  // raised 2, plus the gaps between them.
  _rowW(toks, size, chw = CHW) {
    let w = 0;
    for (const t of toks) {
      if (t.k === 'c') w += this._tw(t.s, size) + 2 * chw;
      else if (t.k === 'sup') w += this._tw(t.s, Math.max(14, size * SUP));
      else w += this._tw(t.s, size);
      w += GAPX;
    }
    return w;
  }

  async setup() {
    await super.setup();
    this.sv.wrap.addEventListener('click', (e) => this._onClick(e));
    this.sv.wrap.addEventListener('pointerdown', (e) => this._onClick(e));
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
    // Beat 0 owns the un-merged equation card; a merge the learner already made is never undone.
    // _walked is learner progress: a beat change never resets it.
    this._step = step;
    this._pop = null;
    this._cards = step >= 1 || this._merged;  // the factor line, the split and the two root cards
    this._struck = step >= 2;     // the third, struck card arrives with beat 2
    if (step >= 1) this._merged = true;
    if (step >= 2) {
      // Beat 2 shows the two roots walked back to x; the burst fires only if they land now.
      const fresh = !(this._walked[1] && this._walked[24]);
      this._walked = { 1: true, 24: true };
      this._pop = { key: 'row' };
      this.play(POP);
      this.after(POP, () => { this._pop = null; if (fresh) this.celebrate(); });
    }
  }

  _onClick(e) {
    const el = e.target && e.target.closest ? e.target.closest('[data-region]') : null;
    if (!el) return;
    const r = el.getAttribute('data-region') || '';
    if (r.indexOf('xfact') === 0) this._merge();
    else if (r.indexOf('root-1') === 0) this._walk(1);
    else if (r.indexOf('root-24') === 0) this._walk(24);
  }

  _merge() {
    if (this._merged) return;
    this._merged = true;      // the equation is now quadratic in the one block y
    this._cards = true;       // and the factor line with the two root cards arrive with it
    this._pop = { key: 'merge' };
    this.repaint();
    this.play(POP);
    this.after(POP, () => { this._pop = null; this.celebrate(); });
  }

  _walk(k) {
    // One tap walks a card once; a second tap on it changes nothing.
    if (this._walked[k]) return;
    this._walked[k] = true;
    this._pop = { key: `root-${k}` };
    this.repaint();
    this.play(POP);
    this.after(POP, () => { this._pop = null; this.celebrate(); });
  }

  geo(st) {
    const p = st.portrait;
    const cardW = p ? st.W - 24 : 440;
    const cardX = Math.round((st.W - cardW) / 2);
    const cardY = 20;
    const rw = p ? 100 : 112;
    const rgap = p ? 8 : 20;
    const count = this._struck ? 3 : 2;
    const rowW = count * rw + (count - 1) * rgap;
    const g = {
      W: st.W, portrait: p, cardX, cardY, cardW,
      chw: p ? 10 : CHW,
      rw, rgap, rowX: Math.round((st.W - rowW) / 2), rowW, count,
    };
    g.size = this._eqSize(g);
    g.supSize = Math.max(14, g.size * SUP);
    g.chh = Math.round(g.size * 1.3);   // the equation chips grow with their text
    g.cardH = g.chh + 32;               // and the card holds them with room to breathe
    g.eqY = cardY + g.cardH / 2;
    g.factY = cardY + g.cardH + 18;
    g.splitY = g.factY + 28;
    g.splitY2 = g.splitY + 20;
    // The card row always sits under the split line: in beat 0 the two empty slots wait
    // there, so the frame never shows a bare band of backdrop.
    g.rowY = g.splitY2 + 20;
    return g;
  }

  // The equation row must fit its card. The unmerged row (two chips and the brackets) is the
  // widest, so the size is picked once and both states use it.
  _eqSize(g) {
    const toks = this._tokens(false);
    const avail = g.cardW - 18;
    // The row is fitted to its card in both orientations: the portrait card is narrower, so
    // the same base size is shrunk until the row fits.
    const base = SIZE;
    const w0 = this._rowW(toks, base, g.chw);
    if (w0 <= avail) return base;
    let size = Math.floor(base * (avail / w0));
    while (size > 15 && this._rowW(toks, size, g.chw) > avail) size -= 1;
    return size;
  }

  // The equation as a list of tokens: plain runs of text, the two block chips and the raised 2.
  // Unmerged the row reads (x!)^2 - 25x! + 24 = 0; merged it reads y^2 - 25y + 24 = 0.
  _tokens(merged = this._merged) {
    const t = [];
    if (merged) {
      t.push({ k: 'c', s: 'y' });
    } else {
      t.push({ k: 't', s: '(' });
      t.push({ k: 'c', s: 'x!' });
      t.push({ k: 't', s: ')' });
    }
    t.push({ k: 'sup', s: '2' });
    t.push({ k: 't', s: ' - 25' });
    t.push({ k: 'c', s: merged ? 'y' : 'x!' });
    t.push({ k: 't', s: ' + 24 = 0' });
    return t;
  }

  _equationSvg(g) {
    const toks = this._tokens();
    const size = g.size;
    const sup = g.supSize;
    const ws = toks.map((t) => (t.k === 'c' ? this._tw(t.s, size) + 2 * g.chw
      : t.k === 'sup' ? this._tw(t.s, sup) : this._tw(t.s, size)));
    const total = ws.reduce((a, b) => a + b, 0) + GAPX * (toks.length - 1);
    let x = Math.round(g.cardX + g.cardW / 2 - total / 2);
    let out = '';
    let chipNo = 0;
    toks.forEach((t, i) => {
      const w = ws[i];
      if (t.k === 't') {
        out += txt(t.s, x, g.eqY, size, 'var(--sim-label)', { anchor: 'start' });
        x += w + GAPX;
      } else if (t.k === 'sup') {
        out += txt(t.s, x, g.eqY - size * 0.30, sup, 'var(--sim-label)', { anchor: 'start', cls: 'ft-sup' });
        x += w + GAPX;
      } else {
        const live = !this._merged;
        chipNo += 1;
        const region = live ? 'xfact-' + chipNo : '';
        const cls = live ? 'ft-pulse' : '';
        const g2 = `<g${region ? ` data-region="${region}"` : ''}${cls ? ` class="${cls}"` : ''} style="cursor:pointer">`
          + cushionRect(x, g.eqY - g.chh / 2, w, g.chh, 9, tone(live ? 2 : 3), { lift: 2 })
          + txt(t.s, x + w / 2, g.eqY, size, `var(--sim-ink-on-${live ? 2 : 3})`)
          + '</g>';
        out += g2;
        x += w + GAPX;
      }
    });
    return out;
  }

  _rootCard(g, i, region, main, reason, muted) {
    const x = g.rowX + i * (g.rw + g.rgap);
    const y = g.rowY;
    const my = y + (reason ? 22 : CARDH / 2);
    // No gloss: the cushion's top bar reads as a stray rule on a flat card, and on the
    // struck card as a second strike.
    let s = cushionRect(x, y, g.rw, CARDH, 12, 'var(--sim-bg-surface)', { lift: 3, gloss: false })
      + `<rect x="${x}" y="${y}" width="${g.rw}" height="${CARDH}" rx="12" style="fill:none;stroke:${muted ? 'var(--sim-stroke)' : 'var(--sim-accent)'};stroke-width:2"/>`
      + `<text class="ft-main" x="${x + g.rw / 2}" y="${my}" text-anchor="middle" dominant-baseline="central" style="fill:${muted ? 'var(--sim-label-muted)' : 'var(--sim-label)'};font:700 22px var(--sim-font)">${main}</text>`;
    if (reason) {
      s += `<text class="ft-why" x="${x + g.rw / 2}" y="${y + 45}" text-anchor="middle" dominant-baseline="central" style="fill:var(--sim-label-muted);font:700 15px var(--sim-font)">${reason}</text>`;
    }
    if (muted) {
      // A cross-out that reads at a glance but keeps the value legible: strong ink, a
      // tilted line across the middle, 3.5 px so the digits under it can still be read.
      s += `<line class="ft-strike" x1="${x + 14}" y1="${my - 4}" x2="${x + g.rw - 14}" y2="${my + 4}"`
        + ' style="stroke:var(--sim-label);stroke-width:3.5;stroke-linecap:round"/>';
    }
    const cls = muted ? 'ft-card ft-struck' : 'ft-card ft-root';
    return region
      ? `<g class="${cls}" data-region="${region}" style="cursor:pointer">${s}</g>`
      : `<g class="${cls}">${s}</g>`;
  }

  paint(st) {
    const g = this._g = this.geo(st);
    // No gloss here either: the cushion's top bar reads as a stray rule across the card.
    let svg = cushionRect(g.cardX, g.cardY, g.cardW, g.cardH, 16, 'var(--sim-bg-surface)', { lift: 3, gloss: false })
      + `<rect x="${g.cardX}" y="${g.cardY}" width="${g.cardW}" height="${g.cardH}" rx="16" style="fill:none;stroke:var(--sim-stroke);stroke-width:2"/>`
      + `<g class="ft-eq">${this._equationSvg(g)}</g>`;

    if (this._cards) {
      svg += `<g class="ft-fact">${txt(productLine(['(y - 1)(y - 24)'], { equals: '0' }), g.cardX + g.cardW / 2, g.factY, 26, 'var(--sim-label)')}</g>`;
      // The split of -25 into -24 and -1, on two lines so the two facts never touch.
      svg += '<g class="ft-split">'
        + txt('(- 24) + (- 1) = - 25', g.cardX + g.cardW / 2, g.splitY, 16, 'var(--sim-label-muted)')
        + txt('(- 24) × (- 1) = 24', g.cardX + g.cardW / 2, g.splitY2, 16, 'var(--sim-label-muted)')
        + '</g>';
      svg += this._rootCard(g, 0, 'root-1', this._walked[1] ? 'x = 1' : 'y = 1', this._walked[1] ? 'x! = 1' : '', false);
      // The reason line stays short: "x! = 24 = 4!" overran the card's border. The 4! = 24
      // fact now lives in the foot line.
      svg += this._rootCard(g, 1, 'root-24', this._walked[24] ? 'x = 4' : 'y = 24', this._walked[24] ? 'x! = 24' : '', false);
      if (this._struck) svg += this._rootCard(g, 2, '', 'x = 0', '', true);
    } else {
      // Before the merge the two answers are still unknown: two empty slots wait exactly
      // where the root cards will land, so the frame is not a bare band of backdrop.
      for (let i = 0; i < 2; i++) {
        const x = g.rowX + i * (g.rw + g.rgap);
        svg += `<rect class="ft-slot" x="${x}" y="${g.rowY}" width="${g.rw}" height="${CARDH}" rx="12"`
          + ' style="fill:none;stroke:var(--sim-label-muted);stroke-width:2;stroke-dasharray:7 6"/>'
          + `<text class="ft-slot-q" x="${x + g.rw / 2}" y="${g.rowY + CARDH / 2}" text-anchor="middle"`
          + ' dominant-baseline="central" style="fill:var(--sim-label-muted);font:700 22px var(--sim-font)">?</text>';
      }
    }

    let over = '';
    if (!this._merged) {
      over = chip('Tap the x! chips to merge', g.cardX + g.cardW / 2, g.cardY + g.cardH + 30, { tone: 2, cls: 'ft-pulse' });
    } else if (this._cards && !this._walked[24]) {
      over = chip('Tap a card to walk it back', g.cardX + g.cardW / 2, g.rowY + CARDH + 18, { tone: 2, cls: 'ft-pulse' });
    }
    // The foot line follows the learner: it explains the card that has just landed.
    let note;
    if (!this._merged) {
      note = [{ text: 'One factorial is one block - do not expand x!.' }];
    } else if (this._walked[1] && this._walked[24]) {
      note = [{ text: '1! = 1, so x = 1' }, { text: '24 = 4!, so x = 4' }];
    } else if (this._walked[1]) {
      note = [{ text: '1! = 1, so the block 1 gives x = 1.' }];
    } else if (this._walked[24]) {
      note = [{ text: '24 = 4!, so the block 24 gives x = 4.' }];
    } else {
      note = [{ text: 'Split -25 into -24 and -1.' }];
    }
    over += noteLineHtml(note).replace('sl-note-line', 'sl-note-line ft-note');
    return { svg, over, head: '' };
  }

  animate(st, t) {
    const g = this._g;
    if (!g || !this._pop) return;
    const u = Math.min(1, t / RING);
    if (u >= 1) return;
    let x = g.cardX + g.cardW / 2, y = g.eqY, r = 30;
    if (this._pop.key.indexOf('root-') === 0) {
      const i = this._pop.key === 'root-1' ? 0 : 1;
      x = g.rowX + i * (g.rw + g.rgap) + g.rw / 2;
      y = g.rowY + 22;
      r = 22;
    } else if (this._pop.key === 'row') {
      x = g.rowX + g.rowW / 2;
      y = g.rowY + 22;
      r = 34;
    }
    const rad = r + 26 * u;
    this.live.shape('ring', 'g', {
      html: `<circle cx="${x}" cy="${y}" r="${rad.toFixed(1)}" style="fill:none;stroke:var(--sim-accent);`
        + `stroke-width:3;opacity:${(1 - u).toFixed(3)}"/>`,
    });
  }

  testState() {
    return {
      stage: this.stepIndex,
      merged: this._merged,
      equation: this._merged ? 'y2 - 25y + 24 = 0' : '(x!)2 - 25x! + 24 = 0',
      factor: this._cards ? '(y - 1)(y - 24) = 0' : '',
      root1: this._cards ? (this._walked[1] ? 'x = 1' : 'y = 1') : '',
      root24: this._cards ? (this._walked[24] ? 'x = 4' : 'y = 24') : '',
      cards: this._struck ? 3 : (this._cards ? 2 : 0),
      struck: this._struck ? 'x = 0' : '',
    };
  }
}
