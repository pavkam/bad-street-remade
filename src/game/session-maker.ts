import type { SoundSystem } from '../audio/index.js';
import { GameParameters } from '../parameters.js';
import type { DemoPlayer } from '../session/demo-player.js';
import { DemoSession } from '../session/demo-session.js';
import type { Session, SessionOptions } from '../session/index.js';
import { OnePlayerSession } from '../session/one-player-session.js';
import { TwoPlayerSession } from '../session/two-player-session.js';
import { extraLife } from '../sounds/index.js';
import { SoundPriority } from '../units/sound-priority.js';

/** The street a game starts on unless the menu says otherwise, and the one the demo plays. */
const FIRST_STREET = 1;

/** Makes the playthroughs, by the game's rules and with the sound of a life that is earned. */
export class SessionMaker {
  constructor(
    private readonly audio: Pick<SoundSystem, 'play' | 'playing' | 'playMusic'>,
    private readonly demoPlayer: DemoPlayer,
  ) {}

  /** A new game of so many players, who start on this street. */
  newGame(players: 1 | 2, streetId = FIRST_STREET): Session {
    const options = this.options(streetId);

    return players === 1 ? new OnePlayerSession(options) : new TwoPlayerSession(options);
  }

  /** A new demo. */
  newDemo(): Session {
    return new DemoSession(this.options(FIRST_STREET), this.demoPlayer);
  }

  private options(streetId: number): SessionOptions {
    return {
      rules: GameParameters.session,
      streetId,
      onExtraLife: () => {
        // It plays over any sound but itself: a second life while it plays does not start it again.
        if (this.audio.playing !== extraLife) {
          this.audio.playMusic();
          this.audio.play(extraLife, SoundPriority.award, 'the player earns a life');
        }
      },
    };
  }
}
