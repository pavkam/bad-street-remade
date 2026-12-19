import { colorOf } from '../dist/rendering/color.js';
import { combinationStrike, forwardStrike, sweep } from '../dist/units/player.js';
import { SHIPPED_PICTURES } from './adapters/shipped-panoramas.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
import { hit } from '../dist/units/hit.js';
import { Impact } from '../dist/units/impact.js';
import { SpawnBehavior } from '../dist/units/action.js';
import { fighter } from '../dist/units/enemies/fighter.js';
import { projectile } from '../dist/units/projectiles/projectile.js';
import { street } from '../dist/streets/engine/index.js';
import { FAMILIES, spritesWithPictures, unitPoses } from '../dist/units/families.js';
import { cast } from '../dist/playfield/cast.js';
import { checkFamilies } from '../dist/units/family-checks.js';
import { unitKinds, unitSpawns } from './adapters/shipped.mjs';
import { step } from '../dist/units/shared/frames.js';
import { poseSheet } from '../dist/units/shared/pose-sheet.js';
import { ENTER_AT_OWNER, ENTER_FROM_RIGHT } from '../dist/units/entry.js';
import { UnitSize } from '../dist/units/unit-size.js';
import { pictureFolder, readPictureFolder } from '../tools/build/picture-folder.mjs';
import { TEN_STREETS } from './adapters/ten-streets.mjs';
import { enterAuthoredStreet, runSession } from './adapters/street-game-fixture.mjs';
import { startCast } from './adapters/play-stage.mjs';
import { statesOf } from './adapters/street-units.mjs';
import { traceMove } from './adapters/move-trace.mjs';
import { fileURLToPath } from 'node:url';

// The Hopper's pictures are plain test art from tests/assets/hopper, and the same drawn twice as large
// (tests/assets/hopper-2x, from the same draw.mjs): a family states artScale 2 for them and plays the
// same game.
const HOPPER_PICTURES = fileURLToPath(new URL('./assets/hopper', import.meta.url));
const pictures = await readPictureFolder(HOPPER_PICTURES);
const pictures2x = await readPictureFolder(
  fileURLToPath(new URL('./assets/hopper-2x', import.meta.url)),
);

// The second worked enemy of docs/authoring-enemies.md: it throws a projectile of its own kind,
// jumps on an arc of its own and brings its own pictures and pose sheets from its own folder
// (tests/assets/hopper, plain test art), with nothing of the engine edited. The first, the brawler of
// synthetic-enemy.test.mjs, strikes in reach and wears the mafioso's sheet.
const ids = {
  kinds: { hopper: 'hopper', spark: 'spark' },
  presets: { hopper: 'hopper', spark: 'spark' },
};
// World units: twice the pixels the numbers were first written in.
const BODY = { near: 8, far: 30, floor: 24, ceiling: 80 };

