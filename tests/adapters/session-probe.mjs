// Maps session, player and control state to the stored representation pinned by session-residue.json, session-rules.json, ui-residue.json, entity-residue.json and the replays.
import './recorded/prop-doubled-lines.mjs';
import { fontTiles } from '../../dist/rendering/font.js';
import { Game } from '../../dist/game.js';
import { TitleMenu } from '../../dist/lobby/menu.js';
import { BaseSession } from '../../dist/session/session.js';
import { TwoPlayerSession } from '../../dist/session/two-player-session.js';
import { StagePlay } from '../../dist/streets/stage-play.js';
import { GameInput } from '../../dist/keyboard.js';
import { buttonsOf, maskOf } from './buttons.mjs';
import { packedFromPoints } from './bcd-score.mjs';
import { hitResponseOf } from './recorded/dos-hit-response.mjs';
import { completionOfByte } from './stage-completion.mjs';
import { recordedDevice } from './recorded/recorded-menu.mjs';

// The only place that knows how a score and the stage clock are stored. Scenarios and
// expectations speak in packed decimal scores (0x123456 is 123,456 points) and whole seconds.
export function scoreOf(player) {
  return packedFromPoints(player.score);
}

export function setScore(player, score) {
  player.score = pointsOfPacked(score);
}

/** The points a packed decimal score or award holds (0x123456 is 123,456 points). */
export function pointsOfPacked(packed) {
  return Number(packed.toString(16));
}

/** The points of an award given as two packed decimal bytes. */
export function additionOf({ low, middle }) {
  return pointsOfPacked((middle << 8) | low);
}

export function secondsOf(session) {
  return session.stageSecondsRemaining;
}

export function setSeconds(session, seconds) {
  session.stageSecondsRemaining = seconds;
}

export function entryScoreOf(entry) {
  return packedFromPoints(entry.score);
}

// A stage number counts the stages passed; the panel shows it as two decimal digits.
export function setStageNumber(player, number) {
  player.stageNumber = number;
}

// The original started a game on the street before the first one played and advanced at the first
// stage entry, so the recordings hold one less than the game does for a player who has not started.
export function stageNumberOf(player) {
  return player.stageNumber;
}

export function recordedStageNumberOf(player) {
  return player.stage === 'not-started' && player.streetId > 0
    ? player.stageNumber - 1
    : player.stageNumber;
}

export function recordedStreetOf(player) {
  return player.stage === 'not-started' && player.streetId > 0
    ? player.streetId - 1
    : player.streetId;
}

// Recorded entry states hold the displayed ASCII digits, as the original kept them.
// Recorded entry states and fixtures name the street `variant` (and `level`); the player calls it streetId.
// Every name in an entry is either translated here or a field of the player: any other name throws, so
// a field renamed in the game can never be dropped silently (the tag hands over `completionCountdown`,
// `variant`, `difficulty`, `stageTens`, `stageOnes` and `progress`).
export function assignPlayerState(
  player,
  { stageTens, stageOnes, progress, variant, difficulty, completionCountdown, ...rest },
) {
  for (const name of Object.keys(rest)) {
    if (!(name in player)) {
      throw new RangeError(
        `A recorded entry names ${name}, which neither this adapter nor the player knows`,
      );
    }
  }

  Object.assign(player, rest);

  // An entry that names a street and no completion names the street before the one to play, as the
  // original started a game: that street is won and left, and the stage entry goes on from it.
  if (variant !== undefined && completionCountdown === undefined) {
    if (player.stage === 'not-started') {
      player.stage = 'cleared';
    }
  }

  // The original kept the stage's completion as one byte (250 while the street is played). An entry
  // is read before a stage starts, where 0 is a street that is won and left.
  if (completionCountdown !== undefined) {
    Object.assign(
      player,
      completionCountdown === 0 ? { stage: 'cleared' } : completionOfByte(completionCountdown),
    );
  }

  // The original calls the restart point of the street its difficulty.
  if (difficulty !== undefined) {
    player.checkpoint = difficulty;
  }

  if (variant !== undefined) {
    player.streetId = variant;
  }

  if (progress !== undefined) {
    setProgress(player, progress);
  }

  if (stageTens !== undefined || stageOnes !== undefined) {
    player.stageNumber = (stageTens - 48) * 10 + (stageOnes - 48);
  }
}

