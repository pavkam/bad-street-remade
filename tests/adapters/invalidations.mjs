/**
 * Watch the tile rectangles a game marks for redraw: each one reaches the renderer's
 * `setCurrentRectangle` before it joins the pending bounds, so the watch wraps that.
 */
export function watchInvalidations(game, onRectangle) {
  const { renderer } = game;
  const setCurrentRectangle = renderer.setCurrentRectangle.bind(renderer);

  renderer.setCurrentRectangle = (rectangle) => {
    onRectangle(rectangle);
    setCurrentRectangle(rectangle);
  };
}
