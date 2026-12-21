import assert from 'node:assert/strict';
import test from 'node:test';
import { grannyProjectile, grannyTurn } from '../dist/sounds/index.js';
import { simulationSteps } from '../dist/timing.js';
import { purseProgress } from '../dist/units/enemies/granny.js';
import { fromRight, street } from '../dist/streets/engine/index.js';
import { SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';
import { granny } from '../dist/units/enemies/granny.js';
import { grannyPurse } from '../dist/units/projectiles/granny-purse.js';
import { startStreet } from './adapters/play-stage.mjs';

// The sound of the granny spinning her purse is heard again as soon as her thrown purse has landed.
// While it flies, its whistle has the higher priority, as it always had.

test('a spin after a landed purse is heard, and the whistle of a thrown purse ends on the player', () => {
  const alley = street({
    units: [granny],
    timeLimitSeconds: 120,
    enemyReach: 64,
    fastMomentum: false,
    attacks: SHIPPED_STREETS[0].attacks,
    panorama: SHIPPED_STREETS[0].panorama,
    marks: [{ id: 'end', percent: 90 }],
    checkpoints: [
      {
        *play(scene) {
          yield* scene.spawn(granny, 'Granny', fromRight);
          yield scene.waitPast('end');
        },
      },
    ],
  });
  let seed = 1;
  // A fixed sequence, so that her throws and the show-off roll fall the same way every run.
  const random = (below) => (seed = (seed * 48271) % 2147483647) % below;
  const stage = startStreet({ streets: [alley], streetIndex: 0, random });
  const { game } = stage;
  const { play, stop } = game.audio;
  const spins = [];
  let throws = 0;
  let ended = 0;

  game.audio.play = (sound, ...rest) => {
    play(sound, ...rest);
    throws += sound === grannyProjectile ? 1 : 0;

    if (sound === grannyTurn) {
      const aloft = game.playfield.units
        .present()
        .some((unit) => unit.state.role === grannyPurse.name);

      spins.push({ heard: game.audio.playing === grannyTurn, aloft });
    }
  };

  game.audio.stop = (sound) => {
    ended += sound === grannyProjectile && game.audio.playing === sound ? 1 : 0;
    stop(sound);
  };

  // She patrols again after a throw: keep her eager and on the street long enough for several.
  for (let count = 0; count < simulationSteps(60000) && throws < 3; count++) {
    game.session.active.unitProgress(purseProgress).progress = 27;
    stage.update();
    game.audio.tick();
  }

  const landed = spins.filter(({ aloft }) => !aloft);

  assert.ok(throws >= 2, 'the granny throws twice');
  assert.ok(ended >= 1, 'a purse that hits takes its whistle with it');
  assert.ok(landed.length > 3);
  assert.ok(
    landed.every(({ heard }) => heard),
    'once the purse has landed, no spin is turned away',
  );
});
