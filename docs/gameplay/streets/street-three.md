# Street Three

[Gameplay](../index.md) › [Streets](index.md)

![A tiled laundromat with a big WASH sign and foam pouring from a shutter](../../../assets/graphics/panoramas/laundromat.png)

Past a laundromat, a dry cleaner, a heap of lost socks, an alley full of foam, a duck mural and the dryers, towards the docks. The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-three.ts](../../../src/streets/street-three.ts).

## At a glance

|                    |                                                                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock              | Five minutes                                                                                                                                                  |
| Restart points     | The start; one a bit under a fifth of the way (a minute); one about halfway (two minutes and ten seconds)                                                     |
| Up and Attack      | The rising low blow                                                                                                                                           |
| Forward and Attack | The turning knee                                                                                                                                              |
| Back and Attack    | The spinning kick                                                                                                                                             |
| You meet           | [thugs](../units/thug.md), [Shorty](../units/shorty.md), [Granny](../units/granny.md), [bulldogs](../units/bulldog.md), [Black Belts](../units/black-belt.md) |

The time beside a restart point is what it takes off the clock.

## How it plays

The lists give the order of the script. With two others already on the street, the next one [waits for room](encounters.md#when-an-entrance-is-blocked), and a wave that keeps coming skips a turn.

**First stretch**

1. Two [thugs](../units/thug.md) rush in, one from each side.
2. [Shorty](../units/shorty.md) with a thug.
3. A patrolling thug and [a granny](../units/granny.md), then another granny from the left with a thug.
4. Guard fight: a thug rushes in from each side. The view waits only for the one from the right. This earns the first restart point.

**Second stretch**

1. A rushing thug and a [bulldog](../units/bulldog.md), then a patrol with a second bulldog, then a slow thug.
2. A granny with a patrolling thug, then Shorty with a bulldog.
3. A [Black Belt](../units/black-belt.md) holds the view. Beat him to earn the second restart point.

**Third stretch**

1. Two thugs, one from each side, and a granny.
2. Shorty walking a bulldog.
3. Rushing thugs keep coming until you reach the last landmark.
4. A granny and a final Black Belt close the street.

## What makes it hard

Attacks from both sides, bulldogs under your punches and two Black Belts, who shrug off the low grab.

## Special events

[Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md).

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
