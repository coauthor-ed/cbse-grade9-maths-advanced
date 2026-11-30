/**
 * DecisionSlotsKeypadScene - L01 closing hook (blk-l01-s12). The shared slot row
 * (SlotsKit) relabelled for doors and digits: beat 0 two door slots 5 x 3 = 15;
 * beat 1 four digit slots at 10 giving 10,000; beat 2 the last three slots lock
 * to '?' and the product line answers '?' - the question L02 opens with. The
 * scene never shows the shrinking counts, 5040, or any answer wording.
 * This scene also writes the shared helper simulations/L01/SlotsKit.js.
 */
import { SvgScene, chip, fill } from 'simulations/base/kit/SimSvg.js';
import { characterSvg, CHARACTER_CSS } from 'simulations/base/kit/KeyCharacters.js';
import { SlotsRow, drawProductLine, group } from './SlotsKit.js';

const MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);

const PRESETS = [
  { labels: ['Doors in', 'Doors out'], counts: [5, 3], masked: [] },
  { labels: ['Digit 1', 'Digit 2', 'Digit 3', 'Digit 4'], counts: [10, 10, 10, 10], masked: [] },
  { labels: ['Digit 1', 'Digit 2', 'Digit 3', 'Digit 4'], counts: [10, 10, 10, 10], masked: [false, true, true, true] },
];

const TITLES = ['Doors are slots too', 'Your phone is four slots', 'What if repeats are banned?'];

