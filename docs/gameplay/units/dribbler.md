# Dribbler

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A very tall player in a red vest with a basketball](../../../assets/graphics/sprites/dribbler/dribble-ball-by-knee.png)

All legs, long locks and one basketball he will not share politely. See the [sprites](../../../assets/graphics/sprites/dribbler/). The rules live in [dribbler.ts](../../../src/units/enemies/dribbler.ts).

## Health

High, the most of any opponent you can wear down on foot. He is tall, so he needs room overhead to come in. The exact value is `health` in the file above, and his patience is `THROW_AT_ONCE_PERCENT`.

## How he moves and decides

He dribbles in until he is well onto the screen, usually throws at once (now and then takes a couple more strides first), turns away, then starts over. A low grab, jumping kick or spinning kick can make him retreat.

## Attacks

The [thrown basketball](basketball.md): fast, wobbling up and down, and worth a big bite of teeth.

## What your moves do

| Your move (streets where you meet)                                                            | What happens                                                              |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Jumping kick ([Five](../streets/index.md#street-five), [Ten](../streets/index.md#street-ten)) | Loses a little and skids                                                  |
| Body slam ([Five](../streets/index.md#street-five), [Ten](../streets/index.md#street-ten))    | Is hoisted, dropped on the head and stays down a while                    |
| Spinning kick ([Five](../streets/index.md#street-five))                                       | Is knocked skidding                                                       |
| Low grab ([Five](../streets/index.md#street-five), [Ten](../streets/index.md#street-ten))     | Is shoved to the floor and stays there while you hold, with no teeth lost |

## Leaving and dying

Out of fangs, he lies still and disappears. He has no time limit of his own and keeps coming back with the ball, but the street can call time and then he walks off to the left.

## Face, sounds and words

His portrait is his own and he makes no sound of his own. Small talk: "oi", "meh", "lol", "huh", "yikes", "bruh", "zoinks".

## Where you meet them

Streets [Five](../streets/index.md#street-five) and [Ten](../streets/index.md#street-ten).
