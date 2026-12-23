# Street Four

[Gameplay](../index.md) › [Streets](index.md)

![The Anchor Inn, hung with fishing nets and a life ring](../../../assets/graphics/panoramas/anchor-inn.png)

The docks: the Anchor Inn, a bait shop, the fish market, a tugboat, a crab shack, the ice house, a crane and the ferry booth, ending at the basketball court sign. The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-four.ts](../../../src/streets/street-four.ts).

## At a glance

|                    |                                                                                                                                                                                                                                                                  |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock              | Five minutes                                                                                                                                                                                                                                                     |
| Restart points     | The start; one a bit over a fifth of the way (a minute); one about halfway (two minutes and ten seconds)                                                                                                                                                         |
| Up and Attack      | The overhead lift and throw                                                                                                                                                                                                                                      |
| Forward and Attack | The two-handed punch                                                                                                                                                                                                                                             |
| Back and Attack    | The spinning kick                                                                                                                                                                                                                                                |
| You meet           | [thugs](../units/thug.md), [gorillas](../units/gorilla.md), [Granny](../units/granny.md), [bulldogs](../units/bulldog.md), [the Cat](../units/cat.md), [the Cat lady](../units/cat-lady.md), [Black Belts](../units/black-belt.md), [Shorty](../units/shorty.md) |

The time beside a restart point is what it takes off the clock.

## How it plays

The lists give the order of the script. With two others already on the street, the next one [waits for room](encounters.md#when-an-entrance-is-blocked), and a wave that keeps coming skips a turn.

**First stretch**

1. A rushing [thug](../units/thug.md) from the left and a [gorilla](../units/gorilla.md).
2. [Granny](../units/granny.md) with a slow thug, another thug from the left, then a [bulldog](../units/bulldog.md).
3. A runaway [Cat](../units/cat.md) with the [Cat lady](../units/cat-lady.md) after it.
4. A second granny with a gorilla, then one more thug.
5. A [Black Belt](../units/black-belt.md) holds the view. After he falls, [Shorty](../units/shorty.md) has to walk on before the restart point counts, so a life lost in that gap sends you back to the start.

**Second stretch**

1. A granny from the left, then gorillas that keep coming until you move on.
2. A bulldog with a granny; a thug, then thugs that keep rushing; a bulldog with a slow thug.
3. Guard fight: a gorilla with a thug at his side. Only the gorilla holds the view. This earns the second restart point.

**Third stretch**

1. Shorty and a rushing thug, then Granny.
2. A gorilla and a bulldog on the quay.
3. Slow thugs keep coming for a while, then one more thug.
4. The final Black Belt.

## What makes it hard

The most mixed street so far. The Cat goes for your face and the lady only wants it back, so there is a lot going on that you should not hit.

## Special events

[Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md). The Cat lady catches her Cat if they meet. The gorillas here don't throw bananas.

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
