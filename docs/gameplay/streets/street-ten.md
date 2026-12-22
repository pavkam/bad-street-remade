# Street Ten

[Gameplay](../index.md) › [Streets](index.md)

![A bridge silhouetted against a sunset behind iron girders](../../../assets/graphics/panoramas/sunset-bridge.png)

Under the bridge at sunset, past the loading bay, a truck of gloves and the boxing gym to the sign for [the Plaza](index.md#bank-row-the-strip-bingo-avenue-and-the-plaza), the last street. The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-ten.ts](../../../src/streets/street-ten.ts).

## At a glance

|                        |                                                                                                                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock                  | A little under two and a half minutes                                                                                                                                                     |
| Restart points         | The start; one about a quarter of the way (half a minute); one a bit past halfway (a bit more than that)                                                                                  |
| Up and Attack          | The jumping kick                                                                                                                                                                          |
| Forward and Attack     | The piledriver                                                                                                                                                                            |
| Back and Attack        | Nothing: the spinning kick is gone from here on                                                                                                                                           |
| Shares its layout with | [Street Five](street-five.md)                                                                                                                                                             |
| You meet               | [thugs](../units/thug.md), [grannies](../units/granny.md), [Dribblers](../units/dribbler.md), [Bikers](../units/biker.md), [Shorty](../units/shorty.md), a [Bruiser](../units/bruiser.md) |

## How it plays

The lists give the order of the script. A walker called while both places on the street are taken [is skipped](encounters.md#room-on-the-street), so you won't always meet everyone.

**First stretch**

1. A thug and [Granny](../units/granny.md).
2. A [Dribbler](../units/dribbler.md), with thugs that keep coming until you move on.
3. A [Biker](../units/biker.md) holds the view. After him [Shorty](../units/shorty.md) walks on and the restart point counts.

**Second stretch**

1. Bikers keep riding in until you move on.
2. Guard fight: two thugs and a [Dribbler](../units/dribbler.md). Only the Dribbler holds the view. This earns the restart point.

**Third stretch**

1. A thug and a granny.
2. Bikers keep coming until the far end.
3. A Dribbler, a [Bruiser](../units/bruiser.md) and two thugs, then two Bikers to finish.

Restarting on the third stretch moves the end gate a little earlier.

## What makes it hard

A motorcycle needs the whole street, so it arrives only when there's room, and each one has to be kicked off with the jumping kick. The Dribbler's ball hits very hard.

The piledriver fails on the Bruiser, who is too heavy.

## Special events

Waves of [motorcycles](../units/biker.md). [Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md). Losing a life as the last rider leaves can [carry a restart](checkpoints.md#losing-a-life-at-the-gate) into [Street Six](street-six.md).

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
