/**
 * ShuffleGrowthScene - the shuffle that plays all ten songs once: the count chip in each slot
 * falls 10, 9, 8, down to 1 while a small bar grows over each term, and the product band keeps
 * its "?". The product is never computed on screen.
 */
import { SvgScene, chip, tone } from 'simulations/base/kit/SimSvg.js';
import { songStrip, rollOdometer, MAX_SONGS } from '../L03/ShuffleGrowthKit.js';

const STEP = 0.42;      // s between two slots
const ROLL = 0.34;      // s for one count chip to roll down one step
const PULSE_AT = 4.3;   // s: the "?" halo
const PULSE_DUR = 0.8;  // s
const RUN = 5.2;        // s: the whole fill
const TITLES = ['Start the shuffle', 'The product is never shown'];
const NOTES = ['Each bar shows that slot\'s choices, not a running total.', 'Bars show sizes, not a running total.'];
const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
// The shuffle's little DJ, drawn around its own centre: shoulders, a warm head, headphones
// worn over it, and a face. The band is a wide arc over the top of the head, so the
// headphones read as headphones and not as blobs beside the face. The whole group is
// scaled up so the sidekick has presence in the wide product band.
const MASCOT = `<g transform="scale(1.18)">`
  + `<path d="M -15 26 Q -14 13 0 13 Q 14 13 15 26 Z" fill="color-mix(in oklab, var(--sim-series-8) 72%, black)"/>`
  + `<ellipse cx="0" cy="4" rx="16" ry="15" fill="color-mix(in oklab, var(--sim-series-8) 76%, black)"/>`
  + `<ellipse cx="0" cy="1" rx="16" ry="15" fill="var(--sim-series-8)"/>`
  + `<path d="M -17.5 0 A 17.5 17.5 0 0 1 17.5 0" fill="none" stroke="var(--sim-ink-on-8)" stroke-width="3.4" stroke-linecap="round"/>`
  + `<rect x="-21" y="-4" width="8" height="15" rx="4" fill="var(--sim-ink-on-8)"/>`
  + `<rect x="13" y="-4" width="8" height="15" rx="4" fill="var(--sim-ink-on-8)"/>`
  + `<circle cx="-6" cy="0" r="2.8" fill="var(--sim-ink-on-8)"/>`
  + `<circle cx="6" cy="0" r="2.8" fill="var(--sim-ink-on-8)"/>`
  + `<path d="M -5 6 Q 0 11 5 6" fill="none" stroke="var(--sim-ink-on-8)" stroke-width="2.6" stroke-linecap="round"/>`
  + `</g>`;

