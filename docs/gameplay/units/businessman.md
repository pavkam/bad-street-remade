# Businessman

[Gameplay](../index.md) › [Units](index.md) › [Enemies](enemies.md)

![A man in a brown suit](../../../assets/graphics/sprites/businessman/walk-long-stride.png)

He never hangs up. A briefcase in one hand, a phone the size of a brick in the other, and no time for you. See the [sprites](../../../assets/graphics/sprites/businessman/). The rules live in [businessman.ts](../../../src/units/enemies/businessman.ts).

He wears a pinstripe suit and a red tie, with the phone at his ear in his near hand and the briefcase in the other.

## Health

Low, like a thug from the left. The exact value is `health` in the file above.

## How he moves and decides

Whenever he sets off, walking in or back on his feet, he straightens up for a moment first. Then he walks straight at you at a thug's pace. Each stride he looks where you are. Within reach he stops and swings the briefcase, then steps back two strides to line up the next swing. From farther away he sometimes stops, winds up and throws his [phone](brick-phone.md) instead, then walks on. He has another phone.

## Attacks

| Attack    | Reach          | What it costs you |
| --------- | -------------- | ----------------- |
| Briefcase | Close          | A couple of teeth |
| Phone     | Across the way | A tooth           |

## What your moves do

Every attack that works on a [thug](thug.md) works on him the same way.

## Leaving and dying

Out of fangs, he lies still and disappears. He has no time limit of his own, but the street can call time and then he walks off.

## Face, sounds and words

He has his own face on the panel. The briefcase swooshes, thuds and clicks its clasp, and the phone rings as it flies. His small talk is curt: `hmph`, `meh`, `nope`, `rude`.

## Where

He first appears on Bank Row, where the offices are. In the order of the route: [Bank Row](../streets/index.md#bank-row-the-strip-bingo-avenue-and-the-plaza), [Six](../streets/index.md#street-six), [Eight](../streets/index.md#street-eight), [Ten](../streets/index.md#street-ten) and [the Plaza](../streets/index.md#bank-row-the-strip-bingo-avenue-and-the-plaza).
