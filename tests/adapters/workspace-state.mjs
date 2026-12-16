// The session state the owners' resets used to set, read as flat data: the input device and held
// buttons, the demo's moves, the player's jump momentum, the opponent panel, the camera's place and
// request, the renderer's colours and hit response, the stage's gate, and the actors alive.
import { maskOf } from './buttons.mjs';

const SKIPPED = new Set([
  'game',
  'view',
  'parts',
  'street',
  'instances',
  // What the whole-frame composition keeps between frames; the recording predates it
  // (renderer-initial-state.test.mjs checks the starting values).
  'heldCells',
  'spriteMemory',
  'playerOrigin',
  'streetScrolled',
  // What the status panel shows of the clock, kept as values (the recording read the tile planes).
  'hudShown',
  // The HUD holds the tracked actors themselves; the recording numbers them by slot.
  'opponent',
  'previousOpponent',
  'invalidated',
]);

/** The renderer state that no longer exists: the composition's views, repaint rectangles, cache source and clip, and the profile of the two looks. */
export const GONE_RENDERER_STATE =
  /^renderer\.(entityViews|pendingBounds|flushBounds|backgroundSource|clip|copy|profile$)/;

/** A recorded workspace without the renderer state that no longer exists. */
export function withoutGoneState(record) {
  return Object.fromEntries(
    Object.entries(record).filter(([key]) => !GONE_RENDERER_STATE.test(key)),
  );
}

/** Own numbers, strings, booleans and plain objects of a value, under their paths; no arrays of tiles. */
function flatten(value, path, out, depth) {
  if (value === null || value === undefined || typeof value !== 'object') {
    if (typeof value !== 'function') {
      out[path] = value ?? null;
    }

    return;
  }

  if (ArrayBuffer.isView(value) || depth > 3) {
    return;
  }

  if (typeof value.attack === 'boolean' && typeof value.with === 'function') {
    out[path] = maskOf(value);

    return;
  }

  for (const [key, inner] of Object.entries(value)) {
    if (!SKIPPED.has(key)) {
      flatten(inner, `${path}.${key}`, out, depth + 1);
    }
  }
}

export function workspaceStateOf(game) {
  const out = {};

  flatten(game.input, 'input', out, 0);
  flatten(game.cast.sharedByKind, 'cast', out, 0);
  flatten(game.hud, 'hud', out, 0);
  out['hud.opponentSlot'] = game.hud.opponent?.slot ?? null;
  out['hud.previousOpponentSlot'] = game.hud.previousOpponent?.slot ?? null;
  flatten(game.camera, 'camera', out, 0);
  flatten(game.renderer, 'renderer', out, 0);
  flatten(game.stage.encounter, 'stage', out, 0);
  // The opponent panel is derived from the previous slot (a getter), so the flatten does not see it.
  out['hud.opponentPanel'] = game.hud.opponentPanel;
  out.actors = [0, 1, 2, 3, 4].map((slot) => game.actors.get(slot) !== undefined);

  return out;
}