/** The Hopper family with its pictures at the given resolution; the authored numbers are the same. */
function makeHopper(pictures, artScale) {
  const hopperSheet = poseSheet(
    'hopper',
    {
      StepWide: { anchor: 20, hurt: BODY },
      Stand: { anchor: 20, hurt: BODY },
      StepNear: { anchor: 20, hurt: BODY },
      Throw: { anchor: 20, hurt: BODY },
      Jump: { anchor: 20, hurt: BODY },
      Crouch: { anchor: 20, hurt: { ...BODY, ceiling: 68 } },
      Hurt: { anchor: 20, hurt: BODY },
      Down: { anchor: 20, hurt: { near: 8, far: 36, floor: 4, ceiling: 26 } },
    },
    // What the shared hit reactions and the standard exit show, each a pose of this sheet.
    {
      stance: 'StepWide',
      walkSecond: 'Stand',
      walkThird: 'StepNear',
      recoil: 'Hurt',
      grounded: 'Down',
      reel: 'Hurt',
      head: 'Hurt',
      flinch: 'Crouch',
    },
    { pictures, artScale },
  );
  const sparkSheet = poseSheet(
    'spark',
    {
      Bright: { anchor: 10, hurt: { near: 0, far: 20, floor: 0, ceiling: 36 } },
      Dim: { anchor: 10, hurt: { near: 0, far: 20, floor: 0, ceiling: 36 } },
    },
    {},
    { pictures, artScale },
  );
  const poses = hopperSheet.poses;

  /** The Hopper's moves: a throw and a jump (rows per update, negative is up; the arc ends where it began). */
  const moves = {
    walk: {
      stride: [
        step(poses.StepWide, { milliseconds: 111, ground: true, unitsPerSecond: 67.5 }),
        step(poses.Stand, { milliseconds: 111 }),
        step(poses.StepNear, { milliseconds: 111 }),
      ],
    },
    throwSpark: {
      windUp: step(poses.Stand, { milliseconds: 167, stop: true }),
      release: step(poses.Throw, { milliseconds: 167 }),
      spark: {
        kind: ids.presets.spark,
        behavior: SpawnBehavior.Default,
        xOffset: 24,
        yOffset: 40,
        inheritFacing: true,
      },
      recover: step(poses.Stand, { milliseconds: 111 }),
    },
    jump: {
      crouch: step(poses.Crouch, { milliseconds: 111, ground: true, stop: true }),
      ascent: [14, 8, 4, 2, 0].map((shift) => step(poses.Jump, { shift, unitsPerSecond: 108 })),
      descent: [-2, -4, -8, -14].map((shift) =>
        step(poses.StepNear, { shift, unitsPerSecond: 108 }),
      ),
      land: step(poses.Crouch, { milliseconds: 111, ground: true, stop: true }),
    },
    spark: {
      flight: step(sparkSheet.poses.Bright, { unitsPerSecond: 252 }),
      hit: hit(Impact.Combination, { height: 40, near: 0, far: 20, damage: 1 }),
    },
  };

  const hopperUnit = fighter((base) => {
    const starts = { [SpawnBehavior.Default]: () => actor.approach() };
    const actor = Object.assign(base, {
      starts,

      *approach() {
        actor.face('partner');
        actor.react('interruptible', {
          when: () => actor.horizontalPlayerDistance() < 120,
          play: () => actor.attack(),
        });

        for (;;) {
          yield* actor.presentFrames(moves.walk.stride);
        }
      },

      *attack() {
        yield actor.presentFrame(moves.throwSpark.windUp);
        yield actor.presentFrame(moves.throwSpark.release);
        actor.launch(moves.throwSpark.spark);
        yield actor.presentFrame(moves.throwSpark.recover);
        yield actor.presentFrame(moves.jump.crouch);
        yield* actor.presentFrames(moves.jump.ascent);
        yield* actor.presentFrames(moves.jump.descent);
        yield actor.presentFrame(moves.jump.land);
        yield actor.remove();
      },
    });

    return actor;
  });

  const sparkUnit = (game, state) => {
    const base = projectile(game, state);

    const starts = { [SpawnBehavior.Default]: () => actor.flyUntilHit(moves.spark) };
    const actor = Object.assign(base, { starts });

    return actor;
  };

  const HOPPER = {
    kinds: {
      [ids.kinds.hopper]: {
        unit: hopperUnit,
        size: UnitSize.Ordinary,
        poses: hopperSheet,
      },
      [ids.kinds.spark]: { unit: sparkUnit, size: UnitSize.Prop, poses: sparkSheet },
    },
    spawns: {
      [ids.presets.hopper]: { role: ids.kinds.hopper, health: 2, entry: ENTER_FROM_RIGHT },
      [ids.presets.spark]: { role: ids.kinds.spark, health: 1, entry: ENTER_AT_OWNER },
    },
    pictures,
  };

  return { family: HOPPER, hopperSheet, sparkSheet };
}

const { family: HOPPER, hopperSheet, sparkSheet } = makeHopper(pictures, 1);
const poses = hopperSheet.poses;

/** Every update's state of the hopper, its spark and the player: what the rules decided. */
function playedState(family) {
  const stage = startCast({
    families: [...FAMILIES, family],
    cast: [{ preset: ids.presets.hopper, x: 300 }],
  });
  const states = [];

  for (let tick = 0; tick < 120; tick++) {
    stage.update();
    states.push(
      [ids.kinds.hopper, ids.kinds.spark].map((kind) =>
        stage.withKind(kind).map((entity) => ({
          x: entity.x,
          y: entity.y,
          projectedX: entity.seen.projectedX,
          facing: entity.facing,
          health: entity.health,
          pose: entity.shownPose?.image,
        })),
      ),
      { health: stage.player.health, x: stage.player.x },
    );
  }

  return states;
}

test('a family whose pictures are drawn twice as large plays exactly like the shipped resolution', () => {
  const double = makeHopper(pictures2x, 2);

  assert.equal(double.hopperSheet.poses.StepWide.artScale, 2);
  assert.deepEqual(
    double.hopperSheet.poses.StepWide.drawn,
    poses.StepWide.drawn,
    'the picture covers the same world units at twice the pixels',
  );
  assert.deepEqual(double.hopperSheet.poses.StepWide.hurt, poses.StepWide.hurt);
  assert.deepEqual(playedState(double.family), playedState(HOPPER));
});

test('a picture whose size is not a whole number of world units at its artScale is refused', () => {
  assert.throws(() => makeHopper(pictures, 4), /whole number of world units/);
  assert.throws(() => makeHopper(pictures, 0), /artScale/);
});

