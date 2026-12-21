import { defineConfig } from 'playwright/test';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  testDir: '.',
  // Rendering every cue keeps a processor busy, which upsets the tests that watch pictures arrive.
  // It waits for them.
  projects: [
    { name: 'page', testIgnore: /sound-fingerprints|live-sound\.spec/ },
    { name: 'sounds', testMatch: /sound-fingerprints/, dependencies: ['page'] },
    // Played at the game's own speed and timed by ear, so it has the machine to itself.
    { name: 'live', testMatch: /live-sound\.spec/, dependencies: ['sounds'] },
  ],
  outputDir: '../../test-results/browser',
  reporter: 'list',
  use: { browserName: 'chromium', headless: true, screenshot: 'only-on-failure' },
  webServer: {
    cwd: fileURLToPath(new URL('../../', import.meta.url)),
    command: 'node tools/build/serve.mjs',
    env: { BADSTR_PORT: '0' },
    wait: { stdout: /Bad Street Brawler: (?<badstr_url>http:\/\/127\.0\.0\.1:\d+)/ },
  },
});