// The opponent panel tracks one actor slot, or none (reported as 255 here). The original kept a flag
// for the blank panel; the game derives it from the previous slot, so only the pairs a game reaches
// (blank exactly while the previous slot is none) can be set.
export function setOpponentPanel(hud, { slot, previous, cleared, countdown }) {
  if (cleared !== (previous === 255)) {
    throw new RangeError('The panel is blank exactly while the previous slot is none');
  }

  // The recording numbers the actors by slot (255: none); the game holds the actors themselves.
  // A number that names no pool slot becomes a record without a role: a tracked actor that is gone.
  const actorOf = (number) =>
    number === 255
      ? undefined
      : (hud.game.slots.items[number] ?? { slot: number, role: undefined });

  hud.gauges.opponent = actorOf(slot);
  // The panel was drawn for `previous` (the recordings kept it apart from the followed actor): it is framed
  // exactly when there was one. The old fields could also hold a previous slot on a panel that was never
  // framed (11 of the 216 cases of opponentPanelVisible); no play reaches that. After the constructor the
  // followed actor and the previous one are slot 0 with no frame, and prepareFirstMenu's startGame
  // (for one player, so not the demo) clears both before any update can run; so does every
  // startGame after the menu (a game after the demo, a new game after game over). The demo never updates the
  // panel (stage-play skips it), and a two-player hand-over runs no startGame: the panel keeps what the
  // last update left, which is framed or cleared. Proof of the digest: this probe on 917080f5, the code
  // before the previous slot went, gives the same digest as the code after.
  hud.gauges.opponentGauge = previous === 255 ? undefined : 10;
  hud.gauges.opponentCountdown = countdown;
}

// The stage clock's cells under the names the pins and tests use. The recordings
// count to the next second in updates, 50 a second and three a frame; the game counts the 17 frames.
Object.defineProperties(BaseSession.prototype, {
  stageSecondsRemaining: {
    configurable: true,
    get() {
      return this.secondsRemaining;
    },
    set(value) {
      this.secondsRemaining = value;
    },
  },
  updatesToNextStageSecond: {
    configurable: true,
    get() {
      const { framesToNextSecond } = this;

      return framesToNextSecond === 0 ? 0 : 50 - 3 * (17 - framesToNextSecond);
    },
    set(value) {
      this.framesToNextSecond = Math.ceil(value / 3);
    },
  },
});

/** What the stage loop did when a stage started: the clock is set, then its panel marked and drawn. */
export function initializeStageTimerDigitsOf({ session, street }, markDirty, drawDigits) {
  session.startClock(street.secondsFrom(session.active.checkpoint));
  markDirty();
  drawDigits();
}

/** One update of the clock as the stage loop runs it, not in the demo: the panel is drawn after it. */
export function updateStageClockOf(game, redraw) {
  if (!game.session.isDemo) {
    game.stagePlay.runClock();
    redraw();
  }
}

/**
 * What the stage does after a frame, run on the real stage loop with the screens' work replaced by the
 * calls of `services` ({ pollKey, redrawLives, markTimerTilesDirty, enterHighScore }).
 */
export function stageOutcomeOf(components, services) {
  components.hud.showActivePlayerLives = () => services.redrawLives();
  components.hud.clock.resetFlash = () => services.markTimerTilesDirty();
  const highScoreScreen = {
    run: async () => ((await services.enterHighScore()).returnToMenu ? 'to-menu' : 'continue'),
  };

  // The recordings name the two ways out of a stage differently: by a key, and by the demo's end.
  let demoEnded = false;
  const demo = {
    finish: async () => {
      demoEnded = true;
    },
  };

  // The game as the stage sees it, with the keys, the demo and the high-score screen of the test.
  const game = Object.assign(Object.create(components), {
    pollKey: () => services.pollKey(),
    demo,
    highScoreScreen,
  });

  return new StagePlay(game).outcomeAfterCheck().then((outcome) => {
    if (outcome !== 'to-menu') {
      return outcome;
    }

    return demoEnded ? 'end-demo' : 'attract';
  });
}

// The number of players as the pins and tests read it: 0 is the demo. The game has a session for each.
Object.defineProperty(BaseSession.prototype, 'playerCount', {
  configurable: true,
  get() {
    if (this.isDemo) {
      return 0;
    }

    return this.isTwoPlayerGame ? 2 : 1;
  },
});

/** A new session for so many players: 0 is the demo. */
function newSession(game, count) {
  return count === 0 ? game.newDemo() : game.newGame(count);
}

/** Starts a game of so many players, or the demo (0), as the menu's choice does. */
export function startGame(game, count) {
  game.startSession(newSession(game, count));
}

/** Puts both players before their first stage of this street, which is also their stage number. */
export function startOnStreet(session, streetId) {
  for (const player of session.players) {
    Object.assign(player, { streetId, stageNumber: streetId, stage: 'not-started' });
  }
}

/**
 * Gives the game a session of so many players (0 is the demo) in the middle of things: it takes over the
 * players, the turn and the clock as they stand, which no game does. A test that sets a state up by hand
 * uses it.
 */
