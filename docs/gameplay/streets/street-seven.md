# Street Seven

[Gameplay](../index.md) › [Streets](index.md)

![Wrecked cars behind a chain fence with a lit workshop](../../../assets/graphics/panoramas/junk-cars.png)

The scrapyard: a car crusher, the breaker yard, a fence of hubcaps, a magnet full of pots, the yard's office and a tyre shop, on the way to the fair. You reach it after [the Strip](the-strip.md). The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-seven.ts](../../../src/streets/street-seven.ts).

## At a glance

|                    |                                                                                                                                                                                                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock              | Four minutes and twenty seconds                                                                                                                                                                                                                                 |
| Restart points     | The start; one about a fifth of the way (fifty seconds); one about halfway (a minute and fifty seconds)                                                                                                                                                         |
| Up and Attack      | The punching combination                                                                                                                                                                                                                                        |
| Forward and Attack | The slap                                                                                                                                                                                                                                                        |
| Back and Attack    | The spinning kick                                                                                                                                                                                                                                               |
| You meet           | [Granny](../units/granny.md), [thugs](../units/thug.md), [gorillas](../units/gorilla.md), [Shorty](../units/shorty.md), [a bulldog](../units/bulldog.md), [Street girls](../units/street-girl.md), [a Bruiser](../units/bruiser.md), [a Pimp](../units/pimp.md) |

The time beside a restart point is what it takes off the clock.

## How it plays

The lists give the order of the script. With two others already on the street, the next one [waits for room](encounters.md#when-an-entrance-is-blocked), and a wave that keeps coming skips a turn.

**First stretch**

1. Two [grannies](../units/granny.md), one from each side.
2. Slow [thugs](../units/thug.md) keep coming until you move on.
3. A patrolling [gorilla](../units/gorilla.md) holds the view, and thugs keep joining for as long as it stands. Beat it to earn the first restart point.

**Second stretch**

1. [Shorty](../units/shorty.md) and a granny.
2. The junkyard [bulldog](../units/bulldog.md) with a slow thug behind it.
3. A thug from the office and a [Street girl](../units/street-girl.md) who strayed from the Strip.
4. A [Bruiser](../units/bruiser.md) guards the office alone. Beat him to earn the second restart point.

**Third stretch**

1. Shorty among the tyres, and the [Pimp](../units/pimp.md) come looking for his girl.
2. Slow thugs keep coming until the far end.
3. A patrolling gorilla, a thug and a last granny close the street.

## What makes it hard

The first guard fight never runs out of thugs while the gorilla lives, so go for the gorilla. Leave the Pimp standing and he keeps calling girls in.

## Special events

The gorillas here throw [bananas](../units/banana.md). [Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md).

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
