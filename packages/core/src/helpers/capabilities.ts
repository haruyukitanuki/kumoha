import type { Capabilities } from "@tanuden/rudolf";
import { NextItemArrayType } from "@tanuden/rudolf";

/** Reports whether a capability map explicitly declares a key, even when the value disables it. */
export const declaresCapability = (
  capabilities: Capabilities | null | undefined,
  key: string,
): boolean =>
  capabilities !== null && capabilities !== undefined && Object.hasOwn(capabilities, key);

/**
 * Reads a capability value, degrading a missing map or key to null so profile-optional callers
 * never see undefined.
 */
export const getCapability = (
  capabilities: Capabilities | null | undefined,
  key: string,
): unknown => (declaresCapability(capabilities, key) ? (capabilities?.[key] ?? null) : null);

/** Reports whether a capability is enabled; absent keys, false, and `None` are unsupported. */
export const isSupported = (
  capabilities: Capabilities | null | undefined,
  key: string,
): boolean => {
  const value = getCapability(capabilities, key);

  return value !== null && value !== false && value !== NextItemArrayType.None;
};
