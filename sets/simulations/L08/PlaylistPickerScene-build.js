/**
 * PlaylistPickerScene-build - blk-l08-s01, "Save It and It Goes on the Shelf" (courses/sets, L08).
 *   b0 the app, shelf empty. The learner saves Monsoon and Ember.
 *   b1 that tile is on the shelf. The same two songs in the other order are refused and the tile lights:
 *      this is the find.
 *   b2 the learner fills the shelf. The shelf counts, and when all 8 are saved no new playlist is left.
 */
import { PlaylistPickerBase, sameSet } from './PlaylistPickerBase.js';
import { burst } from 'simulations/base/kit/SimLookDom.js';

const FIRST = ['m', 'e'];

export class PlaylistPickerSceneBuild extends PlaylistPickerBase {
  static BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'A music app: three song tiles that switch in and out, a playlist written as a set, Save and Clear, and a shelf of saved playlists.';
  static HEADS = ['Monsoon and Ember, then Save', 'Now Ember first, then Monsoon', 'Save more, and count'];
  static SHOW_COUNT = true;

  /** State from the beat: b1 and b2 need the first tile, however the learner arrived. */
  seed(step) {
    const p = this._pp;
    if (step === 0) { p.on = []; p.tiles = []; this._orderFound = false; this._allFound = false; return; }
    if (!p.tiles.some((t) => sameSet(t, FIRST))) p.tiles.unshift([...FIRST]);
    p.on = [];
  }

  headText() {
    if (this._pp.tiles.length >= 8) return 'No new playlist left';
    return super.headText();
  }

  onRefused(sameOrder, at) {
    if ((this.stepIndex ?? 0) === 1 && !sameOrder && !this._orderFound) {
      this._orderFound = true;
      burst(this.root, 0, this.tileEl(at));
    }
  }

  onSaved() {
    if (this._pp.tiles.length >= 8 && !this._allFound) {
      this._allFound = true;
      burst(this.root, 0, this.tileEl(7));
    }
  }
}
