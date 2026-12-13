# Frozen actor comparison evidence

This directory preserves the accepted implementation immediately before the all-actor migration on 2026-10-19. Its source checkpoint is `.analysis/all-actors-2026-10-19/before`. It is never a browser dependency.

The `*-reference.ts` files retain the old interpreter, command selection, callback rules, allocation, geometry, motion and scene setup. `workspace-reference.ts` retains the old reset methods so the baseline clears its historical fields independently. The native kind-13 bridge was removed from `action-reference.ts` to make every comparison run the frozen record interpreter. Import paths and historical constant names are adapted only by `tools/build-test-data.mjs`; the old execution rules remain here.

`action-programs.ts` and `command-actions.ts` retain the extracted action records and numeric command banks. The explicit offline extractor can reproduce the former from the unchanged executable. `actor-profiles.json` preserves descriptor/action-bank correspondence; `actor-defaults.json` supplies retired fields to the test fixture. The game-rule adapter retains only the old callback result type/decoder alongside current unchanged rules.

`native-correspondence.json` records the 142 recovered action-program entry groups and their native generator functions. Entry and frame indices refer to this frozen evidence, never production dispatch. Source hashes identify the translated implementation; this static map does not establish branch coverage.

`tests/actor-reference.mjs` installs this implementation in the comparison game. Native actors use none of these files. The authored-command, transition and whole-engine comparisons apply identical inputs and randomness to both games. Explicit retired-storage normalization applies only to projected state; complete CGA/EGA video and timed audio requests remain compared. See `docs/actors.md` for scope and limits.
