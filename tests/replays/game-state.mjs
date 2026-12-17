// What a baseline (tests/replays/baseline.json) holds of a frame: the session and the live actors in the
// game's own terms (street, restart point, score in points, actor kind, pose name).
import assert from 'node:assert/strict';

/** The state of one frame of play, as plain data. */
export function frameState({ session, slots, camera }) {
  const { active } = session;

  return {
    street: active.streetId,
    checkpoint: active.checkpoint,
    stage: active.stage,
    clearDelayLeft: active.stage === 'clearing' ? active.clearDelayLeft : null,
    lives: active.lives,
    score: active.score,
    activePlayer: session.activePlayerOrdinal,
    secondsRemaining: session.secondsRemaining,
    worldColumn: camera.worldColumn,
    actors: slots.items.flatMap((actor, slot) => {
      if (actor.role === undefined) {
        return [];
      }

      assert.ok(actor.role, `a live actor without a kind in slot ${slot}`);

      return [
        {
          slot,
          kind: actor.role,
          health: actor.health,
          x: actor.x,
          y: actor.y,
          facing: actor.facing === 0 ? 'right' : 'left',
          onFloorRow: Boolean(actor.onFloorRow),
          pose: actor.shownPose === undefined ? null : (actor.shownPose.image ?? 'blank'),
        },
      ];
    }),
  };
}
