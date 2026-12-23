import assert from 'node:assert/strict';
import test from 'node:test';
import { GameParameters } from '../../dist/parameters.js';
import { SHIPPED_STREETS } from '../../dist/streets/shipped-streets.js';
import { fromLeft, fromRight, street, StreetSignal } from '../../dist/streets/engine/index.js';
import { catLady } from '../../dist/units/enemies/cat-lady.js';
import { player, punchCombo } from '../../dist/units/player.js';
import { startCast, startStreet } from '../adapters/play-stage.mjs';
import { bringIn } from '../adapters/street-units.mjs';

const FULL = GameParameters.player.maxHealth;
const pair = () =>
  startCast({
    cast: [
      { preset: 'cat-lady-from-right', x: 300 },
      { preset: 'cat', x: 240 },
    ],
  });
const score = (stage) => stage.game.session.active.score;

test('the cat runs up and leaps at the player: a scratch costs a tooth', () => {
  const stage = pair();

  assert.notEqual(
    stage.until(() => stage.player.health < FULL),
    null,
  );
  assert.equal(stage.player.health, FULL - 1);
  assert.ok(stage.first('cat').shownPose.image.startsWith('cat/'));
});

test('the lady calls her cat, goes after it and has it when it runs into her', () => {
  const stage = pair();
  let called = false;
  let carried = false;

  const gone = stage.until(() => {
    called ||=
      stage.present('here-kitty-bubble') &&
      stage.first('here-kitty-bubble').shownPose?.image === 'cat-lady/bubble-here-kitty';
    carried ||=
      stage.present('cat-lady') && stage.first('cat-lady').shownPose?.image?.includes('carry-');

    return !stage.present('cat') && !stage.present('cat-lady');
  }, 1500);

  assert.equal(called, true, 'HERE KITTY!');
  assert.notEqual(gone, null, 'both go home');
  assert.equal(carried, true, 'the cat in her arms');
  assert.equal(
    score(stage),
    500,
    'her thanks, as nobody was hit; the 1000 is for catching it yourself',
  );
});

test('the cat sticks to his face for about three seconds, whatever he does, and costs one tooth', () => {
  const stage = pair();

  assert.notEqual(
    stage.until(() => stage.player.shownPose?.image?.startsWith('player/cat-on-face')),
    null,
  );

  let turns = 0;

  while (stage.player.shownPose?.image?.startsWith('player/cat-on-face') && turns < 200) {
    stage.update();
    turns++;
  }

  // 18 turns a second.
  assert.ok(turns >= 50 && turns <= 60, `it clung for ${turns} turns`);
  assert.equal(stage.player.health, FULL - 1);
  assert.equal(stage.present('cat'), true, 'it drops off and is loose again');
});

test('the cat is out of sight on the street only while it is on his face or in her arms', () => {
  const stage = startCast({ cast: [{ preset: 'cat', x: 240 }] });
  const cat = () => stage.game.playfield.units.present().find(({ state }) => state.role === 'cat');
  let hidden = 0;

  for (let turn = 0; turn < 600 && stage.player.health > 0; turn++) {
    stage.update();
    const unit = cat();

    if (unit !== undefined && unit.sprite() === undefined) {
      hidden++;
      assert.ok(
        stage.player.shownPose?.image?.startsWith('player/cat-on-face'),
        `turn ${turn}: the cat is drawn nowhere, and he shows ${stage.player.shownPose?.image}`,
      );
    }
  }

  assert.ok(hidden > 50, `it was on his face for ${hidden} turns`);
});

test('caught by the player, the cat gets a GOOD KITTY!', () => {
  const stage = startCast({ cast: [{ preset: 'cat', x: 240 }] });
  const [player, cat] = stage.game.playfield.units.present();

  cat.whenGrabbed(player);
  assert.notEqual(
    stage.until(
      () =>
        stage.present('good-kitty-bubble') &&
        stage.first('good-kitty-bubble').shownPose?.image === 'cat/bubble-good-kitty',
    ),
    null,
  );
});

