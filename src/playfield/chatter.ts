import { WorldView } from '../geometry.js';
import type { Image, Surface } from '../rendering/index.js';
import { simulationSteps, STEP_MS } from '../timing.js';
import { isLinkedAttackInProgress } from '../units/hold.js';
import { jumpHeight } from '../units/player.js';
import { isDepleted, type UnitState } from '../units/state.js';
import type { Unit } from '../units/unit.js';
import { type RandomInteger, validateMethods, validateObject } from '../utils.js';
import type { DrawnHead, StreetUnits } from './index.js';

/**
 * Small talk: the odd speech bubble over the player or an enemy. It is picture only. It reads what the
 * units are showing and writes nothing back, takes no room on the street and draws from its own random
 * source, so a street plays the same with or without it.
 */

const BUBBLE_MS = 1900;
const QUIET_MS = 3000;
const UNIT_QUIET_MS = 9000;
const OPENING_MS = 2000;
const IDLE_MS = 5000;
const LULL_MS = 3000;
/** The lull lasts up to this much longer, by lot, so the heckling keeps no beat. */
const LULL_SPREAD_MS = 5000;

/** A bubble pops up small, overshoots and settles. Each size lasts this long. */
const POP_MS = 55;
const POP_SMALL = 0.6;
const POP_OVER = 1.15;
const POP_SCALES = [POP_SMALL, POP_OVER] as const;
/** How far it has risen by the end, and the gentle bob on the way (rows). */
const RISE_ROWS = 16;
const BOB_ROWS = 1.5;
const BOB_MS = 900;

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
/** After the quiet, an enemy heckles once at least this long passes with nothing to remark on. */
export const LULL_TURNS = simulationSteps(LULL_MS);
/** The longest that wait can be. */
export const LONGEST_LULL_TURNS = simulationSteps(LULL_MS + LULL_SPREAD_MS);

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
/** The pictures of the player with someone held over his head start like this. */
const LIFT_IMAGES = 'player/overhead-lift';

/** What prompts a remark, and how often it gets one (percent). */
const CHANCES = {
  knockedDown: 70,
  whiff: 50,
  idle: 100,
  bomb: 70,
  jumpedOver: 70,
  defeated: 60,
  knockout: 50,
  lift: 80,
  hurt: 35,
  gloat: 50,
  arrive: 40,
  banter: 100,
} as const;

type Occasion = keyof typeof CHANCES;

type Lines = Readonly<Partial<Record<Occasion, readonly string[]>>>;

const PLAYER_LINES: Lines = {
  knockedDown: ['oof', 'ugh', 'ow'],
  whiff: ['confused', 'huh'],
  idle: ['meh', 'hmph'],
  bomb: ['yikes', 'zoinks', 'nope'],
  knockout: ['ha', 'meh'],
  lift: ['hmph', 'oi', 'ha'],
};

