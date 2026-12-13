/** Decode deliberately edited original-format fixtures into native records, before exercising game logic. */
import { readFileSync } from 'node:fs';

const schemas = JSON.parse(readFileSync('tools/verification/data-codecs/command-fields.json'));
const camel = (name) => name.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
const actionNames = Object.fromEntries(
  JSON.parse(readFileSync('analysis/entity-opcodes.json')).opcodes.map((item) => [
    item.opcode,
    camel(item.proposed_name),
  ]),
);
const stageNames = Object.fromEntries(
  JSON.parse(readFileSync('analysis/stage-opcodes.json')).opcodes.map((item) => [
    item.opcode,
    camel(item.proposed_name),
  ]),
);

actionNames[0x6e] = 'branchOnSavedCallbackDecision';

export function decodeProgramFixture(image, address, stage, lookup, register, callbackName) {
  const node = {};

  register(node, address);
  const read = () => {
    let cursor = address;
    const encoded = image.readByte(cursor++);
    const opcode = stage ? encoded : encoded & 127;
    const record = {};

    if (!stage && encoded & 128) {
      record.motion = image.readByte(cursor++);
    }

    if (stage && opcode < 0xf3) {
      Object.assign(record, { kind: 'spawn', descriptor: opcode });
    } else if (!stage && opcode < 0x61) {
      const duration = image.readByte(cursor++);

      Object.assign(record, {
        kind: 'frame',
        frame: opcode,
        duration: duration >>> 6 || 4,
        verticalDisplacement: duration & 63,
      });
    } else {
      record.kind = (stage ? stageNames : actionNames)[opcode];

      if (!record.kind) {
        throw Error(`Invalid fixture command ${opcode}`);
      }

      for (const field of (stage ? schemas.stages : schemas.actions)[opcode]) {
        const [name, type] = field.split(':');
        const value = type === 'word' ? image.readWord(cursor) : image.readByte(cursor);

        record[name] = ['target', 'replacement'].includes(name)
          ? lookup(value)
          : name === 'callback'
            ? callbackName(value)
            : value;
        cursor += type === 'word' ? 2 : 1;
      }
    }

    record.next = lookup(cursor & 65535);

    return record;
  };

  return new Proxy(node, { get: (_object, key) => read()[key] });
}
