import { PLAYER_KIND } from './index.js';
import {
  FLOOR_ROW,
  PLAYER_RIGHT_EDGE,
  PLAYER_START_X,
  PLAYER_WRAPPED_LEFT_FROM,
  STREET_LEFT_EDGE,
  StreetColumnUnits,
  WORLD_WIDTH,
} from '../geometry.js';
import { GameParameters } from '../parameters.js';
import {
  catScreech,
  dustScuff,
  earClapHit,
  fightCloud,
  grab,
  headbutt as headbuttSound,
  heavyPunch,
  jump,
  kick,
  kneeDrive as kneeDriveSound,
  landing,
  leap,
  overheadToss,
  playerDown,
  playerHurt,
  playerSpin,
  punch,
  shove,
  slam,
  slapHit,
  swing as swingSound,
  uppercutHit,
} from '../sounds/index.js';
import { simulationSteps } from '../timing.js';
import { ok, validateMethods, validateObject } from '../utils.js';
import {
  type ActionPolicy,
  type ActionSelection,
  NO_ORDER,
  type OrderIdentity,
  sameIdentity,
  SpawnBehavior,
} from './action.js';
import { type Character, character } from './character.js';
import { unit } from './declaration.js';
import type { Unit } from './unit.js';
import { enterFacingRightAt } from './entry.js';
import { Facing, UnitDirection } from './facing.js';
import { spritePlacement } from './geometry.js';
import { type Hit, hit } from './hit.js';
import { UNTOUCHABLE } from './shared/bodies.js';
import { HoldState } from './hold.js';
import { Impact } from './impact.js';
import type { UnitContext } from './index.js';
import { hop, step, type UnitFrame } from './shared/frames.js';
import { type Pose, poseSheet } from './shared/pose-sheet.js';
import { UnitSignal } from './signal.js';
import { Interruption, type UnitState } from './state.js';
import type { UnitSequence } from './unit-script.js';
import { UnitSize } from './unit-size.js';

/** The buttons a person or the demo player can hold. */
export type Button = 'up' | 'down' | 'left' | 'right' | 'attack';

/**
 * The player's attacks on a street: what the attack button does with a direction held. Forward is the way
 * he faces. Down grabs low on every street, and a direction a street leaves out has no attack: he stands.
 */
export interface StreetAttacks {
  /** Attack with up held. */
  readonly up: PlayerAction;
  /** Attack in the direction the player faces. */
  readonly forward: PlayerAction;
  /** Attack behind the player. Omit to stand still on this input. */
  readonly back?: PlayerAction;
  /** Attack with up and forward held together. */
  readonly upForward?: PlayerAction;
}

/**
 * What the player is asked to do: the action, which way he turns to do it (`facingOnRefresh`; none, he
 * stays as he is) and what makes it the same order as another. He never learns which buttons asked for it.
 */
export interface PlayerOrder extends ActionPolicy {
  readonly action: PlayerAction;
  readonly identity: OrderIdentity;
}

/** Who gives the player his orders: the game, by the buttons held and the street being played. */
export interface PlayerOrders {
  /**
   * The order for a player who faces this way, asked each time he is ready for one or wonders whether
   * the last still stands; undefined when there is nothing new, and he goes on with his last.
   */
  current(facing: Facing): PlayerOrder | undefined;
  /** He starts on the current order. Asking alone leaves a tapped order waiting. */
  obeyed?(): void;
}

/** Each order starts a fresh generator on the player's existing unit. */
export type PlayerAction = (player: PlayerUnit) => UnitSequence;

