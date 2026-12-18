import { Playfield } from '../streets/playfield/playfield.js';
import {
  type FlowStep,
  type Game,
  type GameArtwork,
  type GameBoundary,
  type GameEnvironment,
  type GameOptions,
  LEAVE_KEY,
  MUSIC_KEY,
  SOUND_KEY,
} from './index.js';
import { checkedRandom, validateGame, validateSession } from './validation.js';
import { keyboard } from './keyboard.js';
import { ok, randomInteger, validateInteger } from '../utils.js';
import { surface } from '../rendering/surface.js';
import { GameResolution } from '../geometry.js';
import { type Font, type Image, type Surface, validateImage } from '../rendering/index.js';
import { TextScreen } from '../lobby/text-screen.js';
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
import { INITIAL_POSE } from '../units/player/poses.js';
import { extraLife, impact, streetTheme } from '../sounds/index.js';
import { Camera } from '../streets/camera.js';
import { StreetShake } from '../streets/shake.js';
import { hud } from '../hud/index.js';
import { UnitSprites } from '../streets/playfield/unit-sprites.js';
import type { Session, SessionOptions } from '../session/index.js';
import { DemoSession } from '../session/demo-session.js';
import { OnePlayerSession } from '../session/one-player-session.js';
import { TwoPlayerSession } from '../session/two-player-session.js';
import { DemoPlayer } from '../session/demo-player.js';
import { Demo } from '../lobby/demo.js';
import { HighScoreScreen } from '../lobby/high-score-screen.js';
import { HighScoreTable } from '../lobby/high-score-table.js';
import { SHIPPED_STREETS } from '../streets/shipped-streets.js';
import { StagePlay } from '../streets/stage-play.js';
import { Lobby } from '../lobby/lobby.js';

/** The demo and new players start here unless the menu selects another street. */
const FIRST_STREET = 1;

/** Build an independent game. Explicit options override the host's defaults.
 * A game without a host can still exercise its components and sessions.
 */
