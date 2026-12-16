import { recordedFrame } from './adapters/recorded/recorded-poses.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { SpawnBehavior } from '../dist/game/actors/action.js';
import { GameComponents } from '../dist/game/components.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { replay } from './replays/controller.mjs';
import { PROFILES } from './graphics.mjs';

// DOS 5e2d checks the linked actor's saved action. The second callback (5e3d) returns
// carry clear for every action. The interpreter branches on carry at 4ca6.
// Each recorded interval includes every gameplay frame from the original executable.
const tape = JSON.parse(readFileSync(new URL('./fixtures/karate-followup.json', import.meta.url)));

const { records } = JSON.parse(
  readFileSync(new URL('./replays/observations.json', import.meta.url)),
);
const random = JSON.parse(readFileSync(new URL('./replays/random.json', import.meta.url)))[tape.id];

for (const profile of PROFILES) {
  test(`${profile} Level 6 karate strike during a running jump and subsequent restart`, async () => {
    const recording = records[`${tape.id}/${profile}`].intervals;
    let draws = 0;
    let intervals = 0;

    await replay(
      tape,
      profile,
      (frame, bound, where) => {
        const next = random[draws++];

        assert.ok(next, where);
        assert.deepEqual([frame, bound], next.slice(0, 2), where);

        return next[2];
      },
      (actual, where) => {
        const expected = recording[intervals++];

        assert.equal(actual.frame, expected.frame, where);
        assert.equal(actual.tick, expected.tick, `${where}: clock`);
        assert.equal(actual.audio, expected.audio, `${where}: timed speaker requests`);
        assert.equal(actual.presentations, expected.presentations, `${where}: timed Canvas frames`);
        assert.equal(actual.state, expected.state, `${where}: session and live actors`);
        assert.equal(actual.pixels, expected.pixels, `${where}: gameplay pixels`);
      },
      (frame, { entities, session }, where) => {
        if (frame === 645) {
          const attacker = entities.items[2];

          assert.equal(attacker.role, EntityKind.KarateGuy, where);
          assert.equal(recordedFrame(attacker.shownPose), 98, `${where}: karate follow-up sprite`);
        }

        if (frame === 796) {
          assert.equal(session.active.lives, 4, where);
          assert.equal(entities.player.health, 10, where);
        }

        if (frame === tape.frames) {
          const { streetId, checkpoint, lives } = session.active;

          assert.deepEqual([streetId, checkpoint, lives], [6, 1, 4], where);
        }
      },
    );
    assert.equal(draws, random.length);
    assert.equal(intervals, recording.length);
  });
}

test('only the corresponding starting action of each linked enemy or effect blocks the strike', () => {
  for (const [preset, blocks, allows] of [
    [SpawnPreset.MafiosoFromRight, SpawnBehavior.FastApproach, SpawnBehavior.MarginApproach],
    [SpawnPreset.MafiosoBlade, SpawnBehavior.LowerImpact, SpawnBehavior.CrossingImpact],
    [SpawnPreset.SpeechBubble, SpawnBehavior.ExclamationBubble, SpawnBehavior.NiceDogBubble],
  ]) {
    const game = new GameComponents();

    game.entityAssets.resetEntityPool();
    assert.ok(
      game.entityAssets.initializeEntityFromDescriptor(game.entities.slot(1), preset) === 'spawned',
    );
    const target = game.actors.get(1);

    assert.equal(target.initialBehavior(blocks).allowsLinkedFollowup, false, blocks);
    assert.equal(target.initialBehavior(allows).allowsLinkedFollowup, true, allows);
  }
});
