# Street Two

[Gameplay](../index.md) › [Streets](index.md)

![A park with a bent lamp post, a full bin and a bench](../../../assets/graphics/panoramas/park-bench.png)

A walk through the park, past the zoo gate with its bent bars and a snack cart, ending at the laundromat sign. The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-two.ts](../../../src/streets/street-two.ts).

## At a glance

|                        |                                                                                                                            |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Clock                  | A little under two and a half minutes                                                                                      |
| Restart points         | The start, and one about two fifths of the way, which costs half a minute                                                  |
| Up and Attack          | The grab and swing                                                                                                         |
| Forward and Attack     | The knee drive                                                                                                             |
| Back and Attack        | The spinning kick                                                                                                          |
| Shares its layout with | [Street Seven](street-seven.md)                                                                                            |
| You meet               | [Thugs](../units/thug.md), [Granny](../units/granny.md), [Shorty](../units/shorty.md), two [gorillas](../units/gorilla.md) |

## How it plays

The lists give the order of the script. A walker called while both places on the street are taken [is skipped](encounters.md#room-on-the-street), so you won't always meet everyone.

**From the start**

1. A [thug](../units/thug.md) and [Granny](../units/granny.md) come in together.
2. Patrolling thugs keep coming until you move the view on.
3. A rushing thug, then [Shorty](../units/shorty.md) with a thug escort, then more thugs.
4. The first [gorilla](../units/gorilla.md) holds the view. Beat it to earn the restart point.

**Second stretch**

1. Thugs rush and patrol from both sides.
2. [Shorty](../units/shorty.md) returns, and thugs keep rushing in until you get near the end.
3. A last gorilla arrives. The street clears once it and everything else has left.

## What makes it hard

Long runs of thugs that only stop when you push forward. Standing still to beat each one can keep a wave going. The gorillas swing hard.

## Special events

[Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md). The gorillas here don't throw bananas; that starts on [Street Seven](street-seven.md) and [Street Nine](street-nine.md).

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
