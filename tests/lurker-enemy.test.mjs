import assert from 'node:assert/strict';
import test from 'node:test';
import { Impact } from '../dist/units/impact.js';
import { player } from '../dist/units/player.js';
import { FAMILIES } from '../dist/units/families.js';
import { game as createGame } from '../dist/game/game.js';
import { SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';
import { pebble } from '../dist/examples/lurker/pebble.js';
import { lurkerStreet } from '../dist/examples/lurker/street.js';
import { lurker, LURKER_KIND, LURKER_PRESET, PEBBLE_KIND } from './adapters/lurker-family.mjs';
import { startCast, startStreet } from './adapters/play-stage.mjs';
import { enterAuthoredStreet, runSession } from './adapters/street-game-fixture.mjs';
import { moveTo, statesOf } from './adapters/street-units.mjs';

const families = [...FAMILIES, lurker];
const streets = [...SHIPPED_STREETS, lurkerStreet];

test('a street brings its units, artwork and companions once, even when reused in a campaign', () => {
  const other = { ...lurkerStreet, timeLimitSeconds: 100 };
  const first = createGame({ streets: [lurkerStreet, other] });
  const second = createGame({ streets: [other], families });
  const unrelated = createGame();

  for (const game of [first, second]) {
    assert.equal(game.cast.spawns[LURKER_KIND], lurker.entries.right);
    assert.equal(game.cast.spawns[PEBBLE_KIND], pebble.spawns[PEBBLE_KIND]);
    assert.equal(game.cast.pictures.get('lurker/pounce'), lurker.pictures['lurker/pounce']);
    assert.equal(
      game.cast.pictures.get('lurker/pebble-flying'),
      pebble.pictures['lurker/pebble-flying'],
    );
  }

  assert.equal(unrelated.cast.kinds[LURKER_KIND], undefined);
  assert.equal(unrelated.cast.pictures.has('lurker/pebble-flying'), false);
  assert.throws(
    () => createGame({ streets: [lurkerStreet, { ...other, units: [{ ...lurker }] }] }),
    /Kind lurker is registered by two families/,
  );
});

test('the Lurker street needs only a player from the game', () => {
  const match = startStreet({ streets: [lurkerStreet], families: [player], streetIndex: 0 });

  assert.deepEqual(Object.keys(match.game.cast.kinds).sort(), [
    'lurker',
    'pebble',
    'player',
    'thug',
  ]);
  // The opening places both units within pouncing distance. Let the player
  // cross the street first so the Lurker uses the ranged attack instead.
  match.update();
  moveTo(match.game.playfield.units.unitOf(match.player), 210);
  assert.notEqual(
    match.until(() => match.present(LURKER_KIND)),
    null,
  );
  assert.notEqual(
    match.until(() => match.present(PEBBLE_KIND)),
    null,
  );
});

test('progression: street 14 leads to 15, which leads to 1', () => {
  const game = createGame({ randomInteger: () => 0, streets });

  game.session.active.streetIndex = 13;
  game.stagePlay.enterNextStreet();
  assert.equal(game.session.active.streetIndex, 14);
  game.stagePlay.enterNextStreet();
  assert.equal(game.session.active.streetIndex, 0);
});

for (const checkpoint of [0, 1]) {
  test(`street 15 at restart point ${checkpoint} spawns its lurkers (component level)`, () => {
    const play = startStreet({ streets, streetIndex: 14, checkpoint });
    const entered = play.until(() => play.present(LURKER_KIND), 900);

    assert.notEqual(entered, null, 'a lurker came on');
    play.update(300);
  });
}

for (const checkpoint of [0, 1]) {
  test(`street 15 checkpoint ${checkpoint} through the controller, 400 frames`, async () => {
    let frame = 0;
    let lurkerSeen = false;

    await runSession(
      (name, game) => {
        enterAuthoredStreet(name, game, { checkpoint });

        if (name === 'stage.frame.after') {
          frame++;
          lurkerSeen ||= statesOf(game).some((entity) => entity.role === LURKER_KIND);

          return frame === 400;
        }
      },
      { streets },
    );
    assert.ok(lurkerSeen, 'a lurker stood in the street');
  });
}

function lurkerStage() {
  return startCast({ families, cast: [{ preset: LURKER_PRESET, x: 300 }] });
}

test('the lurker throws pebbles that fly at the player and hurt', () => {
  const stage = lurkerStage();
  // What the pebble's move chose and what was seen of it, update by update.
  const seen = [];

  for (let tick = 0; tick < 200 && stage.player.health === 10; tick++) {
    stage.update();

    const [pebble] = stage.withKind(PEBBLE_KIND);

    if (pebble) {
      seen.push({ chosen: pebble.selectedPose?.image, shown: pebble.shownPose?.image });
    }
  }

  const started = seen.filter(({ chosen }) => chosen !== undefined);
  const coming = seen.filter(({ chosen }) => chosen === undefined);

  assert.ok(stage.player.health < 10, 'a pebble hurt the player');
  assert.ok(started.length > 0, 'the pebble played its start');
  assert.deepEqual(
    [...new Set(started.flatMap(({ chosen, shown }) => [chosen, shown]))],
    ['lurker/pebble-tumbling'],
    'the pebble enters with the behaviour only this family has (TUMBLE) and shows its own picture',
  );
  // A thing that is thrown takes nothing from one that was there before: until its start has run it is
  // seen in the first pose of its kind, whatever start it was given.
  assert.deepEqual([...new Set(coming.map(({ shown }) => shown))], ['lurker/pebble-flying']);
});

test('the first blow staggers the lurker, the second takes the shared reaction', () => {
  const stage = lurkerStage();
  const shown = [];
  const play = (updates) => {
    shown.length = 0;

    for (let tick = 0; tick < updates; tick++) {
      stage.update();
      shown.push(stage.withKind(LURKER_KIND)[0]?.shownPose?.image);
    }
  };

  stage.update(5);
  stage.blow(LURKER_KIND, Impact.Low);
  play(30);

  assert.ok(shown.includes('lurker/stagger'), 'the first blow staggers it');
  assert.ok(!shown.includes('lurker/down'), 'and does not knock it down');
  assert.ok(stage.present(LURKER_KIND), 'it fights on');

  stage.first(LURKER_KIND).health = 0; // what finishes an enemy is its health, not the blow
  stage.blow(LURKER_KIND, Impact.Low);
  play(60);

  assert.ok(shown.includes('lurker/down'), 'the second blow plays the shared reaction: down');
});

test('a lurker whose time is up burrows away on its own pictures', () => {
  const stage = lurkerStage();
  const shown = new Set();

  stage.update(5);
  stage.timeout(LURKER_KIND);

  for (let tick = 0; tick < 600 && stage.present(LURKER_KIND); tick++) {
    stage.update();
    shown.add(stage.withKind(LURKER_KIND)[0]?.shownPose?.image);
  }

  assert.ok(shown.has('lurker/burrow'), 'the timeout response ran');
  assert.equal(stage.present(LURKER_KIND), false, 'and removed it');
});
