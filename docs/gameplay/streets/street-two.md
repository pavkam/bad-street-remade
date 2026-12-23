# Street Two

[Gameplay](../index.md) › [Streets](index.md)

![A park with a bent lamp post, a full bin and a bench](../../../assets/graphics/panoramas/park-bench.png)

A walk through the park, past chess tables and a duck pond to the zoo gate, then the bent bars, the monkey house and an ice-cream van, ending at the laundromat sign. The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-two.ts](../../../src/streets/street-two.ts).

## At a glance

|                    |                                                                                                                                                            |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock              | Five minutes                                                                                                                                               |
| Restart points     | The start; one about a fifth of the way (a minute); one halfway (two minutes and ten seconds)                                                              |
| Up and Attack      | The grab and swing                                                                                                                                         |
| Forward and Attack | The knee drive                                                                                                                                             |
| Back and Attack    | The spinning kick                                                                                                                                          |
| You meet           | [thugs](../units/thug.md), [the Old man](../units/old-man.md), [Granny](../units/granny.md), [Shorty](../units/shorty.md), [gorillas](../units/gorilla.md) |

The time beside a restart point is what it takes off the clock.

## How it plays

The lists give the order of the script. With two others already on the street, the next one [waits for room](encounters.md#when-an-entrance-is-blocked), and a wave that keeps coming skips a turn.

**First stretch**

1. A [thug](../units/thug.md), and the [Old man](../units/old-man.md) out for his stroll.
2. Patrolling thugs keep coming until you move the view on.
3. A rushing thug with [Granny](../units/granny.md) by the pond, then [Shorty](../units/shorty.md) with a thug escort.
4. Guard fight at the zoo gate: a thug rushes in from each side. The view waits only for the one from the right. This earns the first restart point.

**Second stretch**

1. A thug, then a patrolling thug while the Old man comes from the left.
2. One more rushing thug.
3. The first [gorilla](../units/gorilla.md) holds the view at the bent bars. Beat it to earn the second restart point.

**Third stretch**

1. Thugs rush and patrol from both sides.
2. Shorty returns, and thugs keep rushing in until you get near the end.
3. A last rushing thug and a gorilla. The street clears once the gorilla and everything else has left.

## What makes it hard

Long runs of thugs that only stop when you push forward. Standing still to beat each one can keep a wave going. The gorillas swing hard, and the Old man is one to walk around, not to hit.

## Special events

[Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md). The gorillas here don't throw bananas.

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
