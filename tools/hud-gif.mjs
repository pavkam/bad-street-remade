// Record docs/hud.gif: the shipped status panel through a staged fight, so that lost teeth, dazed
// faces and every change of opponent can be seen. Build first, then run from the repository root:
//   node tools/hud-gif.mjs [output.gif]
// It needs ffmpeg.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { PNG } from 'pngjs';
import fontUrl from '../dist/compiled-font.js';
import { DefaultResolution, HUD_HEIGHT } from '../dist/geometry.js';
import { cast } from '../dist/playfield/cast.js';
import { hud } from '../dist/hud/hud.js';
import { canvasFont } from '../dist/rendering/canvas-font.js';
import { surface } from '../dist/rendering/surface.js';

const { kinds } = cast();
const SCALE = 3;
/** The panel steps once a game update. A GIF holds a frame for whole centiseconds, so this is close. */
const FRAMES_PER_SECOND = '50/3';
const UPDATES_PER_CLOCK_SECOND = 12;

if (!GlobalFonts.register(Buffer.from(fontUrl.split(',')[1], 'base64'), 'Press Start 2P')) {
  throw new Error('Cannot load Press Start 2P');
}

/**
 * Each scene lasts some updates and shows the player's health and, if any, the opponent's. A lower
 * reading than the scene before knocks teeth out. Keeping the same name keeps the same opponent.
 */
const SCENES = [
  { updates: 24, health: 10 },
  { updates: 16, health: 10, foe: ['thug', 4] },
  { updates: 22, health: 10, foe: ['thug', 2] },
  { updates: 22, health: 8, foe: ['thug', 2] },
  { updates: 16, health: 8, foe: ['granny', 4] },
  { updates: 22, health: 8, foe: ['granny', 2] },
  { updates: 16, health: 8, foe: ['gorilla', 5] },
  { updates: 26, health: 5, foe: ['gorilla', 5] },
  { updates: 24, health: 5 },
];

const panel = hud({ font: canvasFont(createCanvas(1, 1).getContext('2d')) });
const screen = surface(DefaultResolution);
const width = DefaultResolution.width;
const height = (DefaultResolution.height * HUD_HEIGHT) / 100;
const frames = mkdtempSync(join(tmpdir(), 'hud-gif-'));
const opponents = new Map();

panel.reset();
panel.showPlayerLabel();
panel.showPlayer({ score: 7650, lives: 5, stage: 3 });
panel.showLeader({ name: 'AMB', score: 9820 });

let update = 0;

for (const { updates, health, foe } of SCENES) {
  let opponent;

  if (foe) {
    const [role, fangs] = foe;

    opponent = opponents.get(role) ?? { state: { role, health: fangs }, definition: kinds[role] };
    opponent.state.health = fangs;
    opponents.set(role, opponent);
  }

  for (let count = 0; count < updates; count++, update++) {
    panel.showTime(17 - Math.floor(update / UPDATES_PER_CLOCK_SECOND), 'running');
    panel.showStamina(health, opponent);
    panel.draw(screen);

    const png = new PNG({ width, height });

    png.data.set(screen.rgbaBytes().subarray(0, width * height * 4));
    writeFileSync(join(frames, `${String(update).padStart(4, '0')}.png`), PNG.sync.write(png));
  }
}

const output = process.argv[2] ?? 'docs/hud.gif';

execFileSync('ffmpeg', [
  ...['-y', '-v', 'error', '-framerate', FRAMES_PER_SECOND, '-i', join(frames, '%04d.png')],
  '-vf',
  `scale=${String(width * SCALE)}:-1:flags=neighbor,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none`,
  output,
]);
rmSync(frames, { recursive: true });
console.log(`Wrote ${output}: ${String(update)} frames`);
