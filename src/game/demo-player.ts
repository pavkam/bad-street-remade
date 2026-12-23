import { isLeftOf } from '../geometry.js';
import { hurtExtentOf, reachesAcross } from '../playfield/combat.js';
import type { Playfield } from '../playfield/index.js';
import { Facing } from '../units/facing.js';
import { geometryOf } from '../units/geometry.js';
import type { Hit } from '../units/hit.js';
import { isLinkedAttackInProgress } from '../units/hold.js';
import type { Button, StreetAttacks } from '../units/player.js';
import { isDepleted } from '../units/state.js';
import { isSize, UnitSize } from '../units/unit-size.js';
import type { Unit } from '../units/unit.js';
import { type RandomInteger, requiredAt } from '../utils.js';

type Buttons = ReadonlySet<Button>;

/** What he sees: who is about, and which attacks the street gives him. */
type Street = Pick<Playfield, 'street' | 'units'>;

/** Plays the demo as a person would: he looks at the street once a turn and holds buttons. */
export interface DemoPlayer {
  readonly buttons: Buttons;
  /** How often he has pressed attack, so that two blows in a row are two orders. */
  readonly attackPresses: number;
  /** Decide what to hold until the next turn. */
  look(street: Street): void;
  /** The brawler has started on the buttons held. */
  answered(): void;
}

/** An attack he can ask for, and how often he does. */
interface Choice {
  readonly name: keyof StreetAttacks | 'low';
  readonly weight: number;
}

type Span = Pick<Hit, 'near' | 'far'>;

/** From here to there ahead of him a blow lands; nearer, he is too close to swing. */
const STRIKING_DISTANCE: Span = { near: 50, far: 80 };
const TOO_CLOSE: Span = { near: 0, far: STRIKING_DISTANCE.near };
/**
 * Whoever fills the whole street comes so fast that he has to leap while they are still this far off.
 * A street with a leaping attack has it on up and forward too, so the others are not asked for one.
 */
const RIDER_COMING: Span = { near: 50, far: 150 };

/** Turns he waits for the brawler to finish a step before he gives up on an attack. */
const PATIENCE = 14;
/** The longest he hangs on to somebody, in turns; crouching over them is dull to watch. */
const LONGEST_HOLD = 36;
const LONGEST_LOW_HOLD = 12;
/** Blows go over anyone who does not come up to this height, such as a dog or a rolling black belt. */
const FISTS_REACH_DOWN_TO = 50;
/** Whoever is flatter than this lies on the street. */
const LYING = 36;
/** Turns between two attacks: the least, and how many more there may be. */
const BREATH = { least: 2, spread: 5 };
/** Turns he backs away for when somebody is on his toes. */
const BACK_OFF = 5;

const NOTHING: Buttons = new Set();

const AHEAD: readonly Choice[] = [
  { name: 'up', weight: 4 },
  { name: 'forward', weight: 4 },
  { name: 'upForward', weight: 1 },
  { name: 'low', weight: 1 },
];

