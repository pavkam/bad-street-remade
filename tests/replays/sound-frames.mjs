import { GameParameters } from '../../dist/game/parameters.js';
import { UPDATES_PER_FRAME } from '../../dist/game/clock.js';
import { startedCue } from '../adapters/audio-cue.mjs';
import { selectorOfCue } from '../adapters/recorded/cue-numbers.mjs';
import { FROZEN_STAGE_CARD_UPDATES } from '../adapters/recorded/frozen-stage-card.mjs';

// The sound of a tape frame by frame, as both sides keep it: per stage frame the cue selected, the cue
// the sequencer has started (the original's data cells 0x7631 and 0x7632; the game's ScorePlayer.current
// and .started) and the passes of the main loop (one render and pace each) since the last stage frame
// or since the stage was set up. Equal frames in a row are one run: [selected, started, passes, frames],
// kept as the text encodeRuns gives.

/** The runs as one line of text, "selected.started.passesxframes" for each, so the fixture stays small. */
export function encodeRuns(runs) {
  return runs
    .map(([selected, started, passes, frames]) => `${selected}.${started}.${passes}x${frames}`)
    .join(' ');
}

/** Collects the rows of a run as runs. */
export function soundRuns() {
  const runs = [];

  return {
    row(selected, started, passes) {
      const last = runs.at(-1);

      if (last && last[0] === selected && last[1] === started && last[2] === passes) {
        last[3]++;
      } else {
        runs.push([selected, started, passes, 1]);
      }
    },
    get runs() {
      return runs;
    },
  };
}

/**
 * What watches a replay of the game for its sound: pass `inspectFrame` and `onBoundary` to
 * `replayInput`, then read `encoded()`.
 */
export function soundWatcher() {
  const cues = soundRuns();
  // The replays hold the frozen controller's longer "STAGE n" card (withFrozenStageCard), which the
  // original does not: its passes are not the original's, so they are taken out of the count.
  const frozenCardPasses =
    (FROZEN_STAGE_CARD_UPDATES - GameParameters.stage.startMessageUpdates) / UPDATES_PER_FRAME;
  let passes = 0;
  let cardPending = false;

  return {
    inspectFrame(frame, components) {
      cues.row(
        selectorOfCue(components.audio.playing),
        selectorOfCue(startedCue(components.audio)),
        cardPending ? passes - frozenCardPasses : passes,
      );
      passes = 0;
      cardPending = false;
    },
    onBoundary(name) {
      // A pass of the main loop is one render of the entity scene (and its pace); a shake's
      // extra picture is drawn inside it.
      if (name === 'frame.before') {
        passes++;
      } else if (name === 'stage.setup') {
        passes = 0;
        cardPending = true;
      }
    },
    encoded: () => encodeRuns(cues.runs),
  };
}
