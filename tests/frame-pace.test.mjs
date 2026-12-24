import { createHash } from 'node:crypto';
import { testHost } from '../dist/testing/test-host.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { ScriptedClock } from '../dist/testing/scripted-clock.js';
import { STEP_MS } from '../dist/timing.js';
import { jump } from '../dist/sounds/index.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';

/** A game on a clock the test moves: `frames(n)` gives the tick each of the next frames was shown on. */
function pacedGame(startTick = 0) {
  const clock = new ScriptedClock(startTick);
  const shown = [];
  const game = createGame({
    ...STAND_IN_DISPLAY,
    clock,
    randomInteger: () => 0,
    renderer: { render: () => shown.push(clock.tick) },
  });

  return {
    game,
    clock,
    shown,
    async frames(count) {
      const first = shown.length;

      for (let frame = 0; frame < count; frame++) {
        await game.playfield.step();
      }

      return shown.slice(first);
    },
  };
}

test('a frame is shown each tick', async () => {
  assert.deepEqual(await pacedGame().frames(4), [1, 2, 3, 4]);
});

test('a late audio wake plays eight beats at 112 BPM and keeps the beat under a jump', (t) => {
  const { game, clock } = pacedGame();
  const tick = t.mock.method(game.audio, 'tick');
  let time = 0;

  clock.readMilliseconds = () => time;
  game.startSoundTimer();
  game.audio.playMusic();
  // Eight updates take the theme through its opening pause into the first chord.
  time = 8 * STEP_MS;
  game.serviceSoundTimer();
  assert.equal(tick.mock.callCount(), 8);

  time += 8 * (60_000 / 112) + 1;
  game.serviceSoundTimer();
  assert.equal(tick.mock.callCount(), 8 + 64, 'eight mixer updates per beat');
  game.audio.play(jump, 'a jump during music');
  time += 4 * (60_000 / 112);
  game.serviceSoundTimer();
  game.serviceSoundTimer();
  assert.equal(tick.mock.callCount(), 8 + 64 + 32, 'four more beats, serviced once');
});

test('late frames are caught up', async () => {
  const { clock, frames } = pacedGame();

  await frames(2);
  clock.tick += 4;
  assert.deepEqual(await frames(6), [6, 6, 6, 6, 7, 8]);
});

test('on a computer that cannot keep up every turn still lets the page paint and take keys', async (t) => {
  const { clock, frames } = pacedGame();
  const wait = t.mock.method(clock, 'waitUntil');

  // Each turn takes two, so the game is late for good and now and then drops what it cannot catch up.
  for (let turn = 1; turn <= 40; turn++) {
    clock.tick += 2;
    await frames(1);
    assert.equal(wait.mock.callCount(), turn);
  }
});

test('after a pause the game goes on from where it is, however long the clock has run', async () => {
  const { clock, frames } = pacedGame();

  await frames(2);
  clock.tick += 100_000;
  assert.deepEqual(await frames(3), [100_002, 100_003, 100_004]);
});

test('Play goes straight to the menu: no card stands before it and no time passes', () => {
  const { game, clock, shown } = pacedGame();

  game.lobby.open();
  assert.deepEqual(shown, []);
  assert.equal(clock.tick, 0);
});

test('the game holds a still picture without composing frames or advancing the stage', async (t) => {
  const { game, shown, clock } = pacedGame();
  const draw = t.mock.method(game, 'drawFrame');
  const update = t.mock.method(game.playfield, 'step');
  const passClock = t.mock.method(game.session, 'advanceClock');

  await game.showImage(game.assets.splash, 1000);
  assert.deepEqual(shown, [0]);
  assert.equal(clock.tick, 18);
  assert.equal(draw.mock.callCount(), 0);
  assert.equal(update.mock.callCount(), 0);
  assert.equal(passClock.mock.callCount(), 0);
});

