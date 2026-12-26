/**
 * Installs non-enumerable prototype getters for each document key, including envelope fields such
 * as `kind`, `schemaVersion`, `scenarioId`, and `sentAt`, throwing when a key collides with an
 * existing member.
 */
export const installSectionGetters = <T extends object, Raw extends object>(
  prototype: T,
  className: string,
  sample: Raw,
  read: (instance: T) => Raw,
): void => {
  for (const key of Object.keys(sample)) {
    if (key in prototype) {
      throw new Error(`${className}: section key "${key}" collides with an existing member.`);
    }

    Object.defineProperty(prototype, key, {
      configurable: false,
      enumerable: false,
      /** Reads the document value from the instance through the supplied reader. */
      get(this: T): unknown {
        return read(this)[key as keyof Raw];
      },
    });
  }
};
