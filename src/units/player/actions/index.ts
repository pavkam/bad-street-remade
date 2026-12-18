/**
 * What the player can be asked to do, one file each. A street names the attacks he has on it
 * (`StreetAttacks` in streets/engine/index.ts); the way he moves is the same on all of them.
 */
export { Action, type ActionClass } from './action.js';
export { Attack } from './attack.js';
export { Idle } from './idle.js';
export { Crouch } from './crouch.js';
export { Walk } from './walk.js';
export { StandingJump } from './standing-jump.js';
export { RunningJump } from './running-jump.js';
export { Land } from './land.js';
export { ForwardThrow } from './forward-throw.js';
export { Sweep } from './sweep.js';
export { CombinationStrike } from './combination-strike.js';
export { ForwardStrike } from './forward-strike.js';
export { RepeatedStrike } from './repeated-strike.js';
export { LiftStrike } from './lift-strike.js';
export { RisingStrike } from './rising-strike.js';
export { TurningStrike } from './turning-strike.js';
export { HeldLinkedStrike } from './held-linked-strike.js';
export { ExtendedStrike } from './extended-strike.js';
export { JumpKick } from './jump-kick.js';
export { RaisedStrike } from './raised-strike.js';