function scenario() {
  return startCast({
    families: [...FAMILIES, HOPPER],
    cast: [{ preset: ids.presets.hopper, x: 300 }],
  });
}

test('the hopper throws a spark of its own kind that flies at the player and hurts', () => {
  const stage = scenario();
  const sparkPlaces = [];
  let hurtAt = null;

  for (let tick = 0; tick < 80; tick++) {
    stage.update();

    const [spark] = stage.withKind(ids.kinds.spark);

    if (spark !== undefined) {
      sparkPlaces.push(spark.x);
    }

    if (hurtAt === null && stage.player.health < 10) {
      hurtAt = tick;
    }
  }

  assert.ok(sparkPlaces.length > 1, 'a spark was thrown');
  assert.ok(sparkPlaces.at(-1) < sparkPlaces[0], 'it flew towards the player (left, decreasing x)');
  assert.notEqual(hurtAt, null, 'it hurt the player');
  assert.equal(stage.player.health, 9, 'for the one damage of its hit');
  assert.equal(stage.present(ids.kinds.spark), false, 'and is gone after the hit');
});

test('a spark that misses flies on and leaves the screen', () => {
  const stage = scenario();

  stage.player.y = 90; // out of the spark's height
  let seen = false;

  for (let tick = 0; tick < 120; tick++) {
    stage.update();
    seen ||= stage.present(ids.kinds.spark);
  }

  assert.ok(seen);
  assert.equal(stage.present(ids.kinds.spark), false);
  assert.equal(stage.player.health, 10);
});

test('the hopper leaves the ground on its arc and comes down where it started', () => {
  const trace = traceMove({
    families: [...FAMILIES, HOPPER],
    cast: [{ preset: ids.presets.hopper, x: 300 }],
    kind: ids.kinds.hopper,
    updates: 70,
  });
  const rows = trace.map(({ y }) => y);
  const ground = rows[0];
  const peak = Math.min(...rows);

  assert.equal(ground - peak, 28, 'rises the 14 + 8 + 4 + 2 rows of the ascent');
  assert.equal(rows.at(-1), ground, 'and lands on the ground again');
  assert.ok(trace.length < 70, 'then leaves');
  assert.ok(
    trace.every(({ pose }) => pose?.startsWith('hopper/')),
    'showing only its own pictures',
  );
});

test('a beaten hopper plays the shared reactions on its own poses', () => {
  const stage = scenario();
  const shown = new Set();

  stage.update(5);
  stage.withKind(ids.kinds.hopper)[0].health = 0;

  for (let tick = 0; tick < 200 && stage.present(ids.kinds.hopper); tick++) {
    stage.update();
    shown.add(stage.withKind(ids.kinds.hopper)[0]?.shownPose?.image);
  }

  assert.equal(stage.present(ids.kinds.hopper), false, 'it died and left');
  assert.ok(shown.has('hopper/down'), 'lying on its own picture');
});

test('the family brings its pictures: each pose is the size of its bitmap', () => {
  assert.equal(poses.StepWide.image, 'hopper/step-wide');
  assert.deepEqual(poses.StepWide.drawn, { bearing: 0, width: 42, bottomInset: 0, height: 82 });
  assert.deepEqual(sparkSheet.poses.Bright.drawn.width, 20);
  assert.equal(sparkSheet.poses.Bright.drawn.height, 18);
  assert.deepEqual(Object.keys(pictures).sort(), [
    'hopper/crouch',
    'hopper/down',
    'hopper/hurt',
    'hopper/jump',
    'hopper/stand',
    'hopper/step-near',
    'hopper/step-wide',
    'hopper/throw',
    'spark/bright',
    'spark/dim',
  ]);
});

test('the shipped sheets are the same objects with or without the family', () => {
  const { kinds } = cast([...FAMILIES, HOPPER]);

  for (const [kind, sheet] of Object.entries(unitPoses)) {
    assert.equal(kinds[kind].poses, sheet);

    for (const pose of Object.values(sheet.poses)) {
      assert.equal(kinds[kind].pose(pose), pose);
    }
  }

  assert.equal(kinds[ids.kinds.hopper].poses, hopperSheet);
  assert.equal(kinds[ids.kinds.hopper].pose(poses.Jump), poses.Jump);
});

test('the new kinds are registered without touching the shipped ones', () => {
  assert.ok(scenario().present(ids.kinds.hopper), 'a hopper comes in');
  assert.equal(cast([...FAMILIES, HOPPER]).kinds[ids.kinds.spark].appearance, ids.kinds.spark);
  assert.equal(unitKinds[ids.kinds.hopper], undefined);
  assert.equal(unitSpawns[ids.presets.hopper], undefined);
});