test('a held card advances time and sound without moving the street or redrawing the HUD', async (t) => {
  const { game, clock, shown } = pacedGame();
  const hud = t.mock.method(game.hud, 'draw');
  const update = t.mock.method(game.playfield, 'step');
  const passClock = t.mock.method(game.session, 'advanceClock');
  const sound = t.mock.method(game.audio, 'tick');

  game.startSoundTimer();
  game.showCard([{ x: 25, top: 20, text: 'STAGE 1' }]);
  assert.equal(await game.wait(1389), 'continue');
  assert.deepEqual(shown, [1]);
  assert.equal(clock.tick, 25);
  assert.equal(hud.mock.callCount(), 1);
  assert.equal(update.mock.callCount(), 0);
  assert.equal(passClock.mock.callCount(), 25);
  assert.equal(sound.mock.callCount(), 25);

  t.mock.method(game, 'pause', async () => 'to-menu');
  game.keyboard.press('Escape');
  assert.equal(await game.wait(556), 'to-menu');
  assert.equal(clock.tick, 25);
  assert.deepEqual(shown, [1]);
});

/** A game in a window the test resizes. `shown` keeps the width and the moment of every picture. */
function windowedGame() {
  const clock = new ScriptedClock(0);
  const shown = [];
  const renderer = {
    resolution: { width: 320, height: 240 },
    render: ({ width }) => shown.push([width, clock.tick]),
  };
  const game = createGame({ ...STAND_IN_DISPLAY, clock, randomInteger: () => 0, renderer });

  return {
    game,
    clock,
    shown,
    resize: (width) => (renderer.resolution = { width, height: (width * 3) / 4 }),
  };
}

test('a still screen is drawn again once, at the new size, on the turn after the window changes', async () => {
  const { game, shown, resize } = windowedGame();
  let painted = 0;

  game.showCard([{ x: 25, top: 20, text: 'STAGE 1' }], () => painted++);
  await game.waitFrame();
  await game.waitFrame();
  assert.deepEqual(shown, [[320, 1]]);
  resize(640);
  await game.waitFrame();
  await game.waitFrame();
  assert.deepEqual(shown, [
    [320, 1],
    [640, 2],
  ]);
  assert.equal(painted, 2);
});

test('the pause menu follows the window, and so does the card it covered', async () => {
  const { game, shown, resize } = windowedGame();

  game.startSession(game.newGame());
  game.showCard([{ x: 25, top: 20, text: 'STAGE 1' }]);
  await game.waitFrame();

  const paused = game.pause();
  const { waitFrame } = game;
  let turns = 0;

  game.waitFrame = async () => {
    turns++;

    if (turns === 3) {
      resize(640);
    } else if (turns === 6) {
      game.keyboard.press('Escape');
    }

    await waitFrame();
  };

  assert.equal(await paused, 'continue');
  // The menu in both sizes, then the card as it was left.
  assert.deepEqual(
    shown.map(([width]) => width),
    [320, 320, 640, 320],
  );
  await waitFrame();
  assert.equal(shown.at(-1)[0], 640);
  assert.equal(shown.length, 5);
});

test('the card of the original authors follows the window while it is held', async () => {
  const { game, clock, shown, resize } = windowedGame();
  const wait = clock.waitUntil.bind(clock);

  clock.waitUntil = async (...args) => {
    if (clock.tick === 4) {
      resize(640);
    }

    return wait(...args);
  };

  await game.showImage(game.assets.title, 1000, [{ x: 25, top: 20, text: 'PROGRAM' }]);
  assert.deepEqual(shown, [
    [320, 0],
    [640, 5],
  ]);
  assert.equal(clock.tick, 18);
});

test('a clock crossing the frame deadline between the check and the wait costs no extra tick', async () => {
  const { game, clock, shown } = pacedGame();
  const readTime = clock.readMilliseconds.bind(clock);
  let reads = 0;

  clock.readMilliseconds = () => {
    const tick = readTime();

    // The timer is serviced first, then the frame is checked against tick one.
    if (++reads === 2) {
      clock.tick++;
    }

    return tick;
  };

  await game.playfield.step();
  assert.deepEqual(shown, [1]);
});

