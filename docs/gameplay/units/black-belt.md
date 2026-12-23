# Black Belt

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A white-haired fighter in a white gi with a black belt](../../../assets/graphics/sprites/black-belt/guard-breath.png)

White hair, white pyjamas, black belt and a very dramatic guard. See the [sprites](../../../assets/graphics/sprites/black-belt/). The rules live in [black-belt.ts](../../../src/units/enemies/black-belt.ts).

## Health

Low, for all the drama. The exact values are `health` and `timeoutMilliseconds` in the file above, and how often he keeps rolling is `ROLL_INSTEAD_PERCENT`.

## How he moves and decides

He rolls about, far faster than you walk, and bumps whoever is in the way. Once close he usually stands and fires blasts from his hands (now and then he just keeps rolling). On a patrol he only presses that attack if you were not crouching with Down alone.

## Attacks

| Attack                              | Reach                       | What it costs you                         |
| ----------------------------------- | --------------------------- | ----------------------------------------- |
| Rolling bump                        | Close                       | A couple of teeth, and it spins you round |
| Diagonal and level blasts, in pairs | A short way in front of him | One or two teeth each                     |

If there is no room for a blast, he goes back to rolling.

## What your moves do

Which street gives which move is in the [attack table](player.md#attacks-by-street).

While he is rolling he is too low for any of your moves. Wait until he stands up; then the table below applies. The punching combination, the ear clap and the piledriver do nothing to him either, but you never have them where he fights.

| Your move               | What happens                                                           |
| ----------------------- | ---------------------------------------------------------------------- |
| Headbutt                | Is caught, butted and skids away                                       |
| Grab and swing          | Swings to and fro while you hold, then flies off; the throw hurts most |
| Knee drive              | Is held while your knee drains teeth round by round                    |
| Rising low blow         | Is knocked skidding                                                    |
| Turning knee            | Is flung up and over                                                   |
| Overhead lift and throw | Goes overhead into a fight cloud that drains teeth, then gets thrown   |
| Two-handed punch        | Is sent sliding a long way                                             |
| Jumping kick            | Loses a little and skids                                               |
| Slap                    | Loses a little and skids                                               |
| Uppercut                | Is sent sliding a long way                                             |
| Dust kick               | Stops and rubs both eyes for a moment, but only the first time         |
| Spinning kick           | Is knocked skidding                                                    |
| Low grab                | Nothing                                                                |

## Leaving and dying

Out of fangs, he lies still and disappears. After about a minute, or when the street calls time, he rolls off to the left and can still bump you on the way.

## Face, sounds and words

His portrait is his own. Each blast comes with a snap of his sleeve and a short shout. When his roll catches you, you are spun round three times to a dizzy [whirl](../music/effects.md#percussive-sounds). Small talk: "hmph", "meh", "ha", "wha", "yikes", "nope".

## Where you meet them

In the order of the route: [Three](../streets/index.md#street-three), [Four](../streets/index.md#street-four), [Bank Row](../streets/bank-row.md), [Six](../streets/index.md#street-six), [Nine](../streets/index.md#street-nine), [Eight](../streets/index.md#street-eight) and [the Plaza](../streets/the-plaza.md).
