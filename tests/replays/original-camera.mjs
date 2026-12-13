import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { openArchive, surface } from '../../tools/artwork/original-street.mjs';
import { StreetStrips, verifyStreetArtwork } from '../../tools/artwork/street-strips.mjs';
import { originalPixels } from '../../tools/reference/observations/projection.mjs';
import {
  cameraInput,
  cameraRecording,
  checkpointCounts,
  scrollPlayerPositions,
  singlePixelCameraInput,
} from './camera-route.mjs';

const { values } = parseArgs({
  options: {
    archive: { type: 'string' },
    record: { type: 'string' },
    'bake-art': { type: 'boolean' },
    'check-art': { type: 'boolean' },
    'every-phase': { type: 'boolean' },
  },
});

assert.ok(values.archive, 'Supply --archive <prepared dos-verification-v1 checkout>');
const root = resolve(values.archive);
const create = await openArchive(root);

execFileSync(
  'git',
  [
    'diff',
    '--quiet',
    'HEAD',
    '--',
    'tests/replays/scenarios.mjs',
    'tests/replays/ending-routes.mjs',
  ],
  { cwd: root },
);
const { entryState } = await import(pathToFileURL(join(root, 'tests/replays/scenarios.mjs')));
const revision = '30da342def0e045a49adff4ea7f76b03e1b8fe8d';

const streetArt = values['bake-art'] || values['check-art'] ? [] : undefined;

function capture(level, checkpoint, graphics, inputAt) {
  const machine = create(graphics);
  const { game, bios, readVideo } = machine;
  let strips;
  const { state, memory } = game;
  const entry = entryState({ level, checkpoint });
  let menuSteps = checkpoint === 0 && level <= 3 ? level - 1 : 0;
  let frame = 0;
  let origin;
  let layout;
  const draws = [];
  const recording = cameraRecording();
  const complete = Symbol('last held frame');
  const rgba = Buffer.alloc(320 * 200 * 4);
  const ds = 0x1000;
  const show = () => recording.display(originalPixels(readVideo(), bios, rgba), bios.ticks);

  game.beforePoint = () => {
    const ip = game.registers.ip;

    if (ip === 0xe84) {
      bios.keys.push(menuSteps-- > 0 ? 0x0231 : 0x0534);
    } else if (ip === 0x5b9) {
      if (entry.variant !== undefined) {
        state.stageVariant.value = entry.variant;
      }

      if (entry.progress !== undefined) {
        state.stageProgress.value = entry.progress;
      }

      if (entry.completionCountdown !== undefined) {
        state.stageCompletionCountdown.value = entry.completionCountdown;
      }

      if (entry.difficulty !== undefined) {
        memory.write8(ds, 0x7620, entry.difficulty);
      }

      if (entry.stageTens !== undefined) {
        memory.write8(ds, 0x1028, entry.stageTens);
      }

      if (entry.stageOnes !== undefined) {
        memory.write8(ds, 0x1029, entry.stageOnes);
      }
    } else if (ip === 0x82) {
      draws.push([frame, state.randomBoundOrResult.value, game.registers.al]);
    } else if (ip === 0x1da6) {
      assert.equal(state.stageVariant.value, level);
      assert.equal(memory.read8(ds, 0x7620), checkpoint);

      if (origin === undefined && streetArt) {
        strips = new StreetStrips(
          level,
          checkpoint,
          graphics,
          state.worldColumn.value,
          surface(machine, true),
        );
        streetArt.push(strips);
      }

      origin ??= state.worldColumn.value;
      layout ??= state.stageLayoutSelector.value;
      const input = inputAt(frame + 1);

      if (input.step !== undefined) {
        state.cameraScrollStep.value = input.step;
      }

      if (input.pause !== undefined) {
        memory.write8(ds, 0x7588, input.pause ? 1 : 0);
      }

      if (input.impact) {
        state.rendererResponseCount.value = 3;
      }
    } else if (ip === 0x830f && origin !== undefined) {
      show();
    } else if (ip === 0x1db1) {
      frame++;

      if (strips) {
        strips.advance(state.worldColumn.value, surface(machine, true));
      }

      show();
      const gateByte = memory.read8(ds, 0x7588);
      const gate = gateByte === 0 ? 'open' : gateByte === 255 ? 'end' : 'paused';

      if (
        recording.frame(
          frame,
          bios.ticks,
          state.worldColumn.value,
          state.cameraTilePhase.value,
          gate,
          state.cameraScrollStep.value,
        )
      ) {
        throw complete;
      }

      if (frame === 40) {
        // Extend the private loop limit after the genuine prefill. Every subsequent
        // call still executes the original scenery, scroll, compositor and redraw code.
        memory.write8(ds, 0x1dc5, 255);
      }

      assert.ok(frame < (values['every-phase'] ? 2100 : 320), 'no original end gate');
    }
  };

  try {
    for (let slice = 0; slice < 500 && !game.halted; slice++) {
      game.run(5000000);
    }
  } catch (error) {
    if (error !== complete) {
      throw error;
    }

    return {
      level,
      checkpoint,
      graphics,
      layout,
      origin,
      firstHold: recording.firstHold,
      draws,
      segments: recording.segments,
    };
  }

  throw new Error('Original scene stopped before the end marker');
}

