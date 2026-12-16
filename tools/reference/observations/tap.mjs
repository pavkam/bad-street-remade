// Loaded only in the reader's worker. The tag's two replay drivers keep their
// original control flow. Their public scene/controller factories forward here.
import { workerData } from 'node:worker_threads';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

const fromTag = (name) => pathToFileURL(join(workerData.root, name));
const scene = await import(fromTag('tests/scene-reference.mjs'));
const native = await import(fromTag('dist/game/controller.js'));

export const observe = {};

// The module offsets that count the passes of the main loop: a stage is set up, and a pass renders.
const STAGE_SETUP = 0x5b9;
const RENDER_AND_PACE = 0x7ae7;

export function createSceneReference(assets, graphics) {
  const sceneReference = scene.createSceneReference(assets, graphics);
  const sample = observe.original(graphics);
  const { game, bios } = sceneReference;
  let passes = 0;
  let recorder;

  // The timer interrupt (vector 0x1c) runs the original's sound sequencer, as it does on a PC. The
  // tag's scene reference leaves it off, so the sequencer never ran there: with it on, the state, the
  // pictures and the random draws of every tape stay byte-equal (the recording checks that against
  // the frozen intervals), and the cell of the cue being played moves as it does in play.
  bios.timerInterrupts = true;
  // The recorders assign their per-instruction hook; this one counts the passes first and forwards.
  Object.defineProperty(game, 'beforePoint', {
    get: () => recorder,
    set(hook) {
      recorder = () => {
        const offset = game.moduleOffset();

        if (offset === STAGE_SETUP) {
          passes = 0;
        } else if (offset === RENDER_AND_PACE) {
          passes++;
        }

        return hook();
      };
    },
  });

  return {
    ...sceneReference,
    readVideo() {
      const video = sceneReference.readVideo();

      sample(game, bios, video, passes);
      passes = 0;

      return video;
    },
  };
}

export class BadstrGame extends native.BadstrGame {
  constructor(artwork, environment) {
    super(artwork, {
      ...environment,
      present(video, mode) {
        observe.presentation(environment.clock.readTick(), video, mode);
        environment.present(video, mode);
      },
    });
  }
}
