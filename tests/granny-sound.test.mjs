import assert from 'node:assert/strict';
import test from 'node:test';
import { grannyProjectile, grannyTurn } from '../dist/sounds/index.js';
import { simulationSteps } from '../dist/timing.js';
import { granny, purseProgress } from '../dist/units/enemies/granny.js';
import { fromRight, street } from '../dist/streets/engine/index.js';
import { SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';
import { grannyPurse } from '../dist/units/projectiles/granny-purse.js';
import { startStreet } from './adapters/play-stage.mjs';
import { poseName } from './adapters/unit-record.mjs';

// Every turn of the granny's purse is heard, and the whistle of a thrown purse plays to its end.

const alley = () =>
  street({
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

test('a spin after a landed purse is heard, and nothing cuts the whistle of a thrown one', () => {
  let seed = 1;
  // A fixed sequence, so that her throws and the show-off roll fall the same way every run.
  const random = (below) => (seed = (seed * 48271) % 2147483647) % below;
  const stage = startStreet({ streets: [alley()], streetIndex: 0, random });
  const { game } = stage;
  const { play, stop } = game.audio;
  const spins = [];
  let throws = 0;
  let stopped = 0;

  game.audio.play = (sound, ...rest) => {
    play(sound, ...rest);
    throws += sound === grannyProjectile ? 1 : 0;

    if (sound === grannyTurn) {
      const aloft = game.playfield.units
        .present()
        .some((unit) => unit.state.role === grannyPurse.name);

      spins.push({ heard: game.audio.isPlaying(grannyTurn), aloft });
    }
  };

  game.audio.stop = (sound) => {
    stopped += sound === grannyProjectile ? 1 : 0;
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
  assert.equal(stopped, 0, 'the whistle of a purse that hits rings on');
  assert.ok(landed.length > 3);
  assert.ok(
    spins.every(({ heard }) => heard),
    'no spin is turned away',
  );
});

test('the purse she shows off jingles on every turn', () => {
  let odds = 0;
  // A roll of 1% lands on the top two of 200. Of her rolls, the first for showing off lands each
  // time round her patrol, and the second and the roll to throw do not.
  const random = (below) => (below === 200 && odds++ % 3 === 0 ? below - 1 : 0);
  const stage = startStreet({ streets: [alley()], streetIndex: 0, random });
  const { game } = stage;
  const { play } = game.audio;
  const turns = [];
  /** Each time her purse swings back, and the jingles asked for by then. */
  let swings = 0;
  let back = false;

  game.audio.play = (sound, reason) => {
    turns.push(sound);
    play(sound, reason);
  };

  for (let count = 0; count < simulationSteps(20000); count++) {
    stage.update();
    game.audio.tick();
    const [shaking] = stage.withKind(granny.name);
    const isBack = poseName(shaking?.shownPose) === 'granny.PurseRaised';

    swings += isBack && !back ? 1 : 0;
    back = isBack;
  }

  assert.ok(swings > 8, 'she shows off her purse');
  assert.ok(turns.every((sound) => sound === grannyTurn));
  assert.ok(turns.length >= 8, `${String(turns.length)} jingles for ${String(swings)} swings`);
});
