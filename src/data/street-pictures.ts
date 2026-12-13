import type { GraphicsProfile } from '../game/rendering/video-buffers.js';
import pilotStreet from './compiled-street-art.js';

export interface StreetPicture {
  readonly width: number;
  readonly height: number;
  /** One visible RGBI palette index per display pixel, ordered left to right by scanline. */
  readonly pixels: Uint8Array;
}

async function readProfile(profile: GraphicsProfile): Promise<readonly StreetPicture[]> {
  const { width, height, patch } = pilotStreet;
  const compressed = Uint8Array.from(atob(pilotStreet.images[profile]), (byte) =>
    byte.charCodeAt(0),
  );
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  const length = width * height;

  if (bytes.length !== length + patch.width * patch.height) {
    throw new Error(`Invalid ${profile} street picture size`);
  }

  const opening = bytes.subarray(0, length);
  const checkpoint = opening.slice();

  for (let row = 0; row < patch.height; row++) {
    const start = length + row * patch.width;

    checkpoint.set(bytes.subarray(start, start + patch.width), (row + patch.y) * width + patch.x);
  }

  return [
    { width, height, pixels: opening },
    { width, height, pixels: checkpoint },
  ];
}

const [cga, ega] = await Promise.all([readProfile('cga'), readProfile('ega')]);
const entries = { cga, ega };

export function getStreetPicture(
  level: number,
  checkpoint: number,
  profile: GraphicsProfile,
): StreetPicture | undefined {
  return pilotStreet.levels.includes(level) ? entries[profile][checkpoint] : undefined;
}
