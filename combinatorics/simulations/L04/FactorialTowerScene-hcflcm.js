// FactorialTowerScene-hcflcm - the 6! tower with a 5! bracket around its lower five blocks.
// One tap on the bracket lights the shared part (HCF = 5! = 120); one tap on the tower lights
// all of it (LCM = 6! = 720). The scene never writes the nesting rule as a sentence.
import { SvgScene, chip, cushionRect, stroke } from 'simulations/base/kit/SimSvg.js';
import { noteLineHtml } from 'simulations/base/kit/SimLookDom.js';
import { drawTower } from '../L03/FactorialTowerKit.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);

const TOWER = [6, 5, 4, 3, 2, 1];
const F5 = 120, F6 = 720;                 // 5! and 6!
const POP = 0.6, RING = 0.5;

const CSS = `
.ft-note { position: absolute; bottom: 6px; left: 0; right: 0; margin: 0 auto; max-width: 92%; }
.ft-hint { animation: ft-pulse 1.6s ease-in-out infinite; }
@keyframes ft-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }
.ft-cheer { animation: ft-cheer 0.55s ease-in-out 2; }
@keyframes ft-cheer { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-9px); } }
`;

// A small keeper in the left margin: flat fills in theme tokens, one darker shade, a
// face and a raised hand. The hand holds the 5! badge, so the badge is drawn after it.
// Decorative, so the screen reader skips it.
const helper = (x, y, s, cls) => {
  const tone = 'var(--sim-series-3)';
  const dark = 'color-mix(in oklab, var(--sim-series-3) 62%, var(--sim-bg-deep))';
  const ink = 'var(--sim-label)';
  return `<g transform="translate(${x} ${y}) scale(${s})" aria-hidden="true"><g class="${cls || ''}">`
    + `<rect x="-16" y="-24" width="12" height="24" rx="6" style="fill:${dark}"/>`
    + `<rect x="4" y="-24" width="12" height="24" rx="6" style="fill:${dark}"/>`
    + `<rect x="-25" y="-76" width="50" height="54" rx="19" style="fill:${tone}"/>`
    + `<circle cx="0" cy="-93" r="19" style="fill:${tone}"/>`
    + `<ellipse cx="-11" cy="-90" rx="4" ry="2.6" style="fill:var(--sim-label);opacity:.28"/>`
    + `<ellipse cx="11" cy="-90" rx="4" ry="2.6" style="fill:var(--sim-label);opacity:.28"/>`
    + `<circle cx="-6" cy="-96" r="2.6" style="fill:${ink}"/>`
    + `<circle cx="7" cy="-96" r="2.6" style="fill:${ink}"/>`
    + `<path d="M-5 -88 q5 5 10 0" style="fill:none;stroke:${ink};stroke-width:2.4;stroke-linecap:round"/>`
    // the raised arm points up-right at the 5! tag, and stops short of it
    + `<path d="M20 -66 L30 -90" style="fill:none;stroke:${tone};stroke-width:9;stroke-linecap:round"/>`
    + `<circle cx="32" cy="-93" r="6" style="fill:${tone}"/>`
    + `</g></g>`;
};

const txt = (s, x, y, size, col, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.anchor || 'middle'}"`
  + ` dominant-baseline="central" style="fill:${col || 'var(--sim-label)'};font:700 ${size}px var(--sim-font)">${s}</text>`;

