import { ControlButton, Facing } from '../dist/game/game-rules.js';
/** Original numeric command identities are decoded only at the offline comparison boundary. */
import { readFileSync } from 'node:fs';
import { ActorSignal, SpawnBehavior } from '../dist/game/actors/action.js';
import {
  COMMAND_ACTIONS,
  STAGE_ATTACK_ACTIONS,
} from '../.analysis/test-data-codecs/actors-command-actions.js';
import {
  ACTION_SCRIPTS,
  ACTION_STEPS,
} from '../.analysis/test-data-codecs/actors-action-programs.js';

const profiles = JSON.parse(readFileSync('tools/verification/actors/actor-profiles.json'));
const programs = JSON.parse(
  readFileSync('tools/verification/actors/native-correspondence.json'),
).programs;
const methods = new Map(Object.entries(programs).map(([name, entry]) => [entry.entry, name]));
const generic = {
  default: 0,
  patrol: 1,
  'fast-approach': 2,
  'margin-approach': 5,
  'slow-approach': 6,
  'repeated-approach': 9,
  'upper-impact': 1,
  'lower-impact': 2,
  'crossing-impact': 3,
  'secondary-impact': 1,
  'linked-attack': 1,
  'nice-dog-bubble': 1,
  'exclamation-bubble': 2,
  collectable: 1,
  bomb: 3,
};

export function legacySpawnCommand(_preset, value) {
  return typeof value === 'number' ? value : generic[value ?? 'default'];
}

export function nativeSpawnBehavior(preset, command) {
  if (typeof command !== 'number') {
    return command ?? SpawnBehavior.Default;
  }

  if (command === 0) {
    return SpawnBehavior.Default;
  }

  const role = profiles.descriptors[preset].role;

  if (role === 1) {
    return {
      1: SpawnBehavior.Patrol,
      2: SpawnBehavior.FastApproach,
      5: SpawnBehavior.MarginApproach,
      6: SpawnBehavior.SlowApproach,
      9: SpawnBehavior.RepeatedApproach,
    }[command];
  }

  if ([5, 7, 15, 18].includes(role) && command === 1) {
    return SpawnBehavior.Patrol;
  }

  if (role === 3) {
    return {
      1: SpawnBehavior.UpperImpact,
      2: SpawnBehavior.LowerImpact,
      3: SpawnBehavior.CrossingImpact,
    }[command];
  }

  if (role === 8 && command === 1) {
    return SpawnBehavior.LinkedAttack;
  }

  if (role === 10 && command === 1) {
    return SpawnBehavior.SecondaryImpact;
  }

  if (role === 13) {
    return { 1: SpawnBehavior.NiceDogBubble, 2: SpawnBehavior.ExclamationBubble }[command];
  }

  if ([9, 16, 17, 19].includes(role)) {
    return { 1: SpawnBehavior.Collectable, 3: SpawnBehavior.Bomb }[command];
  }

  return undefined;
}

export function isFrozenActors(game) {
  return Object.hasOwn(game.entities.items[0], 'baseCommand');
}

export function initializeLegacySpawn(game, slot, preset, command) {
  if (isFrozenActors(game)) {
    return game.entityAssets.initializeEntityFromDescriptor(slot, preset, command);
  }

  const mode = nativeSpawnBehavior(preset, command);
  const result = game.entityAssets.initializeEntityFromDescriptor(
    slot,
    preset,
    mode ?? SpawnBehavior.Default,
  );

  if (!result.initialized || mode !== undefined) {
    return result;
  }

  const descriptor = profiles.descriptors[preset];
  const root =
    descriptor.role === 0 && command >= 16 && command < 32
      ? STAGE_ATTACK_ACTIONS[game.session.active.variant][command - 16]
      : COMMAND_ACTIONS[descriptor.actionSet].commands[command % 128];
  const name = methods.get(ACTION_STEPS.indexOf(ACTION_SCRIPTS[root]));
  const actor = game.actors.get(slot);

  if (!name || typeof actor[name] !== 'function') {
    throw Error(`Missing native method for preset ${preset}, command ${command}: ${name}`);
  }

  const identity =
    descriptor.role === 0
      ? { kind: 'input', buttons: command }
      : { kind: 'intent', name: `fixture:${name}` };

  actor.setDefaultSelection(
    actor.select(actor[name].bind(actor), identity, {
      allowsLinkedFollowup:
        command !== ControlButton.Down && !(command & (ControlButton.Attack | ControlButton.Up)),
      ...(command < ControlButton.Attack && command & ControlButton.Horizontal
        ? { facingOnRefresh: command & ControlButton.Left ? Facing.Left : Facing.Right }
        : {}),
    }),
  );

  return result;
}

export function requestJumpInterruption(game, slot) {
  if (isFrozenActors(game)) {
    game.entities.items[slot].pendingCommand = 10;
  } else {
    game.actors.create(slot).requestSignal(ActorSignal.Jump);
  }
}

export function prepareActions(game) {
  if (isFrozenActors(game)) {
    game.commands.updateEntityRequestedActions();
  } else {
    game.actors.prepareActions();
  }
}

/** Compare decisions directly; the retired numeric RAM fields are no longer the runtime API. */
export function actorDecisionSnapshot(game) {
  const frozen = isFrozenActors(game);
  const kebab = (name) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

  return game.entities.items.flatMap((state, slot) => {
    if (state.role >= 128) {
      return [];
    }

    if (!frozen) {
      const actor = game.actors.get(slot);

      if (!actor) {
        return [];
      }

      const control = actor.control;

      return [
        {
          slot,
          role: state.role,
          default: control.defaultSelection?.behavior.name,
          last: control.lastSelection?.behavior.name,
          desired: control.desiredSelection?.behavior.name,
          pending: control.pending && {
            name: control.pending.selection.behavior.name,
            policy: control.pending.policy,
          },
          immediate: control.immediate,
          death: control.death,
        },
      ];
    }

    const name = (command) => {
      const root = game.commands.actionForCommand(slot, command & 127);

      if (root === 0) {
        return 'restore-asset-and-refresh';
      }

      const method = methods.get(ACTION_STEPS.indexOf(ACTION_SCRIPTS[root]));

      if (!method) {
        throw new Error(`Unmapped frozen behavior ${String(root)}`);
      }

      return kebab(method);
    };

    return [
      {
        slot,
        role: state.role,
        default: name(state.baseCommand),
        last: name(state.previousCommand),
        desired: name(state.aiCommand),
        pending:
          state.pendingCommand === 127
            ? null
            : {
                name: name(state.pendingCommand),
                policy: state.pendingCommand < 127 ? 'interrupt' : 'forced',
              },
        immediate: Boolean(state.aiCommand & 128),
        death:
          state.commandInterrupt === 128
            ? 'guarded'
            : state.commandInterrupt & 128
              ? 'immediate'
              : state.commandInterrupt === 3
                ? 'queued'
                : 'none',
      },
    ];
  });
}
