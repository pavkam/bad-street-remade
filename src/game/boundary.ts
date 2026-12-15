/*
 * An observer for tests and tools. The game never reads a boundary or branches on one: the
 * controller announces each point to `onBoundary` of its environment, and a test or a replay tool
 * uses it to press keys, stop at a frame or take a picture at that point. Nothing in a game
 * session depends on it, and a game without an observer behaves the same.
 */

/** The points of the game's loop an environment can observe. */
export const GameBoundary = {
  FrameBefore: 'frame.before',
  FrameAfter: 'frame.after',
  MenuEnter: 'menu.enter',
  MenuReady: 'menu.ready',
  StageSetup: 'stage.setup',
  StageEnter: 'stage.enter',
  StageFrameAfter: 'stage.frame.after',
  HighScoreKey: 'high-score.key',
} as const;
export type GameBoundary = (typeof GameBoundary)[keyof typeof GameBoundary];
