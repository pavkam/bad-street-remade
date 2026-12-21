# Street Seven

[Gameplay](../index.md) › [Streets](index.md)

![Wrecked cars behind a chain fence with a lit workshop](../../../assets/graphics/panoramas/junk-cars.png)

The scrapyard, the breaker yard, a magnet full of pots and a tyre shop, on the way to the fair. The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-seven.ts](../../../src/streets/street-seven.ts).

## At a glance

|                        |                                                                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock                  | A little over two minutes                                                                                                                                  |
| Restart points         | The start, and one about two fifths of the way (half a minute)                                                                                             |
| Up and Attack          | The grab and swing                                                                                                                                         |
| Forward and Attack     | The knee drive                                                                                                                                             |
| Back and Attack        | Nothing: the spinning kick is gone from here on                                                                                                            |
| Shares its layout with | [Street Two](street-two.md)                                                                                                                                |
| You meet               | [grannies](../units/granny.md), [thugs](../units/thug.md), [gorillas](../units/gorilla.md), [Shorty](../units/shorty.md), a [Bruiser](../units/bruiser.md) |

## How it plays

The lists give the order of the script. A walker called while both places on the street are taken [is skipped](encounters.md#room-on-the-street), so you won't always meet everyone.

**First stretch**

1. Two grannies, one from each side.
2. Slow thugs keep coming until you move on.
3. A patrolling [gorilla](../units/gorilla.md) holds the view, and thugs keep joining for as long as it stands. Beat it to earn the restart point.

**Second stretch**

1. [Shorty](../units/shorty.md) and [a granny](../units/granny.md).
2. Slow thugs keep coming until the far end.
3. A gorilla, a [Bruiser](../units/bruiser.md) and a last granny close the street.

## What makes it hard

The guard fight never runs out of thugs while the gorilla lives, so go for the gorilla. Bananas come at you from a distance.

## Special events

The gorillas here throw [bananas](../units/banana.md). [Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md).

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
