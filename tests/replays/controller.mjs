import { withRecordedSound } from '../adapters/recorded/recorded-sound.mjs';
import assert from 'node:assert/strict';
import { assignPlayerState } from '../adapters/session-probe.mjs';
import { createHash } from 'node:crypto';
import { BUNDLED_ARTWORK } from '../../dist/artwork/bundled-artwork.js';
import { Game } from '../../dist/game/game.js';
import { BrowserKeyboard } from '../../dist/keyboard/browser-keyboard.js';
import { withSceneryDraws } from '../adapters/recorded/dos-scenery-draws.mjs';
import { withFrozenStageCard } from '../adapters/recorded/frozen-stage-card.mjs';

import { replayClock } from './clock.mjs';
import { assertTapeInput } from './tape-input.mjs';
import { gameObservation, replayCanvas } from './visible.mjs';
import { frameState } from './game-state.mjs';
import { withRecordedMenu } from '../adapters/recorded/recorded-menu.mjs';

const artwork = BUNDLED_ARTWORK;
const FRAMES_PER_INTERVAL = 32;
const characters = { Digit1: '1', Digit4: '4', Enter: '\r' };

function submit(keyboard, code, pressed) {
  if (pressed) {
    keyboard.press(code, characters[code]);
  } else {
    keyboard.release(code);
  }
}

// Start a fresh digest for each interval. Newline delimiters preserve event boundaries.
function eventDigest() {
  const hash = createHash('sha256');

  return {
    write(event) {
      hash.update(JSON.stringify(event)).update('\n');
    },
    bytes(bytes) {
      hash.update(bytes);
    },
    finish() {
      return hash.digest('base64');
    },
  };
}

/** The input a tagged scenario replays: its menu keys and its first entry. */
export async function tapeInputOf(scenario) {
  const { entryState } = await import('./scenarios.mjs');
  const menuSteps = scenario.checkpoint === 0 && scenario.level <= 3 ? scenario.level - 1 : 0;

  return {
    ...scenario,
    finishSpawnSchedule: scenario.finishSpawnSchedule ?? null,
    menuKeys: [...Array(menuSteps).fill('Digit1'), 'Digit4'],
    firstEntry: entryState(scenario),
  };
}

export async function replay(
  scenario,
  drawRandom,
  observe,
  inspectFrame,
  onPresent,
  onBoundary,
  options,
) {
  const input = await tapeInputOf(scenario);

  return replayInput(input, drawRandom, observe, inspectFrame, onPresent, onBoundary, options);
}

// The reference bridge supplies concrete keys and first-entry fields from its frozen checkout.
export async function replayInput(
  input,
  drawRandom,
  observe,
  inspectFrame,
  onPresent,
  onBoundary,
  { pictures = true } = {},
) {
  assertTapeInput(input, { exact: false });
  const complete = Symbol('last replay frame');
  let frame = 0;
  const clock = replayClock();
  let initialized = false;
  let menuIndex = 0;
  let presented = 0;
  let audio = eventDigest();
  let presentations = eventDigest();
  let pixels = eventDigest();
  let state = eventDigest();
  let ownState = eventDigest();
  const location = () =>
    `level ${input.level} ${input.name}, stage frame ${frame}, clock tick ${clock.readTick()}`;
  let lastDisplay;
  // The rules check plays the game without composing a picture: no presenter, no pixel digests.
  const browser = pictures
    ? replayCanvas((image) => {
        presentations.write([clock.readTick(), image.width, image.height]);
        presentations.bytes(image.data);
        lastDisplay = image;
      })
    : undefined;
  const game = new Game(
    { artwork },
    {
      randomInteger(limit) {
        return drawRandom(frame, limit, location());
      },
      clock,
      keyboard: new BrowserKeyboard(),
      speaker: {
        playTone(hz) {
          audio.write([clock.readTick(), 'tone', hz]);
        },
        playNoise({ milliseconds }) {
          audio.write([clock.readTick(), 'noise', milliseconds]);
        },
        silence() {
          audio.write([clock.readTick(), 'silence']);
        },
      },
      async waitMilliseconds() {},
      async yieldInput() {
        assert.fail(`${location()}: unexpected input wait`);
      },
      present(picture) {
        assert.ok(++presented < 6000, `${location()}: presentation budget exhausted`);
        onPresent?.(picture, frame);
        browser?.present(picture);
      },
      onBoundary(name, current) {
        onBoundary?.(name, current);

        if (name === 'menu.ready') {
          const code = input.menuKeys[menuIndex++];

          assert.ok(code, `${location()}: unexpected menu input request`);
          submit(current.keyboard, code, true);
        }

        if (name === 'stage.setup' && !initialized) {
          initialized = true;
          assignPlayerState(current.session.active, input.firstEntry);
        }

        if (name !== 'stage.frame.after') {
          return;
        }

        frame++;
        inspectFrame?.(frame, current, location());
        state.write(gameObservation(current));
        ownState.write(frameState(current));

        if (pictures) {
          assert.ok(lastDisplay, `${location()}: no displayed frame`);
          pixels.bytes(lastDisplay.data);
        }

        if (frame % FRAMES_PER_INTERVAL === 0 || frame === input.frames) {
          observe(
            {
              frame,
              tick: clock.readTick(),
              state: state.finish(),
              ownState: ownState.finish(),
              pixels: pixels.finish(),
              presentations: presentations.finish(),
              audio: audio.finish(),
            },
            location(),
          );
          state = eventDigest();
          ownState = eventDigest();
          pixels = eventDigest();
          presentations = eventDigest();
          audio = eventDigest();
        }

        if (frame === input.frames) {
          throw complete;
        }

        if (frame === input.finishSpawnSchedule?.afterFrame) {
          // Scripted transition: suppress all future waves after this frame.
          // The controller continues to update the existing opponents, scroll gate and countdown.
          current.stage.encounter.finished = true;
        }

        for (const [afterFrame, code, pressed] of input.inputs) {
          if (frame === afterFrame) {
            submit(current.keyboard, code, pressed);
          }
        }
      },
    },
  );

  withSceneryDraws(game);
  withFrozenStageCard(game);
  withRecordedMenu(game);
  withRecordedSound(game);

  try {
    await game.run();
  } catch (error) {
    if (error !== complete) {
      throw error;
    }

    assert.equal(menuIndex, input.menuKeys.length, `${location()}: unused menu keys`);
    assert.ok(initialized, `${location()}: first stage setup was never reached`);

    return;
  } finally {
    await browser?.dispose();
  }

  assert.fail(`${location()}: the controller exited before the end of the tape`);
}