export function useMode(game, count) {
  const previous = game.session;

  if (previous.playerCount === count) {
    return;
  }

  const session = newSession(game, count);

  for (const [index, player] of session.players.entries()) {
    const source = previous.players[index];

    Object.assign(player, source);
    passedRecords.set(player, passedRecords.get(source) ?? false);
    passedDigits.set(player, passedDigits.get(source));
  }

  session.turn = previous.turn;
  session.secondsRemaining = previous.secondsRemaining;
  session.framesToNextSecond = previous.framesToNextSecond;
  game.current = session;
}

// Whose turn it is as the recordings number it: 0 nobody, 1 and 2 the players. The game names them.
const TURNS = [undefined, 'first', 'second'];

export const turnOfOrdinal = (ordinal) => TURNS[ordinal];
export const ordinalOfTurn = (turn) => TURNS.indexOf(turn);

Object.defineProperty(BaseSession.prototype, 'activePlayerOrdinal', {
  configurable: true,
  get() {
    return ordinalOfTurn(this.turn);
  },
  set(ordinal) {
    this.turn = turnOfOrdinal(ordinal);
  },
});

// The menu's stored characters (read from what the menu has chosen: `street`, `players`): ASCII "1" (49) is the first street, 48 + count the player digit,
// and 47 (blank) or 83 ("S") the plural marker.
export function menuStageOf(menu) {
  return 48 + menu.street;
}

export function menuPlayerMarkerOf(menu) {
  return 48 + menu.players;
}

export function menuDeviceMarkerOf(menu) {
  return menu.players === 1 ? 47 : 83;
}

// The player records used to hold the stage "progress" as a byte: 0 before any stage was passed,
// else the ASCII digit after the passed stage's ones digit (49 + digit), one in each record.
// The game keeps whether a player earns the time bonus (Player.earnsTimeBonus); this adapter plays the
// original's two records, following its three writers: a stage passed (the ones digit of the stage
// number just completed, in the active record), a hand-over (the incoming record's value is copied to
// both) and a test setting it. A new session starts with neither. After each writer the active player's value is the
// active record's, so a pin that sets an unreachable pair (the incoming record passed) still sees the
// original's results; for the states a game can reach, tests/passed-stage.test.mjs shows the two agree.
const passedDigits = new WeakMap();
const passedRecords = new WeakMap();
const { moveOnTo } = BaseSession.prototype;

BaseSession.prototype.moveOnTo = function moveOnAndRememberDigit(streetId) {
  const player = this.active;
  const digit = player.stageNumber % 10;

  moveOnTo.call(this, streetId);
  passedRecords.set(player, true);
  passedDigits.set(player, digit);
};

// The hand-over exists in the two-player session only.
const { passTurn } = TwoPlayerSession.prototype;

TwoPlayerSession.prototype.passTurn = function passTurnAndCopyDigit() {
  const passed = passedRecords.get(this.alternate) ?? false;
  const digit = passedDigits.get(this.alternate);
  const switched = passTurn.call(this);

  if (switched) {
    for (const record of this.players) {
      passedRecords.set(record, passed);
      passedDigits.set(record, digit);
    }

    this.active.earnsTimeBonus = passed;
  }

  return switched;
};

// The original had one set of player records and one clock for as long as it ran. Its demo started with the
// lives, the turn and the clock the last game left, and the menu showed them with the number of players it
// offered. The game gives every playthrough a session of its own (approved by Alex, 2026-12-17), and the
// pictures are the same; the recordings hold those values, so this adapter remembers them.
const left = new WeakMap();
const openMenus = new WeakSet();
const { startSession } = Game.prototype;
const { run } = TitleMenu.prototype;

Game.prototype.startSession = function startAndRememberWhatWasLeft(session) {
  const last = recordedSessionOf(this);

  startSession.call(this, session);

  if (session.isDemo) {
    left.set(session, last);
  }
};

TitleMenu.prototype.run = async function runAndMarkOpen() {
  openMenus.add(this);

  try {
    return await run.call(this);
  } finally {
    openMenus.delete(this);
  }
};

/** The session's values as the original held them: its demo and its menu keep what the last game left. */
export function recordedSessionOf({ session, lobby: { menu } }) {
  const inMenu = openMenus.has(menu);
  const { lives, alternateLives, ordinal, seconds } = left.get(session) ?? {
    lives: session.active.lives,
    alternateLives: session.alternate.lives,
    ordinal: session.activePlayerOrdinal,
    seconds: session.secondsRemaining,
  };

  return {
    playerCount: inMenu ? menu.players : session.playerCount,
    // The menu set the stage number to the street it offers, which the demo kept.
    stageNumber: recordedStageNumberOf(
      inMenu
        ? { stage: 'not-started', streetId: menu.street, stageNumber: menu.street }
        : { ...session.active, ...(session.isDemo && { stageNumber: menu.street }) },
    ),
    lives,
    alternateLives,
    ordinal,
    seconds,
  };
}

