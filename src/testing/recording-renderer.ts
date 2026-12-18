import { type Image, type Renderer, validateImage } from '../rendering/index.js';
import { validateInteger } from '../utils.js';

/**
 * A renderer that counts the pictures it is shown and refuses more than `budget`, so a game that
 * never reaches what a test waits for ends with an error. It keeps a copy of each image when asked
 * (the game draws every frame into one image, so a reference would only show the last).
 */
export class RecordingRenderer implements Renderer {
  readonly pictures: Image[] = [];
  presented = 0;

  constructor(
    private readonly budget: number,
    private readonly keep = false,
    private readonly onPicture?: (image: Image) => void,
  ) {
    validateInteger(budget, 'Image budget');

    if (typeof keep !== 'boolean' || (onPicture !== undefined && typeof onPicture !== 'function')) {
      throw new TypeError('Recording needs a boolean keep flag and an optional image callback');
    }
  }

  render(image: Image): void {
    validateImage(image);

    if (this.presented >= this.budget) {
      throw new RangeError(`The game showed more than ${String(this.budget)} pictures`);
    }

    this.presented++;

    if (this.keep) {
      const { width, height, pixels } = image;

      this.pictures.push({ width, height, pixels: pixels.slice() });
    }

    this.onPicture?.(image);
  }
}
