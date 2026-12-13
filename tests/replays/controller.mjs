import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { BUNDLED_ARTWORK, decodeEmbeddedArtwork } from '../../dist/resources.js';
import { BadstrGame } from '../../dist/game/controller.js';

const artwork = decodeEmbeddedArtwork(BUNDLED_ARTWORK);
// The controller exposes a larger backing workspace. Only the displayed CGA banks or
// 320 × 200 EGA color indices belong in a frame recording.
const CGA_FRAME_BYTES = 16384;
const EGA_FRAME_BYTES = 64000;
const EGA_VIDEO_MODE = 13;
const FRAMES_PER_INTERVAL = 32;
const characters = { Digit1: '1', Digit4: '4', Enter: '\r' };

function submit(keyboard, code, pressed) {
  if (pressed) {
    keyboard.press(code, characters[code]);
  } else {
    keyboard.release(code);
  }
}

function actorsAndSession({ session, entities, background }) {
  const player = session.active;

  return [
    player.variant,
    player.difficulty,
    player.lives,
    player.completionCountdown,
    session.activePlayerOrdinal,
    ...player.score,
    ...session.timeDigits,
    background.worldColumn,
    ...entities.items.map(({ role, health, x, y, facing, animationFrame, renderedFrame }) =>
      role === 255 ? null : [role, health, x, y, facing, animationFrame, renderedFrame],
    ),
  ];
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

export async function replay(scenario, graphics, drawRandom, observe, inspectFrame) {
  const { entryState } = await import('./scenarios.mjs');
  const menuSteps = scenario.checkpoint === 0 && scenario.level <= 3 ? scenario.level - 1 : 0;
  const input = {
    ...scenario,
    menuKeys: [...Array(menuSteps).fill('Digit1'), 'Digit4'],
    firstEntry: entryState(scenario),
  };

  return replayInput(input, graphics, drawRandom, observe, inspectFrame);
}

// The reference bridge supplies concrete keys and first-entry fields from its frozen checkout.
export async function replayInput(input, graphics, drawRandom, observe, inspectFrame) {
  const complete = Symbol('last replay frame');
  let frame = 0;
  let tick = 0;
  let initialized = false;
  let menuIndex = 0;
  let presented = 0;
  let audio = eventDigest();
  let presentations = eventDigest();
  let pixels = eventDigest();
  let state = eventDigest();
  const location = () =>
    `level ${input.level} ${graphics} ${input.name}, stage frame ${frame}, clock tick ${tick}`;
  const game = new BadstrGame(artwork, {
    graphics,
    randomInteger(limit) {
      return drawRandom(frame, limit, location());
    },
    clock: {
      readTick: () => tick,
      async waitForNextTick() {
        return ++tick;
      },
    },
    speaker: {
      playTone(hz) {
        audio.write([tick, 'tone', hz]);
      },
      playNoise(ms) {
        audio.write([tick, 'noise', ms]);
      },
      silence() {
        audio.write([tick, 'silence']);
      },
    },
    async waitMilliseconds() {},
    async yieldInput() {
      assert.fail(`${location()}: unexpected input wait`);
    },
    present(video, mode) {
      assert.ok(++presented < 2500, `${location()}: presentation budget exhausted`);
      presentations.write([tick, mode]);
      presentations.bytes(
        video.subarray(0, mode === EGA_VIDEO_MODE ? EGA_FRAME_BYTES : CGA_FRAME_BYTES),
      );
    },
    onBoundary(name, current) {
      if (name === 'menu.ready') {
        const code = input.menuKeys[menuIndex++];

        assert.ok(code, `${location()}: unexpected menu input request`);
        submit(current.keyboard, code, true);
      }

      if (name === 'stage.setup' && !initialized) {
        initialized = true;
        Object.assign(current.components.session.active, input.firstEntry);
      }

      if (name !== 'stage.frame.after') {
        return;
      }

      frame++;
      inspectFrame?.(frame, current.components, location());
      state.write(actorsAndSession(current.components));
      pixels.bytes(
        current.buffers.video.subarray(0, graphics === 'ega' ? EGA_FRAME_BYTES : CGA_FRAME_BYTES),
      );

      if (frame % FRAMES_PER_INTERVAL === 0 || frame === input.frames) {
        observe(
          {
            frame,
            tick,
            state: state.finish(),
            pixels: pixels.finish(),
            presentations: presentations.finish(),
            audio: audio.finish(),
          },
          location(),
        );
        state = eventDigest();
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
        current.components.stage.encounter.finished = true;
      }

      for (const [afterFrame, code, pressed] of input.inputs) {
        if (frame === afterFrame) {
          submit(current.keyboard, code, pressed);
        }
      }
    },
  });

  try {
    await game.run();
  } catch (error) {
    if (error !== complete) {
      throw error;
    }

    assert.equal(menuIndex, input.menuKeys.length, `${location()}: unused menu keys`);
    assert.ok(initialized, `${location()}: first stage setup was never reached`);

    return;
  }

  assert.fail(`${location()}: the controller exited before the end of the tape`);
}
