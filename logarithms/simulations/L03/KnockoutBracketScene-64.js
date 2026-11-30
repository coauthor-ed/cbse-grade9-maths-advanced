/**
 * KnockoutBracketScene-64 - L03 s02 predict setup (no beats): next year's knockout with 64 teams, UNPLAYED.
 * The same mirrored bracket as KnockoutBracketScene (drawing imported from it): 32 blank badges on each edge,
 * the trophy waiting in the middle. No play button, no day counter and no number of days anywhere: the learner
 * predicts the days. Taps do nothing. Landscape: leaves along the top and bottom edges (a wide, short frame for
 * the predict host); portrait: leaves down the left and right edges. Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { koGeometry, koBracketSvg } from './KnockoutBracketScene.js';

const TEAMS = 64;
const MAP = [[{ idx: 0, dwellMs: null }]];

const CSS = `
.kb64-tag { position: absolute; transform: translate(-50%, -50%); padding: 3px 14px; border-radius: 999px; white-space: nowrap;
  background: color-mix(in oklab, var(--sim-label) 8%, var(--sim-bg-surface)); border: 2px solid color-mix(in oklab, var(--sim-label) 22%, transparent);
  font: 700 22px var(--sim-font); color: var(--sim-label); }
.kb64-tag b { font-family: var(--sim-font-display, var(--sim-font)); font-weight: 700; }
`;

export class KnockoutBracketScene64 extends SvgScene {
  static BEAT_STEP_MAP = MAP;
  static WIDTH = 900;
  static HEIGHT = 300;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 520;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'A knockout bracket for 64 teams, not played yet: 32 blank team badges on each side, with a trophy in the middle. '
    + 'Each round would move the upper badge of every pair one row in towards the trophy.';

  css() { return CSS; }

  stageHeight(st) { return st.portrait ? 520 : 300; }

  testState() { return { stage: this.stepIndex, day: 0, total: TEAMS, played: false }; }

  paint(st) {
    const P = st.portrait;
    const box = P ? { x: 10, y: 52, w: st.W - 20, h: st.H - 60 } : { x: 14, y: 12, w: st.W - 28, h: st.H - 24 };
    const G = koGeometry(box, TEAMS, P ? 'h' : 'v');
    const svg = koBracketSvg(G, TEAMS, 0);
    const over = P
      ? `<span class="kb64-tag" style="left:${st.W / 2}px;top:26px"><b>64</b> teams</span>`
      : `<span class="kb64-tag" style="left:${(G.cx - 150).toFixed(1)}px;top:${G.cy.toFixed(1)}px"><b>64</b> teams</span>`
        + `<span class="kb64-tag" style="left:${(G.cx + 160).toFixed(1)}px;top:${G.cy.toFixed(1)}px">one round a day</span>`;
    return { svg, over };
  }
}
