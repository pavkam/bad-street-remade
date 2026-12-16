/**
 * Watch the tile rectangles a game marks for redraw: each one reaches the renderer's `invalidate`
 * before it joins the invalidation union, so the watch wraps that.
 */
export function watchInvalidations(game, onRectangle) {
  const { renderer } = game;
  const invalidate = renderer.invalidate.bind(renderer);

  renderer.invalidate = (rectangle) => {
    onRectangle(rectangle);
    invalidate(rectangle);
  };
}
