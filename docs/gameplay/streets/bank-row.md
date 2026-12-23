# Bank Row

[Gameplay](../index.md) › [Streets](index.md)

![A stone bank with a green door and a chained piggy bank on the pavement](../../../assets/graphics/panoramas/bank-steps.png)

Where the money lives, at early evening: the bank's steps, a broker's ticker, a revolving door, an armoured van, phone booths, an office lobby, a shoe-shine stand and a tower of glass, ending at the sign for the Ritz on [Street Six](street-six.md). You reach it after [Street Five](street-five.md). The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [bank-row.ts](../../../src/streets/bank-row.ts).

## At a glance

|                    |                                                                                                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock              | Five minutes                                                                                                                                                              |
| Restart points     | The start; one about a fifth of the way (a minute); one about halfway (two minutes and ten seconds)                                                                       |
| Up and Attack      | The uppercut                                                                                                                                                              |
| Forward and Attack | The slap                                                                                                                                                                  |
| Back and Attack    | The spinning kick                                                                                                                                                         |
| You meet           | [Businessmen](../units/businessman.md), [thugs](../units/thug.md), [Shorty](../units/shorty.md), [a Black Belt](../units/black-belt.md), [a Bruiser](../units/bruiser.md) |

The time beside a restart point is what it takes off the clock.

## How it plays

The lists give the order of the script. With two others already on the street, the next one [waits for room](encounters.md#when-an-entrance-is-blocked), and a wave that keeps coming skips a turn.

**First stretch**

1. The first [Businessman](../units/businessman.md) of the game, then a [thug](../units/thug.md) from the right.
2. Two thugs: a slow one in front and one rushing from behind.
3. [Shorty](../units/shorty.md) on patrol and a Businessman on the phone.
4. A [Black Belt](../units/black-belt.md) holds the view. Beat him to earn the first restart point.

**Second stretch**

1. A Businessman, then a thug who rushes out from behind the armoured van.
2. A conference call: two Businessmen at once.
3. The first [Bruiser](../units/bruiser.md) of the game holds the view alone. Beat him to earn the second restart point.

**Third stretch**

1. Shorty on patrol again, with a thug.
2. Slow thugs keep coming until near the end.
3. A last Shorty and a last Businessman close the street.

## What makes it hard

The Bruiser's belly costs half your teeth and puts you on your back. Both blows work on him: the uppercut sends him sliding, and the slap is quick but costs him little. The uppercut starts with a crouch, so don't begin one when he is already charging. The Black Belt is too low to hit while he rolls and shrugs off the low grab. Wait until he stands up.

## Special events

[Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md). A Businessman who is too far away for his briefcase sometimes throws his [phone](../units/brick-phone.md).

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
