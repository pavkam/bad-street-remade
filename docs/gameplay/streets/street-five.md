# Street Five

[Gameplay](../index.md) › [Streets](index.md)

![A wall painted with a winged sneaker under the elevated train](../../../assets/graphics/panoramas/sneaker-wall.png)

Under the elevated train past a pawn shop and a subway entrance to the basketball court, a handball wall and a motorcycle garage, ending at the sign for [Bank Row](index.md#bank-row-the-strip-bingo-avenue-and-the-plaza). The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-five.ts](../../../src/streets/street-five.ts).

## At a glance

|                    |                                                                                                                                                                                                                          |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Clock              | Five minutes                                                                                                                                                                                                             |
| Restart points     | The start; one about a fifth of the way (a minute); one about halfway (two minutes and ten seconds)                                                                                                                      |
| Up and Attack      | The jumping kick                                                                                                                                                                                                         |
| Forward and Attack | The piledriver                                                                                                                                                                                                           |
| Back and Attack    | The spinning kick                                                                                                                                                                                                        |
| You meet           | [thugs](../units/thug.md), [Shorty](../units/shorty.md), [Granny](../units/granny.md), [Dribblers](../units/dribbler.md), [a bulldog](../units/bulldog.md), [gorillas](../units/gorilla.md), [Bikers](../units/biker.md) |

The time beside a restart point is what it takes off the clock.

## How it plays

The lists give the order of the script. A walker called while both places on the street are taken [is skipped](encounters.md#room-on-the-street), so you won't always meet everyone.

**First stretch**

1. Two [thugs](../units/thug.md) open the street, one from each side.
2. Slow thugs keep coming until you move on.
3. Guard fight: two thugs from the right. When they're gone [Shorty](../units/shorty.md) walks on, and then the restart point counts.

**Second stretch**

1. [Granny](../units/granny.md) from the left.
2. The first [Dribbler](../units/dribbler.md), by the subway, with slow thugs that keep coming.
3. A [bulldog](../units/bulldog.md), then more thugs that keep coming.
4. A Dribbler holds the view on the court. After him the stragglers leave and Shorty arrives, which earns the restart point.

**Third stretch**

1. Granny from the left.
2. A [gorilla](../units/gorilla.md) and a bulldog in the back lot.
3. Slow thugs keep coming until near the end.
4. A [Biker](../units/biker.md) rides in. Kick him off to clear the street.

Restarting on the third stretch moves the end gate a little earlier.

## What makes it hard

The first street with the basketball and the motorcycle. The ball hits very hard, and only the jumping kick can stop the rider, so keep Up and Attack in mind.

## Special events

[Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md). The [Biker](../units/biker.md) is the finale.

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
