// Records the original playing by itself through one case: the menu keys that start a game, a seed written
// into its data segment at a stage frame, the keys it is handed at each poll of a key routine, and the
// render at which it returns to the menu. Every render of the original is observed after it returns: the
// picture and the cells the case watches. Nothing of the original is edited; the recording is made on the
// tag's scene reference. A case (see name-entry.mjs, stage-card.mjs) holds:
//   menuKeys   the key words handed at the first menu requests (null: none); the next request ends the run;
//              a case without menuKeys ignores the menu and ends at 'endAtRender', the number of the last render
//   pollKeys   { point, keys }: at each poll of the routine at 'point' with no key pending, the next entry
//              of 'keys' ([scan, ascii] or null for none) is pressed and released
//   onFrame    (memory, frame): called after each stage frame, to seed or to act (memory.read, .write)
//   summary    (read, state): the cells of a render, an array
//   observeFromFrame  the stage frame from which renders are recorded (the fifth when absent; 0 records
//              the first card too)
//   schedule   [{ render, key, hold }]: after the render with that number (counted from the first recorded
//              one) the named key (frame-keys.mjs) is pressed, and released 'hold' renders later (1 when absent)
//   recorder   () => a recorder (render(picture, summary)), one per run
//   result     (recorder, { polls, draws, read }): the record the run returns
import { originalKey } from '../../../tests/replays/frame-keys.mjs';
import { originalPixels } from './projection.mjs';

export const points = {
  menuReady: 0xe84,
  render: 0x7ae7,
  afterStageFrame: 0x658,
  namePoll: 0x265a,
  randomAccepted: 0x82,
};
export const dataSegment = 0x1000;
export const FIRST_SEED_FRAME = 5;

/** The packed score of whole points: the low byte first, two decimal digits to a byte. */
export function scoreBytesOf(value) {
  const digits = String(value).padStart(6, '0');

  return [2, 1, 0].map((byte) => Number.parseInt(digits.slice(byte * 2, byte * 2 + 2), 16));
}

/**
 * Records one case in one graphics profile: the picture and the cells of every render from the first
 * seed frame on, and what the case's result makes of them.
 */
export function recordFrames(createSceneReference, assets, kase, graphics, onRender) {
  const { game, bios, readVideo } = createSceneReference(assets, graphics);
  const memory = game.memory;
  const read = (offset) => memory.read8(dataSegment, offset);
  const write = (offset, value) => memory.write8(dataSegment, offset, value);
  const rgba = new Uint8Array(320 * 200 * 4);
  const complete = Symbol('menu again');
  const recorder = kase.recorder();
  const draws = [];
  let menuRequests = 0;
  let frame = 0;
  let rendered = false;
  let renderReturnsAt = null;
  let polls = 0;
  let renders = 0;
  const releases = [];

  const observe = () => {
    const picture = originalPixels(readVideo(), bios, rgba);

    onRender?.(picture);
    recorder.render(picture, kase.summary(read, game.state));
    renders++;

    if (renders === kase.endAtRender) {
      throw complete;
    }

    for (const { render, key, hold = 1 } of kase.schedule ?? []) {
      if (render === renders) {
        const [scan, ascii] = originalKey(key);

        bios.hardwareKeys.push({ scan, ascii });
        releases.push({ at: renders + hold, scan });
      }
    }

    for (const { at, scan } of releases) {
      if (at === renders) {
        bios.hardwareKeys.push({ scan: scan | 0x80, ascii: 0 });
      }
    }
  };

  game.beforePoint = () => {
    if (renderReturnsAt !== null && game.registers.sp > renderReturnsAt) {
      renderReturnsAt = null;

      if (frame >= (kase.observeFromFrame ?? FIRST_SEED_FRAME)) {
        observe();
      }
    }

    switch (game.moduleOffset()) {
      case points.menuReady:
        if (!kase.menuKeys) {
          break;
        }

        if (menuRequests < kase.menuKeys.length) {
          const key = kase.menuKeys[menuRequests++];

          if (key !== null) {
            bios.keys.push(key);
          }
        } else {
          throw complete;
        }

        break;
      case points.randomAccepted:
        // AL holds the accepted sample; the bound is about to be overwritten by it.
        draws.push([game.state.randomBoundOrResult.value, game.registers.al]);
        break;
      case points.render:
        rendered = true;
        renderReturnsAt = game.registers.sp;
        break;
      case points.afterStageFrame:
        if (!rendered) {
          break;
        }

        rendered = false;
        frame++;
        kase.onFrame({ read, write, state: game.state }, frame);
        break;
      case kase.pollKeys?.point: {
        if (bios.hardwareKeys.length || bios.keys.length) {
          break;
        }

        const key = kase.pollKeys.keys[polls++];

        if (key) {
          const [scan, ascii] = key;

          bios.hardwareKeys.push({ scan, ascii }, { scan: scan | 0x80, ascii: 0 });
        }

        break;
      }
    }
  };

  try {
    for (let slice = 0; slice < 1000000; slice++) {
      game.run(100000);
    }
  } catch (error) {
    if (error !== complete) {
      throw error;
    }

    return kase.result(recorder, { polls, draws, read });
  }

  throw new Error(`${kase.id}/${graphics}: the original did not return to the menu`);
}
