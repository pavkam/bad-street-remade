import { playfield } from '../playfield/playfield.js';
import type {
  FlowStep,
  Game,
  GameArtwork,
  GameBoundary,
  GameOptions,
  ScreenLine,
  Session,
  TimingProvider,
} from './index.js';
import { checkedRandom, validateGame, validateSession } from './validation.js';
import { keyboard } from './keyboard.js';
import {
  ok,
  randomInteger,
  requiredAt,
  validateArray,
  validateBoolean,
  validateInteger,
} from '../utils.js';
import { surface } from '../rendering/surface.js';
import { DefaultResolution, TextCell } from '../geometry.js';
import type { Font, Image, Surface } from '../rendering/index.js';
import { validateImage } from '../rendering/validation.js';
import { SCREEN_COLORS } from '../rendering/color.js';
import type { Playfield } from '../playfield/index.js';
import type { Street } from '../streets/engine/index.js';
import { elapsedIntervals, nowMilliseconds, simulationSteps, STEP_MS } from '../timing.js';
import { GameParameters } from '../parameters.js';
import { cast as buildCast } from '../playfield/cast.js';
import { buttonOrders } from '../units/player.js';
import { NO_OUTPUT } from '../audio/index.js';
import { synthesizer } from '../audio/synthesizer.js';
import { extraLife, streetShake, streetTheme } from '../sounds/index.js';
import { hud } from '../hud/hud.js';
import { demoPlayer } from './demo-player.js';
import { session as createSession } from './session.js';
import type { HighScores, Lobby } from '../lobby/index.js';
import { highScores } from '../lobby/high-scores.js';
import { SHIPPED_ROUTE, SHIPPED_STREETS } from '../streets/shipped-streets.js';
import { StagePlay } from './stage-play.js';
import { lobby } from '../lobby/lobby.js';

