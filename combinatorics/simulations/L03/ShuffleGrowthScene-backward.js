// ShuffleGrowthScene-backward - the shuffle count walked DOWN: 24 ÷ 4 = 6, 6 ÷ 3 = 2, 2 ÷ 2 = 1,
// 1 ÷ 1 = 1, one rung of the ladder per song removed. A thin variant over ShuffleGrowthKit.js.
import { SvgScene, chip, fill } from 'simulations/base/kit/SimSvg.js';
import { noteLineHtml } from 'simulations/base/kit/SimLookDom.js';
import { songStrip, rollOdometer, orderCount } from './ShuffleGrowthKit.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const ROLL = 1.1;          // seconds for the odometer to roll to the divided count
const START_SONGS = 4;     // the walk starts at four songs (4 songs -> 24 orders)

// The hint chip pulses, but never so far that its ink fades out: on the light theme the chip fill
// is a dark amber, so a pale label on it all but disappears. The ink is a dark mix of the theme's
// own label colour, which reads on amber in both themes.
// The foot note sits INSIDE the card, clear of the card's bottom border: at the old bottom:6px it
// hung on that border and the light theme cut it in half. The bottom offset is set per layout.
const CSS = `.sg-hint { animation: sg-pulse 1.6s ease-in-out infinite; --ci: color-mix(in oklab, var(--sim-label) 22%, black) !important; }
.sg-note { position: absolute; left: 0; right: 0; }
@keyframes sg-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.84; } }`;

// The keeper of the playlist: a flat-vector person with a face, one hand on the last song chip.
// The body is drawn before the shelf (the shelf hides the legs) and the reaching arm after it (the
// hand lies on the chip). Flat fills, one darker shade each, and every skin shape carries the dark
// rim, so the person reads on the pale card of the light theme as well as on the dark one.
const SKIN = 'color-mix(in oklab, var(--sim-series-8) 32%, white)';
const HAIR = 'color-mix(in oklab, var(--sim-series-5) 45%, black)';
const SHIRT = 'var(--sim-series-4)';
const PANTS = 'var(--sim-series-5)';
const INK = 'color-mix(in oklab, var(--sim-label) 70%, black)';

