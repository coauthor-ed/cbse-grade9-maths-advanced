// FractionTowerKit.js - shared kit for the L04 fraction-tower scenes (SVG data scenes).
// A card is a fraction whose top and bottom are chip-towers (or one text line). A cut
// strikes the blocks the two sides share and leaves the surviving factors and the
// card's value. Pure markup and data: no scene state lives here.
import { cushionRect } from 'simulations/base/kit/SimSvg.js';
import { drawTower, termsValue, fmtTerm } from '../L03/FactorialTowerKit.js';

export const FRACTION_CSS = `
.ft-in { animation: ft-in 0.26s ease-out both; }
@keyframes ft-in { from { opacity: 0; } to { opacity: 1; } }
.ft-hint { animation: ft-pulse 1.7s ease-in-out infinite; }
@keyframes ft-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
.ft-note { position: absolute; bottom: 6px; left: 0; right: 0; }
`;

// Card metrics. A scene may pass its own block size, panel width and text size.
export const CARD = {
  bh: 22, gap: 2, padX: 16, padY: 10, bar: 4, barGap: 8,
  blockW: 64, textSize: 21, slotW: 120,
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// A part list of numbers is a chip-tower; anything else is a text line.
export const isTower = (p) => Array.isArray(p) && p.length > 0 && typeof p[0] === 'number';

// A tap on a region: the scene listens for 'click' on the stage. Some hosts call
// element.click(), which an SVG element does not have, so give the regions one.
export function bindRegions(wrap) {
  for (const g of wrap?.querySelectorAll?.('[data-region]') ?? []) {
    if (typeof g.click !== 'function') {
      g.click = () => g.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
  }
}

// One fraction card. top and bottom are a factor list (a tower) or a text line:
// a string, or a list of { text, struck } parts.
export function makeCard(o) {
  return {
    top: o.top,
    bottom: o.bottom,
    label: o.label || '',
    region: o.region || '',
    plain: !!o.plain,
    struckTop: [],
    struckBottom: [],
    cut: false,
    value: null,
  };
}

// The multiply step: the top grows to the k! tower (k, k-1, ... 1) over the same bottom.
export function growTo(card, k) {
  const top = [];
  for (let i = k; i >= 1; i--) top.push(i);
  return { ...card, top };
}

// The cut: the blocks the top and the bottom share are struck, the rest survive.
export function cutTail(card) {
  if (card.cut || !isTower(card.top) || !isTower(card.bottom)) return card;
  // The cancelled tail is the factors the two sides share: the bottom tower's largest
  // factor and everything under it in the top tower (top 7..1 over bottom 5..1 keeps 7,6).
  const d = Math.max(...card.bottom);
  const struckTop = [];
  const struckBottom = [];
  card.top.forEach((f, i) => { if (f <= d) struckTop.push(i); });
  card.bottom.forEach((f, i) => struckBottom.push(i));
  return {
    ...card,
    cut: true,
    struckTop,
    struckBottom,
    value: termsValue(card.top) / termsValue(card.bottom),
  };
}

// The factors that survive a cut.
export function survivors(card) {
  if (!isTower(card.top)) return [];
  return card.top.filter((f, i) => !card.struckTop.includes(i));
}

// The card as SVG. o: { x, y, w, bh, gap, blockW, textSize, topTone, bottomTone, grow }
// -> { svg, w, h, panel, cx, barY, valueX, valueY }
export function drawFractionCard(card, o = {}) {
  const bh = o.bh || CARD.bh;
  const gap = o.gap === undefined ? CARD.gap : o.gap;
  const pitch = bh + gap;
  const padX = o.padX === undefined ? CARD.padX : o.padX;
  const padY = o.padY === undefined ? CARD.padY : o.padY;
  const bw = o.blockW || CARD.blockW;
  const size = o.textSize || CARD.textSize;
  const textH = o.textH || Math.round(size * 1.6);
  const x0 = o.x || 0;
  const y0 = o.y || 0;
  const topTower = isTower(card.top);
  const botTower = isTower(card.bottom);
  const topH = topTower ? card.top.length * pitch - gap : textH;
  const botH = botTower ? card.bottom.length * pitch - gap : textH;
  const panelW = o.w || (Math.max(bw, textWidth(card.top, size), textWidth(card.bottom, size)) + 2 * padX);
  const cx = x0 + panelW / 2;
  const barY = y0 + padY + topH + CARD.barGap;
  const botY = barY + CARD.bar + CARD.barGap;
  const panelH = card.plain
    ? padY + topH + padY
    : padY + topH + CARD.barGap + CARD.bar + CARD.barGap + botH + padY;

  let svg = `<g data-region="${card.region}" style="cursor:pointer">`
    + cushionRect(x0, y0, panelW, panelH, 16, 'var(--sim-bg-surface)', { lift: 3 })
    + '</g>';
  let topSvg = '';
  if (topTower) {
    topSvg = towerSvg(card.top, card.struckTop, cx - bw / 2, y0 + padY, bw, bh, gap,
      o.topTone === undefined ? 1 : o.topTone, card.region + '-', o.grow, o.fontSize);
  } else {
    topSvg = textSvg(card.top, cx, y0 + padY + textH / 2, size, o.slotW);
  }
  if (o.topRegion) {
    topSvg = `<g data-region="${o.topRegion}" style="cursor:pointer">${topSvg}</g>`;
  }
  svg += topSvg;
  if (!card.plain) {
    svg += `<rect x="${x0 + padX}" y="${barY}" width="${panelW - 2 * padX}" height="${CARD.bar}"`
      + ` rx="${CARD.bar / 2}" style="fill:var(--sim-label);opacity:0.85"/>`;
    if (botTower) {
      svg += towerSvg(card.bottom, card.struckBottom, cx - bw / 2, botY, bw, bh, gap,
        o.bottomTone === undefined ? 2 : o.bottomTone, card.region + '-', false, o.fontSize);
    } else {
      svg += textSvg(card.bottom, cx, botY + botH / 2, size, o.slotW);
    }
  }
  return {
    svg,
    w: panelW,
    h: panelH,
    panel: { x: x0, y: y0, w: panelW, h: panelH },
    cx,
    barY,
    valueX: cx,
    valueY: y0 + panelH,
  };
}

// The totals line: valueLine([42, 7], 49) -> '42 + 7 = 49'.
export function valueLine(terms, equals, o = {}) {
  const text = terms.map(fmtTerm).join(' + ')
    + (equals === undefined ? '' : ' = ' + fmtTerm(equals));
  const size = o.size || 30;
  const col = o.col || 'var(--sim-label)';
  return {
    text,
    svg: `<text x="${o.x || 0}" y="${o.y || 0}" text-anchor="middle" dominant-baseline="central"`
      + ` style="fill:${col};font:700 ${size}px var(--sim-font)">${esc(text)}</text>`,
  };
}

// One tower as SVG: the surviving blocks, then the struck ones dimmed with a strike line.
function towerSvg(factors, struck, x, y, w, bh, gap, toneN, region, grow, fontSize) {
  const pitch = bh + gap;
  const keep = [];
  const gone = [];
  factors.forEach((f, i) => (struck.includes(i) ? gone : keep).push(f));
  let svg = '';
  let yy = y;
  if (keep.length) {
    const t = drawTower(keep, { x, y: yy, w, bh, gap, tone: toneN, region });
    const s = fontSize ? t.svg.replace(/font:700 19px/g, `font:700 ${fontSize}px`) : t.svg;
    svg += grow ? animateIn(s) : s;
    yy += keep.length * pitch;
  }
  if (gone.length) {
    const t = drawTower(gone, { x, y: yy, w, bh, gap, tone: toneN, region });
    svg += `<g opacity="0.32">${t.svg}</g>`;
    svg += t.blocks.map((b) => `<line x1="${b.x + 5}" y1="${b.y + b.h / 2}"`
      + ` x2="${b.x + b.w - 5}" y2="${b.y + b.h / 2}"`
      + ` style="stroke:var(--sim-label);stroke-width:3;stroke-linecap:round"/>`).join('');
  }
  return svg;
}

// The blocks arrive one after another, so a grown tower reads as a growth.
function animateIn(svg) {
  let i = 0;
  return svg.replace(/<g data-region="([^"]+)" style="cursor:pointer">/g, (_m, r) => {
    const d = i * 55;
    i += 1;
    return `<g data-region="${r}" class="ft-in" style="cursor:pointer;animation-delay:${d}ms">`;
  });
}

function textSvg(parts, cx, cy, size, slotW) {
  const list = typeof parts === 'string' ? [{ text: parts }] : parts;
  if (list.length === 1) {
    return `<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central"`
      + ` style="fill:var(--sim-label);font:700 ${size}px var(--sim-font)">${esc(list[0].text)}</text>`;
  }
  const slot = slotW || CARD.slotW;
  const total = list.length * slot;
  let svg = '';
  list.forEach((p, i) => {
    const px = cx - total / 2 + slot * (i + 0.5);
    svg += `<text x="${px}" y="${cy}" text-anchor="middle" dominant-baseline="central"`
      + ` style="fill:var(--sim-label);font:700 ${size}px var(--sim-font)">${esc(p.text)}</text>`;
    if (p.struck) {
      svg += `<line x1="${px - slot / 2 + 10}" y1="${cy}" x2="${px + slot / 2 - 10}" y2="${cy}"`
        + ` style="stroke:var(--sim-label);stroke-width:3;stroke-linecap:round"/>`;
    }
  });
  return svg;
}

function textWidth(parts, size) {
  if (typeof parts === 'string') return parts.length * size * 0.56;
  if (Array.isArray(parts)) return parts.length * CARD.slotW;
  return 0;
}
