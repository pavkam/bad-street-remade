import { actionAddress, actionAt } from '../native-fixture.mjs';
import { readFileSync } from 'node:fs';

/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../.analysis/test-data-codecs/actors-action-reference.js';
export const interpretEntityActions = (game, ...args) =>
  (() => {
    const [entity, cursor, services] = args;
    const base = actionAddress(game.entities.scriptBase);
    const callback = services.resolveCallback;
    const origins = JSON.parse(readFileSync('analysis/native-data-origins.json'));
    const names = new Map(
      Object.entries(origins.callbacks).map(([address, name]) => [name, Number(address)]),
    );
    const result = game.actionScripts.interpretEntityActions(
      entity,
      actionAt(base + cursor, game.data),
      { ...services, resolveCallback: (name) => callback(names.get(name) ?? name) },
    );

    return {
      ...result,
      cursor: (actionAddress(result.cursor) - actionAddress(game.entities.scriptBase)) & 255,
    };
  })();
