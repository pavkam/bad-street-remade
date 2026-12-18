# Checkpoints, deaths and clears

[Gameplay](../index.md) › [Streets](index.md)

## Earning a checkpoint

Each stretch ends when its [encounter finishes](encounters.md). Sometimes that's the moment a guard leaves. Sometimes the camera starts moving again and another enemy must enter before the checkpoint counts. The saved position is a chosen restart point, so you may see part of the street again.

On [Street Four](index.md#street-four), the karate guard releases the camera. The encounter still has to bring in the [scalper](../units/enemies.md#ticket-scalper). If the entrance has to wait, losing a life in that gap sends you back to the previous restart point.

## Restarting

Each entry gives you fresh stamina and rebuilds the street from your saved stretch. Enemies and flying objects from the old attempt disappear. Earlier stretches stay complete. The stage clock starts from the street's time allowance with a deduction for a later restart. The restart can also change where the final gate holds the view. Your [jump momentum](../units/player.md#moving) starts fresh, too.

## Running out of time

The clock flashes when time is low. Once it reads zero, each further countdown beat drains stamina. You can still fight, collect a [heart](../units/objects.md#heart-or-bomb) or clear the street. A heart restores stamina while the clock stays empty.

## Losing a life

Some blows spin you around. Others slide you along the ground or throw you through the air. If you have stamina left you can get up. When stamina runs out, the fall and the time spent lying down play out before the game takes a life. This delay matters at the end of a street. In [two-player mode](../modes.md#two-players), the other player can take over while your progress waits.

## Clearing a street

The view must be at the [end gate](scrolling.md), the final encounter must have finished and everything besides the player must have left. Even a loose projectile or a [lingering bubble](../units/objects.md#speech-bubbles) can delay the clear. Play continues briefly after the clear begins. A normal finish resets the checkpoint and advances the same player. The [time bonus](../scoring.md#time-bonus) depends on the clock and whether the player kept the turn.

## Losing a life at the gate

The important moment is when the game takes the life. A fatal blow can land before the last enemy leaves and still cost you the life after the clear begins.

```mermaid
sequenceDiagram
    participant P as Player
    participant S as Street
    participant T as Your next turn
    P->>P: Start falling
    alt Life ends before the clear starts
        P->>S: Lose a life
        S-->>T: Replay from the saved checkpoint
    else Clear begins during the fall
        S->>S: Last obstacle leaves at the gate
        S->>S: Begin the clear delay
        P->>S: Lose a life before the delay ends
        S-->>T: Keep the win and carry the checkpoint
    end
```

Both paths assume the player has another turn. If the life ends during the clear delay, the win belongs to the player who fell, even if someone else plays next. [Street Six](index.md#street-six) handles a late checkpoint from Five or Ten that it doesn't have by starting at the opening with the late restart's time penalty.
