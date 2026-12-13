import assert from 'node:assert/strict';
import { BrowserGame } from '../../dist/game.js';
import { EntityKind } from '../../dist/game/entities/kinds.js';

const actorNames = new Map(Object.entries(EntityKind).map(([name, id]) => [id, name]));

export function gameObservation({ session, entities, background }) {
  const { active } = session;
  const scorePoints = active.score.reduceRight(
    (score, pair) => score * 100 + (pair >>> 4) * 10 + (pair & 15),
    0,
  );

  return {
    level: active.variant,
    checkpoint: active.difficulty,
    lives: active.lives,
    clearFramesRemaining: active.completionCountdown < 128 ? active.completionCountdown : null,
    activePlayer: session.activePlayerOrdinal,
    scorePoints,
    timeSeconds: session.timeDigits.reduce((total, digit) => total * 10 + digit, 0),
    worldColumn: background.worldColumn,
    actors: entities.items.flatMap((actor, slot) => {
      if (actor.role === 255) {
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
          heightOffset: actor.animationFrame,
          spriteFrame: actor.renderedFrame === 255 ? null : actor.renderedFrame,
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
