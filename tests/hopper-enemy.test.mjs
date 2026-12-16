import assert from 'node:assert/strict';
import { EntityKind } from '../dist/game/entities/kinds.js';
import test from 'node:test';
import { build } from 'esbuild';
import { Impact, SpawnBehavior } from '../dist/game/actors/action.js';
import { CombatantActor } from '../dist/game/actors/combatant.js';
import { ProjectileActor } from '../dist/game/actors/props/projectile-actor.js';
import { GREY_STOOPS } from '../dist/scenarios/sceneries.js';
import { FAMILIES } from '../dist/game/actors/families.js';
import { rolesOf, sheetsOf } from '../dist/game/actors/family-tables.js';
import { checkFamilies } from '../dist/game/actors/family-checks.js';
import { ACTOR_CLASSES, actorSpawns } from './adapters/shipped.mjs';
import { SoundCueId } from '../dist/game/audio/sound-cues.js';
import { step } from '../dist/game/actors/shared/frames.js';
import { poseSheet } from '../dist/game/actors/shared/pose-sheet.js';
import { actorPoses, SHIPPED_SHEETS } from '../dist/game/actors/sheets.js';
import { ENTER_AT_OWNER, ENTER_FROM_RIGHT } from '../dist/game/entities/entry.js';
import { ArtworkVariant } from '../dist/game/entities/artwork-rules.js';
import { pictureRecord, spritesWithPictures } from '../dist/resources.js';
import { pictureFolder, readPictureFolder } from '../tools/picture-folder.mjs';
import { StreetRegistry } from '../dist/game/streets/registry.js';
import { ORIGINAL_SCENARIOS } from '../dist/scenarios/original-streets.js';
import { sixthStreet } from '../dist/scenarios/street-six.js';
import { completionOfByte } from './adapters/stage-completion.mjs';
import { runSession } from './adapters/street-game-fixture.mjs';
import { startCast } from './adapters/play-stage.mjs';
import { traceMove } from './adapters/move-trace.mjs';
import { HOPPER_PICTURES, pictures, pictures2x } from './adapters/hopper-family.mjs';

// The second worked enemy of docs/authoring-enemies.md: it throws a projectile of its own kind,
// jumps on an arc of its own and brings its own pictures and pose sheets from its own folder
// (tests/assets/hopper, plain test art), with nothing of the engine edited. The first, the brawler of
// synthetic-enemy.test.mjs, strikes in reach and wears the mafioso's sheet.
const ids = {
  kinds: { hopper: 'hopper', spark: 'spark' },
  presets: { hopper: 'hopper', spark: 'spark' },
  hits: { spark: 'spark' },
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
    pictures,
    { artScale },
  );
  const sparkSheet = poseSheet(
    'spark',
    {
      Bright: { anchor: 10, hurt: { near: 0, far: 20, floor: 0, ceiling: 36 } },
      Dim: { anchor: 10, hurt: { near: 0, far: 20, floor: 0, ceiling: 36 } },
    },
    {},
    pictures,
    { artScale },
  );
  const poses = hopperSheet.poses;

  /** The Hopper's moves: a throw and a jump (rows per update, negative is up; the arc ends where it began). */
  const moves = {
    walk: {
      stride: [
        step(poses.StepWide, { hold: 2, ground: true, speed: 3.75 }),
        step(poses.Stand, { hold: 2 }),
        step(poses.StepNear, { hold: 2 }),
      ],
    },
    throwSpark: {
      windUp: step(poses.Stand, { hold: 3, stop: true }),
      release: step(poses.Throw, { hold: 3 }),
      spark: {
        preset: ids.presets.spark,
        behavior: SpawnBehavior.Default,
        xOffset: 24,
        yOffset: -40,
        inheritFacing: true,
      },
      recover: step(poses.Stand, { hold: 2 }),
    },
    jump: {
      crouch: step(poses.Crouch, { hold: 2, ground: true, stop: true }),
      ascent: [-14, -8, -4, -2, 0].map((shift) => step(poses.Jump, { shift, speed: 6 })),
      descent: [2, 4, 8, 14].map((shift) => step(poses.StepNear, { shift, speed: 6 })),
      land: step(poses.Crouch, { hold: 2, ground: true, stop: true }),
    },
    spark: {
      flight: step(sparkSheet.poses.Bright, { speed: 14 }),
      hit: { definition: ids.hits.spark, anchor: null },
      hitCue: SoundCueId.Silence,
      expireCue: SoundCueId.Silence,
    },
  };

  class HopperActor extends CombatantActor {
    initialBehavior() {
      return this.select(this.approach.bind(this), 'spawn:default');
    }

    *approach() {
      this.face('linked');
      this.react('interruptible', () => this.horizontalPlayerDistance() < 120, {
        create: () => this.attack(),
      });

      for (;;) {
        yield* this.presentFrames(moves.walk.stride);
      }
    }

    *attack() {
      yield this.presentFrame(moves.throwSpark.windUp);
      yield this.presentFrame(moves.throwSpark.release);
      this.launch(moves.throwSpark.spark);
      yield this.presentFrame(moves.throwSpark.recover);
      yield this.presentFrame(moves.jump.crouch);
      yield* this.presentFrames(moves.jump.ascent);
      yield* this.presentFrames(moves.jump.descent);
      yield this.presentFrame(moves.jump.land);
      yield this.remove();
    }
  }

  class SparkActor extends ProjectileActor {
    initialBehavior() {
      return this.select(() => this.flyUntilHit(moves.spark), 'spawn:default');
    }
  }

  const HOPPER = {
    kinds: {
      [ids.kinds.hopper]: {
        actor: HopperActor,
        artwork: ArtworkVariant.LowerLeft,
        poses: hopperSheet,
      },
      [ids.kinds.spark]: { actor: SparkActor, artwork: ArtworkVariant.Prop, poses: sparkSheet },
    },
    spawns: {
      [ids.presets.hopper]: { role: ids.kinds.hopper, health: 2, entry: ENTER_FROM_RIGHT },
      [ids.presets.spark]: { role: ids.kinds.spark, health: 1, entry: ENTER_AT_OWNER },
    },
    hits: {
      [ids.hits.spark]: { impact: Impact.Combination, height: -40, near: 0, far: 20, damage: 1 },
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
  const sparkSlots = [];
  let hurtAt = null;

  for (let tick = 0; tick < 80; tick++) {
    stage.update();

    const [spark] = stage.withKind(ids.kinds.spark);

    if (spark !== undefined) {
      sparkSlots.push(spark.x);
    }

    if (hurtAt === null && stage.player.health < 10) {
      hurtAt = tick;
    }
  }

  assert.ok(sparkSlots.length > 1, 'a spark was thrown');
  assert.ok(sparkSlots.at(-1) < sparkSlots[0], 'it flew towards the player (left, decreasing x)');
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
  assert.ok(shown.has('hopper/down.bmp'), 'lying on its own picture');
});

