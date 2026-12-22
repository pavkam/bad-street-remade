import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import { fileBitmap } from './adapters/artwork.mjs';
import { colorOf, SCREEN_COLORS } from '../dist/rendering/color.js';
import { camera } from '../dist/playfield/camera.js';
import { streetScenery } from '../dist/playfield/drawing.js';
import { surface } from '../dist/rendering/surface.js';
import { image } from '../dist/rendering/index.js';
import { game } from '../dist/game/game.js';
import { testHost } from '../dist/testing/test-host.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';
import { promenadeStreet } from '../dist/examples/promenade/street.js';
import { panorama, street } from '../dist/streets/engine/index.js';
import { LONG_STREETS } from '../dist/streets/long-streets.js';
import { nextShippedStreetIndex, SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';
import { StreetColumnUnits, WorldView } from '../dist/geometry.js';

const directory = new URL('../assets/graphics/panoramas/', import.meta.url);
const pictures = new Map(
  readdirSync(directory)
    .filter((file) => file.endsWith('.png'))
    .map((file) => [file.slice(0, -4), fileBitmap(new URL(file, directory).pathname)]),
);

// The route determines which sign the player passes, including both approaches to the cinema.
const destinations = [
  'pizza',
  'zoo',
  'wash',
  'docks',
  'court',
  'ritz',
  'scrap',
  'ramen',
  'fair',
  'gym',
  'bank',
  'strip',
  'bingo',
  'plaza',
];
const blocks = [
  ['pizza-shop', 'fire-escape', 'clothesline', 'brownstones'],
  ['park-bench', 'zoo-gate', 'bent-bars', 'snack-cart'],
  ['laundromat', 'lost-socks', 'duck-mural', 'spin-dryers'],
  ['anchor-inn', 'fish-market', 'tugboat', 'ice-house', 'dock-crane'],
  ['sneaker-wall', 'el-stairs', 'basketball-court', 'moto-garage'],
  ['cinema', 'moon-alley', 'projection-booth'],
  ['junk-cars', 'breaker-yard', 'pot-magnet', 'tyre-shop'],
  ['noodle-bar', 'lanterns', 'mask-shop', 'dojo'],
  ['funhouse', 'ticket-booth', 'ferris-wheel', 'carousel', 'prize-booth', 'mirrors'],
  ['sunset-bridge', 'loading-bay', 'glove-truck', 'crown-shutters', 'boxing-gym'],
  // The four streets that joined the ten borrow their scenery until their own is painted.
  [
    'bank-steps',
    'ticker-window',
    'revolving-door',
    'vault-van',
    'phone-booths',
    'office-lobby',
    'shoe-shine',
    'glass-tower',
  ],
  [
    'club-flamingo',
    'neon-row',
    'disco',
    'all-night-diner',
    'tattoo-parlour',
    'cab-rank',
    'casino-door',
  ],
  [
    'bingo-hall',
    'knitting-shop',
    'tea-rooms',
    'chemist',
    'cat-flap-house',
    'allotment-fence',
    'mobility-shop',
    'bandstand',
    'bus-shelter',
  ],
  [
    'plaza-arch',
    'grand-hotel',
    'fountain',
    'city-hall',
    'parade-stand',
    'statue-row',
    'champions-podium',
  ],
];

/** The blocks of each long street, by the place it takes in the list. */
const longBlocks = {
  0: [
    'pizza-shop',
    'fire-escape',
    'newsstand',
    'corner-deli',
    'clothesline',
    'barber-shop',
    'brownstones',
    'video-arcade',
  ],
  1: [
    'park-bench',
    'chess-tables',
    'duck-pond',
    'zoo-gate',
    'bent-bars',
    'monkey-house',
    'snack-cart',
    'ice-cream-van',
  ],
  2: [
    'laundromat',
    'dry-cleaner',
    'lost-socks',
    'soap-alley',
    'duck-mural',
    'tailor',
    'spin-dryers',
    'sock-stall',
  ],
  3: [
    'anchor-inn',
    'bait-shop',
    'fish-market',
    'net-loft',
    'tugboat',
    'crab-shack',
    'ice-house',
    'customs-shed',
    'dock-crane',
    'ferry-booth',
  ],
  4: [
    'sneaker-wall',
    'pawn-shop',
    'el-stairs',
    'subway-entrance',
    'basketball-court',
    'handball-wall',
    'moto-garage',
    'hoop-alley',
  ],
  5: ['cinema', 'ticket-queue', 'moon-alley', 'popcorn-stand', 'projection-booth', 'stage-door'],
  6: [
    'junk-cars',
    'car-crusher',
    'breaker-yard',
    'hubcap-fence',
    'pot-magnet',
    'scrap-office',
    'tyre-shop',
    'exhaust-heap',
  ],
  7: [
    'noodle-bar',
    'dumpling-cart',
    'lanterns',
    'fortune-teller',
    'mask-shop',
    'tea-house',
    'dojo',
    'gong-shop',
  ],
  8: [
    'funhouse',
    'strongman-bell',
    'ticket-booth',
    'candy-floss',
    'ferris-wheel',
    'ghost-train',
    'carousel',
    'duck-shoot',
    'prize-booth',
    'dodgems',
    'mirrors',
    'fish-bowl-stall',
  ],
  9: [
    'sunset-bridge',
    'weigh-in',
    'loading-bay',
    'punchbag-yard',
    'glove-truck',
    'trophy-shop',
    'crown-shutters',
    'roadwork-alley',
    'boxing-gym',
    'cut-man',
  ],
};

test('the street follows its blocks in order and points to the next district at every gate', () => {
  const used = new Set();

  // Each shipped street, then each long street that stands in one's place, with its own row.
  const walked = [
    ...SHIPPED_STREETS.map((street, index) => [index, street, blocks[index]]),
    ...LONG_STREETS.flatMap((street, index) =>
      street === SHIPPED_STREETS[index] ? [] : [[index, street, longBlocks[index]]],
    ),
  ];

  for (const [index, street, row] of walked) {
    // The last street leads nowhere and has no sign. Street 5 and street 10 keep the film posters
    // that stood behind their sign when both led to the Ritz.
    const next = destinations[nextShippedStreetIndex(index) ?? -1];
    const sections = next ? [...row, `to-${next}`] : [...row];

    if (
      next === 'ritz' ||
      street.panorama.name === 'street-5' ||
      street.panorama.name === 'court' ||
      street.panorama.name === 'boxing' ||
      street.panorama.name === 'street-10'
    ) {
      sections.push('film-posters');
    }

    const { width, height, pixels } = street.panorama;
    let left = 0;

    for (const name of sections) {
      used.add(name);
      const section = pictures.get(name);

      assert.ok(section, name);

      for (let y = 0; y < height; y++) {
        const at = y * width + left;

        assert.deepEqual(
          pixels.subarray(at, at + section.width),
          section.pixels.subarray(y * section.width, (y + 1) * section.width),
          name,
        );
      }

      if (name.startsWith('to-')) {
        for (const checkpoint of street.checkpoints) {
          const gate = street.columnAt(checkpoint.gate ?? 100) * StreetColumnUnits;

          assert.ok(left + section.width <= gate && left >= gate - 320, name);
        }
      }

      left += section.width;
    }

    assert.equal(left, width);
  }

  assert.deepEqual(used, new Set(pictures.keys()));
});

test('each section ends and begins with the same two joining strips, including the sidewalk', () => {
  const first = pictures.get('pizza-shop');

  for (const [name, part] of pictures) {
    assert.equal(part.height, WorldView.height, name);
    assert.equal(part.width % StreetColumnUnits, 0, name);
    assert.ok(!part.pixels.includes(SCREEN_COLORS.Transparent), name);

    for (let row = 0; row < part.height; row++) {
      for (const edge of [0, 1, -1, -2]) {
        const sample = (pic) => pic.pixels[(edge < 0 ? row + 1 : row) * pic.width + edge];

        assert.equal(sample(part), sample(first), name);
      }
    }
  }
});

function block(width, color, height = WorldView.height) {
  return image({ width, height, pixels: new Uint32Array(width * height).fill(color) });
}

test('repeating and rearranging scenery preserves every row and does not change the originals', () => {
  const red = block(8, colorOf(0xff0000));
  const blue = block(16, colorOf(0x0000ff));
  const strip = panorama('loop', blue, red, blue);

  assert.equal(strip.name, 'loop');
  assert.equal(strip.width, 40);

  for (let y = 0; y < strip.height; y++) {
    assert.deepEqual(
      [...strip.pixels.subarray(y * 40, y * 40 + 40)],
      [...blue.pixels.slice(0, 16), ...red.pixels.slice(0, 8), ...blue.pixels.slice(0, 16)],
    );
  }

  assert.equal(panorama('large', block(32, colorOf(1), 400)).width, 32);
});

test('bad seams fail while defining the street', () => {
  const solid = block(8, colorOf(0));

  assert.throws(() => panorama(''), TypeError);
  assert.throws(() => panorama('empty'), /section/);
  assert.throws(() => panorama('hole', solid, block(8, 0)), /opaque/);
  assert.throws(() => panorama('height', solid, block(16, colorOf(0), 400)), /height/);
  assert.throws(() => panorama('fraction', block(7, colorOf(0))), /columns/);
  assert.throws(() => panorama('broken', solid, { ...solid, width: 16 }), /dimensions/);
});

test('the camera crosses joins, interpolates and restarts beyond the original street lengths', () => {
  const [first, second] = SHIPPED_STREETS;
  const long = panorama('extended', first.panorama, second.panorama, first.panorama);
  const position = camera();
  const scenery = streetScenery({
    camera: position,
    units: { player: {}, present: () => [] },
    pictures: new Map(),
  });
  const screen = surface({ width: 320, height: 200 });

  function check(left) {
    for (let row = 0; row < WorldView.height; row++) {
      const target = row * 320;
      const source = row * long.width + left;

      assert.deepEqual(
        screen.pixels.subarray(target, target + 320),
        long.pixels.subarray(source, source + 320),
      );
    }
  }

  scenery.enter(long, 0);

  for (const column of [
    first.columns,
    230,
    256,
    first.columns + second.columns,
    long.width / 8 - 1,
  ]) {
    position.worldColumn = column;
    scenery.draw(screen);
    const start = (column - 40) * 8;

    check(start);
    position.worldColumn++;
    scenery.draw(screen, undefined, 0.5);
    check(start + 4);
    scenery.draw(screen);
    check(start + 8);
  }

  const checkpoint = first.columns + second.columns;

  scenery.enter(long, checkpoint);
  position.beginPrefill(checkpoint);

  while (position.isEntering()) {
    position.advance();
  }

  scenery.draw(screen);
  check(checkpoint * 8);
});

test('walking an extended promenade reaches the same gate from the start and the restart', async () => {
  const [first, second] = SHIPPED_STREETS;
  const extended = street({
    ...promenadeStreet(),
    panorama: panorama('extended', first.panorama, second.panorama, first.panorama),
    timeLimitSeconds: 240,
  });

  for (const [checkpoint, start] of extended.checkpoints.entries()) {
    const trial = game({ ...testHost(), ...STAND_IN_DISPLAY, streets: [extended] });

    trial.startSession(trial.newGame());
    trial.session.active.checkpoint = checkpoint;
    const field = trial.loadStreet();

    field.open();

    while (field.entering) {
      await field.step();
    }

    assert.equal(field.entry.firstColumn, extended.columnAt(start.at ?? 0));
    trial.keyboard.press('ArrowRight');

    for (let turn = 0; turn < 1800 && !field.cleared; turn++) {
      await field.playTurn(async () => 'continue');
    }

    assert.ok(field.cleared);
    assert.equal(field.camera.worldColumn, first.columns * 2 + second.columns);
    field.dispose();
  }
});