/** What each kind of enemy says, to suit it. A kind that is not listed keeps quiet. */
const ENEMY_LINES: Readonly<Record<string, Lines>> = {
  thug: {
    jumpedOver: ['wha', 'huh'],
    defeated: ['bruh'],
    hurt: ['yikes', 'ow'],
    gloat: ['ha', 'meh'],
    arrive: ['oi'],
    banter: ['oi', 'meh', 'hmph', 'ha'],
  },
  pimp: {
    jumpedOver: ['wha', 'oi'],
    defeated: ['bruh'],
    hurt: ['oi', 'yikes'],
    gloat: ['ha'],
    arrive: ['oi'],
    banter: ['oi', 'ha', 'meh'],
  },
  'street-girl': {
    jumpedOver: ['wha'],
    defeated: ['rude'],
    hurt: ['rude', 'ow'],
    gloat: ['ha'],
    arrive: ['meh'],
    banter: ['meh', 'hmph'],
  },
  'cat-lady': {
    jumpedOver: ['wha'],
    defeated: ['rude'],
    hurt: ['rude', 'yikes'],
    arrive: ['oi', 'yikes'],
    banter: ['oi', 'wha', 'yikes'],
  },
  'old-man': {
    jumpedOver: ['wha', 'hmph'],
    defeated: ['rude'],
    hurt: ['rude', 'oi'],
    gloat: ['ha', 'hmph'],
    arrive: ['hmph'],
    banter: ['hmph', 'meh', 'wha'],
  },
  businessman: {
    jumpedOver: ['wha', 'rude'],
    defeated: ['nope'],
    hurt: ['rude', 'yikes'],
    gloat: ['ha', 'meh'],
    arrive: ['hmph'],
    banter: ['hmph', 'meh', 'nope'],
  },
  bruiser: {
    jumpedOver: ['huh'],
    defeated: ['ugh'],
    hurt: ['ugh', 'grr'],
    gloat: ['ha'],
    arrive: ['oi', 'grr'],
    banter: ['grr', 'oi', 'hmph'],
  },
  granny: {
    jumpedOver: ['wha', 'hmph'],
    defeated: ['rude'],
    hurt: ['rude', 'ow'],
    gloat: ['ha', 'hmph'],
    arrive: ['hmph'],
    banter: ['hmph', 'rude', 'wha'],
  },
  bulldog: {
    jumpedOver: ['woof', 'confused'],
    defeated: ['woof'],
    hurt: ['woof', 'ow'],
    gloat: ['woof', 'grr'],
    arrive: ['woof', 'grr'],
    banter: ['woof', 'grr', 'confused'],
  },
  dribbler: {
    jumpedOver: ['huh'],
    defeated: ['bruh', 'zoinks'],
    hurt: ['yikes', 'bruh'],
    gloat: ['ha'],
    arrive: ['oi', 'meh'],
    banter: ['meh', 'oi'],
  },
  'black-belt': {
    jumpedOver: ['wha'],
    defeated: ['nope'],
    hurt: ['yikes', 'nope'],
    gloat: ['ha', 'meh'],
    arrive: ['hmph'],
    banter: ['hmph', 'meh', 'ha'],
  },
  gorilla: {
    jumpedOver: ['ook'],
    defeated: ['ook', 'ugh'],
    hurt: ['ook'],
    gloat: ['ook', 'ha'],
    arrive: ['ook', 'grr'],
    banter: ['ook', 'grr', 'huh'],
  },
  shorty: {
    jumpedOver: ['eek'],
    defeated: ['zoinks', 'eek'],
    hurt: ['eek'],
    gloat: ['ha'],
    arrive: ['oi', 'eek'],
    banter: ['oi', 'ha', 'eek'],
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
   * Draw the bubble at the animation time `timeMs`. It is hung over the speaker's head as the first
   * picture shows it and stays at that place on the street: the speaker walks out from under it and
   * the street carries it along as it scrolls. It bobs and rises from the height it was said at,
   * stopping below the HUD, and shrinks away at the end.
   */
  readonly draw: (
    surface: Surface,
    head: (speaker: Unit) => DrawnHead | undefined,
    view: { left: number; top: number },
    timeMs: number,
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

/** A column of the street and the row a bubble starts from. */
interface Place {
  readonly street: number;
  readonly row: number;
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
  let lull = LULL_TURNS;
  let idleTurns = 0;
  let lastWord: string | undefined;
  let bubble:
    | (Bubble & {
        readonly until: number;
        /** The animation time it was said. */
        readonly saidMs: number;
        /** Where it was said, once a picture has shown it. */
        at?: Place | undefined;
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

      // The granny and the bulldog have their own bubbles. Nobody starts small talk over them; a
      // remark already in the air is left to finish, or it would only flash.
      const scripted = present.some(({ state }) => state.role === 'speech-bubble');

      if (bubble && now >= bubble.until) {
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

      if (now >= quiet + lull) {
        heckle(present);
      }
    },
    draw(surface, head, view, timeMs) {
      const picture = bubble && pictures.get(bubble.word);

      if (!bubble || !picture) {
        return;
      }

      const { width, height } = picture;

      bubble.at ??= hang(head(bubble.speaker), view, picture);

      if (!bubble.at) {
        return;
      }

      // A picture between two turns can fall before the turn that said it.
      const age = Math.max(0, timeMs - bubble.saidMs);
      const left = BUBBLE_TURNS * STEP_MS - age;

      if (left <= 0) {
        return;
      }

      const { street, row } = bubble.at;
      // The panel stays put while the camera rises with a jump.
      const ceiling = WorldView.top + view.top + HUD_ROWS;
      const risen = (RISE_ROWS * age) / (BUBBLE_TURNS * STEP_MS);
      const bob = BOB_ROWS * Math.sin((2 * Math.PI * age) / BOB_MS);
      const top = Math.max(ceiling, Math.round(row - risen - bob));
      // The tip of the tail stays put while the bubble pops up and while it shrinks away.
      const scale = left <= POP_MS ? POP_SMALL : (POP_SCALES[Math.floor(age / POP_MS)] ?? 1);

      surface.draw(
        street - view.left + TAIL_UNITS * (1 - scale),
        Math.max(ceiling, top + height * (1 - scale)),
        picture,
        { width: width * scale, height: height * scale },
      );
    },
  };

  function rightmost({ width }: Image): number {
    return WorldView.left + WorldView.width - width;
  }

  /** A place over a head, inside the picture and below the HUD. */
  function hang(
    head: DrawnHead | undefined,
    view: { left: number; top: number },
    picture: Image,
  ): Place | undefined {
    if (!head) {
      return undefined;
    }

    const left = head.left + head.width / 2 - TAIL_UNITS;
    const ceiling = WorldView.top + view.top + HUD_ROWS;

    return {
      street: Math.round(Math.max(WorldView.left, Math.min(rightmost(picture), left))) + view.left,
      row: Math.round(Math.max(ceiling, head.top - picture.height + 2)),
    };
  }

  /** A lull: one of the enemies still standing, picked by lot, pipes up. */
  function heckle(present: readonly Unit[]): void {
    const hecklers = present.filter(
      (unit) =>
        unit.state !== units.player &&
        !isDepleted(unit.state.health) &&
        linesOf(unit.state) !== undefined &&
        onScreen(unit),
    );

    if (hecklers.length === 0) {
      return;
    }

    const speaker = hecklers[randomInteger(hecklers.length)];

    if (speaker) {
      say({ speaker, occasion: 'banter' });
    }
  }

  function say({ speaker, occasion }: Remark): boolean {
    const { state } = speaker;
    const lines = linesOf(state)?.[occasion];

    if (
      !lines?.length ||
      now < (quietUntil.get(state) ?? 0) ||
      !onScreen(speaker) ||
      (state !== units.player && Math.abs(state.x - units.player.x) < OWN_SPACE_UNITS) ||
      inPlayersHands(state) ||
      randomInteger(100) >= CHANCES[occasion]
    ) {
      return false;
    }

    // Not the same word twice running, when there is another to be had.
    const fresh = lines.filter((line) => line !== lastWord);
    const choice = fresh.length > 0 ? fresh : lines;
    const word = choice[randomInteger(choice.length)];

    if (word === undefined) {
      return false;
    }

    bubble = { speaker, word, until: now + BUBBLE_TURNS, saidMs: now * STEP_MS };
    lastWord = word;
    lull = LULL_TURNS + randomInteger(LONGEST_LULL_TURNS - LULL_TURNS + 1);
    quiet = now + BUBBLE_TURNS + QUIET_TURNS;
    quietUntil.set(state, now + UNIT_QUIET_TURNS);

    return true;
  }

  /**
   * The player has this unit in an attack that is still going on: held, kneed, swung or driven into
   * the pavement. It has no breath for a remark until he lets go.
   */
  function inPlayersHands(state: UnitState): boolean {
    const { holdState, target } = units.player;

    return target === state && isLinkedAttackInProgress(holdState);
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
        const down = isDepleted(state.health);

        yield { speaker: unit, occasion: down ? 'defeated' : 'hurt' };

        // If the loser keeps quiet, the player may have the word instead.
        if (player && down && !isDepleted(known.health) && linesOf(state) !== undefined) {
          yield { speaker: player, occasion: 'knockout' };
        }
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

    if (image?.startsWith(LIFT_IMAGES) === true && known.image?.startsWith(LIFT_IMAGES) !== true) {
      yield { speaker: unit, occasion: 'lift' };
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
