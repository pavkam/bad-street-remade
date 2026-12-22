const HEADER_BYTES = 44;
const PCM = 1;
const MONO = 1;
const BITS = 16;
const BYTES = 2;
const FULL_SCALE = 32768;

/** Samples between -1 and 1 as a WAV file, mono, 16 bits. The same samples always give the same bytes. */
export function wav(samples, sampleRate) {
  const file = Buffer.alloc(HEADER_BYTES + samples.length * BYTES);

  file.write('RIFF', 0, 'latin1');
  file.writeUInt32LE(file.length - 8, 4);
  file.write('WAVEfmt ', 8, 'latin1');
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(PCM, 20);
  file.writeUInt16LE(MONO, 22);
  file.writeUInt32LE(sampleRate, 24);
  file.writeUInt32LE(sampleRate * BYTES, 28);
  file.writeUInt16LE(BYTES, 32);
  file.writeUInt16LE(BITS, 34);
  file.write('data', 36, 'latin1');
  file.writeUInt32LE(samples.length * BYTES, 40);

  samples.forEach((sample, index) => {
    const value = Math.round(sample * FULL_SCALE);

    if (value < -FULL_SCALE || value >= FULL_SCALE) {
      throw new RangeError(`Sample ${index} is over full scale`);
    }

    file.writeInt16LE(value, HEADER_BYTES + index * BYTES);
  });

  return file;
}
