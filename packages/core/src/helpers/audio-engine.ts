import { sleep } from "./timing.js";

export type AudioSequence = ReadonlyArray<string | number | null | undefined>;

export interface AudioEngineOptions {
  volume?: number;
  audioContextFactory?: () => AudioContext | null;
  /** Preloads the sequence in the background on first playback. Defaults to true. */
  preload?: boolean;
}

/** Clamps a volume to the 0 to 1 range, mapping non-finite inputs to 0. */
const clampVolume = (value: number): number => {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
};

let sharedContext: AudioContext | null = null;

/** Returns a lazily created shared audio context, or null when the environment has no usable one. */
const getSharedAudioContext = (): AudioContext | null => {
  if (sharedContext !== null) return sharedContext;
  if (typeof globalThis.AudioContext !== "function") return null;

  try {
    sharedContext = new globalThis.AudioContext();
  } catch {
    return null;
  }

  return sharedContext;
};

export class AudioEngine {
  private readonly sequence: AudioSequence;
  private readonly audioContextFactory: () => AudioContext | null;
  private readonly buffers = new Map<string, Promise<AudioBuffer | null>>();
  private readonly runs = new Set<AbortController>();
  private readonly preloadEnabled: boolean;
  private preloadStarted = false;
  private currentVolume: number;
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  /** Creates an engine that plays the given sequence at a clamped initial volume. */
  constructor(sequence: AudioSequence = [], options: AudioEngineOptions = {}) {
    this.sequence = sequence;
    this.audioContextFactory = options.audioContextFactory ?? getSharedAudioContext;
    this.preloadEnabled = options.preload ?? true;
    this.currentVolume = clampVolume(options.volume ?? 1);
  }

  /** Current volume in the 0 to 1 range. */
  get volume(): number {
    return this.currentVolume;
  }

  /** Sets the volume clamped to the 0 to 1 range and applies it to an active master gain. */
  set volume(value: number) {
    this.currentVolume = clampVolume(value);

    if (this.masterGain !== null) {
      this.masterGain.gain.value = this.currentVolume;
    }
  }

  /** Loads and decodes an audio URL, caching the buffer and retrying after a failure. */
  private async load(url: string, signal?: AbortSignal): Promise<AudioBuffer | null> {
    const cached = this.buffers.get(url);
    if (cached !== undefined) return cached;

    const pending = this.decode(url, signal);
    this.buffers.set(url, pending);

    const buffer = await pending;
    if (buffer === null) this.buffers.delete(url);
    return buffer;
  }

  /** Plays the whole sequence once, aborting when stop is called. */
  play = async (): Promise<void> => {
    await this.run((signal) => this.playSequence(signal));
  };

  /**
   * Repeats the sequence every checkIntervalMs while condition returns true, stopping when stop
   * aborts or the condition turns false.
   */
  playUntilCondition = async (
    condition: () => boolean,
    checkIntervalMs: number = 500,
  ): Promise<void> => {
    await this.run(async (signal) => {
      while (!signal.aborted && condition()) {
        await this.playSequence(signal);

        if (signal.aborted || !condition()) return;

        await sleep(checkIntervalMs, { signal });
      }
    });
  };

  /** Aborts active runs and stops every source currently playing. */
  stop = (): void => {
    for (const run of [...this.runs]) {
      run.abort();
    }

    this.runs.clear();
  };

  /**
   * Fetches and decodes an audio URL, returning null when fetching, decoding, or audio context
   * acquisition fails.
   */
  private async decode(url: string, signal?: AbortSignal): Promise<AudioBuffer | null> {
    try {
      const context = this.acquireContext();
      if (context === null) return null;

      const response = await fetch(url, { signal });
      const data = await response.arrayBuffer();

      return await context.decodeAudioData(data);
    } catch {
      return null;
    }
  }

  /**
   * Lazily creates the engine's audio context and master gain, or returns null when the factory
   * yields none.
   */
  private acquireContext(): AudioContext | null {
    if (this.context !== null) return this.context;

    const context = this.audioContextFactory();
    if (!context) return null;

    this.context = context;
    this.masterGain = context.createGain();
    this.masterGain.gain.value = this.currentVolume;
    this.masterGain.connect(context.destination);

    return context;
  }

  /** Starts the one-time background sequence preload on the first playback request. */
  private startPreload(signal: AbortSignal): void {
    if (!this.preloadEnabled || this.preloadStarted) return;

    this.preloadStarted = true;

    const urls = this.sequence.filter(
      (entry): entry is string => typeof entry === "string" && entry.length > 0,
    );

    void Promise.all(urls.map((url) => this.load(url, signal))).catch(() => undefined);
  }

  /** Runs a cancellable playback body and unregisters its abort controller when done. */
  private async run(body: (signal: AbortSignal) => Promise<void>): Promise<void> {
    const controller = new AbortController();
    this.runs.add(controller);
    this.startPreload(controller.signal);

    try {
      await body(controller.signal);
    } finally {
      this.runs.delete(controller);
    }
  }

  /**
   * Plays each URL and waits through positive numeric delays in milliseconds in order until
   * aborted or exhausted.
   */
  private async playSequence(signal: AbortSignal): Promise<void> {
    for (const entry of this.sequence) {
      if (signal.aborted) return;

      if (typeof entry === "string") {
        if (entry.length === 0) continue;

        const buffer = await this.load(entry, signal);
        if (signal.aborted) return;
        if (buffer !== null) await this.playBuffer(buffer, signal);

        continue;
      }

      if (typeof entry === "number" && entry > 0) {
        await sleep(entry, { signal });
      }
    }
  }

  /** Plays one decoded buffer through the master gain and resolves when it ends or the run aborts. */
  private playBuffer(buffer: AudioBuffer, signal: AbortSignal): Promise<void> {
    return new Promise<void>((resolve) => {
      const context = this.context;
      if (signal.aborted || context === null || this.masterGain === null) {
        resolve();
        return;
      }

      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(this.masterGain);

      let settled = false;

      /** Settles playback once, detaches the abort listener, and releases the source. */
      const finish = (): void => {
        if (settled) return;

        settled = true;
        signal.removeEventListener("abort", onAbort);
        resolve();
      };

      /** Stops the source and settles playback when the run aborts. */
      const onAbort = (): void => {
        source.stop();
        finish();
      };

      signal.addEventListener("abort", onAbort, { once: true });
      source.onended = finish;

      if (context.state === "suspended") {
        void context.resume().catch(() => undefined);
      }

      try {
        source.start();
      } catch {
        finish();
      }
    });
  }
}
