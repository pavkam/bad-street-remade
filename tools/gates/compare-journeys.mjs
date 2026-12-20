// Compares the pictures two builds of the game present over whole journeys: the menu, games of one
// and two players, game over, the high-score table with its name entry, the demo, the stage cards
// and the time bonus, and random keys over the menu and the first stage. The tapes reach few of
// these, so a change to how a screen or the status panel is drawn can pass every replay and still
// paint them wrongly.
//
//   node tools/gates/compare-journeys.mjs <old build> <new build> [--random N] [--only text] [--jobs N] [--save directory]
//     [--except left,top,width,height[;left,top,width,height…]]
//
// A build is a checkout whose `npm run build` has been run. Both builds play every journey with the
// same keys, the same random numbers and the same clock; every picture they present is hashed, and
// the two sequences are compared present by present. A journey is a script (below) that presses
// keys and, where a screen is far away, sets lives, a score or a stage's end at a frame boundary,
// the same way in both builds. The result is one line, "n journeys, n presents, n differ", then the
// first difference of each kind (the step of the journey it happened in). --save writes both
// pictures of those first differences as PNG files. --random is the number of random journeys (200).
// A random key sequence can confirm Quit in the lobby. Both runs must take that exit
// on the same presentation. A scripted journey always has to reach its last command.
// Exit code 1 for any difference or unexpected ending.
//
// --except leaves a rectangle of the 320 x 200 picture out of the comparison, or several, with a
// semicolon between them. It is for a difference that is meant: a run without it shows that the change
// is there, and a run with its rectangles left out and 0 differ shows that it is nowhere else.
//
// How it was tried: the change of the status panel to values once left the second player's lives bar
// in a one-player game started after a two-player game, and every replay passed. 7a296020 is the
// build before that change and 0a201677 a build with the fault;
//
//   node tools/gates/compare-journeys.mjs <7a296020> <0a201677> --only 'one player after two'
//
// reports 359 of 1163 presents different, the first at the one-player game's stage start. A journey
// for a suspected fault should be tried the same way, on a build that has it: the same journey with
// the two-player game ended by game over sees nothing, because no lives are left to leave behind.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';
import { panoramaStandIns } from '../../tests/adapters/stand-in-artwork.mjs';

/** Steps (presents, boundaries, clock ticks and input waits) a script may wait for one condition. */
const PATIENCE = 400_000;
/** Presents after which a journey that has not ended is stopped. */
const PRESENT_BUDGET = 40_000;
/**
 * Steps without a present after which a script stops waiting for presents: some loops of the game
 * wait for a held key to be released and present nothing until it is.
 */
const QUIET_STEPS = 2000;
/** Steps without a present after which a journey fails as stalled. */
const STALL_STEPS = 5000;
const DONE = Symbol('journey done');

/**
 * The colors (0xRRGGBB a pixel) a build shows for a picture, whatever it holds: palette numbers (a
 * build from before pictures held colors, with its `palette`) or colors as the canvas holds them.
 */
/**
 * The part of a build that holds everyone in the street: the player's record (`player`) and, where a
 * build keeps it there, the unit the gauge follows (`opponent`). The game holds them as a list (`units`).
 * A build from before 2026-12-18 holds five slots instead, a static array of records (`slots`, called its
 * entities before #1389), and its `units` is something else.
 */
function unitsOf(components) {
  if (components.playfield?.units) {
    return components.playfield.units;
  }

  return typeof components.units?.present === 'function'
    ? components.units
    : (components.slots ?? components.entities);
}

/**
 * Everyone in the street but the player, in the order they came in. A build that still has the five
 * slots holds no such order and gives them in slot order.
 */
function othersOf(units) {
  if (typeof units.present !== 'function') {
    return [1, 2, 3, 4].map((slot) => units.items[slot]);
  }

  return units
    .present()
    .map((unit) => unit.state ?? unit)
    .filter((state) => state !== units.player);
}

function shownColors(video, palette) {
  if (!(video instanceof Uint32Array)) {
    return Uint32Array.from(video, (number) => palette[number]);
  }

  const bytes = new Uint8Array(video.buffer, video.byteOffset, video.length * 4);

  const colors = new Uint32Array(video.length);

  for (let at = 0; at < video.length; at++) {
    colors[at] = (bytes[at * 4] << 16) | (bytes[at * 4 + 1] << 8) | bytes[at * 4 + 2];
  }

  return colors;
}

/** Rendered text can bring a frame above the 256 colors an indexed PNG can hold. */
function pngOf(colors) {
  const picture = new PNG({ width: 320, height: 200 });

  for (const [at, color] of colors.entries()) {
    picture.data.writeUInt32BE(((color << 8) | 255) >>> 0, at * 4);
  }

  return PNG.sync.write(picture);
}

/** The picture as it is compared: without the rectangles --except names. */
function compared(video) {
  if (except === undefined || video.length !== 320 * 200) {
    return video;
  }

  const copy = video.slice();

  for (const rectangle of except.split(';')) {
    const [left, top, width, height] = rectangle.split(',').map(Number);

    for (let y = top; y < top + height; y++) {
      copy.fill(0, y * 320 + left, y * 320 + left + width);
    }
  }

  return copy;
}

