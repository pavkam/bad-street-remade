// The random draws the original makes while it interprets a street's scenery stream, restored for
// the tests that compare random sequences with the recorded tapes and the original.
//
// The browser game takes no part: it draws nothing for scenery. The original consumes four draws of
// bound 100 (a group) at every check of the scenery while a hit is on screen, and more groups at the
// first check of a new column. The draws sit at one place: inside `StageDirector.holdAtStreetEnd`,
// before the end-gate rule, which runs once per stage update (and once per prefill step). A runner
// that compares random sequences calls `withSceneryDraws(game)` (or the components
// themselves) right after building the game: the game's own `enterStreet` and `holdAtStreetEnd` are
// wrapped on that one instance, so the draws are made on the game's random source at the same moment,
// then the game's own method runs. A runner that forgets shows at once: the recorded bound sequence
// no longer matches.
import { originalPictureOf } from '../original-artwork.mjs';
import { STREET_CUES } from './dos-street-cues.mjs';
import { trackHitResponse } from './dos-hit-response.mjs';

const GROUP_DRAWS = 4;
const DRAW_BOUND = 100;
const NO_CUES = { extraHitGroupsOnEntry: 0, extraHitGroupsByColumn: {} };

/** Restore the scenery draws on one game's components; returns them. */
export function withSceneryDraws(components) {
  const { stage, camera, randomInteger } = components;
  const hit = trackHitResponse(components);

  if (stage.sceneryDrawsRestored) {
    return components;
  }

  const enterStreet = stage.enterStreet.bind(stage);
  const holdAtStreetEnd = stage.holdAtStreetEnd.bind(stage);
  let cues;
  let lastChecked;

  stage.enterStreet = (scenery) => {
    const column = enterStreet(scenery);

    // Streets 6 to 10 show the dusk repaint of the picture whose draws the original recorded.
    const rows = STREET_CUES[originalPictureOf(scenery.panorama.name)];

    // A new picture draws only the base group; a shipped one must have its row.
    cues = rows === undefined ? NO_CUES : rows[components.session.active.checkpoint];

    if (cues === undefined) {
      throw new RangeError(
        `No scenery checks for checkpoint ${String(components.session.active.checkpoint)} of '${scenery.panorama.name}'`,
      );
    }

    lastChecked = undefined;

    return column;
  };

  stage.holdAtStreetEnd = () => {
    if (cues) {
      const column = camera.worldColumn;

      if (hit.pending) {
        // Even a repeated stop or an end hold samples once; more only on the first check of a
        // column, including the entry itself.
        let groups = 1;

        if (lastChecked === undefined) {
          groups += cues.extraHitGroupsOnEntry;
        } else if (column !== lastChecked) {
          groups += cues.extraHitGroupsByColumn[column] ?? 0;
        }

        for (let i = 0; i < groups * GROUP_DRAWS; i++) {
          randomInteger(DRAW_BOUND);
        }
      }

      lastChecked = column;
    }

    holdAtStreetEnd();
  };

  stage.sceneryDrawsRestored = true;

  return components;
}
