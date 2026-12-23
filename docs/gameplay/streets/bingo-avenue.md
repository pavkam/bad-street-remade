# Bingo Avenue

[Gameplay](../index.md) › [Streets](index.md)

![A bingo hall with a sign that says EYES DOWN](../../../assets/graphics/panoramas/bingo-hall.png)

A sleepy street on a sunny afternoon, until you arrive: the bingo hall, a wool shop, tea rooms, a chemist, a house with five cat flaps, an allotment fence, a mobility shop, a bandstand and a bus shelter, ending at the sign for the boxing gym on [Street Ten](street-ten.md). You reach it after [Street Eight](street-eight.md). The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [bingo-avenue.ts](../../../src/streets/bingo-avenue.ts).

## At a glance

|                    |                                                                                                                                                                                                                                                                |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock              | Five minutes                                                                                                                                                                                                                                                   |
| Restart points     | The start; one about a fifth of the way (a minute); one about halfway (two minutes and ten seconds)                                                                                                                                                            |
| Up and Attack      | The ear clap                                                                                                                                                                                                                                                   |
| Forward and Attack | The two-handed punch                                                                                                                                                                                                                                           |
| Back and Attack    | The spinning kick                                                                                                                                                                                                                                              |
| You meet           | [Granny](../units/granny.md), [the Old man](../units/old-man.md), [bulldogs](../units/bulldog.md), [thugs](../units/thug.md), [Shorty](../units/shorty.md), [the Cat](../units/cat.md), [the Cat lady](../units/cat-lady.md), [a Bruiser](../units/bruiser.md) |

The time beside a restart point is what it takes off the clock.

## How it plays

The lists give the order of the script. With two others already on the street, the next one [waits for room](encounters.md#when-an-entrance-is-blocked), and a wave that keeps coming skips a turn.

**First stretch**

1. [Granny](../units/granny.md) from the right and the [Old man](../units/old-man.md) strolling in from the left.
2. A [bulldog](../units/bulldog.md) and a [thug](../units/thug.md).
3. [Shorty](../units/shorty.md) on patrol, with a thug rushing in from behind.
4. Guard fight on the corner: a thug rushes in from each side. The view waits only for the one from the right. This earns the first restart point.

**Second stretch**

1. A runaway [Cat](../units/cat.md) with the [Cat lady](../units/cat-lady.md) after it.
2. Two grannies, one from each side.
3. The Old man, out again, and a loose bulldog.
4. A [Bruiser](../units/bruiser.md) holds the view. Beat him to earn the second restart point.

**Third stretch**

1. A thug, and the Old man on his way home.
2. Slow thugs keep coming until near the end.
3. A last Shorty and a last bulldog close the street.

## What makes it hard

Half the street is not worth hitting. The Old man pays if you leave him alone, the Cat pays if you catch it with a low grab, and the Cat lady pays if nobody touches either of them. Meanwhile the grannies and bulldogs are after you in earnest. The two-handed punch sends the Bruiser sliding a long way.

## Special events

[Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md). The Cat lady can catch her Cat herself once it has had a go at you.

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