/** The Player's poses. */
const sheet = poseSheet(
  'player',
  {
    WalkLongStride: {
      bearing: 4,
      frames: [{ picture: 'walk-heel-lift', offsetX: -4, extraHeight: 1 }],
      anchor: 44,
      hurt: { near: 8, far: 26, floor: 28, ceiling: 80 },
    },
    WalkRearFootRaised: {
      frames: ['walk-foot-passing'],
      anchor: 44,
      hurt: { near: 16, far: 28, floor: 28, ceiling: 80 },
      bearing: 6,
    },
    WalkHeelFirst: {
      frames: [{ picture: 'walk-heel-down', offsetX: -2, extraHeight: 1 }],
      anchor: 44,
      hurt: { near: 16, far: 28, floor: 28, ceiling: 80 },
      bearing: 2,
    },
    WalkKneesBent: {
      frames: [{ picture: 'walk-knee-through', offsetX: -2 }],
      anchor: 44,
      hurt: { near: 14, far: 28, floor: 28, ceiling: 80 },
      bearing: 6,
    },
    FightingStance: {
      frames: ['guard-breath', 'guard-fists-up', 'guard-breath'],
      durationMs: 960,
      loop: true,
      anchor: 52,
      hurt: { near: 18, far: 32, floor: 28, ceiling: 80 },
      bearing: 4,
    },
    ComboFirstPunch: {
      // He stays extended for the contact check, then draws his fist back.
      frames: ['combo-first-retract'],
      durationMs: 167,
      anchor: 52,
      hurt: { near: 18, far: 34, floor: 28, ceiling: 78 },
    },
    DuckLow: {
      frames: [{ picture: 'duck-rising', offsetY: 2 }],
      anchor: 48,
      hurt: { near: 6, far: 42, floor: 6, ceiling: 36 },
    },
    JumpKneesTucked: {
      frames: ['jump-untuck'],
      anchor: 48,
      hurt: { near: 14, far: 32, floor: 76, ceiling: 116 },
      bottomInset: 52,
    },
    JumpKickLegExtended: {
      frames: ['jump-kick-follow-through'],
      durationMs: 222,
      hurt: { near: 8, far: 26, floor: 74, ceiling: 122 },
      bottomInset: 56,
    },
    GrabArmsExtended: {
      frames: ['grab-grip-tightens'],
      anchor: 52,
      hurt: { near: 20, far: 34, floor: 28, ceiling: 78 },
    },
    GrabLeanBack: {
      frames: ['grab-head-back'],
      anchor: 72,
      hurt: { near: 6, far: 22, floor: 28, ceiling: 72 },
    },
    TurnBackToCamera: {
      frames: ['turn-shoulder-leading'],
      hurt: { near: 14, far: 28, floor: 28, ceiling: 78 },
    },
    OverheadLiftBentArms: {
      frames: ['overhead-lift-dip'],
      hurt: { near: 10, far: 24, floor: 28, ceiling: 78 },
    },
    OverheadLiftStraightArms: {
      frames: [{ picture: 'overhead-lift-hold', offsetX: -1, offsetY: 1 }],
      hurt: { near: 10, far: 24, floor: 28, ceiling: 78 },
    },
    JumpTakeoff: {
      frames: ['jump-untuck'],
      anchor: 32,
      hurt: { near: 6, far: 20, floor: 32, ceiling: 78 },
      bottomInset: 10,
      picture: 'JumpKneesTucked',
    },
    // His knees give as both feet touch down, with the drawings of the slam.
    JumpLanding: {
      frames: ['slam-crouch-settle'],
      anchor: 44,
      hurt: { near: 16, far: 28, floor: 28, ceiling: 80 },
      picture: 'SlamCrouch',
    },
    JumpArmsBack: {
      frames: ['jump-elbows-back'],
      anchor: 40,
      hurt: { near: 10, far: 24, floor: 32, ceiling: 70 },
    },
    TurningKneeStrike: {
      frames: ['turning-knee-extend'],
      anchor: 44,
      hurt: { near: 6, far: 20, floor: 32, ceiling: 76 },
    },
    HeadbuttImpact: {
      frames: ['headbutt-follow-through'],
      anchor: 52,
      hurt: { near: 14, far: 26, floor: 28, ceiling: 64 },
    },
    SpinKickWindup: {
      frames: ['spin-kick-weight-shift'],
      hurt: { near: 8, far: 32, floor: 28, ceiling: 72 },
    },
    // Kicked dirt, drawn over the street by the playfield (src/playfield/dirt.ts): the spray off his
    // boot and the cloud round a blinded head. Nobody stands in these.
    DirtSprayFirst: { hurt: UNTOUCHABLE },
    DirtSpraySecond: { hurt: UNTOUCHABLE },
    DirtSprayThird: { hurt: UNTOUCHABLE },
    DirtInFaceFirst: { hurt: UNTOUCHABLE },
    DirtInFaceSecond: { hurt: UNTOUCHABLE },
    DirtInFaceThird: { hurt: UNTOUCHABLE },
    DirtInFaceFourth: { hurt: UNTOUCHABLE },
    // The cat is drawn into these: while it clings, its own picture is put away.
    CatOnFaceFirst: {
      hurt: { near: 8, far: 24, floor: 28, ceiling: 70 },
    },
    CatOnFaceSecond: {
      hurt: { near: 8, far: 24, floor: 28, ceiling: 70 },
    },
    CatOnFaceThird: {
      hurt: { near: 8, far: 24, floor: 28, ceiling: 70 },
    },
    CatOnFaceFourth: {
      hurt: { near: 8, far: 24, floor: 28, ceiling: 70 },
    },
    KnockbackLeaning: {
      frames: ['knockback-hands-open'],
      hurt: { near: 8, far: 24, floor: 28, ceiling: 70 },
    },
    KnockbackStumbling: {
      frames: ['knockback-foot-forward'],
      anchor: 44,
      hurt: { near: 12, far: 28, floor: 28, ceiling: 68 },
    },
    KnockdownFaceDown: {
      frames: ['knockdown-settle'],
      anchor: 52,
      hurt: { near: 10, far: 36, floor: 6, ceiling: 22 },
    },
    // He pushes himself up with the drawings of his crouch. Still hit where he lay.
    GettingUp: {
      frames: [{ picture: 'duck-rising', offsetY: 2 }],
      anchor: 52,
      hurt: { near: 10, far: 36, floor: 6, ceiling: 22 },
      picture: 'DuckLow',
    },
    SpinKickKneeRaised: {
      frames: [{ picture: 'spin-kick-knee-turn', offsetY: 1 }],
      anchor: 72,
      hurt: { near: 38, far: 56, floor: 28, ceiling: 72 },
      bearing: 26,
    },
    SlamCrouch: {
      frames: [{ picture: 'slam-crouch-settle', offsetX: -1 }],
      anchor: 40,
      hurt: { near: 6, far: 22, floor: 30, ceiling: 70 },
    },
    LowGrabHandsOpen: {
      frames: ['low-grab-closing'],
      anchor: 48,
      hurt: { near: 10, far: 32, floor: 24, ceiling: 58 },
    },
    LowGrabHandsClosed: {
      frames: [{ picture: 'low-grab-lift', offsetX: -1 }],
      anchor: 48,
      hurt: { near: 10, far: 32, floor: 24, ceiling: 58 },
    },
    RisingLowBlowKneeBent: {
      frames: ['rising-low-blow-push'],
      anchor: 64,
      hurt: { near: 26, far: 46, floor: 28, ceiling: 78 },
      bearing: 6,
    },
    KneeDriveArmsBent: {
      frames: ['knee-drive-knee-raised'],
      anchor: 52,
      hurt: { near: 20, far: 32, floor: 28, ceiling: 76 },
    },
    TwoHandedPunchWindup: {
      frames: ['two-handed-punch-swing'],
      anchor: 72,
      hurt: { near: 28, far: 40, floor: 28, ceiling: 76 },
    },
    TwoHandedPunchLunge: {
      frames: ['two-handed-punch-recover'],
      anchor: 48,
      hurt: { near: 10, far: 24, floor: 32, ceiling: 76 },
    },
    SpinKickLegExtended: {
      // Both steps on either side of the hit use the same pose.
      frames: ['spin-kick-retract'],
      durationMs: 222,
      hurt: { near: 14, far: 30, floor: 32, ceiling: 74 },
    },
    ComboSecondPunch: {
      frames: [{ picture: 'combo-second-retract', offsetX: -1 }],
      anchor: 56,
      hurt: { near: 18, far: 30, floor: 32, ceiling: 46 },
      bearing: 4,
    },
    DustKickFootBack: {
      hurt: { near: 8, far: 32, floor: 28, ceiling: 72 },
    },
    DustKickScuff: {
      anchor: 32,
      hurt: { near: 6, far: 20, floor: 30, ceiling: 74 },
    },
    UppercutCrouch: {
      hurt: { near: 14, far: 30, floor: 28, ceiling: 60 },
    },
    UppercutRise: {
      anchor: 64,
      hurt: { near: 26, far: 46, floor: 28, ceiling: 78 },
      bearing: 6,
    },
    EarClapArmsWide: {
      anchor: 72,
      hurt: { near: 28, far: 40, floor: 28, ceiling: 76 },
    },
    EarClapPalmsMeet: {
      anchor: 52,
      hurt: { near: 20, far: 34, floor: 28, ceiling: 78 },
    },
    SlapHandBack: {
      anchor: 56,
      hurt: { near: 18, far: 30, floor: 32, ceiling: 46 },
    },
    SlapAcross: {
      anchor: 56,
      hurt: { near: 18, far: 30, floor: 32, ceiling: 46 },
      bearing: 4,
    },
    SpinKickTurn: {
      frames: ['spin-kick-lean'],
      anchor: 32,
      hurt: { near: 6, far: 20, floor: 30, ceiling: 74 },
    },
  },
  // How he is drawn as he falls and as he lies.
  { reel: 'KnockbackLeaning', grounded: 'KnockdownFaceDown' },
  { common: { anchor: 36 } },
);

const { poses } = sheet;

/** Height of the displayed jump. Extending a kick lowers the hit origin while the body stays aloft. */
export function jumpHeight(player: UnitState): number {
  validateObject(player, 'player');

  const { shownPose, y } = player;

  if (shownPose === poses.JumpKickLegExtended) {
    return FLOOR_ROW - y + GameParameters.jump.kickDrop;
  }

  return shownPose === poses.JumpKneesTucked || shownPose === poses.JumpTakeoff ? FLOOR_ROW - y : 0;
}

