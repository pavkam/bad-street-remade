import { buttonsOf, maskOf } from '../../adapters/buttons.mjs';
import { byteOfCompletion, completionOfByte } from '../../adapters/stage-completion.mjs';
import { kindOfNumber, roleByte } from '../../adapters/recorded/kind-numbers.mjs';
import { EntityKind } from '../../../dist/game/entities/kinds.js';
// Serves session-residue.json: scores, names, stage clock and menu state as the original stored them (via adapters/session-probe.mjs).
import { hitResponseOf, trackHitResponse } from '../../adapters/recorded/dos-hit-response.mjs';
import { variantAt, variantNumber } from '../../adapters/recorded/recorded-variants.mjs';
import { watchInvalidations } from '../../adapters/invalidations.mjs';
import { recordedWaitAfterReset } from '../../adapters/recorded/recorded-waits.mjs';
import { createHash } from 'node:crypto';
import { GameComponents } from '../../../dist/game/components.js';
import { resetSessionWorkspace } from '../../../dist/game/session/reset.js';
import { runSession } from '../../adapters/street-game-fixture.mjs';
import {
  activeLowSource,
  boundaryResponseHeldOf,
  deviceIndexOf,
  deviceNamed,
  displayedDigitsOf,
  holdBoundaryResponse,
  menuDeviceMarkerOf,
  menuPlayerMarkerOf,
  menuStageOf,
  opponentPanelOf,
  playerControlsOf,
  pollControls,
  progressOf,
  readFireHistoryOf,
  responseCountOf,
  scoreOf,
  setFireByte,
  setOpponentPanel,
  setProgress,
  setScore,
  setStageNumber,
  stageNumberOf,
} from '../../adapters/session-probe.mjs';

const sha = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

/** Outcomes of the stage number, menu, opponent panel, controls and reset residue. */
export async function sessionResidueScenarios() {
  return {
    stageNumbers: stageNumbers(),
    stageLabels: stageLabels(),
    menuSelections: await menuSelections(),
    opponentPanel: opponentPanel(),
    controls: controls(),
    demoGestures: demoGestures(),
    workspaceReset: workspaceReset(),
  };
}

function stageNumbers() {
  const rows = [];

  for (let number = 0; number < 100; number++) {
    for (const variant of [0, 3, 7, 10]) {
      const game = new GameComponents();
      const { active } = game.session;

      active.streetId = variant;
      setStageNumber(active, number);
      const result = game.session.advanceStageState();

      rows.push([
        number,
        variant,
        result.streetId,
        stageNumberOf(active),
        displayedDigitsOf(active),
        progressOf(active),
        game.session.furthestStreetId,
      ]);
    }
  }

  return { rows: rows.length, digest: sha(rows) };
}

function stageLabels() {
  const rows = [];

  for (const ordinal of [0, 1, 2]) {
    for (const mode of ['attract', 'players']) {
      for (let number = 0; number < 100; number++) {
        const game = new GameComponents();
        const { session, scenes, renderer } = game;

        session.mode = mode === 'attract' ? { kind: 'attract' } : { kind: 'players', count: 2 };
        session.activePlayerOrdinal = ordinal;
        setStageNumber(session.active, number);
        const drawn = scenes.prepareStageStartMessage();

        rows.push([ordinal, mode, number, drawn, sha([...renderer.primaryTiles])]);
      }
    }
  }

  return { rows: rows.length, digest: sha(rows) };
}

