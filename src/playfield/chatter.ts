import { WorldView } from '../geometry.js';
import type { Image, Surface } from '../rendering/index.js';
import { simulationSteps } from '../timing.js';
import { jumpHeight } from '../units/player.js';
import { isDepleted, type UnitState } from '../units/state.js';
import type { Unit } from '../units/unit.js';
import { type RandomInteger, validateMethods, validateObject } from '../utils.js';
import type { StreetUnits } from './index.js';

/**
 * Small talk: the odd speech bubble over the player or an enemy. It is picture only. It reads what the
 * units are showing and writes nothing back, takes no room on the street and draws from its own random
 * source, so a street plays the same with or without it.
 */

const BUBBLE_MS = 1300;
const QUIET_MS = 12000;
const UNIT_QUIET_MS = 30000;
const OPENING_MS = 6000;
const IDLE_MS = 8000;

/** How long a bubble can be read. */
export const BUBBLE_TURNS = simulationSteps(BUBBLE_MS);
/** After one bubble, the whole street keeps quiet for this long. */
export const QUIET_TURNS = simulationSteps(QUIET_MS);
/** A unit that has spoken holds its tongue for this long. */
export const UNIT_QUIET_TURNS = simulationSteps(UNIT_QUIET_MS);
/** Nobody speaks while a street is being taken in. */
export const OPENING_TURNS = simulationSteps(OPENING_MS);
/** Standing about this long draws a comment. */
export const IDLE_TURNS = simulationSteps(IDLE_MS);

/** An attack that lands nowhere is only funny when nobody is near (world units). */
const NOBODY_NEAR_UNITS = 120;
/** An enemy this close to the player would seem to speak for him (world units). */
const OWN_SPACE_UNITS = 40;
/** The HUD covers this many rows of the picture. */
const HUD_ROWS = 34;
/** A speaker nearer than this to the right edge has no room for a bubble over its head. */
const ROOM_UNITS = 56;
/** Where the tail's tip is, from the bubble's left edge. */
const TAIL_UNITS = 4;

/** What prompts a remark, and how often it gets one (percent). */
const CHANCES = {
  knockedDown: 30,
  whiff: 20,
  idle: 100,
  bomb: 30,
  jumpedOver: 40,
  defeated: 20,
  hurt: 8,
  gloat: 10,
  arrive: 5,
} as const;

type Occasion = keyof typeof CHANCES;

type Lines = Readonly<Partial<Record<Occasion, readonly string[]>>>;

const PLAYER_LINES: Lines = {
  knockedDown: ['oof', 'ugh', 'ow'],
  whiff: ['confused', 'huh'],
  idle: ['meh', 'hmph'],
  bomb: ['yikes', 'zoinks', 'nope'],
};

/** What each kind of enemy says, to suit it. A kind that is not listed keeps quiet. */
const ENEMY_LINES: Readonly<Record<string, Lines>> = {
  thug: {
    jumpedOver: ['wha', 'huh'],
    defeated: ['bruh'],
    hurt: ['yikes', 'ow'],
    gloat: ['ha', 'lol'],
    arrive: ['oi'],
  },
  bruiser: {
    jumpedOver: ['huh'],
    defeated: ['ugh'],
    hurt: ['ugh', 'grr'],
    gloat: ['ha'],
    arrive: ['oi', 'grr'],
  },
  granny: {
    jumpedOver: ['wha', 'hmph'],
    defeated: ['rude'],
    hurt: ['rude', 'ow'],
    gloat: ['lol', 'hmph'],
    arrive: ['hmph'],
  },
  bulldog: {
    jumpedOver: ['woof', 'confused'],
    defeated: ['woof'],
    hurt: ['woof', 'ow'],
    gloat: ['woof', 'grr'],
    arrive: ['woof', 'grr'],
  },
  dribbler: {
    jumpedOver: ['huh'],
    defeated: ['bruh', 'zoinks'],
    hurt: ['yikes', 'bruh'],
    gloat: ['lol'],
    arrive: ['oi', 'meh'],
  },
  'black-belt': {
    jumpedOver: ['wha'],
    defeated: ['nope'],
    hurt: ['yikes', 'nope'],
    gloat: ['ha', 'meh'],
    arrive: ['hmph'],
  },
  gorilla: {
    jumpedOver: ['ook'],
    defeated: ['ook', 'ugh'],
    hurt: ['ook'],
    gloat: ['ook', 'ha'],
    arrive: ['ook', 'grr'],
  },
  shorty: {
    jumpedOver: ['eek'],
    defeated: ['zoinks', 'eek'],
    hurt: ['eek'],
    gloat: ['lol', 'ha'],
    arrive: ['oi', 'eek'],
  },
};

