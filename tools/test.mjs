/** Record production verification separately from the instruction-oracle reports. */
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const hash = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(`${dir}/${e.name}`) : [`${dir}/${e.name}`],
  );
}

const sources = () =>
  Object.fromEntries(
    files('src')
      .filter((p) => p.endsWith('.ts'))
      .sort()
      .map((p) => [p, hash(p)]),
  );
const before = sources();
const artworkSources = () =>
  Object.fromEntries(
    files('assets/graphics')
      .sort()
      .map((path) => [path, hash(path)]),
  );
const artworkBefore = artworkSources();
const tests = files('tests')
  .filter((p) => p.endsWith('.test.mjs'))
  .sort();
const result = spawnSync(process.execPath, ['--test', ...tests], {
  encoding: 'utf8',
  maxBuffer: 16 * 1024 * 1024,
});

process.stdout.write(result.stdout ?? '');
process.stderr.write(result.stderr ?? '');
const sourceUnchanged = JSON.stringify(before) === JSON.stringify(sources());
const artworkUnchanged = JSON.stringify(artworkBefore) === JSON.stringify(artworkSources());
const unchanged = sourceUnchanged && artworkUnchanged;
const report = {
  role: 'Current production architecture and differential behavior suite; reference-only counts are recorded separately.',
  status: result.status === 0 && unchanged ? 'passed' : 'failed',
  executable_sha256: hash('game/badstr.exe'),
  source_sha256: before,
  artwork_sha256: artworkBefore,
  test_sha256: Object.fromEntries(tests.map((p) => [p, hash(p)])),
  tests: Number(result.stdout?.match(/# tests (\d+)/)?.[1] ?? 0),
  source_unchanged_during_run: sourceUnchanged,
  artwork_unchanged_during_run: artworkUnchanged,
  scope:
    'See test source for exact domains and inputs. Level configuration is read directly from authored definitions, with shared palettes and named game color slots. Configuration tests compare all eleven startup/level records, every checkpoint penalty and progression result with frozen pre-cleanup readers. The 72 complete-engine level scenarios also compare against frozen configuration consumers, including palette/background setup, complete frames, projected state, random requests and timed sound. Game paths include startup/menu, ten stage variants, 600 gameplay frames and 440 death/transition frames per profile (CGA and EGA), final life, editable high scores, demo expiry/death/key exit, offline resource-error evidence, EGA tile/span/cache/scroll comparisons, and sound sequencing. BrowserGame lives in src/game.ts and index.html starts it directly. Static BMP imports, bitmap decoding, artwork contracts and the opening-image adapter are consolidated in src/resources.ts; src/browser.ts, src/browser/ and src/formats/ are removed. Resource function bodies and browser class tokens are unchanged apart from the bundled-artwork default parameter. DOS resource-loading modules and APIs are removed; direct bundled-artwork startup is compared against frozen startup/loader behavior in six CGA/EGA scenarios, including all opening/game frames, state, lifecycle and timed sound requests. Tile planes and bitmap access belong to SceneRenderer; title layers belong to SceneSetup. Browser validation handles missing or damaged embedded artwork. Direct-effect generator methods replace yielded action objects and their dispatcher; the common runner handles only primitive scheduling signals and method-owned retry closures. Native level generator comparisons cover all ten stage variants and 26 reachable checkpoint entries, allocation backpressure and outcomes, wrapped progress, and 72 complete-engine scenarios comparing every presented frame, projected state, random call and timed sound request during death, checkpoint restart, player switching and transitions through the original stage order. Archived custom stage-command probes exercise only the frozen reference; they do not measure production support for a bytecode interpreter. Native actor comparisons cover all 20 classes through 176 authored choices, 17 interruption/drop/timeout transitions, the earlier five ownership/animation checks and 48 full-engine CGA/EGA scenarios. Named characters, linked attacks and effects retain the original twenty numeric identities and twenty-two spawn presets. All 142 sprite BMPs have semantic paths with unchanged bytes and ordering; blank lifecycle frames remain. Identity tests check actor construction, linked spawns, speech/attack image labels and blank-frame retention. Actor-owned methods and family classes replace standalone routines, rule and command services, and numeric command banks. Typed impact eligibility is compared across all three action modes for every combatant kind; independent snapshots compare selected behaviors, pending policy, immediate starts and death transitions to frozen numeric decisions. Instance isolation and linked recovery policies have direct checks. Every presented frame, semantic state, random call and timed sound request is compared to a frozen pre-migration implementation. Retired execution/control encodings, the unused encounter spawn mirror and the initialization-command mirror in tile-cursor high scratch are normalized only in projected RAM; movement direction and complete video buffers remain compared. All 142 recovered actor entry groups have native generator correspondence, which is not a claim of exhaustive execution coverage. Scene fixtures inject historical randomness; default Math.random, native audio, monotonic clocks and BrowserGame lifecycle have independent tests. BMP structure, indexed colors, embedding, pixel edits and exact original artwork reconstruction are verified. No DOS random-sequence, waveform, overflow or exhaustive-path equivalence claim.',
};

writeFileSync('docs/verification/production.json', `${JSON.stringify(report, null, 2)}\n`);

if (!unchanged) {
  console.error('Production source or artwork changed while testing; rerun required.');
}

process.exit(report.status === 'passed' ? 0 : 1);
