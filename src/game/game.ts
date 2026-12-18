import { Playfield } from '../streets/playfield/playfield.js';
import {
  type FlowStep,
  type Game,
  type GameArtwork,
  type GameBoundary,
  type GameOptions,
  LEAVE_KEY,
  MUSIC_KEY,
  type ScreenLine,
  SOUND_KEY,
  TEXT_HEIGHT,
  type TimingProvider,
} from './index.js';
import { checkedRandom, validateGame, validateSession } from './validation.js';
import { keyboard } from './keyboard.js';
import { ok, randomInteger, validateArray, validateInteger } from '../utils.js';
import { surface } from '../rendering/surface.js';
import { GameResolution } from '../geometry.js';
import type { Font, Image, Surface } from '../rendering/index.js';
import { validateImage } from '../rendering/validation.js';
import { SCREEN_COLORS } from '../rendering/color.js';
import { StreetScenery } from '../streets/street-scenery.js';
import { FAMILIES, spritesWithPictures } from '../units/families.js';
import { StageDirector } from '../streets/stage-director.js';
import { type Street, streetById } from '../streets/street.js';
import { GameParameters } from '../parameters.js';
import { Cast } from '../units/cast.js';
import { checkDrawable, checkFamilies } from '../units/family-checks.js';
import type { UnitContext, UnitPlay } from '../units/index.js';
import { ButtonOrders } from '../streets/player-orders.js';
import { SoundPriority } from '../units/sound-priority.js';
import { PurseBonus } from '../units/enemies/granny.js';
import { NO_OUTPUT } from '../audio/index.js';
import { synthesizer } from '../audio/synthesizer.js';
import { extraLife, impact, streetTheme } from '../sounds/index.js';
import { Camera } from '../streets/camera.js';
import { StreetShake } from '../streets/shake.js';
import { hud } from '../hud/hud.js';
import { UnitSprites } from '../streets/playfield/unit-sprites.js';
import type { Session, SessionOptions } from '../session/index.js';
import { DemoSession } from '../session/demo-session.js';
import { OnePlayerSession } from '../session/one-player-session.js';
import { TwoPlayerSession } from '../session/two-player-session.js';
import { DemoPlayer } from '../session/demo-player.js';
import type { HighScores, Lobby } from '../lobby/index.js';
import { highScores } from '../lobby/high-scores.js';
import { SHIPPED_STREETS } from '../streets/shipped-streets.js';
import { StagePlay } from '../streets/stage-play.js';
import { lobby } from '../lobby/lobby.js';

/** The demo and new players start here unless the menu selects another street. */
const FIRST_STREET = 1;

