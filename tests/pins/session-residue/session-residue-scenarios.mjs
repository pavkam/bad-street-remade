import {
  deviceIndexOf,
  deviceNamed,
  setRecordedDevice,
} from '../../adapters/recorded/recorded-menu.mjs';
import { maskOf } from '../../adapters/buttons.mjs';
// Serves session-residue.json: scores, names, stage clock and menu state as the original stored them (via adapters/session-probe.mjs).
// The stage labels and the opponent panel moved to tests/pins/hud-panel (they read the panel's values).
import { createHash } from 'node:crypto';
import { RECORDED_STREETS } from '../../adapters/recorded/recorded-streets.mjs';
import { Game } from '../../../dist/game.js';
import { runSession } from '../../adapters/street-game-fixture.mjs';
import {
  activeLowSource,
  displayedDigitsOf,
  menuDeviceMarkerOf,
  menuPlayerMarkerOf,
  menuStageOf,
  playerControlsOf,
  pollControls,
  progressOf,
  readFireHistoryOf,
  recordedStageNumberOf,
  recordedStreetOf,
  setStageNumber,
  stageNumberOf,
} from '../../adapters/session-probe.mjs';

const sha = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

/** Outcomes of the stage number, menu, opponent panel, controls and reset residue. */
export async function sessionResidueScenarios() {
  return {
    stageNumbers: stageNumbers(),
    menuSelections: await menuSelections(),
    controls: controls(),
    demoGestures: demoGestures(),
  };
}

function stageNumbers() {
  const rows = [];

  for (let number = 0; number < 100; number++) {
    for (const variant of [0, 3, 7, 10]) {
      const game = new Game({ streets: RECORDED_STREETS });
      const { active } = game.session;

      // The recording was made before the menu offered its first streets.
      game.lobby.menu.furthestStreetId = 0;

      active.streetId = variant;
      setStageNumber(active, number);
      game.stagePlay.enterNextStreet();

      rows.push([
        number,
        variant,
        active.streetId,
        stageNumberOf(active),
        displayedDigitsOf(active),
        progressOf(active),
        game.lobby.menu.furthestStreetId,
      ]);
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

    await runSession(
      (name, game) => {
        const { session, input } = game;
        // The menu holds what it offers as chosen (the street, the players).
        const { menu } = game.lobby;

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
            menu.furthestStreetId,
            menuPlayerMarkerOf(menu),
            menuDeviceMarkerOf(menu),
          ];

          return true;
        }

        return false;
      },
      { recordedMenu: true },
    );
    rows.push([script.join(''), record]);
  }

  return rows;
}

function controls() {
  const rows = [];

  for (const device of [0, 1]) {
    for (let activeLow = 0; activeLow < 256; activeLow++) {
      const game = new Game();
      const input = game.input;
      const source = activeLowSource((choice) =>
        choice === deviceNamed(device) ? activeLow : 0xff,
      );

      setRecordedDevice(input, deviceNamed(device));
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
    const game = new Game({ randomInteger: () => draw });
    const held = [];

    for (let poll = 0; poll < 40; poll++) {
      held.push(maskOf(game.demoPlayer.readButtons()));
    }

    rows.push([draw, held]);
  }

  return rows;
}