export function demoPlayer(randomInteger: RandomInteger): DemoPlayer {
  let buttons = NOTHING;
  let attackPresses = 0;
  let attack: { started: boolean; turns: number; longest: number; target: Unit } | undefined;
  let last: { name: Choice['name']; target: Unit; health: number } | undefined;
  let busy = 0;

  function hold(turns: number, ...held: Button[]): void {
    buttons = new Set(held);
    busy = turns;
  }

  /** Go on with the attack under way. False once he has let go of it. */
  function keepAttacking(street: Street): boolean {
    if (!attack) {
      return false;
    }

    attack.turns++;

    const { target, started, turns, longest } = attack;
    const holding =
      isLinkedAttackInProgress(street.units.player.holdState) && !isDepleted(target.state.health);

    if (started ? holding && turns < longest : turns < PATIENCE) {
      return true;
    }

    attack = undefined;
    hold(BREATH.least + randomInteger(BREATH.spread));

    return true;
  }

  /** Pick one of the street's attacks, but not the one that has just done nothing to this opponent. */
  function choose(attacks: StreetAttacks, target: Unit): Choice['name'] {
    if (heightOf(target) < FISTS_REACH_DOWN_TO) {
      return 'low';
    }

    const useless =
      last?.target === target && last.health <= target.state.health ? last.name : undefined;
    const choices = AHEAD.filter(
      ({ name }) => name !== useless && (name === 'low' || attacks[name] !== undefined),
    ).flatMap(({ name, weight }) => Array.from({ length: weight }, () => name));

    return requiredAt(choices, randomInteger(choices.length));
  }

  function strike(name: Choice['name'], target: Unit, ahead: Button, behind: Button): void {
    const aim: Record<Choice['name'], Button[]> = {
      up: ['up'],
      forward: [ahead],
      upForward: ['up', ahead],
      back: [behind],
      low: ['down'],
    };

    attack = {
      started: false,
      turns: 0,
      longest: name === 'low' ? LONGEST_LOW_HOLD : LONGEST_HOLD,
      target,
    };
    last = { name, target, health: target.state.health };
    attackPresses++;
    hold(0, 'attack', ...aim[name]);
  }

  return {
    get buttons() {
      return buttons;
    },
    get attackPresses() {
      return attackPresses;
    },
    answered() {
      if (attack && buttons.has('attack')) {
        attack.started = true;
      }
    },
    look(street) {
      if (keepAttacking(street)) {
        return;
      }

      if (busy > 0) {
        busy--;

        return;
      }

      const { seen, facing } = street.units.player;
      const [ahead, behind]: [Button, Button] =
        facing === Facing.Right ? ['right', 'left'] : ['left', 'right'];
      const others = [...street.units.enemies()].filter(
        ({ state }) =>
          !isDepleted(state.health) &&
          !isSize(state.standing, UnitSize.Prop, UnitSize.Wide, UnitSize.Bubble),
      );
      const within = (span: Span, from = seen): Unit[] =>
        others.filter(({ state }) => reachesAcross(from, state.seen, span));
      const inReach = within(STRIKING_DISTANCE);
      const opponents = others.filter((unit) => !isBystander(unit));
      const target = opponents.find((unit) => inReach.includes(unit) && !isDown(unit));

      if (target && !inReach.some(isBystander)) {
        strike(choose(street.street.attacks, target), target, ahead, behind);

        return;
      }

      const rider =
        street.street.attacks.upForward &&
        within(RIDER_COMING).find(({ state }) => isSize(state.standing, UnitSize.BothPlaces));

      if (rider) {
        strike('upForward', rider, ahead, behind);

        return;
      }

      const atHisBack = within(STRIKING_DISTANCE, {
        ...seen,
        facing: facing === Facing.Right ? Facing.Left : Facing.Right,
      });
      const sneak = opponents.find((unit) => atHisBack.includes(unit));

      if (sneak && !atHisBack.some(isBystander) && randomInteger(2) === 0) {
        strike('back', sneak, ahead, behind);

        return;
      }

      const distance = ({ state }: Unit): number =>
        Math.abs(hurtExtentOf(state.seen).low - hurtExtentOf(seen).low);
      const [next] = opponents.sort(
        (a, b) => Number(isDown(a)) - Number(isDown(b)) || distance(a) - distance(b),
      );

      if (!next) {
        hold(0, 'right');

        return;
      }

      // Only somebody who is still down is left: he lets them get up.
      if (inReach.includes(next)) {
        hold(BREATH.least);

        return;
      }

      if (reachesAcross(seen, next.state.seen, TOO_CLOSE)) {
        hold(BACK_OFF, behind);

        return;
      }

      hold(0, isLeftOf(next.state.seen.projectedX, seen.projectedX) ? 'left' : 'right');
    },
  };
}

function isBystander(unit: Unit): boolean {
  return unit.definition.attributes.bystander;
}

function heightOf(unit: Unit): number {
  return geometryOf(unit.state.seen.pose).hurt.ceiling;
}

/** Whether they have been knocked down and are not up yet. */
function isDown(unit: Unit): boolean {
  const { pose } = unit.state.seen;
  const { grounded, gettingUp } = unit.definition.poses?.reactions ?? {};

  return heightOf(unit) < LYING || (pose !== undefined && [grounded, gettingUp].includes(pose));
}
