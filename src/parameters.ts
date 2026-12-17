/**
 * The core game mechanics that several parts share: lives and health, what a blow costs and
 * scores, the jump's momentum and the game's speed. The units read theirs as their `rules` (`UnitRules` in units/index.ts). Every other
 * tunable value stands as a named constant in the file that uses it (the HUD's flash times in
 * hud/hud.ts, the clear delay in session/player.ts, the demo's gestures in session/demo-player.ts), and what decides an enemy's choices stands with the enemy in its own file.
 *
 * Times are in frames, unless a name says seconds: every unit takes one step in a frame, and every counter
 * goes down by one in it. Distances are world units (the world is 512 wide; a scene column is two), and
 * speeds world units per frame, whatever resolution the pictures are drawn at. Every value here is the
 * original game's; tests/parameters.test.mjs pins them, and the ones that moved out.
 */
const parameters = {
  /** What a session is played by (`SessionRules` in session/index.ts). */
  session: {
    /** A new game gives each player this many lives. */
    startingLives: 5,
    /** The most lives a player can hold. A life is not earned beyond it. */
    maxLives: 5,
    /** Points that land the score inside one of these bands earn a life: 50,000 to 59,999 and 100,000 to 109,999. */
    extraLifeBands: [
      { first: 50_000, last: 59_999 },
      { first: 100_000, last: 109_999 },
    ],
    /**
     * Points on top of the tens of the time bonus after its ones earned a life.
     * Approved departure: both players get it (player two's original 7,300 and its stray digit are gone).
     */
    extraLifePoints: 5000,
  },

  player: {
    /** The player's health at the start of a life and after collecting a heart. */
    maxHealth: 10,
    /** What being knocked off his feet costs him, in health. */
    knockdownStamina: 5,
    /** He lies on the ground for this many rounds of four frames before he gets up. */
    lieDownRounds: 12,
    /** He lies dead for this many rounds of two frames. */
    deathHoldRounds: 22,
  },

  /** What each blow of the player takes from a fighter, in health, and what it scores (`FighterBlows` in combat/index.ts). */
  blows: {
    low: { stamina: 2, score: 175 },
    upper: { stamina: 2, score: 150 },
    airborne: { stamina: 2, score: 220 },
    linked: { stamina: 1, score: 225 },
    forward: { stamina: 2, score: 350 },
    stopped: { stamina: 2, score: 150 },
    small: { stamina: 1, score: 25 },
    heldStrike: { stamina: 1, score: 25 },
    heldStrikeEnd: { stamina: 3, score: 550 },
    slam: { stamina: 2, score: 425 },
    combination: { stamina: 1, score: 25 },
    cloudRound: { stamina: 1, score: 20 },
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
    /** The speed of the game. A second on the stage clock is a frame shorter (`FRAMES_PER_CLOCK_SECOND` in session/session.ts). */
    framesPerSecond: 18,
    /** Late frames are caught up, but this far behind (a paused tab) the game goes on from where it is. */
    maxFramesBehind: 9,
  },
};

/**
 * The key that gets a player out of what is on the screen: it leaves a stage for the menu, ends a
 * wait (a stage card, the time bonus, the high-score table) and ends the typing of a name. No screen
 * names it.
 */
export const LEAVE_KEY = '1';

type ReadonlyParameters<T> = {
  readonly [Key in keyof T]: T[Key] extends readonly number[]
    ? readonly number[]
    : ReadonlyParameters<T[Key]>;
};

/** The game's tunable values: readonly, one object per subject (see `parameters` above for each). */
export const GameParameters: ReadonlyParameters<typeof parameters> = parameters;
