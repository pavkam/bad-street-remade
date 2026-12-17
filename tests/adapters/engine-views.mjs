// Reads of engine state that no part of the game reads, for tests: the street the stage director is
// playing, an actor's script, the keyboard's queued keys and a panorama's visible pixel.
import { recordedNumber } from './recorded/game-colours.mjs';

/** The encounter playing the current street, or null between streets. */
export const activeEncounter = (stage) => stage.running;

/** The keys the keyboard has queued and nothing has taken yet. */
export const pendingKeys = (keyboard) => keyboard.queued.length;

/** Whether the actor has a script running. */
export const isRunning = (actor) => actor.script.running;

/** The frames the actor's running script has presented. */
export const framesPresented = (actor) => actor.script.framesPresented;

/** The colour at a pixel of a panorama, x from the left and y from the top of the art. */
export function colourAt(panorama, x, y) {
  const { opening, patch, width } = panorama;
  const inPatch =
    patch !== undefined &&
    x >= patch.x &&
    x < patch.x + patch.width &&
    y >= patch.y &&
    y < patch.y + patch.height;
  const ink = inPatch
    ? patch.pixels[(y - patch.y) * patch.width + x - patch.x]
    : opening[y * width + x];

  if (ink === undefined) {
    throw new RangeError(`Pixel (${String(x)}, ${String(y)}) is outside the panorama`);
  }

  return ink;
}

/** The recorded number of the colour at a pixel of a panorama (see `colourAt`). */
export function pixelAt(panorama, x, y) {
  return recordedNumber(colourAt(panorama, x, y));
}

/** Puts an encounter's scroll gate at `gate`, as the street's script, the camera or the end of the street does. */
export function setScrollGate(state, gate) {
  if (gate === 'background-held') {
    state.holdAtEnd();
  } else if (gate === 'encounter-paused') {
    state.pauseScrolling();
  } else {
    state.resumeScrolling();
  }
}
