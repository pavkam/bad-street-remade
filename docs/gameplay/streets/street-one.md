# Street One

[Gameplay](../index.md) › [Streets](index.md)

![A brick pizza shop with a striped awning](../../../assets/graphics/panoramas/pizza-shop.png)

A warm-up past a pizza shop, a newsstand, a deli, washing lines, a barber and a video arcade, ending at the sign for the zoo. The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-one.ts](../../../src/streets/street-one.ts).

## At a glance

|                    |                                                                                                           |
| ------------------ | --------------------------------------------------------------------------------------------------------- |
| Clock              | Five minutes and twenty seconds                                                                           |
| Restart points     | The start; one about a sixth of the way (a minute); one just before halfway (two minutes and ten seconds) |
| Up and Attack      | The punching combination                                                                                  |
| Forward and Attack | The headbutt                                                                                              |
| Back and Attack    | The spinning kick                                                                                         |
| You meet           | [thugs](../units/thug.md), [Granny](../units/granny.md), [bulldogs](../units/bulldog.md)                  |

The time beside a restart point is what it takes off the clock.

## How it plays

The lists give the order of the script. With two others already on the street, the next one [waits for room](encounters.md#when-an-entrance-is-blocked), and a wave that keeps coming skips a turn.

**First stretch**

1. A [thug](../units/thug.md) walks in from the right, then another once the view has moved on.
2. Another thug comes with [Granny](../units/granny.md).
3. Guard fight at the newsstand: a rushing thug. The street moves again when no thug that came from the right is left. This earns the first restart point.

**Second stretch**

1. A thug, then a patrolling thug with Granny coming from the left by the deli.
2. A loose [bulldog](../units/bulldog.md) with a slow thug behind it.
3. Guard fight at the barber's: a thug rushes in from each side. The view waits only for the one from the right. This earns the second restart point.

**Third stretch**

1. A thug from the right, then a patrol from the left.
2. Granny from the left, a thug from the right and a bulldog.
3. The bulldog has to be gone before the last, slow thug walks on. Beat him and reach the gate.

At most new landmarks, the enemies already there are told to leave, so you can walk on past stragglers.

## What makes it hard

It isn't very. Enemies here close in from the shortest distance of any street. The bulldog is the main surprise: it bites in mid-leap and most of your upright blows sail over it. Use Down and Attack.

## Special events

None. There are no bombs, hearts or motorcycles here.

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
