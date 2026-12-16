import { selectorOfCue } from '../../adapters/recorded/cue-numbers.mjs';
// Serves session-rules.json: lives, progress, player switching and the stage counter (via adapters/session-probe.mjs).
import { trackHitResponse } from '../../adapters/recorded/dos-hit-response.mjs';
import { createHash } from 'node:crypto';
import { gameWithRecordedPenalties } from '../../adapters/recorded/recorded-restart-points.mjs';
import { trackCompletion } from '../../adapters/stage-completion.mjs';
import { GameComponents } from '../../../dist/game/components.js';
import { resetSessionWorkspace } from '../../../dist/game/session/reset.js';
import { EntityKind } from '../../../dist/game/entities/kinds.js';
import {
  additionOf,
  boundaryResponseHeldOf,
  entryScoreOf,
  leaderCharactersOf,
  nameTilesOf,
  progressOf,
  responseCountOf,
  scoreOf,
  secondsOf,
  setProgress,
  setScore,
  setSeconds,
} from '../../adapters/session-probe.mjs';

const sha = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

/** Every scenario returns plain numbers or digests so any storage layout can reproduce them. */
export async function sessionRuleScenarios() {
  return {
    timeBonus: timeBonusMatrix(),
    awards: awardMatrix(),
    stageClockStart: stageClockStart(),
    stageClockTicks: stageClockTicks(),
    playerAlternation: playerAlternation(),
    lifecycle: await lifecycle(),
    highScoreInsertion: await highScoreInsertion(),
    hudScore: hudScore(),
    sessionInitialization: sessionInitialization(),
    resetToMenu: resetToMenu(),
  };
}

function timeBonusMatrix() {
  const scores = [
    0, 1, 7, 99, 7_777, 9_999, 49_990, 49_997, 49_999, 99_900, 99_997, 99_999, 100_000, 123_456,
    999_999,
  ].map((points) => Number.parseInt(String(points), 16));
  const rows = [];

  // Player 0 has no panel, so the lives bar is never drawn and the ten rounds always complete.
  for (const player of [0, 1, 2]) {
    for (let lives = 0; lives <= 5; lives++) {
      for (const score of scores) {
        for (const seconds of [0, 1, 7, 9, 10, 45, 99, 100, 123, 300]) {
          const game = new GameComponents();
          let redraws = 0;

          game.session.activePlayerOrdinal = player;
          game.session.active.lives = lives;
          setScore(game.session.active, score);
          setSeconds(game.session, seconds);
          game.score.awardTimeBonus(game.session.stageSecondsRemaining, () => {
            redraws++;

            return game.hud.drawActivePlayerLives();
          });
          rows.push([
            player,
            lives,
            score,
            seconds,
            scoreOf(game.session.active),
            game.session.active.lives,
            selectorOfCue(game.audio.playing),
            redraws,
          ]);
        }
      }
    }
  }

  return { rows: rows.length, digest: sha(rows) };
}

function awardMatrix() {
  const rows = [];
  const starts = [0, 0x90, 0x9990, 0x49_950, 0x49_990, 0x49_999, 0x99_990, 0x99_999, 0x100_000];

  for (const points of [10, 50, 100, 200, 300, 500, 1000, 1500, 2500, 5000]) {
    for (const lives of [0, 3, 4, 5]) {
      for (const start of starts) {
        const game = new GameComponents();
        let redraws = 0;

        game.session.active.lives = lives;
        setScore(game.session.active, start);
        const low = (((points % 100) / 10) | 0) * 16 + (points % 10);
        const middle = ((Math.floor(points / 100) / 10) | 0) * 16 + (Math.floor(points / 100) % 10);
        const result = game.score.award(additionOf({ low, middle }), () => redraws++);

        rows.push([
          points,
          lives,
          start,
          scoreOf(game.session.active),
          result.bonusLife,
          result.lives,
          selectorOfCue(game.audio.playing),
          redraws,
        ]);
      }
    }
  }

  return { rows: rows.length, digest: sha(rows) };
}

