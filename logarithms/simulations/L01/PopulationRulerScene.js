/**
 * PopulationRulerScene - L01 blk-l01-s01 (3 beats). An equal-step number line, as long as a 30 cm school ruler,
 * from 0 to 1,40,00,00,000 (about the people of India). Five markers: one student (1), a class (40), a school
 * (1,000), a city (10 lakh) and India (140 crore).
 * Beat 0: the line with its end labels (zero, end) and the five markers waiting in a tray above it (markers).
 * Beat 1: on arrival the markers go to their places: four pile on the 0 mark (pile), India sits at the far end;
 * a zoom chip at 0 says the class is about 9 millionths of a mm from 0 (zoom: 40 / 1.4e9 x 300 mm = 8.6e-6 mm).
 * From here the markers can be dragged; let go and a marker springs back to its one true place.
 * Beat 2: the same rest state (markers: all five on the line, four still on 0).
 * Drag is the only control and lives in the picture. Colours are tokens only. ASCII only.
 */
import { SvgScene, fill, shade, cushionCircle } from 'simulations/base/kit/SimSvg.js';
import { numberLine, numberLineSvg, join, NUMBER_LINE_CSS } from 'simulations/base/kit/SimNumberLine.js';
import { fmtNum } from 'simulations/base/kit/SimText.js';
import { na } from 'simulations/base/kit/SimNarration.js';
import { esc } from 'simulations/base/SimUi.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const TOTAL = 1.4e9;
const MARKERS = [
  { id: 'student', label: '1 student', v: 1, tone: 1 },
  { id: 'class', label: 'class 40', v: 40, tone: 2 },
  { id: 'school', label: 'school 1,000', v: 1000, tone: 3 },
  { id: 'city', label: 'city 10 lakh', v: 1e6, tone: 4 },
  { id: 'india', label: 'India 140 crore', v: TOTAL, tone: 5 },
];
const BALL_R = 13;
const chipW = (s) => 26 + s.length * 10;

const CSS = NUMBER_LINE_CSS + `
.sv-stage .pr-chip { font-size: 18px; }
.sv-stage .pr-grab { cursor: grab; touch-action: none; }
.sv-stage .pr-fly { animation: pr-fly 0.75s cubic-bezier(0.3, 0.75, 0.35, 1.12) both; animation-delay: var(--d, 0s); }
@keyframes pr-fly { from { translate: var(--fx, 0px) var(--fy, 0px); } to { translate: 0 0; } }
.pr-zoom { position: absolute; padding: 6px 14px 8px; border-radius: 14px; background: var(--sim-bg-surface);
  border: 2.5px solid var(--sim-accent); box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-accent) 55%, transparent); }
.pr-zoom__k { display: block; font: 800 17px var(--sim-font); letter-spacing: 0.05em; text-transform: uppercase; color: var(--sim-label-muted); }
.pr-zoom__t { display: block; font: 700 19px/1.25 var(--sim-font-display, var(--sim-font)); color: var(--sim-label); }
.pr-tray { position: absolute; border-radius: 18px; border: 2.5px dashed color-mix(in oklab, var(--sim-label) 30%, transparent);
  background: color-mix(in oklab, var(--sim-label) 5%, transparent); }
@media (prefers-reduced-motion: reduce) { .sv-stage .pr-fly { animation: none; } }
`;