export class ShuffleGrowthScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Ten song chips in a playlist strip above ten slots. Each slot takes a count chip that falls from 10 down to 1, with a small bar over each slot showing that slot size. A band below holds a question mark where the product would be.';
  static CONTROLS = [
    { type: 'button', id: 'start', label: 'Start shuffle' },
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  counts = new Array(MAX_SONGS).fill(null);
  phase = 'idle';   // idle (nothing filled) | run (the fill is playing) | done (the row is filled)

  stageHeight(st) { return st.portrait ? 360 : 340; }

  /** Zones for the current stage size. */
  geo(st) {
    const P = st.portrait, W = st.W, H = st.H;
    const pad = P ? 12 : 18;
    const stripY = P ? 40 : 44;
    const chipH = P ? 28 : 32;
    const gap = P ? 4 : 8;
    const slotH = P ? 38 : 40;
    const panelH = P ? 64 : 70;
    const maxH = P ? 96 : 74;
    const numSize = P ? 20 : 22;
    const qSize = P ? 38 : 44;
    const noteBaseline = H - 16;
    const panelY = noteBaseline - 26 - panelH;
    const slotY = panelY - 16 - slotH;
    const base = slotY - 10;
    const strip = songStrip(MAX_SONGS, { x: pad, y: stripY, w: W - 2 * pad, h: chipH, gap, max: MAX_SONGS, tone: 1 });
    const barW = Math.max(9, Math.min(26, strip.chips[0].w - 16));
    const qTextY = panelY + panelH * 0.72;
    const qx = W - pad - 20 - qSize * 0.3;
    const headR = P ? 13 : 16;
    const mascotX = qx - (P ? 46 : 60);
    const mascotY = qTextY - qSize * 0.35 - (P ? 3 : 0);
    const labelX = pad + 18;
    // Portrait's band is narrow: the label takes two lines there, so it never runs under
    // the DJ. The size steps down if even that would not clear the DJ.
    const labelAvail = (mascotX - 26) - labelX - 10;
    const labelSize = P ? (labelAvail >= 168 ? 15 : 14) : 16;
    return {
      P, W, H, pad, strip, slotY, slotH, base, maxH, barW, numSize, qSize,
      numY: slotY + slotH / 2 + numSize * 0.35,
      panelY, panelH, noteBaseline,
      qx, qy: qTextY - qSize * 0.35, qTextY,
      headR, mascotX, mascotY, labelX, labelSize,
    };
  }

  enter(step) {
    this.counts.fill(null);
    if (step === 0) { this.phase = 'idle'; return; }
    this.phase = 'run';
    this.play(RUN);
  }

  isControlHidden(id) { return id === 'replay' && this.phase === 'idle'; }
  isControlDisabled() { return this.phase === 'run'; }

  onControlChange(id) {
    if (id !== 'start' && id !== 'replay') return;
    if (this.phase === 'run') return;
    this.counts.fill(null);
    this.phase = 'run';
    this.clockReset();
    this.play(RUN);
    this.requestUiUpdate?.();
  }

  paint(st) {
    const g = this.geo(st);
    let svg = `<rect x="2" y="2" width="${g.W - 4}" height="${g.H - 4}" rx="20"`
      + ` style="fill:var(--sim-bg-surface);stroke:var(--sim-stroke);stroke-width:2"/>`;
    svg += g.strip.svg;
    for (const c of g.strip.chips) {
      svg += `<rect x="${c.x.toFixed(1)}" y="${g.slotY}" width="${c.w.toFixed(1)}" height="${g.slotH}" rx="10"`
        + ` style="fill:var(--sim-bg-deep);stroke:var(--sim-stroke);stroke-width:2;stroke-dasharray:5 4"/>`;
    }
    // The floor the bars stand on: it gives the middle band a ground instead of a void.
    svg += `<rect x="${(g.pad + 4).toFixed(1)}" y="${(g.base - 2).toFixed(1)}" width="${(g.W - 2 * g.pad - 8).toFixed(1)}" height="4" rx="2"`
      + ` style="fill:var(--sim-stroke);opacity:0.85"/>`;
    // The band label. Landscape has room for the whole phrase on one line; portrait
    // breaks it in two so the DJ never sits on the words.
    const labelStyle = `fill:var(--sim-label);font:700 ${g.labelSize}px var(--sim-font)`;
    let labelSvg;
    if (g.P) {
      labelSvg = `<text x="${g.labelX}" y="${(g.panelY + 24).toFixed(1)}" style="${labelStyle}">number of different`
        + `<tspan x="${g.labelX}" dy="18">orders</tspan></text>`;
    } else {
      labelSvg = `<text x="${g.labelX}" y="${(g.panelY + g.panelH * 0.6).toFixed(1)}"`
        + ` style="${labelStyle}">number of different orders</text>`;
    }
    svg += `<g data-region="product">`
      + `<rect x="${g.pad}" y="${g.panelY}" width="${g.W - 2 * g.pad}" height="${g.panelH}" rx="14"`
      + ` style="fill:var(--sim-bg-deep);stroke:var(--sim-stroke);stroke-width:2"/>`
      + labelSvg
      + `<text data-region="product-value" x="${(g.W - g.pad - 20).toFixed(1)}" y="${g.qTextY.toFixed(1)}" text-anchor="end"`
      + ` style="fill:var(--sim-accent);font:800 ${g.qSize}px var(--sim-font-display, var(--sim-font))">?</text>`
      + `</g>`;
    svg += `<text x="${(g.W / 2).toFixed(1)}" y="${g.noteBaseline}" text-anchor="middle"`
      + ` style="fill:var(--sim-label-muted);font:600 15px var(--sim-font)">${g.P ? NOTES[1] : NOTES[0]}</text>`;
    const title = TITLES[this.stepIndex] ?? TITLES[0];
    return { svg, head: chip(title, 0, 0, { tone: 'plain', size: g.P ? null : 'big', static: true }) };
  }

  animate(st, t) {
    const g = this.geo(st);
    const live = this.live;
    this.drawMascot(g, live, t);
    if (this.phase === 'idle') return;
    for (let i = 0; i < MAX_SONGS; i++) {
      const t0 = i * STEP;
      if (t < t0) continue;
      const c = g.strip.chips[i];
      const p = Math.min(1, (t - t0) / ROLL);
      const pe = 1 - (1 - p) ** 3;   // ease-out: a bar lands softly, it does not stop dead
      const to = MAX_SONGS - i;
      const from = i === 0 ? to : to + 1;
      const chipEl = live.shape(`chip${i}`, 'rect');
      live.attrs(chipEl, { x: c.x, y: g.slotY, width: c.w, height: g.slotH, rx: 10 });
      live.css(chipEl, { fill: tone(1) });
      // A darker cushion along the chip's foot: the count chip reads as a chip that landed.
      const cush = live.shape(`cush${i}`, 'rect');
      live.attrs(cush, { x: c.x, y: g.slotY + g.slotH - 5, width: c.w, height: 5, rx: 2.5 });
      live.css(cush, { fill: 'color-mix(in oklab, var(--sim-series-1) 72%, black)' });
      const r = rollOdometer(live, `n${i}`, from, to, t - t0, ROLL, {
        x: c.x + c.w / 2, y: g.numY, size: g.numSize, weight: 800, align: 'center', col: 'var(--sim-ink-on-1)',
      });
      this.counts[i] = r.value;
      const h = Math.max(2, (g.maxH * to) / MAX_SONGS * pe);
      const barEl = live.shape(`bar${i}`, 'rect');
      live.attrs(barEl, { x: c.x + (c.w - g.barW) / 2, y: g.base - h, width: g.barW, height: h, rx: 4 });
      live.css(barEl, { fill: tone(3) });
    }
    // Celebration: the last chip (the "1") lands and the row is complete. The "?" stays.
    const tConf = (MAX_SONGS - 1) * STEP + ROLL;
    if (t >= tConf && t < tConf + 0.9) {
      const q = (t - tConf) / 0.9;
      const last = g.strip.chips[MAX_SONGS - 1];
      const cx = last.x + last.w / 2, cy = g.numY;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const rad = 14 + 16 * q;
        const spark = live.shape(`spark${i}`, 'circle');
        live.attrs(spark, {
          cx: (cx + Math.cos(a) * rad).toFixed(1),
          cy: (cy + Math.sin(a) * rad * 0.8).toFixed(1),
          r: 7,
        });
        live.css(spark, { fill: tone([2, 4, 5][i % 3]), opacity: (1 - q).toFixed(2) });
      }
    }
    if (t >= PULSE_AT && t < PULSE_AT + PULSE_DUR) {
      const q = (t - PULSE_AT) / PULSE_DUR;
      const ring = live.shape('pulse', 'circle');
      live.attrs(ring, { cx: g.qx, cy: g.qy, r: 14 + 24 * q });
      live.css(ring, { fill: 'none', stroke: 'var(--sim-accent)', 'stroke-width': 3, opacity: (0.9 * (1 - q)).toFixed(3) });
    }
    if (this.phase === 'run' && t >= RUN - 0.06) {
      this.phase = 'done';
      this.requestUiUpdate?.();
    }
  }

  /** The little DJ that watches the shuffle: a face, and it bobs while the fill plays. */
  drawMascot(g, live, t) {
    const el = live.shape('dj', 'g', { html: MASCOT });
    const bob = this.phase === 'run' ? Math.sin(t * 6.2) * 2.2 : 0;
    live.css(el, { transform: `translate(${g.mascotX.toFixed(1)}px, ${(g.mascotY + bob).toFixed(1)}px)` });
  }

  testState() {
    const area = this.root?.querySelector?.('[data-region="product"]');
    const val = this.root?.querySelector?.('[data-region="product-value"]');
    const text = (area?.textContent ?? '').trim();
    return {
      stage: this.stepIndex,
      phase: this.phase,
      filled: this.counts.filter((c) => c != null).length,
      chips: this.counts.map((c) => (c == null ? '-' : c)).join(','),
      product: (val?.textContent ?? '').trim(),
      productDigits: (text.match(/[0-9]/g) || []).length,
    };
  }
}
