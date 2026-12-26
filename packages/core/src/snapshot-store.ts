import { emptyOutputDataFrame } from "@tanuden/rudolf";
import type { KumohaConnectionMeta, KumohaSnapshot } from "./types/kumoha.js";
import { KumohaFrame } from "./wrappers/kumoha-frame.js";

/**
 * Builds the disconnected initial snapshot with an empty frame, no profile, and empty user
 * preferences.
 */
export const createInitialSnapshot = (): KumohaSnapshot => ({
  frame: new KumohaFrame(emptyOutputDataFrame()),
  profile: null,
  connection: {
    connected: false,
    state: "disconnected",
    connection: null,
    error: null,
  },
  userPrefs: {},
});

export interface SnapshotStore {
  getSnapshot(): KumohaSnapshot;
  subscribe(listener: () => void): () => void;
  patch(partial: Partial<KumohaSnapshot>): void;
  patchConnection(partial: Partial<KumohaConnectionMeta>): void;
}

/**
 * Creates a snapshot store that batches listener notifications into an animation frame in
 * browsers and flushes them immediately elsewhere.
 */
export const createSnapshotStore = (): SnapshotStore => {
  let snapshot = createInitialSnapshot();
  const listeners = new Set<() => void>();
  const mode = typeof requestAnimationFrame === "function" ? "raf" : "immediate";
  let pendingFrame: number | null = null;

  /** Delivers every listener's notification and clears the pending frame. */
  const flush = (): void => {
    pendingFrame = null;

    for (const listener of listeners) {
      listener();
    }
  };

  /**
   * Notifies listeners now outside a browser, or schedules one batched notification in a browser.
   */
  const notify = (): void => {
    if (mode === "immediate") {
      flush();
      return;
    }

    if (pendingFrame !== null || listeners.size === 0) {
      return;
    }

    pendingFrame = requestAnimationFrame(flush);
  };

  /** Returns the latest snapshot object. */
  const getSnapshot = (): KumohaSnapshot => snapshot;

  /**
   * Registers a change listener and returns an unsubscribe function that cancels a pending
   * animation frame after the last listener leaves.
   */
  const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);

      if (listeners.size === 0 && pendingFrame !== null) {
        cancelAnimationFrame(pendingFrame);
        pendingFrame = null;
      }
    };
  };

  /** Replaces the snapshot with a partial update and schedules listeners. */
  const patch = (partial: Partial<KumohaSnapshot>): void => {
    snapshot = { ...snapshot, ...partial };
    notify();
  };

  /** Merges partial connection metadata into the current connection state. */
  const patchConnection = (partial: Partial<KumohaConnectionMeta>): void => {
    patch({ connection: { ...snapshot.connection, ...partial } });
  };

  return { getSnapshot, subscribe, patch, patchConnection };
};