/** Contact geometry of the player's attacks, measured from the displayed pose. */
const hits = {
  punchCombo: hit(Impact.Stagger, { height: 56, near: 48, far: 88, contactAhead: 44 }),
  twoHandedPunch: hit(Impact.Forward, { height: 56, near: 46, far: 86, contactAhead: 44 }),
  headbutt: hit(Impact.Linked, { height: 62, near: 50, far: 90, contactAhead: 52 }),
  lowGrab: hit(Impact.Knockback, { height: 26, near: 30, far: 80, contactAhead: 44 }),
  overheadThrow: hit(Impact.Transform, { height: 62, near: 50, far: 90, contactAhead: 50 }),
  // It leaves the victim where he stands, so it reaches no further than the boot is drawn.
  jumpKick: hit(Impact.Light, { height: 70, near: 30, far: 80 }),
  // He takes the victim by the neck to do it.
  kneeDrive: hit(Impact.Combination, {
    height: 62,
    near: 50,
    far: 90,
    contactAhead: 31,
    atHead: true,
  }),
  piledriver: hit(Impact.Lift, { height: 62, near: 50, far: 90, contactAhead: 50 }),
  swingOpponent: hit(Impact.HeldStrike, { height: 62, near: 50, far: 90, contactAhead: 48 }),
  risingLowBlow: hit(Impact.Low, { height: 54, near: 32, far: 60, contactAhead: 34 }),
  // The dirt flies farther than any limb reaches, at the height of a face.
  dustKick: hit(Impact.Dust, { height: 56, near: 40, far: 140, atHead: true }),
  // Both palms meet at head height, where a headbutt lands.
  earClap: hit(Impact.Stagger, {
    height: 62,
    near: 50,
    far: 90,
    contactAhead: 52,
    atHead: true,
  }),
  // The fist comes up under the jaw from close in.
  uppercut: hit(Impact.Forward, { height: 56, near: 46, far: 80, contactAhead: 40 }),
  // An open hand reaches as far as a fist.
  slap: hit(Impact.Light, { height: 56, near: 48, far: 88, contactAhead: 44 }),
  spinKick: hit(Impact.Upper, { height: 48, near: 46, far: 86, contactAhead: 44 }),
  turningKnee: hit(Impact.Airborne, { height: 62, near: 50, far: 90, contactAhead: 52 }),
};

/** The player: the one unit a game starts where it puts it. */
export const player = unit({
  name: PLAYER_KIND,
  attributes: { size: UnitSize.Player, health: GameParameters.player.maxHealth },
  poses: sheet,
  hits,
  enters: {
    start: { entry: enterFacingRightAt(PLAYER_START_X) },
  },
  unit: () => playerUnit,
});

/** How he starts, and stands while nobody asks for anything. */
const STAND: PlayerOrder = { action: idle, identity: NO_ORDER };

/** The player follows orders and keeps its own momentum and pose history. */
export interface PlayerUnit extends Character {
  jumpMomentum: number;
  askedFor(): ActionSelection;
  commandUnchanged(): boolean;
}

/** Build the player with independent momentum and orders. */
export function playerUnit(game: UnitContext, state: UnitState): PlayerUnit {
  let displayedPose: Pose | undefined;
  let floorOffset = 0;
  const actor = Object.assign(character(game, state), {
    sprite(pose?: Pose): ReturnType<typeof spritePlacement> {
      // The floor adjustment is latched when the pose first appears, even across a jump.
      if (displayedPose !== state.shownPose) {
        displayedPose = state.shownPose;
        floorOffset = state.onFloorRow ? StreetColumnUnits : 0;
      }

      return spritePlacement(state, floorOffset, pose);
    },
    jumpMomentum: 0,

    /** Lets the momentum decay by one update's worth (never below 0). */
    afterAnimation(): void {
      const { momentumDecay } = game.rules.jump;
      const decay = game.play.fastMomentum ? momentumDecay.fast : momentumDecay.normal;

      actor.jumpMomentum = Math.max(0, actor.jumpMomentum - decay);
    },

    initialBehavior(mode: SpawnBehavior): ActionSelection {
      switch (mode) {
        case SpawnBehavior.Default:
          return actor.obey(STAND);
        default:
          return actor.unknownStart(mode);
      }
    },

    /** The order he starts on now; with none to give, the last one goes on. Out of stamina, he takes none. */
    readSelection(): ActionSelection {
      if (actor.isStaminaDepleted()) {
        return actor.answerToDeath();
      }

      const selection = actor.askedFor();

      actor.game.orders.obeyed?.();

      return selection;
    },

    /** What he is asked to do, without starting on it. */
    askedFor(): ActionSelection {
      const order = actor.game.orders.current(actor.state.facing);

      return order === undefined
        ? (actor.control.lastSelection ?? actor.defaultSelection)
        : actor.obey(order);
    },

    /** Whether the player is still asked for the action that is running. */
    commandUnchanged(): boolean {
      return sameIdentity(actor.askedFor().identity, actor.control.lastSelection?.identity);
    },

    answerToImpact(impact: Impact): ActionSelection | undefined {
      switch (impact) {
        case Impact.Knockdown:
          return actor.struckBy(slidingKnockdown, 'impact:Knockdown');
        case Impact.Linked:
          return actor.struckBy(heavyKnockdown, 'impact:Linked');
        case Impact.Lift:
          return actor.struckBy(spinningHit, 'impact:Lift');
        case Impact.Combination:
          return actor.struckBy(knockedDown, 'impact:Combination');
        case Impact.Smother:
          return actor.struckBy(catOnFace, 'impact:Smother');
        // The blows only he deals: nothing that fights him strikes with one.
        case Impact.Airborne:
        case Impact.Light:
        case Impact.Stagger:
        case Impact.Knockback:
        case Impact.Forward:
        case Impact.Upper:
        case Impact.HeldStrike:
        case Impact.Low:
        case Impact.Transform:
        case Impact.Dust:
          return undefined;
      }
    },

    answerToSignal(signal: UnitSignal): ActionSelection | undefined {
      switch (signal) {
        case UnitSignal.Jump:
          return actor.select(actor.bound(crouch), 'signal:Jump', {
            facingOnRefresh: Facing.Right,
          });
        case UnitSignal.Blast:
          return actor.select(actor.bound(heavyKnockdown), 'signal:Blast', {
            facingOnRefresh: Facing.Right,
          });
        case UnitSignal.ThrowRelease:
        case UnitSignal.HeadMissed:
          return undefined;
      }
    },

    *whenDead(): UnitSequence {
      yield* death(actor);
    },

    *whenTimedOut(): UnitSequence {
      yield* slidingKnockdown(actor);
    },

    obey({ action, identity, ...policy }: PlayerOrder): ActionSelection {
      return actor.select(actor.bound(action), identity, policy);
    },

    /** A reaction to a blow: the player is turned left when it ends. */
    struckBy(reaction: PlayerAction, identity: string): ActionSelection {
      return actor.select(actor.bound(reaction), identity, { facingOnRefresh: Facing.Left });
    },

    bound(action: PlayerAction): () => UnitSequence {
      return () => action(actor);
    },
  });

  return actor;
}

// Orders

type Buttons = ReadonlySet<Button>;

/** The order the buttons are named in, so that a set has one name. */
const BUTTON_ORDER: readonly Button[] = ['up', 'down', 'left', 'right', 'attack'];

/**
 * Turns the buttons held into what the player is asked to do: the attack button picks one of the
 * attacks of the street being played, and the directions alone move him, on every street the same way.
 */
export function buttonOrders(
  controls: {
    readButtons(): Buttons;
    /** How often the attack button went down. Without it, a repeated attack looks like a held one. */
    readonly attackPresses?: number;
    /** Told when he starts on the buttons read last. */
    readonly answerTap?: () => void;
  },
  attacks: StreetAttacks,
): PlayerOrders {
  validateMethods(controls, 'controls', 'readButtons');
  validateObject(attacks, 'attacks');

  return { current, obeyed: () => controls.answerTap?.() };

  function current(facing: Facing): PlayerOrder | undefined {
    const buttons = controls.readButtons();

    if (opposing(buttons)) {
      return undefined;
    }

    return orderOf(buttons.has('attack') && facing !== Facing.Right ? mirrored(buttons) : buttons);
  }

  function orderOf(buttons: Buttons): PlayerOrder {
    const name = nameOf(buttons);
    // The black belt's blast follows any order but to crouch.
    const allowsLinkedFollowup = !(buttons.size === 1 && buttons.has('down'));

    if (buttons.has('attack')) {
      return {
        action: attackOf(buttons, attacks),
        identity: {
          kind: 'order',
          name,
          turned: nameOf(mirrored(buttons)),
          press: controls.attackPresses,
        },
        allowsLinkedFollowup,
      };
    }

    const facing = facingOf(buttons);

    return {
      action: movementOf(buttons),
      identity: { kind: 'order', name, turned: name },
      allowsLinkedFollowup,
      ...(facing === undefined ? {} : { facingOnRefresh: facing }),
    };
  }
}