export class PopulationRulerScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP };
  static WIDTH = 860;
  static HEIGHT = 434;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 516;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'A number line as long as a 30 centimetre school ruler, with equal steps from 0 to 1,40,00,00,000. Five markers wait in a tray: one student, a class of 40, a school of 1,000, a city of 10 lakh and India, 140 crore. When they go to their places, four of them pile up on the 0 mark and only India sits away from 0, at the far end. A zoom chip at 0 says the class sits about 9 millionths of a millimetre from 0. The markers can be dragged; each springs back to its place.';

  css() { return CSS; }

  async setup() {
    this.drag = null;     // { id, x0, y0, dx, dy } while a marker is held
    this.spring = null;   // { id, fx, fy } for the paint that sends a let-go marker home
    await super.setup();
  }

  enter() { this.drag = null; this.spring = null; }

  stageHeight(st) { return st.portrait ? 492 : 410; }

  _layout(st) {
    const P = st.portrait, W = st.W;
    return P ? { P, W, pad: 30, lineY: 296, trayY: 34, trayDy: 44, labY: 350, capY: 380, zoomY: 398, zoomW: W - 24, pileDy: 42 }
      : { P, W, pad: 72, lineY: 252, trayY: 50, trayDy: 0, labY: 314, capY: 314, zoomY: 336, zoomW: 440, pileDy: 46 };
  }

  line(st) {
    const L = this._layout(st);
    // Six majors (every 5 cm of the 30 cm line) with a minor at every 1 cm.
    return numberLine({ rect: { x: 0, y: 0, w: st.W, h: L.lineY * 2 }, min: 0, max: TOTAL, step: TOTAL / 6, minor: 5, labels: 'none', pad: L.pad, at: 0.5 });
  }

  /** Tray slots (chip centres): one row in landscape, rows of 2, 2, 1 on a phone. */
  _tray(st) {
    const L = this._layout(st);
    const rows = L.P ? [[0, 1], [2, 3], [4]] : [[0, 1, 2, 3, 4]];
    const out = {};
    rows.forEach((row, r) => {
      const ws = row.map((i) => chipW(MARKERS[i].label));
      const total = ws.reduce((a, b) => a + b, 0) + (row.length - 1) * 14;
      let x = (L.W - total) / 2;
      row.forEach((i, j) => { out[MARKERS[i].id] = { cx: x + ws[j] / 2, cy: L.trayY + r * L.trayDy }; x += ws[j] + 14; });
    });
    return out;
  }

  /** Where each marker sits on the line: ball (x, by) and chip centre (cx, cy). Pile at 0 bottom-up, India at the end. */
  _spots(st) {
    const L = this._layout(st), nl = this.line(st), out = {};
    let n = 0;
    for (const m of MARKERS) {
      const x = nl.x(m.v), w = chipW(m.label);
      if (Math.abs(x - nl.x(0)) <= 1) {
        const by = L.lineY - 44 - L.pileDy * n++;
        out[m.id] = { x: nl.x(0), by, cx: nl.x(0) + BALL_R + 10 + w / 2, cy: by, w };
      } else {
        const by = L.lineY - 44;
        out[m.id] = { x, by, cx: Math.min(L.W - 6 - w / 2, x), cy: by - BALL_R - 22, w };
      }
    }
    return out;
  }

  _hit(st, p) {
    const S = this._spots(st);
    for (const m of [...MARKERS].reverse()) {
      const s = S[m.id];
      if (Math.abs(p.x - s.cx) <= s.w / 2 + 4 && Math.abs(p.y - s.cy) <= 20) return m.id;
      if (Math.hypot(p.x - s.x, p.y - s.by) <= BALL_R + 10) return m.id;
    }
    return null;
  }

  pointerDown(p) {
    if (this.stepIndex < 1) return false;
    const id = this._hit(this.sv, p);
    if (!id) return false;
    this.spring = null;
    this.drag = { id, x0: p.x, y0: p.y, dx: 0, dy: 0 };
    return true;
  }

  pointerMove(p) {
    if (!this.drag) return false;
    this.drag.dx = p.x - this.drag.x0; this.drag.dy = p.y - this.drag.y0;
    return true;
  }

  pointerUp() {
    const d = this.drag;
    this.drag = null;
    if (!d) return;
    // Let go: the marker springs back to the one place this line has for its number.
    if (Math.hypot(d.dx, d.dy) > 4) {
      this.spring = { id: d.id, fx: d.dx, fy: d.dy };
      this.after(0.8, () => { this.spring = null; });
    }
  }

  testState() {
    const st = this.sv, nl = this.line(st), S = this._spots(st);
    const placed = this.stepIndex >= 1 ? MARKERS.length : 0;
    return {
      stage: this.stepIndex, placed,
      pile: placed ? MARKERS.filter((m) => S[m.id].x === nl.x(0)).length : 0,
      indiaAtEnd: placed > 0 && Math.abs(S.india.x - nl.x1) < 0.5,
      dragging: this.drag?.id ?? null,
    };
  }

  /** One marker: ball on its post (svg) and its chip (overlay). o: id, fly offset, delay, narr, grab. */
  _marker(nl, m, s, o) {
    const c = `var(--sim-series-${m.tone})`;
    const off = o.off ? `translate:${o.off.x.toFixed(1)}px ${o.off.y.toFixed(1)}px;` : '';
    const fly = o.fly ? `--fx:${o.fly.x.toFixed(1)}px;--fy:${o.fly.y.toFixed(1)}px;--d:${o.delay ?? 0}s;` : '';
    const cls = o.fly ? ' pr-fly' : '';
    const ball = `<g${na(o.narr)} class="pr-grab${cls}" style="${off}${fly}">${cushionCircle(s.x, s.by, BALL_R, c)}</g>`;
    const chipHtml = `<span${na(o.narr)} class="sv-chip pr-chip pr-grab${cls}" style="left:${s.cx.toFixed(1)}px;top:${s.cy.toFixed(1)}px;--c:${c};--ci:var(--sim-ink-on-${m.tone}, var(--sim-bg-deep));${off}${fly}">${esc(m.label)}</span>`;
    return { svg: ball, over: chipHtml };
  }

  paint(st) {
    const L = this._layout(st), nl = this.line(st), s = this.stepIndex, fresh = this.arrivalStep();
    const y = L.lineY;
    // The ruler band behind the track (flat, one rim).
    const bx = nl.x0 - 20, bw = nl.x1 - nl.x0 + 40;
    let svg = `<rect x="${bx}" y="${y - 28}" width="${bw}" height="56" rx="10" ${fill('var(--sim-surface-raised)', 'stroke:var(--sim-stroke);stroke-width:2.5')}/>`
      + `<rect x="${bx + 4}" y="${y + 20}" width="${bw - 8}" height="5" rx="2.5" ${fill(shade('var(--sim-surface-raised)', 85))}/>`;
    const line = numberLineSvg(nl, { arrows: false });
    svg += line.svg;
    let over = line.over;
    // End labels (zero, end) and the 30 cm caption.
    svg += `<text${na('zero')} x="${nl.x0}" y="${L.labY}" text-anchor="middle" style="font-size:22px;fill:var(--sim-label)">0</text>`
      + `<text${na('end')} x="${Math.min(L.W - 4, nl.x1 + 14)}" y="${L.labY}" text-anchor="end" style="font-size:22px;fill:var(--sim-label)">${fmtNum(TOTAL, { indian: true })}</text>`
      + `<text x="${L.P ? L.W / 2 : (nl.x0 + nl.x1) / 2 - 40}" y="${L.capY}" text-anchor="middle" style="font-size:18px;fill:var(--sim-label-muted)">as long as a 30 cm ruler</text>`;

    const tray = this._tray(st);
    const parts = [{ svg, over }];
    if (s === 0) {
      // The tray: the five markers waiting above the line (markers).
      const xs = MARKERS.map((m) => tray[m.id]), ws = MARKERS.map((m) => chipW(m.label));
      const x0 = Math.min(...xs.map((t, i) => t.cx - ws[i] / 2)) - 14, x1 = Math.max(...xs.map((t, i) => t.cx + ws[i] / 2)) + 14;
      const y0 = Math.min(...xs.map((t) => t.cy)) - 26, y1 = Math.max(...xs.map((t) => t.cy)) + 26;
      let tr = `<div class="pr-tray" style="left:${x0.toFixed(1)}px;top:${y0.toFixed(1)}px;width:${(x1 - x0).toFixed(1)}px;height:${(y1 - y0).toFixed(1)}px"></div>`;
      for (const m of MARKERS) {
        const t = tray[m.id];
        tr += `<span${na('markers')} class="sv-chip pr-chip" style="left:${t.cx.toFixed(1)}px;top:${t.cy.toFixed(1)}px;--c:var(--sim-series-${m.tone});--ci:var(--sim-ink-on-${m.tone}, var(--sim-bg-deep))">${esc(m.label)}</span>`;
      }
      parts.push({ over: tr });
    } else {
      const S = this._spots(st);
      const pileIds = MARKERS.filter((m) => S[m.id].x === nl.x(0)).map((m) => m.id);
      // The post the pile sits on.
      const top = Math.min(...pileIds.map((id) => S[id].by));
      parts.push({ svg: `<line x1="${nl.x(0)}" y1="${y}" x2="${nl.x(0)}" y2="${top}" style="stroke:var(--sim-label-muted);stroke-width:5;stroke-linecap:round"/>`
        + `<line x1="${S.india.x}" y1="${y}" x2="${S.india.x}" y2="${S.india.by}" style="stroke:var(--sim-label-muted);stroke-width:5;stroke-linecap:round"/>` });
      MARKERS.forEach((m, i) => {
        const sp = S[m.id], o = { narr: s === 2 ? 'markers' : pileIds.includes(m.id) ? 'pile' : '' };
        if (fresh === 1) { o.fly = { x: tray[m.id].cx - sp.cx, y: tray[m.id].cy - sp.cy }; o.delay = (0.15 + 0.22 * i).toFixed(2); }
        if (this.drag?.id === m.id) o.off = { x: this.drag.dx, y: this.drag.dy };
        else if (this.spring?.id === m.id) { o.fly = { x: this.spring.fx, y: this.spring.fy }; o.delay = 0; }
        parts.push(this._marker(nl, m, sp, o));
      });
      // The zoom chip at 0: a lens on the 0 mark and the class's real distance on this line.
      const zx = L.P ? 12 : nl.x0 - 30, zy = L.zoomY;
      const lens = `<g${na('zoom')}><circle cx="${nl.x(0)}" cy="${y}" r="24" style="fill:none;stroke:var(--sim-accent);stroke-width:3.5"/>`
        + `<path d="M${nl.x(0) + 17} ${y + 17}L${L.P ? nl.x(0) + 40 : nl.x(0) + 52} ${zy}" style="fill:none;stroke:var(--sim-accent);stroke-width:3;stroke-linecap:round;stroke-dasharray:2 7"/></g>`;
      const card = `<div${na('zoom')} class="pr-zoom${fresh === 1 ? ' sv-pop' : ''}" style="left:${zx}px;top:${zy}px;width:${L.zoomW}px${fresh === 1 ? ';--d:1.4s' : ''}">`
        + '<span class="pr-zoom__k">zoom at 0</span><span class="pr-zoom__t">class: about 9 millionths of a mm from 0</span></div>';
      parts.push({ svg: lens, over: card });
    }
    const out = join(...parts);
    return { svg: out.svg, over: out.over };
  }
}
