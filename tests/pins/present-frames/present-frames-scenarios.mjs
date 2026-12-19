import { ScriptedClock } from '../../../dist/testing/scripted-clock.js';
// Serves present-frames.json: the pictures presented per scenario, drawn from stand-in artwork.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { recordedGame } from '../../adapters/visible-frames.mjs';
import { STAND_IN_DISPLAY, standInNumbers } from '../../adapters/stand-in-artwork.mjs';

const PRESENT_BUDGET = 9000;

// A seeded sequence so every actor choice is the same in every profile and every build.
function seededDraws() {
  let state = 12345;

  return (limit) => {
    state = (state * 1103515245 + 12345) >>> 0;

    return (state >>> 16) % limit;
  };
}

/**
 * Run the controller with a scripted keyboard and record the hash of every picture it presents: its
 * color numbers, drawn from the stand-in artwork.
 */
export async function capture(script) {
  const stop = Symbol('scenario complete');
  const hashes = [];
  const clock = new ScriptedClock();
  const context = {
    frame: 0,
    menus: 0,
    stages: 0,
    keys: [],
    stop: () => {
      throw stop;
    },
  };
  const game = recordedGame({
    ...STAND_IN_DISPLAY,
    randomInteger: seededDraws(),
    clock,
    renderer: {
      render(picture) {
        assert.ok(hashes.length < PRESENT_BUDGET, 'presentation budget exhausted');
        hashes.push(
          createHash('sha256')
            .update(`${picture.width}x${picture.height}`)
            .update(standInNumbers(picture.pixels))
            .digest('hex')
            .slice(0, 16),
        );
      },
    },
    onBoundary(name, current) {
      if (name === 'menu.ready') {
        context.menus++;
      }

      if (name === 'stage.enter') {
        context.stages++;
        context.frame = 0;
      }

      if (name === 'stage.frame.after') {
        context.frame++;
      }

      script(name, current, context);
    },
  });

  await assert.rejects(game.run(), (error) => error === stop);

  return { presents: hashes.length, hashes };
}

const tap = (game, code, character) => {
  game.keyboard.press(code, character);
  game.keyboard.release(code);
};

/** Press each key after the menu has shown itself for a few frames, so every choice is displayed. */
function menuKeys(keys) {
  let pressed = 0;
  let frames = 0;

  return (name, game, context) => {
    if (name === 'menu.ready') {
      frames = 0;
    }

    if (name === 'frame.after' && context.stages === 0) {
      frames++;

      if (frames === 3 && pressed < keys.length) {
        tap(game, `Digit${keys[pressed]}`, keys[pressed]);
        pressed++;
      } else if (frames === 3) {
        context.stop();
      }
    }
  };
}

/** Hold movement and attack keys on fixed stage frames; the same tape runs in each stage scenario. */
function walkAndFight(game, frame) {
  const tape = [
    [3, 'press', 'ArrowRight'],
    [26, 'release', 'ArrowRight'],
    [30, 'press', 'Numpad5'],
    [32, 'release', 'Numpad5'],
    [36, 'press', 'ArrowLeft'],
    [44, 'release', 'ArrowLeft'],
    [48, 'press', 'ArrowDown'],
    [52, 'release', 'ArrowDown'],
    [54, 'press', 'Numpad5'],
    [55, 'release', 'Numpad5'],
    [58, 'press', 'ArrowRight'],
  ];

  for (const [at, action, key] of tape) {
    if (at === frame) {
      if (action === 'press') {
        game.keyboard.press(key);
      } else {
        game.keyboard.release(key);
      }
    }
  }
}

const startStage = (name, game) => {
  if (name === 'menu.ready') {
    tap(game, 'Digit3', '3');
  }
};

