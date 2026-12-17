/**
 * The core game mechanics that several parts share: lives and health, the jump's momentum and the
 * game's speed. Every other tunable value stands as a named constant in the file that uses it (the
 * HUD's flash times in hud/hud.ts, the clear delay in player-state.ts, the demo's gestures in
 * lobby/demo.ts), and what decides an enemy's choices stands with the enemy in its own file.
 *
 * Times are in frames, unless a name says seconds: every actor takes one step in a frame, and every counter
 * goes down by one in it. Distances are world units (the world is 512 wide; a scene column is two), and
 * speeds world units per frame, whatever resolution the pictures are drawn at. Every value here is the
 * original game's; tests/parameters.test.mjs pins them, and the ones that moved out.
 */
const parameters = {
  player: {
    /** The most lives a player can hold. A bonus life is not awarded beyond it. */
    maxLives: 5,
    /** A new game gives both players this many lives. */
    startingLives: 5,
    /** The player's health at the start of a life and after collecting a heart. */
    maxHealth: 10,
  },

  jump: {
    /**
     * The player's jump momentum builds by a step at each jump and saturates here; a jump that
     * leaves it below the cap takes the higher arc, and at the cap the lower raised one. The cap is
     * a game number that happens to be a byte's maximum: 250, 254, 256 and 260 each change which arc
     * some starting momentum takes, so it is not a free choice.
     */
    momentumCap: 255,
    /** What each jump's momentum increase adds, before it saturates at the cap. */
    momentumStep: 65,
    /** From this momentum on a jump takes the longer arc. */
    longJumpMomentum: 195,
    /** Rows the player drops from the height of the launch while a jump kick can hit. */
    kickDrop: 32,
    /** The momentum falls by this each update (the fast-momentum streets decay it faster). */
    momentumDecay: { normal: 2, fast: 3 },
  },

  clock: {
    /** The speed of the game. A second on the stage clock is a frame shorter (`FRAMES_PER_CLOCK_SECOND` in streets/stage-clock.ts). */
    framesPerSecond: 18,
    /** Late frames are caught up, but this far behind (a paused tab) the game goes on from where it is. */
    maxFramesBehind: 9,
  },
};

type ReadonlyParameters<T> = {
  readonly [Key in keyof T]: T[Key] extends readonly number[]
    ? readonly number[]
    : ReadonlyParameters<T[Key]>;
};

/** The game's tunable values: readonly, one object per subject (see `parameters` above for each). */
export const GameParameters: ReadonlyParameters<typeof parameters> = parameters;
