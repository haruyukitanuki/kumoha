/**
 * Reports whether a value is a plain object: its prototype is `Object.prototype` or `null`.
 * Arrays, class instances, and built-ins such as `Date` or `Map` are not records.
 */
export const isRecord = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

/**
 * Walks a value against the previous tree and reuses every structurally equal subtree while
 * rebuilding changed branches.
 */
const shareTree = (previous: unknown, next: unknown): unknown => {
  if (previous === next) {
    return next;
  }

  if (Array.isArray(next)) {
    if (!Array.isArray(previous)) {
      return next;
    }

    let changed = previous.length !== next.length;
    const shared = next.map((item, index) => {
      const candidate: unknown = previous[index];
      const value = shareTree(candidate, item);

      if (!Object.is(value, candidate)) {
        changed = true;
      }

      return value;
    });

    return changed ? shared : previous;
  }

  if (isRecord(next)) {
    if (!isRecord(previous)) {
      return next;
    }

    const nextKeys = Object.keys(next);
    let changed = nextKeys.length !== Object.keys(previous).length;
    const shared: Record<string, unknown> = {};

    for (const key of nextKeys) {
      if (!Object.hasOwn(previous, key)) {
        changed = true;
        shared[key] = next[key];
        continue;
      }

      const candidate = previous[key];
      const value = shareTree(candidate, next[key]);

      if (!Object.is(value, candidate)) {
        changed = true;
      }

      shared[key] = value;
    }

    return changed ? shared : previous;
  }

  return next;
};

/**
 * Returns a version of next that reuses structurally equal subtrees from previous, or next itself
 * when previous is null.
 */
export const shareStructure = <T>(previous: T | null, next: T): T => {
  if (previous === null) {
    return next;
  }

  return shareTree(previous, next) as T;
};