test('caught with the low grab, the cat pays 1000 and both go home; the lady adds 500', () => {
  const stage = pair();
  const [player, , cat] = stage.game.playfield.units.present();

  assert.equal(cat.state.role, 'cat');
  cat.whenGrabbed(player);
  assert.equal(score(stage), 1000);
  cat.whenGrabbed(player);
  assert.equal(score(stage), 1000, 'once');

  assert.notEqual(
    stage.until(() => !stage.present('cat') && !stage.present('cat-lady'), 900),
    null,
    'they leave',
  );
  assert.equal(score(stage), 1500);
});

test('a cat that has been hit pays nothing when caught, and neither does its lady', () => {
  const stage = pair();
  const [player, , cat] = stage.game.playfield.units.present();

  cat.payBlow({ stamina: 1, score: 150 });
  assert.equal(score(stage), 0, 'a blow on the cat scores nothing');
  cat.whenGrabbed(player);
  stage.until(() => !stage.present('cat-lady'), 900);
  assert.equal(score(stage), 0);
});

test('a cat that was hit and is gone before she comes still costs him her thanks', () => {
  const stage = startCast({ cast: [{ preset: 'cat', x: 240 }] });
  const [, cat] = stage.game.playfield.units.present();

  cat.payBlow({ stamina: 1, score: 150 });
  stage.timeout('cat');
  assert.notEqual(
    stage.until(() => !stage.present('cat'), 900),
    null,
  );
  bringIn(stage.game, 'cat-lady-from-right');
  assert.notEqual(
    stage.until(() => !stage.present('cat-lady'), 900),
    null,
  );
  assert.equal(score(stage), 0);
});

/** A street that names nobody but the lady, and brings her on from one side. */
const ladyAlone = (from) =>
  street({
    units: [catLady],
    timeLimitSeconds: 300,
    enemyReach: 60,
    attacks: { up: punchCombo },
    panorama: SHIPPED_STREETS[0].panorama,
    checkpoints: [
      {
        *play(scene) {
          yield* scene.spawn(catLady, 'Cat lady without a cat', from);

          for (;;) {
            yield StreetSignal.Pause;
          }
        },
      },
    ],
  });

for (const [side, from] of [
  ['right', fromRight],
  ['left', fromLeft],
]) {
  test(`with no cat about she comes on from the ${side}, is seen and goes home`, () => {
    const stage = startStreet({ streets: [ladyAlone(from)], families: [player], streetIndex: 0 });
    let seen = false;

    stage.until(() => stage.present('cat-lady'));
    assert.notEqual(
      stage.until(() => {
        if (!stage.present('cat-lady')) {
          return true;
        }

        seen ||= stage.game.playfield.units.unitOf(stage.first('cat-lady')).isInView();
        assert.ok(seen || score(stage) === 0, 'she pays nothing before she is seen');

        return false;
      }, 900),
      null,
    );
    assert.equal(seen, true);
    assert.equal(score(stage), 500);
  });
}

test('what he did to a cat on one street does not follow him to the lady of the next', () => {
  const before = startStreet({
    streets: [ladyAlone(fromRight), ladyAlone(fromRight)],
    streetIndex: 0,
  });
  const { game } = before;

  bringIn(game, 'cat').payBlow({ stamina: 1, score: 150 });
  game.session.active.streetIndex = 1;
  game.loadStreet();

  // The next street of the same game: its stage plays the playfield the game has now.
  const stage = new before.constructor(game);

  stage.streetPlaying = true;
  stage.until(() => stage.present('cat-lady'));
  assert.notEqual(
    stage.until(() => !stage.present('cat-lady'), 900),
    null,
  );
  assert.equal(score(stage), 500);
});

test('Bingo Avenue has a runaway cat and its lady after the checkpoint', () => {
  const stage = startStreet({ streetIndex: 12, checkpoint: 1 });

  assert.notEqual(
    stage.until(() => stage.present('cat') && stage.present('cat-lady')),
    null,
  );
});
