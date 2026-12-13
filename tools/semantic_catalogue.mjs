import { format, resolveConfig } from 'prettier';
import { writeComponentLayout } from './component_layout.mjs';
/** Reconcile original address provenance with the ordinary TypeScript implementation. */
import ts from 'typescript';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(readFileSync(resolve(root, p), 'utf8'));
const write = (p, value) =>
  writeFileSync(
    resolve(root, p),
    typeof value === 'string' ? value : `${JSON.stringify(value, null, 2)}\n`,
  );
const files = (dir) =>
  readdirSync(resolve(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(`${dir}/${e.name}`) : [`${dir}/${e.name}`],
  );
const config = ts.readConfigFile(resolve(root, 'tsconfig.json'), ts.sys.readFile);
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
const program = ts.createProgram(parsed.fileNames, parsed.options);
const checker = program.getTypeChecker();
const functions = [];
const byDeclaration = new Map();
const byName = new Map();

function visit(node, parents = []) {
  let next = parents;

  if (ts.isClassDeclaration(node) && node.name) {
    next = [...parents, node.name.text];
  }

  if (
    (ts.isFunctionDeclaration(node) ||
      ts.isMethodDeclaration(node) ||
      (ts.isPropertyDeclaration(node) &&
        node.initializer &&
        ts.isArrowFunction(node.initializer))) &&
    node.name &&
    (node.body || node.initializer?.body)
  ) {
    const name = node.name.getText();
    const source = relative(root, node.getSourceFile().fileName);
    const line = node.getSourceFile().getLineAndCharacterOfPosition(node.getStart()).line + 1;
    const signature = checker.getSignatureFromDeclaration(
      ts.isPropertyDeclaration(node) ? node.initializer : node,
    );
    const entry = {
      name,
      qualified: [...parents, name].join('.'),
      source,
      line,
      signature: signature
        ? checker
            .signatureToString(signature, node, ts.TypeFormatFlags.NoTruncation)
            .replaceAll(`import("${root}/`, 'import("')
        : '',
      original_entries: [],
      calls: [],
    };

    functions.push(entry);
    byDeclaration.set(node, entry);

    if (!byName.has(name)) {
      byName.set(name, entry);
    }

    next = [...parents, name];
  }

  ts.forEachChild(node, (n) => visit(n, next));
}

for (const source of program.getSourceFiles()) {
  if (source.fileName.startsWith(`${root}/src/`)) {
    visit(source);
  }
}

for (const [node, entry] of byDeclaration) {
  const calls = new Map();

  function walk(n) {
    if (n !== node && (ts.isFunctionDeclaration(n) || ts.isMethodDeclaration(n))) {
      return;
    }

    if (ts.isCallExpression(n)) {
      const declaration = checker.getResolvedSignature(n)?.declaration;
      const target = byDeclaration.get(declaration) ?? byDeclaration.get(declaration?.parent);
      const text = n.expression.getText();

      // Resolved declarations are ordinary functions/methods. Interface calls remain explicitly typed edges.
      if (target || declaration?.getSourceFile().fileName.startsWith(`${root}/src/`)) {
        const edge = target
          ? { call: text, target: target.qualified, source: target.source, line: target.line }
          : { call: text, contract: declaration?.getText().split('\n')[0] };

        calls.set(JSON.stringify(edge), edge);
      }
    }

    ts.forEachChild(n, walk);
  }

  walk(node);
  entry.calls = [...calls.values()];
}

const aliases = {
  '106d': [
    'advanceEncounters',
    'split',
    'All ten native level scripts replace stage-table interpretation. Full supported schedules and checkpoints are compared against the frozen interpreter; arbitrary custom bytecode remains offline evidence.',
  ],
  '33c0': [
    'updateEntitySpriteFrames',
    'translated',
    'Select independent animation images; packed tile cache construction is eliminated.',
  ],
  9247: [
    'paintSprite',
    'translated',
    'Clip independent bitmap rows; no RLE directory or linked row table.',
  ],
  9583: [
    'drawEgaSpans',
    'translated',
    'Original EGA span masks and color lookup become indexed-color drawing.',
  ],
  '68d3': [
    'resetVoiceParameters',
    'translated',
    'Named sound domain operation; packed track layout is an asset codec detail.',
  ],
  '68e0': [
    'resetSoundTrack',
    'translated',
    'Named sound domain operation; packed track layout is an asset codec detail.',
  ],
  '0c5d': [
    'prepareStageStartMessage',
    'split',
    'Message preparation returns a boolean; the controller supplies the original scene wait.',
  ],
  1196: [
    'advanceEncounters',
    'merged',
    'Native generator control flow replaces inline stage-pointer operands; no runtime pointer helper remains.',
  ],
  '1c97': [
    'interpretBackgroundColumnStream',
    'merged',
    'The stream cursor advances as an ordinary local/data update.',
  ],
  '24de': [
    'invalidateTileRectangle',
    'translated',
    'Tile rectangle invalidation accumulates bounds; it does not immediately render.',
  ],
  2507: ['fillTileTextSpan', 'merged', 'Shared fill tail becomes the ordinary span function.'],
  '252b': [
    'drawEncodedTileText',
    'merged',
    'Tile cursor bias is an explicit destination argument.',
  ],
  '253d': [
    'pollKey',
    'merged',
    'Cached-key read and refresh use the named controller input method.',
  ],
  2544: ['pollKey', 'merged', 'Cached-key refresh uses the named controller input method.'],
  2976: [
    'configureEntityAssetAndActions',
    'merged',
    'Asset/action selection has explicit entity and variant parameters.',
  ],
  '29f7': [
    'selectAvailableAssetVariant',
    'translated',
    'Variant selection returns an allocation decision.',
  ],
  '2b81': [
    'initializeEntityFromDescriptor',
    'merged',
    'Descriptor pointer selection is an explicit local table lookup.',
  ],
  3065: [
    'triggerRendererBoundaryResponse',
    'translated',
    'Boundary response request uses named state.',
  ],
  3487: [
    'updateEntitySpriteFrames',
    'merged',
    'Continuation is the enclosing ordinary entity loop.',
  ],
  3493: ['findEntityForDescriptor', 'translated', 'Returns a typed slot-search outcome.'],
  '34e0': [
    'candidateAcceptsInteractionAction',
    'translated',
    'Interaction action is an explicit input.',
  ],
  '351d': [
    'overlapsEntityInteractionHorizontally',
    'translated',
    'Returns the collision decision.',
  ],
  3610: [
    'overlapsEntityInteractionVertically',
    'translated',
    'Returns the collision decision, including original boundary quirks.',
  ],
  '366e': ['measureNearAnchor', 'translated', 'Returns a numeric anchor difference.'],
  3692: ['measureFarAnchor', 'translated', 'Returns a numeric anchor coordinate.'],
  '36ba': ['updateEntityFrameFromHeight', 'translated', 'Height determines frame selection.'],
  '3fa5': [
    'advanceEntityActionFrames',
    'translated',
    'Animation phases advance through direct action methods.',
  ],
  '3fe4': ['removeConflictingRoleThirteenEntity', 'translated', 'Original role conflict removal.'],
  4445: [
    'updateEntityActionFrame',
    'translated',
    'Script update returns explicit action outcomes.',
  ],
  '45ef': [
    'requestEntityStaminaOrTimeoutAction',
    'translated',
    'Forced action request from stamina/timeout.',
  ],
  '464c': [
    'applyEntityVerticalDisplacement',
    'translated',
    'Signed byte displacement is an ordinary parameter.',
  ],
  '46c9': [
    'selectEntityActionForCommand',
    'translated',
    'Facing selection is actor-owned; concrete methods resolve named spawn, impact and signal responses without command indices.',
  ],
  '474a': [
    'initializeEntityActionScript',
    'split',
    'Script initialization and beginRequestedEntityAction replace nonlocal return manipulation.',
  ],
  '47e3': [
    'interpretEntityActions',
    'merged',
    'Loop counter initialization is local to the action interpreter.',
  ],
  '4c6d': [
    'interpretEntityActions',
    'merged',
    'The local callCallback consumes the data token and returns a branch decision.',
  ],
  '4c87': [
    'createActionCallbacks',
    'merged',
    'A fixed token-to-closure map resolves original script callback operands.',
  ],
  '4d25': ['applyEntityScriptCallback', 'merged', 'First callback bank is an explicit selector.'],
  '4d55': ['applyEntityScriptCallback', 'merged', 'Second callback bank is an explicit selector.'],
  '4ef7': [
    'interpretEntityActions',
    'merged',
    'Sound selection is the recovered action command 61h.',
  ],
  '52a1': ['targetRoleIsFatty', 'translated', 'Meaningful boolean replaces carry output.'],
  '52b3': ['currentRoleIsFatty', 'translated', 'Meaningful boolean replaces carry output.'],
  5360: ['entityStaminaIsNonpositive', 'translated', 'Typed stamina/decision result.'],
  '5b8b': [
    'saveCurrentEntityScript',
    'translated',
    'Saved script and branch decision replace implicit flag output.',
  ],
  '64c1': ['advanceSoundSequencer', 'translated', 'Direct music/effect sequencing.'],
  '695e': [
    'advanceSoundTrackCommands',
    'merged',
    'Four original track commands use ordinary handlers.',
  ],
  '7ad6': ['pollKey', 'merged', 'Input thunk eliminated.'],
  '7ad9': ['renderEntitySceneAndPaceFrame', 'merged', 'Render thunk eliminated.'],
  '7add': ['invalidateTiles', 'merged', 'Inline rectangle becomes an ordinary argument.'],
  '7ae0': ['invalidateTiles', 'merged', 'Interior entry merges into ordinary invalidation.'],
  8107: ['scrollVideoWorkBufferRowAddresses', 'translated', 'Explicit work-buffer row table.'],
  '823e': ['pollKey', 'merged', 'Input thunk eliminated.'],
  8242: ['advance', 'merged', 'BackgroundBands holds direct phase method references.'],
  8264: ['invalidateTiles', 'merged', 'Embedded rectangle words become explicit rectangle fields.'],
  '82e2': ['shakeSceneAndPlayNoise', 'merged', 'Four-row shake is an ordinary rows argument.'],
  8332: ['playNoiseBurst', 'merged', 'Sound thunk becomes a native noise request.'],
  '8d36': [
    'playNoiseBurst',
    'platform-adapter',
    'Native Web Audio noise replaces the DOS gate sequence.',
  ],
  '8e9c': [
    'playTone',
    'platform-adapter',
    'Native oscillator frequency replaces period programming.',
  ],
  '8eaf': ['silence', 'platform-adapter', 'Native gain control replaces speaker gating.'],
  '0061': [
    'randomInteger',
    'platform-adapter',
    'Math.random replaces the original random sequence by user request.',
  ],
  '5fa6': [
    'beginRecovery',
    'translated',
    'Recovery owns a saved position and positive tick countdown.',
  ],
  '5fba': [
    'restartRecoveryCountdown',
    'translated',
    'Restart the recovery countdown at eleven ticks.',
  ],
  '5fc0': [
    'advanceRecovery',
    'translated',
    'Restore position and return a named completion result.',
  ],
  '834c': ['run', 'platform-adapter', 'Startup uses asset, video, clock and input adapters.'],
  '83da': ['run', 'merged', 'Resource loads and title setup use direct named methods.'],
  8901: [
    'renderAndFlushEnabledRectangle',
    'split',
    'Embedded BMP artwork is initialized by BrowserGame; rendering takes an explicit rectangle.',
  ],
  '892d': [
    'renderAndFlushEnabledRectangle',
    'merged',
    'Inline argument words become a rectangle object.',
  ],
  '8bf2': [
    'flushCurrentRectangle',
    'platform-adapter',
    'CGA and EGA profiles use their original rendering paths with explicit buffers.',
  ],
  '8cdc': [
    'run',
    'platform-adapter',
    'Browser initialization replaces DOS memory/vector/device installation.',
  ],
  '8d91': [
    'serviceSoundTimer',
    'platform-adapter',
    'Clock ticks call the original sequencer twice and mixer once.',
  ],
  '8eb6': [
    'pollKeysAndHotkeys',
    'translated',
    'Drain buffered presses in order, toggle audio, filter menu digits or exit on Ctrl-X. The result carries a character or physical key name.',
  ],
  '8f32': [
    'BrowserGame',
    'platform-adapter',
    'BrowserGame owns keyboard listeners, monotonic time, canvas and native Web Audio.',
  ],
  '8f61': [
    'GameKeyboard.press',
    'split',
    'Physical press and release update the shared control bits and last key event. BrowserGame delivers keys and releases them on blur. Port reads, reset bytes and interrupt chaining stay in the reference.',
  ],
  '8fd0': [
    'BadstrGame.stop',
    'platform-adapter',
    'Stop plus browser disposal release input, clock and speaker.',
  ],
  '8fec': ['waitTimerTickChanges', 'translated', 'Timer waiting uses GameClock.'],
  9052: [
    'loadResourceByIndex',
    'platform-adapter',
    'Original filename table, offsets, errors and key wait; browser asset reads.',
  ],
  '90a0': [
    'BrowserGame',
    'platform-adapter',
    'The browser selects the original CGA or EGA rendering profile with keyboard controls.',
  ],
  9226: [
    'drawCgaSpans',
    'platform-adapter',
    'CGA/EGA span drawing is bound directly to the chosen backend; no numeric executable pointer.',
  ],
  '94c7': ['drawCgaSpans', 'translated', 'Typed span lists replace stack-built records.'],
};

// Actor programs now consist of native generators, class-owned reactions and direct rule methods.
Object.assign(aliases, {
  '464c': [
    'Actor.presentFrame',
    'split',
    'Native pose data supplies signed scene displacement or a ground placement. No shared displacement scratch or encoded operand remains.',
  ],
  '474a': [
    'initializeEntityBehavior',
    'split',
    'Initialize an actor-owned native generator with a direct behavior selection; health exhaustion returns an explicit death transition.',
  ],
  '47e3': [
    'Actor.advance',
    'split',
    'Native actor generators replace the action-record interpreter. Ordinary loops, yield delegation and typed lifecycle requests preserve the supported action programs.',
  ],
  '4ef7': [
    'GameActor.sound',
    'merged',
    'Native actor sound selection retains sequence priority and same-selection retrigger rules.',
  ],
  '4c87': [
    'GameActor.react',
    'merged',
    'Native actor-owned predicates and behavior factories replace callback tokens and a global registry.',
  ],
  '4d25': [
    'GameActor.beforeFrame',
    'merged',
    'Interruptible reactions are direct predicates on actor state. The original eligibility and second-before-first ordering are retained.',
  ],
  '4d55': [
    'GameActor.beforeFrame',
    'merged',
    'Always-active reactions are actor-owned native predicates and behavior factories; no callback bank exists.',
  ],
});
Object.assign(aliases, {
  4024: [
    'ActorRoster.prepareActions',
    'split',
    'The roster preserves descending order; each actor prepares its own typed request and eligibility.',
  ],
  '40b3': [
    'PlayerActor.readSelection',
    'split',
    'Physical/demo input belongs to PlayerActor; non-player selection is GameActor.readSelection over actor-owned control.',
  ],
  4445: [
    'GameActor.advanceAnimation',
    'merged',
    'Each actor owns frame expiry, lifecycle requests, reaction order and behavior advancement.',
  ],
  '45ef': [
    'GameActor.requestLifecycleAction',
    'translated',
    'Health and timeout select named behavior methods with typed lifecycle state.',
  ],
  '469a': [
    'GameActor.refreshAction',
    'split',
    'An actor refreshes its own selection and explicit facing policy; physical input is handled by PlayerActor.',
  ],
  '46c9': [
    'GameActor.selectFacing',
    'split',
    'Facing selection remains local; actor/family methods select named behaviors without numeric command lookup.',
  ],
  '474a': [
    'GameActor.startSelection',
    'split',
    'Typed actor initialization returns whether the caller must select the death behavior; no nonlocal return machinery.',
  ],
  '5e2d': [
    'KarateGuyActor.linkedActorAllowsFollowup',
    'merged',
    'Linked target eligibility is an explicit selection policy, including input and impact recovery states.',
  ],
  '5e3d': [
    'KarateGuyActor.linkedActorAllowsFollowup',
    'merged',
    'The shared follow-up policy replaces the second comparison against encoded action bits.',
  ],
});

const actorNames = {
  comparePlayerTargetRoleWithSix: 'PlayerActor.comparePlayerTargetWithBulldog',
  updateEntityRequestedActions: 'ActorRoster.prepareActions',
  selectEntityInputCommand: 'PlayerActor.readSelection',
  updateEntityActionFrame: 'GameActor.advanceAnimation',
  requestEntityStaminaOrTimeoutAction: 'GameActor.requestLifecycleAction',
  refreshEntityCommandAndFacing: 'GameActor.refreshAction',
  selectEntityActionForCommand: 'GameActor.selectFacing',
  initializeEntityBehavior: 'GameActor.startSelection',
  compareLinkedPreviousCommandWithTwo: 'KarateGuyActor.linkedActorAllowsFollowup',
  testLinkedCommandFireOrLowBit: 'KarateGuyActor.linkedActorAllowsFollowup',
  initializeEntityActionScript: 'initializeEntityBehavior',
  applyEntityVerticalDisplacement: 'Actor.presentFrame',
  interpretEntityActions: 'Actor.advance',
  createActionCallbacks: 'GameActor.react',
  applyEntityScriptCallback: 'GameActor.beforeFrame',
  replaceScriptWhenLinkedStateIsActive: 'linkedRecoveryReady',
  replaceScriptWhenLinkedStateIsOne: 'linkedRecoveryIdle',
  saveCurrentEntityScript: 'saveCurrentAction',
  saveScriptWhenEntityFacingChanges: 'saveWhenFacingChanges',
  saveFixedRecoveryScript: 'saveFixedAction',
  setEntityCallbackModeOne: 'useNormalBoundaryMode',
  setEntityCallbackModeTwo: 'useReactiveBoundaryMode',
  clearSceneCallbackFlag: 'clearSceneBoundaryResponse',
  setSceneCallbackFlag: 'markSceneBoundaryResponse',
  advanceCallbackProgressCounter: 'increaseJumpMomentum',
  compareCallbackProgressWithThreeSteps: 'compareJumpMomentumWithLongJumpThreshold',
  compareCallbackProgressWithSaturatedValue: 'compareJumpMomentumWithMaximum',
  selectCallbackOperandFromEntityLookup: 'selectInteractionDamage',
  selectCallbackOperandFromQuarterPlayerState: 'selectRewardChance',
  compareAndSnapshotPlayerCallbackState: 'recordBonusProgress',
  decreasePlayerCallbackStateByTwoSaturating: 'spendBonusProgress',
  compareEntityCallbackLatchWithOne: 'compareSpawnCommandWithOne',
  snapshotFacingAndResetEntityCallbackMode: 'snapshotFacingAndSuppressBoundaryMode',
  copyLinkedFacingIntoPackedMotion: 'copyLinkedMovementFacing',
  chooseRandomCallbackOffsetIndex: 'chooseRandomHeightPhase',
  clearCallbackModeAndCompareHorizontalBand: 'clearBoundaryModeAndCheckExitBand',
  testEntityEventThroughComplement: 'hasTimeoutEvent',
  loadStageActionLookup: 'resetStageAttackProgress',
};
const eliminated = new Set([
  '4c6d',
  '5c9b',
  '0b37',
  '0000',
  '00be',
  '0c90',
  '2b8d',
  '824e',
  '8257',
  '901a',
  '3213',
  '3294',
]);
const optional = new Set([
  '845d',
  '9032',
  '9052',
  '8c14',
  '8c5a',
  '8c97',
  '9643',
  'a516',
  'a5f2',
  'a8aa',
]);
const ports = read('analysis/ports.json');

for (const [id, p] of Object.entries(ports.functions)) {
  const address = id.slice(-4);
  const special = aliases[address];
  const originalName =
    special?.[0] ?? (p.name === 'mainGameStateController' ? 'runSessionLoop' : p.name);
  const targetName = actorNames[originalName] ?? originalName;
  let target = functions.find((entry) => entry.qualified === targetName) ?? byName.get(targetName);
  // Adapter classes need constructor provenance without adding dummy game functions.
  const classSources = {
    BrowserGame: 'src/game.ts',
  };

  if (classSources[special?.[0]]) {
    target = {
      qualified: special[0],
      name: special[0],
      source: classSources[special[0]],
      line: 1,
      signature: 'browser platform adapter',
      original_entries: [],
    };
  }

  if (id.startsWith('f_0a97_') || optional.has(address)) {
    p.source = 'docs/platform-profiles.md';
    p.disposition = 'outside-browser-profile';
    p.typescript = null;
    p.migration_notes = id.startsWith('f_0a97_')
      ? 'Original DOS media/signature and disk services are preserved as executable evidence; the browser initializes embedded BMP artwork and typed layout metadata.'
      : ['845d', '9032', '9052'].includes(address)
        ? 'DOS filename/index loading, filesystem errors and key waits are outside the bundled browser profile. BrowserGame validates embedded BMP artwork; startup initializes rendering owners directly. Frozen loader/startup evidence remains offline.'
        : 'Original joystick or Tandy hardware path is outside the browser CGA/EGA keyboard profiles.';
  } else if (eliminated.has(address)) {
    p.source = ['4c6d', '5c9b'].includes(address)
      ? 'docs/actors.md'
      : 'docs/typescript-architecture.md';
    p.disposition = 'eliminated';
    p.typescript = null;
    p.migration_notes =
      address === '5c9b'
        ? 'The original pure comparison has no consumed result or side effect at its callers; the ignored carrier probe is eliminated.'
        : address === '4c6d'
          ? 'Generic callback-token dispatch has no production counterpart. Native actor routines call named rules and predicates directly.'
          : address === '0b37'
            ? 'The intro image and city tile layers are independently owned; clearing the old shared tile workspace is obsolete.'
            : ['3213', '3294'].includes(address)
              ? 'Independent sprite images remove the packed entity tile cache and its copies.'
              : address === '901a'
                ? 'Keyboard polling no longer advances an unused hardware noise seed.'
                : ['824e', '8257'].includes(address)
                  ? 'Saved temporary values become ordinary locals and explicit typed parameters/results.'
                  : 'Original empty hook has no game effect; callers need no substitute function.';
  } else {
    if (!target) {
      throw Error(`Missing implementation mapping: ${id} ${p.name}`);
    }

    p.source = target.source;
    p.disposition = special?.[1] ?? 'translated';
    p.typescript = { name: target.qualified, line: target.line, signature: target.signature };
    p.migration_notes =
      special?.[2] ?? 'Original body translated to named domain parameters, state and results.';
    target.original_entries.push(id);
  }

  p.reference_coverage ??= p.coverage;
  p.coverage =
    'See production tests for scoped gameplay/rendering comparisons. Native RNG, audio and monotonic timing intentionally differ; reference_coverage describes only the isolated instruction oracle.';
}

const actorCorrespondence = read('tools/verification/actors/native-correspondence.json');

for (const [name, entry] of Object.entries(actorCorrespondence.programs)) {
  const method = byName.get(name);

  if (!method) {
    throw Error(`Missing actor program method: ${name}`);
  }

  entry.original_module ??= entry.module;
  delete entry.module;
  delete entry.uses_actor;
  entry.method = method.qualified;
  entry.source = method.source;
  entry.line = method.line;
  entry.source_sha256 = createHash('sha256')
    .update(readFileSync(resolve(root, method.source)))
    .digest('hex');
}

actorCorrespondence.role =
  'Original action-record entry groups to actor-owned generator methods. Historical entry indices and frame records are offline evidence only; static correspondence is not exhaustive execution coverage.';
write(
  'tools/verification/actors/native-correspondence.json',
  await format(JSON.stringify(actorCorrespondence), {
    ...(await resolveConfig('tools/verification/actors/native-correspondence.json')),
    parser: 'json',
  }),
);

const componentLayout = writeComponentLayout();

const globalAliases = {
  savedLowRegisterScratch: 'temporaryValues',
  lastBiosTickLow: 'lastClockTick',
  resourceDestinationOffset: 'assetDestinationOffset',
  virtualSoundRegisters: 'voiceParameters',
};
const retiredGlobals = {
  machineModelByte: 'both browser profiles select PC-speaker title music directly',
  stageScriptCursor:
    'native level generator continuation; original cursor exists only in verification',
  resourceFileHandle: 'unused DOS/gameport storage removed from the browser API',
  gameportEnabled: 'unused DOS/gameport storage removed from the browser API',
  joystickCenterX: 'unused DOS/gameport storage removed from the browser API',
  joystickThresholdX: 'unused DOS/gameport storage removed from the browser API',
  joystickCenterY: 'unused DOS/gameport storage removed from the browser API',
  joystickThresholdYFromX: 'unused DOS/gameport storage removed from the browser API',
  scriptCallback: 'native actor-owned reaction predicate and behavior factory',
  savedScriptCursor: 'suspended native generator; original cursor retired',
  spanDrawer: 'drawCgaSpans',
  sceneContinuation: 'BackgroundBands phase method',
};

for (const g of Object.values(ports.globals)) {
  if (retiredGlobals[g.name]) {
    g.typescript_name = retiredGlobals[g.name];
    g.source = 'docs/typescript-architecture.md';
    g.disposition = 'execution-plumbing-eliminated';
  } else {
    g.typescript_name = globalAliases[g.name] ?? g.name;
    const offset = Number.parseInt(
      g.id?.slice(-4) ??
        Object.entries(ports.globals)
          .find(([, candidate]) => candidate === g)?.[0]
          .slice(-4),
      16,
    );
    const field = componentLayout.entries.find((entry) => {
      const relative = offset - entry.original_offset;

      return (
        relative >= 0 &&
        (entry.stride === 0
          ? relative < entry.width
          : relative < entry.count * entry.stride && relative % entry.stride < entry.width)
      );
    });

    g.typescript_name = field?.field ?? globalAliases[g.name] ?? g.name;
    g.source = field?.source ?? 'tools/verification/data-codecs/original-components.ts';
    g.disposition = field?.disposition ?? (field ? 'component-field' : 'original-format-evidence');
  }
}

ports.policy =
  'Production uses ordinary TypeScript domain functions and typed results. Original names/addresses/contracts remain evidence. Explicitly classify merged, split, eliminated and platform-only routines; original instruction coverage is reference-only.';
write('analysis/ports.json', ports);
const sourceHashes = Object.fromEntries(
  files('src')
    .filter((p) => p.endsWith('.ts'))
    .sort()
    .map((p) => [
      p,
      createHash('sha256')
        .update(readFileSync(resolve(root, p)))
        .digest('hex'),
    ]),
);

write('analysis/typescript-call-graph.json', {
  role: 'Current production TypeScript declarations and resolved calls; interface/dependency calls remain typed contract edges. Original addresses are provenance, never runtime dispatch.',
  functions,
  source_sha256: sourceHashes,
});
write('analysis/semantic-implementations.json', {
  status: 'production-switched',
  architecture:
    'Ordinary TypeScript game functions, local variables, direct calls and meaningful composite results. No shared register/flag frame, instruction pointer, simulated stack or machine-code dispatcher in production.',
  profile:
    'Original CGA and EGA video, keyboard input and PC speaker; alternate DOS hardware paths are explicitly classified in ports.json.',
  original_entries: Object.keys(ports.functions).length,
  dispositions: Object.fromEntries(
    [...new Set(Object.values(ports.functions).map((p) => p.disposition))].map((k) => [
      k,
      Object.values(ports.functions).filter((p) => p.disposition === k).length,
    ]),
  ),
  declarations: functions.length,
  source_sha256: sourceHashes,
  verification: [
    'tests/architecture.test.mjs',
    'tests/semantic-original.test.mjs',
    'tests/keyboard-original.test.mjs',
    'tests/semantic-game.test.mjs',
    'tests/semantic-lifecycle.test.mjs',
    'tests/resources.test.mjs',
    'tests/ega-renderer.test.mjs',
    'tests/native-services.test.mjs',
    'tests/browser-game.test.mjs',
    'tests/bitmap-artwork.test.mjs',
    'tests/extracted-data.test.mjs',
  ],
  reference:
    'Rebuilt exclusively in ignored .analysis/abi-reference from original bytes and tools/verification/reference-template. Never imported into the browser.',
});
const link = (p) =>
  `[${p.typescript?.name ?? p.name}](../${p.source}${p.typescript ? `#L${p.typescript.line}` : ''})`;
const rows = Object.entries(ports.functions)
  .sort()
  .map(
    ([id, p]) =>
      `| \`${id.slice(2, 6)}:${id.slice(7)}\` | ${link(p)} | ${p.disposition} | ${p.migration_notes} |`,
  );

write(
  'docs/functions.md',
  `# Original routines to TypeScript\n\nEvery one of the ${rows.length} recovered entries has an explicit disposition below. An original entry may merge into a loop, split into preparation and waiting, disappear as a no-op or saved temporary, or become a platform adapter. A row is a correspondence, not an assertion of exhaustive path testing.\n\n[Actual TypeScript signatures and resolved calls](../analysis/typescript-call-graph.json), [contracts, original ranges and hashes](../analysis/ports.json), [original call edges](call-graph.md), and [verification scope](native-translation.md) preserve the evidence. The \`name\` and \`contract\` fields in ports.json describe the original machine interface; \`typescript\` describes the current interface.\n\n| Original address | Current implementation | Disposition | Correspondence |\n| --- | --- | --- | --- |\n${rows.join('\n')}\n`,
);
const model = read('decompiled/catalogue.json');

// Embedded port records are a view of the current map, not a second annotation source.
for (const routine of model.functions) {
  routine.port = ports.functions[routine.id];
  routine.production_disposition = routine.port?.disposition ?? null;
}

for (const candidate of model.globals) {
  candidate.port = ports.globals[candidate.id] ?? null;
}

write('decompiled/catalogue.json', model);

const probes = read('docs/verification/semantic-probes.json');
const semanticRows = Object.entries(ports.functions)
  .sort()
  .map(
    ([id, p]) =>
      `| \`${id.slice(2, 6)}:${id.slice(7)}\` | ${link(p)} | ${p.contract.category ?? 'platform'} | ${(p.contract.summary ?? '').replaceAll('|', '\\|')} | ${probes.functions?.[id]?.cases ?? 'static'} |`,
  );

write(
  'docs/semantics.md',
  `# Recovered function meanings\n\nThe executable supplied ${Object.keys(ports.functions).length} routine/fragment entries. Their original machine contracts remain in [ports.json](../analysis/ports.json); their current domain interfaces are in [the TypeScript call map](../analysis/typescript-call-graph.json). Original-instruction semantic experiments cover ${Object.keys(probes.functions ?? {}).length} contracts and ${probes.total_cases.toLocaleString()} cases. These experiments establish original behavior; production comparison scope is separate.\n\nMeaning comes from callers and consumers: slot searches return discriminated outcomes, collision tests return decisions, action decoding returns cursor/removal state, and lifecycle changes return explicit game outcomes. Shared tails are ordinary loops or helpers. See [architecture](typescript-architecture.md) and [verification](native-translation.md).\n\nSubsystem evidence: [input](analysis/input.md), [timing/sound](analysis/timing-sound.md), [tiles/score](analysis/tiles-score.md), [resources](analysis/resources.md), [entities](analysis/entities.md). Those notes describe original assembly interfaces.\n\n| Original address | Current code | Subsystem | Original role | Original probe cases |\n| --- | --- | --- | --- | --- |\n${semanticRows.join('\n')}\n`,
);
const globalRows = model.globals.map((g) => {
  const p = ports.globals[g.id];

  return `| \`${g.id}\` | ${p ? `[${p.typescript_name}](../${p.source})` : `[original candidate](globals/${g.id}.md)`} | ${g.widths.join(', ')} | ${g.readers.length} | ${g.writers.length} | ${p?.disposition ?? 'analysis candidate'} |`;
});

write(
  'docs/globals.md',
  `# Game state and original storage evidence\n\n[GameComponents](../src/game/components.ts) assembles classes that own their values and behavior. Entities, sound tracks, background columns, player records and high scores use composite types. The [original-format codec](../tools/verification/data-codecs/original-components.ts) records encoding and alias correspondence; it does not supply byte/word field objects to game code. [Component layout](../analysis/component-layout.json) maps the current owned values to original evidence.\n\n[Static catalogue](../decompiled/catalogue.json) retains readers/writers and access evidence for ${model.globals.length} original displacement candidates. A displacement candidate is not necessarily an independent global or an array beginning; indexed biases, overlapping widths and instruction writes need context. Actor program and asset encodings remain at their documented boundaries. Stage programs are native generators; original stage-table formats are verification only. Unmapped static displacement candidates remain evidence, not invented component fields.\n\n| Original candidate | Current meaning / evidence | Widths | Readers | Writers | Disposition |\n| --- | --- | --- | --- | --- | --- |\n${globalRows.join('\n')}\n`,
);
write(
  'docs/coverage.md',
  `# Coverage and limits\n\nThe production browser now runs ordinary TypeScript. All ${Object.keys(ports.functions).length} original recovered entries have a [documented disposition](functions.md), including eliminated plumbing and hardware routines outside the browser profile. This count does not mean all original hardware profiles were implemented.\n\nCurrent executable checks are described in [verification scope](native-translation.md). The static recovery includes ${model.summary.instructions} instructions and ${model.summary.global_candidates} displacement candidates. Unclassified executable bytes also include data; recovery counts do not establish exhaustive reachability.\n\n[Original asset integrity](../decompiled/executable.json), [packing check](packing-check.md), [original-instruction probes](verification/semantic-probes.json), and [central instruction evidence](../decompiled/program.json) remain reproducible. Historical scaffold reports are not production coverage.\n`,
);
write(
  'docs/porting.md',
  `# TypeScript implementation\n\nThe browser imports [BadstrGame](../src/game/controller.ts). All game paths in the supported CGA/EGA keyboard profiles now use ordinary TypeScript. The former generated routine files and CPU runtime have been removed from src/.\n\nUse [the architecture](typescript-architecture.md), [function map](functions.md), [components](../src/game/components.ts), and [resolved TypeScript calls/signatures](../analysis/typescript-call-graph.json). [Platform profiles](platform-profiles.md) explicitly classify the original hardware and DOS routines that have no browser implementation.\n\nOriginal assembly is available without restoring obsolete source files:\n\n\`\`\`sh\n.analysis/venv/bin/python tools/original_routine.py 0000:474a\n\`\`\`\n\nThe assembly and its callers take precedence over inferred C signatures. In this executable, decompiler output can erase moves into a return register when it inferred a void function. Recover the actual consumed result before translating.\n\n\`\`\`sh\nnpm run check\nnpm test\nnpm run test:original\npython3 tools/analyze.py --catalogue-only\n\`\`\`\n\nThe first two commands validate production architecture, routine behavior and complete game paths. The third verifies the isolated test oracle against original instructions. See [verification scope](native-translation.md). Generate the current production map alone with \`node tools/semantic_catalogue.mjs\`.\n`,
);
// Redirect historical research links without resurrecting generated CPU files.
const targets = new Map(
  Object.values(ports.functions).map((p) => [resolve(root, `src/game/recovered/${p.name}.ts`), p]),
);
const globalTargets = new Map(
  Object.values(ports.globals)
    .filter((g) => retiredGlobals[g.name])
    .map((g) => [g.name, g]),
);
const oldSupport = {
  'src/game/native-runtime.ts': 'docs/typescript-architecture.md',
  'src/game/native-registry.ts': 'docs/functions.md',
  'src/game/context.ts': 'src/game/controller.ts',
  'src/game/registers.ts': 'docs/typescript-architecture.md',
  'src/game/arithmetic.ts': 'docs/typescript-architecture.md',
  'src/platform/memory.ts': 'tools/verification/data-codecs/original-image.ts',
  'src/platform/video-memory.ts': 'src/game/rendering/raster/cga.ts',
  'src/platform/dos-bios.ts': 'docs/platform-profiles.md',
};

for (const path of ['README.md', ...files('docs').filter((p) => p.endsWith('.md'))]) {
  let text = readFileSync(resolve(root, path), 'utf8');

  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, label, target) => {
    if (target.includes('://') || target.startsWith('#')) {
      return match;
    }

    const absolute = resolve(root, dirname(path), target.split('#')[0]);
    const port = targets.get(absolute);
    const old = relative(root, absolute);
    const globalPort = old === 'src/game/state.ts' ? globalTargets.get(label) : undefined;
    const replacement = port?.source ?? globalPort?.source ?? oldSupport[old];

    if (!replacement) {
      return match;
    }

    return `[${port?.typescript?.name ?? label}](${relative(dirname(resolve(root, path)), resolve(root, replacement))})`;
  });
  write(path, text);
}

console.log(
  `Mapped ${rows.length} original entries to ${functions.length} current declarations; generated TypeScript signatures and resolved calls.`,
);