/** Build one game. Isolated components can run without a clock or renderer. */
export function game(options: GameOptions = {}): Game {
  validateGame(options);

  const {
    artwork,
    font = NO_FONT,
    clock,
    renderer,
    speaker = NO_OUTPUT,
    onBoundary,
    streets = SHIPPED_STREETS,
    families = FAMILIES,
    randomInteger: source,
  } = options;
  const draw = source ? checkedRandom(source) : randomInteger;

  checkFamilies(families);

  if (artwork) {
    checkDrawable(families);
  }

  const audio = synthesizer(speaker);
  const cast = new Cast(families);
  const camera = new Camera();
  const response = new StreetShake();
  const panel = hud({ font, pictures: artwork?.hud });
  const playfield: Playfield = new Playfield({
    kinds: cast,
    street: () => instance.street,
    shake: response,
    redrawLives: () => {
      const { turn, active } = instance.session;

      panel.showPlayer(turn, { lives: active.lives });
    },
  });
  const { units } = playfield;
  const scenery = new StreetScenery(artwork?.panoramas, camera);
  const demoPlayer = new DemoPlayer(draw);
  const purse: PurseBonus = new PurseBonus(() => instance.session.turn);

  audio.enqueue(streetTheme);

  // Encounters must see the current session after every menu choice.
  const stage = new StageDirector({
    playfield,
    streets,
    spawns: cast.spawns,
    camera,
    scenery,
    get session(): Session {
      return instance.session;
    },
  });
  const screen = surface(GameResolution);
  const sprites = new UnitSprites(
    units,
    spritesWithPictures(artwork?.sprites ?? new Map(), families),
    camera,
  );

  let lastTick = 0;
  let soundTick: number | undefined;
  let nextFrameTick = 1;
  let stopRequested = false;
  let pendingCard: readonly ScreenLine[] | undefined;

  function sessionOptions(streetId: number): SessionOptions {
    return {
      rules: GameParameters.session,
      streetId,
      onExtraLife: () => {
        // A second life earned while its cue plays must not restart it.
        if (audio.playing !== extraLife) {
          audio.playMusic();
          audio.play(extraLife, SoundPriority.award, 'the player earns a life');
        }
      },
    };
  }

  /** Each demo gets a fresh session but keeps the same player's gestures. */
  function newDemo(): Session {
    return new DemoSession(sessionOptions(FIRST_STREET), demoPlayer);
  }

  function render(image: Image): void {
    ok(renderer, 'Showing a picture requires a renderer');
    renderer.render(image);
  }

  function readTick(): number {
    const tick = instance.clock.readTick();

    ok(Number.isSafeInteger(tick) && tick >= 0, 'Clock must return a non-negative whole tick');

    ok(tick >= lastTick, 'Clock moved backwards');
    lastTick = tick;

    return tick;
  }

  async function waitTick(previous: number): Promise<void> {
    const next = await instance.clock.waitForNextTick(previous);

    ok(Number.isSafeInteger(next) && next > previous, 'Clock must advance after a wait');
    lastTick = Math.max(lastTick, next);
  }

  /** Catch up late frames, but discard the backlog after a long pause. */
  async function waitUntilFrameIsDue(): Promise<void> {
    const tick = readTick();

    if (tick < nextFrameTick) {
      await waitTick(tick);
    } else if (tick - nextFrameTick >= GameParameters.clock.maxFramesBehind) {
      nextFrameTick = tick;
    }

    nextFrameTick++;
  }

  function drawCard(lines: readonly ScreenLine[]): Surface {
    screen.fill(SCREEN_COLORS.ground);
    panel.draw(screen);

    for (const { x, top, text, ...style } of lines) {
      screen.draw(x, top, font, text, {
        ...style,
        height: TEXT_HEIGHT,
        background: SCREEN_COLORS.ground,
      });
    }

    return screen;
  }

  function beginFrame(): void {
    instance.serviceSoundTimer();
    instance.boundary('frame.before');
  }

  /** Even a held picture consumes a tick, with the same sound and input timing as a moving one. */
  async function finishFrame(picture?: Image): Promise<void> {
    await waitUntilFrameIsDue();

    if (stopRequested) {
      return;
    }

    instance.session.passClockFrame();
    instance.serviceSoundTimer();

    if (picture) {
      render(picture);
    }

    instance.boundary('frame.after');
  }

  /** Show the displaced street for the impact burst, or one tick with sound disabled. */
  async function shake(outgoing?: Image): Promise<void> {
    camera.shaken = true;

    try {
      render(instance.drawFrame(screen, outgoing));

      if (audio.soundEnabled) {
        audio.playNoise(impact);
        await instance.clock.waitMilliseconds(impact.milliseconds);
      } else {
        await waitTick(readTick());
      }
    } finally {
      camera.shaken = false;
    }
  }

  const instance = {
    streets,
    randomInteger: draw,
    keyboard: keyboard(),
    audio,
    playfield,
    cast,
    units,
    camera,
    response,
    scenery,
    screen,
    hud: panel,
    stage,
    purse,
    demoPlayer,
    session: newDemo(),
    newDemo,

    // The screens keep this same game object for the lifetime of the loop.
    get lobby(): Lobby {
      return titles;
    },
    get highScores(): HighScores {
      return scores;
    },
    get stagePlay(): StagePlay {
      return stagePlay;
    },

    get assets(): GameArtwork {
      ok(artwork, 'This game was built without its pictures');

      return artwork;
    },

    get street(): Street {
      return streetById(streets, instance.session.active.streetId);
    },

    newGame(players: 1 | 2, streetId = FIRST_STREET): Session {
      validateInteger(players, 'players', 1, 2);
      validateInteger(streetId, 'streetId', 1);

      streetById(streets, streetId);
      const settings = sessionOptions(streetId);

      return players === 1 ? new OnePlayerSession(settings) : new TwoPlayerSession(settings);
    },

    startSession(session: Session): void {
      validateSession(session);

      instance.session = session;
      purse.reset();

      if (session.isDemo) {
        return;
      }

      const { active, alternate, isTwoPlayerGame, secondsRemaining } = session;

      panel.showPlayer('first', { score: active.score, lives: active.lives });

      if (isTwoPlayerGame) {
        panel.showPlayer('second', { score: alternate.score, lives: alternate.lives });
      } else {
        panel.showPlayer('second', { lives: undefined });
        panel.showLeader(scores.leader);
      }

      panel.showTime(secondsRemaining);
      units.opponent = undefined;
      panel.showStamina(GameParameters.player.maxHealth);
    },

    beginScreen(): void {
      pendingCard = undefined;
      playfield.empty();
      camera.atRest();
      stage.encounter.resumeScrolling();
      scenery.leave();
    },

    get clock(): TimingProvider {
      ok(clock, 'This game was built without a clock');

      return clock;
    },

    boundary(boundary: GameBoundary): void {
      onBoundary?.(boundary, instance);
    },

    startSoundTimer(): void {
      soundTick = readTick();
    },

    serviceSoundTimer(): void {
      const tick = readTick();

      if (soundTick === undefined) {
        return;
      }

      while (soundTick < tick) {
        soundTick++;
        audio.tick();
      }
    },

    pollKey(): string | undefined {
      if (instance.isStopped()) {
        return undefined;
      }

      instance.serviceSoundTimer();
      let last: string | undefined;

      // Apply every hotkey in order, even when a later press supplies the result of this poll.
      for (
        let key = instance.keyboard.nextKey();
        key !== undefined;
        key = instance.keyboard.nextKey()
      ) {
        if (key === SOUND_KEY) {
          audio.toggleSound();
        } else if (key === MUSIC_KEY) {
          audio.toggleMusic();
        }

        last = key;
      }

      return last;
    },

    readFire(): boolean {
      return instance.keyboard.heldButtons().has('attack');
    },

    isStopped(): boolean {
      return stopRequested;
    },

    stop(): void {
      if (instance.isStopped()) {
        return;
      }

      stopRequested = true;
      soundTick = undefined;
      audio.silence();
    },

    drawFrame(target: Surface = screen, outgoing?: Image): Surface {
      panel.draw(target);
      scenery.draw(target, outgoing);
      sprites.draw(target);

      return target;
    },

    async stepStreet(outgoing?: Image): Promise<void> {
      if (stopRequested) {
        return;
      }

      beginFrame();
      stage.update();

      if (response.takeShake()) {
        await shake(outgoing);

        if (instance.isStopped()) {
          return;
        }
      }

      await finishFrame(instance.drawFrame(screen, outgoing));
    },

    showCard(lines): void {
      validateArray(lines, 'lines');
      pendingCard = lines;
    },

    async waitFrame(): Promise<void> {
      if (stopRequested) {
        return;
      }

      beginFrame();

      if (!pendingCard) {
        return finishFrame();
      }

      const card = drawCard(pendingCard);

      pendingCard = undefined;

      return finishFrame(card);
    },

    async showImage(image: Image, seconds: number): Promise<void> {
      const { framesPerSecond } = GameParameters.clock;

      validateInteger(seconds, 'seconds', 1, Math.floor(Number.MAX_SAFE_INTEGER / framesPerSecond));

      if (instance.isStopped()) {
        return;
      }

      validateImage(image);

      render(image);

      // A queued key can shorten the hold, but the picture gets at least its first tick.
      for (let left = seconds * framesPerSecond; left > 0; left--) {
        await waitTick(readTick());

        if (instance.isStopped() || instance.pollKey() !== undefined) {
          return;
        }
      }
    },

    async waitFrames(frames: number): Promise<FlowStep> {
      validateInteger(frames, 'frames');

      for (let left = frames; left > 0; left--) {
        if (instance.pollKey() === LEAVE_KEY) {
          return 'to-menu';
        }

        await instance.waitFrame();

        if (instance.isStopped()) {
          return 'to-menu';
        }
      }

      return 'continue';
    },

    async run(): Promise<void> {
      if (instance.isStopped()) {
        return;
      }

      const { splash, title } = instance.assets;

      ok(clock, 'Running a game requires a clock');
      ok(renderer, 'Running a game requires a renderer');

      ok(splash, 'The opening needs a splash picture');
      ok(title, 'The opening needs a title picture');
      await instance.lobby.open();

      while (!instance.isStopped()) {
        const session = await instance.lobby.choose();

        if (!session || instance.isStopped()) {
          return;
        }

        instance.startSession(session);
        await stagePlay.playStages();
      }
    },
  } satisfies Game;

  units.supply(unitContext(instance));
  const titles = lobby(instance);
  const stagePlay = new StagePlay(instance);
  const scores = highScores(instance);

  return instance;
}

/** Units read the current street and controls through these hooks across session changes. */
function unitContext(game: Game): UnitContext {
  const { units, spawner, geometry } = game.playfield;

  const play: UnitPlay = {
    get street() {
      return game.street;
    },
    award: (points) => game.session.award(points),
    onHit: (attacker, target) => {
      if (attacker === units.player) {
        units.opponent = target;
      }
    },
  };
  const orders = new ButtonOrders(
    {
      // The demo plays itself; a person's buttons are polled from the keyboard.
      get heldByPlayer() {
        return !game.session.isDemo;
      },
      readButtons: () => game.session.readButtons() ?? game.keyboard.heldButtons(),
    },
    () => game.street,
  );

  return {
    roles: game.cast.roles,
    sheets: game.cast.sheets,
    spawns: game.cast.spawns,
    shared: game.cast.shared,
    units,
    spawner,
    geometry,
    rules: GameParameters,
    audio: game.audio,
    purse: game.purse,
    play,
    orders,
    response: game.response,
    randomInteger: game.randomInteger,
  };
}

const NO_FONT: Font = {
  print(): never {
    throw new Error('Drawing text requires a font');
  },
};