export function game(options: GameOptions = {}, environment?: GameEnvironment): Game {
  validateGame(options, environment);
  const { artwork, font = NO_FONT } = options;
  const streets = options.streets ?? environment?.streets ?? SHIPPED_STREETS;
  const families = options.families ?? environment?.families ?? FAMILIES;
  const source = options.randomInteger ?? environment?.randomInteger;
  const draw = source ? checkedRandom(source) : randomInteger;

  checkFamilies(families);

  if (artwork) {
    checkDrawable(families);
  }

  const cast = new Cast(families);
  const camera = new Camera();
  const response = new StreetShake();
  const panel = hud({ font, pictures: artwork?.hud });
  const playfield: Playfield = new Playfield({
    startingPose: INITIAL_POSE,
    kinds: cast,
    street: () => instance.street,
    shake: response,
    redrawLives: () => {
      const { turn, active } = instance.session;

      panel.showPlayer(turn, { lives: active.lives });
    },
  });
  const { slots, units } = playfield;
  const scenery = new StreetScenery(artwork?.panoramas, camera);
  const screenText = new TextScreen(font);
  const audio = synthesizer(environment?.speaker ?? NO_OUTPUT);
  const demoPlayer = new DemoPlayer(draw);
  const purse: PurseBonus = new PurseBonus(() => instance.session.turn);
  const highScores = new HighScoreTable();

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
    slots,
    spritesWithPictures(artwork?.sprites ?? new Map(), families),
    camera,
  );

  let lastTick = 0;
  let soundTick: number | undefined;
  let nextFrameTick = 1;
  let stopRequested = false;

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

  function readTick(): number {
    const tick = instance.host.clock.readTick();

    ok(Number.isSafeInteger(tick) && tick >= 0, 'Clock must return a non-negative whole tick');

    ok(tick >= lastTick, 'Clock moved backwards');
    lastTick = tick;

    return tick;
  }

  async function waitTick(previous: number): Promise<void> {
    const next = await instance.host.clock.waitForNextTick(previous);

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

  const instance = {
    environment,
    streets,
    randomInteger: draw,
    keyboard: keyboard(),
    audio,
    playfield,
    cast,
    units,
    slots,
    camera,
    response,
    scenery,
    screenText,
    screen,
    hud: panel,
    stage,
    purse,
    highScores,
    demoPlayer,
    session: newDemo(),
    newDemo,

    // The screens keep this same game object for the lifetime of the loop.
    get lobby(): Lobby {
      return lobby;
    },
    get demo(): Demo {
      return demo;
    },
    get stagePlay(): StagePlay {
      return stagePlay;
    },
    get highScoreScreen(): HighScoreScreen {
      return highScoreScreen;
    },

    get assets(): GameArtwork {
      ok(artwork, 'This game was built without its pictures');

      return artwork;
    },

    get street(): Street {
      return streetById(streets, instance.session.active.streetId);
    },

    newGame(players: 1 | 2, streetId = FIRST_STREET): Session {
      validateInteger(players, 'Player count', 1, 2);
      validateInteger(streetId, 'Street id', 1);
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
        panel.showLeader(highScores.leader);
      }

      panel.showTime(secondsRemaining);
      slots.opponent = undefined;
      panel.showStamina(GameParameters.player.maxHealth);
    },

    beginScreen(): void {
      playfield.empty();
      camera.atRest();
      stage.encounter.resumeScrolling();
      scenery.leave();
    },

    get host(): GameEnvironment {
      ok(environment, 'This game was built without a host to run on');

      return environment;
    },

    boundary(boundary: GameBoundary): void {
      environment?.onBoundary?.(boundary, instance);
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

    drawFrame(target: Surface = screen): Surface {
      panel.draw(target);
      scenery.draw(target);
      screenText.draw(target);
      sprites.draw(target);

      return target;
    },

    async renderFrame(): Promise<void> {
      if (instance.isStopped()) {
        return;
      }

      instance.serviceSoundTimer();
      instance.boundary('frame.before');

      stage.update();

      // A requested shake shows the frame shaken once, with its noise burst (or, with the sound off, one
      // tick), then still.
      if (response.takeShake()) {
        camera.shaken = true;
        instance.host.render(instance.drawFrame());

        if (audio.soundEnabled) {
          audio.playNoise(impact);
          await instance.host.waitMilliseconds(impact.milliseconds);
        } else {
          await waitTick(readTick());
        }

        camera.shaken = false;

        if (instance.isStopped()) {
          return;
        }
      }

      const image = instance.drawFrame();

      await waitUntilFrameIsDue();

      if (instance.isStopped()) {
        return;
      }

      instance.session.passClockFrame();
      instance.serviceSoundTimer();
      instance.host.render(image);
      instance.boundary('frame.after');
    },

    async showImage(image: Image, seconds: number): Promise<void> {
      const { framesPerSecond } = GameParameters.clock;

      validateInteger(
        seconds,
        'Image duration in seconds',
        1,
        Math.floor(Number.MAX_SAFE_INTEGER / framesPerSecond),
      );

      if (instance.isStopped()) {
        return;
      }

      validateImage(image);
      instance.host.render(image);

      // A queued key can shorten the hold, but the picture gets at least its first tick.
      for (let left = seconds * framesPerSecond; left > 0; left--) {
        await waitTick(readTick());

        if (instance.isStopped() || instance.pollKey() !== undefined) {
          return;
        }
      }
    },

    async waitFrames(frames: number): Promise<FlowStep> {
      validateInteger(frames, 'Frame count');

      for (let left = frames; left > 0; left--) {
        if (instance.pollKey() === LEAVE_KEY) {
          return 'to-menu';
        }

        await instance.renderFrame();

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
  const lobby = new Lobby(instance);
  const stagePlay = new StagePlay(instance);
  const demo = new Demo(instance);
  const highScoreScreen = new HighScoreScreen(instance);

  return instance;
}

/** Units read the current street and controls through these hooks across session changes. */
function unitContext(game: Game): UnitContext {
  const { slots, units, spawner, geometry } = game.playfield;

  const play: UnitPlay = {
    get street() {
      return game.street;
    },
    award: (points) => game.session.award(points),
    onHit: (attacker, target) => {
      if (attacker === slots.player) {
        slots.opponent = target;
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
    slots,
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
