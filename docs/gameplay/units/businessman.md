# Businessman

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A man in a brown suit](../../../assets/graphics/sprites/businessman/walk-long-stride.png)

He never hangs up. A briefcase in one hand, a phone the size of a brick in the other, and no time for you. See the [sprites](../../../assets/graphics/sprites/businessman/). The rules live in [businessman.ts](../../../src/units/enemies/businessman.ts).

His pictures are stand-ins for now: the [Thug](thug.md)'s drawings in a brown suit, until his own are drawn.

## Health

Low, like a thug from the left. The exact value is `health` in the file above.

## How he moves and decides

He walks straight at you at a thug's pace. Each stride he looks where you are. Within reach he stops and swings the briefcase, then steps back two strides to line up the next swing. From farther away he sometimes stops, winds up and throws his [phone](brick-phone.md) instead, then walks on. He has another phone.

## Attacks

| Attack    | Reach          | What it costs you |
| --------- | -------------- | ----------------- |
| Briefcase | Close          | A couple of teeth |
| Phone     | Across the way | A tooth           |

## What your moves do

Every attack that works on a [thug](thug.md) works on him the same way. One difference: let go of him after a knee drive and the briefcase comes down before you have stepped away.

## Leaving and dying

Out of fangs, he lies still and disappears. He has no time limit of his own, but the street can call time and then he walks off.

## Face, sounds and words

He has his own face on the panel (a stand-in too). The briefcase swishes like a thug's swing and the phone whistles like Granny's purse, until he has sounds of his own. His small talk is curt: `hmph`, `meh`, `nope`, `rude`.

## Where

[Bank Row](../streets/index.md), where the offices are.
