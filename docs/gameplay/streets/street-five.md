# Street Five

[Gameplay](../index.md) › [Streets](index.md)

![A wall painted with a winged sneaker under the elevated train](../../../assets/graphics/panoramas/sneaker-wall.png)

Under the elevated train to the basketball court and a motorcycle garage, ending at the sign for [Bank Row](index.md#bank-row-the-strip-bingo-avenue-and-the-plaza). The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-five.ts](../../../src/streets/street-five.ts).

## At a glance

|                        |                                                                                                                                                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock                  | A little under two and a half minutes                                                                                                                                                                                     |
| Restart points         | The start; one about a quarter of the way (half a minute); one a bit past halfway (a bit more than that)                                                                                                                  |
| Up and Attack          | The jumping kick                                                                                                                                                                                                          |
| Forward and Attack     | The piledriver                                                                                                                                                                                                            |
| Back and Attack        | The spinning kick                                                                                                                                                                                                         |
| Shares its layout with | [Street Ten](street-ten.md)                                                                                                                                                                                               |
| You meet               | [Bruiser](../units/bruiser.md), [thugs](../units/thug.md), [Shorty](../units/shorty.md), [Granny](../units/granny.md), a [bulldog](../units/bulldog.md), a [Dribbler](../units/dribbler.md), a [Biker](../units/biker.md) |

## How it plays

The lists give the order of the script. A walker called while both places on the street are taken [is skipped](encounters.md#room-on-the-street), so you won't always meet everyone.

**First stretch**

1. A [Bruiser](../units/bruiser.md) and a thug open together.
2. Slow thugs keep coming until you move on.
3. Guard fight: two thugs from the right. When they're gone [Shorty](../units/shorty.md) walks on, and then the restart point counts.

**Second stretch**

1. [Granny](../units/granny.md) from the left, then slow thugs that keep coming.
2. A [bulldog](../units/bulldog.md), then more thugs that keep coming.
3. A [Dribbler](../units/dribbler.md) holds the view. After him the stragglers leave and [Shorty](../units/shorty.md) arrives, which earns the restart point.

**Third stretch**

1. [Granny](../units/granny.md) from the left and slow thugs.
2. At the end a [Biker](../units/biker.md) rides in. Kick him off to clear the street.

Restarting on the third stretch moves the end gate a little earlier.

## What makes it hard

The first street with the basketball and the motorcycle. The ball hits very hard, and only the jumping kick can stop the rider, so keep Up and Attack in mind.

The piledriver fails on the Bruiser, who is too heavy.

## Special events

[Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md). The [Biker](../units/biker.md) is the finale. Losing a life just as the street clears can [carry a late restart](checkpoints.md#losing-a-life-at-the-gate) into [Street Six](street-six.md).

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