function captureScrollRequests() {
  const { game } = create('cga');
  const ds = 0x1000;

  game.registers.ds = ds;
  game.state.playerEntitySlot.value = 0;
  game.state.cameraScrollStep.value = 0;
  game.memory.write8(ds, 0x758a, 0);

  return scrollPlayerPositions.map((x) => {
    game.state.entityXLow.set(0, x & 255);
    game.state.entityXHigh.set(0, x >>> 8);
    // Call the original player-X speed selector with its live previous speed
    // and request; stop at our sentinel return address after its genuine RET.
    game.push(0xffff);
    game.registers.ip = 0x1f83;

    for (let block = 0; game.registers.ip !== 0xffff && block < 20; block++) {
      game.step();
    }

    assert.equal(game.registers.ip, 0xffff);

    return { x, request: game.memory.read8(ds, 0x758a), step: game.state.cameraScrollStep.value };
  });
}

const scrollRequests = captureScrollRequests();
const routes = [];
const inputAt = values['every-phase'] ? singlePixelCameraInput : cameraInput;
const verifyRoute = values['every-phase']
  ? (await import('./camera.mjs')).verifyCameraRoute
  : undefined;

for (const [index, count] of checkpointCounts.entries()) {
  for (let checkpoint = 0; checkpoint < count; checkpoint++) {
    for (const profile of ['cga', 'ega']) {
      const name = [index + 1, checkpoint, profile].join('/');

      const route = capture(index + 1, checkpoint, profile, inputAt);

      routes.push(route);

      if (verifyRoute) {
        await verifyRoute(route, inputAt);
      }

      console.log(`Captured original camera route ${name}`);
    }
  }
}

const actual = { revision, scrollRequests, routes };

if (values.record) {
  writeFileSync(values.record, `${JSON.stringify(actual, null, 2)}\n`);
} else {
  const expected = JSON.parse(readFileSync(new URL('./camera-observations.json', import.meta.url)));

  assert.equal(expected.revision, revision);
  assert.deepEqual(
    actual.scrollRequests,
    expected.scrollRequests,
    'original scroll request transitions',
  );
  assert.equal(actual.routes.length, expected.routes.length);

  for (const [index, route] of actual.routes.entries()) {
    const calibrated = expected.routes[index];
    const label = `original ${route.level}/${route.checkpoint}/${route.graphics}`;

    if (verifyRoute) {
      assert.deepEqual(
        [route.level, route.checkpoint, route.graphics, route.origin, route.firstHold.column],
        [
          calibrated.level,
          calibrated.checkpoint,
          calibrated.graphics,
          calibrated.origin,
          calibrated.firstHold.column,
        ],
        label,
      );
    } else {
      assert.deepEqual(route, calibrated, label);
    }
  }

  const frames = routes.reduce((sum, route) => sum + route.segments.at(-1).frame, 0);

  console.log(`Matched ${routes.length} original camera routes across ${frames} frames.`);
}

if (streetArt) {
  verifyStreetArtwork(streetArt, values['bake-art']);
}
