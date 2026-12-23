# Street Nine

[Gameplay](../index.md) › [Streets](index.md)

![A boarded-up funhouse with a giant clown face for a door](../../../assets/graphics/panoramas/funhouse.png)

The fairground: funhouse, a strongman's bell, candy floss, the big wheel, a ghost train, the carousel, a duck shoot, the dodgems and the hall of mirrors, ending at the noodle sign. You reach it after [Street Seven](street-seven.md). The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-nine.ts](../../../src/streets/street-nine.ts).

## At a glance

|                    |                                                                                                                                                                                                                                                                      |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock              | Five minutes                                                                                                                                                                                                                                                         |
| Restart points     | The start; one about a fifth of the way (a minute); one about halfway (two minutes and ten seconds)                                                                                                                                                                  |
| Up and Attack      | The uppercut                                                                                                                                                                                                                                                         |
| Forward and Attack | The turning knee                                                                                                                                                                                                                                                     |
| Back and Attack    | The spinning kick                                                                                                                                                                                                                                                    |
| You meet           | [gorillas](../units/gorilla.md), [Black Belts](../units/black-belt.md), [Granny](../units/granny.md), [thugs](../units/thug.md), [Shorty](../units/shorty.md), [Bruisers](../units/bruiser.md), [a bulldog](../units/bulldog.md), [the Old man](../units/old-man.md) |

The time beside a restart point is what it takes off the clock.

## How it plays

The lists give the order of the script. With two others already on the street, the next one [waits for room](encounters.md#when-an-entrance-is-blocked), and a wave that keeps coming skips a turn.

**First stretch**

1. Two [gorillas](../units/gorilla.md) open the street.
2. A [Black Belt](../units/black-belt.md) with a [granny](../units/granny.md), more Black Belts, and a [thug](../units/thug.md).
3. A patrolling gorilla holds the view. Black Belts keep arriving for as long as it stands. The earlier enemies are not sent away for this fight, so stragglers can join it.

**Second stretch**

1. A Black Belt, then patrolling gorillas that keep coming until you move on.
2. [Shorty](../units/shorty.md) and a thug.
3. Guard fight: two [Bruisers](../units/bruiser.md) and a gorilla. You must clear the Bruisers, and the gorilla too if it outlasts them.

**Third stretch**

1. A thug, Granny, a [bulldog](../units/bulldog.md) and Shorty.
2. A gorilla throwing bananas on the midway while the [Old man](../units/old-man.md) visits the fair.
3. Black Belts keep coming until the far end.
4. A Black Belt, a Bruiser and a thug close the street.

## What makes it hard

One of the two longest streets, and a crowded one: a guard fight with constant Black Belt reinforcements, then two heavyweights and a gorilla at once.

## Special events

The gorillas here throw [bananas](../units/banana.md). [Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md).

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