function seeded(seed) {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;

    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const characters = {
  Digit1: '1',
  Digit2: '2',
  Digit3: '3',
  Digit4: '4',
  Enter: '\r',
  Backspace: '\b',
  KeyA: 'A',
  KeyB: 'B',
  KeyC: 'C',
  KeyD: 'D',
  KeyE: 'E',
  KeyZ: 'Z',
  Semicolon: ':',
  Space: ' ',
};

/** Sets the stage clock's seconds: a build from before 2026-12-17 kept them on a clock object of the session. */
function setSecondsRemaining(session, seconds) {
  if (session.clock === undefined) {
    session.secondsRemaining = seconds;
  } else {
    session.clock.secondsRemaining = seconds;
  }
}

/** What a script can do. Every action that takes time is a generator, used with yield*. */
function makeHand(context) {
  const hand = {
    get game() {
      return context.game;
    },
    get parts() {
      // A build from before 2026-12-17 holds its parts on `components`; a later one is one Game.
      return context.game.components ?? context.game;
    },
    /** Everyone in the street, whichever way the build holds them (`unitsOf`). */
    get units() {
      return unitsOf(hand.parts);
    },
    step(name) {
      context.label = name;
    },
    press(code) {
      context.game.keyboard.press(code, characters[code]);
    },
    release(code) {
      context.game.keyboard.release(code);
    },
    *presents(count) {
      const end = context.presents.length + count;

      context.quiet = 0;

      while (context.presents.length < end && context.quiet < QUIET_STEPS) {
        yield;
      }
    },
    *until(condition, what) {
      for (let waited = 0; !condition(); waited++) {
        if (waited > PATIENCE) {
          throw new Error(`waited too long for ${what}`);
        }

        yield;
      }
    },
    *boundary(name) {
      const seen = context.seen[name] ?? 0;

      yield* hand.until(() => (context.seen[name] ?? 0) > seen, name);
    },
    /** Releases `code` if the game has stopped presenting, and waits until it presents again. */
    *letGo(code) {
      if (context.stall >= QUIET_STEPS) {
        const before = context.presents.length;

        hand.release(code);
        yield* hand.until(() => context.presents.length > before, 'a present after the release');
      }
    },
    *tap(code, held = 6) {
      hand.press(code);
      yield* hand.presents(held);
      hand.release(code);
      yield* hand.presents(3);
    },
    *atMenu() {
      yield* hand.boundary('menu.ready');
      yield* hand.presents(4);
    },
    *start() {
      hand.step('stage start');
      hand.press('Digit3');
      yield* hand.boundary('stage.enter');
      hand.release('Digit3');
    },
    *frames(count) {
      for (let frame = 0; frame < count; frame++) {
        yield* hand.boundary('stage.frame.after');
      }
    },
    /**
     * Lose the life in play at the next frame; with `last`, the player's last one (play gets there by
     * losing the others). A score given to a player is one play can reach: the time bonus adds single
     * points, so that is any score up to 999,999.
     */
    *die({ last = false, score } = {}) {
      yield* hand.boundary('stage.frame.after');
      const { session } = hand.parts;
      const { units } = hand;

      if (last) {
        session.active.lives = 1;
      }

      if (score !== undefined) {
        session.active.score = score;
      }

      units.player.health = 0;
    },
    /** End the stage at the next frame with these seconds left on its clock. */
    *clear(seconds, set = {}) {
      yield* hand.boundary('stage.frame.after');
      const { session } = hand.parts;

      // Older builds' adapters name the state as one `completion` object, newer ones as the player's fields.
      const done = context.completion(0);

      const { streetId, ...rest } = set;
      if (streetId !== undefined && 'streetIndex' in session.active) {
        set = { ...rest, streetIndex: streetId - 1 };
      }
      Object.assign(session.active, 'stage' in done ? done : { completion: done }, set);
      context.progress(session.active);
      setSecondsRemaining(session, seconds);
    },
    /**
     * From a running game to the menu: every player loses their last life. `scores` gives the score
     * each player ends with (by ordinal), `names` the keys typed when a score takes a place.
     */
    *gameOver({ scores = {}, names = [], leave } = {}) {
      const menus = context.seen['menu.enter'] ?? 0;
      let frames = context.seen['stage.frame.after'] ?? 0;
      let polls = context.seen['high-score.key'] ?? 0;
      let typed = 0;
      let wait = 0;
      let held;
      let heldAt = 0;
      let left = false;

      while ((context.seen['menu.enter'] ?? 0) === menus) {
        if ((context.seen['stage.frame.after'] ?? 0) > frames) {
          frames = context.seen['stage.frame.after'];
          const { session } = hand.parts;
          const { units } = hand;

          if (frames % 25 === 0) {
            hand.step('game over');
            session.active.lives = 1;
            session.active.score =
              scores[session.activePlayerOrdinal ?? { first: 1, second: 2 }[session.turn]] ?? 120;
            units.player.health = 0;
          }
        }

        if ((context.seen['high-score.key'] ?? 0) > polls) {
          polls = context.seen['high-score.key'];
          hand.step('name entry');

          if (held !== undefined) {
            hand.release(held);
            held = undefined;
          } else if (typed < names.length && ++wait >= 9) {
            wait = 0;
            held = names[typed++];
            heldAt = context.presents.length;
            hand.press(held);
          }
        }

        // The key that ends a name has no name-entry poll after it to be released at.
        if (
          held !== undefined &&
          (context.presents.length - heldAt >= 40 || context.quiet >= QUIET_STEPS)
        ) {
          hand.release(held);
          held = undefined;
        }

        if (leave !== undefined && !left && typed >= names.length && typed > 0) {
          left = true;
          yield* hand.presents(12);
          hand.step('leaving the table');
          hand.press(leave);
          yield* hand.presents(8);
          hand.release(leave);
        }

        yield;
      }

      // Enter ends a name and, held, leaves the table: the menu can open before the release above.
      if (held !== undefined) {
        hand.release(held);
      }
    },
  };

  return hand;
}

function scripted() {
  const list = [];
  const add = (name, script) => list.push({ name, seed: 1000 + list.length, script });
  const opened = (script) =>
    function* (h) {
      h.step('menu');
      yield* h.atMenu();
      yield* script(h);
    };

  const twoPlayers = function* (h) {
    yield* h.tap('Digit2');
  };

  add(
    'one player after two',
    opened(function* (h) {
      yield* twoPlayers(h);
      yield* h.start();
      h.step('two-player game');
      yield* h.frames(60);
      yield* h.die();
      yield* h.boundary('stage.enter');
      yield* h.frames(40);
      // Left while both players have lives: what the second panel shows must not reach the next game.
      h.step('two-player game left by 1');
      h.press('Digit1');
      yield* h.presents(8);
      h.release('Digit1');
      yield* h.presents(60);
      h.press('KeyA');
      yield* h.boundary('menu.ready');
      h.release('KeyA');
      yield* h.presents(12);
      yield* h.tap('Digit2');
      yield* h.start();
      h.step('one-player game after two');
      yield* h.frames(120);
      yield* h.die();
      yield* h.boundary('stage.enter');
      yield* h.frames(60);
    }),
  );
  add(
    'one player after a two-player game over',
    opened(function* (h) {
      yield* twoPlayers(h);
      yield* h.start();
      h.step('two-player game');
      yield* h.frames(60);
      yield* h.die();
      yield* h.boundary('stage.enter');
      yield* h.frames(40);
      yield* h.gameOver();
      yield* h.atMenu();
      yield* h.tap('Digit2');
      yield* h.start();
      h.step('one-player game after two');
      yield* h.frames(120);
      yield* h.die();
      yield* h.boundary('stage.enter');
      yield* h.frames(60);
    }),
  );
  add(
    'two players after one',
    opened(function* (h) {
      yield* h.start();
      h.step('one-player game');
      yield* h.frames(60);
      yield* h.gameOver();
      yield* h.atMenu();
      yield* twoPlayers(h);
      yield* h.start();
      h.step('two-player game after one');
      yield* h.frames(100);
      yield* h.die();
      yield* h.boundary('stage.enter');
      yield* h.frames(60);
      yield* h.die();
      yield* h.boundary('stage.enter');
      yield* h.frames(40);
    }),
  );

  for (const players of [1, 2]) {
    for (let player = 1; player <= players; player++) {
      for (const [kind, score] of [
        ['without a place', 130],
        ['with a place', 45_670],
      ]) {
        add(
          `game over ${kind}, player ${player} of ${players}`,
          opened(function* (h) {
            if (players === 2) {
              yield* twoPlayers(h);
            }

            yield* h.start();
            yield* h.frames(30);
            yield* h.gameOver({ scores: { [player]: score }, names: ['KeyA', 'KeyB', 'Enter'] });
            yield* h.atMenu();
            h.step('menu after game over');
            yield* h.presents(40);
          }),
        );
      }
    }
  }

  const names = {
    'full name': ['KeyA', 'KeyB', 'KeyC', 'Enter'],
    // Enter ends the name as a key; the number pad's 5 only as fire, which leaves the table too.
    'ended by fire': ['KeyA', 'Numpad5'],
    'more than full': ['KeyA', 'KeyB', 'KeyC', 'KeyD', 'KeyE', 'Enter'],
    erase: ['KeyA', 'Backspace', 'KeyD', 'KeyB', 'Backspace', 'Backspace', 'KeyZ', 'Enter'],
    'erase on empty': ['Backspace', 'Backspace', 'KeyA', 'Enter'],
    nothing: ['Enter'],
    'ended by 1': ['KeyA', 'Digit1'],
    colon: ['Semicolon', 'KeyA', 'Enter'],
    space: ['KeyA', 'Space', 'KeyB', 'Enter'],
    'idle timeout': [],
    'one letter then idle': ['KeyC'],
  };

  for (const [kind, keys] of Object.entries(names)) {
    add(
      `name entry: ${kind}`,
      opened(function* (h) {
        yield* h.start();
        yield* h.frames(30);
        yield* h.gameOver({ scores: { 1: 45_670 }, names: keys });
        yield* h.atMenu();
        yield* h.presents(30);
      }),
    );
  }

  for (const score of [
    1731, 2260, 5770, 6020, 6080, 7780, 8170, 8190, 9790, 9830, 123_456, 999_999,
  ]) {
    add(
      `table place for ${String(score)}`,
      opened(function* (h) {
        yield* h.start();
        yield* h.frames(30);
        yield* h.gameOver({ scores: { 1: score }, names: ['KeyA', 'KeyB', 'KeyC', 'Enter'] });
        yield* h.atMenu();
        yield* h.presents(30);
      }),
    );
  }

  add(
    'a game started directly after the table',
    opened(function* (h) {
      yield* h.start();
      yield* h.frames(30);
      yield* h.gameOver({
        scores: { 1: 45_670 },
        names: ['KeyA', 'KeyB', 'KeyC', 'Enter'],
        leave: 'Enter',
      });
      yield* h.boundary('menu.ready');
      yield* h.start();
      h.step('game directly after the table');
      yield* h.frames(150);
    }),
  );
  add(
    'two games into the table',
    opened(function* (h) {
      for (const [score, keys] of [
        [45_670, ['KeyA', 'KeyB', 'KeyC', 'Enter']],
        [7780, ['KeyD', 'Enter']],
      ]) {
        yield* h.start();
        yield* h.frames(30);
        yield* h.gameOver({ scores: { 1: score }, names: keys });
        yield* h.atMenu();
      }

      yield* h.presents(30);
    }),
  );

  const idleToDemo = function* (h) {
    h.step('menu idle');
    // The finished demo stays the game's session while the menu is up, so wait for the next one's stage.
    do {
      yield* h.boundary('stage.setup');
    } while (!h.parts.session.isDemo);
    h.step('demo');
  };

  add(
    'menu idle until the demo, a key in the demo, menu again',
    opened(function* (h) {
      yield* idleToDemo(h);
      yield* h.presents(260);
      h.step('key in the demo');
      h.press('KeyA');
      yield* h.boundary('menu.ready');
      h.release('KeyA');
      h.step('menu after the demo');
      yield* h.presents(60);
      yield* h.start();
      h.step('game after the demo');
      yield* h.frames(100);
    }),
  );
  add(
    'the demo to its end, its table, the menu, the demo again',
    opened(function* (h) {
      yield* idleToDemo(h);
      yield* h.boundary('menu.ready');
      h.step('menu after a whole demo');
      yield* idleToDemo(h);
      yield* h.presents(200);
    }),
  );
  add(
    'a game over, then the demo',
    opened(function* (h) {
      yield* h.start();
      yield* h.frames(30);
      yield* h.gameOver({});
      yield* h.atMenu();
      yield* idleToDemo(h);
      yield* h.boundary('menu.ready');
      h.step('menu after the demo');
      yield* h.presents(60);
    }),
  );

  // What a game leaves behind (lives, scores, turn, clock, the menu's number of players) must not reach
  // the pictures of the menu or the demo after it.
  const demoTwice = function* (h) {
    yield* idleToDemo(h);
    yield* h.boundary('menu.ready');
    h.step('menu after the demo');
    yield* h.presents(60);
    yield* idleToDemo(h);
    yield* h.presents(200);
  };

  add(
    'the demo after a two-player game over',
    opened(function* (h) {
      yield* twoPlayers(h);
      yield* h.start();
      h.step('two-player game');
      yield* h.frames(40);
      yield* h.gameOver({ scores: { 1: 4321, 2: 98_765 }, names: ['KeyB', 'Enter'] });
      yield* demoTwice(h);
    }),
  );
  add(
    'the demo after a two-player game left on the second turn',
    opened(function* (h) {
      yield* twoPlayers(h);
      yield* h.start();
      h.step('two-player game');
      yield* h.frames(60);
      yield* h.die({ score: 4321 });
      yield* h.boundary('stage.enter');
      yield* h.frames(40);
      h.step('two-player game left by 1');
      h.press('Digit1');
      yield* h.presents(8);
      h.release('Digit1');
      yield* h.presents(60);
      h.press('KeyA');
      yield* h.boundary('menu.ready');
      h.release('KeyA');
      yield* demoTwice(h);
    }),
  );
  add(
    'the demo after a one-player game left with two lives and a score',
    opened(function* (h) {
      yield* h.start();
      yield* h.frames(60);
      h.parts.session.active.lives = 3;
      yield* h.die({ score: 54_321 });
      yield* h.boundary('stage.enter');
      yield* h.frames(40);
      h.step('one-player game left by 1');
      h.press('Digit1');
      yield* h.presents(8);
      h.release('Digit1');
      yield* h.presents(60);
      h.press('KeyA');
      yield* h.boundary('menu.ready');
      h.release('KeyA');
      yield* demoTwice(h);
    }),
  );
  add(
    'the menu left on two players, then the demo',
    opened(function* (h) {
      yield* twoPlayers(h);
      yield* demoTwice(h);
    }),
  );
  add(
    'the demo player dies',
    opened(function* (h) {
      yield* idleToDemo(h);
      yield* h.frames(40);
      yield* h.die();
      h.step('demo table');
      yield* h.boundary('menu.ready');
      yield* h.presents(60);
    }),
  );

  for (const after of [1, 25, 90, 200]) {
    add(
      `a key in the demo after ${String(after)} presents`,
      opened(function* (h) {
        yield* idleToDemo(h);
        yield* h.presents(after);
        h.press('KeyB');
        yield* h.boundary('menu.ready');
        h.release('KeyB');
        yield* h.presents(40);
      }),
    );
  }

  const bonuses = [
    ['no seconds left', 0, {}],
    ['7 seconds', 7, {}],
    ['99 seconds', 99, {}],
    ['123 seconds', 123, {}],
    ['160 seconds, the longest clock of a street', 160, {}],
    ['an extra life in the bonus', 1, { score: 49_999, lives: 2 }],
    ['into stage 10', 45, { streetId: 9, stageNumber: 9 }],
  ];

  for (const [kind, seconds, set] of bonuses) {
    add(
      `time bonus: ${kind}`,
      opened(function* (h) {
        yield* h.start();
        yield* h.frames(20);
        yield* h.clear(seconds, set);
        h.step('time bonus and next stage card');
        yield* h.boundary('stage.enter');
        h.step('stage after the bonus');
        yield* h.frames(80);
      }),
    );
  }

  add(
    'time bonus: player two clears',
    opened(function* (h) {
      yield* twoPlayers(h);
      yield* h.start();
      yield* h.frames(30);
      yield* h.die();
      yield* h.boundary('stage.enter');
      yield* h.frames(20);
      yield* h.clear(84);
      h.step('player two time bonus');
      yield* h.boundary('stage.enter');
      yield* h.frames(60);
      yield* h.die();
      yield* h.boundary('stage.enter');
      yield* h.frames(40);
    }),
  );

  for (const [kind, code] of [
    ['1', 'Digit1'],
    ['another key', 'KeyA'],
    ['Enter', 'Enter'],
  ]) {
    for (const after of [3, 30, 90, 160]) {
      add(
        `time bonus or stage card skipped by ${kind} after ${String(after)} presents`,
        opened(function* (h) {
          yield* h.start();
          yield* h.frames(20);
          yield* h.clear(123);
          yield* h.boundary('stage.setup');
          h.step(`skip by ${kind}`);
          yield* h.presents(after);
          h.press(code);
          yield* h.presents(8);
          h.release(code);
          yield* h.presents(260);
        }),
      );
    }
  }

  for (const after of [2, 12, 40]) {
    add(
      `the street entering, left by 1 after ${String(after)} presents`,
      opened(function* (h) {
        h.press('Digit3');
        yield* h.boundary('stage.setup');
        h.release('Digit3');
        h.step('street entering');
        yield* h.presents(after);
        h.press('Digit1');
        yield* h.presents(8);
        h.release('Digit1');
        yield* h.presents(240);
      }),
    );
  }

  add(
    'every menu option once',
    opened(function* (h) {
      h.step('menu: street');
      yield* h.tap('Digit1');
      yield* h.presents(12);
      h.step('menu: players');
      yield* h.tap('Digit2');
      yield* h.presents(12);
      h.step('menu: controls');
      yield* h.tap('Digit3');
      yield* h.presents(12);
      h.step('menu: controls back');
      yield* h.tap('Digit3');
      yield* h.presents(12);
      h.step('menu: start');
      yield* h.start();
      yield* h.frames(80);
    }),
  );
  add(
    'the menu through every street it can offer and round again',
    opened(function* (h) {
      // The highest street the menu remembers: a game raises it below eight only (lobby/lobby.ts). Older
      // builds keep it in the session.
      const { session, lobby } = h.parts;

      if (lobby?.offerStreet) {
        lobby.offerStreet('furthestStreetIndex' in lobby ? 6 : 7);
      } else {
        ('furthestStreetId' in session ? session : lobby.menu).furthestStreetId = 7;
      }

      for (let choice = 0; choice < 17; choice++) {
        h.step(`menu: street choice ${String(choice)}`);
        yield* h.tap('Digit1');
        yield* h.presents(5);
      }

      for (let choice = 0; choice < 5; choice++) {
        h.step(`menu: players choice ${String(choice)}`);
        yield* h.tap('Digit2');
        h.step(`menu: controls choice ${String(choice)}`);
        yield* h.tap('Digit3');
      }
    }),
  );

  for (let street = 2; street <= 10; street++) {
    add(
      `a game on street ${String(street)}, a death, game over`,
      opened(function* (h) {
        yield* h.start();
        yield* h.frames(10);
        // As after winning the street before it: the stage number goes with the street.
        yield* h.clear(31, { streetId: street - 1, stageNumber: street - 1 });
        h.step(`street ${String(street)}`);
        yield* h.boundary('stage.enter');
        h.press('ArrowRight');
        yield* h.frames(90);
        h.release('ArrowRight');
        h.press('Enter');
        yield* h.frames(40);
        h.release('Enter');
        yield* h.die();
        yield* h.boundary('stage.enter');
        yield* h.frames(30);
        yield* h.gameOver();
        yield* h.atMenu();
      }),
    );
  }

  add(
    'a fight with the enemy gauge, then a new game of one and of two',
    opened(function* (h) {
      yield* h.start();
      h.step('fight');

      for (let round = 0; round < 6; round++) {
        h.press('ArrowRight');
        yield* h.frames(35);
        h.release('ArrowRight');
        h.press('Enter');
        yield* h.frames(25);
        h.release('Enter');
        h.units.player.health = 10;
      }

      yield* h.gameOver();
      yield* h.atMenu();
      yield* h.start();
      h.step('new game after a fight');
      yield* h.frames(90);
      yield* h.gameOver();
      yield* h.atMenu();
      yield* h.tap('Digit2');
      yield* h.start();
      h.step('two players after a fight');
      yield* h.frames(90);
    }),
  );

  // What is set by hand here is what play passes through: the player at full stamina (10), a clock
  // under every street's limit, the player a few steps from an enemy, and each enemy at a stamina
  // between its first and its last (checked below).
  //
  // Two enemies fought in turn, both alive: one with little stamina left and one with nearly all of
  // it, so that the opponent's gauge has to change when the hit goes from one to the other. The
  // player is put beside the enemy to be hit. Keep both enemies on screen with distinct stamina
  // in both builds. The game's own hits move the panel between them.
  for (let street = 2; street <= 4; street++) {
    add(
      `two enemies fought in turn on street ${String(street)}`,
      opened(function* (h) {
        yield* h.start();
        yield* h.frames(10);
        // As after winning the street before it: the stage number goes with the street.
        yield* h.clear(31, { streetId: street - 1, stageNumber: street - 1 });
        h.step(`street ${String(street)}`);
        yield* h.boundary('stage.enter');
        const { hud, session } = h.parts;
        const { units } = h;
        const fighters = () =>
          othersOf(units).filter(
            (entity) => entity.role !== undefined && !/bubble|bomb|heart/.test(entity.role),
          );
        let pair = [];

        h.press('ArrowRight');

        for (let frame = 0; frame < 1500 && pair.length < 2; frame++) {
          yield* h.boundary('stage.frame.after');
          units.player.health = 10;
          setSecondsRemaining(session, 99);
          pair = fighters().slice(0, 2);

          if (pair.length === 1) {
            // Stay by the first until the street sends a second.
            h.release('ArrowRight');
            pair[0].health = Math.min(pair[0].health, 9);
          } else if (pair.length === 0) {
            h.press('ArrowRight');
          }
        }

        h.release('ArrowRight');

        if (pair.length < 2) {
          throw new Error('the street never had two enemies at once');
        }

        // One nearly beaten, the other with what it has: the gauge has to change between them.
        const stamina = [1, pair[1].health];

        if (pair[0].health < stamina[0] || stamina[1] <= stamina[0]) {
          throw new Error('the two enemies cannot be told apart by their stamina');
        }

        // A patrolling enemy can leave while we fight the other one. Keep them far enough
        // apart that one blow cannot reach both, and leave room for the player on the left.
        const holdPosition = (enemy, index) => {
          enemy.x = index === 0 ? 108 : 230;
          enemy.health = stamina[index];
        };
        const panel = 'opponent' in units ? units : (hud.gauges ?? hud);

        pair.forEach(holdPosition);

        const keys = [
          ['Enter', 'ArrowRight'],
          ['Enter'],
          ['Enter', 'ArrowDown'],
          ['Enter', 'ArrowUp'],
        ];
        const fight = function* (which) {
          h.step(`street ${String(street)}, hitting enemy ${String(which + 1)}`);
          const target = pair[which];

          for (let attempt = 0; attempt < 120 && panel.opponent !== target; attempt++) {
            const held = keys[attempt % keys.length];

            for (let frame = 0; frame < 14; frame++) {
              yield* h.boundary('stage.frame.after');
              units.player.health = 10;
              setSecondsRemaining(session, 99);
              pair.forEach(holdPosition);

              if (frame === 0) {
                units.player.x = (target.x + 512 - 12 - 6 * (attempt % 5)) % 512;
              }

              if (frame === 2) {
                held.forEach((code) => h.press(code));
              }

              if (frame === 9) {
                held.forEach((code) => h.release(code));
              }
            }

            held.forEach((code) => h.release(code));
          }

          if (panel.opponent !== target || target.role === undefined) {
            throw new Error(`the gauge never selected enemy ${String(which + 1)}`);
          }

          h.step(`street ${String(street)}, after a hit on enemy ${String(which + 1)}`);

          for (let frame = 0; frame < 25; frame++) {
            yield* h.boundary('stage.frame.after');
            units.player.health = 10;
            pair.forEach(holdPosition);
          }
        };

        for (const which of [0, 1, 0, 1]) {
          yield* fight(which);
        }
      }),
    );
  }

  return list;
}

function randomJourney(index) {
  return {
    name: `random keys ${String(index)}`,
    seed: 50_000 + index,
    allowMenuQuit: true,
    *script(h) {
      const random = seeded(90_000 + index);
      const pick = (values) => values[Math.floor(random() * values.length)];
      const menuKeys = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit4', 'Digit2', 'KeyA'];
      const playKeys = [
        'ArrowRight',
        'ArrowRight',
        'ArrowLeft',
        'ArrowUp',
        'ArrowDown',
        'Enter',
        'Enter',
        'KeyA',
        'KeyB',
        'Backspace',
        'Digit2',
        'Digit3',
        'Digit4',
      ];

      h.step('menu');
      yield* h.atMenu();

      for (let choices = Math.floor(random() * 6); choices > 0; choices--) {
        yield* h.tap(pick(['Digit1', 'Digit2', 'Digit3', 'Digit2']));
      }

      yield* h.start();
      h.step('random keys');
      let mode = 'play';
      // Older builds name the demo by the session's mode, newer ones say whether it is one.
      const sessionKind = () => {
        const { session } = h.parts;

        return (session.isDemo ?? session.mode.kind === 'demo') ? 'demo' : 'players';
      };
      let seen = sessionKind();

      for (let action = 0; action < 34; action++) {
        const dice = random();

        if (dice < 0.06) {
          h.units.player.health = 0;
          h.step('random keys after a death');
        } else if (dice < 0.09) {
          h.parts.session.active.lives = 1;
          h.parts.session.active.score = pick([90, 3000, 45_670]);
          h.units.player.health = 0;
          h.step('random keys after a last life');
        } else if (dice < 0.12 && mode === 'play') {
          h.press('Digit1');
          yield* h.presents(6);
          h.release('Digit1');
          mode = 'left';
          h.step('random keys after 1');
        }

        const code = pick(random() < 0.25 ? menuKeys : playKeys);

        h.press(code);
        const held = 2 + Math.floor(random() * 30);
        const end = held + Math.floor(random() * 12);

        for (let spent = 0; spent < end; spent++) {
          if (spent === held) {
            h.release(code);
          }

          yield* h.presents(1);
          yield* h.letGo(code);
        }

        h.release(code);

        if (sessionKind() !== seen) {
          seen = sessionKind();
          h.step(`random keys, ${seen}`);
        }
      }
    },
  };
}

async function loadBuild(root) {
  // Builds differ in where the game's modules sit (dist/game/, or dist/ between two changes of
  // 2026-12-17): a module that is not where this build asks is looked for in the other place.
  const load = (path) =>
    import(pathToFileURL(resolve(root, path)).href).catch((error) => {
      const other = path.startsWith('dist/game/')
        ? path.replace('dist/game/', 'dist/')
        : path.replace('dist/', 'dist/game/');

      if (!path.startsWith('dist/') || !existsSync(resolve(root, other))) {
        throw error;
      }

      return import(pathToFileURL(resolve(root, other)).href);
    });

  async function loadArtwork() {
    for (const path of ['dist/compiled-artwork.js', 'dist/page/compiled-artwork.js']) {
      if (existsSync(resolve(root, path))) {
        return (await load(path)).default;
      }
    }

    // Earlier builds exposed a named export in the artwork, rendering or game module.
    const previous = await load(
      existsSync(resolve(root, 'dist/artwork/bundled-artwork.js'))
        ? 'dist/artwork/bundled-artwork.js'
        : 'dist/artwork/index.js',
    )
      .catch(() => load('dist/rendering/artwork.js'))
      .catch(() => load('dist/game.js'));

    return previous.BUNDLED_ARTWORK ?? (await load('dist/resources.js')).BUNDLED_ARTWORK;
  }

  const [
    gameModule,
    { default: palette },
    shippedArtwork,
    { Panorama },
    completion,
    probe,
    keyboard,
  ] = await Promise.all([
    // The loop moved into the page's module on 2026-12-17.
    // The game moved into a folder of its own later that day.
    load('dist/game/game.js').catch(() =>
      load('dist/game.js').then((game) =>
        game.BadstrGame || game.Game ? game : load('dist/controller.js'),
      ),
    ),
    // A build whose pictures hold colors has no palette.
    load('dist/rendering/compiled-palette.js').catch(() => ({ default: {} })),
    loadArtwork(),
    // A street's picture has no class of its own since 2026-12-17 (the compositor).
    load('dist/rendering/panorama.js').catch(() => ({})),
    load('tests/adapters/stage-completion.mjs'),
    load('tests/adapters/session-probe.mjs'),
    // The journeys press the old menu keys; a build from before 2026-12-16 still has that menu.
    // Only builds that supplied a browser keyboard through the host need one here.
    load('dist/keyboard/browser-keyboard.js').catch(() => undefined),
  ]);

  const { font } = existsSync(resolve(root, 'tests/adapters/node-font.mjs'))
    ? await load('tests/adapters/node-font.mjs')
    : {};

  // Journeys sample what remains visible on each tick, including unchanged menus and stage cards.
  const createGame = existsSync(resolve(root, 'tests/adapters/visible-frames.mjs'))
    ? (await load('tests/adapters/visible-frames.mjs')).recordedGame
    : gameModule.game;

  return {
    // Supply services in the options and in the separate argument used by older builds.
    newGame: (artwork, environment) =>
      createGame
        ? createGame({ artwork, font, ...environment }, environment)
        : gameModule.Game
          ? new gameModule.Game({ artwork, font }, environment)
          : new gameModule.BadstrGame(artwork, environment),
    newKeyboard: () => keyboard && new keyboard.BrowserKeyboard(),
    // Older builds exported the compiled palette under its original British spelling.
    palette: palette.colors ?? palette.colours ?? [],
    // Both builds draw the same made-up streets, so a repainted background is not a difference of play.
    artwork: { ...shippedArtwork, panoramas: panoramaStandIns(Panorama) },
    completion: completion.completionOfByte,
    progress: (player) => probe.setProgress(player, 1),
  };
}

/** Play one journey on one build; `keep` gives the present whose pixels are returned whole. */
async function play(build, journey, keep) {
  const random = seeded(journey.seed);
  const context = {
    presents: [],
    quiet: 0,
    stall: 0,
    seen: {},
    label: 'opening',
    completion: build.completion,
    progress: build.progress,
    game: undefined,
  };
  const labels = [];
  let picture;
  let failure;
  let atMenu = false;
  let menuQuit = false;
  let tick = 0;
  let stepping = false;
  const step = () => {
    if (stepping || context.script === undefined) {
      return;
    }

    stepping = true;
    context.quiet++;
    context.stall++;

    if (context.stall > STALL_STEPS) {
      stepping = false;

      throw new Error(`stalled: nothing presented for ${String(STALL_STEPS)} steps`);
    }

    try {
      if (context.script.next().done) {
        throw DONE;
      }
    } finally {
      stepping = false;
    }
  };

  // A build from before 2026-12-16 presents the pixels alone.
  function render(shown) {
    const video = shownColors(shown.pixels ?? shown, build.palette);

    if (context.presents.length === keep) {
      picture = video;
    }

    context.presents.push(
      createHash('sha1')
        .update(String(video.length))
        .update(compared(video))
        .digest('base64')
        .slice(0, 12),
    );
    labels.push(context.label);
    context.quiet = 0;
    context.stall = 0;

    if (context.presents.length > PRESENT_BUDGET) {
      throw new Error('the journey exceeded its presentation budget');
    }

    step();
  }

  const game = build.newGame(build.artwork, {
    randomInteger: (limit) => Math.floor(random() * limit),
    clock: {
      // Older builds ask for the tape position directly. New clocks take millisecond deadlines.
      readTick: () => tick,
      // The browser wakes on the first whole millisecond at or after the recorded deadline.
      readMilliseconds: () => Math.ceil(tick * (1000 / 18)),
      async waitUntil(deadline) {
        while (this.readMilliseconds() < deadline) {
          await this.waitForNextTick();
        }

        return this.readMilliseconds();
      },
      async waitMilliseconds(ms) {
        if (ms === 0) {
          tick++;
          step();
        }
      },
      async waitForNextTick() {
        tick++;
        step();

        return tick;
      },
    },
    // Older builds ask for one tone at a time.
    speaker: { playTone() {}, playTones() {}, playNoise() {}, silence() {} },
    keyboard: build.newKeyboard(),
    async waitMilliseconds() {},
    async yieldInput() {
      tick++;
      step();
    },
    renderer: { render },
    render,
    // Older builds called the same host callback present().
    present: render,
    onBoundary(name, current) {
      if (name === 'menu.ready') {
        atMenu = true;
      } else if (name === 'stage.setup') {
        atMenu = false;
      }

      context.game = current;
      context.seen[name] = (context.seen[name] ?? 0) + 1;
      step();
    },
  });
  context.game = game;
  context.script = journey.script(makeHand(context));

  try {
    await game.run();
    // The title menu calls stop() only after confirmation. A bare return,
    // a stop during play or a premature end in a scripted journey still fails.
    if (journey.allowMenuQuit && atMenu && game.isStopped?.()) {
      menuQuit = true;
    } else {
      failure = 'the game ended before the journey';
    }
  } catch (error) {
    if (error !== DONE) {
      failure = `${context.label}: ${String(error?.message ?? error)}`;
    }
  }

  return { presents: context.presents, labels, failure, picture, menuQuit };
}

async function compare(oldRoot, newRoot, journeys, save) {
  const [before, after] = await Promise.all([loadBuild(oldRoot), loadBuild(newRoot)]);
  const results = [];

  for (const journey of journeys) {
    const was = await play(before, journey);
    const is = await play(after, journey);
    const length = Math.max(was.presents.length, is.presents.length);
    const kinds = {};
    let differ = 0;

    if (was.menuQuit !== is.menuQuit) {
      const stopped = was.menuQuit ? was : is;

      stopped.failure = 'only this build quit at the menu';
    }

    for (let present = 0; present < length; present++) {
      if (was.presents[present] !== is.presents[present]) {
        const kind = is.labels[present] ?? was.labels[present];

        differ++;
        kinds[kind] ??= present;
      }
    }

    if (save !== undefined) {
      for (const [kind, present] of Object.entries(kinds).slice(0, 3)) {
        for (const [side, build] of [
          ['old', before],
          ['new', after],
        ]) {
          const { picture } = await play(build, journey, present);

          if (picture?.length === 320 * 200) {
            const file = `${journey.name} - ${kind} - ${String(present)} - ${side}.png`;

            writeFileSync(join(save, file.replaceAll(/[/:]/g, '')), pngOf(picture));
          }
        }
      }
    }

    // One line per journey as it ends, so a long run shows its first difference at once.
    process.stderr.write(
      `${journey.name}: ${String(is.presents.length)} presents, ${String(differ)} differ${was.menuQuit && is.menuQuit ? ', both quit at the menu' : ''}${Object.entries(
        kinds,
      )
        .map(([kind, present]) => `; first in "${kind}" at ${String(present)}`)
        .join(
          '',
        )}${[was.failure && ` old failed: ${was.failure}`, is.failure && ` new failed: ${is.failure}`].filter(Boolean).join('')}\n`,
    );
    results.push({
      name: journey.name,
      presents: is.presents.length,
      differ,
      kinds,
      failures: [was.failure && `old: ${was.failure}`, is.failure && `new: ${is.failure}`].filter(
        Boolean,
      ),
    });
  }

  return results;
}

const args = process.argv.slice(2);
const option = (name) => {
  const at = args.indexOf(name);

  return at < 0 ? undefined : args.splice(at, 2)[1];
};

const randomCount = Number(option('--random') ?? 200);
const only = option('--only');
const jobs = Number(option('--jobs') ?? Math.max(1, Math.min(8, cpus().length - 2)));
const save = option('--save');
const except = option('--except');
const shard = option('--shard');
const [oldRoot, newRoot] = args;

if (oldRoot === undefined || newRoot === undefined) {
  console.error(
    'Usage: node tools/gates/compare-journeys.mjs <old build> <new build> [--random N] [--only text] [--jobs N] [--save directory]',
  );
  process.exit(2);
}

const all = [
  ...scripted(),
  ...Array.from({ length: randomCount }, (_, index) => randomJourney(index)),
].filter((journey) => only === undefined || journey.name.includes(only));

if (save !== undefined) {
  mkdirSync(save, { recursive: true });
}

if (shard !== undefined) {
  const [index, count] = shard.split('/').map(Number);
  const mine = all.filter((_, at) => at % count === index);

  process.stdout.write(JSON.stringify(await compare(oldRoot, newRoot, mine, save)));
} else {
  const count = Math.min(jobs, all.length);
  const shards = await Promise.all(
    Array.from(
      { length: count },
      (_, index) =>
        new Promise((done, failed) => {
          const child = spawn(
            process.execPath,
            [
              fileURLToPath(import.meta.url),
              oldRoot,
              newRoot,
              '--random',
              String(randomCount),
              ...(only === undefined ? [] : ['--only', only]),
              ...(save === undefined ? [] : ['--save', save]),
              ...(except === undefined ? [] : ['--except', except]),
              '--shard',
              `${String(index)}/${String(count)}`,
            ],
            { stdio: ['ignore', 'pipe', 'inherit'] },
          );
          let output = '';

          child.stdout.setEncoding('utf8');
          child.stdout.on('data', (text) => {
            output += text;
          });
          child.on('close', (code) => {
            if (code === 0) {
              done(JSON.parse(output));
            } else {
              failed(new Error(`shard ${String(index)} exited with ${String(code)}`));
            }
          });
        }),
    ),
  );
  const results = shards.flat();
  const sum = (field) => results.reduce((total, result) => total + result[field], 0);
  const first = new Map();
  let failures = 0;

  for (const result of results) {
    for (const [kind, present] of Object.entries(result.kinds)) {
      if (!first.has(kind)) {
        first.set(kind, `${result.name}, present ${String(present)}`);
      }
    }

    for (const failure of result.failures) {
      failures++;
      console.log(`did not finish: ${result.name}: ${failure}`);
    }
  }

  console.log(
    `${String(results.length)} journeys, ${String(sum('presents'))} presents, ${String(sum('differ'))} differ`,
  );

  for (const [kind, where] of first) {
    console.log(`first difference in "${kind}": ${where}`);
  }

  process.exitCode = sum('differ') > 0 || failures > 0 ? 1 : 0;
}
