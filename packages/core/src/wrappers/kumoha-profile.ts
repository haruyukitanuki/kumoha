import type { SimulatorProfile } from "@tanuden/rudolf";
import { emptySimulatorProfile } from "@tanuden/rudolf";
import { isSupported } from "../helpers/capabilities.js";
import {
  getLampIndex,
  getPhaseCode,
  getPhaseSpeed,
  getTransponderName,
} from "../helpers/vocabularies.js";
import { installSectionGetters } from "../utils/section-getters.js";

// biome-ignore lint/suspicious/noUnsafeDeclarationMerging: class/interface merging supplies the generated section fields
export class KumohaProfile {
  readonly #raw: SimulatorProfile;

  /** Wraps a Rudolf simulator profile and freezes the wrapper. */
  constructor(raw: SimulatorProfile) {
    this.#raw = raw;
    Object.freeze(this);
  }

  /** The underlying Rudolf profile. */
  get raw(): SimulatorProfile {
    return this.#raw;
  }

  /** Reports whether the profile declares support for a capability key. */
  supports(key: string): boolean {
    return isSupported(this.#raw.capabilities, key);
  }

  /**
   * Index of the named lamp in the profile or default vocabulary, resolving defaults even with no
   * profile override, or null when unknown.
   */
  lampIndex(name: string): number | null {
    return getLampIndex(this.#raw.vocabularies, name);
  }

  /** Signal phase code for a phase number, or null when unknown. */
  phaseCode(phase: number): string | null {
    return getPhaseCode(this.#raw.vocabularies, phase);
  }

  /** Speed limit for a signal phase, or null when unknown. */
  phaseSpeed(phase: number): number | null {
    return getPhaseSpeed(this.#raw.vocabularies, phase);
  }

  /** Display name for a transponder code, or null when unknown. */
  transponderName(code: string): string | null {
    return getTransponderName(this.#raw.vocabularies, code);
  }

  static {
    installSectionGetters(this.prototype, "KumohaProfile", emptySimulatorProfile(), (instance) => {
      return instance.#raw;
    });
  }
}

export interface KumohaProfile extends SimulatorProfile {}
