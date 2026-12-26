import { isRecord } from "@tanuden/kumoha";

const isPlainObjectOrArray = (value: unknown): value is Record<string, unknown> =>
  isRecord(value) || Array.isArray(value);

export const shallowCompare = <T>(a: T, b: T): boolean => {
  if (Object.is(a, b)) {
    return true;
  }

  if (!isPlainObjectOrArray(a) || !isPlainObjectOrArray(b)) {
    return false;
  }

  const leftKeys = Object.keys(a);

  if (leftKeys.length !== Object.keys(b).length) {
    return false;
  }

  for (const key of leftKeys) {
    if (!Object.hasOwn(b, key)) {
      return false;
    }

    if (!Object.is(a[key], b[key])) {
      return false;
    }
  }

  return true;
};
