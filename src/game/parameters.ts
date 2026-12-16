/**
 * The values a designer might tune, one documented object per subject. Implementation constants
 * (byte wraps, layout geometry, protocol values) stay beside the code that needs them.
 *
 * Times are in game updates, a third of a frame each (`src/game/units.ts` names tick, frame, update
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
    /** A penalty larger than the limit leaves this many seconds; no shipped street reaches it. */
    minimumPenalizedSeconds: 30,
    /** Game updates in one second on the stage clock, which come to 17 frames (`units.ts`). */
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
    /** The shove along the ground after a blow: the shift before each of its three poses. */
    skid: { launchShift: 67, glideShift: 25, stopShift: 7 },
    /** The knocked-back victim flies back, and the one pushed away is pushed on: shifts per update. */
    knockback: { backShift: -2, awayShift: 6 },
    /** The player's fall to the ground: the height gained (negative is a drop) in each update of the arc. */
    // eslint-disable-next-line @typescript-eslint/no-magic-numbers -- the original's heights, one per update
    fall: { backRise: [16, 8, 5], seatedArc: [3, 1, 0, -1, -3, -5, -8, -16] },
  },

  /**
   * What decides each enemy's choices: how often each thing happens, as percent (`this.chance(45)` is
   * true in 45 rolls of a hundred, see `Actor.chance`), and how many laps it patrols. Each keeps the
   * meaning of the move it governs, so a higher number makes that thing likelier. The granny's purse
   * throw odds, a table by bonus, are in `actors/granny/moves.ts`. A family added from outside brings
   * its own values and needs no entry here.
   */
  enemies: {
    mafioso: {
      nearAttack: {
        /** He lets the player pass without attacking. */
        declinePercent: 45,
      },
      patrol: {
        /** At the end of a lap he keeps his heading; otherwise he turns around. */
        keepHeadingPercent: 75,
        /** A lap ends in an attack instead of patrolling on. */
        attackPercent: 55,
        /** He skips the follow-up second strike. */
        skipSecondStrikePercent: 20,
        /** Laps patrolled, in all, before he leaves. */
        patrolLaps: 9,
      },
      slowAttack: {
        /** He skips the repeated fourth strikes. */
        skipRepeatsPercent: 75,
      },
      briefInterruption: {
        /** He skips the flinch. */
        skipFlinchPercent: 25,
      },
    },
    scalper: {
      /** The player is near within this many world units. */
      nearRange: 60,
      playerEncounter: {
        /** He skips the bomb attempt; the bomb and the heart are never both offered. */
        skipBombPercent: 25,
      },
    },
    gorilla: {
      /** The player is close enough for the projectile attack within this many world units. */
      projectileRange: 66,
      /** The player is close enough to leap at within this many world units. */
      leapRange: 90,
      boundaryApproach: {
        /** He jump-attacks again instead of advancing on the player. */
        jumpAgainPercent: 50,
      },
    },
    karate: {
      nearAttack: {
        /** He keeps rolling at the player instead of firing hand-blasts. */
        rollInsteadPercent: 5,
      },
    },
    bulldog: {
      nearAttack: {
        /** He skips the barking and the two standing turns after the leap. */
        skipBarkPercent: 75,
      },
    },
    granny: {
      patrol: {
        /** Laps patrolled, in all. */
        patrolLaps: 6,
      },
      rewardCheck: {
        /**
         * Two successive rolls: the first this likely to land, the second not to, and she shows off the
         * purse; any other pair declines the show.
         */
        showOffPercent: 1,
      },
    },
    basketBaller: {
      patrol: {
        /** He throws at once; otherwise he dribbles two more strides before the throw. */
        throwAtOncePercent: 90,
      },
    },
  },

  /** The waits of the flying pieces and of the actors that reappear, in game updates. */
  effects: {
    /** A flying piece keeps moving on its own this long after each vertical step (see `MotionUpdates`). */
    motionUpdatesAfterStep: 20,
    /** The recovery waits this many steps before the actor appears, one counted off per pass of its waiting frame. */
    recoveryWaitSteps: 31,
    /** The shorter wait that follows once the recovery has restarted. */
    recoveryRestartWaitSteps: 11,
    /** A speech bubble drifts this many steps each way. */
    speechBubbleDriftSteps: 9,
    /** How far above the street row a speech bubble starts. */
    speechBubbleStartHeight: 84,
    /** How far right of the player (in world units) a speech bubble appears. */
    speechBubbleOffsetUnits: 24,
    /** The row of the top of the play area: a flying piece that has risen above it is out of play (rows count down the screen). */
    ceilingRow: 20,
    /** The height above the street row below which a thrown pickup turns. */
    pickupTurnHeight: 157,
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
    /** The clock flashes once every this many updates. */
    lowTimeFlashUpdates: 3,
    /** The opponent panel waits this long before it looks for another opponent. */
    opponentSearchDelayUpdates: 9,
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
     * The table waits this length after name entry (session/high-scores.ts) and after the demo
     * (flow/attract-demo.ts).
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
    /** Blue, behind the status panel and the screens of text. */
    ground: 6,
    /** Dark grey, behind the stage's start until the street has scrolled in. */
    stageGround: 11,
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
