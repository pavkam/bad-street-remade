# Street Ten

[Gameplay](../index.md) › [Streets](index.md)

![A bridge silhouetted against a sunset behind iron girders](../../../assets/graphics/panoramas/sunset-bridge.png)

Under the bridge at sunset, past the weigh-in, a yard of punchbags, a truck of gloves, a trophy shop and an alley chalked for roadwork to the boxing gym and the sign for [the Plaza](the-plaza.md), the last street. The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-ten.ts](../../../src/streets/street-ten.ts).

## At a glance

|                    |                                                                                                                                                                                                                                                                                                                        |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock              | Five minutes                                                                                                                                                                                                                                                                                                           |
| Restart points     | The start; one about a fifth of the way (a minute); one about halfway (two minutes and ten seconds)                                                                                                                                                                                                                    |
| Up and Attack      | The jumping kick                                                                                                                                                                                                                                                                                                       |
| Forward and Attack | The piledriver                                                                                                                                                                                                                                                                                                         |
| Back and Attack    | The spinning kick                                                                                                                                                                                                                                                                                                      |
| You meet           | [thugs](../units/thug.md), [Granny](../units/granny.md), [Dribblers](../units/dribbler.md), [Bikers](../units/biker.md), [Shorty](../units/shorty.md), [a Businessman](../units/businessman.md), [a Pimp](../units/pimp.md) and the [Street girls](../units/street-girl.md) he calls, [a Bruiser](../units/bruiser.md) |

The time beside a restart point is what it takes off the clock.

## How it plays

The lists give the order of the script. With two others already on the street, the next one [waits for room](encounters.md#when-an-entrance-is-blocked), and a wave that keeps coming skips a turn.

**First stretch**

1. A [thug](../units/thug.md) and [Granny](../units/granny.md).
2. A [Dribbler](../units/dribbler.md), with thugs that keep coming until you move on.
3. A [Biker](../units/biker.md) holds the view. After him [Shorty](../units/shorty.md) walks on and the restart point counts.

**Second stretch**

1. Bikers keep riding in until you move on.
2. Guard fight: two thugs and a Dribbler. Only the Dribbler holds the view. This earns the second restart point.

**Third stretch**

1. A manager on the phone (a [Businessman](../units/businessman.md)) and a granny.
2. Shorty on his roadwork and the promoter (a [Pimp](../units/pimp.md)).
3. Bikers keep coming until near the end.
4. A Dribbler, a [Bruiser](../units/bruiser.md) and two thugs, then two Bikers to finish.

Restarting on the third stretch moves the end gate a little earlier.

## What makes it hard

A motorcycle needs the whole street, so it arrives only when there's room. Only the jumping kick throws the rider; otherwise he keeps coming back until the street calls him off. The Dribbler's ball hits very hard.

The piledriver fails on the Bruiser, who is too heavy.

## Special events

Waves of [motorcycles](../units/biker.md). [Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md).

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
