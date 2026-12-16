import { EntityKind } from '../../entities/kinds.js';
import { ActorSize } from '../../entities/street-room.js';
import { ENTER_AT_OWNER } from '../../entities/entry.js';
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
  name: EntityKind.SpeechBubble,
  size: ActorSize.Bubble,
  poses: speechBubbleSheet,
  enters: { start: { health: 3, entry: ENTER_AT_OWNER, timeoutSeconds: 0.96 } },
  hits,
  companions: [
    companion({
      name: EntityKind.FlyingHeart,
      size: ActorSize.Prop,
      poses: flyingHeartSheet,
      health: 3,
      actor: () => FlyingHeartActor,
    }),
    companion({
      name: EntityKind.InvisibleProjectile,
      size: ActorSize.Prop,
      poses: invisibleProjectileSheet,
      health: 3,
      actor: () => InvisibleProjectileActor,
    }),
    companion({
      name: EntityKind.Bomb,
      size: ActorSize.Prop,
      poses: bombSheet,
      health: 3,
      actor: () => BombActor,
    }),
  ],
  actor: () => SpeechBubbleActor,
});