async function menuSelections() {
  const scripts = [
    ['4'],
    ['1', '4'],
    ['1', '1', '4'],
    ['1', '1', '1', '4'],
    ['1', '1', '1', '1', '1', '4'],
    ['1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '4'],
    ['1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '4'],
    ['2', '4'],
    ['2', '2', '4'],
    ['3', '4'],
    ['3', '3', '4'],
    ['1', '2', '3', '4'],
  ];
  const rows = [];

  for (const script of scripts) {
    let step = 0;
    let record;

    await runSession('cga', (name, game) => {
      const { session, input } = game.components;

      if (name === 'menu.ready') {
        const key = script[step++];

        game.keyboard.press(`Digit${key}`, key);
        game.keyboard.release(`Digit${key}`);
      }

      if (name === 'stage.enter') {
        record = [
          session.active.streetId,
          session.alternate.streetId,
          stageNumberOf(session.active),
          stageNumberOf(session.alternate),
          menuStageOf(session),
          session.playerCount,
          deviceIndexOf(input),
          session.furthestStreetId,
          menuPlayerMarkerOf(session),
          menuDeviceMarkerOf(session),
        ];

        return true;
      }

      return false;
    });
    rows.push([script.join(''), record]);
  }

  return rows;
}

function opponentPanel() {
  const rows = [];
  const variants = [0, 9, 2, 0, 9];

  for (const liveMask of [0, 1, 2, 5, 17, 31]) {
    for (const slot of [255, 0, 1, 3, 4, 5]) {
      for (const previous of [255, 0, 3]) {
        for (const cleared of [false, true]) {
          for (const countdown of [0, 3]) {
            const game = new GameComponents();
            const { hud, entities, renderer } = game;

            for (let index = 0; index < 5; index++) {
              const actor = entities.items[index];
              const live = (liveMask >> index) & 1;

              actor.role = live ? EntityKind.MafiosoBlade : undefined;
              actor.artwork = variantAt(variants[index]);
              actor.health = 6;
            }

            entities.playerEntitySlot = 0;
            setOpponentPanel(hud, { slot, previous, cleared, countdown });
            const invalidated = [];

            watchInvalidations(game, (area) => invalidated.push(area));
            hud.updateOpponentStaminaPanel();
            rows.push([
              liveMask,
              slot,
              previous,
              cleared,
              countdown,
              opponentPanelOf(hud),
              invalidated.length,
              sha([...renderer.primaryTiles, ...renderer.overlayTiles]),
            ]);
          }
        }
      }
    }
  }

  return { rows: rows.length, digest: sha(rows) };
}

function controls() {
  const rows = [];

  for (const device of [0, 1]) {
    for (let activeLow = 0; activeLow < 256; activeLow++) {
      const game = new GameComponents();
      const input = game.input;
      const source = activeLowSource((choice) =>
        choice === deviceNamed(device) ? activeLow : 0xff,
      );

      input.inputDevice = deviceNamed(device);
      const trace = [];

      for (let poll = 0; poll < 3; poll++) {
        const reading = pollControls(input, source);

        trace.push([
          reading,
          source.activeLow(),
          playerControlsOf(input).map(({ controls, fire }) => [controls, fire]),
        ]);
      }

      rows.push([device, activeLow, trace, readFireHistoryOf(input, source)]);
    }
  }

  return { rows: rows.length, digest: sha(rows) };
}

function demoGestures() {
  const rows = [];

  for (const draw of [0, 3, 7, 15]) {
    const game = new GameComponents(() => draw);
    const input = game.input;
    const held = [];

    for (let poll = 0; poll < 40; poll++) {
      held.push(maskOf(input.readDemoButtons()));
    }

    rows.push([draw, held]);
  }

  return rows;
}

function workspaceReset() {
  const game = new GameComponents();

  trackHitResponse(game);
  const { session, hud, input, entities, renderer } = game;

  // The purse counters are the grannies' state now, kept apart from the player records.
  for (const ordinal of [1, 2]) {
    Object.assign(game.purse.of(ordinal), { progress: 3, lastSeen: 2 });
  }

  for (const player of [session.active, session.alternate]) {
    Object.assign(player, {
      lives: 4,
      streetId: 6,
      checkpoint: 2,
      completion: completionOfByte(77),
    });
    setProgress(player, 5);
    setStageNumber(player, 37);
    setScore(player, 0x12_3456);
    spawnMemories.set(player, '9'.repeat(ORIGINAL_SPAWN_BYTES));
  }

  Object.assign(session, {
    activePlayerOrdinal: 2,
    savedPlayerCountBeforeDemo: 2,
    stageSecondsRemaining: 88,
    updatesToNextStageSecond: 9,
    furthestStreetId: 7,
    demoPollsLeft: 44,
  });
  session.playerCount = 2;
  Object.assign(hud, {
    opponentSlot: 4,
    previousOpponentSlot: 3,
    opponentPanelStatus: 255,
    warningCountdown: 3,
  });
  Object.assign(input, { inputDevice: 'joystick' });
  setFireByte(input, 200);
  input.controls = buttonsOf(31);
  entities.items.forEach((actor, index) =>
    Object.assign(actor, {
      role: kindOfNumber(index),
      health: 5 + index,
      x: 70 + index,
      y: 80,
      facing: 1,
      artwork: variantAt(3),
      animationFrame: 6,
      motionUpdatesLeft: 4,
      motionHeading: -1,
      motionRate: 2,
      actionMode: 4,
    }),
  );
  entities.playerEntitySlot = 3;
  hitResponseOf(renderer).request(9);
  holdBoundaryResponse(renderer);
  resetSessionWorkspace(game);
  purseOwner = game;

  return {
    active: observePlayer(session.active, true),
    // A reset leaves the alternate stage digits unset, and the menu rewrites them before display.
    alternate: observePlayer(session.alternate, false),
    session: [
      session.activePlayerOrdinal,
      session.savedPlayerCountBeforeDemo,
      session.stageSecondsRemaining,
      session.updatesToNextStageSecond,
      session.furthestStreetId,
      session.demoPollsLeft,
      session.playerCount,
    ],
    hud: opponentPanelOf(hud),
    input: [
      deviceIndexOf(input),
      // The last key the original read; nothing in the game keeps it, and a new session clears it.
      null,
      playerControlsOf(input).map(({ fire, controls }) => [fire, controls]),
    ],
    entities: entities.items.map(
      ({
        role,
        health,
        x,
        y,
        facing,
        artwork,
        animationFrame,
        motionUpdatesLeft,
        motionHeading,
        motionRate,
        actionMode,
      }) => [
        roleByte(role),
        health,
        x,
        y,
        facing,
        variantNumber(artwork),
        animationFrame,
        motionUpdatesLeft,
        motionHeading === -1,
        motionRate,
        actionMode,
      ],
    ),
    // The second is the original's register of the entity being advanced, 0 after a reset.
    slots: [entities.playerEntitySlot, 0],
    timing: recordedWaitAfterReset(),
    renderer: [responseCountOf(renderer), boundaryResponseHeldOf(renderer)],
  };
}

// The original keeps one spawn byte per spawnable actor kind in each player record. Nothing in the
// game reads it, so the game no longer holds it; the pin keeps the bytes it set, as the fixture
// observed them.
const ORIGINAL_SPAWN_BYTES = 20;
const spawnMemories = new WeakMap();

// The counters the original keeps in each player's record: the active record is the one whose
// turn it is (before a game starts, the first player's), the alternate the other.
let purseOwner;

function purseCountsOf(player) {
  const { session, purse } = purseOwner;
  const turn = session.activePlayerOrdinal === 2 ? 2 : 1;
  const ordinal = player === session.active ? turn : 3 - turn;
  const { progress, lastSeen } = purse.of(ordinal);

  return [progress, lastSeen];
}

function observePlayer(player, showsStage) {
  return [
    player.lives,
    player.streetId,
    progressOf(player),
    player.checkpoint,
    byteOfCompletion(player.completion),
    ...purseCountsOf(player),
    scoreOf(player),
    spawnMemories.get(player) ?? '0'.repeat(ORIGINAL_SPAWN_BYTES),
    showsStage ? stageNumberOf(player) : null,
  ];
}
