import { PLAYER_HITS } from './player/hits.js';
import { MAFIOSO_HITS } from './mafioso/hits.js';
import { GORILLA_HITS } from './gorilla/hits.js';
import { PROPS_HITS } from './props/hits.js';
import { KARATE_HITS } from './karate/hits.js';
import { BASKET_BALLER_HITS } from './basket-baller/hits.js';
import { BULLDOG_HITS } from './bulldog/hits.js';
import { FATTY_HITS } from './fatty/hits.js';
import { MOTORCYCLIST_HITS } from './motorcyclist/hits.js';
import {
  type HitDefinition,
  InteractionId,
  interactionTable,
  UNREFERENCED_HIT,
} from './interactions.js';

/** Every hit in the game, by id, from the families that deliver them; the compiler checks coverage. */
const HITS: Readonly<Record<InteractionId, HitDefinition>> = {
  ...PLAYER_HITS,
  ...MAFIOSO_HITS,
  ...GORILLA_HITS,
  ...PROPS_HITS,
  ...KARATE_HITS,
  ...BASKET_BALLER_HITS,
  ...BULLDOG_HITS,
  ...FATTY_HITS,
  ...MOTORCYCLIST_HITS,
  [InteractionId.Unreferenced]: UNREFERENCED_HIT,
};

/** The hits in index order with their reach as the bytes the geometry code reads. */
export const INTERACTION_TABLE = interactionTable(HITS);
