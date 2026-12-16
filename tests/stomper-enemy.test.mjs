import assert from 'node:assert/strict';
import test from 'node:test';
import { FAMILIES } from '../dist/game/actors/families.js';
import { StreetRegistry } from '../dist/game/streets/registry.js';
import { makeStomper, STOMPER_CAST, STOMPER_KIND } from '../dist/examples/stomper/stomper.js';
import { promenadeScenario } from '../dist/examples/promenade/street.js';
import { readPictureFolder } from '../tools/picture-folder.mjs';
import { readSoundFolder } from '../tools/sound-folder.mjs';
import { Impact } from '../dist/game/actors/action.js';
import { startStreet } from './adapters/play-stage.mjs';

const pictures = await readPictureFolder('examples/stomper/pictures');
const sounds = await readSoundFolder('examples/stomper/sounds');
const stomper = makeStomper(pictures, sounds);
const families = [...FAMILIES, stomper];
const streets = new StreetRegistry([promenadeScenario(11, 1, STOMPER_CAST)]);

test('the stomper walks in, stamps and hurts the player', () => {
  const play = startStreet({ streets, families, streetId: 11 });
  const entered = play.until(() => play.present(STOMPER_KIND));
  const struck = play.until(() => play.player.blow.by !== undefined);

  assert.notEqual(entered, null);
  assert.notEqual(struck, null);
});

test('a blow hurts it, and its time running out sends it off', () => {
  const play = startStreet({ streets, families, streetId: 11 });

  play.until(() => play.present(STOMPER_KIND));
  play.blow(STOMPER_KIND, Impact.Low);
  play.update(20);
  assert.ok(play.present(STOMPER_KIND));
  play.timeout(STOMPER_KIND);
  assert.notEqual(
    play.until(() => !play.present(STOMPER_KIND), 400),
    null,
  );
});

test('its stamp sounds its own cue', () => {
  const play = startStreet({ streets, families, streetId: 11 });

  assert.notEqual(
    play.until(() => play.game.audio.playing === 'stomper-thud'),
    null,
  );
});
