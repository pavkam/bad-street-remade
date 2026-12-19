import { recordedName } from '../adapters/recorded/names.mjs';
// What a baseline (tests/replays/baseline.json) holds of a frame: the session and the live actors in the
// game's own terms (street, restart point, score in points, actor kind, pose name).
import { recordedPicture } from '../adapters/recorded/sprites.mjs';
import assert from 'node:assert/strict';
import { byteOfCompletion } from '../adapters/stage-completion.mjs';
import { ordinalOfTurn } from '../adapters/session-probe.mjs';

/** The state of one frame of play, as plain data. */
export function frameState({ session, playfield: { units, camera } }) {
  const { active } = session;

  return {
    street: active.streetIndex + 1,
    checkpoint: active.checkpoint,
    stage: active.stage,
    clearDelayLeft: active.stage === 'clearing' ? byteOfCompletion(active) : null,
    lives: active.lives,
    score: active.score,
    activePlayer: ordinalOfTurn(session.turn),
    secondsRemaining: session.secondsRemaining,
    worldColumn: camera.worldColumn,
    // Everyone in the street, in the order they came in.
    actors: units.present().flatMap(({ state: actor }) => {
      assert.ok(actor.role, 'a unit in the street without a kind');

      return [
        {
          kind: recordedName(actor.role),
          health: actor.health,
          x: actor.x,
          y: actor.y,
          facing: actor.facing === 0 ? 'right' : 'left',
          onFloorRow: Boolean(actor.onFloorRow),
          pose:
            actor.shownPose === undefined
              ? null
              : (recordedPicture(actor.shownPose.image) ?? 'blank'),
        },
      ];
    }),
  };
}
