# Scrolling and animation

[Gameplay](../index.md) › [Streets](index.md)

The old picture slides left below the fixed status panel as the new panorama comes in from the right. The player enters first. Once the view fills, the camera follows the player toward the right. The street glides by evenly, picks up speed gently as the camera starts to follow and settles just as gently when it stops. Underneath, the camera alternates a step forward with a short pause. Getting farther ahead keeps it following at the same pace. Falling back far enough stops the scroll. Walking left never rewinds the panorama or undoes a [wave](encounters.md#moving-waves).

As scenery moves left, everyone on the street moves left with it, including the point where a blow connected. This keeps the fighters together during a [grab](../units/combat.md#holds-and-releases). At the far edge the scenery can repeat a strip of the panorama. The end gate decides where scrolling stops.

## When a fight stops the camera

On [Street Seven](index.md#street-seven), advancing past a landmark ends a moving wave and starts a fight with a gorilla. During the fight you can move around the visible area. The [stage clock](checkpoints.md#running-out-of-time) and enemy timeouts keep running.

```mermaid
sequenceDiagram
    participant P as Player
    participant C as Camera
    participant W as Encounter
    P->>C: Move far enough ahead
    C->>C: Scroll left
    W->>C: Check the leading edge
    C-->>W: Past the landmark
    W->>C: Hold the view for the guard
    W->>P: Bring in the gorilla
    loop While the gorilla remains
        W->>P: Try to bring in help
        P->>P: Keep fighting
    end
    W->>W: Call off the wave
    W->>C: Allow scrolling again
    P->>C: Walk ahead to keep moving
```

Once the [guard fight](encounters.md#guard-fights) ends, scrolling is possible again. Where you stand determines whether the view actually moves.

| During play    | Approaching the guard  | Fighting the guard  | After the guard leaves          |
| -------------- | ---------------------- | ------------------- | ------------------------------- |
| Panorama       | Follows the player     | Holds still         | Can follow again                |
| Fighters       | Walk or attack         | Keep fighting       | Stragglers can still be leaving |
| Clock          | Counts down            | Keeps counting      | Keeps counting                  |
| Reinforcements | Depend on the landmark | Depend on the guard | The guard's wave ends           |

## At the edges

The player stays inside the play area. Enemies can turn at the edge, travel out of sight and come back facing inward, or leave for good. Beyond the visible edges, movement wraps around. A [strike](../units/combat.md) that would reach across that boundary misses. A fighter disappearing from view can still be active and still hold up a wave.

## Poses and movement

The game advances in regular steps. The camera checks the player's position and the encounter checks its landmarks before the view moves. Each fighter carries out a move through [a sequence of poses](../units/index.md#who-acts-first). The pose you see gives the next blow its reach. A fighter can turn or start a new action after that pose has been shown. Skipping a picture leaves the pace of play unchanged.

## Following a jump

Jumping reveals more of the roofs and sky behind the status panel. The camera rises only part of the way with the player, never far, and returns with the landing. During a jump kick it stays up while the leg extends. The whole street moves together, including opponents and projectiles. Distances between fighters and the landmarks that start encounters stay the same.

## Shaking the view

Landed headbutts, hard landings, blasts and some collisions at an edge can shake the view and trigger [impact noise](../music/effects.md#the-sound-of-a-shake). A fighter thrown against the edge is seen to reach it before the view shakes, and part of them stays in the picture until they pull themselves together. The scenery and fighters move together under the steady panel. A repeated push against the edge must release before it can trigger another edge shake.

## The status panel

The panel tracks lives, [score](../scoring.md), stage, time and stamina. The enemy bar follows the last target you hit. With no target the game looks for an eligible opponent, starting with the newest. A short gap can appear before it finds a replacement. A flying object or a granny's or bulldog's speech bubble can keep a [street busy](checkpoints.md#clearing-a-street) while the enemy bar is empty.
