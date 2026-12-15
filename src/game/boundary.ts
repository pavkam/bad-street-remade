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
