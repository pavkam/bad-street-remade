import { byteOfCompletion } from '../adapters/stage-completion.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { EntityKind } from '../../dist/game/entities/kinds.js';
import { kindNumber, kindOfNumber } from '../adapters/recorded/kind-numbers.mjs';
import { scoreOf } from '../adapters/session-probe.mjs';
import { watchPinnedFrames } from './composition-pins.mjs';
import { replay } from './controller.mjs';
import { BOMB, FLYING_HEART, landmarks } from './landmarks.mjs';
import { assertExceptionsUsed, assertPictures } from './composition-exceptions.mjs';
import { scenarios } from './scenarios.mjs';
import { PICTURES, PROFILES } from './picture-mode.mjs';
import { soundWatcher } from './sound-frames.mjs';

// Independent original-game pixels and state, frozen browser timing, and original RNG requests.
const { records } = JSON.parse(readFileSync(new URL('./observations.json', import.meta.url)));
const random = JSON.parse(readFileSync(new URL('./random.json', import.meta.url)));
// The original's sound frame by frame (tools/record-sound-frames.mjs): cue selected, cue started, passes.
const sounds = JSON.parse(
  readFileSync(new URL('../fixtures/sound-frames.json', import.meta.url), 'utf8'),
);

function checkEnding(scenario, frame, { session, entities, stage, camera }, where) {
  const player = session.active;
  const { arrival, successor, display } = scenario.ending;
  // The successor opens one gameplay frame after the last countdown tick.
  const remaining = arrival - frame - 1;

  assert.equal(
    player.streetId,
    frame < arrival ? scenario.level : successor,
    `${where}: content variant`,
  );

  if (frame === scenario.finishSpawnSchedule?.afterFrame) {
    assert.equal(stage.encounter.finished, false, where);
    assert.equal(byteOfCompletion(player.completion), 250, where);
    assert.equal(camera.worldColumn, scenario.finishSpawnSchedule.worldColumn, where);
    assert.deepEqual(
      entities.items
        .filter((e) => e.role !== undefined && e.role !== EntityKind.Player)
        .map(({ role, health }) => [kindNumber(role), health]),
      scenario.finishSpawnSchedule.actors,
      where,
    );
  }

  if (remaining >= 0 && remaining <= 25) {
    assert.equal(byteOfCompletion(player.completion), remaining, `${where}: level-clear countdown`);
    assert.equal(stage.encounter.finished, true, where);
    assert.equal(stage.encounter.scrollGate, 'background-held', where);
    assert.deepEqual(
      entities.items.filter((e) => e.role !== undefined).map((e) => e.role),
      [EntityKind.Player],
      where,
    );
  }

  if (frame === arrival) {
    assert.equal(player.checkpoint, 0, `${where}: successor opening checkpoint`);
    assert.equal(player.stageNumber, display, `${where}: displayed stage`);
  }
}

function checkFrame(scenario, frame, components, where) {
  const { session, entities, camera } = components;

  if (scenario.ending) {
    checkEnding(scenario, frame, components, where);
  }

  const player = session.active;
  const mark = landmarks[scenario.id]?.[frame];
  const checkDrops = scenario.id === 'checkpoint-death' || scenario.id === 'bomb';

  if (frame === 1) {
    assert.equal(player.streetId, scenario.level, `${where}: entered level`);
    assert.equal(player.checkpoint, scenario.checkpoint, `${where}: entered checkpoint`);
  }

  if (!mark && !checkDrops) {
    return;
  }

  const actors = entities.items.filter((actor) => actor.role !== undefined);
  const drops = actors
    .filter(
      (actor) => actor.role === kindOfNumber(FLYING_HEART) || actor.role === kindOfNumber(BOMB),
    )
    .map((actor) => kindNumber(actor.role));

  if (checkDrops) {
    assert.ok(drops.length <= 1, `${where}: simultaneous carrier drops ${drops.join(', ')}`);
  }

  if (mark) {
    const actual = {
      level: player.streetId,
      checkpoint: player.checkpoint,
      lives: player.lives,
      worldColumn: camera.worldColumn,
      health: entities.player.health,
      // The marks below list the score as low, middle and high packed-decimal bytes.
      score: [scoreOf(player) & 255, (scoreOf(player) >> 8) & 255, (scoreOf(player) >> 16) & 255],
      actors: actors.map(({ role, health }) => [kindNumber(role), health]),
      drops,
    };

    for (const [field, value] of Object.entries(mark)) {
      assert.deepEqual(actual[field], value, `${where}: ${field}`);
    }
  }
}

