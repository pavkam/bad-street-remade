import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeCommandRequest } from '../.analysis/test-data-codecs/actors-game-rules.js';
import {
  ActionOpcode,
  isActionOpcode,
  isStageOpcode,
  StageOpcode,
} from '../.analysis/test-data-codecs/script-opcodes.js';

test('offline packed-request evidence retains its original interruption mode and action', () => {
  for (let byte = 0; byte < 256; byte++) {
    const request = decodeCommandRequest(byte);

    if (byte === 0x7f) {
      assert.deepEqual(request, { kind: 'none' });
      continue;
    }

    assert.equal(request.kind, byte < 0x7f ? 'interrupt' : 'forced');
    assert.equal(request.command, byte & 0x7f);
  }
});

test('offline opcode evidence agrees with the recovered directories and rejects invalid byte values', () => {
  for (const [family, values, accepts] of [
    ['entity', ActionOpcode, isActionOpcode],
    ['stage', StageOpcode, isStageOpcode],
  ]) {
    const recovered = JSON.parse(readFileSync(`analysis/${family}-opcodes.json`, 'utf8'));
    const expected = recovered.opcodes.map((row) => row.opcode).sort((a, b) => a - b);

    assert.deepEqual(
      Object.values(values).sort((a, b) => a - b),
      expected,
    );

    for (let byte = 0; byte < 256; byte++) {
      assert.equal(accepts(byte), expected.includes(byte), `${family} byte ${byte}`);
    }

    for (const invalid of [-1, 256, Number.NaN, Infinity, expected[0] + 0.5]) {
      assert.equal(accepts(invalid), false);
    }
  }
});
