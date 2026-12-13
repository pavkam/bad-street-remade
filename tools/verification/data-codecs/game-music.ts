import {
  PATTERN_DIRECTORY,
  PATTERN_EVENTS,
  SOUND_COMMANDS,
  SOUND_SEQUENCES,
} from '../data/music.js';
import type { OriginalAssetImage } from './original-image.js';

export function encodeMusicData(image: OriginalAssetImage): void {
  for (const [index, sequence] of SOUND_SEQUENCES.entries()) {
    image.writeWord(0x635a + (index + 1) * 2, sequence.patternBase);
    image.writeWord(0x632a + (index + 1) * 2, sequence.patternDirectory);

    for (const [track, stream] of sequence.tracks.entries()) {
      image.writeWord(0x629a + track * 48 + (index + 1) * 2, stream);
    }
  }

  for (const entry of PATTERN_DIRECTORY) {
    image.writeWord(entry.address, entry.offset);
  }

  for (const instruction of SOUND_COMMANDS) {
    const address = instruction.address;

    switch (instruction.kind) {
      case 'stop':
        image.writeByte(address, 0);
        break;
      case 'playPattern':
        image.writeByte(address, 1);
        image.writeByte(address + 1, instruction.pattern);
        break;
      case 'jump':
        image.writeByte(address, 2);
        image.writeByte(address + 1, instruction.cursor);
        break;
      case 'repeat':
        image.writeByte(address, 3);
        image.writeByte(address + 1, instruction.cursor);
        image.writeByte(address + 2, instruction.count);
        break;
    }
  }

  for (const event of PATTERN_EVENTS) {
    switch (event.kind) {
      case 'endPattern':
        image.writeByte(event.address, 255);
        break;
      case 'instrument':
        image.writeByte(event.address, 128 | event.instrument);
        break;
      case 'note':
        image.writeByte(event.address, event.note | (event.octave << 4));
        image.writeByte(event.address + 1, event.duration | event.articulation);
        break;
    }
  }
}