/** The scenarios and profiles one shard replays; shards balance by recording length. */
function shardOf(shard, shards, profiles, only) {
  const entries = scenarios
    .filter((scenario) => !only || only.includes(scenario.id))
    .flatMap((scenario) =>
      profiles.map((graphics) => ({
        scenario,
        graphics,
        weight: records[`${scenario.id}/${graphics}`].intervals.at(-1).frame,
      })),
    );
  const loads = Array.from({ length: shards }, () => 0);
  const owner = new Map();

  // Longest first, each onto the lightest shard: the same split in every process.
  for (const entry of [...entries].sort((a, b) => b.weight - a.weight)) {
    const lightest = loads.indexOf(Math.min(...loads));

    loads[lightest] += entry.weight;
    owner.set(entry, lightest);
  }

  return entries.filter((entry) => owner.get(entry) === shard);
}

/**
 * Register the replay tests of one shard of the full set (the shards together are every tape and
 * profile). Without pictures (picture-mode.mjs) it is the rules check: no picture is composed, and what
 * is compared with the original is what decides the game (random requests, session and actor state,
 * clock, speaker, the sound frame by frame). The picture comparison adds pixels and presentations, in
 * both profiles.
 */
export function defineGameplayReplays(
  shard,
  shards,
  { pictures = PICTURES, profiles = PROFILES, only } = {},
) {
  if (shard === 0 && !only) {
    test('a portable ending tape covers each of the ten content variants', () => {
      const levels = scenarios
        .filter((scenario) => scenario.ending && scenario.start !== 'opening')
        .map((scenario) => scenario.level)
        .sort((a, b) => a - b);

      assert.deepEqual(levels, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    });

    test('complete opening-to-successor clears are listed separately', () => {
      assert.deepEqual(
        scenarios
          .filter((scenario) => scenario.start === 'opening' && scenario.ending)
          .map(({ id }) => id),
        ['clear-4', 'clear-5', 'clear-7', 'clear-6', 'clear-10', 'clear-8', 'clear-9'],
      );
    });
  }

  for (const { scenario, graphics } of shardOf(shard, shards, profiles, only)) {
    // With pictures, an interval holding a frame the whole-frame composition shows differently from the
    // original is left out of the picture comparison (composition-exceptions.mjs); the rest as always.
    test(`${graphics} level ${scenario.level}, checkpoint ${scenario.checkpoint}: ${scenario.name}`, async () => {
      const fixture = records[`${scenario.id}/${graphics}`];
      const tape = random[scenario.id];
      let draws = 0;
      let intervals = 0;
      const sound = soundWatcher();
      const used = new Set();
      const composition = pictures ? watchPinnedFrames(scenario.id, graphics) : undefined;

      try {
        await replay(
          scenario,
          graphics,
          (frame, limit, where) => {
            const next = tape[draws++];

            assert.ok(next, `${where}: unexpected random request ${draws}, bound ${limit}`);
            assert.deepEqual(
              [frame, limit],
              next.slice(0, 2),
              `${where}: random request ${draws} frame and bound`,
            );

            return next[2];
          },
          (actual, where) => {
            const interval = fixture.intervals[intervals++];
            const firstFrame = intervals === 1 ? 1 : fixture.intervals[intervals - 2].frame + 1;
            const label = `${where}, interval ${firstFrame}–${actual.frame}`;

            assert.equal(actual.frame, interval.frame, `${label}: interval ends`);
            assert.equal(actual.tick, interval.tick, `${label}: clock`);
            assert.equal(actual.state, interval.state, `${label}: session and live actors`);
            assert.equal(actual.audio, interval.audio, `${label}: timed speaker requests`);

            if (pictures) {
              const exception = assertPictures(
                assert,
                scenario.id,
                firstFrame,
                actual,
                interval,
                label,
              );

              if (exception) {
                used.add(exception);
              }
            }
          },
          (frame, components, where) => {
            sound.inspectFrame(frame, components);
            checkFrame(scenario, frame, components, where);
          },
          undefined,
          sound.onBoundary,
          { pictures },
        );
      } finally {
        composition?.stop();
      }

      composition?.check();

      assert.equal(
        sound.encoded(),
        sounds[`${scenario.id}/${graphics}`],
        "the original's sound, frame by frame",
      );

      if (pictures) {
        assertExceptionsUsed(assert, scenario.id, used, scenario.id);
      }

      assert.equal(draws, tape.length, 'Consumed the complete random tape');
      assert.equal(intervals, fixture.intervals.length, 'Consumed the complete recording');
    });
  }
}
