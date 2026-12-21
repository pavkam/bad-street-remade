# Street Four

[Gameplay](../index.md) › [Streets](index.md)

![The Anchor Inn, hung with fishing nets and a life ring](../../../assets/graphics/panoramas/anchor-inn.png)

The docks: the Anchor Inn, the fish market, a tugboat, the ice house and a crane, ending at the basketball court sign. The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-four.ts](../../../src/streets/street-four.ts).

## At a glance

|                        |                                                                                                                                                                                                                                    |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock                  | A little under two and a half minutes                                                                                                                                                                                              |
| Restart points         | The start; one about a quarter of the way (half a minute); one about two thirds along (a bit more than that)                                                                                                                       |
| Up and Attack          | The overhead lift and throw                                                                                                                                                                                                        |
| Forward and Attack     | The two-handed punch                                                                                                                                                                                                               |
| Back and Attack        | The spinning kick                                                                                                                                                                                                                  |
| Shares its layout with | [Street Nine](street-nine.md)                                                                                                                                                                                                      |
| You meet               | [Thugs](../units/thug.md), [gorillas](../units/gorilla.md), [grannies](../units/granny.md), [bulldogs](../units/bulldog.md), a [Black Belt](../units/black-belt.md), [Shorty](../units/shorty.md), [Bruisers](../units/bruiser.md) |

## How it plays

The lists give the order of the script. A walker called while both places on the street are taken [is skipped](encounters.md#room-on-the-street), so you won't always meet everyone.

**First stretch**

1. A rushing thug from the left and a [gorilla](../units/gorilla.md).
2. [Granny](../units/granny.md) with a gorilla, another gorilla, then a [bulldog](../units/bulldog.md).
3. A second granny with a gorilla, then one more gorilla.
4. A [Black Belt](../units/black-belt.md) holds the view. After he falls, [Shorty](../units/shorty.md) has to walk on before the restart point counts, so a life lost in that gap sends you back to the start.

**Second stretch**

1. A granny from the left, then gorillas that keep coming until you move on.
2. A bulldog with a granny; a thug, then thugs that keep rushing; a bulldog with a slow thug.
3. Guard fight: a gorilla and a [Bruiser](../units/bruiser.md). Only the Bruiser holds the view. This earns the second restart point.

**Third stretch**

1. [Shorty](../units/shorty.md) and a rushing thug, then [Granny](../units/granny.md).
2. Slow thugs keep coming for a while, then one more thug.
3. The final [Bruiser](../units/bruiser.md).

## What makes it hard

Gorilla after gorilla. Your overhead lift can't move a Bruiser: trying it puts you on the floor.

## Special events

[Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md). The gorillas here don't throw bananas.

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
