/** Recover original-format provenance from the component codec, never from a runtime byte facade. */
import ts from 'typescript';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { originalRendererScratch } from './verification/data-codecs/renderer-scratch.mjs';

const codec = 'tools/verification/data-codecs/original-components.ts';
const text = readFileSync(codec, 'utf8');
const source = ts.createSourceFile(codec, text, ts.ScriptTarget.Latest, true);
const components = {
  entities: 'src/game/entities/pool.ts',
  background: 'src/game/world/background.ts',
  renderer: 'src/game/rendering/scene/renderer.ts',
  session: 'src/game/session/players.ts',
  audio: 'src/game/audio/tracks.ts',
  input: 'src/game/input/controls.ts',
  hud: 'src/game/session/hud.ts',
  stage: 'src/game/world/stage.ts',
  resources: 'tests/native-fixture.mjs',
  workspace: 'src/game/components.ts',
  timing: 'src/game/clock.ts',
  highScores: 'src/game/session/high-scores.ts',
};

// The frozen codec names historical fields; this records their current ownership honestly.
const rendererFields = Object.fromEntries(
  originalRendererScratch.map(({ field, initial }) => [
    Array.isArray(initial)
      ? `requiredAt(renderer.workspace.${field}, index)`
      : `renderer.workspace.${field}`,
    {
      field: `original renderer workspace: ${field}`,
      source: codec,
      disposition: 'original-format-evidence',
    },
  ]),
);

rendererFields['renderer.hardwareProfile'] = {
  field: 'original machine model used for title-music selection',
  source: codec,
  disposition: 'original-format-evidence',
};

const inputFields = {
  'input.lastKeyboardScan': {
    field: 'keyboard.lastChange',
    source: 'src/game/input/keyboard.ts',
    disposition: 'physical key press or release; original byte is verification-only',
  },
  'input.cachedKey': {
    field: 'input.cachedKey',
    source: 'src/game/input/controls.ts',
    disposition:
      'buffered character, non-character key or timeout; original byte is verification-only',
  },
};

const stageFields = {
  'stage.stageScriptCursor': {
    field: 'stage.level / level.currentStep',
    source: 'src/game/levels/level.ts',
    disposition: 'generator-continuation',
  },
  'stage.savedReturn': {
    field: 'retired stage-call return',
    source: 'tools/verification/levels/stage-reference.ts',
    disposition: 'original-format-evidence',
  },
  'stage.progressSnapshot': {
    field: 'retired relative-progress snapshot',
    source: 'tools/verification/levels/stage-reference.ts',
    disposition: 'original-format-evidence',
  },
  'stage.blockingSpawn': { field: 'stage.encounter.unavailableSpawn' },
  'stage.spawnPosition': {
    field: 'retired encounter spawn mirror',
    source: 'src/game/levels/level.ts',
    disposition: 'write-only copy eliminated',
  },
  'stage.pendingDescriptor': { field: 'stage.encounter.initialPlayerPending' },
  'stage.streamMarker': { field: 'stage.encounter.scrollGate' },
  'stage.finished': { field: 'stage.encounter.finished' },
};

// Continuations, bytecode banks and scratch outputs remain only in the frozen oracle.
function actorField(expression) {
  const controls = {
    baseCommand: 'defaultSelection',
    previousCommand: 'lastSelection',
    aiCommand: 'desiredSelection / immediate',
    pendingCommand: 'pending',
    requestKind: 'requestPolicy',
    commandInterrupt: 'death',
    interruptedCommand: 'resumeSelection',
    storedLinkedCommand: 'linkedIdentity',
  };
  const control = Object.keys(controls).find((name) => expression.endsWith(`.${name}`));

  if (control) {
    return {
      field: `actor.control.${controls[control]}`,
      source: 'src/game/actors/game-actor.ts',
      disposition: 'typed actor-owned state; historical byte encoding retired',
    };
  }

  if (expression.endsWith('.commandRefresh')) {
    return {
      field: 'selectFacing: unconditional movement direction from facing',
      source: 'src/game/actors/game-actor.ts',
      disposition: 'always-zero guard eliminated',
    };
  }

  const retired =
    /\b(actionTable|callbackProbeA|callbackProbeB|scriptCursor|interruptedScript|returnScript|scriptFlags|scriptLoopCounter|callbackFlagA|callbackFlagB|commandActions|baseCommand|previousCommand|aiCommand|pendingCommand|requestKind|commandInterrupt|interruptedCommand|storedLinkedCommand|scriptBase|verticalDelta|callbackBanks|callbackDecision|stageActionLookup|callbackResult|facingAdjustedCommand|interactionDamage)\b/.exec(
      expression,
    );

  if (retired) {
    return {
      field: `actor-owned control or retired execution storage: ${retired[1]}`,
      source: 'tools/verification/actors/action-reference.ts',
      disposition: 'original-format-evidence',
    };
  }

  if (expression.includes('.motionPacked')) {
    return {
      field: 'entities.items[index].movingLeft',
      source: 'src/game/entities/pool.ts',
      disposition: 'direction-only; obsolete packed speed encoding retired',
    };
  }

  if (expression.includes('.callbackMode')) {
    return { field: 'entities.items[index].boundaryMode' };
  }

  if (expression === 'entities.callbackProgressCounter') {
    return { field: 'entities.jumpMomentum' };
  }

  return undefined;
}

