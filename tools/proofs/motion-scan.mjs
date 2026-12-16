// Proof for docs/removed-actor-routines.md ("motionHeading and motionRate are one signed motionSpeed"):
// the largest speed times hold over every frame with a motion in a built tree, which must stay below
// half the world (256 units) for the wrap of a frame's distance to be dead.
//   node tools/proofs/motion-scan.mjs <repository root>
// A module that cannot be imported is reported and fails the run: the scan proves nothing about it.
import { readdirSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const HALF_WORLD_WIDTH = 256;
const REPORTED = 8;
const root = process.argv[2];

if (!root) {
  console.error('Usage: node tools/proofs/motion-scan.mjs <repository root>');
  process.exit(2);
}

const gameDirectory = `${root}/dist/game`;

function moduleFilesUnder(directory) {
  const files = [];

  for (const name of readdirSync(directory)) {
    const path = `${directory}/${name}`;

    if (statSync(path).isDirectory()) {
      files.push(...moduleFilesUnder(path));
    } else if (path.endsWith('.js')) {
      files.push(path);
    }
  }

  return files;
}

function isFrameWithMotion(value) {
  return (
    typeof value.hold === 'number' &&
    value.motion !== null &&
    typeof value.motion === 'object' &&
    'speed' in value.motion
  );
}

const frames = [];
const visited = new Set();

function collectFrames(value, path) {
  if (value === null || typeof value !== 'object' || visited.has(value)) {
    return;
  }

  visited.add(value);

  if (isFrameWithMotion(value)) {
    frames.push({
      path,
      speed: value.motion.speed,
      hold: value.hold,
      distance: Math.abs(value.motion.speed) * value.hold,
    });
  }

  for (const [name, member] of Object.entries(value)) {
    collectFrames(member, `${path}.${name}`);
  }
}

const unimportable = [];
const files = moduleFilesUnder(gameDirectory);

for (const file of files) {
  let exports;

  try {
    exports = await import(pathToFileURL(file).href);
  } catch (error) {
    unimportable.push(`${file}: ${error.message}`);
    continue;
  }

  for (const [name, value] of Object.entries(exports)) {
    collectFrames(value, `${file.replace(gameDirectory, '')}:${name}`);
  }
}

frames.sort((first, second) => second.distance - first.distance);
console.log(
  `${files.length} modules, ${frames.length} frames with a motion; the longest distances:`,
);

for (const frame of frames.slice(0, REPORTED)) {
  console.log(JSON.stringify(frame));
}

for (const message of unimportable) {
  console.error(`NOT SCANNED: ${message}`);
}

const longest = frames.length > 0 ? frames[0].distance : 0;
const dead = longest < HALF_WORLD_WIDTH;

console.log(
  `longest distance ${longest} against ${HALF_WORLD_WIDTH}: the wrap is ${dead ? 'dead' : 'REACHED'}`,
);
process.exitCode = unimportable.length > 0 || !dead || frames.length === 0 ? 1 : 0;