test('the family brings its pictures: each pose is the size of its bitmap', () => {
  assert.equal(poses.StepWide.image, 'hopper/step-wide.bmp');
  assert.deepEqual(poses.StepWide.drawn, { bearing: 0, width: 42, bottomInset: 0, height: 82 });
  assert.deepEqual(sparkSheet.poses.Bright.drawn.width, 20);
  assert.equal(sparkSheet.poses.Bright.drawn.height, 18);
  assert.deepEqual(Object.keys(pictures).sort(), [
    'hopper/crouch.bmp',
    'hopper/down.bmp',
    'hopper/hurt.bmp',
    'hopper/jump.bmp',
    'hopper/stand.bmp',
    'hopper/step-near.bmp',
    'hopper/step-wide.bmp',
    'hopper/throw.bmp',
    'spark/bright.bmp',
    'spark/dim.bmp',
  ]);
});

test('the shipped sheets are the same objects with or without the family', () => {
  const sheets = sheetsOf([...FAMILIES, HOPPER]);

  assert.equal(sheetsOf(FAMILIES), SHIPPED_SHEETS);

  for (const [kind, sheet] of Object.entries(actorPoses)) {
    assert.equal(sheets.poses[kind], sheet);

    for (const pose of Object.values(sheet.poses)) {
      assert.equal(sheets.sheetOfPose.get(pose), kind);
    }
  }

  assert.equal(sheets.poses[ids.kinds.hopper], hopperSheet);
  assert.equal(sheets.sheetOfPose.get(poses.Jump), ids.kinds.hopper);
});

test('the new kinds are registered without touching the shipped ones', () => {
  const game = scenario().game;

  assert.equal(game.entities.items[1].role, ids.kinds.hopper);
  assert.equal(rolesOf([...FAMILIES, HOPPER])[ids.kinds.spark].sheet, ids.kinds.spark);
  assert.equal(ACTOR_CLASSES[ids.kinds.hopper], undefined);
  assert.equal(actorSpawns[ids.presets.hopper], undefined);
});

