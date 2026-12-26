import type { Vocabularies } from "@tanuden/rudolf";
import {
  DEFAULT_LAMP_VOCABULARY,
  DEFAULT_SIGNAL_PHASE_SPEED_VOCABULARY,
  DEFAULT_SIGNAL_PHASE_VOCABULARY,
} from "@tanuden/rudolf";

/** Reads an own entry from a vocabulary table as found/status plus value, or not found. */
const readOwn = <T>(
  table: Readonly<Record<string, T>> | null | undefined,
  key: string,
): [found: boolean, value: T | null] => {
  if (table === null || table === undefined || !Object.hasOwn(table, key)) {
    return [false, null];
  }

  return [true, table[key] ?? null];
};

/** Index for a lamp name from the profile vocabulary or the default table, or null when unknown. */
export const getLampIndex = (vocabularies: Vocabularies | null, name: string): number | null => {
  const [foundOverride, override] = readOwn(vocabularies?.lamps, name);

  if (foundOverride) {
    return override;
  }

  return readOwn(DEFAULT_LAMP_VOCABULARY, name)[1];
};

/** Signal phase code from the profile vocabulary or the default table, or null when unknown. */
export const getPhaseCode = (vocabularies: Vocabularies | null, phase: number): string | null => {
  const key = String(phase);
  return vocabularies?.signalPhase?.[key] ?? DEFAULT_SIGNAL_PHASE_VOCABULARY[key] ?? null;
};

/**
 * Resolves the speed limit for a signal phase, falling back to the default table only for a
 * missing key and never for an explicit null.
 */
export const getPhaseSpeed = (vocabularies: Vocabularies | null, phase: number): number | null => {
  const key = String(phase);
  const [found, speed] = readOwn(vocabularies?.signalPhaseSpeed, key);

  return found ? speed : readOwn(DEFAULT_SIGNAL_PHASE_SPEED_VOCABULARY, key)[1];
};

/** Display name for a transponder code, or null when the profile vocabulary has none. */
export const getTransponderName = (
  vocabularies: Vocabularies | null,
  code: string,
): string | null => readOwn(vocabularies?.transponders, code)[1];
