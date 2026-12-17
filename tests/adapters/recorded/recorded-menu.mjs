/**
 * The menu the recordings were played on. The original's third option switched between KEYBOARD and
 * JOYSTICK, so START was the fourth; the game has no joystick and START is its third (an approved
 * departure, docs/evidence/compatibility.md). `withRecordedMenu` gives one game the original's menu: its
 * keys 3 and 4 and its two lines. Everything else of the menu is the game's own, and so compared.
 */
const DEVICES = ['keyboard', 'joystick'];
const OPTION_ROWS = 2;
/** The key of START in the game's own menu. */
const START_KEY = '3';
/** What the recorded 3 reads as: a key no other part of the game has. */
const SWITCH_DEVICE = 'switch the recorded device';
const RECORDED_KEYS = { 3: SWITCH_DEVICE, 4: START_KEY };

/** The device each game's recorded menu shows, by the game's input. */
const devices = new WeakMap();

export const recordedDevice = (input) => devices.get(input) ?? DEVICES[0];
export const setRecordedDevice = (input, device) => devices.set(input, device);
export const deviceNamed = (index) => DEVICES[index];
export const deviceIndexOf = (input) => DEVICES.indexOf(recordedDevice(input));

/** The menu's lines as the original showed them: the controls in START's place, START one option lower. */
export function recordedMenuLines(lines, device) {
  const start = lines.findIndex(({ text }) => text === 'START');
  const key = lines[start - 1];
  const label = lines[start];

  return [
    ...lines.slice(0, start - 1),
    { ...key, text: '3' },
    { ...label, text: device.toUpperCase() },
    { ...key, row: key.row + OPTION_ROWS, text: '4' },
    { ...label, row: label.row + OPTION_ROWS },
    ...lines.slice(start + 1),
  ];
}

export function withRecordedMenu(game) {
  const { components } = game;
  const { menu } = game.lobby;
  const { input, screenText, hud } = components;
  const changeSetting = menu.changeSetting.bind(menu);

  menu.changeSetting = (key) => {
    if (key === SWITCH_DEVICE) {
      setRecordedDevice(input, DEVICES[1 - deviceIndexOf(input)]);

      return true;
    }

    return changeSetting(key);
  };

  menu.game = {
    boundary: (name) => game.boundary(name),
    pollKey() {
      const key = game.pollKey();

      return RECORDED_KEYS[key] ?? key;
    },
    readFire: () => game.readFire(),
    renderFrame: () => game.renderFrame(),
    components: {
      get session() {
        return components.session;
      },
      playGame: (count) => components.playGame(count),
      hud,
      beginScreen: () => components.beginScreen(),
      screenText: {
        clear: () => screenText.clear(),
        show: (lines, colour) =>
          screenText.show(recordedMenuLines(lines, recordedDevice(input)), colour),
      },
    },
  };

  return game;
}
