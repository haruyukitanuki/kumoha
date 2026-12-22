import type { OutputDataFrame, Signal, Station } from "@tanuden/rudolf";
import { emptyOutputDataFrame, NextItemArrayType } from "@tanuden/rudolf";
import { getCapability } from "../helpers/capabilities.js";
import {
  getDistanceToStation,
  getNextStation,
  getNextStopStation,
  getNextTimeTakenStation,
  getRemainingStations,
} from "../helpers/stations.js";
import { getLampIndex } from "../helpers/vocabularies.js";
import { installSectionGetters } from "../utils/section-getters.js";
import type { KumohaProfile } from "./kumoha-profile.js";

// biome-ignore lint/suspicious/noUnsafeDeclarationMerging: class/interface merging supplies the generated section fields
export class KumohaFrame {
  readonly #raw: OutputDataFrame;
  readonly #profile: KumohaProfile | null;
  #nextStopStation: Station | null | undefined;
  #nextTimeTakenStation: Station | null | undefined;
  #remaining: Station[] | undefined;
  #remainingWithPrevious: Station[] | undefined;
  #simClock: Date | null | undefined;

  /** Wraps a Rudolf frame with an optional profile for capability-aware queries and freezes it. */
  constructor(raw: OutputDataFrame, profile?: KumohaProfile | null) {
    this.#raw = raw;
    this.#profile = profile ?? null;
    Object.freeze(this);
  }

  /** The underlying Rudolf frame. */
  get raw(): OutputDataFrame {
    return this.#raw;
  }

  /** Reports whether the attached profile declares support for a capability key. */
  supports(key: string): boolean {
    return this.#profile?.supports(key) ?? false;
  }

  /** Raw capability value from the attached profile, or null when absent. */
  capability(key: string): unknown {
    return getCapability(this.#profile?.raw.capabilities, key);
  }

  /** Next station from the stations pointer, or null when none is ahead. */
  nextStation(): Station | null {
    return getNextStation(this.#raw.stations);
  }

  /** Distance in meters to the next station, or null when no next station exists. */
  distanceToNextStation(): number | null {
    const next = this.nextStation();
    return next === null ? null : getDistanceToStation(next, this.#raw.physics);
  }

  /** Distance in meters from the train's current position to a station. */
  distanceToStation(station: Station): number {
    return getDistanceToStation(station, this.#raw.physics);
  }

  /**
   * Upcoming stations in order, optionally including the previous station, or null when the
   * profile does not expose the full list.
   */
  remainingStations(opts?: { includePrevious?: boolean }): Station[] | null {
    if (this.capability("stations.next") !== NextItemArrayType.MultiStatic) {
      return null;
    }

    const includePrevious = opts?.includePrevious === true;
    const cached = includePrevious ? this.#remainingWithPrevious : this.#remaining;

    if (cached !== undefined) {
      return [...cached];
    }

    const remaining = getRemainingStations(this.#raw.stations, {
      includePrevious,
    });

    if (includePrevious) {
      this.#remainingWithPrevious = remaining;
    } else {
      this.#remaining = remaining;
    }

    return [...remaining];
  }

  /** Next station that is not a pass stop, or null when none remains. */
  nextStopStation(): Station | null {
    if (this.#nextStopStation === undefined) {
      this.#nextStopStation = getNextStopStation(this.#raw.stations);
    }

    return this.#nextStopStation;
  }

  /** Next timing point station, or null when none remains. */
  nextTimeTakenStation(): Station | null {
    if (this.#nextTimeTakenStation === undefined) {
      this.#nextTimeTakenStation = getNextTimeTakenStation(this.#raw.stations);
    }

    return this.#nextTimeTakenStation;
  }

  /**
   * Reports whether the train is within threshold meters of the next stop station, optionally
   * requiring a full stop.
   */
  isWithinStopPosition(threshold: number, opts?: { stopped?: boolean }): boolean {
    const station = this.nextStopStation();

    if (station === null) {
      return false;
    }

    if (Math.abs(this.distanceToStation(station)) > threshold) {
      return false;
    }

    return opts?.stopped === true ? this.#raw.physics.speed === 0 : true;
  }

  /** Nearest signal ahead, or null when the profile exposes no single or dynamic signal list. */
  nearestSignal(): Signal | null {
    const shape = this.capability("signals.next");

    if (shape !== NextItemArrayType.Single && shape !== NextItemArrayType.MultiDynamic) {
      return null;
    }

    return this.#raw.signals.list[0] ?? null;
  }

  /** Current speed limit in km/h, or null when the section has no posted limit. */
  effectiveSpeedLimit(): number | null {
    const current = this.#raw.speedLimits.current;
    return current >= 0 ? current : null;
  }

  /** Reports whether ATS reports no speed cap. */
  isAtsFree(): boolean {
    return this.#raw.ats.speed === -1;
  }

  /** Reports whether the ATS speed display is blank. */
  isAtsBlank(): boolean {
    return this.#raw.ats.speed === null;
  }

  /** Reports whether the named lamp is lit in the current frame. */
  lampOn(name: string): boolean {
    const index = getLampIndex(this.#profile?.raw.vocabularies ?? null, name);

    if (index === null) {
      return false;
    }

    return (this.#raw.lamps.values[index] ?? 0) !== 0;
  }

  /**
   * Simulated local time parsed from the frame time, or null when the profile does not mark the
   * date as known or the timestamp is invalid.
   */
  simClock(): Date | null {
    if (this.#simClock === undefined) {
      const parsed = this.supports("time.dateKnown") ? new Date(this.#raw.time.sim) : null;
      this.#simClock = parsed !== null && !Number.isNaN(parsed.getTime()) ? parsed : null;
    }

    return this.#simClock === null ? null : new Date(this.#simClock.getTime());
  }

  /** Extension value for a namespace and concern key, or null when absent. */
  extension<T>(ns: string, concern: string): T | null {
    const value = this.#raw.extensions?.[`${ns}:${concern}`];
    return (value as T | undefined) ?? null;
  }

  static {
    installSectionGetters(this.prototype, "KumohaFrame", emptyOutputDataFrame(), (instance) => {
      return instance.#raw;
    });
  }
}

export interface KumohaFrame extends OutputDataFrame {}