function stageClockStart() {
  const rows = [];

  for (let variant = 1; variant <= 10; variant++) {
    for (let checkpoint = 0; checkpoint <= 3; checkpoint++) {
      const game = gameWithRecordedPenalties();
      const calls = [];

      Object.assign(game.session.active, { streetId: variant, checkpoint });
      game.session.initializeStageTimerDigits(
        () => calls.push('dirty'),
        () => calls.push('draw'),
      );
      rows.push([variant, checkpoint, secondsOf(game.session), calls.join()]);
    }
  }

  return rows;
}

function stageClockTicks() {
  const rows = [];

  for (const seconds of [0, 1, 9, 10, 11, 100, 101, 120]) {
    for (const players of [0, 1, 2]) {
      for (const health of [0, 1, 5, 10]) {
        const game = new GameComponents();
        const { session, entities } = game;
        const player = entities.items[entities.playerEntitySlot];
        const trace = [];
        let finished = 0;

        session.playerCount = players;
        setSeconds(session, seconds);
        player.health = health;

        for (let tick = 0; tick < 50 * 3 + 7; tick++) {
          session.updateStageClock(() => finished++);

          if (tick % 25 === 0) {
            trace.push([secondsOf(session), session.updatesToNextStageSecond, player.health]);
          }
        }

        rows.push([seconds, players, health, finished, trace]);
      }
    }
  }

  return { rows: rows.length, digest: sha(rows) };
}

function playerAlternation() {
  const rows = [];

  for (const players of [1, 2]) {
    for (const alternateLives of [0, 3]) {
      for (const ordinal of [1, 2]) {
        const game = new GameComponents();
        const { session } = game;

        session.playerCount = players;
        session.activePlayerOrdinal = ordinal;
        Object.assign(session.active, {
          lives: 4,
          streetId: 3,
          checkpoint: 1,
        });
        setProgress(session.active, 6);
        setScore(session.active, 0x1_234);
        Object.assign(session.alternate, {
          lives: alternateLives,
          streetId: 5,
        });
        setProgress(session.alternate, 9);
        setScore(session.alternate, 0x77_700);
        const switched = session.switchPlayerState();

        rows.push([
          players,
          alternateLives,
          ordinal,
          switched,
          session.activePlayerOrdinal,
          session.active.lives,
          progressOf(session.active),
          session.active.streetId,
          scoreOf(session.active),
          session.alternate.lives,
          progressOf(session.alternate),
          session.alternate.streetId,
          scoreOf(session.alternate),
        ]);
      }
    }
  }

  return rows;
}

function lifecycle() {
  const rows = [];
  const scripts = [];

  for (const key of [undefined, '1']) {
    for (const playing of [false, true]) {
      for (const players of [0, 1, 2]) {
        for (const lives of [1, 2, 5]) {
          for (const alternateLives of [0, 3]) {
            for (const countdown of [0, 1, 0x80, 0xff]) {
              for (const gate of ['scrolling', 'background-held']) {
                scripts.push({ key, playing, players, lives, alternateLives, countdown, gate });
              }
            }
          }
        }
      }
    }
  }

  return (async () => {
    for (const script of scripts) {
      const game = new GameComponents();

      trackHitResponse(game);
      const { session, entities, stage, renderer } = game;
      const calls = [];

      session.playerCount = script.players;
      session.activePlayerOrdinal = 1;
      session.active.lives = script.lives;
      session.alternate.lives = script.alternateLives;
      const recorded = trackCompletion(session, script.countdown);

      session.active.checkpoint = 2;
      entities.items[entities.playerEntitySlot].role = script.playing
        ? EntityKind.Player
        : undefined;
      stage.encounter.scrollGate = script.gate;
      stage.encounter.finished = true;
      const outcome = await session.stageOutcome({
        pollKey: () => script.key,
        redrawLives: () => calls.push('lives'),
        markTimerTilesDirty: () => calls.push('timer'),
        streetHeldAtEnd: () => stage.heldAtEnd,
        enterHighScore: async () => {
          calls.push('high-score');

          return { returnToMenu: false };
        },
      });

      rows.push([
        Object.values(script),
        outcome,
        calls.join(),
        session.active.lives,
        session.alternate.lives,
        session.activePlayerOrdinal,
        recorded.byte(),
        session.active.checkpoint,
        boundaryResponseHeldOf(renderer),
        responseCountOf(renderer),
      ]);
    }

    return { rows: rows.length, digest: sha(rows) };
  })();
}

