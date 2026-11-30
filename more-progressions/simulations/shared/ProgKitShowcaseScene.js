/**
 * ProgKitShowcaseScene - the ProgKit sample sheet (1 beat): every part once, at rest. Not used by a lesson.
 * Colours are tokens only. ASCII only.
 */
import { SvgScene } from 'simulations/base/kit/SimSvg.js';
import { PROG_KIT_CSS, mathText, termChips, ratioArc, shiftRows, totalBar, formulaCard, mark, pkButton, REPLAY_ICON } from './ProgKit.js';

const MAP = [[{ idx: 0, dwellMs: null }]];

export class ProgKitShowcaseScene extends SvgScene {
  static WIDTH = 560;
  static HEIGHT = 1000;
  static PORTRAIT_WIDTH = 390;
  static PORTRAIT_HEIGHT = 1000;
  static PAPER = 'graph';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 1: MAP };
  static ARIA_LABEL = 'Sample sheet of the course cast: maths lines, term chips with ratio arcs, two shifted rows, a running-total bar, a formula card.';

  css() { return PROG_KIT_CSS; }

  stageHeight() { return 980; }

  paint(st) {
    const W = st.W, P = st.portrait, k = P ? 0.8 : 1;
    let svg = '', over = '';
    const add = (r) => { svg += r.svg ?? ''; over += r.over ?? ''; };
    add(mathText(W / 2, 40, 'S_n = {a(1 - r^n)}/{1 - r}', { size: 40 * k, parts: true }));
    add(mathText(W / 2, 110, 't_n = ar^(n-1)   3 x 2^7 = 384', { size: 32 * k, parts: true }));
    // A sequence with ratio arcs and tags.
    const s = termChips(['4', '-2', '1', '-1/2'], { x: W / 2, y: 230, size: 36 * k, tags: true, gap: 50 * k });
    add(s);
    for (let i = 0; i < 3; i++) add(ratioArc({ x: s.at(i).cx, y: s.at(i).bottom }, { x: s.at(i + 1).cx, y: s.at(i + 1).bottom }, 'x (-1/2)', { below: true, size: 24 * k }));
    // A series with a hidden term and a hero.
    add(termChips(['6', '-3', '3/2', '...', '?'], { x: W / 2, y: 380, size: 34 * k, joiner: '+', hidden: [4], hero: [0], lit: [0, 1, 2, 4] }));
    // Shift rows.
    add(shiftRows(['1', '2', '4', '8', '16'], ['2', '4', '8', '16', '32'], { x: P ? 4 : 10, y: 470, size: 26 * k, jw: 22 * k, labels: ['S =', '2S ='], labTone: ['total', 'total'], match: [1, 2], cancel: [3, 4], left: [[0, 0], [1, 4]] }));
    // Running total bar.
    add(totalBar(3.5, { x: 30, y: 640, w: W - 170, max: 4, ticks: [0, 2, 4], segments: [2, 1, 0.5], line: 4, lineLabel: 'S = 4' }));
    // Formula card and a tick.
    add(formulaCard(['S_n = na', 'S_4 = 4 x 5 = {total:20}'], { cx: W / 2 - 30, y: 760, w: W - 140, title: 'When r = 1', size: 30 * k }));
    add(mark(W - 50, 820, 'fits', { r: 22 }));
    over += pkButton('replay', REPLAY_ICON, W - 50, 930, { icon: true, aria: 'Replay' });
    over += pkButton('skip', 'Skip', W - 150, 930);
    return { svg, over };
  }
}
