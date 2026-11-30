/**
 * PlaylistPickerScene - courses/sets L07 blk-l07-s08: the closing hook. The music app of L08, with the
 * same three songs, opens with an empty shelf. The learner builds and saves; the scene never counts the
 * shelf, because how many playlists three songs can make is the question L08 opens with.
 */
import { PlaylistPickerBase } from '../L08/PlaylistPickerBase.js';

export class PlaylistPickerScene extends PlaylistPickerBase {
  static BEAT_STEP_MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'A music app: three song tiles that switch in and out, a playlist written as a set, Save and Clear, and a shelf of saved playlists.';
  static HEADS = ['Tap songs, then Save', 'How many can you make?'];
}
