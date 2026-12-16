// Test adapter: the street's room seen in sizes and places. A holder is { size, place } where the size is
// one of ordinary, tall, wide, bubble, field, prop, player and the place (0 or 1) is set for ordinary and
// tall holders only. The adapter plays these through the artwork variants the game has now.
import { GameComponents } from '../../dist/game/components.js';
import { ArtworkVariant, placeVariant } from '../../dist/game/entities/artwork-rules.js';
import { EntityKind } from '../../dist/game/entities/kinds.js';

const ROLES = {
  ordinary: EntityKind.Mafioso,
  tall: EntityKind.BasketBaller,
  wide: EntityKind.Gorilla,
  bubble: EntityKind.SpeechBubble,
  field: EntityKind.Motorcyclist,
  prop: EntityKind.Bomb,
  player: EntityKind.Player,
};

/** The variant that stands for a size, in the place asked for first. */
export function variantFor({ size, prefer = 0 }) {
  switch (size) {
    case 'ordinary':
      return prefer === 0 ? ArtworkVariant.LowerLeft : ArtworkVariant.LowerRight;
    case 'tall':
      return prefer === 0 ? ArtworkVariant.TallLeft : ArtworkVariant.TallRight;
    case 'wide':
    case 'bubble':
      return ArtworkVariant.UpperBand;
    case 'field':
      return ArtworkVariant.FullField;
    case 'prop':
      return ArtworkVariant.Prop;
    default:
      return ArtworkVariant.Player;
  }
}

/** The holder an artwork and role make, or undefined for a free slot. */
export function describe({ artwork, role }) {
  switch (artwork) {
    case undefined:
      return undefined;
    case ArtworkVariant.LowerLeft:
      return { size: 'ordinary', place: 0 };
    case ArtworkVariant.LowerRight:
      return { size: 'ordinary', place: 1 };
    case ArtworkVariant.TallLeft:
      return { size: 'tall', place: 0 };
    case ArtworkVariant.TallRight:
      return { size: 'tall', place: 1 };
    case ArtworkVariant.UpperBand:
      return { size: role === EntityKind.SpeechBubble ? 'bubble' : 'wide' };
    case ArtworkVariant.FullField:
      return { size: 'field' };
    case ArtworkVariant.Prop:
      return { size: 'prop' };
    default:
      return { size: 'player' };
  }
}

export function newRoom() {
  const game = new GameComponents(() => 0);

  game.entityAssets.resetEntityPool();

  return game;
}

/** Puts the holders in the five slots (undefined for a free slot). */
export function occupy(game, holders) {
  for (const [slot, holder] of holders.entries()) {
    const entity = game.entities.items[slot];

    entity.artwork =
      holder === undefined ? undefined : variantFor({ ...holder, prefer: holder.place });
    entity.role = holder === undefined ? undefined : ROLES[holder.size];
  }
}

/** The holders now in the five slots. */
export function holdersOf(game) {
  return game.entities.items.map(describe);
}

/**
 * Asks for room: the speech bubble gives way, then the game places the request. The answer is the
 * holder it would be, undefined when it is denied, whether a denied spawn waits, and the slots in the way.
 * A slot given as `replacing` is not in the way of its own new artwork.
 */
export function askForRoom(game, request, replacing) {
  const entity = replacing === undefined ? undefined : game.entities.items[replacing];
  const answer = game.entityAssets.selectAvailableAssetVariant(variantFor(request), entity);
  const held = game.entities.items.filter((holder) => holder !== entity);
  const { blockers } = placeVariant(variantFor(request), held);

  return {
    placed: answer.available
      ? describe({ artwork: answer.variant, role: ROLES[request.size] })
      : undefined,
    waits: answer.retryLater,
    blockers: blockers.map((holder) => holder.slot).sort(),
  };
}

/** Settles a placed request into the slot (a spawn or a swap), the way the game does. */
export function settle(game, slot, request, placed) {
  const entity = game.entities.items[slot];

  entity.artwork = variantFor({ size: placed.size, prefer: placed.place });
  entity.role = ROLES[request.size];
}