export class DecisionSlotsKeypadScene extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Slot counter: two door slots of five and three with product fifteen; four digit slots of ten with product ten thousand; then the last three slots lock to question marks and the product line answers with a question mark.';
  static CONTROLS = [1, 2, 3, 4].map((i) => ({ type: 'number', id: `slot${i}`, label: `Slot ${i}`, min: 1, max: 10, step: 1 }));

  /**
   * The picture is a band, not a full page: the row of slots with the reading
   * under it. The stage is cut to that band (the base class's 430/520 leaves a
   * third of the frame empty below the row) so the hero sits in the middle of
   * the picture instead of floating over bare backdrop.
   */
  stageHeight(st) { return st.portrait ? 250 : 208; }

  isControlHidden(id) { return (id === 'slot3' || id === 'slot4') && this.stepIndex === 0; }

  isControlDisabled(id) {
    const i = Number(id.slice(4)) - 1;
    return !!(this.row && this.row.masked[i]);
  }

  getControlValue(id) {
    const i = Number(id.slice(4)) - 1;
    return String(this.row ? this.row.counts[i] : 1);
  }

  enter(step) {
    const p = PRESETS[step] ?? PRESETS[0];
    this.row = new SlotsRow({ labels: p.labels, counts: p.counts, masked: p.masked, min: 1, max: 10 });
    this.arrive();
    this.play(0.001);
  }

  /**
   * The reading lands with the row: when a beat arrives the result drops into
   * place instead of sitting there flat. The live result element is reused from
   * beat to beat, so the animation is retriggered by taking the class off and
   * putting it straight back on.
   */
  arrive() {
    if (!this.root) return;
    this.root.classList.remove('dsk-arrive');
    void this.root.offsetWidth;
    this.root.classList.add('dsk-arrive');
  }

  onControlChange(id, v) {
    if (!this.row || this.isControlHidden(id) || this.isControlDisabled(id)) return;
    const i = Number(id.slice(4)) - 1;
    this.row.setChip(i, Number(v));
    this.repaint();
    this.liveFrame();
  }

  geo(st) {
    // The row sits high in the band (the label chips need room above the boxes)
    // and the reading sits under it, so the band is trimmed to fit both.
    const oy = st.portrait ? 18 : 22;
    return { oy, lineY: this.row.layout(st, oy).lineY };
  }

  /**
   * The sidekick's own styling, plus the landing of the answer. The kit's
   * character library paints flat two-tone creatures from theme tokens only, so
   * the buddy reads the same in the light and the dark theme; it is drawn
   * larger than the library's default 30 px. The result number pops in with
   * the kit's ease-out-back when the beat changes, so the answer lands with
   * the row instead of appearing flat.
   */
  css() {
    return `${CHARACTER_CSS}
.dsk-buddy .ek-av { width: 56px; height: 56px; }
.svs.dsk-arrive .sv-live-over .sv-num:not(.sv-measure) { animation: dsk-pop .5s cubic-bezier(.34, 1.45, .64, 1) both; }
@keyframes dsk-pop { from { opacity: 0; translate: 0 -10px; } to { opacity: 1; translate: 0 0; } }`;
  }

  /**
   * The scene's own drawing under the kit's slot row: a soft contact shadow
   * so the slots stand on something, and a small sidekick in the empty
   * lower-left corner, so the picture has a face and the corner is not bare
   * backdrop. The sidekick is landscape only: in portrait the product line
   * runs across the lower band, exactly where the buddy would stand.
   */
  decor(st, L) {
    const b0 = L.boxes[0], bN = L.boxes[L.boxes.length - 1];
    const x0 = b0.x, x1 = bN.x + bN.w, mid = (x0 + x1) / 2;
    const shadow = `<ellipse cx="${mid.toFixed(1)}" cy="${(L.bottom + 3).toFixed(1)}"`
      + ` rx="${((x1 - x0) / 2 + 18).toFixed(1)}" ry="5" ${fill('var(--sim-bg-deep)', 'opacity:0.18')}/>`;
    const r = this.resGeo(st);
    const mark = `<rect x="${(r.x - 4).toFixed(1)}" y="${(r.y + 9).toFixed(1)}"`
      + ` width="${(r.w + 8).toFixed(1)}" height="5" rx="2.5" ${fill('var(--sim-series-2)', 'opacity:0.85')}/>`;
    if (st.portrait) return shadow + mark;
    const size = 56, mx = 12, my = st.H - size - 6;
    const buddy = `<g class="dsk-buddy" transform="translate(${mx},${my})">${characterSvg('critter', 6, size)}`
      + `<ellipse cx="${size / 2}" cy="${size - 4}" rx="${(size * 0.32).toFixed(1)}" ry="4" ${fill('var(--sim-bg-deep)', 'opacity:0.18')}/></g>`;
    return shadow + mark + buddy;
  }

  /**
   * Where the kit draws the result - the reading the picture emphasises. The
   * kit lays the line out on one line (result 16 px right of the '=') or, on a
   * narrow stage, on two lines ('= result' under the lhs); both placements are
   * mirrored here, so the marker underline sits under the number either way.
   */
  resGeo(st) {
    const l = this.lineGeo(st);
    const g = this.geo(st);
    const resText = this.row.product() === null ? '?' : group(this.row.product());
    const w = this.live.measure(resText, { size: l.size, weight: 800 }).w;
    if (l.twoLine) {
      const eqW = this.live.measure('=', { size: l.size, weight: 800 }).w;
      const gap = Math.round(l.size * 0.8);
      const x0 = l.cx - (eqW + gap + w) / 2;
      return { x: x0 + eqW + gap, y: g.lineY + Math.round(l.size * 1.5), w, text: resText };
    }
    return { x: l.cx + 16, y: g.lineY, w, text: resText };
  }

  paint(st) {
    const g = this.geo(st);
    const L = this.row.layout(st, g.oy);
    return {
      svg: this.decor(st, L) + this.row.svg(st, g.oy),
      over: this.row.over(st, g.oy),
      head: chip(TITLES[this.stepIndex] ?? '', 0, 0, { tone: 'plain', size: 'big', static: true }),
    };
  }

  /**
   * Product-line geometry. The kit draws lhs, '=' and the result on one line
   * (lhs right-aligned, result left-aligned, 16 px either side of the '='), so
   * the whole expression is one block: it is measured and centred as that
   * block, not centred on the '=' alone. When the widest possible block (four
   * tens and the result 10,000) does not fit the stage - a narrow portrait
   * stage - the kit lays it out on two lines, lhs above and '= result' below,
   * rather than scaling the text down. The decision is the same on every beat
   * so the line does not change shape from beat to beat.
   */
  lineGeo(st) {
    const row = this.row;
    const size = st.portrait ? 28 : 32;
    const w = (s) => this.live.measure(s, { size, weight: 800 }).w;
    const resText = row.product() === null ? '?' : group(row.product());
    const widest = w('10 × 10 × 10 × 10') + 32 + w('10,000');
    if (widest > st.W - 24) return { size, cx: st.W / 2, twoLine: true };
    const lhsW = w(row.lhsText());
    const resW = w(resText);
    return { size, cx: st.W / 2 + (lhsW - resW) / 2, twoLine: false };
  }

  animate(st) {
    const g = this.geo(st);
    const l = this.lineGeo(st);
    drawProductLine(this.live, this.row, l.cx, g.lineY, { key: 'p', size: l.size, twoLine: l.twoLine });
  }

  testState() {
    return {
      stage: this.stepIndex,
      values: [...this.row.counts],
      masked: [...this.row.masked],
      product: this.row.product(),
      text: this.row.text(),
    };
  }
}
