import assert from 'node:assert/strict';
import test from 'node:test';
import { GameParameters } from '../../dist/parameters.js';
import { player, punchCombo } from '../../dist/units/player.js';
import { pimp } from '../../dist/units/enemies/pimp.js';
import { SHIPPED_STREETS } from '../../dist/streets/shipped-streets.js';
import { street, StreetSignal } from '../../dist/streets/engine/index.js';
import { startCast, startStreet } from '../adapters/play-stage.mjs';
import { bringIn } from '../adapters/street-units.mjs';

const FULL = GameParameters.player.maxHealth;
const always = (limit) => limit - 1;

test('the pimp keeps the player at the end of his cane: a poke costs a tooth, then he steps back', () => {
  const stage = startCast({ cast: [{ preset: 'pimp', x: 300 }] });

  assert.notEqual(
    stage.until(() => stage.player.health < FULL),
    null,
  );
  assert.equal(stage.player.health, FULL - 1);
  assert.ok(stage.first('pimp').x - stage.player.x > 56, "from beyond a briefcase's reach");
});

test('from afar he shouts a name and a girl walks on from the edge; when she goes he calls the next', () => {
  const stage = startCast({ cast: [{ preset: 'pimp', x: 300 }], random: always });
  const girls = () =>
    stage.game.playfield.units.present().filter(({ state }) => state.role === 'street-girl').length;

  assert.equal(girls(), 0);

  const named = stage.until(
    () =>
      stage.present('girl-name-bubble') &&
      /^pimp\/bubble-(candy|karma|bambi|roxy)$/.test(
        stage.first('girl-name-bubble').shownPose?.image ?? '',
      ),
  );

  assert.notEqual(named, null, 'he shouts a name first');
  assert.equal(girls(), 0);
  assert.notEqual(
    stage.until(() => girls() === 1, 120),
    null,
    'and she comes on as his words clear',
  );

  // The street holds two fighters besides the player, so she is the only one while he stands.
  const first = stage.first('street-girl');

  stage.update(300);
  assert.equal(girls(), 1);
  assert.equal(stage.first('street-girl'), first);

  // She goes; he calls the next one, for as long as he is standing.
  stage.timeout('street-girl');
  assert.notEqual(
    stage.until(() => girls() === 1 && stage.first('street-girl') !== first, 1500),
    null,
    'another girl comes on',
  );
});

test('he brings his girls himself: a street that names only him has them too', () => {
  const alone = street({
    units: [pimp],
    timeLimitSeconds: 300,
    enemyReach: 60,
    attacks: { up: punchCombo },
    panorama: SHIPPED_STREETS[0].panorama,
    checkpoints: [
      {
        *play(scene) {
          yield* scene.spawn(pimp, 'Pimp with nobody else in the game');

          for (;;) {
            yield StreetSignal.Pause;
          }
        },
      },
    ],
  });
  const stage = startStreet({
    streets: [alone],
    families: [player],
    streetIndex: 0,
    random: always,
  });

  assert.notEqual(
    stage.until(() => stage.present('street-girl'), 900),
    null,
  );
});

test('he shouts no name while the street has no room for a girl', () => {
  const stage = startCast({
    cast: [
      { preset: 'pimp', x: 300 },
      { preset: 'thug-from-right', x: 340 },
    ],
    random: always,
  });
  let names = 0;
  let wasNamed = false;

  for (let turn = 0; turn < 300; turn++) {
    stage.update();
    const named =
      stage.present('girl-name-bubble') &&
      (stage.first('girl-name-bubble').shownPose?.image ?? '').startsWith('pimp/bubble-');

    names += Number(named && !wasNamed);
    wasNamed = named;
  }

  assert.equal(names, 0);
  assert.equal(stage.present('street-girl'), false);
});

test('a girl blows a bubble of gum that bursts in the face of a player who stands and watches', () => {
  const stage = startCast({
    cast: [{ preset: 'street-girl-from-right', x: 160 }],
    random: always,
  });
  const shown = [];

  stage.until(() => {
    const image = stage.first('street-girl').shownPose?.image;

    if (image?.includes('gum-') && shown.at(-1) !== image) {
      shown.push(image);
    }

    return stage.player.health < FULL;
  });

  assert.deepEqual(shown, [
    'street-girl/gum-chew',
    'street-girl/gum-small',
    'street-girl/gum-big',
    'street-girl/gum-pop',
  ]);
  assert.equal(stage.player.health, FULL - 1);
});

test('a girl walks up and swings her handbag, and from afar throws a shoe', () => {
  const close = startCast({ cast: [{ preset: 'street-girl-from-right', x: 300 }] });

  assert.notEqual(
    close.until(() => close.player.health < FULL),
    null,
  );
  assert.equal(close.player.health, FULL - 1);
  assert.equal(close.present('stiletto'), false);

  const far = startCast({ cast: [{ preset: 'street-girl-from-right', x: 300 }], random: always });

  assert.notEqual(
    far.until(() => far.present('stiletto')),
    null,
  );
});

test('when the pimp goes down his girls walk out on him', () => {
  const stage = startCast({
    cast: [
      { preset: 'street-girl-from-right', x: 320 },
      { preset: 'pimp', x: 300 },
    ],
  });

  stage.update(10);
  assert.equal(stage.present('street-girl'), true);
  stage.first('pimp').health = 0;
  assert.notEqual(
    stage.until(() => !stage.present('pimp'), 900),
    null,
    'he is gone',
  );
  assert.notEqual(
    stage.until(() => !stage.present('street-girl'), 900),
    null,
    'and so is she',
  );
});

test('a girl who arrives after a pimp went down stays and fights', () => {
  const stage = startCast({ cast: [{ preset: 'pimp', x: 300 }] });

  stage.update(10);
  stage.first('pimp').health = 0;
  assert.notEqual(
    stage.until(() => !stage.present('pimp'), 900),
    null,
  );
  bringIn(stage.game, 'street-girl-from-right', { at: 300 });
  assert.notEqual(
    stage.until(() => stage.player.health < FULL, 900),
    null,
    'she swings at him',
  );
  assert.equal(stage.present('street-girl'), true);
});

test('the Strip has a pimp and a girl', () => {
  const stage = startStreet({ streetIndex: 11, checkpoint: 1 });

  assert.notEqual(
    stage.until(() => stage.present('pimp') || stage.present('street-girl'), 2000),
    null,
  );
});