/** Whether up and down, or left and right, are held together; the player then keeps its last move. */
export function opposing(buttons: Buttons): boolean {
  return (
    (buttons.has('up') && buttons.has('down')) || (buttons.has('left') && buttons.has('right'))
  );
}

/** The buttons with left for right and right for left. */
function mirrored(buttons: Buttons): Buttons {
  const opposite: Partial<Record<Button, Button>> = { left: 'right', right: 'left' };

  return new Set([...buttons].map((button) => opposite[button] ?? button));
}

function nameOf(buttons: Buttons): string {
  return buttons.size === 0
    ? NO_ORDER.name
    : BUTTON_ORDER.filter((button) => buttons.has(button)).join('+');
}

/** The way the held directions turn the player, if any; an attack turns nobody. */
function facingOf(buttons: Buttons): Facing | undefined {
  if (buttons.has('left')) {
    return Facing.Left;
  }

  return buttons.has('right') ? Facing.Right : undefined;
}

/** What the attack button does with the held directions on a street; right is the way he faces. */
function attackOf(buttons: Buttons, attacks: StreetAttacks): PlayerAction {
  if (buttons.has('down')) {
    return lowGrab;
  }

  const up = buttons.has('up');

  if (buttons.has('left')) {
    return (up ? undefined : attacks.back) ?? idle;
  }

  if (buttons.has('right')) {
    return (up ? attacks.upForward : attacks.forward) ?? idle;
  }

  return up ? attacks.up : idle;
}

/** What the held directions alone do. */
function movementOf(buttons: Buttons): PlayerAction {
  const sideways = buttons.has('left') || buttons.has('right');

  if (buttons.has('down')) {
    return crouch;
  }

  if (buttons.has('up')) {
    return sideways ? runningJump : standingJump;
  }

  return sideways ? walk : idle;
}

// Movement

/** He stands ready and looks at once for what to do next. */
export function* idle(player: PlayerUnit): UnitSequence {
  yield player.presentFrame(step(poses.FightingStance));
  yield player.refresh();
}

/** He crouches for as long as he is asked to. */
export function* crouch(player: PlayerUnit): UnitSequence {
  do {
    yield player.presentFrame(step(poses.DuckLow, { stop: true }));
  } while (player.commandUnchanged());

  yield player.refresh();
}

/** One walk cycle; the order is read again before each pose. */
export const playerStride = [
  step(poses.WalkLongStride, { milliseconds: 167, unitsPerSecond: 54 }),
  step(poses.WalkRearFootRaised, { milliseconds: 167 }),
  step(poses.WalkHeelFirst, { milliseconds: 167 }),
  step(poses.WalkKneesBent, { milliseconds: 167 }),
] as const;

/** He walks the way he faces for as long as he is asked to. */
export function* walk(player: PlayerUnit): UnitSequence {
  player.face('forward');
  yield player.presentFrame(step(poses.FightingStance));

  for (;;) {
    for (const frame of playerStride) {
      if (!player.commandUnchanged()) {
        yield player.refresh();

        return;
      }

      yield player.presentFrame(frame);
    }
  }
}

/** The climbs of the three jumps, each as the height gained on every update (27, 42 and 21 in all). */
/* eslint-disable @typescript-eslint/no-magic-numbers -- heights, one per frame */
const LOW_TUCKED_CLIMB = [1, 15, 8, 2, 1];
const HIGH_RAISED_CLIMB = [24, 10, 6, 2];
const LOW_RAISED_CLIMB = [16, 4, 1];
/* eslint-enable @typescript-eslint/no-magic-numbers */

/** The three jumps that the momentum chooses from. */
interface JumpArcs {
  readonly lowTuck: readonly UnitFrame[];
  readonly highRaised: readonly UnitFrame[];
  readonly lowRaised: readonly UnitFrame[];
}

/** A jump up and down again; its first update may set the sideways speed. */
function jumpArc(
  pose: (typeof poses)['JumpKneesTucked'],
  climb: readonly number[],
  unitsPerSecond?: number,
): readonly UnitFrame[] {
  return hop(climb).map((shift, index) =>
    step(pose, { shift, ...(index === 0 && unitsPerSecond !== undefined && { unitsPerSecond }) }),
  );
}

/** The three jumps, optionally starting with a running speed in world units per second. */
function jumpArcs({ tucked, raised }: { tucked?: number; raised?: number } = {}): JumpArcs {
  return {
    lowTuck: jumpArc(poses.JumpKneesTucked, LOW_TUCKED_CLIMB, tucked),
    highRaised: jumpArc(poses.JumpTakeoff, HIGH_RAISED_CLIMB, raised),
    lowRaised: jumpArc(poses.JumpTakeoff, LOW_RAISED_CLIMB, raised),
  };
}

const standing = jumpArcs();
const running = jumpArcs({ tucked: 108, raised: 54 });

/** A standing jump keeps the current speed and alerts nearby enemies. */
export function* standingJump(player: PlayerUnit): UnitSequence {
  player.sound(jump, 'the player jumps');
  player.broadcast(UnitSignal.Jump);
  yield* fly(player, standing);
}

/** A running jump sets its own horizontal speed. */
export function* runningJump(player: PlayerUnit): UnitSequence {
  player.sound(jump, 'the player jumps');
  yield* fly(player, running);
}

function* fly(player: PlayerUnit, arcs: JumpArcs): UnitSequence {
  yield* player.presentFrames(selectJumpArc(player, arcs));
  player.sound(landing, 'the player lands');
  yield player.presentFrame(step(poses.JumpLanding, { milliseconds: 111 }));
  yield player.refresh();
}

/** Builds up the jump momentum, up to its cap, then picks the jump from it. */
export function selectJumpArc<Arc>(
  player: Pick<PlayerUnit, 'jumpMomentum' | 'game'>,
  jumps: Readonly<Record<keyof JumpArcs, Arc>>,
): Arc {
  const { momentumStep, momentumCap, longJumpMomentum } = player.game.rules.jump;

  player.jumpMomentum = Math.min(player.jumpMomentum + momentumStep, momentumCap);

  if (player.jumpMomentum < longJumpMomentum) {
    return jumps.lowTuck;
  }

  return player.jumpMomentum < momentumCap ? jumps.highRaised : jumps.lowRaised;
}

// Attacks

/** How most attacks end: he stands ready on the ground until the order changes, then hands back control. */
function* settle(player: PlayerUnit): UnitSequence {
  do {
    letGo(player);
    yield player.presentFrame(step(poses.FightingStance, { ground: true, stop: true }));
  } while (player.commandUnchanged());

  yield player.refresh();
}

/** Whoever he holds is free. */
function letGo(player: PlayerUnit): void {
  player.state.holdState = HoldState.Released;
}

/** Whether he is still asked for the attack he is playing, whichever way he has turned in it. */
function stillAsked(player: PlayerUnit): boolean {
  const { control, state } = player;
  const asked = control.lastSelection?.identity;
  const now = player.askedFor().identity;

  return sameIdentity(
    now,
    asked?.kind === 'order' && headingOpposesFacing(state.direction, state.facing)
      ? { ...asked, name: asked.turned }
      : asked,
  );
}

