import type {
  KumohaConnectionMeta,
  KumohaFrame,
  KumohaProfile,
  KumohaSnapshot,
  KumohaUserPrefs,
} from "@tanuden/kumoha";
import { createInitialSnapshot } from "@tanuden/kumoha";
import { useCallback } from "react";
import { useKumohaClient } from "../context.js";
import type { KumohaEqualityFn } from "../use-sync-external-store.js";
import { useSyncExternalStoreWithSelector } from "../use-sync-external-store.js";

const serverSnapshot = createInitialSnapshot();
/** Returns the same initial snapshot on every call for server rendering. */
const getServerSnapshot = (): KumohaSnapshot => serverSnapshot;

const selectProfile = (snapshot: KumohaSnapshot): KumohaProfile | null => snapshot.profile;
const selectConnection = (snapshot: KumohaSnapshot): KumohaConnectionMeta => snapshot.connection;
const selectUserPrefs = (snapshot: KumohaSnapshot): KumohaUserPrefs => snapshot.userPrefs;

/**
 * Subscribes to the client snapshot and returns the selected slice. Triggers a re-render only when
 * the equality check reports a change.
 */
export const useKumohaSelector = <T>(
  selector: (snapshot: KumohaSnapshot) => T,
  equalityFn?: KumohaEqualityFn<T>,
): T => {
  const client = useKumohaClient();
  const subscribe = useCallback((listener: () => void) => client.subscribe(listener), [client]);
  const getSnapshot = useCallback(() => client.getSnapshot(), [client]);

  return useSyncExternalStoreWithSelector(
    subscribe,
    getSnapshot,
    getServerSnapshot,
    selector,
    equalityFn,
  );
};

/** Selects derived data from the current KumohaFrame, with an optional equality function. */
export const useKumohaFrame = <T>(
  selector: (frame: KumohaFrame) => T,
  equalityFn?: KumohaEqualityFn<T>,
): T => useKumohaSelector((snapshot) => selector(snapshot.frame), equalityFn);

/** Returns the current simulator KumohaProfile, or null until one loads. */
export const useKumohaProfile = (): KumohaProfile | null => useKumohaSelector(selectProfile);

/** Reads the client's current connection state metadata. */
export const useKumohaConnection = (): KumohaConnectionMeta => useKumohaSelector(selectConnection);

/** Reads the active theme's user preferences from the client snapshot. */
export const useKumohaUserPrefs = (): KumohaUserPrefs => useKumohaSelector(selectUserPrefs);
