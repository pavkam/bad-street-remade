// Serves session-rules.json: awards and bonus lives, the time bonus, the stage clock and what a stage's end
// does to the session, in the game's terms.
import { createHash } from 'node:crypto';
import { STEP_MS } from '../../../dist/timing.js';
import { NO_OUTPUT } from '../../../dist/audio/index.js';
import { extraLife, streetTheme } from '../../../dist/sounds/index.js';
import { game as createGame } from '../../../dist/game/game.js';
import { SHIPPED_STREETS } from '../../../dist/streets/shipped-streets.js';
import { stageOutcomeOf, useMode } from '../../adapters/session-probe.mjs';
import { bringIn } from '../../adapters/street-units.mjs';

/** The numbers the fixture holds for silence, the theme and the award fanfare. */
const HEARD = new Map([
  [undefined, 0],
  [streetTheme, 1],
  [extraLife, 4],
]);

const sha = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export async function sessionRuleScenarios() {
  return {
    awards: awardMatrix(),
    stageClockStart: stageClockStart(),
    stageClockTicks: stageClockTicks(),
    lifecycle: await lifecycle(),
    timeBonus: timeBonusMatrix(),
  };
}

/** The time bonus over lives, scores and seconds: the score, lives, sound and lives redrawn after. */
function timeBonusMatrix() {
  const scores = [
    0, 1, 7, 99, 7_777, 9_999, 49_990, 49_997, 49_999, 99_900, 99_997, 99_999, 100_000, 123_456,
    999_999,
  ];
  const rows = [];

  for (let lives = 0; lives <= 5; lives++) {
    for (const score of scores) {
      for (const seconds of [0, 1, 7, 9, 10, 45, 99, 100, 123, 300]) {
        const { game, heardLast } = listenedGame();
        let bonusLives = 0;
        const award = game.session.award.bind(game.session);

        game.session.award = (points) => {
          const bonusLife = award(points);

          bonusLives += bonusLife ? 1 : 0;

          return bonusLife;
        };

        game.session.active.lives = lives;
        game.session.active.score = score;
        game.session.secondsRemaining = seconds;
        game.session.awardTimeBonus(game.session.secondsRemaining);

        rows.push([
          lives,
          score,
          seconds,
          game.session.active.score,
          game.session.active.lives,
          HEARD.get(heardLast()),
          bonusLives,
        ]);
      }
    }
  }

  return { rows: rows.length, digest: sha(rows) };
}

/** A game that remembers the newest cue asked for; `heardLast` is it, else the theme once it has started. */
function listenedGame() {
  let newest;
  const game = createGame({ speaker: { ...NO_OUTPUT, play: (cue) => (newest = cue) } });

  return {
    game,
    heardLast: () => newest ?? (game.audio.musicPlaying ? streetTheme : undefined),
  };
}

function awardMatrix() {
  const rows = [];
  const starts = [0, 90, 9_990, 49_950, 49_990, 49_999, 99_990, 99_999, 100_000];

  for (const points of [10, 50, 100, 200, 300, 500, 1000, 1500, 2500, 5000]) {
    for (const lives of [0, 3, 4, 5]) {
      for (const start of starts) {
        const { game, heardLast } = listenedGame();

        game.session.active.lives = lives;
        game.session.active.score = start;
        const bonusLife = game.session.award(points);

        rows.push([
          points,
          lives,
          start,
          game.session.active.score,
          bonusLife,
          game.session.active.lives,
          HEARD.get(heardLast()),
        ]);
      }
    }
  }

  return { rows: rows.length, digest: sha(rows) };
}

/** The seconds each street's restart points start the clock with: the first four places, where a street has them. */
function stageClockStart() {
  const rows = [];

  for (const [index, street] of SHIPPED_STREETS.entries()) {
    for (let checkpoint = 0; checkpoint <= 3; checkpoint++) {
      if (street.restartAt(checkpoint) !== undefined) {
        const game = createGame();

        game.session.startClock(street.secondsFrom(checkpoint));
        rows.push([index + 1, checkpoint, game.session.secondsRemaining]);
      }
    }
  }

  return rows;
}

function stageClockTicks() {
  const rows = [];

  for (const seconds of [0, 1, 9, 10, 11, 100, 101, 120]) {
    for (const players of [0, 1]) {
      for (const health of [0, 1, 5, 10]) {
        const game = createGame();

        useMode(game, players);
        const {
          session,
          playfield: { units },
        } = game;
        const { player } = units;
        const trace = [];

        session.secondsRemaining = seconds;
        player.health = health;

        for (let frame = 0; frame < 157; frame++) {
          if (!session.isDemo) {
            game.playfield.stamina(session.updateClock());
          }

          if (frame % 25 === 0) {
            trace.push([
              session.secondsRemaining,
              Math.round(session.millisecondsToNextSecond / STEP_MS),
              player.health,
            ]);
          }
        }

        rows.push([seconds, players, health, trace]);
      }
    }
  }

  return { rows: rows.length, digest: sha(rows) };
}

/** The stage's state at its end: still held, finished, or clearing with so many frames of delay left. */
const COMPLETIONS = [
  { stage: 'clearing', clearDelayLeft: 0 },
  { stage: 'clearing', clearDelayLeft: 1 },
  { stage: 'held', clearDelayLeft: 0 },
  { stage: 'finished', clearDelayLeft: 0 },
];

async function lifecycle() {
  const rows = [];

  for (const key of [undefined, '1']) {
    for (const playing of [false, true]) {
      for (const players of [0, 1]) {
        for (const lives of [1, 2, 5]) {
          for (const completion of COMPLETIONS) {
            for (const heldAtEnd of [false, true]) {
              const game = createGame();

              useMode(game, players);
              const { session, playfield } = game;
              const calls = [];

              session.active.lives = lives;
              Object.assign(session.active, {
                stage: completion.stage,
                clearMillisecondsLeft: completion.clearDelayLeft * STEP_MS,
              });
              session.active.checkpoint = 2;

              // The player is in the street or he is not.
              if (playing) {
                bringIn(game, 'player');
              }

              if (heldAtEnd) {
                playfield.encounter.state.scrollGate = 'background-held';
              } else {
                playfield.encounter.state.scrollGate = 'scrolling';
              }

              playfield.encounter.state.finished = true;
              const outcome = await stageOutcomeOf(game, {
                pollKey: () => key,
                redrawLives: () => calls.push('lives'),
                markTimerTilesDirty: () => calls.push('timer'),
                enterHighScore: async () => {
                  calls.push('high-score');

                  return { returnToMenu: false };
                },
              });

              rows.push([
                [key ?? null, playing, players, lives, completion, heldAtEnd],
                outcome,
                calls.join(),
                [
                  session.active.stage,
                  Math.round(session.active.clearMillisecondsLeft / STEP_MS),
                  session.active.checkpoint,
                ],
                session.active.lives,
                game.playfield.camera.streetEdgeHeld,
              ]);
            }
          }
        }
      }
    }
  }

  return { rows: rows.length, digest: sha(rows) };
}
