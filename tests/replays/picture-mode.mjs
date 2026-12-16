import { PROFILES } from '../graphics.mjs';
import { replayCanvas } from './visible.mjs';

// Whether a replay composes the pictures it presents. The rules check does not (what decides the game
// is its state, random requests, clock and sound); the picture comparison does, and is
// `npm run check:pictures` (tools/check-pictures.mjs), which sets BADSTR_PICTURES=1 for every test
// file that imports this module.
export const PICTURES = process.env.BADSTR_PICTURES === '1';

/**
 * The one graphics profile every replay plays (#1151: the game has one look). Replays still pass it to
 * the game's constructors until the profile parameter leaves their signatures.
 */
export const PICTURE_PROFILES = PROFILES;
export { PROFILES };

/**
 * What a replay shows its pictures on: the shipped presenter when `pictures`, otherwise nothing, so no
 * pixel is composed. `bytes` is the last picture as RGBA, or undefined when none is composed.
 */
export function replayDisplay(pictures = PICTURES) {
  let image;
  const browser = pictures
    ? replayCanvas((shown) => {
        image = shown;
      })
    : undefined;

  return {
    present(video, mode) {
      browser?.present(video, mode);
    },
    get image() {
      return image;
    },
    get bytes() {
      return image ? new Uint8Array(image.data) : undefined;
    },
    async dispose() {
      await browser?.dispose();
    },
  };
}

/** A record's interval without its picture digest: 'render picture state' as 'render state'. */
function withoutPicture(interval) {
  if (typeof interval === 'string') {
    const [render, , state] = interval.split(' ');

    return `${render} ${state}`;
  }

  const { pictures, ...rest } = interval;

  return pictures === undefined ? interval : rest;
}

/**
 * The part of a record the rules check compares: the intervals without their picture digests. (The
 * holds, the screens that stay, are told apart by their pictures, so they are the comparison's.)
 */
export function rulesOf(record) {
  return {
    renders: record.renders,
    intervals: record.intervals.map(withoutPicture),
  };
}

/** What a test compares of a record: all of it with pictures, otherwise what the rules check holds. */
export function compared({ renders, intervals, holds }) {
  return PICTURES ? { renders, intervals, holds } : rulesOf({ renders, intervals });
}
