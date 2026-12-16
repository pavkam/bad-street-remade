import { streetById } from '../../dist/game/streets/street.js';
import { setScrollGate } from '../adapters/engine-views.mjs';
import assert from 'node:assert/strict';
import { hitResponseOf } from '../adapters/recorded/dos-hit-response.mjs';
import { assignPlayerState } from '../adapters/session-probe.mjs';
import { BadstrGame } from '../../dist/game/controller.js';
import { BUNDLED_ARTWORK } from '../../dist/resources.js';
import { cameraInput, cameraRecording } from './camera-route.mjs';
import { replayClock } from './clock.mjs';
import { entryState } from './scenarios.mjs';
import { PICTURES } from './picture-mode.mjs';
import { replayCanvas } from './visible.mjs';
import { recordedStreet } from '../adapters/recorded/recorded-streets.mjs';
import { withSceneryDraws } from '../adapters/recorded/dos-scenery-draws.mjs';
import { withFrozenStageCard } from '../adapters/recorded/frozen-stage-card.mjs';
import { withRecordedMenu } from '../adapters/recorded/recorded-menu.mjs';

const artwork = BUNDLED_ARTWORK;

/** The segment of a recording as compared: without pictures, without the digests of the pictures. */
function viewOf(segment, pictures) {
  if (pictures) {
    return segment;
  }

  return Object.fromEntries(
    Object.entries(segment).filter(([key]) => key !== 'viewport' && key !== 'playfield'),
  );
}

export async function verifyCameraRoute(expected, inputAt = cameraInput, pictures = PICTURES) {
  const { level, checkpoint } = expected;
  let menuSteps = checkpoint === 0 && level <= 3 ? level - 1 : 0;
  const clock = replayClock();
  const recording = cameraRecording();
  let frame = 0;
  let started = false;
  let draw = 0;
  let segment = 0;
  let bootFrames = 0;
  const prefilled = Symbol('playable viewport');
  const label = `level ${level} checkpoint ${checkpoint}`;
  const canvas = pictures
    ? replayCanvas((image) => recording.display(image.data, clock.readTick()))
    : undefined;
  const game = new BadstrGame(artwork, {
    clock,
    randomInteger(bound) {
      const sample = expected.draws[draw++];

      assert.ok(sample, `${label} after frame ${frame}: unexpected random request ${draw}`);
      assert.deepEqual([frame, bound], sample.slice(0, 2), `${label} random request ${draw}`);

      return sample[2];
    },
    speaker: { playTone() {}, playNoise() {}, silence() {} },
    async waitMilliseconds() {},
    async yieldInput() {
      assert.fail(`${label}: unexpected input wait`);
    },
    present(picture) {
      if (started && canvas) {
        canvas.present(picture);
      } else if (started) {
        recording.display(undefined, clock.readTick());
      }
    },
    onBoundary(name, current) {
      const { camera } = current.components;

      if (name === 'menu.ready') {
        if (menuSteps-- > 0) {
          current.keyboard.press('Digit1', '1');
        } else {
          current.keyboard.press('Digit4', '4');
        }
      }

      if (name === 'stage.setup') {
        assignPlayerState(current.components.session.active, entryState({ level, checkpoint }));
      }

      if (name === 'frame.before' && !started) {
        assert.ok(++bootFrames < 400, `${label}: no first prefill frame`);
      }

      if (name === 'frame.before' && !started && camera.stepUnits === 8) {
        assert.equal(camera.worldColumn, expected.origin, `${label} checkpoint origin`);
        assert.equal(
          recordedStreet(streetById(current.components.streets, level)).backgroundLayout,
          expected.layout,
          `${label} layout`,
        );
        assert.equal(current.components.session.active.streetId, level);
        assert.equal(current.components.session.active.checkpoint, checkpoint);
        started = true;
      }

      if (name === 'frame.after' && started) {
        observe();

        if (frame === 40) {
          throw prefilled;
        }
      }
    },
  });

  withSceneryDraws(game.components);
  withFrozenStageCard(game);
  withRecordedMenu(game);
  const { streetRun, camera, stage } = game.components;

  function observe() {
    frame++;
    const gate =
      stage.encounter.scrollGate === 'scrolling'
        ? 'open'
        : stage.encounter.scrollGate === 'background-held'
          ? 'end'
          : 'paused';

    recording.frame(
      frame,
      clock.readTick(),
      camera.worldColumn,
      camera.phaseUnits,
      gate,
      camera.stepUnits,
    );

    if (frame === expected.firstHold.frame || frame === recording.firstHold?.frame) {
      assert.deepEqual(
        recording.firstHold,
        expected.firstHold,
        `${label} street end at frame ${frame}`,
      );
    }

    if (recording.segments.length > segment) {
      const actual = recording.segments[segment];
      const start = segment > 0 ? expected.segments[segment - 1].frame + 1 : 1;
      const where = `${label} camera frames ${start}–${frame}, column ${camera.worldColumn}`;

      assert.deepEqual(
        viewOf(actual, pictures),
        viewOf(expected.segments[segment], pictures),
        where,
      );
      segment++;
    }
  }

  try {
    try {
      await game.run();
      assert.fail(`${label}: ended before prefill`);
    } catch (error) {
      if (error !== prefilled) {
        throw error;
      }
    }

    // Keep the prefilled scene intact and run the same background-stream and
    // paced scene update calls that the original executes at 1DA6h/1DABh.
    while (frame < expected.segments.at(-1).frame) {
      const input = inputAt(frame + 1);

      if (input.step !== undefined) {
        camera.stepUnits = input.step;
      }

      if (input.pause !== undefined) {
        setScrollGate(stage.encounter, input.pause ? 'encounter-paused' : 'scrolling');
      }

      if (input.impact) {
        hitResponseOf(game.components).request(3);
      }

      streetRun.holdAtStreetEnd();
      await game.waitWithSceneUpdates(0);
    }

    assert.equal(segment, expected.segments.length, `${label} completed intervals`);
    assert.equal(draw, expected.draws.length, `${label} random count`);
  } finally {
    await canvas?.dispose();
  }
}