/** Every word there is a bubble for. */
export function spokenWords(): ReadonlySet<string> {
  return new Set(
    [PLAYER_LINES, ...Object.values(ENEMY_LINES)].flatMap((lines) => Object.values(lines).flat()),
  );
}

/** Who is behind a thing that hurt the player. */
const THROWERS: Readonly<Record<string, string>> = {
  'granny-purse': 'granny',
  basketball: 'dribbler',
  banana: 'gorilla',
};

export interface Bubble {
  readonly speaker: Unit;
  /** The name of the bubble's picture. */
  readonly word: string;
}

export interface Chatter {
  /** The bubble on screen, if there is one. */
  readonly bubble: Bubble | undefined;
  /** An attack has been tried; `landed` says whether it touched anyone. */
  swung(attacker: UnitState, landed: boolean): void;
  /** A turn has passed: look at the street and perhaps say something. */
  turn(): void;
  /**
   * Draw the bubble. Its place is taken once, over the speaker's head as the first picture shows it,
   * and it stays there while the player reads it, moving only as the street scrolls.
   */
  readonly draw: (
    surface: Surface,
    head: (speaker: Unit) => { left: number; top: number; width: number } | undefined,
    view: { left: number; top: number },
    turnView: { left: number; top: number },
  ) => void;
}

interface Memory {
  health: number;
  image: string | undefined;
  /** Which side of the player the unit was on. */
  side: number;
  /** The unit has been seen in the picture. */
  arrived: boolean;
}

interface Remark {
  readonly speaker: Unit;
  readonly occasion: Occasion;
}