export class FactorialTowerSceneHcflcm extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'A tower of six blocks, six down to one, with a bracket around the lower five blocks labelled five factorial. Tapping the bracket lights the five shared blocks and the HCF chip reads five factorial equals one hundred and twenty. Tapping the whole tower lights all six blocks and the LCM chip reads six factorial equals seven hundred and twenty.';

  _hcf = false;
  _lcm = false;
  _pop = null;              // { kind } - the chip that is popping right now
  _g = null;

  css() { return CSS; }

  stageHeight(st) { return st.portrait ? 540 : 310; }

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
    if (step === 2 && !(this._hcf && this._lcm)) {
      this._hcf = true;
      this._lcm = true;
      this._pop = null;
    }
  }

  _onClick(e) {
    const el = e.target && e.target.closest ? e.target.closest('[data-region]') : null;
    if (!el) return;
    const r = el.getAttribute('data-region') || '';
    if (r.indexOf('bracket') === 0) this._reveal('hcf');
    else if (r.indexOf('tower') === 0) this._reveal('lcm');
  }

  _reveal(kind) {
    if (kind === 'hcf') {
      if (this._hcf) return;
      this._hcf = true;
    } else {
      if (this._lcm) return;
      this._lcm = true;
    }
    this._pop = { kind };
    this.repaint();
    this.play(POP);
    this.after(POP, () => {
      this._pop = null;
      if (kind === 'lcm') this.celebrate();
    });
  }

  geo(st) {
    const p = st.portrait;
    const bw = p ? 128 : 118;
    const bh = 36;
    const gap = 5;
    const pitch = bh + gap;
    const badgeW = 44, badgeH = 38;
    const towerH = TOWER.length * pitch - gap;
    const towerY = 16;
    const cardW = p ? Math.min(300, st.W - 40) : Math.min(320, Math.round(st.W * 0.47));
    const cardX = p ? Math.round((st.W - cardW) / 2) : st.W - cardW - 16;
    // the tower is the hero. In portrait the whole group (5! tag, bracket, tower) is
    // centred; in landscape the tower stands left of the label card and the keeper
    // stands left of the tag, pointing at it.
    let towerX, brX, badgeX;
    if (p) {
      badgeX = Math.round((st.W - (84 + bw)) / 2);
      brX = badgeX + badgeW + 12;
      towerX = brX + 40;
    } else {
      towerX = Math.max(150, cardX - 34 - bw);
      brX = towerX - 40;
      badgeX = brX - badgeW - 12;
    }
    const cardY = p ? towerY + towerH + 16 : 28;
    const cardH = p ? 52 : 64;
    const colX = cardX + cardW / 2;
    const brTop = towerY + pitch;
    const brBottom = towerY + towerH;
    const mid = (brTop + brBottom) / 2;
    return {
      W: st.W, portrait: p, bw, bh, gap, pitch, towerX, towerY, towerH,
      cardX, cardY, cardW, cardH, colX,
      hcfY: p ? 356 : 142,
      lcmY: p ? 424 : 198,
      hintY: p ? 478 : 252,
      brX, brTop, brBottom, mid,
      badgeX, badgeW, badgeH,
      // the keeper stands at the far left and points at the 5! tag, without touching it
      keeperX: p ? 0 : badgeX - 56,
    };
  }

  _towerSvg(g) {
    const t = drawTower(TOWER, { x: g.towerX, y: g.towerY, w: g.bw, bh: g.bh, gap: g.gap, region: 'tower-' });
    let glow = '';
    // two colours, one meaning each, and they nest: the amber ring marks the five
    // shared blocks (HCF = 5!), the pink ring takes in all six (LCM = 6!). Amber is
    // used because the accent is nearly the blocks' own blue in the light theme.
    const tail = t.blocks.slice(1);
    if (this._hcf) {
      const a = tail[0], z = tail[tail.length - 1];
      glow += `<rect x="${a.x - 9}" y="${a.y - 9}" width="${z.x + z.w - a.x + 18}"`
        + ` height="${z.y + z.h - a.y + 18}" rx="18"`
        + ' style="fill:none;stroke:var(--sim-series-2);stroke-width:8;opacity:.5"/>';
      for (const b of tail) {
        glow += `<rect x="${b.x - 3}" y="${b.y - 3}" width="${b.w + 6}" height="${b.h + 6}" rx="9"`
          + ' style="fill:color-mix(in oklab, var(--sim-series-2) 20%, transparent);stroke:var(--sim-series-2);stroke-width:4"/>';
      }
    }
    if (this._lcm) {
      const a = t.blocks[0], z = t.blocks[t.blocks.length - 1];
      glow += `<rect x="${a.x - 19}" y="${a.y - 19}" width="${z.x + z.w - a.x + 38}"`
        + ` height="${z.y + z.h - a.y + 38}" rx="26"`
        + ' style="fill:none;stroke:var(--sim-series-4);stroke-width:7;opacity:.6"/>';
    }
    return `<g data-region="tower" style="cursor:pointer">${t.svg}${glow}</g>`;
  }

  _bracketSvg(g) {
    const lit = this._hcf;
    // the bracket is always visible; amber means "this part is the shared one"
    const col = lit ? 'var(--sim-series-2)' : 'var(--sim-label)';
    const w = lit ? 4 : 3;
    const path = `<path d="M ${g.brX + 10} ${g.brTop} L ${g.brX} ${g.brTop} L ${g.brX} ${g.brBottom} L ${g.brX + 10} ${g.brBottom}"`
      + ` ${stroke(col, w)}/>`;
    // the 5! badge: a label tag beside the bracket, with a pointer that touches the
    // bracket stroke, so it reads as the bracket's own label and not as another chip
    const bx = g.badgeX, by = g.mid - g.badgeH / 2;
    const tip = Math.max(4, g.brX - (bx + g.badgeW));
    const bc = lit ? 'var(--sim-series-2)' : 'var(--sim-stroke)';
    const badge = `<rect x="${bx}" y="${by}" width="${g.badgeW}" height="${g.badgeH}" rx="11"`
      + ` style="fill:${lit ? 'var(--sim-series-2)' : 'var(--sim-bg-surface)'};stroke:${bc};stroke-width:3"/>`
      + `<path d="M ${bx + g.badgeW - 1} ${g.mid - 8} L ${bx + g.badgeW + tip} ${g.mid} L ${bx + g.badgeW - 1} ${g.mid + 8} Z"`
      + ` style="fill:${bc}"/>`
      + txt('5!', bx + g.badgeW / 2 + 4, g.mid, 25, lit ? 'var(--sim-ink-on-2, var(--sim-bg-deep))' : 'var(--sim-label)');
    return `<g data-region="bracket" style="cursor:pointer">`
      + `<rect x="${bx - 6}" y="${g.brTop - 8}" width="${g.brX + 10 - bx + 12}" height="${g.brBottom - g.brTop + 16}" fill="transparent"/>`
      + path + badge + '</g>';
  }

  paint(st) {
    const g = this._g = this.geo(st);
    const cardX = g.cardX, cardY = g.cardY;
    const card = cushionRect(cardX, cardY, g.cardW, g.cardH, 14, 'var(--sim-bg-surface)', { lift: 3, gloss: false })
      + `<rect x="${cardX}" y="${cardY}" width="${g.cardW}" height="${g.cardH}" rx="14" style="fill:none;stroke:var(--sim-stroke);stroke-width:2"/>`
      + txt('6! = 6 × 5!', cardX + g.cardW / 2, cardY + g.cardH / 2, g.portrait ? 23 : 27, 'var(--sim-label)');

    const hcfText = this._hcf ? `HCF = 5! = ${F5}` : 'HCF';
    const lcmText = this._lcm ? `LCM = 6! = ${F6}` : 'LCM';
    const hcfCls = this._pop && this._pop.kind === 'hcf' ? 'sv-pop' : '';
    const lcmCls = this._pop && this._pop.kind === 'lcm' ? 'sv-pop' : '';

    // the chip tones match the rings: amber = the shared part (HCF), pink = the whole
    // tower (LCM), so a colour names one answer everywhere
    let over = chip(hcfText, g.colX, g.hcfY, { tone: this._hcf ? 2 : 'plain', cls: hcfCls, size: 'big' });
    over += chip(lcmText, g.colX, g.lcmY, { tone: this._lcm ? 4 : 'plain', cls: lcmCls, size: 'big' });
    const needHcf = !this._hcf && !this._lcm;
    if (needHcf) {
      over += chip(g.portrait ? 'Tap the bracket first' : 'Tap the bracket, then the tower',
        g.colX, g.hintY, { tone: 5, cls: 'ft-hint' });
    } else if (!this._lcm) {
      over += chip('Now tap the tower', g.colX, g.hintY, { tone: 5, cls: 'ft-hint' });
    }
    over += noteLineHtml([{ text: 'No prime factors, no rule in words - the two chips carry the answer.' }])
      .replace('sl-note-line', 'sl-note-line ft-note');

    // the keeper stands in the left margin (landscape only), raising a hand towards the
    // 5! label tag; the badge is the bracket's label, so the two never overlap
    const keep = g.portrait ? '' : helper(g.keeperX, g.towerY + g.towerH, 1.05, this._lcm ? 'ft-cheer' : '');
    return { svg: card + this._towerSvg(g) + this._bracketSvg(g) + keep, over, head: '' };
  }

  animate(st, t) {
    const g = this._g;
    if (!g || !this._pop) return;
    const u = Math.min(1, t / RING);
    if (u >= 1) return;
    const y = this._pop.kind === 'hcf' ? g.hcfY : g.lcmY;
    const r = 26 + 34 * u;
    this.live.shape('ring', 'g', {
      html: `<circle cx="${g.colX}" cy="${y}" r="${r.toFixed(1)}" style="fill:none;stroke:var(--sim-accent);`
        + `stroke-width:3;opacity:${(1 - u).toFixed(3)}"/>`,
    });
  }

  testState() {
    return {
      stage: this.stepIndex,
      hcf: this._hcf ? `HCF = 5! = ${F5}` : 'HCF',
      lcm: this._lcm ? `LCM = 6! = ${F6}` : 'LCM',
      hcfValue: this._hcf ? F5 : 0,
      lcmValue: this._lcm ? F6 : 0,
      lit: this._lcm ? 6 : (this._hcf ? 5 : 0),
    };
  }
}
