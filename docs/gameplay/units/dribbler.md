# Dribbler

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A very tall player in a red vest with a basketball](../../../assets/graphics/sprites/dribbler/dribble-ball-by-knee.png)

All legs, long locks and one basketball he will not share politely. See the [sprites](../../../assets/graphics/sprites/dribbler/). The rules live in [dribbler.ts](../../../src/units/enemies/dribbler.ts).

## Health

High: of those you can wear down, only the [Pimp](pimp.md) has as many fangs. He is tall, so he needs room overhead to come in. The exact value is `health` in the file above, and his patience is `THROW_AT_ONCE_PERCENT`.

## How he moves and decides

He dribbles in until he is well onto the screen, usually throws at once (now and then takes a couple more strides first), turns away, then starts over. A low grab, jumping kick or spinning kick can make him retreat.

## Attacks

The [thrown basketball](basketball.md): fast, dropping as it flies, and worth four teeth.

He is also too tall to be had by the head. Try the ear clap or a kick of dirt on him and nothing happens to him at all: he looks down, lifts the ball and puts it straight in your face. That one flies level, cannot be ducked from close by, and costs half of what a ball he throws on his own does.

## What your moves do

Which street gives which move is in the [attack table](player.md#attacks-by-street).

| Your move     | What happens                                                              |
| ------------- | ------------------------------------------------------------------------- |
| Jumping kick  | Loses a little and skids                                                  |
| Piledriver    | Is hoisted, dropped on the head and stays down a while                    |
| Ear clap      | Nothing: his head is out of reach, and you get the ball in your face      |
| Dust kick     | Nothing: his eyes are out of reach, and you get the ball in your face     |
| Spinning kick | Is knocked skidding                                                       |
| Low grab      | Is shoved to the floor and stays there while you hold, with no teeth lost |

The headbutt and the knee drive do nothing to him either, but you never have them where he plays.

## Leaving and dying

Out of fangs, he lies still and disappears. He has no time limit of his own and keeps coming back with the ball, but the street can call time and then he hurries off to the left.

## Face, sounds and words

His portrait is his own. You hear his ball bounce as he walks, and rush off when he throws it. Small talk: "oi", "meh", "ha", "huh", "yikes", "bruh", "zoinks".

## Where you meet them

In the order of the route: [Five](../streets/index.md#street-five), [the Strip](../streets/the-strip.md), [Ten](../streets/index.md#street-ten) and [the Plaza](../streets/the-plaza.md).
