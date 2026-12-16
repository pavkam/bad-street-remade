// The session state the owners' resets used to set, read as flat data: the input device and held
// buttons, the demo's moves, the player's jump momentum, the opponent panel, the camera's place and
// request, the renderer's colours and hit response, the stage's gate, and the actors alive.
import './recorded/prop-doubled-lines.mjs';
import { maskOf } from './buttons.mjs';
import { lastHeightPhase } from './recorded/last-height-phase.mjs';
import { recordedJumpMomentum } from './recorded/jump-momentum.mjs';
import { recordedFirstBand } from './recorded/first-band.mjs';
import { ownerRecords } from '../pins/asset-allocation/owner-cells.mjs';

const SKIPPED = new Set([
  'game',
  'view',
  'parts',
  'street',
  'instances',
  // What the whole-frame composition keeps between frames; the recording predates it
  // (renderer-initial-state.test.mjs checks the starting values).
  'spriteMemory',
  'playerOrigin',
  'streetScrolled',
  // The column the camera last composed the picture at; the recording kept it on the renderer.
  'pictureColumn',
  // What the status panel shows of the clock, kept as values (the recording read the tile planes).
  'hudShown',
  // The HUD holds the tracked actors themselves; the recording numbers them by slot.
  'opponent',
  // The leader's initials the HUD keeps (the recordings held them in the labels, which are not part of this state).
  'leaderName',
]);

/** The renderer state that no longer exists: the composition's views, repaint rectangles, cache source and clip, and the profile of the two looks. */
export const GONE_RENDERER_STATE =
  /^renderer\.(entityViews|pendingBounds|flushBounds|backgroundSource|clip|copy|profile$|foregroundColor|palette|tileColorModes|cursor\.|framePulse$)/;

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
  // The values that actors of one kind share were recorded under the name of the kind they belong to.
  const { shared } = game.cast;

  out['cast.gorilla.armsKeepSwinging'] = shared.armsKeepSwinging;
  out['cast.granny.throwChancePercent'] = shared.throwChancePercent;
  out['cast.effect.facingSnapshot'] = shared.facingSnapshot;
  out['cast.effect.recovery.x'] = shared.recovery.x;
  out['cast.effect.recovery.ticksRemaining'] = shared.recovery.ticksRemaining;
  // The jump momentum is a field of the player actor now; the fixtures kept it among the shared values.
  out['cast.player.jumpMomentum'] = recordedJumpMomentum(game.entities);
  // The vertical phase is a local of the thrown piece now; the fixtures kept the last one chosen.
  out['cast.effect.verticalPhase'] = lastHeightPhase(game.cast.shared);
  flatten(game.hud, 'hud', out, 0);
  out['hud.opponentSlot'] = game.hud.opponent?.slot ?? null;
  // The recordings kept the actor the panel was drawn for; a fresh game's was the first slot.
  out['hud.previousOpponentSlot'] = game.hud.opponent?.slot ?? null;
  flatten(game.camera, 'camera', out, 0);
  // The fixtures named the follow speed after the units it asked for.
  out['camera.requestedUnitsPerUpdate'] = out['camera.follow'];
  delete out['camera.follow'];
  flatten(game.renderer, 'renderer', out, 0);

  // The fixtures recorded the first band's x as a byte and a page flag.
  const { firstBandX, firstBandPastPage } = recordedFirstBand(game.renderer.firstBandWorldX);

  delete out['renderer.firstBandWorldX'];
  out['renderer.firstBandY'] = game.renderer.firstBandY ?? 0;
  out['renderer.propDoubledLines'] = game.renderer.propDoubledLines;
  out['renderer.firstBandX'] = firstBandX;
  out['renderer.firstBandPastPage'] = firstBandPastPage;

  // The fixtures recorded the edge mask as eight owner records; the adapter plays them.
  for (const key of Object.keys(out)) {
    // The text the screen shows is a record the recordings predate (they held its cells).
    if (key.startsWith('renderer.edgeMask.') || key.startsWith('renderer.shownText')) {
      delete out[key];
    }
  }

  for (const [index, record] of ownerRecords(game).entries()) {
    out[`renderer.ownerCells.${String(index)}.savedOwner`] = record.savedOwner ?? null;
    out[`renderer.ownerCells.${String(index)}.owner`] = record.owner ?? null;
    out[`renderer.ownerCells.${String(index)}.tile`] = record.tile;
  }

  const { unavailableSpawn, scrollGate, finished } = game.stage.encounter;

  flatten({ unavailableSpawn, scrollGate, finished }, 'stage', out, 0);
  // The opponent panel is derived from the previous slot (a getter), so the flatten does not see it.
  out['hud.opponentPanel'] = game.hud.opponent === undefined ? 'blank' : 'framed';
  out.actors = [0, 1, 2, 3, 4].map((slot) => game.actors.get(slot) !== undefined);

  return out;
}
