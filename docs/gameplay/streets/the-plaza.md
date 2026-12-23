# The Plaza

[Gameplay](../index.md) › [Streets](index.md)

![A floodlit arch with a boxing glove on top, flags and fireworks at night](../../../assets/graphics/panoramas/plaza-arch.png)

The last street: the city's square at night, dressed for a celebration. A floodlit arch, a grand hotel, a fountain with a boxer's statue, city hall, a grandstand and a row of statues lead to a winner's podium. You reach it after [Street Ten](street-ten.md). The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [the-plaza.ts](../../../src/streets/the-plaza.ts).

## At a glance

|                    |                                                                                                                                                                                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Clock              | Five minutes and twenty seconds                                                                                                                                                                                                                                                |
| Restart points     | The start; one about a fifth of the way (a minute); one about halfway (two minutes and ten seconds)                                                                                                                                                                            |
| Up and Attack      | The jumping kick                                                                                                                                                                                                                                                               |
| Forward and Attack | The dust kick                                                                                                                                                                                                                                                                  |
| Back and Attack    | The spinning kick                                                                                                                                                                                                                                                              |
| You meet           | [thugs](../units/thug.md), [Black Belts](../units/black-belt.md), [Businessmen](../units/businessman.md), [Dribblers](../units/dribbler.md), [Bruisers](../units/bruiser.md), [a Pimp](../units/pimp.md), [Street girls](../units/street-girl.md), [Bikers](../units/biker.md) |

The time beside a restart point is what it takes off the clock.

## How it plays

The lists give the order of the script. With two others already on the street, the next one [waits for room](encounters.md#when-an-entrance-is-blocked), and a wave that keeps coming skips a turn.

**First stretch**

1. Two [thugs](../units/thug.md) from the right.
2. A patrolling [Black Belt](../units/black-belt.md) and a [Businessman](../units/businessman.md) leaving the hotel.
3. A [Dribbler](../units/dribbler.md) with a thug.
4. A [Bruiser](../units/bruiser.md) holds the view. Beat him to earn the first restart point.

**Second stretch**

1. A thug, and a [Pimp](../units/pimp.md) on the hotel steps.
2. [Bikers](../units/biker.md) keep riding in until you move on.
3. Once the last rider has left, a Black Belt holds the view. Beat him to earn the second restart point.

**Third stretch**

1. A Dribbler, and a [Street girl](../units/street-girl.md) from the left.
2. Bikers keep riding in until near the end.
3. Once the last rider has left, a last Bruiser and a last Businessman come out. Beat them and reach the gate.

## What makes it hard

A motorcycle fills the whole street, and only the jumping kick throws its rider. The dust kick does nothing to a rider, and the Dribbler answers it with the ball in your face. After all that, a Bruiser and a Businessman still stand between you and the podium.

## Special events

Two waves of [motorcycles](../units/biker.md). There are no bombs or hearts, so look after your teeth.

Clear this street and you have won. The wall says **YOU WON**, [the brawler stands on the podium](../../../assets/graphics/won.png) with the cup and the Cat on his head, and your score goes to the [high scores](../scoring.md#high-scores).

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
