/** Every recording is made at this rate, and the page plays at it, so a cue is the same samples everywhere. */
export const RECORDING_RATE = 48000;

/** The files of the effects by the names of their cues: WAV, mono, 16 bits, as base64 text. */
export type Recordings = Readonly<Record<string, string>>;

const HEADER_BYTES = 44;
const CHANNELS_AT = 22;
const RATE_AT = 24;
const BITS_AT = 34;
const LENGTH_AT = 40;
const SAMPLE_BITS = 16;
const SAMPLE_BYTES = 2;
const FULL_SCALE = 32768;

/**
 * Read a recording. The samples are taken as they stand rather than through the browser's decoder, which
 * answers later: a cue can then be asked for from the first moment there is sound.
 */
export function readRecording(base64: string): Float32Array<ArrayBuffer> {
  const text = atob(base64);
  const bytes = new Uint8Array(text.length);

  for (let index = 0; index < text.length; index++) {
    bytes[index] = text.charCodeAt(index);
  }

  const view = new DataView(bytes.buffer);

  if (
    bytes.length <= HEADER_BYTES ||
    !text.startsWith('RIFF') ||
    view.getUint16(CHANNELS_AT, true) !== 1 ||
    view.getUint32(RATE_AT, true) !== RECORDING_RATE ||
    view.getUint16(BITS_AT, true) !== SAMPLE_BITS ||
    view.getUint32(LENGTH_AT, true) !== bytes.length - HEADER_BYTES
  ) {
    throw new TypeError('A recording must be a mono 16-bit WAV file at 48 kHz');
  }

  const samples = new Float32Array((bytes.length - HEADER_BYTES) / SAMPLE_BYTES);

  for (let index = 0; index < samples.length; index++) {
    samples[index] = view.getInt16(HEADER_BYTES + index * SAMPLE_BYTES, true) / FULL_SCALE;
  }

  return samples;
}
