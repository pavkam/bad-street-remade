import { requiredAt } from '../game/encoding.js';
import type { DisplayProfile } from '../game/rendering/video-format.js';
import streetArt, { type CompiledStreet } from './compiled-street-art.js';

/** A rectangle of a street picture that a checkpoint redraws. */
interface PicturePatch {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8Array;
}

export interface StreetPicture {
  readonly width: number;
  readonly height: number;
  /** The visible RGBI palette index at a display pixel, x from the left and y from the top of the art. */
  pixelAt(x: number, y: number): number;
}

/** The opening panorama, optionally with one checkpoint rectangle redrawn over it. */
function streetPicture(
  width: number,
  height: number,
  opening: Uint8Array,
  patch?: PicturePatch,
): StreetPicture {
  return {
    width,
    height,
    pixelAt(x, y) {
      if (
        patch &&
        x >= patch.x &&
        x < patch.x + patch.width &&
        y >= patch.y &&
        y < patch.y + patch.height
      ) {
        return requiredAt(patch.pixels, (y - patch.y) * patch.width + x - patch.x);
      }

      return requiredAt(opening, y * width + x);
    },
  };
}

async function unpack(text: string): Promise<Uint8Array> {
  const compressed = Uint8Array.from(atob(text), (byte) => byte.charCodeAt(0));
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));

  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** One picture for every checkpoint of a street: the opening, with the checkpoint's patch redrawn. */
async function readProfile(
  street: CompiledStreet,
  profile: DisplayProfile,
): Promise<readonly StreetPicture[]> {
  const { width, height } = street;
  const openingPixels = await unpack(street.opening[profile]);

  if (openingPixels.length !== width * height) {
    throw new Error(`Invalid ${profile} street picture size`);
  }

  const opening = streetPicture(width, height, openingPixels);

  return Promise.all(
    street.checkpoints.map(async (checkpoint) => {
      if (!checkpoint) {
        return opening;
      }

      const pixels = await unpack(checkpoint.pixels[profile]);

      if (pixels.length !== checkpoint.width * checkpoint.height) {
        throw new Error(`Invalid ${profile} checkpoint patch size`);
      }

      return streetPicture(width, height, openingPixels, { ...checkpoint, pixels });
    }),
  );
}

const pictures = new Map<number, Readonly<Record<DisplayProfile, readonly StreetPicture[]>>>();

await Promise.all(
  streetArt.map(async (street) => {
    const [cga, ega] = await Promise.all([readProfile(street, 'cga'), readProfile(street, 'ega')]);
    const entries = { cga, ega };

    for (const streetId of street.streetIds) {
      pictures.set(streetId, entries);
    }
  }),
);

export function getStreetPicture(
  streetId: number,
  checkpoint: number,
  profile: DisplayProfile,
): StreetPicture | undefined {
  return pictures.get(streetId)?.[profile][checkpoint];
}