async function highScoreInsertion() {
  const rows = [];

  for (const attract of [false, true]) {
    for (const score of [0, 1, 0x9_820, 0x9_821, 0x12_3456, 0x99_9999]) {
      for (const waitsReturn of [false, true]) {
        const game = new GameComponents();
        const { session, highScores, renderer } = game;
        let fire = 0;
        let waits = 0;

        session.mode = attract ? { kind: 'attract' } : { kind: 'players', count: 1 };
        setScore(session.active, score);
        const result = await highScores.runHighScoreScreen({
          renderFrame: async () => {},
          loadScene: (color) => game.scenes.loadSceneResourceAndResetViewport(color),
          waitWithSceneUpdates: async () => ++waits === 5 && waitsReturn,
          checkAttractExit: async () => false,
          pollKey: () => undefined,
          readNameKey: () => undefined,
          // Released first, then pressed to accept the highlighted entry, then released.
          readFire: () => ++fire === 2,
          yieldInput: async () => {},
        });

        rows.push([
          attract,
          score,
          waitsReturn,
          result,
          waits,
          scoreOf(session.active),
          highScores.entries.map(entryScoreOf),
          highScores.entries.map((entry) => nameTilesOf(entry.name).join(':')),
          sha([...renderer.primaryTiles]),
        ]);
      }
    }
  }

  return { rows: rows.length, digest: sha(rows) };
}

function hudScore() {
  const rows = [];

  for (const ordinal of [0, 1, 2]) {
    for (const score of [0, 5, 0x10, 0x1_234, 0x45_2301, 0x99_9999, 0x0a_0b0c]) {
      for (const players of [0, 1, 2]) {
        const game = new GameComponents();
        const { session, hud, renderer, labels } = game;

        session.playerCount = players;
        session.activePlayerOrdinal = ordinal;
        setScore(session.active, score);
        hud.drawActivePlayerScore();
        hud.drawHighScoreLeader();
        rows.push([
          ordinal,
          score,
          players,
          leaderCharactersOf(labels),
          sha([...renderer.primaryTiles]),
        ]);
      }
    }
  }

  return { rows: rows.length, digest: sha(rows) };
}

function sessionInitialization() {
  const rows = [];

  for (const players of [0, 1, 2]) {
    const game = new GameComponents();
    const { session, hud, renderer } = game;

    session.playerCount = players;
    setScore(session.active, 0x12_3456);
    setScore(session.alternate, 0x65_4321);
    setSeconds(session, 321);
    hud.initializePlayerSessionState();
    rows.push([
      players,
      session.active.lives,
      session.alternate.lives,
      scoreOf(session.active),
      scoreOf(session.alternate),
      session.activePlayerOrdinal,
      secondsOf(session),
      sha([...renderer.primaryTiles]),
    ]);
  }

  return rows;
}

function resetToMenu() {
  const game = new GameComponents();
  const { session, hud } = game;

  setScore(session.active, 0x12_3456);
  setScore(session.alternate, 0x65_4321);
  setSeconds(session, 321);
  session.active.lives = 3;
  session.alternate.lives = 2;
  session.activePlayerOrdinal = 2;
  session.playerCount = 2;
  hud.warningCountdown = 4;
  resetSessionWorkspace(game);

  return [
    scoreOf(session.active),
    scoreOf(session.alternate),
    secondsOf(session),
    session.active.lives,
    session.alternate.lives,
    session.activePlayerOrdinal,
    session.playerCount,
    hud.warningCountdown,
  ];
}