/** Resolve a held target again after each pause. It may have left during the move. */
function heldTarget(player: PlayerUnit): Unit | undefined {
  const { game, state } = player;

  if (state.target === undefined) {
    throw new RangeError('The player has no target');
  }

  if (state.target.role === undefined) {
    return undefined;
  }

  const target = game.play.unitOf(state.target);

  ok(target, 'A live target must belong to this street');

  return target;
}

/**
 * Whether the player's heading and facing disagree, which swaps the left and right of an attack he goes
 * on with: a heading to the left disagrees with facing right, a heading to the right with facing left.
 */
export function headingOpposesFacing(direction: number, facing: Facing): boolean {
  return direction === UnitDirection.Left ? facing === Facing.Right : facing === Facing.Left;
}

/** How far most attacks lunge at the target, in world units. */
const LUNGE_SHIFT = 4;
/** How far he leans back from a target that he has hold of. */
const RECOIL_SHIFT = 20;

/** A victim too heavy to lift: the strain costs the player health and he collapses. */
function* collapseUnderWeight(player: PlayerUnit): UnitSequence {
  yield player.presentFrame(step(poses.KnockdownFaceDown, { milliseconds: 222 }));
  player.loseStamina(1);
  player.sound(shove, 'the victim is too heavy to lift');
  yield player.presentFrame(step(poses.KnockdownFaceDown, { milliseconds: 222 }));
  yield player.presentFrame(step(poses.KnockdownFaceDown, { milliseconds: 222 }));
  yield player.presentFrame(step(poses.KnockdownFaceDown, { milliseconds: 222 }));
  yield player.presentFrame(step(poses.KnockbackStumbling));
  yield player.refresh();
}

/** Two short punches, of which the first can hit. */
export function* punchCombo(player: PlayerUnit): UnitSequence {
  player.sound(punch, 'the player punches');
  yield player.presentFrame(step(poses.ComboFirstPunch));
  player.strike(hits.punchCombo);
  yield player.presentFrame(step(poses.ComboFirstPunch, { milliseconds: 111 }));
  yield player.presentFrame(step(poses.FightingStance, { milliseconds: 111 }));
  yield player.presentFrame(step(poses.ComboSecondPunch, { milliseconds: 167 }));
  yield player.presentFrame(step(poses.FightingStance));
  yield* settle(player);
}

/**
 * An open hand across the face: the quickest thing he has. It costs the victim little and sends him
 * a step back, and it is over before most of them can answer.
 */
export function* slap(player: PlayerUnit): UnitSequence {
  player.sound(swingSound, 'slap swing');
  yield player.presentFrame(step(poses.SlapHandBack, { milliseconds: 56 }));
  yield player.presentFrame(step(poses.SlapAcross));

  if (player.strike(hits.slap)) {
    player.sound(slapHit, 'the slap lands');
  }

  yield player.presentFrame(step(poses.SlapAcross, { milliseconds: 111 }));
  yield* settle(player);
}

/**
 * Both palms on the victim's ears at once. He opens his arms wide first, which takes a moment, and
 * the clap stops the victim where he stands with his head ringing.
 */
export function* earClap(player: PlayerUnit): UnitSequence {
  yield player.presentFrame(step(poses.EarClapArmsWide, { milliseconds: 111 }));
  player.sound(swingSound, 'ear clap swing');
  yield player.presentFrame(step(poses.EarClapPalmsMeet));

  if (player.strike(hits.earClap)) {
    player.sound(earClapHit, 'the palms clap his ears');
  }

  yield player.presentFrame(step(poses.EarClapPalmsMeet, { milliseconds: 167 }));
  yield* settle(player);
}

/**
 * A fist from below to the jaw. He sinks first, which is slow enough to be answered, and the blow
 * lifts the victim off his feet and throws him back.
 */
export function* uppercut(player: PlayerUnit): UnitSequence {
  yield player.presentFrame(step(poses.UppercutCrouch, { milliseconds: 167, stop: true }));
  player.sound(swingSound, 'uppercut swing');
  yield player.presentFrame(step(poses.UppercutRise));

  if (player.strike(hits.uppercut)) {
    player.sound(uppercutHit, 'the uppercut lands');
  }

  yield player.presentFrame(step(poses.UppercutRise, { milliseconds: 167 }));
  yield* settle(player);
}

/**
 * Scuffs a foot along the street and sends the dirt into a face. It hurts nobody, reaches farther
 * than any blow he has, and leaves the victim rubbing his eyes while the player walks up.
 */
export function* dustKick(player: PlayerUnit): UnitSequence {
  yield player.presentFrame(step(poses.DustKickFootBack, { milliseconds: 111 }));
  player.sound(dustScuff, 'the foot scuffs the street');
  yield player.presentFrame(step(poses.DustKickScuff));
  player.strike(hits.dustKick);
  yield player.presentFrame(step(poses.DustKickScuff, { milliseconds: 167 }));
  yield* settle(player);
}

/** How far he draws back before the long punch. */
const REACH_SHIFT = 10;

/** Draws both fists back and lunges forward with them together. */
export function* twoHandedPunch(player: PlayerUnit): UnitSequence {
  player.nudge(-REACH_SHIFT);
  player.broadcast(UnitSignal.ThrowRelease);
  yield player.presentFrame(step(poses.TwoHandedPunchWindup, { milliseconds: 111 }));
  player.nudge(REACH_SHIFT);
  yield player.presentFrame(step(poses.TwoHandedPunchLunge, { milliseconds: 111 }));

  if (player.strike(hits.twoHandedPunch)) {
    player.sound(heavyPunch, 'the long punch lands');
    yield player.presentFrame(step(poses.TwoHandedPunchLunge, { milliseconds: 111 }));
  }

  yield* settle(player);
}

/** Takes hold of the target, leans back and butts it. */
export function* headbutt(player: PlayerUnit): UnitSequence {
  player.broadcast(UnitSignal.ThrowRelease);
  player.nudge(LUNGE_SHIFT);
  yield player.presentFrame(step(poses.GrabArmsExtended, { milliseconds: 111 }));

  if (player.strike(hits.headbutt)) {
    player.sound(grab, 'headbutt grab');
    yield player.presentFrame(step(poses.GrabArmsExtended, { milliseconds: 222 }));
    player.nudge(-RECOIL_SHIFT);
    yield player.presentFrame(step(poses.GrabLeanBack, { milliseconds: 167 }));
    player.nudge(RECOIL_SHIFT);
    player.game.camera.requestShake();
    player.sound(headbuttSound, 'the headbutt lands');

    // The score sustains the rumble for seconds. Release it with the pose, even on cancellation.
    try {
      yield player.presentFrame(step(poses.HeadbuttImpact, { milliseconds: 167 }));
    } finally {
      player.game.audio.stop(headbuttSound);
    }

    player.nudge(-LUNGE_SHIFT);
    yield player.presentFrame(step(poses.GrabLeanBack, { milliseconds: 167 }));
  } else {
    player.nudge(-LUNGE_SHIFT);
  }

  yield* settle(player);
}

/** A miss leaves the player reaching forward. A successful grab lets the target respond. */
export function* lowGrab(player: PlayerUnit): UnitSequence {
  player.broadcast(UnitSignal.ThrowRelease);
  yield player.presentFrame(step(poses.LowGrabHandsOpen));

  if (!player.strike(hits.lowGrab)) {
    yield player.presentFrame(step(poses.LowGrabHandsClosed, { milliseconds: 167 }));
    yield player.presentFrame(step(poses.LowGrabHandsOpen, { milliseconds: 167 }));
    yield player.refresh();

    return;
  }

  player.sound(grab, 'low grab');
  heldTarget(player)?.whenGrabbed(player);

  yield player.presentFrame(step(poses.LowGrabHandsClosed, { milliseconds: 167 }));

  do {
    yield player.presentFrame(step(poses.LowGrabHandsOpen, { milliseconds: 167 }));
  } while (player.commandUnchanged());

  letGo(player);
  yield player.refresh();
}

