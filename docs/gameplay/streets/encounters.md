# How enemies enter and leave

[Gameplay](../index.md) › [Streets](index.md)

Each street has a sequence of encounters. It can ask for an enemy from a particular side, wait for the [leading edge of the view](scrolling.md) to pass a landmark, or wait for opponents to leave. Entry side can change a fighter's stamina and how long they stay. A street can send the same [enemy](../units/enemies.md) walking, rushing, patrolling or attacking from farther away. Some fighters judge when to close in by the street's usual reach. That reach grows through the early streets and then levels off.

## Moving waves

Moving waves keep offering reinforcements while the camera approaches a landmark. Staying to fight every arrival can keep the wave going. Advancing past the mark ends the repetition. Some landmarks also tell the old wave to leave. Others let stragglers join the next fight. On [Street Six](index.md#street-six), slow thugs keep coming until the fight at the box office begins.

## Guard fights

Guard fights stop the scroll until a particular condition is met. A guard may keep receiving help for as long as that kind of enemy remains. Some waits distinguish enemies by the side they entered from. If a replacement uses the same entrance, it can keep the wait going. Once the condition is met, the street can start moving with other enemies still present.

On [Street Three](index.md#street-three) thugs rush in from opposite sides. The fight waits for the ones who entered from the right. On [Street Eight](index.md#street-eight), grannies can keep arriving while the Black Belt guard remains. Defeating another granny leaves the guard in place and the wave free to repeat.

## Room on the street

The street limits both the number of active things and the room their poses need. These limits apply across the whole view. Walking to the other side of a fighter won't make room for a motorcycle.

- Ordinary walkers can share the street. A tall fighter also needs the space overhead. A motorcycle needs the whole fighting area.
- A [speech bubble](../units/objects.md#speech-bubbles) floats over ordinary walkers and gives way when someone needs that overhead space. A fight cloud also spans the overhead space and keeps it. Granny can only lift off if she finds room above her. An overhead struggle needs that space to become a fight cloud.
- [Weapons, flying attacks and pickups](../units/objects.md) share a single place. A blade in use can prevent a purse from appearing. A heart can keep a ball out of play. A failed throw doesn't wait in line for the next opening.

## When an entrance is blocked

A full street normally delays the next scripted entrance. A repeated wave can skip an unavailable arrival and try again on its next pass. When the street has capacity but the required space is blocked, a walker can be skipped while a rider waits for the street to clear.

```mermaid
flowchart TD
    Ask[Try to enter] --> Space{Room?}
    Space -->|Fits| Enter[Enter and continue]
    Space -->|Walker blocked by size| Skip[Skip this arrival]
    Space -->|Street full or rider blocked| Retry{May skip?}
    Retry -->|Yes| Skip
    Retry -->|No| Wait[Wait for room]
    Wait --> Ask
```

For example, on [Street Ten](index.md#street-ten) a rider can keep the next rider waiting even while the motorcycle is briefly hidden. Once the first rider leaves, the next request can succeed. When a wave of riders gives way to a fight on Street Ten or [the Plaza](index.md#bank-row-the-strip-bingo-avenue-and-the-plaza), the last rider is called off first, so he cannot keep the others out. A [failed throw](../units/objects.md) has its own outcome and never blocks the street's script.

## Timeouts

Timeouts give enemies a reason to leave. Some have their own countdown. A landmark can also call time on a particular group or on the whole wave. A fighter may finish a protected reaction, then walk or roll away. A timed-out motorcycle leaves immediately when it takes that action. A [thrown object](../units/objects.md#things-that-fly-free) carries on independently. A wait for a guard ends when the matching enemies are gone, however they left. The [final clear](checkpoints.md#clearing-a-street) waits for every remaining object as well.
