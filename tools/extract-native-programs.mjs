/** Decode original command operands once, emitting native references instead of address-bearing records. */
import { readFileSync, writeFileSync } from 'node:fs';
import { format } from 'prettier';
import prettierOptions from '../prettier.config.mjs';

const schemas = JSON.parse(readFileSync('tools/verification/data-codecs/command-fields.json'));
const origins = JSON.parse(readFileSync('analysis/native-data-origins.json'));
const camel = (name) => name.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
const opcodeNames = (filename) =>
  Object.fromEntries(
    JSON.parse(readFileSync(filename)).opcodes.map((record) => [
      record.opcode,
      camel(record.proposed_name),
    ]),
  );
const actionNames = opcodeNames('analysis/entity-opcodes.json');
const stageNames = opcodeNames('analysis/stage-opcodes.json');

actionNames[0x6e] = 'branchOnSavedCallbackDecision';
const save = async (path, source) =>
  writeFileSync(path, await format(source, { ...prettierOptions, parser: 'typescript' }));

export async function extractNativePrograms(bytes) {
  const word = (address) => bytes[address] | (bytes[address + 1] << 8);
  const maps = {
    Action: new Map(origins.actions.map((address, index) => [address, `actionStep${index}`])),
    Stage: new Map(origins.stages.map((address, index) => [address, `stageStep${index}`])),
  };

  for (const kind of ['Action', 'Stage']) {
    const stage = kind === 'Stage';
    const addresses = stage ? origins.stages : origins.actions;
    const names = maps[kind];
    const path = stage
      ? 'tools/verification/levels/stage-programs.ts'
      : 'tools/verification/actors/action-programs.ts';
    const current = readFileSync(path, 'utf8');
    const header = current.slice(0, current.indexOf(`const ${stage ? 'stage' : 'action'}Step0`));
    const records = addresses
      .map((address) => {
        let cursor = address;
        const encoded = bytes[cursor++];
        const opcode = stage ? encoded : encoded & 127;
        const record = {};

        if (!stage && encoded & 128) {
          record.motion = bytes[cursor++];
        }

        if (stage && opcode < 0xf3) {
          Object.assign(record, { kind: 'spawn', descriptor: opcode });
        } else if (!stage && opcode < 0x61) {
          const duration = bytes[cursor++];

          Object.assign(record, {
            kind: 'frame',
            frame: opcode,
            duration: duration >>> 6 || 4,
            verticalDisplacement: duration & 63,
          });
        } else {
          record.kind = (stage ? stageNames : actionNames)[opcode];

          for (const field of (stage ? schemas.stages : schemas.actions)[opcode]) {
            const [name, type] = field.split(':');
            const value = type === 'word' ? word(cursor) : bytes[cursor];

            record[name] = name === 'callback' ? origins.callbacks[value] : value;

            if (name === 'callback' && !record[name]) {
              throw Error(`Unclassified callback ${value}`);
            }

            if (cursor === 0x54b2) {
              record[name] = 'interaction';
            }

            if (cursor === 0x5cb3) {
              record[name] = 'reward';
            }

            cursor += type === 'word' ? 2 : 1;
          }
        }

        const fields = Object.entries(record).map(([name, value]) => {
          if (['target', 'replacement'].includes(name)) {
            const target = names.get(value);

            if (!target) {
              throw Error(`Missing ${kind} target ${value}`);
            }

            return `get ${name}():${kind}Step{return ${target};}`;
          }

          return `${name}:${JSON.stringify(value)}`;
        });
        const terminal = stage ? opcode === 255 : [0x67, 0x69, 0x6b, 0x7c, 0x7f].includes(opcode);
        const next = terminal ? undefined : names.get(cursor);

        if (!terminal && !next) {
          throw Error(`Missing ${kind} continuation after ${address}`);
        }

        fields.push(`get next():${kind}Step|null{return ${next ?? 'null'};}`);

        return `const ${names.get(address)}:${kind}Step={${fields.join(',')}};`;
      })
      .join('\n');
    let exports;

    if (stage) {
      const roots = Array.from(
        { length: 11 },
        (_, index) => names.get(word(0x1378 + index * 2)) ?? 'null',
      );
      const starts = Array.from({ length: 11 }, (_, index) =>
        Array.from(
          { length: 26 - bytes[0x1353 + index] },
          (_, difficulty) =>
            names.get(
              word(0x1378 + index * 2) + bytes[0x135e + bytes[0x1353 + index] + difficulty],
            ) ?? 'null',
        ),
      );

      exports = `export const STAGE_SCRIPTS:readonly(StageStep|null)[]=[${roots}];\nexport const STAGE_DIFFICULTY_STARTS:readonly(readonly(StageStep|null)[])[]=[${starts.map((row) => `[${row}]`)}];\nexport const STAGE_STEPS:readonly StageStep[]=[${addresses.map((a) => names.get(a))}];`;
    } else {
      const roots = Array.from({ length: 93 }, (_, index) => names.get(word(0x4f50 + index * 2)));

      exports = `export const ACTION_SCRIPTS:readonly ActionStep[]=[${roots}];\nexport const ACTION_CONTINUATIONS={recovery:${names.get(0x5efb)},nearPlayer:${names.get(0x5786)},farPlayer:${names.get(0x583f)}};\nexport const ACTION_STEPS:readonly ActionStep[]=[${addresses.map((a) => names.get(a))}];`;
    }

    await save(path, `${header + records}${stage ? '\n' : '\n\n'}${exports}`);
  }
}