test('a picture the family lacks, has left over or names like a shipped one is an error', () => {
  const without = (name) =>
    Object.fromEntries(Object.entries(pictures).filter(([n]) => n !== name));
  const check = (family) => checkFamilies([...FAMILIES, family]);

  assert.throws(
    () => check({ ...HOPPER, pictures: without('hopper/jump.bmp') }),
    /Family sheet "hopper" names the picture hopper\/jump\.bmp, which the family does not bring/,
  );
  assert.throws(
    () =>
      check({
        ...HOPPER,
        pictures: { ...pictures, 'hopper/extra.bmp': pictures['hopper/down.bmp'] },
      }),
    /brings the picture hopper\/extra\.bmp, which no pose of its sheets names/,
  );
  assert.throws(
    () =>
      check({
        ...HOPPER,
        kinds: {
          ...HOPPER.kinds,
          [ids.kinds.hopper]: { ...HOPPER.kinds[ids.kinds.hopper], sheet: EntityKind.Mafioso },
        },
      }),
    /brings its own sheet and also wears/,
  );
  assert.throws(
    () => poseSheet('hopper', { Gone: { anchor: 2, hurt: BODY } }, {}, pictures),
    /No bitmap for pose hopper\/gone\.bmp/,
  );
  assert.throws(
    () =>
      spritesWithPictures(new Map([['hopper/down.bmp', {}]]), [
        { ...HOPPER, kinds: {}, spawns: {} },
      ]),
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
  const built = (
    await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)
  ).default;
  const decoded = pictureRecord(built);

  assert.deepEqual(
    Object.keys(decoded).sort(),
    Object.keys(await readPictureFolder(HOPPER_PICTURES)).sort(),
  );
  assert.deepEqual(decoded, await readPictureFolder(HOPPER_PICTURES));
});

const hopperStreet = {
  id: 11,
  nextId: 6,
  timeLimitSeconds: 60,
  enemyReach: 60,
  fastMomentum: true,
  strikes: { family: 'combination', sweep: true },
  scenery: GREY_STOOPS,
  colors: sixthStreet.colors,
};

test('the game draws the hopper from the pictures its family brings', async () => {
  const HOPPER_SPAWN = HOPPER.spawns[ids.presets.hopper];
  const cast = { entries: { right: HOPPER_SPAWN } };
  const streets = new StreetRegistry([
    ...ORIGINAL_SCENARIOS,
    {
      definition: hopperStreet,
      *play(scene) {
        yield scene.spawnPlayer('Enter the hopper street');
        yield scene.spawn(cast, 'Hopper', { from: 'right' });
        yield scene.waitForEnemies(cast, 'Hopper gone');
      },
    },
  ]);
  /** The same family with its pictures' body colour (10) painted another (12). */
  const recoloured = Object.fromEntries(
    Object.entries(pictures).map(([name, bytes]) => {
      const copy = new Uint8Array(bytes);

      for (let at = 118; at < copy.length; at++) {
        copy[at] = copy[at] === 10 ? 12 : copy[at];
      }

      return [name, copy];
    }),
  );
  /** The picture on the tenth frame after the hopper first stands in the street. */
  const frameWith = async (family) => {
    let frames = 0;
    let present = 0;
    let shown;

    await runSession(
      'ega',
      (name, game) => {
        if (name === 'menu.ready') {
          game.keyboard.press('Digit4', '4');
        }

        if (name === 'stage.setup') {
          Object.assign(game.components.session.active, {
            streetId: 11,
            checkpoint: 0,
            completion: completionOfByte(250),
            stageNumber: 10,
          });
        }

        if (name === 'stage.frame.after') {
          const here = game.components.entities.items.some(
            (entity) => entity.role === ids.kinds.hopper,
          );

          present = here ? present + 1 : present;

          if (present === 40) {
            shown = new Uint8Array(game.buffers.video);
          }

          return ++frames === 300 || shown !== undefined;
        }
      },
      { streets, families: [...FAMILIES, family] },
    );

    return shown;
  };

  const own = await frameWith(HOPPER);
  const other = await frameWith({ ...HOPPER, pictures: recoloured });
  const differing = own.reduce((count, pixel, at) => count + (pixel === other[at] ? 0 : 1), 0);

  assert.ok(own !== undefined && other !== undefined, 'the hopper stood in the street');

  // Until the renderer can draw a picture at a larger resolution it says so, rather than drawing it wrong.
  const double = makeHopper(pictures2x, 2).family;

  await assert.rejects(
    frameWith({
      ...HOPPER,
      kinds: { ...HOPPER.kinds, [ids.kinds.hopper]: double.kinds[ids.kinds.hopper] },
      pictures: double.pictures,
    }),
    /artScale 2/,
  );
  assert.ok(
    differing >= 100,
    `the figure is drawn from the family's bitmaps (${String(differing)} pixels differ)`,
  );
});
