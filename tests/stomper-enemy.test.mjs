import assert from 'node:assert/strict';
import test from 'node:test';
import { FAMILIES } from '../dist/actors/families.js';
import { stomper, thud } from '../dist/examples/stomper/stomper.js';
import { promenadeStreet } from '../dist/examples/promenade/street.js';
import { readPictureFolder } from '../tools/build/picture-folder.mjs';
import { Impact } from '../dist/actors/action.js';
import { startStreet } from './adapters/play-stage.mjs';

const STOMPER_KIND = stomper.name;
const pictures = await readPictureFolder('examples/stomper/pictures');
const families = [...FAMILIES, stomper.family(pictures)];
const streets = [promenadeStreet(11, 1, stomper.cast)];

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

test('its stamp has its own sound', () => {
  const play = startStreet({ streets, families, streetId: 11 });

  assert.notEqual(
    play.until(() => play.game.audio.playing === thud),
    null,
  );
});
