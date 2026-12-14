import type { Facing } from '../game-rules.js';
import type { ActorSequence } from './actor.js';

/**
 * These identify game events, never a position in an action table.
 *
 * Decision (kept): the numbers are the original's event ids (ids 1 to 6, 8 and 9 are unused here). Every consumer matches by identity (`case Impact.Lift`, `hit(Impact.Light, ...)`);
 * nothing orders, indexes or does arithmetic on them, so names would work as well. They stay numeric
 * because both enums are exported from `src/index.ts` for authors of enemies, and a changed value
 * would silently change which reaction a game-supplied hit table selects. New events take the next
 * free number.
 */
export const Impact = {
  Knockdown: 7,
  Linked: 12,
  Airborne: 13,
  Lift: 14,
  Combination: 15,
  Light: 16,
  Stagger: 17,
  Knockback: 18,
  Forward: 19,
  Upper: 20,
  HeldStrike: 21,
  Low: 22,
  Guard: 23,
  Transform: 24,
} as const;
export type Impact = (typeof Impact)[keyof typeof Impact];
/**
 * Signals actors send each other (not hits). Decision (kept) on the same terms as `Impact`: matched
 * by identity only, numeric because they are part of the exported surface.
 */
export const ActorSignal = {
  Jump: 10,
  Blast: 11,
  ThrowRelease: 25,
} as const;
export type ActorSignal = (typeof ActorSignal)[keyof typeof ActorSignal];
export enum SpawnBehavior {
  Default = 'default',
  Patrol = 'patrol',
  FastApproach = 'fast-approach',
  MarginApproach = 'margin-approach',
  SlowApproach = 'slow-approach',
  RepeatedApproach = 'repeated-approach',
  UpperImpact = 'upper-impact',
  LowerImpact = 'lower-impact',
  CrossingImpact = 'crossing-impact',
  SecondaryImpact = 'secondary-impact',
  LinkedAttack = 'linked-attack',
  NiceDogBubble = 'nice-dog-bubble',
  ExclamationBubble = 'exclamation-bubble',
  Collectable = 'collectable',
  Bomb = 'bomb',
}
export interface ActorBehavior {
  readonly name: string;
  readonly create: () => ActorSequence;
}
interface ActorActionBehavior extends ActorBehavior {
  readonly acceptsRequest: boolean;
}

export type ActionIdentity =
  | { readonly kind: 'input'; readonly buttons: number }
  | { readonly kind: 'intent'; readonly name: string };
export interface ActionPolicy {
  readonly acceptsRequest?: boolean;
  readonly facingOnRefresh?: Facing;
  /** The karate follow-up is allowed unless the linked action specifically blocks it. */
  readonly allowsLinkedFollowup?: boolean;
}
export interface ActionSelection extends ActionPolicy {
  readonly allowsLinkedFollowup: boolean;
  readonly behavior: ActorActionBehavior;
  readonly identity: ActionIdentity;
}
export type RequestPolicy = 'none' | 'interrupt' | 'forced';
export interface ActorControl {
  defaultSelection: ActionSelection | null;
  lastSelection: ActionSelection | null;
  desiredSelection: ActionSelection | null;
  pending: {
    readonly selection: ActionSelection;
    readonly policy: Exclude<RequestPolicy, 'none'>;
  } | null;
  immediate: boolean;
  requestPolicy: RequestPolicy;
  death: 'none' | 'queued' | 'immediate' | 'guarded';
  resumeSelection: ActionSelection | null;
  linkedIdentity: ActionIdentity | null;
}
export function createActorControl(): ActorControl {
  return {
    defaultSelection: null,
    lastSelection: null,
    desiredSelection: null,
    pending: null,
    immediate: false,
    requestPolicy: 'none',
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
    ? left.buttons === right.buttons
    : left.kind === 'intent' && right.kind === 'intent' && left.name === right.name;
}
