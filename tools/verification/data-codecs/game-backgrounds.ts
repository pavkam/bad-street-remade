import { BACKGROUND_COLUMNS, BACKGROUND_COMMANDS, BACKGROUND_STARTS } from '../data/backgrounds.js';
import type { OriginalAssetImage } from './original-image.js';

export function encodeBackgroundData(image: OriginalAssetImage): void {
  for (const [index, start] of BACKGROUND_STARTS.entries()) {
    image.writeByte(0x2079 + index * 2, start.skip);
    image.writeByte(0x207a + index * 2, start.worldColumn);
  }

  for (const [index, column] of BACKGROUND_COLUMNS.entries()) {
    image.writeByte(0x227c + index * 4, column.columns);
    image.writeByte(0x227d + index * 4, column.height);
    image.writeWord(0x227e + index * 4, column.tileCursor);
  }

  for (const command of BACKGROUND_COMMANDS) {
    switch (command.kind) {
      case 'column':
        image.writeByte(
          command.address,
          (command.bank === 'auxiliary' ? 32 : 0) | (command.overlay ? 0 : 16) | command.color,
        );
        image.writeByte(
          command.address + 1,
          command.descriptor | (command.firstRow === 19 ? 128 : 0),
        );
        break;
      case 'wait':
        image.writeByte(command.address, 64);
        image.writeByte(command.address + 1, command.worldColumn);
        break;
      case 'finish':
        image.writeByte(command.address, command.marker);
        break;
    }
  }
}