test('a stopped game cannot render another picture or restart its loop', async () => {
  const { game, shown, clock } = pacedGame();

  game.stop();
  await game.showImage(game.assets.title, 1000);
  await game.playfield.step();
  await game.run();
  assert.deepEqual(shown, []);
  assert.equal(clock.tick, 0);
});

test('fractional wake times keep absolute deadlines and the same sound timeline', async (t) => {
  const { game, clock, frames } = pacedGame();
  const sound = t.mock.method(game.audio, 'tick');
  const deadlines = [];
  let time = 0;

  clock.readMilliseconds = () => time;
  clock.waitUntil = async (deadline) => {
    deadlines.push(deadline);
    time = deadline + 0.375;

    return time;
  };

  game.startSoundTimer();
  await frames(72);

  assert.equal(sound.mock.callCount(), 72);
  assert.equal(deadlines.at(-1), 4000);
  assert.deepEqual(
    deadlines,
    Array.from({ length: 72 }, (_, i) => (i + 1) * STEP_MS),
  );
});

test('the demo uses elapsed time from the first visible menu, even across a slow update', async () => {
  const { game, clock } = pacedGame();
  const visibleAt = 1350;
  const readings = [visibleAt, visibleAt + 8_999, visibleAt + 9_000];

  game.waitFrame = async () => {
    clock.tick++;
  };

  clock.readMilliseconds = () => readings[Math.max(0, clock.tick - 1)];
  const session = await game.lobby.choose();

  assert.ok(session.isDemo);
  assert.equal(clock.tick, 3);
});

test('a late opening picture does not extend its hold', async () => {
  const { game, clock } = pacedGame();

  clock.waitForNextTick = async () => {
    clock.tick += 100;

    return clock.tick;
  };

  await game.showImage(game.assets.title, 3000);
  assert.equal(clock.tick, 100);
});

test('extra refreshes move the picture without moving the simulation, input or sound', async (t) => {
  async function run(refreshes) {
    const pictures = [];
    const completed = [];
    const boundaries = [];
    const host = testHost({
      onPicture(image) {
        pictures.push(createHash('sha256').update(image.rgbaBytes()).digest('hex'));
      },
      onBoundary(name) {
        boundaries.push(name);

        if (name === 'frame.after') {
          completed.push(pictures.at(-1));
        }
      },
    });
    const current = createGame({ ...STAND_IN_DISPLAY, ...host });
    const wait = host.clock.waitUntil.bind(host.clock);

    host.clock.waitUntil = async (deadline, draw) => {
      for (const fraction of refreshes) {
        draw?.(deadline - (1 - fraction) * STEP_MS);
      }

      return wait(deadline);
    };

    current.startSession(current.newGame());
    current.startSoundTimer();
    current.audio.playMusic();
    const field = current.loadStreet();

    field.open();

    while (field.entering) {
      await field.step();
    }

    const player = field.units.unitOf(field.units.player);
    const sample = t.mock.method(player, 'sprite');

    current.keyboard.press('ArrowRight', 'ArrowRight');

    for (let turn = 0; turn < 24; turn++) {
      await field.playTurn(async () => 'continue');
    }

    return {
      pictures,
      outcome: {
        completed,
        spriteSamples: sample.mock.callCount(),
        boundaries,
        time: host.clock.readMilliseconds(),
        player: field.units.player.x,
        camera: field.camera.worldColumn,
        sounds: host.speaker.requests,
      },
    };
  }

  const original = await run([]);
  const smooth = await run([0.25, 0.5, 0.75]);

  assert.ok(original.outcome.spriteSamples > 0);
  assert.deepEqual(smooth.outcome, original.outcome);
  assert.equal(smooth.pictures.length, original.pictures.length * 4);
  assert.ok(new Set(smooth.pictures).size > new Set(original.pictures).size);
});
