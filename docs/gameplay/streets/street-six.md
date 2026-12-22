# Street Six

[Gameplay](../index.md) › [Streets](index.md)

![The Ritz cinema lit up at night beside torn film posters](../../../assets/graphics/panoramas/cinema.png)

A night out: the Ritz, a moonlit alley and the projection booth, ending at the sign for [the Strip](index.md#bank-row-the-strip-bingo-avenue-and-the-plaza). You reach it after Bank Row. The picture shows the opening block; the [scenery notes](../../../assets/graphics/panoramas/README.md) list the rest. The script is [street-six.ts](../../../src/streets/street-six.ts).

## At a glance

|                        |                                                                                                                                     |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Clock                  | Just under two minutes, the shortest on the route                                                                                   |
| Restart points         | The start, and one about a third of the way (half a minute)                                                                         |
| Up and Attack          | The punching combination                                                                                                            |
| Forward and Attack     | The headbutt                                                                                                                        |
| Back and Attack        | Nothing: the spinning kick is gone from here on                                                                                     |
| Shares its layout with | [Street One](street-one.md)                                                                                                         |
| You meet               | [Thugs](../units/thug.md), [grannies](../units/granny.md), a [bulldog](../units/bulldog.md), a [Black Belt](../units/black-belt.md) |

## How it plays

The lists give the order of the script. A walker called while both places on the street are taken [is skipped](encounters.md#room-on-the-street), so you won't always meet everyone.

**First stretch**

1. Two thugs, one from each side.
2. [Granny](../units/granny.md) from the left, then slow thugs that keep coming until you move on.
3. One more thug. No fight holds the view here; the restart point simply follows the wave.

**Second stretch**

1. A [bulldog](../units/bulldog.md) and [another granny](../units/granny.md).
2. Thugs keep coming until you reach the far end.
3. A [Black Belt](../units/black-belt.md) arrives and thugs keep joining him for as long as he stands. Beat him to end the wave.

The view never stops for a guard fight on this street.

## What makes it hard

A tight clock, and endless thugs until you deal with the Black Belt. Your punching combination does nothing to him: use the headbutt. From this street on your jump momentum fades faster and there's no spinning kick to cover your back.

## Special events

None. There are no bombs, hearts or motorcycles. If you arrive carrying a restart point from [Street Ten](street-ten.md) or [Street Five](street-five.md) that this street doesn't have, it opens at the start with the clock noticeably shorter.

The clock setting is `timeLimitSeconds` and each restart's cost is `timePenaltySeconds`, both in the script. See [checkpoints](checkpoints.md) for how restarting works and [encounters](encounters.md) for waves and guard fights.
