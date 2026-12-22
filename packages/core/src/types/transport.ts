export interface KumohaAckError {
  _error: true;
  because: string;
  message?: string;
}

/** Narrows a value to a console acknowledgement error tagged with `_error: true`. */
export const isAckError = (value: unknown): value is KumohaAckError => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as { _error?: unknown; because?: unknown; message?: unknown };

  return (
    candidate._error === true &&
    typeof candidate.because === "string" &&
    (candidate.message === undefined || typeof candidate.message === "string")
  );
};

// The seam between client logic and the wire. Payloads and acks cross untyped; the client narrows
// them where it reads.
export interface KumohaTransport {
  readonly connected: boolean;
  /** Starts or reopens the transport connection. */
  connect(): void;
  /** Closes the transport connection. */
  disconnect(): void;
  /** Registers a listener for an event name. */
  on(event: string, listener: (payload: unknown) => void): void;
  /** Removes a listener registered for an event name. */
  off(event: string, listener: (payload: unknown) => void): void;
  /** Sends an event and resolves with its acknowledgement payload. */
  emitWithAck(event: string, payload?: unknown): Promise<unknown>;
}