function linear(node) {
  if (ts.isNumericLiteral(node)) {
    return { base: Number(node.text), stride: 0 };
  }

  if (ts.isIdentifier(node) && node.text === 'index') {
    return { base: 0, stride: 1 };
  }

  if (ts.isBinaryExpression(node)) {
    const left = linear(node.left);
    const right = linear(node.right);

    if (!left || !right) {
      return undefined;
    }

    if (node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
      return { base: left.base + right.base, stride: left.stride + right.stride };
    }

    if (node.operatorToken.kind === ts.SyntaxKind.AsteriskToken && right.stride === 0) {
      return { base: left.base * right.base, stride: left.stride * right.base };
    }
  }

  return undefined;
}

export function componentLayout() {
  const entries = [];

  function visit(node) {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === 'bind'
    ) {
      const address = linear(node.arguments[0]);
      let reader = node.arguments[1];

      if (reader && ts.isIdentifier(reader)) {
        const name = reader.text;
        let found;

        function findRead(candidate) {
          if (
            ts.isVariableDeclaration(candidate) &&
            candidate.name.getText() === name &&
            candidate.initializer &&
            ts.isArrowFunction(candidate.initializer)
          ) {
            found = candidate.initializer;
          }

          ts.forEachChild(candidate, findRead);
        }

        findRead(node.parent.parent);
        reader = found;
      }

      const size = Number(node.arguments[3]?.getText());

      if (!address || !reader || !ts.isArrowFunction(reader)) {
        throw Error('Unclassified original-format binding');
      }

      const body = reader.body.getText();
      const expression = ts.isBlock(reader.body)
        ? [...new Set(body.match(/game\.\w+\.\w+/g) ?? [])]
            .map((field) => field.replace('game.', ''))
            .join(' / ')
        : body.replaceAll('game.', '');
      const component = reader.body.getText().match(/\bgame\.(\w+)/)?.[1];
      let count = 1;
      let parent = node.parent;

      while (parent) {
        if (ts.isForStatement(parent) && ts.isBinaryExpression(parent.condition)) {
          count = Number(parent.condition.right.getText());
          break;
        }

        parent = parent.parent;
      }

      const resource =
        expression === 'resources.primaryTiles' || expression === 'resources.overlayTiles'
          ? {
              field: expression.replace('resources.', 'renderer.'),
              source: 'src/game/rendering/scene/renderer.ts',
              disposition: 'renderer-owned tile plane',
            }
          : expression.includes('resources.')
            ? {
                field: `historical resource storage: ${expression}`,
                source: 'tests/native-fixture.mjs',
                disposition: 'original-format-evidence',
              }
            : undefined;
      const current =
        resource ??
        inputFields[expression] ??
        stageFields[expression] ??
        rendererFields[expression] ??
        actorField(expression);

      entries.push({
        original_offset: address.base,
        count,
        stride: address.stride,
        width: size,
        component,
        field: current?.field ?? expression,
        source: current?.source ?? components[component] ?? codec,
        ...(current
          ? {
              codec_field: expression,
              disposition: current.disposition ?? 'component-field',
            }
          : {}),
        codec_line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1,
      });
    }

    ts.forEachChild(node, visit);
  }

  visit(source);

  return {
    role: 'Original encodings mapped to independently owned component values; array strides describe only the codec.',
    codec,
    codec_sha256: createHash('sha256').update(text).digest('hex'),
    components,
    entries,
  };
}

export function writeComponentLayout() {
  const layout = componentLayout();

  writeFileSync('analysis/component-layout.json', `${JSON.stringify(layout, null, 2)}\n`);

  return layout;
}