/** The demo and new players start here unless the menu selects another street. */
const FIRST_STREET = 0;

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
    randomInteger: source,
    chatterInteger,
  } = options;
  const draw = source ? checkedRandom(source) : randomInteger;
  const streetOrder =
    options.streetOrder ??
    (streets === SHIPPED_STREETS ? SHIPPED_ROUTE : streets.map((_, index) => index));

  for (const index of streetOrder) {
    validateInteger(index, 'streetOrder', 0, streets.length - 1);
  }

  const cast = buildCast(options.families, streets, artwork?.sprites);
  const audio = synthesizer(speaker);
  const panel = hud({ font, pictures: artwork?.hud });
  let field: Playfield | undefined;
  let previous: Playfield | undefined;
  let demosShown = 0;

  audio.enqueue(streetTheme, GameParameters.clock.musicRate);

  let screen = surface(renderer?.resolution ?? DefaultResolution);

  /** Whether the window has changed size since the last picture was composed. */
  function resized(): boolean {
    const { width, height } = renderer?.resolution ?? DefaultResolution;

    return screen.width !== width || screen.height !== height;
  }

  // Keep the last composed image intact until the next draw. An opening scroll may still need it.
  function drawingSurface(): Surface {
    if (resized()) {
      screen = surface(renderer?.resolution ?? DefaultResolution);
    }

    return screen;
  }

  let lastTime = 0;
  let advanceSound: ((time: number) => void) | undefined;
  let nextTurn = 1;
  let stopRequested = false;
  let paused = false;
  let pauseAsked = false;
  let pendingCard: (() => Surface) | undefined;
  // The card on display, to draw it again when the window changes size.
  let shownCard: (() => Surface) | undefined;
  let godMode = false;
  let inPlay = false;

  /** The shipped route ends, and the game is won. Any other order begins again. */
  function nextStop(streetIndex: number): number | undefined {
    const next = streetOrder[streetOrder.indexOf(streetIndex) + 1];

    return next ?? (streetOrder === SHIPPED_ROUTE ? undefined : streetOrder[0]);
  }

  function onExtraLife(): void {
    // The chord plays over whatever is sounding. A second life starts it again.
    audio.play(extraLife, 'the player earns a life');
  }

  function newDemo(): Session {
    const stop = demosShown % streetOrder.length;

    return createSession({
      rules: GameParameters.session,
      streetIndex: requiredAt(streetOrder, stop),
      stageNumber: stop + 1,
      demo: demoPlayer(draw),
      onExtraLife,
    });
  }

  function render(image: Image): void {
    ok(renderer, 'Showing a picture requires a renderer');
    renderer.render(image);
  }

  function now(): number {
    const time = nowMilliseconds(instance.clock);

    ok(time >= lastTime, 'Clock moved backwards');
    lastTime = time;

    return time;
  }

  async function waitUntil(deadline: number, refresh?: (time: number) => void): Promise<void> {
    const time = await instance.clock.waitUntil(deadline, refresh);

    ok(Number.isFinite(time) && time >= deadline, 'Clock must advance to the deadline');
    lastTime = Math.max(lastTime, time);
  }

  /** Catch up late turns, discarding the backlog after a long pause. Even a late turn lets the page in. */
  async function waitForTurn(draw?: (progress: number) => Image): Promise<void> {
    const time = now();
    const deadline = nextTurn * STEP_MS;

    await waitUntil(
      deadline,
      draw &&
        ((at) => {
          if (!stopRequested && at < deadline) {
            render(draw(Math.max(0, 1 - (deadline - at) / STEP_MS)));
          }
        }),
    );

    if (time - deadline >= GameParameters.clock.maxLagMilliseconds) {
      nextTurn = elapsedIntervals(time, STEP_MS);
    }

    nextTurn++;
  }

  function drawCard(lines: readonly ScreenLine[], paint?: (target: Surface) => void): Surface {
    const target = drawingSurface();

    if (paint) {
      paint(target);
    } else {
      target.fill(SCREEN_COLORS.ground);
      panel.draw(target);
    }

    for (const { x, top, text, ...style } of lines) {
      target.draw(x, top, font, text, {
        width: text.length * TextCell.width,
        height: TextCell.height,
        ...style,
      });
    }

    return target;
  }

  function beginFrame(): boolean {
    if (stopRequested) {
      return false;
    }

    instance.serviceSoundTimer();
    instance.boundary('frame.before');

    return true;
  }

  /** Even a held picture consumes a tick, with the same sound and input timing as a moving one. */
  async function finishFrame(picture?: Image | ((progress: number) => Image)): Promise<void> {
    instance.keyboard.endTurn();
    await waitForTurn(typeof picture === 'function' ? picture : undefined);

    if (stopRequested) {
      return;
    }

    if (!paused) {
      instance.session.advanceClock(STEP_MS);
    }

    instance.serviceSoundTimer();

    if (picture) {
      render(typeof picture === 'function' ? picture(1) : picture);
    }

    instance.boundary('frame.after');
  }

  /** Show the displaced street for the impact burst, or one tick with sound disabled. */
  async function showImpact(outgoing?: Image): Promise<void> {
    render(instance.drawFrame(drawingSurface(), outgoing));

    if (audio.soundEnabled) {
      audio.playNoise(streetShake);
      await instance.clock.waitMilliseconds(streetShake.milliseconds);
    } else {
      await waitUntil((elapsedIntervals(now(), STEP_MS) + 1) * STEP_MS);
    }
  }

  async function present(active: boolean, outgoing?: Image): Promise<boolean> {
    if (stopRequested) {
      return false;
    }

    shownCard = undefined;
    await finishFrame((progress) => instance.drawFrame(drawingSurface(), outgoing, progress));

    if (instance.isStopped()) {
      return false;
    }

    if (active) {
      instance.boundary('stage.frame.after');
    }

    return true;
  }

  const instance = {
    streets,
    streetOrder,
    randomInteger: draw,
    keyboard: keyboard(),
    audio,
    cast,
    get playfield(): Playfield {
      return field ?? instance.loadStreet();
    },
    loadStreet(): Playfield {
      const { streetIndex, checkpoint } = instance.session.active;
      const street = streets[streetIndex];

      if (!street) {
        throw new RangeError(`Unsupported stage ${String(streetIndex)}`);
      }

      const orders = buttonOrders(
        {
          // The demo plays itself; a person's buttons are polled from the keyboard.
          readButtons: () =>
            instance.session.demo?.buttons ??
            instance.keyboard.unansweredTap() ??
            instance.keyboard.heldButtons(),
          get attackPresses() {
            return (instance.session.demo ?? instance.keyboard).attackPresses;
          },
          answerTap: () => {
            instance.session.demo?.answered();
            instance.keyboard.answerTap();
          },
        },
        street.attacks,
      );

      field = playfield(
        street,
        {
          cast,
          checkpoint,
          replacements: artwork?.panoramas,
          orders,
          randomInteger: draw,
          chatter: artwork?.bubbles &&
            chatterInteger && { pictures: artwork.bubbles, randomInteger: chatterInteger },
          audio,
          forPlayer: instance.session.active.unitProgress,
          award(points) {
            const { session } = instance;

            if (session.award(points) && !session.isDemo) {
              panel.showPlayer({ lives: session.active.lives });
            }
          },
          reachCheckpoint(index) {
            instance.session.active.checkpoint = index;
          },
          beginFrame,
          showImpact,
          present,
        },
        field ?? previous,
      );

      previous = undefined;

      return field;
    },
    get screen() {
      return screen;
    },
    hud: panel,
    get godMode() {
      return godMode;
    },
    setGodMode(on: boolean, stage?: number): void {
      validateBoolean(on, 'on');

      if (stage !== undefined) {
        validateInteger(stage, 'stage', 1);
      }

      godMode = on;
      panel.showPlayer({ endless: on });

      if (stage !== undefined) {
        titles.chooseStage(Math.min(stage, streetOrder.length) - 1);
      }
    },
    get inPlay() {
      return inPlay;
    },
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
      return requiredAt(streets, instance.session.active.streetIndex);
    },

    newGame(streetIndex = FIRST_STREET): Session {
      validateInteger(streetIndex, 'streetIndex', 0, streets.length - 1);

      // A street outside the menu's order is counted by its place in the list.
      const place = streetOrder.indexOf(streetIndex);

      return createSession({
        rules: GameParameters.session,
        streetIndex,
        stageNumber: (place < 0 ? streetIndex : place) + 1,
        onExtraLife,
      });
    },

    startSession(session: Session): void {
      validateSession(session);

      validateInteger(session.active.streetIndex, 'player.streetIndex', 0, streets.length - 1);

      instance.session = session;

      if (session.isDemo) {
        demosShown++;

        return;
      }

      const { active, secondsRemaining } = session;

      panel.showPlayer({
        score: active.score,
        lives: active.lives,
        ...(godMode && { endless: true }),
      });
      panel.showLeader(scores.leader);

      panel.showTime(secondsRemaining);

      if (field) {
        field.dispose();
        previous = field;
        field = undefined;
      }

      panel.showStamina(GameParameters.player.maxHealth);
    },

    beginScreen(): void {
      pendingCard = undefined;
      shownCard = undefined;
      field?.hide();
    },

    get clock(): TimingProvider {
      ok(clock, 'This game was built without a clock');

      return clock;
    },

    boundary(boundary: GameBoundary): void {
      onBoundary?.(boundary, instance);
    },

    startSoundTimer(): void {
      advanceSound = audio.timer(now());
    },

    serviceSoundTimer(): void {
      const time = now();

      advanceSound?.(time);
    },

    pollKey(): string | undefined {
      if (instance.isStopped()) {
        return undefined;
      }

      instance.serviceSoundTimer();
      const { keyboard } = instance;
      let last: string | undefined;

      for (let key = keyboard.nextKey(); key !== undefined; key = keyboard.nextKey()) {
        // A blow or a step in the same turn must not swallow the way out.
        if (last !== 'Escape') {
          last = key;
        }
      }

      return last;
    },

    readFire(): boolean {
      return instance.keyboard.heldButtons().has('attack');
    },

    async pause(): Promise<FlowStep> {
      if (stopRequested || instance.session.isDemo) {
        return 'to-menu';
      }

      ok(!paused, 'A paused game cannot be paused again');

      // Keep the exact picture and any pending stage card. The menu draws on its own surface.
      const held = screen;
      const card = pendingCard;
      const covered = shownCard;

      screen = surface(held);
      pendingCard = undefined;
      shownCard = undefined;
      paused = true;

      try {
        const outcome = await titles.pause();

        if (!instance.isStopped() && !card && outcome === 'continue') {
          render(held);
        }

        return outcome;
      } finally {
        paused = false;
        pauseAsked = false;
        screen = held;
        pendingCard = card;
        shownCard = covered;
      }
    },

    pauseSoon(): void {
      pauseAsked = true;
    },

    pauseDue(): boolean {
      const due = pauseAsked;

      pauseAsked = false;

      return due && !instance.session.isDemo;
    },

    isStopped(): boolean {
      return stopRequested;
    },

    stop(): void {
      if (instance.isStopped()) {
        return;
      }

      stopRequested = true;
      advanceSound = undefined;
      audio.silence();
    },

    drawFrame(target: Surface = drawingSurface(), outgoing?: Image, progress = 1): Surface {
      instance.playfield.draw(target, outgoing, progress);
      // A jumping actor can reach the last rows of the stamina bar.
      panel.draw(target);

      return target;
    },

    showCard(lines, paint): void {
      validateArray(lines, 'lines');

      if (paint !== undefined && typeof paint !== 'function') {
        throw new TypeError('paint must be a function');
      }

      pendingCard = () => drawCard(lines, paint);
    },

    async waitFrame(): Promise<void> {
      if (!beginFrame()) {
        return;
      }

      if (!pendingCard) {
        if (shownCard && resized()) {
          render(shownCard());
        }

        return finishFrame();
      }

      const card = pendingCard();

      shownCard = pendingCard;
      pendingCard = undefined;

      return finishFrame(card);
    },

    async showImage(
      image: Image,
      milliseconds: number,
      lines?: readonly ScreenLine[],
    ): Promise<void> {
      validateInteger(milliseconds, 'milliseconds', 1);

      if (instance.isStopped()) {
        return;
      }

      validateImage(image);

      if (lines) {
        validateArray(lines, 'lines');
      }

      const compose = (): Image =>
        lines
          ? drawCard(lines, (target) => target.draw(0, 0, image, { width: 100, height: 100 }))
          : image;

      render(compose());

      // A queued key can shorten the hold after its first input poll.
      const deadline = now() + milliseconds;

      do {
        const poll = (elapsedIntervals(now(), STEP_MS) + 1) * STEP_MS;

        await waitUntil(Math.min(poll, deadline));

        if (instance.isStopped() || instance.pollKey() !== undefined) {
          return;
        }

        if (lines && resized()) {
          render(compose());
        }
      } while (lastTime < deadline);
    },

    async wait(milliseconds?: number): Promise<FlowStep> {
      if (milliseconds === 0) {
        return 'continue';
      }

      const steps = milliseconds === undefined ? 1 : simulationSteps(milliseconds);
      // On an automatic score screen a tap leaves the demo. In a game, only a
      // deliberate exit leaves the wait.
      const dismissOnKey = milliseconds === undefined && instance.session.isDemo;

      for (let left = steps; left > 0; left--) {
        const key = instance.pollKey();

        if (
          (dismissOnKey && key !== undefined) ||
          (milliseconds === undefined
            ? key === 'Escape'
            : (key === 'Escape' || instance.pauseDue()) && (await instance.pause()) === 'to-menu')
        ) {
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

      const { splash, title, menu, pause, keys, scores } = instance.assets;

      ok(clock, 'Running a game requires a clock');
      ok(renderer, 'Running a game requires a renderer');

      ok(splash, 'The stage card needs a splash picture');
      ok(title, 'The opening needs a title picture');
      ok(scores, 'The high scores need a backdrop');
      ok(menu, 'The title menu needs a backdrop');
      ok(pause, 'The pause menu needs a backdrop');
      ok(keys, 'The Controls page needs a backdrop');
      instance.lobby.open();

      while (!instance.isStopped()) {
        const session = await instance.lobby.choose();

        if (!session || instance.isStopped()) {
          return;
        }

        instance.startSession(session);
        inPlay = !session.isDemo;

        try {
          await stagePlay.playStages();
        } finally {
          inPlay = false;
        }
      }
    },
  } satisfies Game;

  const titles = lobby(instance, options.keyStore);
  const stagePlay = new StagePlay(instance, options.nextStreetIndex ?? nextStop);
  const scores = highScores(instance, options.scoreStore);

  return instance;
}

const NO_FONT: Font = {
  print(): never {
    throw new Error('Drawing text requires a font');
  },
};
