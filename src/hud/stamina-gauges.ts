// The stamina gauges under the clock: the player's, and the opponent's with the word ENEMY, which
// follows the last fighter struck or, failing one, looks for one every few updates.
import { Screen, type TextPlace } from '../rendering/screen.js';
import { ActorSize, isSize } from '../units/actor-size.js';
import type { Slot } from '../units/state.js';
import type { Slots } from '../streets/playfield/slots.js';
import { SCREEN_COLOURS } from '../rendering/drawing.js';
import { GAUGE_COLUMN, labelBeforeGauge, LIVES_ROW, SCORE_ROW } from './layout.js';
import { PanelLayer, type PanelLook, type PanelPainter } from './panel-painter.js';

const STAMINA_SEGMENTS = 10;
/** The opponent gauge waits this many frames before it looks for another opponent. */
const OPPONENT_SEARCH_DELAY_FRAMES = 9;

/** The two gauges, their labels and how many segments a gauge has. */
export const GAUGE_PLACES = {
  player: { column: GAUGE_COLUMN, row: SCORE_ROW },
  opponent: { column: GAUGE_COLUMN, row: LIVES_ROW },
  playerLabel: labelBeforeGauge('PLAYER', SCORE_ROW),
  opponentLabel: labelBeforeGauge('ENEMY', LIVES_ROW),
  segments: STAMINA_SEGMENTS,
} as const;

export class StaminaGauges extends PanelLayer {
  /** Whether the word PLAYER is on the panel: from the panel's first build. */
  labelled = false;
  /** The stamina the player's gauge shows (segments filled); undefined while no gauge is shown. */
  player: number | undefined = undefined;
  /** The stamina the opponent's gauge shows, and with it its label; undefined while neither is shown. */
  opponentGauge: number | undefined = undefined;
  /**
   * Updates to pass before the gauge looks for an opponent again; zero looks, and only a find reloads it.
   * It keeps its count while an actor is followed, so a search after losing one still waits it out.
   */
  opponentCountdown = 0;
  /** The actor the opponent gauge follows; undefined while nobody is tracked. */
  opponent: Slot | undefined;

  constructor(
    private readonly slots: Pick<Slots, 'at' | 'player' | 'enemies'>,
    look: PanelLook,
  ) {
    super(look);
    // A new game tracks the first slot, whether or not an actor lives there.
    this.opponent = slots.at(0);
  }

  /** The panel is rebuilt: the word is on it and neither gauge is shown; the opponent stays tracked. */
  reset(): void {
    this.labelled = true;
    this.player = undefined;
    this.opponentGauge = undefined;
  }

  /** A new game: the player's gauge full, nobody followed. */
  startGame(): void {
    this.player = STAMINA_SEGMENTS;
    this.clearOpponent();
  }

  /** The player's gauge shows the stamina, up to a full gauge; a gauge that is not shown stays so. */
  showPlayer(): void {
    if (this.player !== undefined) {
      this.player = Math.min(this.slots.player.health, STAMINA_SEGMENTS);
    }
  }

  clearOpponent(): void {
    this.opponentGauge = undefined;
    this.opponent = undefined;
  }

  /** The tracked opponent, or undefined when nobody is tracked or the actor is gone. */
  private liveOpponent(): Slot | undefined {
    return this.opponent?.role === undefined ? undefined : this.opponent;
  }

  /** Every few updates, pick the highest-numbered live fighter (not a prop or band) as the opponent. */
  private searchForOpponent(): void {
    const countdown = this.opponentCountdown;

    if (countdown !== 0) {
      this.opponentCountdown = countdown - 1;

      return;
    }

    for (const slot of this.slots.enemies()) {
      if (isSize(slot.standing, ActorSize.Prop, ActorSize.Wide, ActorSize.Bubble)) {
        continue;
      }

      this.opponent = slot;
      this.opponentCountdown = OPPONENT_SEARCH_DELAY_FRAMES;
      break;
    }
  }

  updateOpponent(): void {
    if (this.opponent === undefined) {
      this.searchForOpponent();
    }

    const opponent = this.liveOpponent();

    if (opponent === undefined) {
      this.clearOpponent();

      return;
    }

    // The gauge appears, with its label, when an actor is followed.
    this.opponentGauge = Math.min(opponent.health, STAMINA_SEGMENTS);
  }

  /** The words, then the gauges. */
  protected paint(painter: PanelPainter): void {
    this.drawLabels(painter);
    this.drawGauges(painter);
  }

  private drawLabels(painter: PanelPainter): void {
    const colours = SCREEN_COLOURS;

    if (this.labelled) {
      painter.text(GAUGE_PLACES.playerLabel.at, GAUGE_PLACES.playerLabel.text, colours.text);
    }

    if (this.opponentGauge !== undefined) {
      painter.text(GAUGE_PLACES.opponentLabel.at, GAUGE_PLACES.opponentLabel.text, colours.text);
    }
  }

  private drawGauges(painter: PanelPainter): void {
    gauge(painter, GAUGE_PLACES.player, this.player);
    gauge(painter, GAUGE_PLACES.opponent, this.opponentGauge);
  }
}

function gauge(painter: PanelPainter, first: TextPlace, stamina: number | undefined): void {
  if (stamina === undefined) {
    return;
  }

  for (let segment = 0; segment < STAMINA_SEGMENTS; segment++) {
    painter.bar(
      Screen.along(first, segment),
      segment < stamina ? 'stamina-filled' : 'stamina-depleted',
    );
  }

  painter.bar(Screen.along(first, STAMINA_SEGMENTS), 'stamina-end');
}
