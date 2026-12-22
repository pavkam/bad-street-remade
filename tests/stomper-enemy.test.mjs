import { enemy } from '../dist/units/declaration.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { stomper, thud } from '../dist/examples/stomper/stomper.js';
import { promenadeStreet } from '../dist/examples/promenade/street.js';
import { NO_OUTPUT } from '../dist/audio/index.js';
import { Impact } from '../dist/units/impact.js';
import { startStreet } from './adapters/play-stage.mjs';

const STOMPER_KIND = stomper.name;
const streets = [promenadeStreet(stomper)];

test('the stomper walks in, stamps and hurts the player', () => {
  const play = startStreet({ streets, streetIndex: 0 });
  const entered = play.until(() => play.present(STOMPER_KIND));
  const struck = play.until(() => play.player.blow.by !== undefined);

  assert.notEqual(entered, null);
  assert.notEqual(struck, null);
});

test('a blow hurts it, and its time running out sends it off', () => {
  const play = startStreet({ streets, streetIndex: 0 });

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
  const heard = [];
  const speaker = { ...NO_OUTPUT, play: (cue) => heard.push(cue) };
  const play = startStreet({ streets, streetIndex: 0, speaker });

  assert.notEqual(
    play.until(() => heard.includes(thud)),
    null,
  );
  assert.ok(
    thud.samples().some((sample) => Math.abs(sample) > 0.1),
    'worked out from its own notes',
  );
});

test('a bad unit or street declaration fails before the encounter runs', () => {
  const definition = { name: 'visitor', poses: {}, unit: () => stomper.kinds.stomper.unit };

  assert.throws(() => enemy({ ...definition, enters: {} }), /at least one entrance/);
  assert.throws(() => enemy({ ...definition, enters: { north: {} } }), /Unknown entrance side/);
  assert.throws(
    () => enemy({ ...definition, enters: { right: { timeoutMilliseconds: -1 } } }),
    /timeoutMilliseconds/,
  );
  assert.throws(() => enemy({ ...definition, enters: { right: { health: 1.5 } } }), /health/);
  assert.throws(
    () => enemy({ ...definition, enters: { left: {} }, companions: [{ name: 'visitor' }] }),
    /Duplicate unit name/,
  );

  for (const [attributes, error] of [
    [{ size: 'unknown' }, /size/],
    [{ tooHeavyToLift: 1 }, /tooHeavyToLift/],
    [{ unanswered: 'lift' }, /unanswered/],
  ]) {
    assert.throws(() => enemy({ ...definition, enters: { right: {} }, attributes }), error);
  }

  assert.throws(() => promenadeStreet({}), /unit.entries/);
});
