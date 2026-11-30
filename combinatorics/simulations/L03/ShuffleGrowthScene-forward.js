// ShuffleGrowthScene-forward - the playlist grows one song at a time and the odometer counts the
// play orders: 1, 2, 6, 24, 120, ... up to 3,628,800. A thin variant over ShuffleGrowthKit.js.
import { SvgScene, chip, cushionRect, fill, stroke, tone } from 'simulations/base/kit/SimSvg.js';
import { noteLineHtml } from 'simulations/base/kit/SimLookDom.js';
import { fmtNum } from 'simulations/base/kit/SimText.js';
import { songStrip, bars, rollOdometer, rollValue, orderCount, MAX_SONGS } from './ShuffleGrowthKit.js';

const MAP_S03 = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);   // blk-l03-s03, three beats
const MAP_S04 = [3, 4].map((i) => [{ idx: i, dwellMs: null }]);       // blk-l03-s04, two beats
const ROLL = 1.1;          // seconds for the odometer to roll to the new count

const CSS = `.sg-hint { animation: sg-pulse 1.6s ease-in-out infinite; }
.sg-note { position: absolute; bottom: 20px; left: 0; right: 0; }
.sg-bob { transform-box: fill-box; transform-origin: center; animation: sg-bob 2.6s ease-in-out infinite; }
@keyframes sg-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.55; } }
@keyframes sg-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }`;

/** A tiny drawn quaver for the jukebox's antenna (the kit keeps its own glyph private). */
function quaver(cx, cy, s, col) {
  return `<ellipse cx="${(cx - 2.4 * s).toFixed(1)}" cy="${cy.toFixed(1)}" rx="${(3.4 * s).toFixed(1)}" ry="${(2.6 * s).toFixed(1)}" ${fill(col)}/>`
    + `<rect x="${(cx + 0.4 * s).toFixed(1)}" y="${(cy - 8.5 * s).toFixed(1)}" width="${(1.3 * s).toFixed(1)}" height="${(8.5 * s).toFixed(1)}" rx="${(0.6 * s).toFixed(1)}" ${fill(col)}/>`;
}

function cardSvg(st) {
  const w = st.W - 4, h = st.H - 14;
  return `<rect x="2" y="9" width="${w}" height="${h}" rx="24" ${fill('color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-deep))')}/>`
    + `<rect x="2" y="2" width="${w}" height="${h}" rx="24" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`;
}

export class ShuffleGrowthSceneForward extends SvgScene {
  static BEAT_STEP_MAP = MAP_S03;
  static BEAT_MAPS = { 3: MAP_S03, 2: MAP_S04 };
  static ARIA_LABEL = 'A playlist that grows a chip per song, a big count of play orders above it and a bar over each song whose height is that step’s factor. Adding songs rolls the count up: one song, one order; two songs, two; three songs, six; four songs, twenty-four; and ten songs, 3,628,800.';
  static CONTROLS = [
    { type: 'button', id: 'add', label: '+ Add song' },
    { type: 'button', id: 'reset', label: 'Reset' },
  ];

  songs = 0;    // songs on the strip
  value = 0;    // what the odometer reads: the play orders of those songs
  from = 0;     // where the current roll started
  to = 0;       // where it lands

  css() { return CSS; }
  stageHeight(st) { return st.portrait ? 520 : 430; }

  // -- Beats ---------------------------------------------------------------------------

  /**
   * The count IS the mount: blk-l03-s03 has three beats and blk-l03-s04 has two, so the map is
   * chosen by the beat count the host sends (as the canvas base class does).
   */
  onBeatChange(beatIndex, beatCount) {
    const C = this.constructor;
    const map = C.BEAT_MAPS?.[beatCount] ?? C.BEAT_STEP_MAP;
    const b = Math.max(0, Math.min(map.length - 1, Math.trunc(Number.isFinite(beatIndex) ? beatIndex : 0)));
    const step = map[b][0].idx;
    if (step !== this.stepIndex) {
      this.stepIndex = step;
      if (this.root) this.root.dataset.step = String(step);
      this.clockReset();                       // the clock is the roll's time base
      this.enter?.(step);
    }
    this.repaint();
    this.requestUiUpdate?.();
  }

  /** The state of the playlist at n songs; the odometer reads the play orders of those songs. */
  setSongs(n) {
    this.songs = Math.max(0, Math.min(MAX_SONGS, Math.trunc(n)));
    this.value = this.songs === 0 ? 0 : orderCount(this.songs);
    this.from = this.value;
    this.to = this.value;
  }

