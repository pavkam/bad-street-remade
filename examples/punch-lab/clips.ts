import artwork from 'badstr/compiled-artwork.js';
import { game } from 'badstr/game/game.js';
import type { Game } from 'badstr/game/index.js';
import type { Playfield } from 'badstr/playfield/index.js';
import { type Font, type Image, image, type Surface } from 'badstr/rendering/index.js';
import { type Cue, NO_OUTPUT } from 'badstr/audio/index.js';
import { STEP_MS } from 'badstr/timing.js';
import { catLady } from 'badstr/units/enemies/cat-lady.js';
import { castEntry, type EnemyCast, type EntrySide } from 'badstr/units/entry.js';
import { Facing } from 'badstr/units/facing.js';
import type { SpawnBehavior } from 'badstr/units/action.js';
import type { Button } from 'badstr/units/player.js';
import { ok } from 'badstr/utils.js';
import { LOW_GRAB, type MoveName, type moves, opponents } from './settings.js';
import { punchLab } from './street.js';

/** One picture on the street, in the street's own units. */
export interface Sprite {
  readonly picture: Image;
  /** The picture's name, with its unit's folder first: `thug/walk-long-stride`. */
  readonly name: string;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly mirrored: boolean;
}

/** Everything seen on the street from moment to moment, without the street behind it. */
export interface Clip {
  readonly frames: readonly (readonly Sprite[])[];
  /** How long each frame is shown. */
  readonly frameMs: number;
  /** The frame that tells the most: just after the blow has landed, or the middle of a clip without one. */
  readonly best: number;
  /** Whether the opponent was reached. */
  readonly landed: boolean;
  /** What is heard, in order. */
  readonly sounds: readonly Heard[];
}

/** A sound the game asks for, or ends early, as it shows a picture. */
export interface Heard {
  readonly cue: Cue;
  /** The game's own words for why: `the slap lands`. */
  readonly reason: string;
  /** The frame it comes with. */
  readonly frame: number;
  readonly ends: boolean;
}

/** Pictures per turn of the game. The game itself draws the way between two turns. */
const SAMPLES = 3;
/* eslint-disable names/no-magic-numbers -- places and turns tried one after another */
/** How far in front of the brawler a volunteer is put. The first distance at which the move lands is used. */
const DISTANCES = [60, 46, 76, 100, 130, 160] as const;
/**
 * A volunteer who stands ready sees some moves coming and steps back. One who is busy with a blow of
 * his own does not, so the brawler lets him begin for this many turns before he strikes.
 */
const DELAYS = [0, 5, 10, 16] as const;

/* eslint-enable names/no-magic-numbers */
/** How often a move is tried on somebody before the lab gives up. */
export const TRIES = DELAYS.length * DISTANCES.length;
/** A held move goes on for this many turns before the keys are let go. */
const HOLD_TURNS = 24;
const EXCHANGE_TURNS = 58;
const ENTRANCE_TURNS = 170;
/** By this frame whoever has begun to walk is in the middle of it. */
const SETTLED = 10 + SAMPLES;
/** The brawler's pictures as he takes hold of somebody. What he does with him comes this much later. */
const HOLDS = 'player/grab-';
const TURNS_AFTER_HOLD = 6;
const SOLO_TURNS = 30;
const BLOWS_TO_ANGER = 40;
const ARROWS: Readonly<Partial<Record<Button, string>>> = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
  attack: 'Enter',
};

/** A small stream of draws that is the same each time, so that a clip is too. */
function draws(seed = 1): (limit: number) => number {
  const step = 7919;
  const states = 65_521;
  let state = seed;

  return (limit) => {
    state = (state * step + 1) % states;

    return state % limit;
  };
}

