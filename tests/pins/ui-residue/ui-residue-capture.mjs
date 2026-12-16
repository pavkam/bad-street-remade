import { deviceNamed, setRecordedDevice } from '../../adapters/recorded/recorded-menu.mjs';
// Serves ui-residue.json and screen-text.json: the menu, HUD and card tiles as the original wrote them (via adapters/session-probe.mjs).
import { createHash } from 'node:crypto';
import palette from '../../../dist/game/rendering/compiled-palette.js';
import { rowsWithSpare } from '../../adapters/spare-row.mjs';
import { gameWithRecordedPenalties } from '../../adapters/recorded/recorded-restart-points.mjs';
import { recordedLaneBaselines } from '../../adapters/recorded/recorded-variants.mjs';
import { STREET_ROW } from '../../../dist/game/entities/playfield.js';
import { installUnreachableCues, startCue, startedCue } from '../../adapters/audio-cue.mjs';
import * as soundCues from '../../../dist/game/audio/sound-cues.js';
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
} from '../../adapters/session-probe.mjs';
import { GameComponents } from '../../../dist/game/components.js';
import { GameParameters } from '../../../dist/game/parameters.js';
import { TEXT_GRID } from '../../../dist/game/ui/hud-layout.js';
import { highScoreTable } from '../../../dist/game/ui/screen-text.js';
import { BUNDLED_ARTWORK } from '../../../dist/resources.js';
import { inPoseOrder } from '../../adapters/artwork.mjs';
import { RECORDED_HALF } from '../../graphics.mjs';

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

function audio() {
  installUnreachableCues(soundCues);
  const traces = {};

  for (let cue = 1; cue <= 23; cue++) {
    const fresh = new GameComponents({ randomInteger: () => 0 });
    const rows = [];

    startCue(fresh.audio, cue);

    for (let step = 0; step < 160; step++) {
      fresh.audio.advanceStep();
      rows.push([
        selectorOfCue(fresh.audio.playing),
        selectorOfCue(startedCue(fresh.audio)),
        Object.values(fresh.audio.signals).map(({ frequencyHz, triggered }) => [
          frequencyHz,
          triggered,
        ]),
      ]);
    }

    traces[cue] = sha(rows);
  }

  return { priorities: recordedPriorities(soundCues), traces };
}

function controls() {
  const game = new GameComponents({ randomInteger: () => 0 });
  const random = lcg(393);
  const rows = [];

  for (let device = 0; device < 2; device++) {
    setRecordedDevice(game.input, deviceNamed(device));

    for (let read = 0; read < 600; read++) {
      const raw = random(256);
      const source = activeLowSource(() => raw);
      const reading = pollControls(game.input, source);

      rows.push([
        device,
        raw,
        reading,
        playerControlsOf(game.input).map(({ fire, controls }) => [fire, controls]),
        game.input.controls.attack,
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
        game.session,
        () => {},
        () => {},
      );
      limits.push([variant, checkpoint, game.session.stageSecondsRemaining]);
    }
  }

  const chain = [];

  game.session.furthestStreetId = 0;
  game.session.active.streetId = 1;
  game.session.active.stageNumber = 1;

  for (let hop = 0; hop < 14; hop++) {
    game.session.advanceStageState();
    chain.push([
      // The pin stores the street id under its original key, `variant`.
      { variant: game.session.active.streetId },
      game.session.furthestStreetId,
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
      const game = new GameComponents({ randomInteger: () => 0 });
      const queue = [...keys];
      let polls = 0;
      let lastKey;
      const services = {
        async renderFrame() {},
        beginScreen: () => game.beginScreen(),
        async waitWithSceneUpdates() {
          return 'continue';
        },
        async checkAttractExit() {
          return false;
        },
        pollKey: () => undefined,
        readNameKey: () => {
          lastKey = polls++ > 4000 ? undefined : queue.shift();

          return lastKey;
        },
        readFire: () => false,
        async yieldInput() {},
      };

      game.session.playerCount = 1;
      game.session.active.score = points;
      // The entry the screen took (none when the score does not rank): the original's cells kept its end.
      let entry;
      const collect = game.highScores.collectHighScoreName.bind(game.highScores);

      game.highScores.collectHighScoreName = async (...taking) =>
        (entry = await collect(...taking));
      const result = await game.highScores.runHighScoreScreen(services, game.session.active.score);

      outcomes.push([
        points,
        name,
        { returnToMenu: result.step === 'to-menu', inserted: result.inserted },
        rowsWithSpare(game.highScores.table).map(({ score, name: letters }) => [
          entryScoreOf({ score }),
          nameTilesOf(letters),
        ]),
        (highScoreTable.firstRow + (entry?.rank ?? highScoreTable.ranks)) * TEXT_GRID.columns +
          highScoreTable.rankColumn,
        entryTimeoutOf(entry),
        entry?.letters ?? 0,
        // The last key the original read: the one the entry took last, or the timeout it ran out on.
        entry?.idlePolls === GameParameters.highScores.nameEntryIdlePolls
          ? 'timeout'
          : (lastKey ?? null),
      ]);
    }
  }

  return sha(outcomes);
}

function artwork() {
  const decoded = BUNDLED_ARTWORK;

  return {
    title: {
      [RECORDED_HALF]: [
        decoded.title.width,
        decoded.title.height,
        // The pinned title and glyph pictures carried the sixteen and the two colours they use.
        palette.colours.slice(0, 16),
        sha([...decoded.title.pixels]),
      ],
    },
    glyphs: sha(decoded.glyphs.map((glyph) => [palette.colours.slice(0, 2), [...glyph.pixels]])),
    sprites: sha(
      inPoseOrder(decoded.sprites).map((sprite) => [
        sprite.width,
        sprite.height,
        sprite.palette,
        [...sprite.pixels],
      ]),
    ),
    splash: sha([...decoded.splash.pixels]),
  };
}

export async function captureUiResidue() {
  return {
    audio: audio(),
    controls: controls(),
    players: players(),
    highScores: await highScores(),
    artwork: artwork(),
  };
}
