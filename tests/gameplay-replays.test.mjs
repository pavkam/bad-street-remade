import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { replay } from './replays/controller.mjs';
import { scenarios } from './replays/scenarios.mjs';

// The original-routine scene oracle supplied the random tape (bound and result at 0082),
// live actors, session fields and visible pixels (after each stage render at 0658).
// Source executable SHA-256: 8ac5b2f6a82de59ea939eda9a86454f060236d2d2c74d13bd8439d830577611b.
// Timed presentation and speaker digests came from clean f1023d8b409e09e1298b783e226eb503a7eacb9f.
// Frozen actor, stage and configuration implementations independently matched those digests using
// the same renderer, mixer and injected clock. Each interval starts a fresh SHA-256 recording.
const expected = JSON.parse(readFileSync(new URL('./replays/expected.json', import.meta.url)));

// Actor identities are the original content IDs. Scores use low/middle/high packed BCD bytes.
const FLYING_HEART = 16;
const BOMB = 19;
const landmarks = {
  'opening-1': {
    39: {
      actors: [
        [0, 10],
        [1, 2],
      ],
      score: [0x25, 2, 0],
    },
    98: { health: 9 },
  },
  'checkpoint-death': {
    46: { drops: [FLYING_HEART] },
    92: { drops: [], score: [0, 0x10, 0] },
    373: { health: 0, lives: 5 },
    425: { level: 4, checkpoint: 2, health: 10, lives: 4 },
    470: { drops: [BOMB] },
  },
  bomb: {
    46: { drops: [BOMB] },
    103: { health: 5 },
  },
  victory: {
    625: { level: 2, checkpoint: 0 },
    626: { level: 2, checkpoint: 1, lives: 5 },
    1066: { level: 2, score: [0x25, 0x13, 0], actors: [[0, 6]] },
    1067: { level: 3, checkpoint: 0, lives: 5, health: 10, score: [0x95, 0x21, 0] },
  },
};

function checkEnding(scenario, frame, { session, entities, stage, background }, where) {
  const player = session.active;
  const { arrival, successor, display } = scenario.ending;
  // The successor opens one gameplay frame after the last countdown tick.
  const remaining = arrival - frame - 1;

  assert.equal(
    player.variant,
    frame < arrival ? scenario.level : successor,
    `${where}: content variant`,
  );

  if (frame === scenario.finishSpawnSchedule?.afterFrame) {
    assert.equal(stage.encounter.finished, false, where);
    assert.equal(player.completionCountdown, 250, where);
    assert.equal(background.worldColumn, scenario.finishSpawnSchedule.worldColumn, where);
    assert.deepEqual(
      entities.items
        .filter((e) => e.role !== 255 && e.role !== 0)
        .map(({ role, health }) => [role, health]),
      scenario.finishSpawnSchedule.actors,
      where,
    );
  }

  if (remaining >= 0 && remaining <= 25) {
    assert.equal(player.completionCountdown, remaining, `${where}: level-clear countdown`);
    assert.equal(stage.encounter.finished, true, where);
    assert.equal(stage.encounter.scrollGate, 'background-held', where);
    assert.deepEqual(
      entities.items.filter((e) => e.role !== 255).map((e) => e.role),
      [0],
      where,
    );
  }

  if (frame === arrival) {
    assert.equal(player.difficulty, 0, `${where}: successor opening checkpoint`);
    assert.deepEqual(
      [player.stageTens, player.stageOnes],
      [48 + Math.floor(display / 10), 48 + (display % 10)],
      `${where}: displayed stage`,
    );
  }
}

function checkFrame(scenario, frame, components, where) {
  const { session, entities } = components;

  if (scenario.ending) {
    checkEnding(scenario, frame, components, where);
  }

  const player = session.active;
  const mark = landmarks[scenario.id]?.[frame];
  const checkDrops = scenario.id === 'checkpoint-death' || scenario.id === 'bomb';

  if (frame === 1) {
    assert.equal(player.variant, scenario.level, `${where}: entered level`);
    assert.equal(player.difficulty, scenario.checkpoint, `${where}: entered checkpoint`);
  }

  if (!mark && !checkDrops) {
    return;
  }

  const actors = entities.items.filter((actor) => actor.role !== 255);
  const drops = actors
    .filter((actor) => actor.role === FLYING_HEART || actor.role === BOMB)
    .map((actor) => actor.role);

  if (checkDrops) {
    assert.ok(drops.length <= 1, `${where}: simultaneous carrier drops ${drops.join(', ')}`);
  }

  if (mark) {
    const actual = {
      level: player.variant,
      checkpoint: player.difficulty,
      lives: player.lives,
      health: entities.items[entities.playerEntitySlot].health,
      score: player.score,
      actors: actors.map(({ role, health }) => [role, health]),
      drops,
    };

    for (const [field, value] of Object.entries(mark)) {
      assert.deepEqual(actual[field], value, `${where}: ${field}`);
    }
  }
}

test('a portable ending tape covers each of the ten content variants', () => {
  const levels = scenarios
    .filter((scenario) => scenario.ending)
    .map((scenario) => scenario.level)
    .sort((a, b) => a - b);

  assert.deepEqual(levels, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

for (const scenario of scenarios) {
  for (const graphics of ['cga', 'ega']) {
    test(`${graphics} level ${scenario.level}, checkpoint ${scenario.checkpoint}: ${scenario.name}`, async () => {
      const fixture = expected[scenario.id];
      let draws = 0;
      let intervals = 0;

      await replay(
        scenario,
        graphics,
        (frame, limit, where) => {
          const next = fixture.random[draws++];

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
          assert.equal(actual.pixels, interval[graphics].pixels, `${label}: gameplay pixels`);
          assert.equal(
            actual.presentations,
            interval[graphics].presentations,
            `${label}: timed video presentations`,
          );
          assert.equal(actual.audio, interval.audio, `${label}: timed speaker requests`);
        },
        (frame, components, where) => checkFrame(scenario, frame, components, where),
      );

      assert.equal(draws, fixture.random.length, 'Consumed the complete random tape');
      assert.equal(intervals, fixture.intervals.length, 'Consumed the complete recording');
    });
  }
}