export function chatter(options: {
  units: Pick<StreetUnits, 'present' | 'player' | 'unitOf'>;
  pictures: ReadonlyMap<string, Image>;
  randomInteger: RandomInteger;
}): Chatter {
  validateObject(options, 'options');
  const { units, pictures, randomInteger } = options;

  validateMethods(units, 'units', 'present', 'unitOf');
  validateMethods(pictures, 'pictures', 'get');

  if (typeof randomInteger !== 'function') {
    throw new TypeError('randomInteger must be a function');
  }

  const memories = new WeakMap<UnitState, Memory>();
  const quietUntil = new WeakMap<UnitState, number>();
  let now = 0;
  let quiet = OPENING_TURNS;
  let idleTurns = 0;
  let bubble:
    | (Bubble & {
        readonly until: number;
        /** Where it hangs: a column of the street and a row, once a picture has shown it. */
        at?: { readonly street: number; readonly row: number } | undefined;
      })
    | undefined;
  let swings: { attacker: UnitState; landed: boolean }[] = [];
  // Who last touched the player. A thrown thing is gone before its blow takes his health, so its
  // kind is noted as it lands.
  let lastHitter: { state: UnitState; role: string } | undefined;

  return {
    get bubble() {
      return bubble;
    },
    swung(attacker, landed) {
      swings.push({ attacker, landed });

      if (landed && attacker !== units.player && attacker.role !== undefined) {
        lastHitter = { state: attacker, role: attacker.role };
      }
    },
    turn() {
      now++;
      const present = units.present();
      const remarks = [...observe(present), ...misses(present)];

      swings = [];

      // The granny and the bulldog have their own bubbles. Theirs come first.
      const scripted = present.some(({ state }) => state.role === 'speech-bubble');

      if (bubble && (scripted || now >= bubble.until)) {
        bubble = undefined;
      }

      if (scripted || bubble || now < quiet) {
        return;
      }

      for (const remark of remarks) {
        if (say(remark)) {
          return;
        }
      }
    },
    draw(surface, head, view, turnView) {
      const picture = bubble && pictures.get(bubble.word);

      if (!bubble || !picture) {
        return;
      }

      const { width, height } = picture;

      // Taken from the turn's own picture, so it does not depend on when the page repaints.
      bubble.at ??= hang(head(bubble.speaker), turnView, picture);

      if (!bubble.at) {
        return;
      }

      surface.draw(bubble.at.street - view.left, bubble.at.row, picture, { width, height });
    },
  };

  /** A place over a head, inside the picture and below the HUD. */
  function hang(
    head: { left: number; top: number; width: number } | undefined,
    view: { left: number; top: number },
    { width, height }: Image,
  ): { street: number; row: number } | undefined {
    if (!head) {
      return undefined;
    }

    const left = head.left + head.width / 2 - TAIL_UNITS;
    const right = WorldView.left + WorldView.width - width;

    return {
      street: Math.round(Math.max(WorldView.left, Math.min(right, left))) + view.left,
      row: Math.round(Math.max(WorldView.top + view.top + HUD_ROWS, head.top - height + 2)),
    };
  }

  function say({ speaker, occasion }: Remark): boolean {
    const { state } = speaker;
    const lines = linesOf(state)?.[occasion];

    if (
      !lines?.length ||
      now < (quietUntil.get(state) ?? 0) ||
      !onScreen(speaker) ||
      (state !== units.player && Math.abs(state.x - units.player.x) < OWN_SPACE_UNITS) ||
      randomInteger(100) >= CHANCES[occasion]
    ) {
      return false;
    }

    const word = lines[randomInteger(lines.length)];

    if (word === undefined) {
      return false;
    }

    bubble = { speaker, word, until: now + BUBBLE_TURNS };
    quiet = now + BUBBLE_TURNS + QUIET_TURNS;
    quietUntil.set(state, now + UNIT_QUIET_TURNS);

    return true;
  }

  function linesOf(state: UnitState): Lines | undefined {
    if (state === units.player) {
      return PLAYER_LINES;
    }

    return state.role === undefined ? undefined : ENEMY_LINES[state.role];
  }

  function onScreen(unit: Unit): boolean {
    const sprite = unit.sprite();

    return (
      sprite !== undefined &&
      sprite.left >= WorldView.left &&
      sprite.left < WorldView.left + WorldView.width - ROOM_UNITS
    );
  }

  /** What changed since the last turn. */
  function* observe(present: readonly Unit[]): Iterable<Remark> {
    const player = units.unitOf(units.player);

    for (const unit of present) {
      const { state } = unit;
      const known = memories.get(state);
      const side = Math.sign(state.x - units.player.x);
      const image = state.shownPose?.image;

      const arrived = known?.arrived === true || onScreen(unit);

      memories.set(state, { health: state.health, image, side, arrived });

      if (state === units.player) {
        yield* observePlayer(unit, known, image);
      } else if (arrived && known?.arrived !== true) {
        // A unit walks on some turns after it joins the street.
        if (player && state.role === 'bomb') {
          yield { speaker: player, occasion: 'bomb' };
        } else {
          yield { speaker: unit, occasion: 'arrive' };
        }
      } else if (!known) {
        continue;
      } else if (state.health < known.health && state.role !== undefined) {
        yield { speaker: unit, occasion: isDepleted(state.health) ? 'defeated' : 'hurt' };
      } else if (side !== known.side && jumpHeight(units.player) > 0) {
        yield { speaker: unit, occasion: 'jumpedOver' };
      }
    }
  }

  function* observePlayer(
    unit: Unit,
    known: Memory | undefined,
    image: string | undefined,
  ): Iterable<Remark> {
    idleTurns = image === 'player/fighting-stance' ? idleTurns + 1 : 0;

    if (idleTurns === IDLE_TURNS) {
      yield { speaker: unit, occasion: 'idle' };
    }

    if (!known) {
      return;
    }

    if (image === 'player/knockdown-face-down' && known.image !== image) {
      yield { speaker: unit, occasion: 'knockedDown' };
    }

    // Only a blow gets a laugh. The clock also drains his health, with him on his feet.
    if (unit.state.health < known.health && image?.startsWith('player/knock') === true) {
      const striker = strikerOf();

      lastHitter = undefined;

      if (striker) {
        yield { speaker: striker, occasion: 'gloat' };
      }
    }
  }

  /** The enemy behind the last blow to the player, directly or by what it threw. */
  function strikerOf(): Unit | undefined {
    if (!lastHitter) {
      return undefined;
    }

    const thrower = THROWERS[lastHitter.role];

    return thrower === undefined
      ? units.unitOf(lastHitter.state)
      : units.present().find(({ state }) => state.role === thrower);
  }

  function* misses(present: readonly Unit[]): Iterable<Remark> {
    for (const { attacker, landed } of swings) {
      const speaker = landed ? undefined : units.unitOf(attacker);

      // Enemies feel for the player again and again, so only the player's misses count.
      if (speaker && attacker === units.player) {
        const crowded = present.some(
          ({ state }) =>
            state !== attacker &&
            state.role !== undefined &&
            ENEMY_LINES[state.role] !== undefined &&
            Math.abs(state.x - attacker.x) < NOBODY_NEAR_UNITS,
        );

        if (!crowded) {
          yield { speaker, occasion: 'whiff' };
        }
      }
    }
  }
}

/** A 32-bit linear congruential generator. */
const MULTIPLIER = 1664525;
const INCREMENT = 1013904223;
const WORD_BITS = 32;
const STATES = 2 ** WORD_BITS;

/** A small repeatable generator of its own, so that small talk never draws from the game's numbers. */
export function cosmeticRandom(start: number): RandomInteger {
  let value = start >>> 0;

  return (limit) => {
    value = (Math.imul(value, MULTIPLIER) + INCREMENT) >>> 0;

    return Math.floor((value / STATES) * limit);
  };
}
