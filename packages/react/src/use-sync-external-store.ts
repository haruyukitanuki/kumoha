// The React-team package ships JavaScript only and this package does not depend on
// @types/use-sync-external-store, so the untyped module boundary is typed once here.
// @ts-expect-error: use-sync-external-store has no bundled or installed declarations.
import { useSyncExternalStoreWithSelector as withSelector } from "use-sync-external-store/with-selector";

export type KumohaEqualityFn<Selection> = (a: Selection, b: Selection) => boolean;

/**
 * Typed wrapper for React's useSyncExternalStoreWithSelector (use-sync-external-store/with-selector).
 * Selects a slice from an external store with an optional equality function.
 */
export const useSyncExternalStoreWithSelector = withSelector as <Snapshot, Selection>(
  subscribe: (onStoreChange: () => void) => () => void,
  getSnapshot: () => Snapshot,
  getServerSnapshot: (() => Snapshot) | undefined,
  selector: (snapshot: Snapshot) => Selection,
  isEqual?: KumohaEqualityFn<Selection>,
) => Selection;
