# Street Eight

[Gameplay](../index.md) › [Streets](index.md)

![A noodle bar with red lanterns and steaming pots](../../../assets/graphics/panoramas/noodle-bar.png)

The noodle bar, a dumpling cart, a lantern street, a fortune teller, a mask shop, a tea house, the dojo and a gong shop, ending at the sign for [Bingo Avenue](index.md#bank-row-the-strip-bingo-avenue-and-the-plaza). You reach it after [Street Nine](street-nine.md). The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-eight.ts](../../../src/streets/street-eight.ts).

## At a glance

|                    |                                                                                                                                                                                                          |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock              | Four minutes and forty seconds                                                                                                                                                                           |
| Restart points     | The start; one a bit under a fifth of the way (55 seconds); one about halfway (two minutes)                                                                                                              |
| Up and Attack      | The rising low blow                                                                                                                                                                                      |
| Forward and Attack | The knee drive                                                                                                                                                                                           |
| Back and Attack    | The spinning kick                                                                                                                                                                                        |
| You meet           | [Black Belts](../units/black-belt.md), [thugs](../units/thug.md), [a bulldog](../units/bulldog.md), [Granny](../units/granny.md), [Shorty](../units/shorty.md), [a Businessman](../units/businessman.md) |

The time beside a restart point is what it takes off the clock.

## How it plays

The lists give the order of the script. A walker called while both places on the street are taken [is skipped](encounters.md#room-on-the-street), so you won't always meet everyone.

**First stretch**

1. A [Black Belt](../units/black-belt.md) and a [thug](../units/thug.md).
2. A [bulldog](../units/bulldog.md) ambush.
3. [Granny](../units/granny.md) from the left, then thugs that keep coming until you move on.
4. Guard fight: a patrolling Black Belt, with grannies joining for as long as he stands. This earns the first restart point.

**Second stretch**

1. Black Belts keep coming until you move on, then a thug, then more Black Belts.
2. Guard fight: two Black Belts. Clear both to earn the second restart point.

**Third stretch**

1. [Shorty](../units/shorty.md).
2. A bulldog loose by the tea house and a [Businessman](../units/businessman.md) at lunch.
3. Thugs keep coming until near the end.
4. Three patrolling Black Belts, one after another, finish the street.

## What makes it hard

More Black Belts than anywhere else. They ignore the low grab, so lead with the knee drive or the rising blow.

## Special events

[Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md).

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