/** How far he steps under the target to lift it, forward to throw it, and back afterwards. */
const LIFT_SHIFT = 10;
const THROW_SHIFT = 20;
const AFTER_THROW_SHIFT = -14;

/** Holds the opponent overhead until release, then throws them. A heavy opponent makes him collapse. */
export function* overheadThrow(player: PlayerUnit): UnitSequence {
  player.setInterruption(Interruption.ByNothing);
  player.nudge(LUNGE_SHIFT);
  yield player.presentFrame(step(poses.GrabArmsExtended, { stop: true }));

  if (player.strike(hits.overheadThrow)) {
    yield player.presentFrame(step(poses.GrabArmsExtended, { milliseconds: 111 }));
    player.nudge(-RECOIL_SHIFT);
    yield player.presentFrame(step(poses.GrabLeanBack, { milliseconds: 111 }));
    player.sound(grab, 'overhead throw grab');
    player.nudge(LIFT_SHIFT);
    player.setInterruption(Interruption.ByAnything);

    if (heldTarget(player)?.definition.attributes.tooHeavyToLift) {
      yield* collapseUnderWeight(player);

      return;
    }

    yield* holdAndThrow(player);
  }

  yield* settle(player);
}

/** The target is heaved up and held for as long as the order stands, then thrown. */
function* holdAndThrow(player: PlayerUnit): UnitSequence {
  yield player.presentFrame(step(poses.OverheadLiftBentArms, { milliseconds: 167 }));
  yield player.presentFrame(step(poses.OverheadLiftStraightArms, { milliseconds: 167 }));

  for (;;) {
    player.sound(fightCloud, 'the player holds someone up');
    yield player.presentFrame(step(poses.OverheadLiftBentArms, { milliseconds: 111 }));

    if (!stillAsked(player)) {
      break;
    }

    yield player.presentFrame(step(poses.OverheadLiftStraightArms, { milliseconds: 111 }));

    if (!stillAsked(player)) {
      break;
    }
  }

  player.endFightCloudSound();
  player.sound(overheadToss, 'the player throws whom he held');
  letGo(player);
  player.nudge(THROW_SHIFT);
  yield player.presentFrame(step(poses.GrabArmsExtended, { milliseconds: 111 }));
  player.nudge(AFTER_THROW_SHIFT);
}

/** The flight of the kick; each of its frames can hit. */
const KICK_FLIGHT = [
  step(poses.JumpKickLegExtended, { shift: -9 }),
  step(poses.JumpKickLegExtended),
  step(poses.JumpKickLegExtended),
  step(poses.JumpKickLegExtended, { shift: -3 }),
] as const;

/** Leaps and kicks in flight. */
export function* jumpKick(player: PlayerUnit): UnitSequence {
  const { kickDrop } = player.game.rules.jump;

  player.sound(leap, 'the player jumps into a kick');
  player.broadcast(UnitSignal.ThrowRelease);
  yield player.presentFrame(step(poses.JumpTakeoff, { shift: 24, unitsPerSecond: 54 }));
  yield player.presentFrame(step(poses.JumpTakeoff, { shift: 10 }));
  yield player.presentFrame(step(poses.JumpTakeoff, { shift: 6 }));
  yield player.presentFrame(step(poses.JumpTakeoff, { shift: 4 }));

  // He flies lower while the kick can hit. The launch has lifted him far enough off the ground that
  // the drop never takes him past the end of the page.
  player.state.y += kickDrop;

  let landed = false;

  for (const frame of KICK_FLIGHT) {
    yield player.presentFrame(frame);

    if (player.strike(hits.jumpKick) && !landed) {
      landed = true;
      player.sound(kick, 'jump kick hit');
    }
  }

  player.state.y -= kickDrop;
  yield player.presentFrame(step(poses.JumpTakeoff, { shift: 8 }));
  yield player.presentFrame(step(poses.JumpTakeoff, { shift: -6 }));
  yield player.presentFrame(step(poses.JumpTakeoff, { shift: -10 }));
  yield player.presentFrame(step(poses.JumpTakeoff, { shift: -24 }));
  yield player.presentFrame(step(poses.JumpLanding, { milliseconds: 111 }));
  yield* settle(player);
}

/** Holds the target and drives the knee into it for as long as the order stands. */
export function* kneeDrive(player: PlayerUnit): UnitSequence {
  player.nudge(LUNGE_SHIFT);
  yield player.presentFrame(step(poses.GrabArmsExtended));

  if (!player.strike(hits.kneeDrive)) {
    player.nudge(-LUNGE_SHIFT);
    yield* settle(player);

    return;
  }

  player.sound(grab, 'knee drive grab');

  do {
    player.sound(kneeDriveSound, 'the player drives a knee into the opponent');
    yield player.presentFrame(step(poses.GrabArmsExtended, { milliseconds: 111 }));
    yield player.presentFrame(step(poses.KneeDriveArmsBent, { milliseconds: 111 }));
  } while (player.commandUnchanged());

  letGo(player);
  player.nudge(-LUNGE_SHIFT);
  yield player.presentFrame(step(poses.FightingStance));
  yield player.refresh();
}

/** How far forward he drops the target. */
const RAISED_DROP_SHIFT = 6;

/** Lifts the opponent overhead and slams them down. A heavy opponent makes him collapse. */
export function* piledriver(player: PlayerUnit): UnitSequence {
  yield player.presentFrame(step(poses.GrabArmsExtended));

  if (player.strike(hits.piledriver)) {
    player.sound(grab, 'piledriver grab');
    yield* player.playSteps([
      { frame: step(poses.GrabArmsExtended, { milliseconds: 111 }) },
      { frame: step(poses.GrabLeanBack, { milliseconds: 111 }), shiftBefore: 4 },
      { frame: step(poses.OverheadLiftStraightArms, { milliseconds: 222 }), shiftBefore: 8 },
      { frame: step(poses.JumpTakeoff, { milliseconds: 111 }), shiftBefore: 2 },
    ]);

    if (heldTarget(player)?.definition.attributes.tooHeavyToLift) {
      yield* collapseUnderWeight(player);

      return;
    }

    player.nudge(RAISED_DROP_SHIFT);
    player.sound(slam, 'piledriver slam');
    yield player.presentFrame(step(poses.SlamCrouch));
  }

  yield* settle(player);
}

/** How far the target is swung. */
const SWING_SHIFT = 18;

/**
 * Steps in from an edge far enough for the swing. Its steps and turns would otherwise run into the
 * edge, which moves the player alone and leaves the held opponent beside the hands. The opponent follows
 * this step (`followPartner`).
 */
function makeRoomToSwing(player: PlayerUnit): void {
  const { x, direction } = player.state;
  // Left of the street's start, x has wrapped to the far end of the world.
  const at = x > PLAYER_WRAPPED_LEFT_FROM ? x - WORLD_WIDTH : x;
  const room = Math.min(Math.max(at, STREET_LEFT_EDGE), PLAYER_RIGHT_EDGE - STREET_LEFT_EDGE) - at;

  player.nudge(direction === UnitDirection.Right ? room : -room);
}

