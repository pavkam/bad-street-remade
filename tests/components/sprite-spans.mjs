/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/rendering/sprites/spans.js';
export const decodeClippedSpriteSpans = (game, ...args) =>
  game.spriteRenderer.paintSprite(args[0][args[1].frame], args[1], args[2]);