  enter(step) {
    if (step === 0) this.setSongs(0);            // s03 beat 0: an empty strip, the count at 0
    else if (step === 1) { if (this.songs < 5) this.setSongs(5); }  // s03 beat 1: the count has passed 6, 24, 120
    else if (step === 2) { this.setSongs(MAX_SONGS); this.cheer(); }  // s03 beat 2: ten songs, 3,628,800
    else if (step === 3) this.setSongs(3);          // s04 beat 0: 3! = 6
    else if (step === 4) this.setSongs(6);          // s04 beat 1: 6! = 720
  }

  /** The count has found the answer: the jukebox grins and the reading gets a burst of confetti. */
  cheer(delay = 0.35) {
    this.after(delay, () => { this.celebrate(); this.repaint(); });
  }

  // -- Controls ------------------------------------------------------------------------

  isControlHidden() { return false; }

  isControlDisabled(id) {
    if (id === 'add') return this.songs >= MAX_SONGS;
    if (id === 'reset') return this.songs === 0;
    return false;
  }

  onControlChange(id) {
    if (this.isControlDisabled(id) || this.isControlHidden(id)) return;
    if (id === 'add') this.addSong();
    else if (id === 'reset') { this.setSongs(0); this.repaint(); }
    this.requestUiUpdate?.();
  }

  /** One more song: the count multiplies by that song's number and the odometer rolls to it. */
  addSong() {
    if (this.songs >= MAX_SONGS) return;
    const shown = rollValue(this.from, this.to, this.clock ?? 0, ROLL);
    this.songs += 1;
    this.from = shown;
    this.to = orderCount(this.songs);
    this.value = this.to;
    this.repaint();
    this.play(ROLL);
    this.requestUiUpdate?.();
    if (this.songs === MAX_SONGS) this.cheer(ROLL);   // the roll has landed on 3,628,800
  }

  // -- Layout --------------------------------------------------------------------------

  layout(st) {
    const P = st.portrait, W = st.W;
    const margin = P ? 16 : 24;
    // The hero is the jukebox: a console with a face whose screen is the odometer's plate.
    const panelW = Math.min(P ? 300 : 380, W - 2 * margin);
    const panelH = P ? 120 : 140;
    const panelX = Math.round((W - panelW) / 2);
    const panelY = 44;
    const inner = P ? 7 : 8;
    const faceH = P ? 34 : 40;
    const screenX = panelX + inner + 6;
    const screenW = panelW - 2 * (inner + 6);
    const screenY = panelY + inner + faceH + 4;
    const screenH = P ? 60 : 72;
    // The reading must fit the plate: 5.72 em is the width of "3,628,800" in this font.
    const size = Math.max(24, Math.min(P ? 42 : 56, (screenW - 26) / 5.72));
    return {
      P, W,
      panelX, panelY, panelW, panelH, inner, faceH, screenX, screenY, screenW, screenH,
      odo: { x: W / 2, y: screenY + screenH / 2 + 0.36 * size, size },
      label: { x: W / 2, y: 24 },
      fact: P ? { x: W / 2, y: 184 } : { x: W - 100, y: 24 },
      barBase: P ? 320 : 302,
      barMax: P ? 86 : 96,
      stripX: margin,
      stripW: W - 2 * margin,
      stripY: P ? 332 : 314,
      stripH: P ? 30 : 34,
      stripGap: P ? 4 : 8,
      hint: { x: W / 2, y: P ? 396 : 372 },
    };
  }

  hintText() {
    if (this.stepIndex === 0) return 'Press + Add song';
    if (this.stepIndex === 1) return 'Add more songs';
    if (this.stepIndex === 3) return 'Add two more songs';
    return null;
  }

  // -- Painting ------------------------------------------------------------------------

