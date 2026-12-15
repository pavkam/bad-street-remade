// The random draws the original makes while it interprets a street's scenery stream, restored for
// the tests that compare random sequences with the recorded tapes and the original.
//
// The browser game takes no part: it draws nothing for scenery. The original consumes four draws of
// bound 100 (a group) at every check of the scenery while a hit is on screen, and more groups at the
// first check of a new column. The draws sit at one place: inside `BackgroundWorld.holdAtStreetEnd`,
// before the end-gate rule, which runs once per stage update (and once per prefill step). A runner
// that compares random sequences calls `withSceneryDraws(game.components)` (or the components
// themselves) right after building the game: the game's own `enterStreet` and `holdAtStreetEnd` are
// wrapped on that one instance, so the draws are made on the game's random source at the same moment,
// then the game's own method runs. A runner that forgets shows at once: the recorded bound sequence
// no longer matches.
import { STREET_CUES } from './dos-street-cues.mjs';
import { trackHitResponse } from './dos-hit-response.mjs';

const GROUP_DRAWS = 4;
const DRAW_BOUND = 100;
const NO_CUES = { extraHitGroupsOnEntry: 0, extraHitGroupsByColumn: {} };

/** Restore the scenery draws on one game's components; returns them. */
export function withSceneryDraws(components) {
  const { background, camera, session, randomInteger } = components;
  const hit = trackHitResponse(components);

  if (background.sceneryDrawsRestored) {
    return components;
  }

  const enterStreet = background.enterStreet.bind(background);
  const holdAtStreetEnd = background.holdAtStreetEnd.bind(background);
  let cues;
  let lastChecked;

  background.enterStreet = (scenery) => {
    const column = enterStreet(scenery);

    const rows = STREET_CUES[scenery.panorama];

    // A new picture draws only the base group; a shipped one must have its row.
    cues = rows === undefined ? NO_CUES : rows[session.active.checkpoint];

    if (cues === undefined) {
      throw new RangeError(
        `No scenery checks for checkpoint ${String(session.active.checkpoint)} of '${scenery.panorama}'`,
      );
    }

    lastChecked = undefined;

    return column;
  };

  background.holdAtStreetEnd = () => {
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

  background.sceneryDrawsRestored = true;

  return components;
}
