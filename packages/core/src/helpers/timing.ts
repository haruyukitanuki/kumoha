interface AbortableOptions {
  signal?: AbortSignal;
}

/** Resolves after ms milliseconds or as soon as the signal aborts. */
export const sleep = (ms: number, options: AbortableOptions = {}): Promise<void> =>
  new Promise<void>((resolve) => {
    const { signal } = options;

    if (signal?.aborted === true) {
      resolve();
      return;
    }

    let timer: ReturnType<typeof setTimeout> | null = null;

    /** Clears the timer, detaches the abort listener, and resolves the wait. */
    const finish = (): void => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      signal?.removeEventListener("abort", finish);
      resolve();
    };

    timer = setTimeout(finish, ms);
    signal?.addEventListener("abort", finish, { once: true });
  });

/**
 * Runs fn immediately and then every ms milliseconds after each run settles, stopping on the first
 * rejection or when stop is called.
 */
export const interval = (fn: () => void | Promise<void>, ms: number): { stop(): void } => {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;

  /** Stops future runs and clears the pending timer. */
  const stop = (): void => {
    if (stopped) return;

    stopped = true;

    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  /** Invokes fn, stops on rejection, and schedules the next run unless stopped. */
  const run = async (): Promise<void> => {
    timer = null;

    try {
      await fn();
    } catch {
      stop();
      return;
    }

    if (stopped) return;

    timer = setTimeout(() => void run(), ms);
  };

  void run();

  return { stop };
};