  /**
   * The hero: a jukebox console with a face. Its plate is the odometer's screen; it grins when
   * the playlist is full, because that is when the count has found the answer.
   */
  jukebox(g, happy) {
    const ink = 'var(--sim-label)';
    const surf = 'var(--sim-bg-surface)';
    const cx = g.W / 2;
    const eyeR = g.P ? 6.5 : 8;
    const eyeDx = g.P ? 24 : 28;
    const faceY = g.panelY + g.inner + g.faceH / 2 + 2;
    let s = cushionRect(g.panelX, g.panelY, g.panelW, g.panelH, 26, tone(4), { lift: 5, gloss: false });
    s += `<rect x="${g.panelX + g.inner}" y="${g.panelY + g.inner}" width="${g.panelW - 2 * g.inner}" height="${g.panelH - 2 * g.inner}" rx="18" ${fill(surf)}/>`;
    s += `<rect x="${g.screenX}" y="${g.screenY}" width="${g.screenW}" height="${g.screenH}" rx="12" ${fill('var(--sim-bg-deep)')}/>`;
    // The eyes are the same round eyes in both states (they read as eyes at a glance); the happy
    // face only lifts them and opens a wide grin below them, so the face never reads as a snout.
    const eyeY = happy ? faceY - (g.P ? 8 : 10) : faceY;
    for (const side of [-1, 1]) {
      const ex = cx + side * eyeDx;
      s += `<circle cx="${ex}" cy="${eyeY}" r="${eyeR}" ${fill(ink)}/>`;
      s += `<circle cx="${(ex - eyeR * 0.3).toFixed(1)}" cy="${(eyeY - eyeR * 0.35).toFixed(1)}" r="${(eyeR * 0.32).toFixed(1)}" ${fill(surf)}/>`;
    }
    // The mouth: a plain smile, and a wide open grin when the count has found the answer. The
    // grin is wider than the eye span and sits clear below the eyes, so it reads as a mouth.
    if (happy) {
      const mw = g.P ? 26 : 30, my = faceY + (g.P ? 4 : 6), drop = g.P ? 8 : 12;
      s += `<path d="M${cx - mw} ${my} Q${cx} ${my + drop} ${cx + mw} ${my}" ${stroke(ink, 4)}/>`;
    } else s += `<path d="M${cx - 13} ${faceY + 8} Q${cx} ${faceY + 19} ${cx + 13} ${faceY + 8}" ${stroke(ink, 3)}/>`;
    // the antenna, with a note that bobs
    const ax = g.panelX + (g.P ? 44 : 58);
    s += `<path d="M${ax} ${g.panelY} Q${ax - 3} ${g.panelY - 12} ${ax - 11} ${g.panelY - 19}" ${stroke(ink, 3)}/>`;
    s += `<g class="sg-bob">${quaver(ax - 11, g.panelY - 19 + 7.7, 0.9, tone(2))}</g>`;
    return s;
  }

  paint(st) {
    const g = this._g = this.layout(st);
    const strip = songStrip(this.songs, {
      x: g.stripX, y: g.stripY, w: g.stripW, h: g.stripH, gap: g.stripGap, max: MAX_SONGS, tone: 1,
    });
    const factors = Array.from({ length: this.songs }, (_, i) => i + 1);
    // The empty slots of the strip: the room for ten songs, so a growing strip reads as filling a row.
    const geo = strip.geom;
    let slots = '';
    for (let i = this.songs; i < geo.max; i++) {
      const x = geo.x0 + i * (geo.chipW + geo.gap);
      slots += `<rect x="${x.toFixed(1)}" y="${g.stripY}" width="${geo.chipW.toFixed(1)}" height="${g.stripH}" rx="8" ${stroke('var(--sim-stroke)', 1.5, 'opacity:0.4;stroke-dasharray:5 5')}/>`;
    }
    const svg = cardSvg(st) + this.jukebox(g, this.songs >= MAX_SONGS) + slots + strip.svg
      + bars(factors, { chips: strip.chips, baseline: g.barBase, maxH: g.barMax, tone: 3 });

    let over = chip('play orders', g.label.x, g.label.y, { tone: 'plain' });
    // The factorial name is taught on blk-l03-s04 only, and then only as this chip.
    if (this.stepIndex >= 3) over += chip(`${this.songs}! = ${fmtNum(this.value)}`, g.fact.x, g.fact.y, { tone: 3, size: 'big' });
    const hint = this.hintText();
    if (hint) over += chip(hint, g.hint.x, g.hint.y, { tone: 2, size: 'big', cls: 'sg-hint' });
    over += noteLineHtml([{ text: 'Each bar is that step’s factor, not a running total.' }])
      .replace('sl-note-line', 'sl-note-line sg-note');
    return { svg, over, head: chip('Counting play orders', 0, 0, { tone: 'plain', static: true }) };
  }

  animate(st, t) {
    const g = this._g ?? this.layout(st);
    rollOdometer(this.live, 'odo', this.from, this.to, t, ROLL, {
      x: g.odo.x, y: g.odo.y, size: g.odo.size, align: 'center', weight: 800, col: 'var(--sim-label)',
    });
  }

  testState() {
    return {
      stage: this.stepIndex,
      songs: this.songs,
      value: this.value,
    };
  }
}
