# Street Eight

[Gameplay](../index.md) › [Streets](index.md)

![A noodle bar with red lanterns and steaming pots](../../../assets/graphics/panoramas/noodle-bar.png)

The noodle bar, a lantern street, a mask shop and the dojo, ending at the sign for [Bingo Avenue](index.md#bank-row-the-strip-bingo-avenue-and-the-plaza). You reach it after [Street Nine](street-nine.md). The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-eight.ts](../../../src/streets/street-eight.ts).

## At a glance

|                        |                                                                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock                  | A bit over two minutes                                                                                                                                           |
| Restart points         | The start; one about a quarter of the way (half a minute); one a bit past halfway (a bit more than that)                                                         |
| Up and Attack          | The rising low blow                                                                                                                                              |
| Forward and Attack     | The turning knee                                                                                                                                                 |
| Back and Attack        | Nothing: the spinning kick is gone from here on                                                                                                                  |
| Shares its layout with | [Street Three](street-three.md)                                                                                                                                  |
| You meet               | [Black Belts](../units/black-belt.md), [thugs](../units/thug.md), a [bulldog](../units/bulldog.md), [grannies](../units/granny.md), [Shorty](../units/shorty.md) |

## How it plays

The lists give the order of the script. A walker called while both places on the street are taken [is skipped](encounters.md#room-on-the-street), so you won't always meet everyone.

**First stretch**

1. A [Black Belt](../units/black-belt.md) and a thug.
2. A [bulldog](../units/bulldog.md) ambush.
3. [Granny](../units/granny.md), then thugs that keep coming until you move on.
4. Guard fight: a patrolling Black Belt, with grannies joining for as long as he stands. This earns the first restart point.

**Second stretch**

1. Black Belts keep coming until you move on, then a thug, then more Black Belts.
2. Guard fight: two Black Belts. Clear both to earn the second restart point.

**Third stretch**

1. [Shorty](../units/shorty.md), then thugs that keep coming.
2. Three patrolling Black Belts, one after another, finish the street.

## What makes it hard

More Black Belts than anywhere else. They ignore the low grab, so lead with the turning knee or the rising blow.

## Special events

[Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md).

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
