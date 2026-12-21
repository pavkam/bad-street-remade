# Street Three

[Gameplay](../index.md) › [Streets](index.md)

![A tiled laundromat with a big WASH sign and foam pouring from a shutter](../../../assets/graphics/panoramas/laundromat.png)

Past a laundromat, a heap of lost socks, a duck mural and the dryers, towards the docks. The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-three.ts](../../../src/streets/street-three.ts).

## At a glance

|                        |                                                                                                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clock                  | A little under two and a half minutes                                                                                                                           |
| Restart points         | The start; one about a quarter of the way (half a minute); one a bit past halfway (a bit more than that)                                                        |
| Up and Attack          | The rising low blow                                                                                                                                             |
| Forward and Attack     | The turning knee                                                                                                                                                |
| Back and Attack        | The spinning kick                                                                                                                                               |
| Shares its layout with | [Street Eight](street-eight.md)                                                                                                                                 |
| You meet               | [Thugs](../units/thug.md), [grannies](../units/granny.md), [Shorty](../units/shorty.md), [bulldogs](../units/bulldog.md), [Black Belts](../units/black-belt.md) |

## How it plays

The lists give the order of the script. A walker called while both places on the street are taken [is skipped](encounters.md#room-on-the-street), so you won't always meet everyone.

**First stretch**

1. Two thugs rush in, one from each side.
2. [Shorty](../units/shorty.md) with a thug.
3. A thug and [a granny](../units/granny.md), then another granny from the left with a thug.
4. Guard fight: thugs rush from both sides. The view waits only for the ones that came from the right. This earns the first restart point.

**Second stretch**

1. A rushing thug and a [bulldog](../units/bulldog.md); then a patrol with a second bulldog.
2. A thug, then a granny with a patrolling thug, then [Shorty](../units/shorty.md) with a bulldog.
3. A [Black Belt](../units/black-belt.md) holds the view. Beat him to earn the second restart point.

**Third stretch**

1. Two thugs and a granny.
2. Rushing thugs keep coming until you reach the last landmark.
3. A granny and a final [Black Belt](../units/black-belt.md) close the street.

## What makes it hard

Attacks from both sides, bulldogs under your punches and two Black Belts, who shrug off the low grab.

## Special events

[Shorty](../units/shorty.md) can drop a [bomb](../units/bomb.md) or a [heart](../units/flying-heart.md).

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
