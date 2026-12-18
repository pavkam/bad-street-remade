// Serves ui-residue.json: the sound cues as played (in the cue's recorded numbers, while the sound is
// worked on elsewhere), the streets a player walks through from the first, and the high-score entry.
import { withRecordedSound } from '../../adapters/recorded/recorded-sound.mjs';
import { createHash } from 'node:crypto';
import { rowsWithSpare } from '../../adapters/spare-row.mjs';
import {
  advanceStep,
  offeredByVoices,
  soundsOf,
  startCue,
  startedCue,
} from '../../adapters/audio-cue.mjs';
import { recordedPriorities, selectorOfCue } from '../../adapters/recorded/cue-numbers.mjs';
import { useMode } from '../../adapters/session-probe.mjs';
import { game as createGame } from '../../../dist/game/game.js';
import { runHighScoreScreen } from '../../adapters/high-score-screen.mjs';

const sha = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

const HERTZ_PER_UNIT = 0.061133012491096164;

async function audio() {
  const sounds = await soundsOf('.');
  const traces = {};

  for (let cue = 1; cue <= 23; cue++) {
    const fresh = withRecordedSound(createGame({ randomInteger: () => 0 }));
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

/** Fourteen streets entered one after another from the first: what the player and the menu hold. */
function streets() {
  const game = createGame({ randomInteger: () => 0 });
  const chain = [];

  game.session.active.streetId = 1;
  game.session.active.stageNumber = 1;

  for (let hop = 0; hop < 14; hop++) {
    game.stagePlay.enterNextStreet();
    chain.push([
      game.session.active.streetId,
      game.lobby.menu.furthestStreetId,
      game.session.active.earnsTimeBonus,
      game.session.active.stageNumber,
    ]);
  }

  return chain;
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
      const game = createGame({ randomInteger: () => 0 });
      const queue = [...keys];
      let polls = 0;
      const services = {
        async renderFrame() {},
        async waitFrames() {
          return 'continue';
        },
        pollKey: () => undefined,
        readNameKey: () => (polls++ > 4000 ? undefined : queue.shift()),
        readFire: () => false,
        async yieldInput() {},
      };

      useMode(game, 1);
      game.session.active.score = points;
      const { outcome, entry } = await runHighScoreScreen(game, services, points);

      outcomes.push([
        points,
        name,
        outcome,
        rowsWithSpare(game.highScores).map(({ score, name: letters }) => [score, letters]),
        entry === undefined
          ? null
          : { rank: entry.rank, letters: entry.field.letters, idlePolls: entry.field.idlePolls },
      ]);
    }
  }

  return sha(outcomes);
}

export async function captureUiResidue() {
  return {
    audio: await audio(),
    streets: streets(),
    highScores: await highScores(),
  };
}
