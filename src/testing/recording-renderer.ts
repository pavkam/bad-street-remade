import type { Picture, Renderer } from '../rendering/index.js';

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
  ) {}

  present(picture: Picture): void {
    if (++this.presented > this.budget) {
      throw new RangeError(`The game showed more than ${String(this.budget)} pictures`);
    }

    if (this.keep) {
      this.pictures.push({ ...picture, pixels: picture.pixels.slice() });
    }

    this.onPicture?.(picture);
  }
}