/** A game nobody sees: it plays as fast as it can and keeps what it would have drawn. */
async function studio(randomInteger: (limit: number) => number): Promise<{
  readonly lab: ReturnType<typeof punchLab>;
  readonly game: Game;
  readonly field: Playfield;
  readonly frames: Sprite[][];
  readonly sounds: Heard[];
  readonly turn: () => Promise<void>;
}> {
  const lab = punchLab(() => undefined);
  const frames: Sprite[][] = [];
  const sounds: Heard[] = [];
  let reason = '';
  const hear =
    (ends: boolean) =>
    (cue: Cue): void => {
      sounds.push({ cue, reason, frame: frames.length, ends });
    };

  let shown: Sprite[] = [];
  let now = 0;
  const recorder: Surface = {
    ...image({ width: 1, height: 1, pixels: new Uint32Array(1) }),
    view: () => recorder,
    fill: () => undefined,
    draw(left: number, top: number, source: Image | Font, extra?: unknown) {
      if (!('pixels' in source) || source.name === lab.street.panorama.name) {
        return;
      }

      const { width, height, mirrored } = extra as Partial<Sprite>;

      shown.push({
        picture: source,
        name: names.get(source) ?? '',
        left,
        top,
        width: width ?? source.width,
        height: height ?? source.height,
        mirrored: mirrored ?? false,
      });
    },
  };
  const hidden = game({
    artwork,
    randomInteger,
    streets: [lab.street],
    speaker: {
      ...NO_OUTPUT,
      play: hear(false),
      stop: hear(true),
      playNoise({ cue }) {
        reason = 'the street shakes';
        hear(false)(cue);
      },
    },
    renderer: { resolution: { width: 32, height: 20 }, render: () => undefined },
    clock: {
      readMilliseconds: () => now,
      waitUntil(deadline, refresh) {
        // Ask for the pictures between two turns as a page does, but without the wait.
        for (let sample = 1; refresh && sample < SAMPLES; sample++) {
          refresh(deadline - STEP_MS + (STEP_MS * sample) / SAMPLES);
        }

        now = Math.max(now, deadline);

        return Promise.resolve(now);
      },
      // The street stands still while it shakes.
      waitMilliseconds(milliseconds) {
        const last = frames.at(-1);

        for (let held = STEP_MS / SAMPLES; last && held < milliseconds; held += STEP_MS / SAMPLES) {
          frames.push(last);
        }

        return Promise.resolve();
      },
    },
  });

  const names = new Map([...hidden.cast.pictures].map(([name, picture]) => [picture, name]));

  hidden.drawFrame = (_target, outgoing, progress) => {
    shown = [];
    hidden.playfield.draw(recorder, outgoing, progress);
    frames.push(shown);

    return recorder;
  };

  const { play } = hidden.audio;

  hidden.audio.play = (cue, why) => {
    reason = why;
    play(cue, why);
  };

  hidden.startSession(hidden.newGame());
  const field = hidden.loadStreet() as Playfield;

  field.open();

  while (field.entering) {
    await field.step();
  }

  frames.length = 0;
  sounds.length = 0;

  return {
    lab,
    game: hidden,
    field,
    frames,
    sounds,
    async turn() {
      await field.playTurn(() => Promise.resolve('continue'));
    },
  };
}

/** Most come in from the right. */
function usualSide(opponent: EnemyCast): EntrySide {
  return opponent.entries.right ? 'right' : 'left';
}

function hold(playing: Game, buttons: readonly Button[]): void {
  for (const button of buttons) {
    const key = ARROWS[button];

    ok(key, 'Every button has a key');
    playing.keyboard.press(key);
  }
}

/** The move against a volunteer at one distance. */
async function attempt(
  move: MoveName,
  name: string,
  distance: number,
  delay: number,
): Promise<Clip> {
  const opponent = opponents[name];

  if (!opponent) {
    throw new RangeError('Unknown opponent');
  }

  const { lab, game: playing, field, frames, sounds, turn } = await studio(() => 0);
  const side = usualSide(opponent);

  lab.spawn(name, side);
  await turn();
  const { player } = field.units;
  const { role } = castEntry(opponent, side);
  const foe = field.units.present().find(({ state }) => state.role === role);

  ok(foe, 'The volunteer has come in');
  foe.appearAt({ x: player.x + distance, y: foe.state.y, facing: Facing.Left });
  frames.length = 0;
  sounds.length = 0;

  for (let count = 0; count < delay; count++) {
    await turn();
  }

  if (move === LOW_GRAB) {
    hold(playing, ['down', 'attack']);
  } else {
    lab.bind('up', move);
    hold(playing, ['up', 'attack']);
  }

  let landedAt: number | undefined;

  for (let count = 0; count < EXCHANGE_TURNS; count++) {
    if (count === HOLD_TURNS) {
      playing.keyboard.releaseAll();
    }

    await turn();

    if (foe.state.blow.by !== undefined) {
      landedAt ??= frames.length;
    }
  }

  // The pictures on the way to the first turn still show him where he came in.
  frames.splice(0, SAMPLES - 1);

  const contact = landedAt === undefined ? SAMPLES * 2 : landedAt - (SAMPLES - 1);
  const holds = frames[contact]?.some((sprite) => sprite.name.startsWith(HOLDS));

  return {
    frames,
    frameMs: STEP_MS / SAMPLES,
    best: Math.min(frames.length - 1, contact + (holds ? TURNS_AFTER_HOLD * SAMPLES : 0)),
    landed: landedAt !== undefined,
    sounds: sounds.map((heard) => ({
      ...heard,
      frame: Math.max(0, heard.frame - (SAMPLES - 1)),
    })),
  };
}

