# Biker

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A rider in black leathers on a red motorcycle](../../../assets/graphics/sprites/biker/ride-leaning-forward.png)

Red helmet, red bike, no interest in conversation. See the [sprites](../../../assets/graphics/sprites/biker/). The rules live in [biker.ts](../../../src/units/enemies/biker.ts).

## Health

One good kick is enough. The motorcycle needs the whole street, so he only comes in when nobody else is in the way. How long he stays away after a hit is `RETURN_WAIT_MS` in the file above.

## How he moves and decides

After a moment with the engine sound he tears in from the left, far faster than anyone on foot. When he hits you he bounces away and rides out of the picture. He waits there for a moment, so you have time to stand up, then turns round and tries again from the other side.

## Attacks

| Attack           | Reach                  | What it costs you                           |
| ---------------- | ---------------------- | ------------------------------------------- |
| Running you down | Along the whole street | Half your teeth, and you slide to the floor |

## What your moves do

Only the jumping kick touches him, and every street he rides on has it. He flies off, crashes at the edge of the screen and you score 500. Everything else you have there goes past him.

## Leaving and dying

He leaves when kicked off. If the street calls time he rides on out of the picture and does not come back; get out of his way or he still runs you over.

## Face, sounds and words

His portrait is his own. You hear the engine before he rides in and again when he comes back, a shove when he is kicked and a blast as he crashes. He is too fast to chat.

## Where you meet them

In the order of the route: [Five](../streets/index.md#street-five), [Ten](../streets/index.md#street-ten) and [the Plaza](../streets/the-plaza.md).
