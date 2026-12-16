import { ActorKind } from '../kinds.js';
import { ActorSize } from '../../playfield/actor-size.js';
import { ENTER_AT_OWNER } from '../entry.js';
import { companion, enemy } from '../enemy.js';
import { BombActor } from './bomb-actor.js';
import { FlyingHeartActor } from './flying-heart-actor.js';
import { hits } from './hits.js';
import { InvisibleProjectileActor } from './invisible-projectile-actor.js';
import {
  bombSheet,
  flyingHeartSheet,
  invisibleProjectileSheet,
  speechBubbleSheet,
} from './poses.js';
import { SpeechBubbleActor } from './speech-bubble-actor.js';

/** What the actors say and throw: the speech bubble, the heart, the projectile nobody sees, the bomb. */
export const props = enemy({
  name: ActorKind.SpeechBubble,
  size: ActorSize.Bubble,
  poses: speechBubbleSheet,
  enters: { start: { health: 3, entry: ENTER_AT_OWNER, timeoutFrames: 48 } },
  hits,
  companions: [
    companion({
      name: ActorKind.FlyingHeart,
      size: ActorSize.Prop,
      poses: flyingHeartSheet,
      health: 3,
      actor: () => FlyingHeartActor,
    }),
    companion({
      name: ActorKind.InvisibleProjectile,
      size: ActorSize.Prop,
      poses: invisibleProjectileSheet,
      health: 3,
      actor: () => InvisibleProjectileActor,
    }),
    companion({
      name: ActorKind.Bomb,
      size: ActorSize.Prop,
      poses: bombSheet,
      health: 3,
      actor: () => BombActor,
    }),
  ],
  actor: () => SpeechBubbleActor,
});