export async function extractNativeMusic(bytes) {
  const word = (address) => bytes[address] | (bytes[address + 1] << 8);
  const path = 'src/data/music.ts';
  const current = readFileSync(path, 'utf8');
  const header = current.slice(0, current.indexOf('const notePattern0'));
  const patterns = origins.music.patterns.map(({ address }, index) => {
    const events = [];
    let cursor = address;

    while (bytes[cursor] !== 255) {
      const code = bytes[cursor++];

      if (code & 128) {
        events.push({ kind: 'instrument', instrument: code & 127 });
      } else {
        const duration = bytes[cursor++];

        events.push({
          kind: 'note',
          note: code & 15,
          octave: (code & 112) >>> 4,
          duration: duration & 15,
          articulation: duration & 192,
        });
      }
    }

    return { name: `notePattern${index}`, address, events };
  });
  const tracks = origins.music.streams.map(({ address, positions }, index) => ({
    name: `soundTrack${index}`,
    address,
    commands: positions.map((offset) => {
      const cursor = address + offset;
      const code = bytes[cursor];

      if (code === 0) {
        return { kind: 'stop' };
      }

      if (code === 1) {
        return { kind: 'playPattern', pattern: bytes[cursor + 1] };
      }

      const target = positions.indexOf(bytes[cursor + 1]);

      if (target < 0) {
        throw Error('A sound jump must target a command boundary');
      }

      return code === 2
        ? { kind: 'jump', cursor: target }
        : { kind: 'repeat', cursor: target, count: bytes[cursor + 2] };
    }),
  }));
  const sequences = Array.from({ length: 23 }, (_, index) => {
    const selector = index + 1;
    const base = word(0x635a + selector * 2);
    const directory = word(0x632a + selector * 2);
    const streams = Array.from({ length: 3 }, (_, track) =>
      tracks.find((item) => item.address === word(0x629a + track * 48 + selector * 2)),
    );

    if (streams.some((stream) => !stream)) {
      throw Error('Missing soundtrack stream');
    }

    const highest = Math.max(
      ...streams.flatMap((stream) =>
        stream.commands.filter((c) => c.kind === 'playPattern').map((c) => c.pattern),
      ),
    );
    const notes = Array.from(
      { length: highest + 1 },
      (_, pattern) =>
        patterns.find((item) => item.address === base + word(directory + pattern * 2))?.name,
    );

    if (notes.some((note) => !note)) {
      throw Error('Missing note pattern');
    }

    return `{tracks:[${streams.map((stream) => stream.name)}],patterns:[${notes}]}`;
  });

  await save(
    path,
    `${header + patterns.map((p) => `const ${p.name}:readonly PatternEvent[]=${JSON.stringify(p.events)};`).join('\n')}\n${tracks.map((t) => `const ${t.name}:readonly SoundCommand[]=${JSON.stringify(t.commands)};`).join('\n')}\nexport const SOUND_SEQUENCES:readonly SoundSequenceDefinition[]=[${sequences}];\nexport const NOTE_PATTERNS:readonly(readonly PatternEvent[])[]=[${patterns.map((p) => p.name)}];\nexport const SOUND_TRACKS:readonly(readonly SoundCommand[])[]=[${tracks.map((t) => t.name)}];\n`,
  );
}