test('a picture the family lacks, has left over or names like a shipped one is an error', () => {
  const without = (name) =>
    Object.fromEntries(Object.entries(pictures).filter(([n]) => n !== name));
  const check = (family) => checkFamilies([...FAMILIES, family]);

  assert.throws(
    () => check({ ...HOPPER, pictures: without('hopper/jump') }),
    /Family sheet "hopper" names the picture hopper\/jump, which the family does not bring/,
  );
  assert.throws(
    () =>
      check({
        ...HOPPER,
        pictures: { ...pictures, 'hopper/extra': pictures['hopper/down'] },
      }),
    /brings the picture hopper\/extra, which no pose of its sheets names/,
  );
  assert.throws(
    () => poseSheet('hopper', { Gone: { anchor: 2, hurt: BODY } }, {}, { pictures }),
    /No bitmap for pose hopper\/gone/,
  );
  assert.throws(
    () =>
      spritesWithPictures(new Map([['hopper/down', {}]]), [{ ...HOPPER, kinds: {}, spawns: {} }]),
    /brought twice/,
  );
});

test('the page finds a family folder without a list: the plugin bundles every bitmap in it', async () => {
  const bundle = await build({
    stdin: { contents: "export { default } from 'badstr:pictures:hopper';", resolveDir: '.' },
    bundle: true,
    write: false,
    format: 'esm',
    target: 'es2022',
    plugins: [pictureFolder('hopper', HOPPER_PICTURES)],
  });
  const source = bundle.outputFiles[0].text;
  const decoded = (
    await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)
  ).default;

  const originals = await readPictureFolder(HOPPER_PICTURES);

  assert.deepEqual(Object.keys(decoded).sort(), Object.keys(originals).sort());

  for (const [name, original] of Object.entries(originals)) {
    const bundled = decoded[name];

    assert.equal(bundled.width, original.width, name);
    assert.equal(bundled.height, original.height, name);
    assert.deepEqual(bundled.rgbaBytes(), original.rgbaBytes(), name);
  }
});

test('the game draws the hopper from the pictures its family brings', async () => {
  const HOPPER_SPAWN = HOPPER.spawns[ids.presets.hopper];
  const cast = { entries: { right: HOPPER_SPAWN } };
  const streets = [
    ...TEN_STREETS,
    street({
      timeLimitSeconds: 60,
      enemyReach: 60,
      fastMomentum: true,
      attacks: { up: combinationStrike, forward: forwardStrike, back: sweep },
      panorama: SHIPPED_PICTURES.get('street-1'),
      checkpoints: [
        {
          *play(scene) {
            yield* scene.spawn(cast, 'Hopper', { from: 'right' });
            yield scene.waitForEnemies(cast, 'Hopper gone');
          },
        },
      ],
    }),
  ];
  // The pictures are already decoded. Change only the green body and preserve each pose's shape.
  const body = colorOf(0x55ff55);
  const replacement = colorOf(0xff5555);
  const recolored = Object.fromEntries(
    Object.entries(pictures).map(([name, picture]) => [
      name,
      { ...picture, pixels: picture.pixels.map((pixel) => (pixel === body ? replacement : pixel)) },
    ]),
  );
  /** The picture on the fortieth frame with the hopper in the street. */
  const frameWith = async (family) => {
    let frames = 0;
    let present = 0;
    let shown;

    await runSession(
      (name, game) => {
        enterAuthoredStreet(name, game);

        if (name === 'stage.frame.after') {
          const here = statesOf(game).some((entity) => entity.role === ids.kinds.hopper);

          present = here ? present + 1 : present;

          if (present === 40) {
            shown = game.screen.pixels.slice();
          }

          return ++frames === 300 || shown !== undefined;
        }
      },
      { streets, families: [...FAMILIES, family] },
    );

    return shown;
  };

  const own = await frameWith(HOPPER);
  const other = await frameWith({ ...HOPPER, pictures: recolored });

  assert.ok(own !== undefined && other !== undefined, 'the hopper stood in the street');

  let differing = 0;

  for (const [at, pixel] of own.entries()) {
    if (pixel !== other[at]) {
      assert.equal(pixel, body);
      assert.equal(other[at], replacement);
      differing++;
    }
  }

  // The same figure drawn at twice the resolution (artScale 2) fills the same pixels of the screen.
  const double = makeHopper(pictures2x, 2).family;
  const doubled = await frameWith({
    ...HOPPER,
    kinds: { ...HOPPER.kinds, [ids.kinds.hopper]: double.kinds[ids.kinds.hopper] },
    pictures: double.pictures,
  });

  assert.deepEqual(doubled, own);
  assert.ok(
    differing >= 100,
    `the figure is drawn from the family's bitmaps (${String(differing)} pixels differ)`,
  );
});
