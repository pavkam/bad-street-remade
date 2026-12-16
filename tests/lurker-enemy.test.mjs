import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { Impact } from '../dist/game/actors/action.js';
import { FAMILIES } from '../dist/game/actors/families.js';
import { GameComponents } from '../dist/game/components.js';
import { StreetRegistry } from '../dist/game/streets/registry.js';
import { ORIGINAL_SCENARIOS } from '../dist/scenarios/original-streets.js';
import { tenthStreet } from '../dist/scenarios/street-ten.js';
import { lurkerStreetScenario } from '../dist/examples/lurker/street.js';
import {
  LURKER_KIND,
  LURKER_PRESET,
  makeLurker,
  PEBBLE_KIND,
} from '../dist/examples/lurker/lurker.js';
import { readPictureFolder } from '../tools/picture-folder.mjs';
import { completionOfByte } from './adapters/stage-completion.mjs';
import { startCast, startStreet } from './adapters/play-stage.mjs';
import { runSession } from './adapters/street-game-fixture.mjs';

const pictures = await readPictureFolder(
  fileURLToPath(new URL('../examples/lurker/pictures', import.meta.url)),
);
const lurkers = makeLurker(pictures);
const families = [...FAMILIES, lurkers];
const scenario = lurkerStreetScenario(lurkers, 11, 1);
const streets = new StreetRegistry([
  ...ORIGINAL_SCENARIOS.map((original) =>
    original.definition === tenthStreet
      ? { ...original, definition: { ...tenthStreet, nextId: 11 } }
      : original,
  ),
  scenario,
]);

test('progression: street 10 leads to 11, which leads to 1', () => {
  const game = new GameComponents(() => 0, { streets, families });

  game.session.active.streetId = 10;
  assert.deepEqual(game.session.advanceStageState(), { streetId: 11 });
  assert.deepEqual(game.session.advanceStageState(), { streetId: 1 });
});

for (const checkpoint of [0, 1]) {
  test(`street 11 at restart point ${checkpoint} spawns its lurkers (component level)`, () => {
    const play = startStreet({ streets, families, streetId: 11, checkpoint });
    const entered = play.until(() => play.present(LURKER_KIND), 900);

    assert.notEqual(entered, null, 'a lurker came on');
    play.update(300);
  });
}

for (const graphics of ['cga', 'ega']) {
  for (const checkpoint of [0, 1]) {
    test(`${graphics}: street 11 checkpoint ${checkpoint} through the controller, 400 frames`, async () => {
      let frame = 0;
      let lurkerSeen = false;

      await runSession(
        graphics,
        (name, game) => {
          const { session, entities } = game.components;

          if (name === 'menu.ready') {
            game.keyboard.press('Digit4', '4');
          }

          if (name === 'stage.setup') {
            Object.assign(session.active, {
              streetId: 11,
              checkpoint,
              completion: completionOfByte(250),
              stageNumber: 10,
            });
          }

          if (name === 'stage.frame.after') {
            frame++;
            lurkerSeen ||= entities.items.some((entity) => entity.role === LURKER_KIND);

            return frame === 400;
          }
        },
        { streets, families },
      );
      assert.ok(lurkerSeen, 'a lurker stood in the street');
    });
  }
}

function lurkerStage() {
  return startCast({ families, cast: [{ preset: LURKER_PRESET, x: 300 }] });
}

test('the lurker throws pebbles that fly at the player and hurt', () => {
  const stage = lurkerStage();
  const shown = new Set();

  for (let tick = 0; tick < 200 && stage.player.health === 10; tick++) {
    stage.update();
    shown.add(stage.withKind(PEBBLE_KIND)[0]?.shownPose?.image);
  }

  assert.ok(stage.player.health < 10, 'a pebble hurt the player');
  assert.ok(
    shown.has('pebble/tumbling.bmp') && !shown.has('pebble/flying.bmp'),
    'the pebble enters with the behaviour only this family has (TUMBLE) and shows its own picture',
  );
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

  assert.ok(shown.includes('lurker/stagger.bmp'), 'the first blow staggers it');
  assert.ok(!shown.includes('lurker/down.bmp'), 'and does not knock it down');
  assert.ok(stage.present(LURKER_KIND), 'it fights on');

  stage.first(LURKER_KIND).health = 0; // what finishes an enemy is its health, not the blow
  stage.blow(LURKER_KIND, Impact.Low);
  play(60);

  assert.ok(shown.includes('lurker/down.bmp'), 'the second blow plays the shared reaction: down');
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

  assert.ok(shown.has('lurker/burrow.bmp'), 'the timeout response ran');
  assert.equal(stage.present(LURKER_KIND), false, 'and removed it');
});
