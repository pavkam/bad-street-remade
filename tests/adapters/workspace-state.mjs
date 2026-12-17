// The session state the owners' resets used to set, read as flat data: the input device and held
// buttons, the demo's moves, the player's jump momentum, the opponent panel, the camera's place and
// request, the renderer's colours and hit response, the stage's gate, and the actors alive.
import './recorded/prop-doubled-lines.mjs';
import { maskOf } from './buttons.mjs';
import { lastHeightPhase } from './recorded/last-height-phase.mjs';
import { recordedJumpMomentum } from './recorded/jump-momentum.mjs';
import { firstBandOf, recordedFirstBand } from './recorded/first-band.mjs';
import { ownerRecords } from '../pins/asset-allocation/owner-cells.mjs';

import { recordedDevice } from './recorded/recorded-menu.mjs';
import { colourOf, SCREEN_COLOURS } from '../../dist/rendering/drawing.js';
import { recordedNumber } from './recorded/game-colours.mjs';

const SKIPPED = new Set([
  'game',
  'view',
  'parts',
  'street',
  'instances',
  // The column the camera last composed the picture at; the recording kept it on the renderer.
  'pictureColumn',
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

  for (const [key, inner] of Object.entries(value)) {
    if (!SKIPPED.has(key)) {
      flatten(inner, `${path}.${key}`, out, depth + 1);
    }
  }
}

export function workspaceStateOf(game) {
  const out = {};

  // The fixtures kept the buttons held and the ones the last poll found; the game only reads the first.
  out['input.heldButtons'] = maskOf(game.keyboard.heldButtons());
  out['input.controls'] = maskOf(game.keyboard.heldButtons());
  out['input.inputDevice'] = recordedDevice(game);
  // The demo's player is its own object now; the fixtures kept its gesture with the input.
  const { pollsLeft: demoPollsRemaining, held: heldDemoButtons } = game.demoPlayer;

  flatten({ demoPollsRemaining }, 'input', out, 0);
  out['input.heldDemoButtons'] = maskOf(heldDemoButtons);
  // The values that actors of one kind share were recorded under the name of the kind they belong to.
  const { shared } = game.cast;

  out['cast.gorilla.armsKeepSwinging'] = shared.armsKeepSwinging;
  out['cast.granny.throwChancePercent'] = shared.throwChancePercent;
  out['cast.effect.facingSnapshot'] = shared.facingSnapshot;
  out['cast.effect.recovery.x'] = shared.recovery.x;
  out['cast.effect.recovery.ticksRemaining'] = shared.recovery.ticksRemaining;
  // The jump momentum is a field of the player actor now; the fixtures kept it among the shared values.
  out['cast.player.jumpMomentum'] = recordedJumpMomentum(game.slots);
  // The vertical phase is a local of the thrown piece now; the fixtures kept the last one chosen.
  out['cast.effect.verticalPhase'] = lastHeightPhase(game.cast.shared);
  // Of the panel only its two countdowns and the followed actor were recorded, not what it shows.
  const { warningCountdown } = game.hud.clock;
  const { opponentCountdown } = game.hud.gauges;

  flatten({ warningCountdown, opponentCountdown }, 'hud', out, 0);
  out['hud.opponentSlot'] = game.hud.gauges.opponent?.index ?? null;
  // The recordings kept the actor the panel was drawn for; a fresh game's was the first slot.
  out['hud.previousOpponentSlot'] = game.hud.gauges.opponent?.index ?? null;
  flatten(game.camera, 'camera', out, 0);
  // The fixtures named the follow speed after the units it asked for.
  out['camera.requestedUnitsPerUpdate'] = out['camera.follow'];
  delete out['camera.follow'];
  // The shake is the camera's offset now; the recordings held the shake request on the renderer.
  delete out['camera.shakeRows'];
  // The recordings kept the requested shake and the colour behind a screen on the renderer.
  out['renderer.backgroundColor'] = recordedNumber(colourOf(SCREEN_COLOURS.ground));
  flatten(game.response, 'renderer.response', out, 1);

  // The fixtures recorded the first band's x as a byte and a page flag.
  const { firstBandX, firstBandPastPage } = recordedFirstBand(firstBandOf(game).worldX);

  out['renderer.firstBandY'] = firstBandOf(game).y;
  out['renderer.propDoubledLines'] = game.slots.propDoubledLines;
  out['renderer.firstBandX'] = firstBandX;
  out['renderer.firstBandPastPage'] = firstBandPastPage;

  // The fixtures recorded the edge mask as eight owner records; the adapter plays them.
  for (const [index, record] of ownerRecords(game).entries()) {
    out[`renderer.ownerCells.${String(index)}.savedOwner`] = record.savedOwner ?? null;
    out[`renderer.ownerCells.${String(index)}.owner`] = record.owner ?? null;
    out[`renderer.ownerCells.${String(index)}.tile`] = record.tile;
  }

  const { unavailableSpawn, scrollGate, finished } = game.stage.encounter;

  flatten({ unavailableSpawn, scrollGate, finished }, 'stage', out, 0);
  // The opponent panel is derived from the previous slot (a getter), so the flatten does not see it.
  out['hud.opponentPanel'] = game.hud.gauges.opponent === undefined ? 'blank' : 'framed';
  out.actors = [0, 1, 2, 3, 4].map((slot) => game.actors.get(slot) !== undefined);

  return out;
}