/** Strikes once, then swings the target to and fro for as long as the order stands. */
export function* swingOpponent(player: PlayerUnit): UnitSequence {
  player.face('forward');
  yield player.presentFrame(step(poses.GrabArmsExtended));

  if (!player.strike(hits.swingOpponent)) {
    yield* settle(player);

    return;
  }

  player.sound(grab, 'swing opponent grab');
  makeRoomToSwing(player);
  yield* swing(player, { windUp: 222, swing: 222, recover: 222 });

  for (;;) {
    player.turnOnTheSpot('forward');
    yield player.presentFrame(step(poses.GrabLeanBack, { milliseconds: 111 }));

    if (!stillAsked(player)) {
      break;
    }

    yield* swing(player, { windUp: 56, swing: 167, recover: 111 });

    if (!stillAsked(player)) {
      break;
    }

    yield player.presentFrame(step(poses.GrabLeanBack));
  }

  letGo(player);
  yield player.presentFrame(step(poses.GrabLeanBack, { milliseconds: 111 }));
  yield player.presentFrame(step(poses.FightingStance, { milliseconds: 111 }));
  yield player.refresh();
}

/** One swing, each part held for the given milliseconds: wind up, swing, recover facing back. */
function* swing(
  player: PlayerUnit,
  duration: {
    readonly windUp: number;
    readonly swing: number;
    readonly recover: number;
  },
): UnitSequence {
  yield player.presentFrame(step(poses.GrabLeanBack, { milliseconds: duration.windUp }));
  player.nudge(SWING_SHIFT);
  player.sound(swingSound, 'opponent swing');
  yield player.presentFrame(step(poses.TurnBackToCamera, { milliseconds: duration.swing }));
  player.turnOnTheSpot('backward');
  player.nudge(-SWING_SHIFT);
  yield player.presentFrame(step(poses.GrabLeanBack, { milliseconds: duration.recover }));
}

/** How far the player rises on each of the 19 steps of a low blow. */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- heights, one per frame
const RISING_CLIMB = [16, 2, 1];
/** How far it carries him forward in its first two updates, and in each of the rest. */
const LAUNCH_SHIFT = 6;
const CLIMB_SHIFT = 5;
const RISING_STEPS = hop(RISING_CLIMB).map((height, update) => ({
  frame: step(poses.RisingLowBlowKneeBent, { shift: height }),
  shiftBefore: update < 2 ? LAUNCH_SHIFT : CLIMB_SHIFT,
}));

/** Jumps straight up and hits low on every step, then lands. */
export function* risingLowBlow(player: PlayerUnit): UnitSequence {
  yield player.presentFrame(step(poses.FightingStance, { milliseconds: 111, stop: true }));
  player.sound(swingSound, 'rising low blow swing');
  yield* player.playSteps(RISING_STEPS, hits.risingLowBlow);
  yield* settle(player);
}

/** How far the player steps back before turning into the kick. */
const SPIN_KICK_STEP_BACK = 42;

/** Steps back, turns and extends one leg for a spinning kick. */
export function* spinKick(player: PlayerUnit): UnitSequence {
  player.broadcast(UnitSignal.ThrowRelease);
  yield player.presentFrame(step(poses.SpinKickWindup, { milliseconds: 111 }));
  player.setInterruption(Interruption.ByNothing);
  player.nudge(-SPIN_KICK_STEP_BACK);
  yield player.presentFrame(step(poses.SpinKickKneeRaised, { milliseconds: 111 }));
  player.nudge(SPIN_KICK_STEP_BACK);
  player.setInterruption(Interruption.ByAnything);
  player.sound(swingSound, 'spin kick swing');
  yield player.presentFrame(step(poses.SpinKickTurn, { milliseconds: 111 }));
  yield player.presentFrame(step(poses.SpinKickLegExtended));

  if (player.strike(hits.spinKick)) {
    player.sound(kick, 'spin kick hit');
  }

  yield player.presentFrame(step(poses.SpinKickLegExtended, { milliseconds: 167 }));

  do {
    yield player.presentFrame(step(poses.FightingStance));
  } while (player.commandUnchanged());

  yield* settle(player);
}

/** Catches the target, leans back and turns through it with the knee. */
export function* turningKnee(player: PlayerUnit): UnitSequence {
  player.nudge(LUNGE_SHIFT);
  yield player.presentFrame(step(poses.GrabArmsExtended, { milliseconds: 111 }));

  if (player.strike(hits.turningKnee)) {
    player.sound(grab, 'turning knee grab');
    yield* player.playSteps([
      { frame: step(poses.GrabArmsExtended, { milliseconds: 167 }) },
      { frame: step(poses.GrabLeanBack, { milliseconds: 167 }), shiftBefore: -20 },
      { frame: step(poses.TurningKneeStrike, { milliseconds: 167 }), shiftBefore: 14 },
      { frame: step(poses.FightingStance, { milliseconds: 167 }), shiftBefore: 12 },
    ]);
  } else {
    player.nudge(-LUNGE_SHIFT);
  }

  yield* settle(player);
}

// Reactions

const DEATH_POSE_MS = 111;

/** Keep refreshing the grounded pose at its own cadence until the hold ends. */
function* stayDown(player: PlayerUnit, duration: number, milliseconds: number): UnitSequence {
  const cycles = player.countedPasses(
    Math.ceil(simulationSteps(duration) / simulationSteps(milliseconds)),
  );

  do {
    yield player.presentFrame(step(poses.KnockdownFaceDown, { milliseconds }));
  } while (cycles.another());
}

/** The last moment on the ground: he pushes himself up, unless the clock took his last tooth there. */
function* getUp(player: PlayerUnit): UnitSequence {
  yield player.presentFrame(step(poses.KnockdownFaceDown, { milliseconds: 111 }));
  const rise = player.isStaminaDepleted() ? poses.KnockdownFaceDown : poses.GettingUp;

  yield player.presentFrame(step(rise, { milliseconds: 111 }));
}

/** He lies on the ground for a while, then the life is over. */
function* lieDead(player: PlayerUnit): UnitSequence {
  yield* stayDown(player, player.game.rules.player.deathHoldMilliseconds, DEATH_POSE_MS);
  yield player.remove();
}

/** He falls back, hurt by whatever struck. He stands ready until the order changes, or goes down for good. */
function* fallFromBlow(player: PlayerUnit): UnitSequence {
  player.sound(playerHurt, 'a blow hurts the player');
  player.loseStamina(damageOfBlow(player));
  yield player.presentFrame(step(poses.KnockbackLeaning, { ground: true }));
  yield player.presentFrame(step(poses.KnockbackLeaning, { milliseconds: 111 }));

  if (player.isStaminaDepleted()) {
    yield* collapse(player);

    return;
  }

  do {
    yield player.presentFrame(step(poses.FightingStance));
  } while (player.commandUnchanged());

  yield player.refresh();
}

/** What the blow that struck him costs, in health. */
function damageOfBlow(player: PlayerUnit): number {
  const struckBy = player.state.blow.by;

  // Unit.receiveHit records the blow before the pending reaction runs.
  if (struckBy === undefined) {
    throw new RangeError('The player has not been struck by a hit');
  }

  return struckBy.damage;
}

/** He falls and stays down. */
function* death(player: PlayerUnit): UnitSequence {
  player.endFightCloudSound();
  player.setInterruption(Interruption.ByNothing);
  yield player.presentFrame(step(poses.KnockbackLeaning, { milliseconds: 111, ground: true }));
  yield* collapse(player);
}

/** The end of a fatal fall, from leaning back to lying still. */
function* collapse(player: PlayerUnit): UnitSequence {
  yield player.presentFrame(step(poses.KnockbackStumbling, { milliseconds: 111 }));
  player.sound(playerDown, 'the player goes down');
  yield* lieDead(player);
}

/** A blow knocks him down without spinning him. */
function* knockedDown(player: PlayerUnit): UnitSequence {
  player.endFightCloudSound();
  player.setInterruption(Interruption.ByNothing);
  player.alignPartnerAnchor(poses.KnockbackLeaning);
  yield* fallFromBlow(player);
}

