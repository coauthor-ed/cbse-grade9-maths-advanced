/**
 * GuessClockScene - how long a guessing program needs to try every password
 * under a rule, at one million tries a second.
 * Beats: 2
 *   Beat 0: the two cases from the prose are on the chart (8 lowercase: 2.4 days,
 *     70 kinds at 8: 18 years), the dials are live and the odometer counts up.
 *   Beat 1: the learner's turn - move the length, switch the kinds on and off,
 *     watch the live bar and the odometer, and pin rules with Save rule.
 * The bars are on a log time axis (each ten-times step is the same stretch) and
 * the real time is printed at the end of every bar.
 */
import { SvgScene, chip, fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { chartFrame } from 'simulations/base/kit/SimChart.js';
import { countSvg, MORPH_SVG_CSS } from 'simulations/base/kit/SimMorphSvg.js';
import { flyMany } from 'simulations/base/kit/SimFlySvg.js';
import { noteLineHtml } from 'simulations/base/kit/SimLookDom.js';
import { fmtNum } from 'simulations/base/kit/SimText.js';
import { esc } from 'simulations/base/SimUi.js';

const RATE = 1000000;   // one million tries a second (the slide's stated assumption)
const DAY = 86400;      // seconds in a day
const YEAR = 31536000;  // seconds in a year
const MAX_SAVES = 6;    // the chart holds this many of the learner's own rules

const KINDS = [
  { id: 'lower', n: 26, short: 'low', name: 'lowercase' },
  { id: 'cap', n: 26, short: 'cap', name: 'capitals' },
  { id: 'dig', n: 10, short: 'dig', name: 'digits' },
  { id: 'sym', n: 8, short: 'sym', name: 'symbols' },
];

// Ruler stops, in seconds, with the label the learner reads.
const STOPS = [
  { s: 0.01, t: '10 ms' },
  { s: 0.1, t: '0.1 s' },
  { s: 1, t: '1 s' },
  { s: 10, t: '10 s' },
  { s: 60, t: '1 min' },
  { s: 600, t: '10 min' },
  { s: 3600, t: '1 hour' },
  { s: 86400, t: '1 day' },
  { s: YEAR, t: '1 year' },
  { s: YEAR * 100, t: '100 years' },
  { s: YEAR * 1000, t: '1,000 years' },
  { s: YEAR * 1e6, t: '1,000,000 years' },
];

const allOn = () => ({ lower: true, cap: true, dig: true, sym: true });

function kindTag(kinds) {
  const on = KINDS.filter((k) => kinds[k.id]);
  if (!on.length) return 'no kinds';
  if (on.length === KINDS.length) return 'all kinds';
  if (on.length === 1) return on[0].name;
  return on.map((k) => k.short).join('+');
}

function trim1(s) { return s.endsWith('.0') ? s.slice(0, -2) : s; }

/** An approximate width of a label in px, so labels can be kept apart. */
function textW(s, size) { return String(s).length * size * 0.62 + 4; }

/** The time a sweep takes, in the words a learner reads: 2.4 days, 18 years. */
function humanTime(secs) {
  if (!Number.isFinite(secs) || secs <= 0) return 'no time';
  if (secs < 1) return secs < 0.1 ? 'under a second' : `${trim1(secs.toFixed(2))} seconds`;
  if (secs < 60) return `${trim1(secs.toFixed(1))} seconds`;
  const mins = secs / 60;
  if (mins < 60) return `${trim1(mins.toFixed(1))} minutes`;
  const hrs = secs / 3600;
  if (hrs < 24) return `${trim1(hrs.toFixed(1))} hours`;
  const days = secs / DAY;
  if (days < 365) return `${trim1(days.toFixed(1))} days`;
  const years = secs / YEAR;
  if (years < 1e6) return years >= 10 ? `${fmtNum(Math.round(years))} years` : `${trim1(years.toFixed(1))} years`;
  if (years < 1e9) return `${trim1((years / 1e6).toFixed(1))} million years`;
  if (years < 1e12) return `${trim1((years / 1e9).toFixed(1))} billion years`;
  return `${sciText(years)} years`;
}

/** A big number in the lesson's own style: 3.3 x 10^29. */
function sciText(v) {
  const e = Math.floor(Math.log10(v));
  return `${(v / 10 ** e).toFixed(1)} x 10^${e}`;
}

/** The count, grouped while a double holds it exactly, scientific above that. */
function countText(v) {
  if (!(v > 0)) return '0';
  if (v < 1e15) return fmtNum(v);
  const e = Math.floor(Math.log10(v));
  return `${(v / 10 ** e).toFixed(1)} x 10^${e}`;
}

/** One rule: the kinds that are on, the count they give, and the time it takes. */
function ruleOf(len, kinds) {
  const base = KINDS.reduce((s, k) => s + (kinds[k.id] ? k.n : 0), 0);
  const count = base > 0 ? Math.pow(base, len) : 0;
  const secs = count / RATE;
  return {
    len, base, count, secs,
    dec: count > 0 ? Math.log10(secs) : -99,
    label: `${len} ${kindTag(kinds)}`,
    timeText: count > 0 ? humanTime(secs) : 'no kinds on',
    kinds: { ...kinds },
  };
}

export class GuessClockScene extends SvgScene {
  static BEAT_STEP_MAP = [[{ idx: 0 }], [{ idx: 1 }]];
  static ARIA_LABEL = 'A log-scale bar chart of how long a guessing program needs to try every password under a rule, with a length dial, four character-kind toggles and a Save rule button.';
  static HEIGHT = 574;          // the head row plus the 460 px stage
  static PORTRAIT_HEIGHT = 804; // the head row plus the 660 px portrait stage
  static CONTROLS = [
    { type: 'number', id: 'len', label: 'Length', min: 4, max: 16, step: 1, value: 8 },
    { type: 'toggle', id: 'lower', label: 'lower +26' },
    { type: 'toggle', id: 'cap', label: 'capitals +26' },
    { type: 'toggle', id: 'dig', label: 'digits +10' },
    { type: 'toggle', id: 'sym', label: 'symbols +8' },
    { type: 'button', id: 'save', label: 'Save rule' },
  ];

  len = 8;
  kinds = { lower: true, cap: false, dig: false, sym: false };
  saved = [];        // the pinned prose rules and the learner's own
  countFrom = 0;
  countTo = 0;
  countDur = 1.6;
  flying = null;     // the bar that is flying in

  css() { return MORPH_SVG_CSS; }
  stageHeight(st) { return st.portrait ? 660 : 460; }

  enter(step) {
    if (step === 0) {
      this.len = 8;
      this.kinds = { lower: true, cap: false, dig: false, sym: false };
      this.saved = [
        { ...ruleOf(8, { lower: true }), mine: false },
        { ...ruleOf(8, allOn()), mine: false },
      ];
      this.flying = null;
      this.countFrom = 0;
      this.countTo = this.liveRule().count;
      this.countDur = 1.6;
      this.play(1.6);
    } else {
      this.countFrom = this.countTo;
      this.countTo = this.liveRule().count;
      this.countDur = 0.7;
      this.play(0.7);
    }
  }

  liveRule() { return ruleOf(this.len, this.kinds); }

  getControlValue(id) {
    if (id === 'len') return this.len;
    if (KINDS.some((k) => k.id === id)) return !!this.kinds[id];
    return undefined;
  }

  isControlDisabled(id) {
    if (id !== 'save') return false;
    if (this.saved.length >= MAX_SAVES) return true;
    const r = this.liveRule();
    if (!r.count) return true;
    return this.saved.some((s) => s.mine && s.len === r.len && s.base === r.base);
  }

  onControlChange(id, v) {
    if (this.isControlDisabled(id)) return;
    if (id === 'len') {
      const n = Math.round(Number(v));
      if (!Number.isFinite(n)) return;
      this.len = Math.max(4, Math.min(16, n));
    } else if (KINDS.some((k) => k.id === id)) {
      this.kinds[id] = !(v === false || v === 'false' || v === 0 || v === '0' || v == null);
    } else if (id === 'save') {
      this.saveRule();
      return;
    }
    this.rollCount();
    this.repaint();
    this.requestUiUpdate?.();
  }

  /** The odometer rolls from the count it showed to the count the dials now give. */
  rollCount() {
    const to = this.liveRule().count;
    if (to === this.countTo) return;
    this.countFrom = this.countTo;
    this.countTo = to;
    this.countDur = 0.7;
    this.play(0.7);
  }

  /** Pin the current rule as a new bar; it flies in from the right. */
  saveRule() {
    if (this.isControlDisabled('save')) return;
    this.saved.push({ ...this.liveRule(), mine: true });
    this.flying = { index: this.saved.length - 1, key: `fly${this.saved.length}` };
    this.play(1.1);
    this.repaint();
    this.requestUiUpdate?.();
  }

  testState() {
    const r = this.liveRule();
    return {
      stage: this.stepIndex,
      len: this.len,
      base: r.base,
      count: r.count,
      time: r.timeText,
      saved: this.saved.map((s) => s.label),
    };
  }

  /** The chart's geometry for this stage size. */
  geo(st) {
    const W = st.W, H = st.H, portrait = !!st.portrait;
    // landscape: the rule's name at the left of its bar, the time at the bar's end.
    // portrait: the name sits on its own line above the bar, so a long name never
    // lands on a bar, and the bar runs the whole width of the card; the time still
    // rides at the end of its bar, dropping inside the bar when the bar is long.
    // The count is the card's top band: under the card the foot note is, and in a
    // narrow column the two would collide.
    const labelW = portrait ? 0 : 128;    // the rule descriptors (landscape only)
    const timeW = portrait ? 0 : 178;     // the room for the time at a bar's end
    const panel = { x: 6, y: 4, w: W - 12, h: portrait ? H - 88 : H - 100 };
    const barTop = panel.y + (portrait ? 52 : 30);
    const barBottom = panel.y + panel.h - (portrait ? 52 : 56);
    const barAreaH = Math.max(70, barBottom - barTop);
    const labelX = panel.x + 12;
    const innerR = panel.x + panel.w - (portrait ? 12 : 6);
    const barX = labelX + labelW;
    const barW = Math.max(90, innerR - timeW - barX);
    // the log scale: the axis reaches the biggest and the smallest bar
    let decMin = 0, decMax = 6;
    for (const b of [this.liveRule(), ...this.saved]) {
      if (!b.count) continue;
      decMin = Math.min(decMin, Math.floor(b.dec));
      decMax = Math.max(decMax, Math.ceil(b.dec));
    }
    // the frame's own insets, measured on a probe so the plot lands on the bar area
    const probe = chartFrame({ rect: { x: 0, y: 0, w: 100, h: 100 }, x: { min: 0, max: 1 }, y: { min: 0, max: 1 } }).plot;
    const padL = probe.x, padT = probe.y;
    const padR = 100 - (probe.x + probe.w), padB = 100 - (probe.y + probe.h);
    const f = chartFrame({
      rect: { x: barX - padL, y: barTop - padT, w: barW + padL + padR, h: barAreaH + padT + padB },
      x: { min: decMin, max: decMax },
      y: { min: 0, max: 1 },
    });
    const nRows = 1 + this.saved.length;
    // landscape: one line per rule - the name at the left, the bar, the time at its end.
    // portrait: two lines per rule - the name on its own line, the bar under it, so a
    // long name can never land on a bar and the bar gets the whole card width.
    const rowH = portrait
      ? Math.max(44, Math.min(60, (barAreaH - 8) / nRows))
      : Math.min(56, barAreaH / nRows);
    const rowsStart = barTop + (barAreaH - rowH * nRows) / 2;
    const rows = [];
    for (let i = 0; i < nRows; i++) {
      const top = rowsStart + i * rowH;
      if (portrait) {
        const h = 20;
        rows.push({
          y: top + 22, h, cy: top + 22 + h / 2,
          descY: top + 13, barY: top + 22, barH: h, timeY: top + 22 + h / 2 + 5,
        });
      } else {
        const h = Math.min(26, rowH - 12);
        rows.push({
          y: top, h, cy: top + rowH / 2,
          descY: top + rowH / 2 + 5, barY: top, barH: h, timeY: top + rowH / 2 + 5,
        });
      }
    }
    return {
      W, H, portrait, panel, barTop, barBottom, barAreaH, labelX, innerR, barX, barW,
      decMin, decMax, f, rows,
      rulerY: barBottom + 6,
      // the count line: under the card in landscape, in the card's top band in portrait
      // (under the card the foot note is, and the two would collide in a narrow column)
      odo: {
        y: portrait ? panel.y + 26 : panel.y + panel.h + 42,
        countX: labelX + (portrait ? 52 : 72), size: portrait ? 20 : 28,
        preSize: portrait ? 20 : 22,
      },
    };
  }

  /** A bar's length on the log axis. */
  barLen(g, b) {
    if (!b.count) return 0;
    const t = (b.dec - g.decMin) / (g.decMax - g.decMin);
    return Math.max(6, Math.min(g.barW, t * g.barW));
  }

  rowSvg(g, b, i) {
    const row = g.rows[i];
    const isLive = i === 0;
    const mine = !isLive && !!b.mine;   // a rule the learner saved, not one of the text's
    // two colours carry the meaning: sky = the text's two pinned cases, amber = the
    // learner's own rules (the live one on top as an outline, the saved ones solid)
    const col = isLive || mine ? 'var(--sim-series-2)' : 'var(--sim-series-1)';
    const inkCol = isLive || mine ? 'var(--sim-series-2-ink)' : 'var(--sim-label-muted)';
    if (g.portrait) {
      // portrait: the rule's name has its own line (it can be long), the bar runs
      // under it, and the time rides at the bar's end - inside the bar when the bar
      // is too short to hold it outside
      const fs = 15;
      let s = `<text x="${g.labelX}" y="${row.descY}" style="fill:${inkCol};font-size:${fs}px;font-weight:${isLive ? 800 : 600}">${esc(isLive ? 'your rule' : b.label)}</text>`;
      if (!b.count) {
        s += `<text x="${g.labelX}" y="${row.timeY}" style="fill:var(--sim-label-muted);font-size:${fs}px">turn a kind on</text>`;
        return s;
      }
      const len = this.barLen(g, b);
      const box = `<rect x="${g.barX}" y="${row.barY}" width="${len.toFixed(1)}" height="${row.barH}" rx="6"`;
      s += isLive
        ? `${box} ${fill(col, 'opacity:0.16')}/>${box} ${stroke(col, 2.5, 'stroke-dasharray:7 6')}/>`
        : `${box} ${fill(col)}/>`;
      s += this.timeSvg(g, b, len, isLive, mine, row.timeY);
      return s;
    }
    const y = (row.cy + 5).toFixed(1);
    let s = `<text x="${g.labelX}" y="${y}" style="fill:${inkCol};font-size:15px;font-weight:${isLive ? 800 : 600}">${esc(isLive ? 'your rule' : b.label)}</text>`;
    if (!b.count) {
      s += `<text x="${g.barX}" y="${y}" style="fill:var(--sim-label-muted);font-size:15px">turn a kind on</text>`;
      return s;
    }
    const len = this.barLen(g, b);
    const box = `<rect x="${g.barX}" y="${row.y.toFixed(1)}" width="${len.toFixed(1)}" height="${row.h}" rx="7"`;
    if (isLive) {
      s += `${box} ${fill(col, 'opacity:0.16')}/>`;
      s += `${box} ${stroke(col, 2.5, 'stroke-dasharray:7 6')}/>`;
    } else {
      s += `${box} ${fill(col)}/>`;
    }
    // the time at the bar's end: outside the bar, or inside it when the bar is long
    s += this.timeSvg(g, b, len, isLive, mine, y);
    return s;
  }

  /** The time at a bar's end: outside the bar, or inside it when the bar is long. */
  timeSvg(g, b, len, isLive, mine, y) {
    const tw = textW(b.timeText, 15);
    const rightEdge = g.innerR;
    const outside = g.barX + len + 8;
    let tx = outside, anchor = 'start', ink = 'var(--sim-label)';
    if (outside + tw > rightEdge) {
      if (len - 16 >= tw) {
        tx = g.barX + len - 8; anchor = 'end';
        // inside a filled bar: the live bar is a pale wash, so it takes the label ink;
        // a solid bar takes a dark ink, and an amber bar takes a fixed warm dark
        ink = isLive ? 'var(--sim-label)' : (mine ? 'var(--sim-ink-on-2, var(--sim-bg-deep))' : 'var(--sim-ink-on-1, var(--sim-bg-deep))');
      } else {
        // the bar is too short to hold the time: set the time hard right, in the
        // reserved column, so it can never run past the card's edge
        tx = rightEdge; anchor = 'end';
      }
    }
    return `<text x="${tx.toFixed(1)}" y="${y}" text-anchor="${anchor}" style="fill:${ink};font-size:15px;font-weight:700">${esc(b.timeText)}</text>`;
  }

  paint(st) {
    const g = this.geo(st);
    const live = this.liveRule();
    let svg = '';
    svg += `<rect x="${g.panel.x}" y="${g.panel.y}" width="${g.panel.w}" height="${g.panel.h}" rx="14" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2.5')}/>`;
    // one faint line per ten-times step
    for (let d = g.decMin + 1; d < g.decMax; d++) {
      const x = g.f.px(d);
      svg += `<rect x="${(x - 1).toFixed(1)}" y="${g.barTop}" width="2" height="${(g.barBottom - g.barTop).toFixed(1)}" ${fill('var(--sim-stroke)', 'opacity:0.22')}/>`;
    }
    // the bars: the live rule on top, the saved rules below it
    [live, ...this.saved].forEach((b, i) => {
      if (this.flying && i === this.flying.index + 1) return;   // the flying bar is on the live layer
      svg += this.rowSvg(g, b, i);
    });
    // the ruler and its stops
    svg += `<rect x="${(g.barX - 2).toFixed(1)}" y="${(g.rulerY - 2).toFixed(1)}" width="${(g.barW + 4).toFixed(1)}" height="4" rx="2" ${fill('var(--sim-label)')}/>`;
    const rulerRows = [[], []];   // the two label rows: the [lo, hi] of each label
    for (const stop of STOPS) {
      const d = Math.log10(stop.s);
      if (d < g.decMin || d > g.decMax) continue;
      const x = g.f.px(d);
      const w = textW(stop.t, 14);
      const lo = x - w / 2, hi = x + w / 2;
      if (lo < g.panel.x + 4 || hi > g.panel.x + g.panel.w - 4) continue;
      let r = -1;
      for (let k = 0; k < 2; k++) {
        if (rulerRows[k].every(([a, b]) => hi < a - 6 || lo > b + 6)) { r = k; break; }
      }
      if (r < 0) continue;   // it would collide with a label already on both rows
      rulerRows[r].push([lo, hi]);
      const y = g.rulerY + (r === 0 ? 18 : 34);
      svg += `<text x="${x.toFixed(1)}" y="${y}" text-anchor="middle" style="fill:var(--sim-label-muted);font-size:14px">${esc(stop.t)}</text>`;
    }
    // the odometer: the base and the length, then the count the live layer writes
    if (live.count) {
      svg += `<text x="${g.labelX}" y="${g.odo.y}" style="fill:var(--sim-label-muted);font-size:${g.odo.preSize}px">${live.base}<tspan font-size="15" dy="-6">${live.len}</tspan><tspan dy="6"> =</tspan></text>`;
    } else {
      svg += `<text x="${g.labelX}" y="${g.odo.y}" style="fill:var(--sim-label-muted);font-size:${g.odo.preSize}px">no kinds on</text>`;
    }
    // the overlay: the note at the foot of the scene
    let over = '';
    over += `<div style="position:absolute;left:0;right:0;bottom:8px;padding:0 14px;">${noteLineHtml([{ text: 'Log scale: each step on the ruler is ten times the last. The printed times are the truth.' }])}</div>`;
    let head = chip('time to try them all at 1,000,000 a second', 0, 0, { tone: 2, size: 'big', static: true })
      + chip(this.stepIndex === 0 ? 'the two cases from the text' : 'your turn: build a rule', 0, 0, { tone: 'plain', static: true });
    // the chart-full chip: on the card's top right in landscape, in the head in portrait
    // (in portrait the card's top band holds the count, so a chip there would collide)
    if (this.saved.length >= MAX_SAVES) {
      if (g.portrait) {
        head += chip(`the chart is full (${MAX_SAVES} rules)`, 0, 0, { tone: 'warning', static: true });
      } else {
        over += chip(`the chart is full (${MAX_SAVES} rules)`, g.panel.x + g.panel.w - 14, g.panel.y + 20, { tone: 'warning', align: 'right' });
      }
    }
    return { svg, over, head };
  }

  animate(st, t) {
    const g = this.geo(st);
    if (!g || !st.W) return;
    // the odometer: the count the dials now give. With no kind on there is no count,
    // and the "no kinds on" label already stands on this line.
    if (this.liveRule().count) {
      countSvg(this.live, 'count', this.countFrom, this.countTo, t, this.countDur, g.odo.countX, g.odo.y, {
        fmt: countText, size: g.odo.size, weight: 800, align: 'left',
      });
    }
    if (!this.flying) return;
    // the bar that is flying in: it grows, and its time flies to the bar's end
    const idx = this.flying.index;
    const bar = this.saved[idx];
    const row = g.rows[idx + 1];
    const full = this.barLen(g, bar);
    const pos = flyMany(this.live, [{
      key: this.flying.key,
      from: { x: g.barX + g.barW + 24, y: row.cy },
      to: { x: g.barX + full - 8, y: row.cy },
    }], { arc: 14 })[0];
    const rect = this.live.shape(`${this.flying.key}bar`, 'rect');
    this.live.attrs(rect, { x: g.barX, y: row.y, width: Math.max(3, full * pos.p), height: row.h, rx: 7 });
    this.live.css(rect, { fill: 'var(--sim-series-2)' });
    const lab = this.live.shape(`${this.flying.key}lbl`, 'text', { html: esc(bar.timeText) });
    this.live.attrs(lab, { x: pos.x, y: pos.y + 5 });
    this.live.css(lab, { fill: 'var(--sim-label)', 'font-size': '15px', 'font-weight': '700' });
    if (!pos.moving) { this.flying = null; this.repaint(); }
  }
}
