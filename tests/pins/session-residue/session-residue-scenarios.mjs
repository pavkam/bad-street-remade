import { maskOf } from '../../adapters/buttons.mjs';
import { EntityKind } from '../../../dist/game/entities/kinds.js';
// Serves session-residue.json: scores, names, stage clock and menu state as the original stored them (via adapters/session-probe.mjs).
import { variantAt } from '../../adapters/recorded/recorded-variants.mjs';
import { createHash } from 'node:crypto';
import { showStageCard } from '../../../dist/game/flow/stage-play.js';
import { RECORDED_STREETS } from '../../adapters/recorded/recorded-streets.mjs';
import { GameComponents } from '../../../dist/game/components.js';
import { visibleCells } from '../../adapters/recorded/visible-cells.mjs';
import { planeWithHud } from '../../adapters/recorded/planes-of-hud.mjs';
import { planeWithText } from '../../adapters/recorded/planes-of-text.mjs';
import { runSession } from '../../adapters/street-game-fixture.mjs';
import {
  activeLowSource,
  deviceIndexOf,
  deviceNamed,
  displayedDigitsOf,
  menuDeviceMarkerOf,
  menuPlayerMarkerOf,
  menuStageOf,
  opponentPanelOf,
  playerControlsOf,
  pollControls,
  progressOf,
  readFireHistoryOf,
  recordedStageNumberOf,
  recordedStreetOf,
  setOpponentPanel,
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
    opponentPanelVisible: opponentPanel(),
    controls: controls(),
    demoGestures: demoGestures(),
  };
}

function stageNumbers() {
  const rows = [];

  for (let number = 0; number < 100; number++) {
    for (const variant of [0, 3, 7, 10]) {
      const game = new GameComponents({ streets: RECORDED_STREETS });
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

  // The turn is never unassigned in a stage that is shown: a game sets the first player's turn first.
  for (const ordinal of [1, 2]) {
    for (const mode of ['attract', 'players']) {
      for (let number = 0; number < 100; number++) {
        const game = new GameComponents();
        const { session, renderer } = game;

        session.mode = mode === 'attract' ? { kind: 'attract' } : { kind: 'players', count: 2 };
        session.activePlayerOrdinal = ordinal;
        setStageNumber(session.active, number);
        const drawn = showStageCard(game);

        rows.push([
          ordinal,
          mode,
          number,
          drawn,
          sha(planeWithHud(renderer, planeWithText(renderer))),
        ]);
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

    await runSession((name, game) => {
      const { session, input } = game.components;
      // The menu holds what it offers as chosen (the street, the players).
      const { menu } = game;

      if (name === 'menu.ready') {
        const key = script[step++];

        game.keyboard.press(`Digit${key}`, key);
        game.keyboard.release(`Digit${key}`);
      }

      if (name === 'stage.enter') {
        record = [
          session.active.streetId,
          recordedStreetOf(session.alternate),
          stageNumberOf(session.active),
          recordedStageNumberOf(session.alternate),
          menuStageOf(menu),
          session.playerCount,
          deviceIndexOf(input),
          session.furthestStreetId,
          menuPlayerMarkerOf(menu),
          menuDeviceMarkerOf(menu),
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
        // The panel is blank exactly while the previous slot is none: the other pairs no play reaches.
        for (const cleared of [previous === 255]) {
          for (const countdown of [0, 3]) {
            const game = new GameComponents();
            const { hud, entities, renderer } = game;

            for (let index = 0; index < 5; index++) {
              const actor = entities.items[index];
              const live = (liveMask >> index) & 1;

              actor.role = live ? EntityKind.MafiosoBlade : undefined;
              actor.standing = variantAt(variants[index], actor.role);
              actor.health = 6;
            }

            setOpponentPanel(hud, { slot, previous, cleared, countdown });

            hud.updateOpponentStaminaPanel();
            rows.push([
              liveMask,
              slot,
              previous,
              cleared,
              countdown,
              opponentPanelOf(hud),
              sha(visibleCells(renderer)),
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
    const game = new GameComponents({ randomInteger: () => draw });
    const input = game.input;
    const held = [];

    for (let poll = 0; poll < 40; poll++) {
      held.push(maskOf(input.readDemoButtons()));
    }

    rows.push([draw, held]);
  }

  return rows;
}
