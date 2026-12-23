# Street Six

[Gameplay](../index.md) › [Streets](index.md)

![The Ritz cinema lit up at night beside torn film posters](../../../assets/graphics/panoramas/cinema.png)

A night out: the Ritz and its sold-out box office, a moonlit alley, a popcorn stand, the projection booth and the stage door, ending at the sign for [the Strip](index.md#bank-row-the-strip-bingo-avenue-and-the-plaza). You reach it after Bank Row. The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-six.ts](../../../src/streets/street-six.ts).

## At a glance

|                    |                                                                                                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock              | Four minutes, the shortest on the route                                                                                                                                    |
| Restart points     | The start; one about a sixth of the way (fifty seconds); one a bit before halfway (a minute and forty seconds)                                                             |
| Up and Attack      | The grab and swing                                                                                                                                                         |
| Forward and Attack | The headbutt                                                                                                                                                               |
| Back and Attack    | The spinning kick                                                                                                                                                          |
| You meet           | [thugs](../units/thug.md), [Granny](../units/granny.md), [a bulldog](../units/bulldog.md), [a Businessman](../units/businessman.md), [Black Belts](../units/black-belt.md) |

The time beside a restart point is what it takes off the clock.

## How it plays

The lists give the order of the script. A walker called while both places on the street are taken [is skipped](encounters.md#room-on-the-street), so you won't always meet everyone.

**First stretch**

1. Two [thugs](../units/thug.md), one from each side.
2. [Granny](../units/granny.md) from the left, then slow thugs that keep coming until you move on.
3. Guard fight at the box office: a thug rushes in from each side. The view waits only for the one from the right. This earns the first restart point.

**Second stretch**

1. A [bulldog](../units/bulldog.md) and a granny.
2. A [Businessman](../units/businessman.md) late for the film, then a thug.
3. A [Black Belt](../units/black-belt.md) holds the view at the popcorn stand. Beat him to earn the second restart point.

**Third stretch**

1. A bulldog and a granny at the stage door.
2. Thugs keep coming until you reach the far end.
3. A Black Belt arrives and thugs keep joining him for as long as he stands. Beat him to end the wave.

## What makes it hard

A tight clock, and endless thugs until you deal with the last Black Belt.

## Special events

None. There are no bombs, hearts or motorcycles.

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
