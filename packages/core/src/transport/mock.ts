import type { OutputDataFrame, SimulatorProfile } from "@tanuden/rudolf";
import { emptyOutputDataFrame } from "@tanuden/rudolf";
import { KumohaError } from "../types/errors.js";
import type { KumohaUserPrefs } from "../types/kumoha.js";
import type { KumohaTransport } from "../types/transport.js";
import { EVENTS } from "../utils/events.js";

export interface KumohaMockData {
  frame?: OutputDataFrame;
  profile?: SimulatorProfile | null;
  userPrefs?: KumohaUserPrefs;
}

type MockAckHandler = (payload: unknown) => unknown;

export class MockTransport implements KumohaTransport {
  connected = false;

  readonly calls: Array<{ event: string; payload?: unknown }> = [];

  private readonly _listeners = new Map<string, Set<(payload: unknown) => void>>();

  private readonly _ackHandlers = new Map<string, MockAckHandler>();

  private readonly _script: Array<{ readonly value: unknown }> = [];

  /** Marks the mock as connected and emits a connect event once. */
  connect(): void {
    if (this.connected) {
      return;
    }

    this.connected = true;
    this.emit("connect");
  }

  /** Marks the mock as disconnected and emits a disconnect event when connected. */
  disconnect(): void {
    if (!this.connected) {
      return;
    }

    this.connected = false;
    this.emit("disconnect");
  }

  /** Adds a listener for an event name. */
  on(event: string, listener: (payload: unknown) => void): void {
    const listeners = this._listeners.get(event);

    if (listeners === undefined) {
      this._listeners.set(event, new Set([listener]));
      return;
    }

    listeners.add(listener);
  }

  /** Removes a listener for an event name and drops an empty listener set. */
  off(event: string, listener: (payload: unknown) => void): void {
    const listeners = this._listeners.get(event);

    if (listeners === undefined) {
      return;
    }

    listeners.delete(listener);

    if (listeners.size === 0) {
      this._listeners.delete(event);
    }
  }

  /** Calls every listener registered for an event name with the payload. */
  emit(event: string, payload?: unknown): void {
    const listeners = this._listeners.get(event);

    if (listeners === undefined) {
      return;
    }

    for (const listener of listeners) {
      listener(payload);
    }
  }

  /** Queues acknowledgement values for later emitWithAck calls in order. */
  ackWith(...values: unknown[]): this {
    for (const value of values) {
      this._script.push({ value });
    }

    return this;
  }

  /** Registers a handler that computes the acknowledgement for an event. */
  onAck(event: string, handler: MockAckHandler): this {
    this._ackHandlers.set(event, handler);
    return this;
  }

  /**
   * Registers login, preference, and profile ack handlers, then emits the supplied mock data for
   * the theme.
   */
  injectMockData(data: KumohaMockData, themeName: string): this {
    // The client joins as soon as it connects, so the mock data answers the login and prefs requests.
    this.onAck(EVENTS.login, () => ({
      deviceId: "mock",
      roomId: "mock",
    }));
    this.onAck(EVENTS.userPrefs, () => data.userPrefs ?? {});
    this.onAck(EVENTS.profile, () => ({
      simProfile: data.profile ?? null,
    }));

    if (data.userPrefs !== undefined) {
      this.emit(EVENTS.userPrefsUpdate, {
        themeName,
        userPrefs: data.userPrefs,
      });
    }

    if (data.frame !== undefined) {
      this.emit(EVENTS.frame, data.frame);
      return this;
    }

    // The join's profile request delivers the mock profile; the frame below only seeds the store
    // with the scenario's frame shape.
    if (data.profile !== undefined && data.profile !== null) {
      this.emit(EVENTS.frame, {
        ...emptyOutputDataFrame(),
        scenarioId: data.profile.scenarioId,
      });
    }

    return this;
  }

  /**
   * Records the call and resolves with the result of a registered ack handler or the next scripted
   * value.
   *
   * @throws {KumohaError} When neither a handler nor a scripted value is available.
   */
  async emitWithAck(event: string, payload?: unknown): Promise<unknown> {
    this.calls.push({ event, payload });

    const handler = this._ackHandlers.get(event);

    if (handler !== undefined) {
      return handler(payload);
    }

    const step = this._script.shift();

    if (step !== undefined) {
      return step.value;
    }

    throw new KumohaError("UNKNOWN_ERROR", `No acknowledgement scripted for "${event}"`);
  }
}
