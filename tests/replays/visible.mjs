import { recordedFrame } from '../adapters/recorded/recorded-poses.mjs';
import { byteOfCompletion } from '../adapters/stage-completion.mjs';
import assert from 'node:assert/strict';
import { recordedHeightFrame } from '../adapters/recorded/recorded-height.mjs';
import { scoreOf } from '../adapters/session-probe.mjs';
import { BrowserGame } from '../../dist/game.js';
import { EntityKind } from '../../dist/game/entities/kinds.js';

const actorNames = new Map(Object.entries(EntityKind).map(([name, id]) => [id, name]));

export function gameObservation({ session, entities, camera }) {
  const { active } = session;
  const scorePoints = Number(scoreOf(active).toString(16));

  return {
    level: active.streetId,
    checkpoint: active.checkpoint,
    lives: active.lives,
    clearFramesRemaining:
      byteOfCompletion(active.completion) < 128 ? byteOfCompletion(active.completion) : null,
    activePlayer: session.activePlayerOrdinal,
    scorePoints,
    timeSeconds: session.clock.secondsRemaining,
    worldColumn: camera.worldColumn,
    actors: entities.items.flatMap((actor, slot) => {
      if (actor.role === undefined) {
        return [];
      }

      const kind = actorNames.get(actor.role);

      assert.ok(kind, `unknown live actor role ${actor.role}`);

      return [
        {
          slot,
          kind,
          health: actor.health,
          sceneX: actor.x,
          sceneY: actor.y,
          facing: actor.facing === 0 ? 'right' : 'left',
          heightOffset: recordedHeightFrame(actor),
          spriteFrame: actor.shownPose === undefined ? null : recordedFrame(actor.shownPose),
        },
      ];
    }),
  };
}

// Use the shipped presenter. Node supplies the DOM endpoints and receives the
// same ImageData as Canvas2D; it never interprets the video layout or palette.
export function replayCanvas(onFrame) {
  globalThis.window ??= new EventTarget();
  globalThis.ImageData ??= class {
    constructor(data, width, height) {
      Object.assign(this, { data, width, height });
    }
  };
  const canvas = new EventTarget();
  const context = {
    putImageData(image, x, y) {
      assert.deepEqual([x, y, image.width, image.height], [0, 0, canvas.width, canvas.height]);
      onFrame(image);
    },
  };

  canvas.getContext = () => context;

  return new BrowserGame({ canvas, start: new EventTarget() });
}
