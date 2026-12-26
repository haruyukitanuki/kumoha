export type KnownKumohaErrorReason =
  | "AUTHENTICATION_ERROR"
  | "SESSION_UNINITIALISED"
  | "THEME_NOT_FOUND"
  | "MIKASAGAWA_API_ERROR"
  | "UNSUPPORTED_COMMAND"
  | "INVALID_COMMAND"
  | "INVALID_JSON"
  | "UNKNOWN_ERROR";

// Known reasons give autocomplete; the `string & {}` arm keeps future server codes valid.
export type KumohaErrorReason = KnownKumohaErrorReason | (string & {});

export class KumohaError extends Error {
  readonly reason: KumohaErrorReason;

  /** Creates an error with a machine-readable reason and an optional message that defaults to it. */
  constructor(reason: KumohaErrorReason, message?: string) {
    super(`(KumohaError) ${message ?? reason}`);
    this.name = "KumohaError";
    this.reason = reason;
  }
}

/**
 * Returns the error when it is already a KumohaError, otherwise wraps its message as an unknown
 * error.
 */
export const toKumohaError = (error: unknown): KumohaError => {
  if (error instanceof KumohaError) {
    return error;
  }

  return new KumohaError("UNKNOWN_ERROR", error instanceof Error ? error.message : String(error));
};
