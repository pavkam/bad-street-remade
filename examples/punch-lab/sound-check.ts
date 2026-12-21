import { browserAudioSink } from 'badstr/audio/browser-audio-sink.js';
import { synthesizer } from 'badstr/audio/synthesizer.js';
import { GameParameters } from 'badstr/parameters.js';
import { AUDIO_INTERVAL_MS, AUDIO_POLL_MS } from 'badstr/audio/time.js';
import { type Patch, patchMs } from 'badstr/audio/percussion.js';
import { effect, percussion, type Score } from 'badstr/sounds/effects/index.js';
import * as sounds from 'badstr/sounds/index.js';
import { ok, requiredElement } from 'badstr/utils.js';

function save(name: string, score: Score | Patch): void {
  const link = document.createElement('a');
  const json = new Blob([`${JSON.stringify(score, null, 2)}\n`], { type: 'application/json' });
  const file = name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

  link.href = URL.createObjectURL(json);
  link.download = `${file}.json`;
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

/** Audition a copy of a score between runs. Leave the game's tracks untouched. */
export function soundCheck(): void {
  const check = requiredElement('#check', HTMLButtonElement);
  const dialog = requiredElement('#sound', HTMLDialogElement);
  const choice = requiredElement('#effect', HTMLSelectElement);
  const parts = requiredElement('#voices', HTMLDivElement);
  const bend = requiredElement('#bend', HTMLInputElement);
  const value = requiredElement('#bend-value', HTMLOutputElement);
  const theme = requiredElement('#theme', HTMLButtonElement);
  const trigger = requiredElement('#trigger', HTMLButtonElement);
  const impact = requiredElement('#impact', HTMLButtonElement);
  const playing = requiredElement('#playing', HTMLElement);
  const originals = new Map<string, Score | Patch>();
  const edits = new Map<string, Score | Patch>();
  // The loop now being auditioned, kept so it can be released.
  let looping: ReturnType<typeof percussion> | undefined;

  for (const [name, sound] of Object.entries(sounds)) {
    if ('score' in sound) {
      const title = name.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);

      originals.set(name, sound.score);
      choice.add(new Option(title.charAt(0).toUpperCase() + title.slice(1), name));
    }
  }

  function score(): Score | Patch {
    const current = edits.get(choice.value) ?? originals.get(choice.value);

    ok(current, 'Choose an effect');

    return current;
  }

  function show(): void {
    const current = score();

    // A percussive sound is shaped in its JSON file: it has no bend or waveforms to pick here.
    bend.disabled = 'layers' in current;

    if ('layers' in current) {
      value.value = 'percussion';
      parts.replaceChildren();

      return;
    }

    const { bendMs, parts: voices } = current;

    bend.value = String(bendMs);
    value.value = `${String(bendMs)} ms`;
    parts.replaceChildren(...voices.map(({ wave }, index) => waveSelector(wave, index)));
  }

  function edit(): void {
    const waves = parts.querySelectorAll('select');
    const bendMs = bend.valueAsNumber;

    const current = score();

    ok(!('layers' in current), 'Only a pitched score can be edited here');
    value.value = `${String(bendMs)} ms`;
    edits.set(choice.value, {
      ...current,
      bendMs,
      parts: current.parts.map((part, index) => ({ ...part, wave: waves.item(index).value })),
    });
  }

  choice.value = 'lowHit';
  bend.max = String(Math.floor(AUDIO_INTERVAL_MS));
  show();
  choice.addEventListener('change', show);
  bend.addEventListener('input', edit);
  parts.addEventListener('change', edit);
  requiredElement('#reset-sound', HTMLButtonElement).addEventListener('click', () => {
    edits.delete(choice.value);
    show();
  });
  requiredElement('#save-sound', HTMLButtonElement).addEventListener('click', () => {
    save(choice.value, score());
  });

  /** The chosen sound sits in the mix here as it does in the game. */
  function mixing(): { priority: number; duckDb: number } {
    const shipped = sounds[choice.value as keyof typeof sounds] as {
      readonly voicing?: { readonly priority?: number; readonly duckDb?: number };
      readonly patch?: { readonly priority?: number; readonly duckDb?: number };
    };
    const { priority = 1, duckDb = 0 } = shipped.voicing ?? shipped.patch ?? {};

    return { priority, duckDb };
  }

  const sink = browserAudioSink();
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

    if (looping) {
      audio?.stop(looping);
      looping = undefined;
    }

    audio?.playMusic();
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
      releaseEffect(voicing) {
        sink.releaseEffect?.(voicing);

        // A pitched effect has ended. A percussive one gives the label back by its own timer.
        if (holding === undefined && fading === undefined) {
          auditioning = false;
        }
      },
      playTones(frequencies, voicing) {
        sink.playTones(frequencies, voicing);

        // Show the theme when its first note actually reaches the speaker.
        if (
          !voicing &&
          !auditioning &&
          (trigger.disabled || playing.textContent !== 'Street theme')
        ) {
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

    const current = score();

    if ('layers' in current) {
      const held = current.loop === true && looping !== undefined;

      release();

      if (held) {
        return;
      }

      const sound = percussion(current, mixing());

      auditioning = true;
      audio.play(sound, choice.value);
      playing.textContent = choice.selectedOptions.item(0)?.text ?? choice.value;

      if (current.loop) {
        looping = sound;
        trigger.textContent = 'Release';
        holding = window.setInterval(() => audio?.play(sound, choice.value), AUDIO_INTERVAL_MS);
      } else {
        fading = window.setTimeout(release, patchMs(current));
      }

      return;
    }

    const loops = current.parts.some((part) => part.loop);

    if (loops && trigger.textContent === 'Release') {
      release();

      return;
    }

    // Allow a new audition to interrupt even another copy of the same effect.
    release();
    auditioning = true;
    audio.play(effect(current, mixing()), choice.value);
    playing.textContent = choice.selectedOptions.item(0)?.text ?? choice.value;

    if (loops) {
      trigger.textContent = 'Release';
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
