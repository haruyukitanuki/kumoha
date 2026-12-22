import type { KumohaFrame } from "../wrappers/kumoha-frame.js";
import type { KumohaProfile } from "../wrappers/kumoha-profile.js";
import type { KumohaError, KumohaErrorReason } from "./errors.js";

export interface KumohaUserPrefs {
  [key: string]: unknown;
}

export interface KumohaConnection {
  deviceId: string;
  roomId: string;
}

export type KumohaConnectionState =
  | "connecting"
  | "authenticating"
  | "authenticated"
  | "auth-error"
  | "disconnected";

export interface KumohaConnectionError {
  reason: KumohaErrorReason;
  message?: string;
}

export interface KumohaConnectionMeta {
  connected: boolean;
  state: KumohaConnectionState;
  connection: KumohaConnection | null;
  error: KumohaConnectionError | null;
}

export interface KumohaSnapshot {
  frame: KumohaFrame;
  profile: KumohaProfile | null;
  connection: KumohaConnectionMeta;
  userPrefs: KumohaUserPrefs;
}

/** Copies a KumohaError's reason and message into connection metadata. */
export const toConnectionError = (error: KumohaError): KumohaConnectionError => ({
  reason: error.reason,
  message: error.message,
});
