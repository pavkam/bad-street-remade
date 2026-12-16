import type { ButtonSet } from '../input/control-button.js';
import type { Facing } from '../entities/motion-rules.js';
import type { ActorSequence } from './actor.js';

/**
 * What a strike does to the one it hits: the reaction a hit asks of its target. A family may bring
 * impacts of its own by name; every consumer matches by identity (`case Impact.Lift`).
 */
export const Impact = {
  Knockdown: 'knockdown',
  Linked: 'linked',
  Airborne: 'airborne',
  Lift: 'lift',
  Combination: 'combination',
  Light: 'light',
  Stagger: 'stagger',
  Knockback: 'knockback',
  Forward: 'forward',
  Upper: 'upper',
  HeldStrike: 'held-strike',
  Low: 'low',
  Transform: 'transform',
} as const;
export type Impact = string;
/** Signals actors send each other (not hits), matched by identity. */
export const ActorSignal = {
  Jump: 'jump',
  Blast: 'blast',
  ThrowRelease: 'throw-release',
} as const;
export type ActorSignal = string;
export const SpawnBehavior = {
  Default: 'default',
  Patrol: 'patrol',
  FastApproach: 'fast-approach',
  MarginApproach: 'margin-approach',
  SlowApproach: 'slow-approach',
  RepeatedApproach: 'repeated-approach',
  UpperImpact: 'upper-impact',
  LowerImpact: 'lower-impact',
  CrossingImpact: 'crossing-impact',
  SecondaryImpact: 'secondary-impact',
  LinkedAttack: 'linked-attack',
  NiceDogBubble: 'nice-dog-bubble',
  ExclamationBubble: 'exclamation-bubble',
  Collectable: 'collectable',
  Bomb: 'bomb',
} as const;
/** A way of entering: one of these, or a name a family brings and its own actor class reads. */
export type SpawnBehavior = string;
export interface ActorBehavior {
  readonly create: () => ActorSequence;
}

export type ActionIdentity =
  | { readonly kind: 'input'; readonly buttons: ButtonSet }
  | { readonly kind: 'intent'; readonly name: string };
export interface ActionPolicy {
  /** What may interrupt the action once it starts; anything unless the selection says otherwise. */
  readonly interruption?: Interruption;
  readonly facingOnRefresh?: Facing;
  /** The karate follow-up is allowed unless the linked action specifically blocks it. */
  readonly allowsLinkedFollowup?: boolean;
}
export interface ActionSelection extends ActionPolicy {
  readonly interruption: Interruption;
  readonly allowsLinkedFollowup: boolean;
  readonly behavior: ActorBehavior;
  readonly identity: ActionIdentity;
}
export type RequestPolicy = 'none' | 'interrupt' | 'forced';
/** What an actor starts next, and whether that is now (this update) or when its action ends. */
export interface NextAction {
  readonly selection: ActionSelection;
  readonly now: boolean;
}

export interface ActorControl {
  defaultSelection: ActionSelection | null;
  lastSelection: ActionSelection | null;
  /** What starts next, in this update or when the action ends; none: the default selection, when it ends. */
  next: NextAction | null;
  /** A request waits here, apart from `next`, because it outlives it: an ignored request stays while `next` goes back to the default every update. */
  pending: {
    /** What the request asks for; none when the actor does not react to it. */
    readonly selection: ActionSelection | undefined;
    readonly policy: Exclude<RequestPolicy, 'none'>;
  } | null;
  /**
   * Whether a request that may interrupt was pending this update, taken or not. RULE (traced on #930:
   * 58 starts over every tape): a signal the actor does not react to stays pending, and the next start
   * it makes while it may be interrupted still sets the running action aside (see beginAction), as if
   * the signal had been taken.
   */
  interruptRequested: boolean;
  /** The death response: none chosen, chosen for when nothing may interrupt, chosen and started or starting. */
  death: 'none' | 'queued' | 'immediate';
  resumeSelection: ActionSelection | null;
  linkedIdentity: ActionIdentity | null;
}
export function createActorControl(): ActorControl {
  return {
    defaultSelection: null,
    lastSelection: null,
    next: null,
    pending: null,
    interruptRequested: false,
    death: 'none',
    resumeSelection: null,
    linkedIdentity: null,
  };
}

export function sameIdentity(
  left: ActionIdentity | null | undefined,
  right: ActionIdentity | null | undefined,
): boolean {
  if (left?.kind !== right?.kind || !left || !right) {
    return left === right;
  }

  return left.kind === 'input' && right.kind === 'input'
    ? left.buttons.equals(right.buttons)
    : left.kind === 'intent' && right.kind === 'intent' && left.name === right.name;
}

/**
 * What may interrupt the running action, from the most to the least. The order matters: a hit
 * reaches an action that anything may interrupt and one that only hits may; a death waits for
 * an action that nothing may interrupt.
 */
export enum Interruption {
  ByAnything = 0,
  ByHitsOnly = 1,
  ByNothing = 2,
}

/**
 * Where the attack that holds a linked actor stands. Every writer stores one of these four (the
 * original kept them as the bytes 0, 1, 254 and 255 and compared them by order).
 */
export const LinkedState = {
  /**
   * The attacker has let go of its target. RULE (play reaches both, traced on #930: 40 against 8 tests
   * of a transformed victim over every tape): a transformed victim of a released attacker leaves its
   * fight cloud as it is; one whose attacker has gone on to a new action (Idle) first restores its artwork.
   */
  Released: 'released',
  /** Nothing in progress: the attacker started its next action. */
  Idle: 'idle',
  /** An attack has begun and no target has been chosen. */
  Active: 'active',
  /** The attack has chosen its target. */
  Selected: 'selected',
} as const;

export type LinkedState = (typeof LinkedState)[keyof typeof LinkedState];

/** An attack is under way: it has begun, and has not yet let go. */
export function isLinkedAttackInProgress(state: LinkedState): boolean {
  return state === LinkedState.Active || state === LinkedState.Selected;
}

/** The attack has not yet chosen a target, so the held actor may already recover. */
export function canRecoverFromLinkedAttack(state: LinkedState): boolean {
  return state !== LinkedState.Selected;
}

/** The attacker has gone on to something else (or is acting), not let go and not holding. */
export function hasLinkedAttackerMovedOn(state: LinkedState): boolean {
  return state === LinkedState.Idle || state === LinkedState.Active;
}

/** The attacker has gone idle: it started a selection of its own. */
export function isLinkedAttackerIdle(state: LinkedState): boolean {
  return state === LinkedState.Idle;
}

/** The attack has ended or never began. */
export function isLinkedAttackOver(state: LinkedState): boolean {
  return state === LinkedState.Released || state === LinkedState.Idle;
}