// Scripts keep state (keys already pressed), so each run builds its own.
export const createScenarios = () => ({
  // The splash, title picture and first menu.
  title: (name, game, context) => {
    if (name === 'menu.ready') {
      context.stop();
    }
  },
  // Stage and player selections redraw the menu text.
  menu: menuKeys(['1', '2', '2', '1', '1']),
  // Pause a live fight, use both switches, open help and scores, cancel the exit and resume.
  pauseMenu: (name, game, context) => {
    if (name === 'menu.ready') {
      tap(game, 'Enter');
    }

    if (name === 'stage.frame.after' && context.frame === 5) {
      tap(game, 'Escape');
      context.keys.push(
        'ArrowDown',
        'Enter',
        'ArrowDown',
        'Enter',
        'ArrowDown',
        'Enter',
        'Escape',
        'ArrowDown',
        'Enter',
        'Escape',
        'ArrowDown',
        'Enter',
        'Escape',
        'Escape',
      );
    }

    if (name === 'frame.after' && context.keys.length > 0) {
      tap(game, context.keys.shift());
    }

    if (name === 'stage.frame.after' && context.frame === 10) {
      assert.equal(context.keys.length, 0);
      context.stop();
    }
  },
  // The stage card, 40-column prefill, entry scroll and fighting the opening street.
  streetOne: (name, game, context) => {
    startStage(name, game);

    if (name === 'stage.frame.after') {
      walkAndFight(game, context.frame);

      if (context.frame >= 90) {
        context.stop();
      }
    }
  },
  // A different street, chosen at the menu.
  streetThree: (name, game, context) => {
    if (name === 'menu.ready') {
      tap(game, context.menus <= 2 ? 'Digit1' : 'Digit3', context.menus <= 2 ? '1' : '3');
    }

    if (name === 'stage.frame.after') {
      walkAndFight(game, context.frame);

      if (context.frame >= 70) {
        context.stop();
      }
    }
  },
  // A later street and checkpoint entered directly.
  streetSix: (name, game, context) => {
    startStage(name, game);

    if (name === 'stage.setup' && context.stages === 0) {
      Object.assign(game.session.active, {
        streetIndex: 4,
        stageNumber: 5,
        stage: 'held',
        clearMillisecondsLeft: 0,
      });
    }

    if (name === 'stage.frame.after') {
      walkAndFight(game, context.frame);

      if (context.frame >= 70) {
        context.stop();
      }
    }
  },
  // A requested shake while the street scrolls.
  shake: (name, game, context) => {
    startStage(name, game);

    if (name === 'stage.frame.after') {
      walkAndFight(game, context.frame);

      if (context.frame === 12 || context.frame === 20) {
        game.playfield.camera.requestShake();
      }

      if (context.frame >= 32) {
        context.stop();
      }
    }
  },
  // The street ends: stage complete card, time bonus and the next stage's card.
  stageComplete: (name, game, context) => {
    startStage(name, game);

    if (name === 'stage.frame.after' && context.frame === 5) {
      Object.assign(game.session.active, {
        stage: 'clearing',
        clearMillisecondsLeft: 0,
        earnsTimeBonus: true,
      });
    }

    if (name === 'stage.enter' && context.stages === 2) {
      context.stop();
    }
  },
  // Losing the last life with a ranked score: game over, name entry and the score table.
  highScoreEntry: (() => {
    const letters = ['A', 'B', 'C'];
    let typed = 0;

    return (name, game, context) => {
      startStage(name, game);

      if (name === 'stage.frame.after' && context.frame === 10) {
        const components = game;

        components.session.active.lives = 1;
        components.session.active.score = 123_456;
        components.playfield.units.player.health = 0;
      }

      if (name === 'high-score.key') {
        if (typed < letters.length) {
          tap(game, `Key${letters[typed]}`, letters[typed]);
          typed++;
        } else {
          tap(game, 'Enter', '\r');
        }
      }

      if (name === 'menu.enter' && context.stages > 0) {
        context.stop();
      }
    };
  })(),
  // Waiting at the menu until the demo starts and plays its opening.
  attractDemo: (name, game, context) => {
    if (name === 'stage.frame.after' && context.frame >= 60) {
      context.stop();
    }
  },
});

export async function presentFrameScenarios() {
  const result = {};

  for (const name of Object.keys(createScenarios())) {
    const script = createScenarios()[name];

    // The high-score tape keeps state between calls, so give each run a fresh copy.
    result[name] = await capture(script);
  }

  // The recorded demo held the menu for 159 steps after its first picture. The approved
  // nine-second wait holds it for 162 (docs/evidence/compatibility.md). Check every hold
  // before mapping the unchanged menu back to the recording's timeline.
  const menuStart = result.title.presents;
  const { hashes } = result.attractDemo;
  const recordedHolds = 159;
  const menuHolds = 9 * 18;
  const firstHold = menuStart + 1;

  assert.deepEqual(
    hashes.slice(firstHold, firstHold + menuHolds),
    Array(menuHolds).fill(hashes[menuStart]),
    'the same menu picture stays visible for nine seconds',
  );
  hashes.splice(firstHold + recordedHolds, menuHolds - recordedHolds);
  result.attractDemo.presents = hashes.length;

  return result;
}
