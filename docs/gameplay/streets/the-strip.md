# The Strip

[Gameplay](../index.md) › [Streets](index.md)

![A night club with a neon flamingo over its red doors](../../../assets/graphics/panoramas/club-flamingo.png)

Neon at night on wet paving: a club under a flamingo, a row of bars, a disco, an all-night diner, a tattoo parlour, a cab rank and a casino, ending at the sign for the scrapyard on [Street Seven](street-seven.md). You reach it after [Street Six](street-six.md). The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [the-strip.ts](../../../src/streets/the-strip.ts).

## At a glance

|                    |                                                                                                                                                                                                 |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock              | Five minutes                                                                                                                                                                                    |
| Restart points     | The start; one about a fifth of the way (a minute); one about halfway (two minutes and ten seconds)                                                                                             |
| Up and Attack      | The ear clap                                                                                                                                                                                    |
| Forward and Attack | The dust kick                                                                                                                                                                                   |
| Back and Attack    | The spinning kick                                                                                                                                                                               |
| You meet           | [thugs](../units/thug.md), [Granny](../units/granny.md), [Street girls](../units/street-girl.md), [Pimps](../units/pimp.md), [Dribblers](../units/dribbler.md), [gorillas](../units/gorilla.md) |

The time beside a restart point is what it takes off the clock.

## How it plays

The lists give the order of the script. With two others already on the street, the next one [waits for room](encounters.md#when-an-entrance-is-blocked), and a wave that keeps coming skips a turn.

**First stretch**

1. A [thug](../units/thug.md) and [Granny](../units/granny.md), both from the right.
2. Two [Street girls](../units/street-girl.md), one from each side.
3. The first [Pimp](../units/pimp.md) of the game, with a [Dribbler](../units/dribbler.md).
4. A [gorilla](../units/gorilla.md) holds the view. Beat it to earn the first restart point.

**Second stretch**

1. A Street girl and a patrolling gorilla.
2. Granny from the left and a thug from the right.
3. A second Pimp, and one of his girls from the left.
4. The bouncer holds the view. The bouncer is another gorilla. Beat it to earn the second restart point.

**Third stretch**

1. A Dribbler.
2. Thugs keep coming until near the end.
3. A last Pimp and a last girl close the street.

## What makes it hard

Neither blow suits everybody. The dust kick does nothing to a gorilla. The Dribbler's head is out of reach of both the ear clap and the dust kick, and he answers either with the ball in your face. The spinning kick works on both of them. Leave a Pimp standing and he keeps calling girls in, so put him down first.

## Special events

The patrolling gorilla throws [bananas](../units/banana.md). The two guards don't. There are no bombs, hearts or motorcycles.

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
