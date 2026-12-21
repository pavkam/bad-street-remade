# Street One

[Gameplay](../index.md) › [Streets](index.md)

![A brick pizza shop with a striped awning](../../../assets/graphics/panoramas/pizza-shop.png)

A warm-up past a pizza shop, a fire escape, washing lines and brownstones, ending at the sign for the zoo. The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-one.ts](../../../src/streets/street-one.ts).

## At a glance

|                        |                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| Clock                  | About two and a half minutes, the most generous on the route                              |
| Restart points         | The start, and one about a third of the way, which costs half a minute                    |
| Up and Attack          | The punching combination                                                                  |
| Forward and Attack     | The headbutt                                                                              |
| Back and Attack        | The spinning kick                                                                         |
| Shares its layout with | [Street Six](street-six.md)                                                               |
| You meet               | [Thugs](../units/thug.md), [Granny](../units/granny.md), a [bulldog](../units/bulldog.md) |

## How it plays

The lists give the order of the script. A walker called while both places on the street are taken [is skipped](encounters.md#room-on-the-street), so you won't always meet everyone.

**From the start**

1. A [thug](../units/thug.md) walks in from the right, then another once the view has moved on.
2. About halfway to the gate, another thug comes with [Granny](../units/granny.md).
3. A patrolling thug follows.
4. A guard fight holds the view: a rushing thug. The street moves again when no thug that came from the right is left. This earns the restart point.

**Second stretch**

1. A thug from the right, then a patrol from the left.
2. [Granny](../units/granny.md) comes from the left with a thug from the right and the [bulldog](../units/bulldog.md).
3. The bulldog has to be gone before the last, slow thug walks on. Beat him and reach the gate.

At most new landmarks, the enemies already there are told to leave, so you can walk on past stragglers.

## What makes it hard

It isn't very. Enemies here close in from the shortest distance of any street. The bulldog is the main surprise: it bites in mid-leap and most of your upright blows sail over it. Use Down and Attack.

## Special events

None. There are no bombs, hearts or motorcycles here.

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
