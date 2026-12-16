/**
 * The values a designer might tune, one documented object per subject. Implementation constants
 * (byte wraps, layout geometry, protocol values) stay beside the code that needs them, and what
 * decides an enemy's choices stands with the enemy (`choices` in its `actor.ts`).
 *
 * Times are in game updates, a third of a frame each (`src/game/clock.ts` names tick, frame, update
 * and stage second with their ratios), unless a name says seconds. Every value here is the original game's; tests/parameters.test.mjs pins them.
 */
const parameters = {
  player: {
    /** The most lives a player can hold. A bonus life is not awarded beyond it. */
    maxLives: 5,
    /** A new game gives both players this many lives. */
    startingLives: 5,
    /** The player's health at the start of a life and after collecting a heart. */
    maxHealth: 10,
    /** A score inside one of these bands (first and last points) earns a bonus life: 50,000 to 59,999 and 100,000 to 109,999. */
    extraLifeBands: [
      { first: 50_000, last: 59_999 },
      { first: 100_000, last: 109_999 },
    ],
  },

  stage: {
    /** Game updates in one second on the stage clock, which come to 17 frames (`clock.ts`). */
    updatesPerClockSecond: 50,
    /** The "STAGE n" message stays up this long: 25 frames. */
    startMessageUpdates: 75,
    /** The stage-complete banner stays up this long. */
    completeBannerUpdates: 150,
    /** The finished stage keeps running this long after its last opponent is gone. */
    clearDelayUpdates: 25,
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

  reactions: {
    /**
     * What each blow costs the one it hits (`healthCost`, in health points) and what it scores the
     * attacker (`scoreAward`, in points), by the reaction it starts. The player's fatal blows
     * (heavyKnockdown) cost health only.
     */
    heavyKnockdown: { healthCost: 5 },
    timeoutKnockback: { healthCost: 3, scoreAward: 50 },
    lowHit: { healthCost: 2, scoreAward: 175 },
    upperHit: { healthCost: 2, scoreAward: 150 },
    heldLift: { healthCost: 2, scoreAward: 425 },
    heldCombo: { healthCost: 1, scoreAward: 25 },
    airborneHit: { healthCost: 2, scoreAward: 220 },
    linkedHit: { healthCost: 1, scoreAward: 225 },
    forwardHit: { healthCost: 2, scoreAward: 350 },
    stagger: { healthCost: 2, scoreAward: 150 },
    stoppedHit: { healthCost: 2, scoreAward: 150 },
    smallHit: { healthCost: 1, scoreAward: 25 },
    heldStrike: { healthCost: 1, scoreAward: 25 },
    finishHeldStrike: { healthCost: 3, scoreAward: 550 },
    transformedHit: { healthCost: 1, scoreAward: 20 },
  },

  entities: {
    /**
     * An opponent's inactivity timeout counts down once every this many updates, so a spawn's
     * timeout in seconds must be a whole number of these steps (multiples of 0.32 seconds).
     */
    timeoutStepUpdates: 16,
  },

  timeBonus: {
    /** The seconds left are credited in this many rounds of ones, tens and hundreds. */
    rounds: 10,
    /**
     * Points on top of the tens addition after an extra life earned in a ones addition drew the lives
     * bar. Approved departure: both players earn it (player two's original 7,300 and its stray digit are gone).
     */
    extraLifePoints: 5000,
  },

  hud: {
    /** The clock flashes below this many seconds. */
    lowTimeSeconds: 10,
    /** The clock flashes once every this many frames. */
    lowTimeFlashFrames: 3,
    /** The opponent panel waits this many frames before it looks for another opponent. */
    opponentSearchDelayFrames: 9,
  },

  menu: {
    /** The title menu polls its keys every this many updates. */
    pollUpdates: 3,
    /** After this many idle polls the attract demo starts. */
    idlePollsBeforeDemo: 160,
  },

  highScores: {
    /** Name entry ends on its own after this many polls without a key. */
    nameEntryIdlePolls: 7968,
    /** The table stays up this long after a score that made it into the table. */
    rankedScoreWaits: 89,
    /** ...and after one that did not. */
    unrankedScoreWaits: 70,
    /**
     * Each wait of the table lasts this many scene updates; a key or fire is checked between waits.
     * The table waits this length after name entry (lobby/high-scores.ts) and after the demo
     * (lobby/attract-demo.ts).
     */
    waitUpdates: 3,
  },

  clock: {
    /** A gap this many ticks long between two clock reads (a paused tab, say) counts as a single tick. */
    maxContiguousTickGap: 9,
    /** Frames this far behind the clock are dropped (the frame counter restarts) instead of caught up. */
    frameBacklogReset: 18,
  },

  audio: {
    /** The gain of the one output the tone and the noise share (1 is full scale). */
    outputVolume: 0.1,
    /** Sound below this frequency is filtered out of the output. */
    highPassHertz: 80,
    /** The impact sound: a rough burst of short pulses of the speaker's cone, not smooth noise. */
    impact: {
      /** How long it lasts (measured on the original's recordings). */
      milliseconds: 80,
      /** How many irregular pulses make it up. */
      pulses: 75,
      /** The shortest and the longest a pulse can be, before the burst is stretched to its length. */
      shortestPulseMilliseconds: 0.05,
      longestPulseMilliseconds: 1.85,
    },
  },

  /** The colours the game paints itself, by their number in assets/graphics/palette.json; pictures bring their own. */
  colours: {
    /** Blue, behind the status panel, the text and every screen without a street. */
    ground: 6,
    /** Yellow, the words on the panel and the screens. */
    text: 7,
    /** White, the panel's figures and the menu's title. */
    highlight: 1,
  },

  startup: {
    /** The splash picture stays up this many seconds, or until a key. */
    splashSeconds: 3,
    /** The title picture stays up this many seconds before the menu, or until a key. */
    titleSeconds: 3,
  },

  attractDemo: {
    /**
     * The demo ends after this many polls (the same number as the menu's `idlePollsBeforeDemo`: the
     * original went on counting where the menu's count stopped).
     */
    durationPolls: 160,
    /**
     * The table shown when the demo ends polls for a key too. Its countdown, already at zero, then
     * reloads with this and runs down again, so a table left up ends the demo again after this many polls.
     */
    repeatDurationPolls: 255,
    /** The demo's score table checks for a key this many times before the demo restarts. */
    exitWaits: 100,
    /**
     * What the demo player does. A gesture holds its buttons for `polls` player-action polls (movement
     * and animation can take several game updates between them; a tap is one poll), and `weight` is how
     * many of the equally likely draws pick it. The order of the gestures is in input/attract-gestures.ts and
     * matters: the enemies share the random source.
     */
    gestures: {
      walkRight: { polls: 7, weight: 3 },
      walkLeft: { polls: 6, weight: 1 },
      jump: { weight: 1 },
      jumpForward: { weight: 1 },
      duck: { polls: 6, weight: 1 },
      upAttack: { weight: 4 },
      forwardAttack: { weight: 2 },
      backAttack: { weight: 3 },
    },
  },
};

type ReadonlyParameters<T> = {
  readonly [Key in keyof T]: T[Key] extends readonly number[]
    ? readonly number[]
    : ReadonlyParameters<T[Key]>;
};

/** The game's tunable values: readonly, one object per subject (see `parameters` above for each). */
export const GameParameters: ReadonlyParameters<typeof parameters> = parameters;
