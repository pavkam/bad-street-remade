# Street Nine

[Gameplay](../index.md) › [Streets](index.md)

![A boarded-up funhouse with a giant clown face for a door](../../../assets/graphics/panoramas/funhouse.png)

The fairground: funhouse, ticket booth, big wheel, carousel, prize booth and hall of mirrors, ending at the noodle sign. You reach it after [Street Seven](street-seven.md), while the panel reads Stage Eight on a run from the start. The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-nine.ts](../../../src/streets/street-nine.ts).

## At a glance

|                        |                                                                                                                                                                                                                                    |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock                  | A little under two and a half minutes                                                                                                                                                                                              |
| Restart points         | The start; one about a quarter of the way (half a minute); one about two thirds along (a bit more than that)                                                                                                                       |
| Up and Attack          | The overhead lift and throw                                                                                                                                                                                                        |
| Forward and Attack     | The two-handed punch                                                                                                                                                                                                               |
| Back and Attack        | Nothing: the spinning kick is gone from here on                                                                                                                                                                                    |
| Shares its layout with | [Street Four](street-four.md)                                                                                                                                                                                                      |
| You meet               | [gorillas](../units/gorilla.md), [Black Belts](../units/black-belt.md), [grannies](../units/granny.md), [thugs](../units/thug.md), [Shorty](../units/shorty.md), [Bruisers](../units/bruiser.md), a [bulldog](../units/bulldog.md) |

## How it plays

The lists give the order of the script. A walker called while both places on the street are taken [is skipped](encounters.md#room-on-the-street), so you won't always meet everyone.

**First stretch**

1. Two [gorillas](../units/gorilla.md) open the street.
2. A [Black Belt](../units/black-belt.md) with a granny, more Black Belts, and a thug.
3. A patrolling gorilla holds the view. Black Belts keep arriving for as long as it stands. The earlier enemies are not sent away for this fight, so stragglers can join it.

**Second stretch**

1. A Black Belt, then patrolling gorillas that keep coming until you move on.
2. [Shorty](../units/shorty.md) and a thug.
3. Guard fight: two [Bruisers](../units/bruiser.md) and a gorilla. You must clear the Bruisers, and the gorilla too if it outlasts them.

**Third stretch**

1. A thug, [Granny](../units/granny.md), a [bulldog](../units/bulldog.md) and [Shorty](../units/shorty.md).
2. Black Belts keep coming until the far end.
3. A Black Belt, a [Bruiser](../units/bruiser.md) and a thug close the street.

## What makes it hard

The longest and most crowded street: a guard fight with constant Black Belt reinforcements, then two heavyweights and a gorilla at once. Don't try to lift a Bruiser.

## Special events

The gorillas here throw [bananas](../units/banana.md). [Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md).

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
