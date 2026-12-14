import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { replay } from './replays/controller.mjs';
import { scenarios } from './replays/scenarios.mjs';

// Independent original-game pixels and state, frozen browser timing, and original RNG requests.
const { records } = JSON.parse(
  readFileSync(new URL('./replays/observations.json', import.meta.url)),
);
const random = JSON.parse(readFileSync(new URL('./replays/random.json', import.meta.url)));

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
  // The complete Level 4 clear earns its checkpoints at the karate guard and the fatty, never loses
  // a life, and passes the wave landmarks at world columns 150, 185 and 225.
  'clear-4': {
    367: { checkpoint: 0, lives: 5 },
    368: { checkpoint: 1, lives: 5 },
    415: { worldColumn: 150 },
    485: { worldColumn: 185 },
    849: { checkpoint: 1 },
    850: { checkpoint: 2 },
    877: { worldColumn: 225 },
    1285: { level: 4, checkpoint: 2, lives: 5 },
    1286: { level: 5, checkpoint: 0, lives: 5 },
  },
  // Complete Level 5 clear from the opening: checkpoint transitions and the successor, no life lost.
  'clear-5': {
    493: { level: 5, checkpoint: 0, lives: 5 },
    494: { level: 5, checkpoint: 1, lives: 5 },
    1547: { level: 5, checkpoint: 1, lives: 5 },
    1548: { level: 5, checkpoint: 2, lives: 5 },
    1709: { level: 5, lives: 5 },
    1710: { level: 6, checkpoint: 0, lives: 5 },
  },
  // Complete Level 7 clear from the opening: checkpoint transitions and the successor, no life lost.
  'clear-7': {
    506: { level: 7, checkpoint: 0, lives: 5 },
    507: { level: 7, checkpoint: 1, lives: 5 },
    1153: { level: 7, lives: 5 },
    1154: { level: 9, checkpoint: 0, lives: 5 },
  },
  // Complete Level 6 clear from the opening: checkpoint transitions and the successor, no life lost.
  'clear-6': {
    288: { level: 6, checkpoint: 0, lives: 5 },
    289: { level: 6, checkpoint: 1, lives: 5 },
    1028: { level: 6, lives: 5 },
    1029: { level: 7, checkpoint: 0, lives: 5 },
  },
  // Complete Level 10 clear from the opening: checkpoint transitions and the successor, no life lost.
  'clear-10': {
    622: { level: 10, checkpoint: 0, lives: 5 },
    623: { level: 10, checkpoint: 1, lives: 5 },
    779: { level: 10, checkpoint: 1, lives: 5 },
    780: { level: 10, checkpoint: 2, lives: 5 },
    1164: { level: 10, lives: 5 },
    1165: { level: 6, checkpoint: 0, lives: 5 },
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

function checkEnding(scenario, frame, { session, entities, stage, camera }, where) {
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
    assert.equal(camera.worldColumn, scenario.finishSpawnSchedule.worldColumn, where);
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
      worldColumn: camera.worldColumn,
      health: entities.items[entities.playerEntitySlot].health,
      // The marks below list the score as low, middle and high packed-decimal bytes.
      score: [player.score & 255, (player.score >> 8) & 255, (player.score >> 16) & 255],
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
    .filter((scenario) => scenario.ending && scenario.start !== 'opening')
    .map((scenario) => scenario.level)
    .sort((a, b) => a - b);

  assert.deepEqual(levels, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test('complete opening-to-successor clears are listed separately', () => {
  assert.deepEqual(
    scenarios.filter((scenario) => scenario.start === 'opening').map(({ id }) => id),
    ['clear-4', 'clear-5', 'clear-7', 'clear-6', 'clear-10'],
  );
});

for (const scenario of scenarios) {
  for (const graphics of ['cga', 'ega']) {
    test(`${graphics} level ${scenario.level}, checkpoint ${scenario.checkpoint}: ${scenario.name}`, async () => {
      const fixture = records[`${scenario.id}/${graphics}`];
      const tape = random[scenario.id];
      let draws = 0;
      let intervals = 0;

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
          assert.equal(actual.pixels, interval.pixels, `${label}: gameplay pixels`);
          assert.equal(
            actual.presentations,
            interval.presentations,
            `${label}: timed video presentations`,
          );
          assert.equal(actual.audio, interval.audio, `${label}: timed speaker requests`);
        },
        (frame, components, where) => checkFrame(scenario, frame, components, where),
      );

      assert.equal(draws, tape.length, 'Consumed the complete random tape');
      assert.equal(intervals, fixture.intervals.length, 'Consumed the complete recording');
    });
  }
}