/** The brawler tries a move on a volunteer, by the rules of the game. */
export async function exchange(move: MoveName, name: string): Promise<Clip> {
  let missed: Clip | undefined;

  for (const delay of DELAYS) {
    for (const distance of DISTANCES) {
      // Some never hold still for a blow. Let the page breathe between the tries.
      await new Promise((resolve) => {
        setTimeout(resolve);
      });
      const clip = await attempt(move, name, distance, delay);

      if (clip.landed) {
        return clip;
      }

      missed ??= clip;
    }
  }

  ok(missed, 'There is a distance to try');

  return missed;
}

/** What makes one visit differ from another. */
export interface Take {
  /** Where the draws of chance begin. */
  readonly seed?: number;
  /** What the brawler does meanwhile, other than stand. */
  readonly act?: keyof typeof SOLO;
  /** How the volunteer comes in: one of the ways the streets ask for. */
  readonly behavior?: SpawnBehavior;
  /** He has been hit often enough to have had it with the brawler. */
  readonly angry?: boolean;
}

/** A volunteer comes in while the brawler stands and waits for it. */
export async function entrance(name: string, take: Take = {}): Promise<Clip> {
  const { seed, act = 'Stand', behavior, angry = false } = take;
  const opponent = opponents[name];

  if (!opponent) {
    throw new RangeError('Unknown opponent');
  }

  const { lab, game: playing, field, frames, sounds, turn } = await studio(draws(seed));

  const side = usualSide(opponent);

  // She comes for her cat. With none about she would turn round and go home.
  if (opponent === catLady) {
    lab.spawn('Cat', 'right');
    await turn();
  }

  lab.spawn(name, side, behavior && { behavior });
  hold(playing, SOLO[act]);

  if (angry) {
    await turn();
    const { role } = castEntry(opponent, side);
    const guest = field.units.present().find(({ state }) => state.role === role);

    for (let blow = 0; blow < BLOWS_TO_ANGER; blow++) {
      guest?.whenStruck();
    }
  }

  for (let count = 0; count < ENTRANCE_TURNS && field.playerPresent; count++) {
    await turn();
  }

  return { frames, frameMs: STEP_MS / SAMPLES, best: SETTLED, landed: false, sounds };
}

/** What the brawler does when nobody is about. */
export const SOLO = {
  Stand: [],
  Walk: ['right'],
  Crouch: ['down'],
  Jump: ['up'],
  'Running jump': ['up', 'right'],
} as const satisfies Record<string, readonly Button[]>;

/** The brawler alone on the street, with some buttons held or a move to show. */
export async function solo(act: MoveName | keyof typeof SOLO): Promise<Clip> {
  const { lab, game: playing, frames, sounds, turn } = await studio(() => 0);

  if (act in SOLO) {
    hold(playing, SOLO[act as keyof typeof SOLO]);
  } else if (act === LOW_GRAB) {
    hold(playing, ['down', 'attack']);
  } else {
    lab.bind('up', act as keyof typeof moves);
    hold(playing, ['up', 'attack']);
  }

  for (let count = 0; count < SOLO_TURNS; count++) {
    await turn();
  }

  return {
    frames,
    frameMs: STEP_MS / SAMPLES,
    best: SETTLED,
    landed: false,
    sounds,
  };
}