/**
 * The kick he has out in the picture he shows, with a leg for something that flies at him to meet:
 * the spinning kick or the flying one. None while his leg is anywhere else.
 */
export function kickHeldOut(player: UnitState): Hit | undefined {
  const { shownPose } = player;

  if (shownPose === poses.SpinKickLegExtended || shownPose === poses.SpinKickTurn) {
    return hits.spinKick;
  }

  return shownPose === poses.JumpKickLegExtended ? hits.jumpKick : undefined;
}

/** Whether the cat is on his face in the picture he shows. */
export function hasCatOnFace({ shownPose }: UnitState): boolean {
  return (
    shownPose === poses.CatOnFaceFirst ||
    shownPose === poses.CatOnFaceSecond ||
    shownPose === poses.CatOnFaceThird ||
    shownPose === poses.CatOnFaceFourth
  );
}

/** Whether he just stands there, fists up, in this pose. */
export function isStandingReady(shown: Pose | undefined): boolean {
  return shown === poses.FightingStance;
}

/** Whether he holds somebody over his head in this pose. */
export function isLiftingSomebody(shown: Pose | undefined): boolean {
  return shown === poses.OverheadLiftBentArms || shown === poses.OverheadLiftStraightArms;
}

/** Whether he lies on his face in this pose. */
export function isFaceDown(shown: Pose | undefined): boolean {
  return shown === poses.KnockdownFaceDown;
}

/** Whether a blow has him reeling or on the ground in this pose. */
export function isKnockedAbout(shown: Pose | undefined): boolean {
  return (
    shown === poses.KnockbackLeaning || shown === poses.KnockbackStumbling || isFaceDown(shown)
  );
}

/** Whether his foot is out scuffing the street in this pose. */
export function isScuffing(shown: Pose | undefined): boolean {
  return shown === poses.DustKickScuff;
}

/** The cat's paws go round this many times while it clings: about three seconds in all. */
export const CAT_CLING_RAKES = 7;

/** One drawing of the cat's paws lasts this long. */
const RAKE_POSE_MS = 111;

/**
 * The cat has him by the face. He staggers about blind while it rakes him and screeches, and no
 * button gets it off: it lets go when it has had enough. What it costs him, it costs at once.
 */
function* catOnFace(player: PlayerUnit): UnitSequence {
  const rake = [
    poses.CatOnFaceFirst,
    poses.CatOnFaceSecond,
    poses.CatOnFaceThird,
    poses.CatOnFaceFourth,
  ];

  player.endFightCloudSound();
  player.setInterruption(Interruption.ByNothing);
  player.loseStamina(damageOfBlow(player));

  for (let rakes = 0; rakes < CAT_CLING_RAKES; rakes++) {
    player.sound(catScreech, 'the cat on his face screeches');

    for (const drawing of rake) {
      yield player.presentFrame(step(drawing, { milliseconds: RAKE_POSE_MS, ground: true }));
    }
  }

  if (player.isStaminaDepleted()) {
    yield* collapse(player);

    return;
  }

  do {
    yield player.presentFrame(step(poses.FightingStance));
  } while (player.commandUnchanged());

  yield player.refresh();
}

const KNOCKDOWN_POSE_MS = 222;

/** The fall of a heavy blow: the height gained (negative is a drop) in each update of the arc. */
/* eslint-disable @typescript-eslint/no-magic-numbers -- heights, one per frame */
const BACK_RISE = [16, 8, 5] as const;
const SEATED_ARC = [3, 1, 0, -1, -3, -5, -8, -16] as const;
/* eslint-enable @typescript-eslint/no-magic-numbers */

/** A heavy blow throws the player along an arc; the fall is fatal without stamina. */
function* heavyKnockdown(player: PlayerUnit): UnitSequence {
  player.setInterruption(Interruption.ByNothing);
  player.face('attacker-direction');
  player.loseStamina(player.game.rules.player.knockdownStamina);
  yield player.presentFrame(step(poses.KnockbackLeaning, { ground: true, unitsPerSecond: 81 }));
  yield* player.presentFrames(BACK_RISE.map((shift) => step(poses.KnockbackLeaning, { shift })));
  yield* player.presentFrames(
    SEATED_ARC.map((shift, index) =>
      step(poses.KnockbackStumbling, {
        shift,
        ...(index === SEATED_ARC.length - 1 ? { stop: true } : {}),
      }),
    ),
  );

  if (player.isStaminaDepleted()) {
    player.sound(playerDown, 'the player goes down');
    yield* lieDead(player);

    return;
  }

  player.sound(slam, 'hard fall slam');
  yield* stayDown(
    player,
    player.game.rules.player.lieDownMilliseconds - KNOCKDOWN_POSE_MS,
    KNOCKDOWN_POSE_MS,
  );
  yield* getUp(player);
  yield player.refresh();
}

/** He slides to a stop on the ground; with no stamina left the fall is fatal. */
function* slidingKnockdown(player: PlayerUnit): UnitSequence {
  player.setInterruption(Interruption.ByNothing);
  player.face('attacker');
  yield player.presentFrame(step(poses.KnockdownFaceDown, { ground: true, unitsPerSecond: 216 }));
  yield player.presentFrame(step(poses.KnockdownFaceDown, { unitsPerSecond: 162 }));
  yield player.presentFrame(step(poses.KnockdownFaceDown, { unitsPerSecond: 108 }));
  yield player.presentFrame(step(poses.KnockdownFaceDown, { unitsPerSecond: 54 }));
  yield player.presentFrame(step(poses.KnockdownFaceDown, { stop: true }));
  player.loseStamina(player.game.rules.player.knockdownStamina);

  if (player.isStaminaDepleted()) {
    player.sound(playerDown, 'the player goes down');
    yield* lieDead(player);

    return;
  }

  player.sound(slam, 'hard fall slam');
  yield player.presentFrame(step(poses.KnockdownFaceDown, { milliseconds: 222 }));
  yield player.presentFrame(step(poses.KnockdownFaceDown, { milliseconds: 222 }));
  yield player.presentFrame(step(poses.KnockdownFaceDown, { milliseconds: 222 }));
  yield* getUp(player);
  yield player.presentFrame(step(poses.KnockbackStumbling, { milliseconds: 111 }));
  yield player.refresh();
}

/** He is spun round three times by a blow, slower and slower, then falls. */
function* spinningHit(player: PlayerUnit): UnitSequence {
  player.endFightCloudSound();
  player.setInterruption(Interruption.ByNothing);
  player.face('backward');
  player.alignPartnerAnchor(poses.FightingStance);
  yield player.presentFrame(step(poses.FightingStance, { ground: true }));
  yield player.presentFrame(step(poses.TurnBackToCamera));
  player.sound(playerSpin, 'the black belt spins the player round');
  yield* spinRound(player, { front: 56, back: 56 });
  yield* spinRound(player, { front: 56, back: 111 });
  yield* spinRound(player, { front: 111, back: 167 });
  yield* fallFromBlow(player);
}

/** One turn of the spin, each side shown for the given milliseconds. */
function* spinRound(
  player: PlayerUnit,
  duration: { readonly front: number; readonly back: number },
): UnitSequence {
  player.face('forward');
  yield player.presentFrame(step(poses.FightingStance, { milliseconds: duration.front }));
  player.face('backward');
  yield player.presentFrame(step(poses.FightingStance, { milliseconds: duration.back }));
  yield player.presentFrame(step(poses.TurnBackToCamera, { milliseconds: duration.back }));
}
