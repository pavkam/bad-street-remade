import { EntityKind } from '../game/entities/kinds.js';
import { actorPoses } from './actor-poses.js';

/** Local image IDs within each actor's original frame range; these are content, not offsets. */
export const SpeechBubbleImage = actorPoses[EntityKind.SpeechBubble].frames;
export const GorillaAttackImage = actorPoses[EntityKind.GorillaAttack].frames;
export const MafiosoBladeImage = actorPoses[EntityKind.MafiosoBlade].frames;
export const BombImage = actorPoses[EntityKind.Bomb].frames;