export function progressOf(player) {
  return (passedRecords.get(player) ?? false) ? 49 + (passedDigits.get(player) ?? 0) : 0;
}

/** Sets the recorded progress byte: 0 for no stage passed, else 49 + the passed stage's ones digit. */
export function setProgress(player, progress) {
  passedRecords.set(player, progress !== 0);
  passedDigits.set(player, progress - 49);
  player.earnsTimeBonus = progress !== 0;
}

// The original kept a positive mask and a byte of the last eight fire samples for each player
// (g_0000_7571/7572 and g_0000_756f/7570, shifted right once per poll). Both copies always held the
// same values, so the game keeps one mask and whether fire is down; this adapter watches the polls
// and keeps the byte itself, for the pins that record it, and shows the one set as two players.
const fireBytes = new WeakMap();
const { poll } = GameInput.prototype;

GameInput.prototype.poll = function pollAndRecordFire() {
  const previous = fireByteOf(this);

  poll.call(this);
  fireBytes.set(this, (previous >> 1) | (this.controls.attack ? 0x80 : 0));

  return this.controls;
};

export function fireByteOf(input) {
  return fireBytes.get(input) ?? 0;
}

/** The two players' controls as the original stored them: the same mask and fire byte twice. */
export function playerControlsOf(input) {
  return [0, 1].map(() => ({ controls: maskOf(input.controls), fire: fireByteOf(input) }));
}

/** One poll that finds the buttons of `source`, a control source in the original's stored form. */
function pollFrom(input, source) {
  input.heldButtons = source.readHeldButtons(recordedDevice(input));
  input.poll();
}

// Polling used to return both players' history bytes together (a button held by either counts).
export function readFireHistoryOf(input, source) {
  pollFrom(input, source);
  const history = fireByteOf(input);

  return { history, pressed: (history & 0x80) !== 0 };
}

// Polling used to return also the mask with whether Attack is down and the fire sample
// being shifted out of player one's history; the captures still record that triple.
export function pollControls(input, source) {
  const previousFireBit = (fireByteOf(input) & 1) !== 0;

  pollFrom(input, source);
  const mask = maskOf(input.controls);

  return { mask, firePressed: (mask & 16) !== 0, previousFireBit };
}

// A control source that speaks the old stored form: each read returns the raw active-low byte the
// original's port gave (a clear bit is a pressed button). The game now sees the pressed mask; the
// adapter keeps the last raw byte, which the fixtures recorded as `activeLowControls`.
export function activeLowSource(readRaw) {
  let last = 0;

  return {
    readHeldButtons: (device) => {
      last = readRaw(device);

      return buttonsOf(~last & 0xff);
    },
    activeLow: () => last,
  };
}

// The conflict table the original kept: 255 where opposite directions are held together, else 0.
export function directionConflictOf(controls) {
  const value = buttonsOf(controls & 15).opposing ? 255 : 0;

  return { value, conflicting: value !== 0 };
}

export function directionConflictTable() {
  return Array.from({ length: 16 }, (_, mask) => directionConflictOf(mask).value);
}

// The name-entry timer was a 16-bit word counting up from 57568 to its wrap at zero.
export function entryTimeoutOf(entry) {
  return entry === undefined ? 0 : (57568 + entry.field.idlePolls) & 0xffff;
}

// High-score initials were font tile numbers; blanks are 0.
export function nameTilesOf(name) {
  return fontTiles(name);
}

// The leader's initials as stored characters (font tile + 47).
export function leaderCharactersOf(hud) {
  return fontTiles(hud.leader.initials).map((tile) => tile + 47);
}

// The ASCII digits the stage panel shows for a player's stage number.
export function displayedDigitsOf(player) {
  return [48 + (Math.floor(player.stageNumber / 10) % 10), 48 + (player.stageNumber % 10)];
}

// How the game holds its boundary-response latch and the prop's line count. The captures speak
// in 0/1 outcomes: whether a boundary response is held, and whether the prop draws doubled lines.
export function boundaryResponseHeldOf({ response }) {
  return Number(response.streetEdgeHeld);
}

export function propDoubledLinesOf(slots) {
  return Number(slots.propDoubledLines);
}

/** The hit response as the original's byte recorded it: the updates left, or 255 for none. */
export function responseCountOf(game) {
  const { count } = hitResponseOf(game);

  if (Number.isNaN(count)) {
    throw new Error('The count of this request was not recorded');
  }

  return count ?? 255;
}