function personBodySvg(c) {
  const { cx, feet, s } = c;
  const hy = feet - 88 * s;   // head centre
  const sy = hy + 22 * s;     // shoulder line
  const r = (v) => (v * s).toFixed(1);
  return `<rect x="${(cx - 10 * s).toFixed(1)}" y="${(hy + 40 * s).toFixed(1)}" width="${r(7.5)}" height="${r(44)}" rx="${r(3.5)}" ${fill(PANTS)}/>`
    + `<rect x="${(cx + 2 * s).toFixed(1)}" y="${(hy + 40 * s).toFixed(1)}" width="${r(7.5)}" height="${r(44)}" rx="${r(3.5)}" ${fill(PANTS)}/>`
    + `<ellipse cx="${(cx - 6.5 * s).toFixed(1)}" cy="${(feet - 3 * s).toFixed(1)}" rx="${r(6)}" ry="${r(3)}" ${fill(INK)}/>`
    + `<ellipse cx="${(cx + 6 * s).toFixed(1)}" cy="${(feet - 3 * s).toFixed(1)}" rx="${r(6)}" ry="${r(3)}" ${fill(INK)}/>`
    + `<path d="M ${(cx + 10 * s).toFixed(1)} ${sy.toFixed(1)} L ${(cx + 15 * s).toFixed(1)} ${(hy + 34 * s).toFixed(1)}" stroke="${HAIR}" stroke-width="${r(8.4)}" stroke-linecap="round" fill="none"/>`
    + `<path d="M ${(cx + 10 * s).toFixed(1)} ${sy.toFixed(1)} L ${(cx + 15 * s).toFixed(1)} ${(hy + 34 * s).toFixed(1)}" stroke="${SKIN}" stroke-width="${r(6)}" stroke-linecap="round" fill="none"/>`
    + `<rect x="${(cx - 3 * s).toFixed(1)}" y="${(hy + 9 * s).toFixed(1)}" width="${r(6)}" height="${r(14)}" rx="${r(2)}" ${fill(SKIN, `stroke:${HAIR};stroke-width:${r(1.4)}`)}/>`
    + `<path d="M ${(cx - 13 * s).toFixed(1)} ${(sy - 3 * s).toFixed(1)} L ${(cx + 13 * s).toFixed(1)} ${(sy - 3 * s).toFixed(1)} L ${(cx + 10 * s).toFixed(1)} ${(hy + 42 * s).toFixed(1)} Q ${cx} ${(hy + 46 * s).toFixed(1)} ${(cx - 10 * s).toFixed(1)} ${(hy + 42 * s).toFixed(1)} Z" ${fill(SHIRT, `stroke:${HAIR};stroke-width:${r(1.4)}`)}/>`
    + `<circle cx="${cx}" cy="${hy}" r="${r(14)}" ${fill(HAIR)}/>`
    + `<circle cx="${cx}" cy="${(hy + 2.5 * s).toFixed(1)}" r="${r(11)}" ${fill(SKIN, `stroke:${HAIR};stroke-width:${r(1.4)}`)}/>`
    + `<circle cx="${(cx - 4.5 * s).toFixed(1)}" cy="${(hy + 1 * s).toFixed(1)}" r="${r(1.7)}" ${fill(INK)}/>`
    + `<circle cx="${(cx + 3.5 * s).toFixed(1)}" cy="${(hy + 1 * s).toFixed(1)}" r="${r(1.7)}" ${fill(INK)}/>`
    + `<path d="M ${(cx - 4 * s).toFixed(1)} ${(hy + 6 * s).toFixed(1)} Q ${cx} ${(hy + 9.5 * s).toFixed(1)} ${(cx + 4 * s).toFixed(1)} ${(hy + 6 * s).toFixed(1)}" stroke="${INK}" stroke-width="${r(1.6)}" fill="none" stroke-linecap="round"/>`;
}

/** The reaching arm and the hand on what they work on. */
function personArmSvg(c) {
  const { cx, feet, s, hand } = c;
  const hy = feet - 88 * s, sy = hy + 22 * s, sx = cx - 10 * s;
  const [hx, hhy] = hand;
  const mx = (sx + hx) / 2, my = (sy + hhy) / 2;
  const ex = mx + (hhy - sy) * 0.14, ey = my - (hx - sx) * 0.14;
  const d = `M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)} L ${hx.toFixed(1)} ${hhy.toFixed(1)}`;
  return `<path d="${d}" stroke="${HAIR}" stroke-width="${(8.4 * s).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
    + `<path d="${d}" stroke="${SKIN}" stroke-width="${(6 * s).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
    + `<circle cx="${hx}" cy="${hhy}" r="${(5.5 * s).toFixed(1)}" ${fill(SKIN, `stroke:${HAIR};stroke-width:${(1.4 * s).toFixed(1)}`)}/>`;
}

function cardSvg(st) {
  const w = st.W - 4, h = st.H - 14;
  return `<rect x="2" y="9" width="${w}" height="${h}" rx="24" ${fill('color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-deep))')}/>`
    + `<rect x="2" y="2" width="${w}" height="${h}" rx="24" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`;
}

