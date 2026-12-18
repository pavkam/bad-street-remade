import { type Picture, type Renderer, validatePicture } from '../rendering/index.js';
import { validateInteger } from '../utils.js';

/**
 * A renderer that counts the pictures it is shown and refuses more than `budget`, so a game that
 * never reaches what a test waits for ends with an error. It keeps a copy of each picture when asked
 * (the game draws every frame into one picture, so a reference would only show the last).
 */
export class RecordingRenderer implements Renderer {
  readonly pictures: Picture[] = [];
  presented = 0;

  constructor(
    private readonly budget: number,
    private readonly keep = false,
    private readonly onPicture?: (picture: Picture) => void,
  ) {
    validateInteger(budget, 'Picture budget');

    if (typeof keep !== 'boolean' || (onPicture !== undefined && typeof onPicture !== 'function')) {
      throw new TypeError('Recording needs a boolean keep flag and an optional picture callback');
    }
  }

  render(picture: Picture): void {
    validatePicture(picture);

    if (this.presented >= this.budget) {
      throw new RangeError(`The game showed more than ${String(this.budget)} pictures`);
    }

    this.presented++;

    if (this.keep) {
      this.pictures.push({ ...picture, pixels: picture.pixels.slice() });
    }

    this.onPicture?.(picture);
  }
}
