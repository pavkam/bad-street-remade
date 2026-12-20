import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { PNG } from 'pngjs';
import { capture, landmarks } from '../../tools/motion/capture.mjs';
import { decodeIndexedPng } from '../../tools/build/indexed-png.mjs';
import { spriteFiles, unitPoses } from '../../dist/units/families.js';
import { playerStride } from '../../dist/units/player.js';

test('contact runs separate two boots and ignore clear padding on all four sides', () => {
  const pixels = Uint32Array.from([
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0,
  ]);

  assert.deepEqual(landmarks({ width: 7, height: 4, pixels }), {
    top: 1,
    bottom: 3,
    crown: 4,
    center: 3.5,
    contacts: [
      [1, 3],
      [5, 6],
    ],
  });
  assert.equal(landmarks({ width: 1, height: 1, pixels: [0] }), undefined);
});

test('the studio samples every declared drawing both ways, including shared and blank poses', () => {
  const { clips } = capture();

  for (const direction of ['right', 'left']) {
    const sheets = clips.filter((c) => c.direction === direction && c.label === 'pose sheet');
    const pictures = sheets.flatMap((c) => c.frames.map((f) => f.image)).filter(Boolean);

    assert.deepEqual(new Set(pictures), new Set(spriteFiles));

    for (const clip of sheets) {
      const poses = new Set(clip.frames.map((f) => f.pose));

      if (clip.unit in unitPoses) {
        assert.deepEqual(poses, new Set(Object.keys(unitPoses[clip.unit].poses)));
      }
    }
  }

  for (const clip of clips.filter(
    (c) => c.unit.startsWith('invisible-') && c.label !== 'pose sheet',
  )) {
    assert.ok(clip.frames.every((f) => !f.image));
  }
});

test('speech rises on either side with readable lettering and ends when the bubble leaves', () => {
  const { clips } = capture({ unit: 'speech-bubble', method: 'showNiceDogBubble' });

  for (const { frames } of clips) {
    assert.ok(frames.slice(0, -1).every((f) => f.image && !f.mirrored));
    assert.ok(frames.at(-2).top < frames[0].top);
    assert.equal(frames.at(-1).image, undefined);
  }
});

test('both player strides keep uniform body travel through every drawing and the loop seam', () => {
  const { clips } = capture({ unit: 'player' });
  const speed = playerStride[0].unitsPerSecond;

  for (const clip of clips.filter((c) => c.label === 'walk')) {
    const sign = clip.direction === 'right' ? 1 : -1;
    const origin = (frame) => {
      const pose = unitPoses.player.poses[frame.pose];
      const adjustment = pose.animation?.frames.find((d) => d.image === frame.image)?.offsetX ?? 0;
      const inset = pose.drawn.bearing + adjustment;

      return frame.left + (frame.mirrored ? frame.width + inset : -inset);
    };

    const first = clip.frames[0];

    assert.equal(first.pose, clip.frames.at(-1).pose);

    for (const frame of clip.frames) {
      const traveled = origin(frame) - origin(first);

      assert.equal(frame.mirrored, sign < 0);
      assert.ok(
        Math.abs(traveled - (sign * frame.ms * speed) / 1000) < 1e-8,
        `${clip.direction} at ${frame.ms} ms`,
      );
      assert.equal(frame.top + frame.height, first.top + first.height);
    }
  }
});

test('an unpublished family exports aligned samples, editable indexed drawings and a portable viewer', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'badstr-motion-'));

  t.after(() => rmSync(dir, { recursive: true, force: true }));
  execFileSync(process.execPath, [
    'tools/motion/index.mjs',
    '--family',
    'examples/stomper/stomper.ts',
    '--poses',
    'Stand,Walk',
    '--speed',
    '54',
    '--hold',
    '167',
    '--extract',
    '--out',
    dir,
  ]);
  const { clips } = JSON.parse(readFileSync(join(dir, 'motion.json')));

  assert.deepEqual(
    clips.map((c) => c.direction),
    ['right', 'left'],
  );

  for (const { bounds, frames, sheet } of clips) {
    const sample = PNG.sync.read(readFileSync(join(dir, frames[0].file)));

    assert.equal(sample.width, bounds.width);
    assert.equal(sample.height, bounds.height);
    assert.equal(sample.data[3], 0);
    assert.ok(sample.data.some((value, i) => i % 4 === 3 && value));
    assert.ok(PNG.sync.read(readFileSync(join(dir, sheet))).width > sample.width);
  }

  const source = decodeIndexedPng(readFileSync(join(dir, 'drawings/stomper/walk.png')), 'walk');

  assert.ok(source.transparent !== undefined);
  assert.match(readFileSync(join(dir, 'index.html'), 'utf8'), /stomper\/walk/);
});

test('invalid requests fail before writing previews', () => {
  assert.throws(() => capture({ unit: 'missing' }), /Unknown unit/);
  assert.throws(() => capture({ unit: 'thug', poses: ['Missing'] }), /Unknown pose/);
  assert.throws(() => capture({ unit: 'thug', method: 'dispose' }), /zero-argument move/);
  assert.throws(() => capture({ unit: 'granny', hold: -1 }), /hold/);
  assert.throws(() => capture({ unit: 'granny', speed: NaN }), /speed/);
});
