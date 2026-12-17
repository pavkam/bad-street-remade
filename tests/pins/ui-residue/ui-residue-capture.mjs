import { withRecordedSound } from '../../adapters/recorded/recorded-sound.mjs';
import { deviceNamed, setRecordedDevice } from '../../adapters/recorded/recorded-menu.mjs';
// Serves ui-residue.json and screen-text.json: the menu, HUD and card tiles as the original wrote them (via adapters/session-probe.mjs).
import { createHash } from 'node:crypto';
import { rowsWithSpare } from '../../adapters/spare-row.mjs';
import { gameWithRecordedPenalties } from '../../adapters/recorded/recorded-restart-points.mjs';
import { recordedLaneBaselines } from '../../adapters/recorded/recorded-variants.mjs';
import { STREET_ROW } from '../../../dist/streets/landmarks.js';
import {
  advanceStep,
  offeredByVoices,
  soundsOf,
  startCue,
  startedCue,
} from '../../adapters/audio-cue.mjs';
import { recordedPriorities, selectorOfCue } from '../../adapters/recorded/cue-numbers.mjs';
import {
  activeLowSource,
  directionConflictTable,
  entryScoreOf,
  entryTimeoutOf,
  initializeStageTimerDigitsOf,
  menuStageOf,
  nameTilesOf,
  playerControlsOf,
  pollControls,
  progressOf,
  useMode,
} from '../../adapters/session-probe.mjs';
import { Game } from '../../../dist/game/game.js';
import { NAME_ENTRY_IDLE_POLLS } from '../../../dist/lobby/high-score-screen.js';
import { runHighScoreScreen } from '../../adapters/high-score-screen.mjs';
import { CELLS_ACROSS } from '../../adapters/recorded/text-cells.mjs';

/** Where the recorded table had its ranks, in cells. */
const RANKS = { firstRow: 10, count: 10, column: 7 };

// Records the audio priorities and cue playback, control decoding, player lifecycle numbers, the
// high-score entry flow and the decoded artwork palettes, so their numeric operands can be named
// without changing an outcome.
const sha = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

function lcg(seed) {
  let state = seed >>> 0;

  return (limit) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

    return Math.floor((state / 2 ** 32) * limit);
  };
}

const HERTZ_PER_UNIT = 0.061133012491096164;

async function audio() {
  const sounds = await soundsOf('.');
  const traces = {};

  for (let cue = 1; cue <= 23; cue++) {
    const fresh = withRecordedSound(new Game({ randomInteger: () => 0 }));
    const rows = [];

    startCue(fresh.audio, sounds(cue));

    for (let step = 0; step < 160; step++) {
      advanceStep(fresh.audio);
      rows.push([
        selectorOfCue(fresh.audio.playing),
        selectorOfCue(startedCue(fresh.audio)),
        offeredByVoices(fresh.audio).map(({ pitch, struck }) => [pitch * HERTZ_PER_UNIT, struck]),
      ]);
    }

    traces[cue] = sha(rows);
  }

  return { priorities: recordedPriorities(), traces };
}

function controls() {
  const game = new Game({ randomInteger: () => 0 });
  const random = lcg(393);
  const rows = [];

  for (let device = 0; device < 2; device++) {
    setRecordedDevice(game, deviceNamed(device));

    for (let read = 0; read < 600; read++) {
      const raw = random(256);
      const source = activeLowSource(() => raw);
      const reading = pollControls(game, source);

      rows.push([
        device,
        raw,
        reading,
        playerControlsOf(game).map(({ fire, controls }) => [fire, controls]),
        game.readFire(),
        source.activeLow(),
      ]);
    }
  }

  return { conflicts: directionConflictTable(), readings: sha(rows) };
}

function players() {
  const game = gameWithRecordedPenalties(() => 0);

  const lanes = [recordedLaneBaselines(STREET_ROW)];
  const limits = [];

  for (let variant = 1; variant <= 10; variant++) {
    for (let checkpoint = 0; checkpoint < 8; checkpoint++) {
      game.session.active.streetId = variant;
      game.session.active.checkpoint = checkpoint;
      initializeStageTimerDigitsOf(
        game,
        () => {},
        () => {},
      );
      limits.push([variant, checkpoint, game.session.stageSecondsRemaining]);
    }
  }

  const chain = [];

  game.lobby.menu.furthestStreetId = 0;
  game.session.active.streetId = 1;
  game.session.active.stageNumber = 1;

  for (let hop = 0; hop < 14; hop++) {
    game.stagePlay.enterNextStreet();
    chain.push([
      // The pin stores the street id under its original key, `variant`.
      { variant: game.session.active.streetId },
      game.lobby.menu.furthestStreetId,
      progressOf(game.session.active),
      game.session.active.stageNumber,
    ]);
  }

  return {
    lanes,
    limits: sha(limits),
    chain,
    // The original's 20-byte spawn record per player, which the game no longer keeps (nothing reads it).
    spawnMemoryLength: 20,
    menuStageCharacter: menuStageOf({ street: 1 }),
  };
}

async function highScores() {
  const outcomes = [];
  const scripts = {
    typed: ['A', 'B', 'C'],
    short: ['A', '\b', 'B', undefined, undefined],
    empty: [],
    over: ['A', 'B', 'C', 'D', 'E'],
  };

  for (const points of [1, 100, 5000, 99999]) {
    for (const [name, keys] of Object.entries(scripts)) {
      const game = new Game({ randomInteger: () => 0 });
      const queue = [...keys];
      let polls = 0;
      let lastKey;
      const services = {
        async renderFrame() {},
        async waitFrames() {
          return 'continue';
        },
        pollKey: () => undefined,
        readNameKey: () => {
          lastKey = polls++ > 4000 ? undefined : queue.shift();

          return lastKey;
        },
        readFire: () => false,
        async yieldInput() {},
      };

      useMode(game, 1);
      game.session.active.score = points;
      // The entry the screen took (none when the score does not rank): the original's cells kept its end.
      const { outcome, entry } = await runHighScoreScreen(
        game,
        services,
        game.session.active.score,
      );

      outcomes.push([
        points,
        name,
        outcome,
        rowsWithSpare(game.highScores).map(({ score, name: letters }) => [
          entryScoreOf({ score }),
          nameTilesOf(letters),
        ]),
        (RANKS.firstRow + (entry?.rank ?? RANKS.count)) * CELLS_ACROSS + RANKS.column,
        entryTimeoutOf(entry),
        entry?.field.letters ?? 0,
        // The last key the original read: the one the entry took last, or the timeout it ran out on.
        entry?.field.idlePolls === NAME_ENTRY_IDLE_POLLS ? 'timeout' : (lastKey ?? null),
      ]);
    }
  }

  return sha(outcomes);
}

export async function captureUiResidue() {
  return {
    audio: await audio(),
    controls: controls(),
    players: players(),
    highScores: await highScores(),
  };
}
