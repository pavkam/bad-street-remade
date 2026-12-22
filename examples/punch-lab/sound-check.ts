import { browserAudioSink } from 'badstr/audio/browser-audio-sink.js';
import { synthesizer } from 'badstr/audio/synthesizer.js';
import { GameParameters } from 'badstr/parameters.js';
import { AUDIO_INTERVAL_MS, AUDIO_POLL_MS } from 'badstr/audio/time.js';
import recordings from 'badstr/compiled-sounds.js';
import type { Cue } from 'badstr/audio/index.js';
import type { Patch } from 'badstr/audio/percussion.js';
import { RECORDING_RATE } from 'badstr/audio/recording.js';
import { renderedCue, renderEffect, type Score } from 'badstr/sounds/effects/index.js';
import { scores } from 'badstr/sounds/effects/scores.js';
import * as sounds from 'badstr/sounds/index.js';
import { ok, requiredElement } from 'badstr/utils.js';

function save(name: string, score: Score | Patch): void {
  const link = document.createElement('a');
  const json = new Blob([`${JSON.stringify(score, null, 2)}\n`], { type: 'application/json' });

  link.href = URL.createObjectURL(json);
  link.download = `${name}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function waveSelector(wave: string, index: number): HTMLLabelElement {
  const label = document.createElement('label');
  const select = document.createElement('select');

  for (const shape of ['Square', 'Triangle', 'Sine', 'Sawtooth']) {
    select.add(new Option(shape, shape.toLowerCase()));
  }

  select.value = wave;
  label.append(`Part ${String(index + 1)}`, select);

  return label;
}

/** The most a cue can be raised or lowered, in decibels. */
const MOST_LEVEL_DB = 12;

/** Audition a copy of a score between runs. Leave the game's sounds untouched. */
export function soundCheck(): void {
  const check = requiredElement('#check', HTMLButtonElement);
  const dialog = requiredElement('#sound', HTMLDialogElement);
  const choice = requiredElement('#effect', HTMLSelectElement);
  const parts = requiredElement('#voices', HTMLDivElement);
  const level = requiredElement('#level', HTMLInputElement);
  const value = requiredElement('#level-value', HTMLOutputElement);
  const theme = requiredElement('#theme', HTMLButtonElement);
  const trigger = requiredElement('#trigger', HTMLButtonElement);
  const impact = requiredElement('#impact', HTMLButtonElement);
  const playing = requiredElement('#playing', HTMLElement);
  const originals = new Map<string, Score | Patch>();
  const edits = new Map<string, Score | Patch>();
  // The loop now being auditioned, kept so it can be released.
  let looping: Cue | undefined;
  /** The cue last auditioned: the next one cuts it short. */
  let last: Cue | undefined;
  /** The game's cues by name: what an edit is played as. */
  const shipped = new Map<string, Cue>();

  for (const sound of Object.values(sounds)) {
    const cue = 'cue' in sound ? sound.cue : sound;

    if ('priority' in cue) {
      const { name } = cue;
      const title = name.replaceAll('-', ' ');
      const written = scores[name];

      ok(written, `${name} has a score`);
      shipped.set(name, cue);
      originals.set(name, written);
      choice.add(new Option(title.charAt(0).toUpperCase() + title.slice(1), name));
    }
  }

  function score(): Score | Patch {
    const current = edits.get(choice.value) ?? originals.get(choice.value);

    ok(current, 'Choose an effect');

    return current;
  }

  function showLevel(gainDb = 0): void {
    level.value = String(gainDb);
    value.value = `${gainDb > 0 ? '+' : ''}${String(gainDb)} dB`;
  }

  function show(): void {
    const current = score();

    showLevel(current.gainDb);
    // A percussive sound is shaped in its JSON file: it has no waveforms to pick here.
    parts.replaceChildren(
      ...('layers' in current
        ? []
        : current.parts.map(({ wave }, index) => waveSelector(wave, index))),
    );
  }

  function edit(): void {
    const waves = parts.querySelectorAll('select');
    const gainDb = level.valueAsNumber;
    const current = score();

    showLevel(gainDb);
    edits.set(
      choice.value,
      'layers' in current
        ? { ...current, gainDb }
        : {
            ...current,
            gainDb,
            parts: current.parts.map((part, index) => ({ ...part, wave: waves.item(index).value })),
          },
    );
  }

  choice.value = 'low-hit';
  level.min = String(-MOST_LEVEL_DB);
  level.max = String(MOST_LEVEL_DB);
  show();
  choice.addEventListener('change', show);
  level.addEventListener('input', edit);
  parts.addEventListener('change', edit);
  requiredElement('#reset-sound', HTMLButtonElement).addEventListener('click', () => {
    edits.delete(choice.value);
    show();
  });
  requiredElement('#save-sound', HTMLButtonElement).addEventListener('click', () => {
    save(choice.value, score());
  });

  /** The game's own recording, or an edit of its score that sits in the mix where the recording does. */
  function chosen(): { cue: Cue; milliseconds: number } {
    const { value: name } = choice;
    const current = score();
    const original = shipped.get(name);

    ok(original, 'Choose an effect');
    const samples = renderEffect(current);

    return {
      cue: edits.has(name) ? { ...original, ...renderedCue(name, current, original) } : original,
      milliseconds: (samples.length * 1000) / RECORDING_RATE,
    };
  }

  const sink = browserAudioSink(recordings);
  let audio: ReturnType<typeof synthesizer> | undefined;
  let timer: number | undefined;
  /** Keeps asking for the auditioned loop, as a held move does. */
  let holding: number | undefined;
  /** Whether an audition still has the label: the theme plays on underneath it. */
  let auditioning = false;
  let fading: number | undefined;

  function release(): void {
    window.clearInterval(holding);
    window.clearTimeout(fading);
    holding = undefined;
    fading = undefined;
    auditioning = false;

    for (const cue of [looping, last]) {
      if (cue) {
        audio?.stop(cue);
      }
    }

    looping = undefined;
    last = undefined;
    trigger.textContent = 'Trigger';
  }

  function stop(): void {
    window.clearInterval(timer);
    audio = undefined;
    void sink.close();
    release();
    theme.textContent = 'Play theme';
    trigger.disabled = true;
    impact.disabled = true;
    playing.textContent = theme.disabled ? 'This browser needs Web Audio to listen.' : 'Ready';
  }

  async function toggleTheme(): Promise<void> {
    if (audio) {
      stop();

      return;
    }

    theme.disabled = true;
    await sink.activate();
    theme.disabled = false;

    if (!dialog.open) {
      stop();

      return;
    }

    const player = synthesizer({
      ...sink,
      playTones(frequencies, attacks, beat) {
        sink.playTones(frequencies, attacks, beat);

        // Show the theme when its first note actually reaches the speaker.
        if (!auditioning && (trigger.disabled || playing.textContent !== 'Street theme')) {
          trigger.disabled = false;
          impact.disabled = false;
          playing.textContent = 'Street theme';
        }
      },
    });

    player.enqueue(sounds.streetTheme, GameParameters.clock.musicRate);
    player.playMusic();
    audio = player;
    theme.textContent = 'Stop';
    playing.textContent = 'Starting…';
    const advance = player.timer(performance.now());

    timer = window.setInterval(() => advance(performance.now()), AUDIO_POLL_MS);
  }

  theme.addEventListener('click', () => void toggleTheme());
  trigger.addEventListener('click', () => {
    if (!audio) {
      return;
    }

    const held = looping !== undefined;

    // Allow a new audition to interrupt even another copy of the same effect.
    release();

    if (held) {
      return;
    }

    const { cue, milliseconds } = chosen();

    auditioning = true;
    audio.play(cue, choice.value);
    playing.textContent = choice.selectedOptions.item(0)?.text ?? choice.value;

    if (cue.loop) {
      looping = cue;
      trigger.textContent = 'Release';
      holding = window.setInterval(() => audio?.play(cue, choice.value), AUDIO_INTERVAL_MS);
    } else {
      last = cue;
      fading = window.setTimeout(release, milliseconds);
    }
  });
  choice.addEventListener('change', release);
  impact.addEventListener('click', () => audio?.playNoise(sounds.impact));

  if (typeof AudioContext === 'undefined') {
    theme.disabled = true;
    playing.textContent = 'This browser needs Web Audio to listen.';
  }

  dialog.addEventListener('close', stop);
  window.addEventListener('pagehide', stop);
  check.addEventListener('click', () => dialog.showModal());
  check.disabled = false;

  if (location.hash === '#sound') {
    dialog.showModal();
  }
}
