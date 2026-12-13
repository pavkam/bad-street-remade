// Loaded only in the reader's worker. The tag's two replay drivers keep their
// original control flow. Their public scene/controller factories forward here.
import { workerData } from 'node:worker_threads';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

const fromTag = (name) => pathToFileURL(join(workerData.root, name));
const scene = await import(fromTag('tests/scene-reference.mjs'));
const native = await import(fromTag('dist/game/controller.js'));

export const observe = {};

export function createSceneReference(assets, graphics) {
  const sceneReference = scene.createSceneReference(assets, graphics);
  const sample = observe.original(graphics);

  return {
    ...sceneReference,
    readVideo() {
      const video = sceneReference.readVideo();

      sample(sceneReference.game, sceneReference.bios, video);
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