export class ShuffleGrowthSceneBackward extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'A playlist of songs on the left with a big count of play orders above them, a person at the end of the shelf with a hand on the last song, and a division ladder on the right that grows one rung per song removed: 24 divided by 4 is 6, 6 divided by 3 is 2, 2 divided by 2 is 1, and 1 divided by 1 is 1. Press remove song to take the last song off the playlist.';
  static CONTROLS = [
    { type: 'button', id: 'remove', label: '- Remove song' },
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  songs = START_SONGS;   // songs still on the strip
  value = 24;            // what the odometer reads: the play orders of those songs
  from = 24;             // where the current roll started
  to = 24;               // where it lands
  ladder = [];           // one line per removed song: '24 ÷ 4 = 6'

  css() { return CSS; }
  stageHeight(st) { return st.portrait ? 500 : 380; }

  // -- State ---------------------------------------------------------------------------

  /** A beat change: the walk starts over at beat 0; later beats keep what the learner did. */
  enter(step) {
    if (step === 0) {
      this.songs = START_SONGS;
      this.value = orderCount(START_SONGS);
      this.from = this.value;
      this.to = this.value;
      this.ladder = [];
      return;
    }
    // Beats 1 and 2 show the walk already down to one song (three rungs). The last song is the
    // learner's to remove, so it is never taken for them.
    if (this.songs > 1) this.walkTo(1);
  }

  /** The state of the walk at n songs: the ladder holds the lines that got there. */
  walkTo(n) {
    const target = Math.max(0, Math.min(START_SONGS, Math.trunc(n)));
    const lines = [];
    for (let k = START_SONGS; k > target; k--) lines.push(`${orderCount(k)} ÷ ${k} = ${orderCount(k - 1)}`);
    this.ladder = lines;
    this.songs = target;
    this.value = orderCount(target);
    this.from = this.value;
    this.to = this.value;
  }

  /** Take the last song off the strip: the count divides by that song's number. */
  removeSong() {
    if (this.songs <= 0) return;
    const n = this.songs;
    const prev = orderCount(n);
    const next = orderCount(n - 1);
    this.ladder = [...this.ladder, `${prev} ÷ ${n} = ${next}`];
    this.songs = n - 1;
    this.from = prev;
    this.to = next;
    this.value = next;
    this.repaint();
    this.play(ROLL);
    this.requestUiUpdate?.();
  }

  replay() {
    this.songs = START_SONGS;
    this.value = orderCount(START_SONGS);
    this.from = this.value;
    this.to = this.value;
    this.ladder = [];
    this.repaint();
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------------

  isControlHidden() { return false; }

  isControlDisabled(id) {
    if (id === 'remove') return this.songs <= 0;
    if (id === 'replay') return this.songs === START_SONGS && this.ladder.length === 0;
    return false;
  }

  onControlChange(id) {
    if (this.isControlDisabled(id) || this.isControlHidden(id)) return;
    if (id === 'remove') this.removeSong();
    else if (id === 'replay') this.replay();
    this.requestUiUpdate?.();
  }

  // -- Layout --------------------------------------------------------------------------

  layout(st) {
    const P = st.portrait, W = st.W;
    const ladX = P ? 16 : 372;
    const g = {
      P, W,
      // The odometer is the hero: a big reading over the strip, left of the ladder.
      odo: { x: P ? W / 2 : 180, y: P ? 100 : 138, size: P ? 56 : 84 },
      label: { x: P ? W / 2 : 180, y: P ? 28 : 40 },
      hint: { x: P ? W / 2 : 170, y: P ? 430 : 196 },
      // The song track: a rail that stays on the picture when the strip is bare.
      track: { x: P ? 16 : 14, y: P ? 150 : 272, w: P ? W - 32 : 336, h: P ? 50 : 58 },
      // The chips are packed against the RIGHT end of the strip (see paint), so the song that
      // comes off next is always the one under the keeper's hand.
      stripX: P ? 56 : 76,
      stripW: 216,
      stripY: P ? 158 : 280,
      stripH: P ? 34 : 38,
      stripGap: 8,
      ladX,
      ladW: P ? W - 32 : Math.min(284, W - ladX - 18),
      ladY: P ? 214 : 56,
      // The ladder panel is a fixed box that reaches the shelf line: its bottom edge lines up with
      // the track, so the right column is a card from the first beat instead of a void beside a
      // short card. The rungs appear one at a time inside it.
      ladH: P ? 186 : 274,
      pitch: P ? 34 : 48,
      // The keeper of the playlist: a person at the end of the shelf, one hand on the last song.
      // In portrait the keeper stands at the same end of the shelf, so the hand rests on a chip
      // instead of floating in mid-air beside the odometer.
      person: P ? { cx: 300, feet: 170, s: 0.72, hand: [264, 157] }
        : { cx: 324, feet: 300, s: 1, hand: [284, 279] },
    };
    g.ladLineY = (i) => g.ladY + 60 + i * g.pitch;
    return g;
  }

  /** The ladder: two rails and one rung per line reached. */
  ladderSvg(g) {
    const n = this.ladder.length;
    const px = g.ladX, py = g.ladY, pw = g.ladW, ph = g.ladH;
    let svg = `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="16" ${fill('color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface))', 'stroke:var(--sim-stroke);stroke-width:2')}/>`;
    const railTop = py + 42, railBot = py + ph - 14;
    for (const rx of [px + 22, px + 34]) {
      svg += `<line x1="${rx}" y1="${railTop}" x2="${rx}" y2="${railBot}" stroke="var(--sim-muted)" stroke-width="3" stroke-linecap="round"/>`;
    }
    for (let i = 0; i < n; i++) {
      const y = g.ladLineY(i);
      svg += `<line x1="${px + 16}" y1="${y}" x2="${px + 40}" y2="${y}" stroke="var(--sim-accent)" stroke-width="3" stroke-linecap="round"/>`;
      svg += `<text x="${px + 50}" y="${y + 6}" style="fill:var(--sim-label);font:700 18px var(--sim-font)">${this.ladder[i]}</text>`;
    }
    return svg;
  }

  // The hint names the action of this beat. Beat 1 is the division by 1 (the last rung);
  // beat 2 is the strip emptied. Both are the same button; the chip says which. The chip also
  // follows the walk: after a Replay the strip is full again, so it must not still say "Empty
  // the strip".
  hintText() {
    if (this.songs <= 0) return null;
    if (this.songs === 1) return this.stepIndex === 2 ? 'Empty the strip' : 'Remove the last song';
    return 'Press - Remove song';
  }

  // -- Painting ------------------------------------------------------------------------

  paint(st) {
    const g = this._g = this.layout(st);
    const t = g.track;
    const track = `<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" rx="14" ${fill('color-mix(in oklab, var(--sim-stroke) 22%, var(--sim-bg-surface))')}/>`
      + `<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" rx="14" fill="none" stroke="var(--sim-stroke)" stroke-width="1.5" stroke-dasharray="7 7"/>`;
    // The chips are packed against the right end of the strip, so the song that comes off next is
    // always the one the keeper's hand is on: the strip is short of songs, not the shelf of rail.
    const n = this.songs;
    const cw = Math.max(26, (g.stripW - g.stripGap * (START_SONGS - 1)) / START_SONGS);
    const used = n > 0 ? n * cw + (n - 1) * g.stripGap : 0;
    const strip = songStrip(n, {
      x: n > 0 ? g.stripX + g.stripW - used : g.stripX,
      y: g.stripY, w: g.stripW, h: g.stripH, gap: g.stripGap, max: START_SONGS, tone: 1,
    });
    // The person stands behind the shelf, so the shelf hides the legs; the arm comes back on top
    // of the chips, so the hand lies on the song that comes off next. With the strip empty there
    // is no song to hold, so the arm stays at the keeper's side.
    const arm = n > 0 ? personArmSvg(g.person) : '';
    const svg = cardSvg(st) + personBodySvg(g.person) + track + strip.svg + arm
      + this.ladderSvg(g)
      + `<text x="${t.x + 12}" y="${g.stripY + g.stripH / 2 + 5}" style="fill:var(--sim-label-muted);font:700 15px var(--sim-font)">songs</text>`;
    let over = chip('play orders', g.label.x, g.label.y, { tone: 'plain' });
    over += chip('the walk down', g.ladX + g.ladW / 2, g.ladY + 20, { tone: 'plain' });
    const hint = this.hintText();
    if (hint) over += chip(hint, g.hint.x, g.hint.y, { tone: 2, size: 'big', cls: 'sg-hint' });
    over += noteLineHtml([{ text: 'The odometer counts play orders.' }])
      .replace('sl-note-line', 'sl-note-line sg-note')
      .replace('role="note"', `role="note" style="bottom:${g.P ? 16 : 24}px"`);
    return { svg, over, head: chip('Walking down the count', 0, 0, { tone: 'plain', static: true }) };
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
      ladder: this.ladder.join(' | '),
    };
  }
}
