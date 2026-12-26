/** biome-ignore-all lint/suspicious/noConsole: Developer-use library. Need to show debug messages for DX purposes */
import type { Command, SimulatorProfile } from "@tanuden/rudolf";
import {
  buttonCapabilityKey,
  CommandKind,
  commandCapabilityKey,
  SCHEMA_VERSION,
} from "@tanuden/rudolf";
import type { ManagerOptions, SocketOptions } from "socket.io-client";
import type { ButtonAction } from "./helpers/button-actions.js";
import { declaresCapability } from "./helpers/capabilities.js";
import { interval } from "./helpers/timing.js";
import { createSnapshotStore, type SnapshotStore } from "./snapshot-store.js";
import { SocketIOTransport } from "./transport/live.js";
import { KumohaError, toKumohaError } from "./types/errors.js";
import type { KumohaConnection, KumohaSnapshot, KumohaUserPrefs } from "./types/kumoha.js";
import { toConnectionError } from "./types/kumoha.js";
import type { KumohaTransport } from "./types/transport.js";
import { isAckError } from "./types/transport.js";
import { EVENTS } from "./utils/events.js";
import { isNewerVersion, isOutputDataFrame } from "./utils/schema.js";
import { shareStructure } from "./utils/structural-sharing.js";
import { KumohaFrame } from "./wrappers/kumoha-frame.js";
import { KumohaProfile } from "./wrappers/kumoha-profile.js";

export interface KumohaClientOptions {
  themeName: string;
  uri?: string;
  transport?: KumohaTransport;
  socketOptions?: Partial<ManagerOptions & SocketOptions>;
  autoConnect?: boolean;
  // Polls the console profile while authenticated; 0 disables. #applyProfile dedups unchanged responses, so an idle poll never patches the store.
  profileRefreshMs?: number;
  dev?: boolean;
}

const FALLBACK_URI = "http://localhost:58680";

/**
 * Picks the page origin so the console's auth cookie travels with the socket handshake, falling
 * back to the local console when there is no http or https page origin.
 */
const resolveDefaultUri = (): string => {
  if (typeof window === "undefined") {
    return FALLBACK_URI;
  }

  const { protocol } = window.location;

  return protocol === "http:" || protocol === "https:" ? window.location.origin : FALLBACK_URI;
};

export class KumohaClient {
  readonly #store: SnapshotStore;
  readonly #transport: KumohaTransport;
  readonly #themeName: string;
  readonly #dev: boolean;
  readonly #profileRefreshMs: number;
  readonly #buttonSends = new Map<string, number>();
  readonly #warned = new Set<string>();

  #scenarioId: string | null = null;
  #profile: KumohaProfile | null = null;
  #sequenceNumber = 0;
  #joined = false;
  #profilePolling: ReturnType<typeof interval> | null = null;

  /**
   * Creates a client backed by the supplied transport, or by a display Socket.IO connection when
   * none is supplied.
   */
  constructor(options: KumohaClientOptions) {
    const {
      themeName,
      uri = resolveDefaultUri(),
      transport,
      socketOptions,
      autoConnect = true,
      profileRefreshMs = 2000,
      dev = false,
    } = options;

    this.#themeName = themeName;
    this.#dev = dev;
    this.#profileRefreshMs = profileRefreshMs;
    this.#store = createSnapshotStore();
    this.#transport =
      transport ??
      new SocketIOTransport(uri, {
        deviceType: "display",
        socketOptions,
        autoConnect: false,
      });

    this.#transport.on(EVENTS.frame, this.#onFrame);
    this.#transport.on(EVENTS.userPrefsUpdate, this.#onPrefsUpdate);
    this.#transport.on("connect", this.#onConnect);
    this.#transport.on("disconnect", this.#onDisconnect);
    this.#transport.on("connect_error", this.#onConnectError);

    if (autoConnect) {
      this.connect();
    }
  }

  /** Returns the current frame, profile, connection, and user preference snapshot. */
  getSnapshot(): KumohaSnapshot {
    return this.#store.getSnapshot();
  }

  /** Registers a callback for snapshot changes and returns its unsubscribe function. */
  subscribe(listener: () => void): () => void {
    return this.#store.subscribe(listener);
  }

  /** Marks the connection as connecting while offline and asks the transport to connect. */
  connect(): void {
    if (!this.#transport.connected) {
      this.#store.patchConnection({ state: "connecting", connected: false });
    }

    this.#transport.connect();
  }

  /** Stops profile polling, removes transport listeners, and disconnects the transport. */
  dispose(): void {
    this.#stopProfilePolling();
    this.#transport.off(EVENTS.frame, this.#onFrame);
    this.#transport.off(EVENTS.userPrefsUpdate, this.#onPrefsUpdate);
    this.#transport.off("connect", this.#onConnect);
    this.#transport.off("disconnect", this.#onDisconnect);
    this.#transport.off("connect_error", this.#onConnectError);
    this.#transport.disconnect();
    this.#store.patchConnection({
      connected: false,
      state: "disconnected",
      connection: null,
    });
  }

  /**
   * Reports whether the profile supports a command and an optional button action, always allowing
   * sends before a profile is loaded.
   */
  canSend(kind: CommandKind, action?: ButtonAction): boolean {
    if (this.#profile === null) {
      return true;
    }

    if (!this.#profile.supports(commandCapabilityKey(kind))) {
      return false;
    }

    if (action === undefined) {
      return true;
    }

    return this.#declaredCapabilitySupport(buttonCapabilityKey(action)) ?? true;
  }

  /**
   * Sends any prescribed Rudolf command to the console without altering values; the producer owns
   * validation, including out-of-range ones.
   *
   * @throws {KumohaError} When the command is unsupported or the console rejects it.
   */
  async sendCommand(command: Command): Promise<void> {
    const { kind } = command;
    const action = kind === CommandKind.SetButton ? command.action : undefined;

    this.#warnSendCapability(kind, action);

    await this.#send(EVENTS.command, { command });
  }

  /**
   * Sends a button press, pulse, or release. Presses and pulses are skipped while the action is
   * still inside its lockout window.
   *
   * @throws {KumohaError} When the command is unsupported or the console rejects it.
   */
  async sendButton(
    action: ButtonAction,
    active: boolean | "pulse",
    opts?: { lockoutMs?: number },
  ): Promise<void> {
    const isPress = active === true || active === "pulse";

    if (isPress && this.#buttonLockedOut(action, opts?.lockoutMs)) {
      return;
    }

    this.#warnSendCapability(CommandKind.SetButton, action);

    await this.#send(EVENTS.button, { action, active });

    if (isPress) {
      this.#buttonSends.set(action, Date.now());
    }
  }

  /** Fetches the current scenario's profile again and applies it when it is not stale. */
  async refetchProfile(): Promise<void> {
    await this.#fetchProfile();
  }

  /**
   * Marks the connection as connected and joins the console; the join fetches the profile so a
   * reconnect picks up any scenario change.
   */
  readonly #onConnect = (): void => {
    this.#store.patchConnection({ connected: true });
    void this.#join();
  };

  /** Clears connection state and stops profile polling when the transport disconnects. */
  readonly #onDisconnect = (): void => {
    this.#stopProfilePolling();
    this.#joined = false;
    this.#store.patchConnection({
      connected: false,
      state: "disconnected",
      connection: null,
    });
  };

  /**
   * Maps a rejected socket handshake to `auth-error` when the console reports
   * `AUTHENTICATION_ERROR`, otherwise resets the connection to disconnected.
   *
   * @remarks
   * The console rejects the handshake when its login gate never ran or the cookie died with a
   * console restart; no in-place retry can recover, so a theme should prompt a reload.
   */
  readonly #onConnectError = (error: unknown): void => {
    this.#stopProfilePolling();

    if (error instanceof Error && error.message === "AUTHENTICATION_ERROR") {
      this.#store.patchConnection({
        connected: false,
        state: "auth-error",
        connection: null,
        error: {
          reason: "AUTHENTICATION_ERROR",
          message:
            "The console rejected the socket handshake; reload the page to re-enter the login gate.",
        },
      });
      return;
    }

    this.#store.patchConnection({
      connected: false,
      state: "disconnected",
      connection: null,
      error: null,
    });
  };

  /**
   * Validates a frame, reuses shared structure, updates the store, and fetches the profile for a
   * new scenario.
   */
  readonly #onFrame = (payload: unknown): void => {
    if (!isOutputDataFrame(payload)) {
      this.#warnLegacyPayload();
      return;
    }

    this.#warnSchema(payload.schemaVersion, "frame");

    const previousRaw = this.#store.getSnapshot().frame.raw;
    const sharedRaw = shareStructure(previousRaw, payload);

    if (sharedRaw !== previousRaw) {
      this.#store.patch({ frame: new KumohaFrame(sharedRaw, this.#profile) });
    }

    const { scenarioId } = payload;

    // The console gates profile requests on the join, so a frame landing first would burn the one
    // scenario-triggered fetch with a rejection nothing retries.
    if (!this.#joined) {
      return;
    }

    if (typeof scenarioId === "string" && scenarioId !== "" && scenarioId !== this.#scenarioId) {
      this.#scenarioId = scenarioId;
      void this.#fetchProfile(scenarioId);
    }
  };

  /** Applies preference updates for this client's theme and ignores payloads for other themes. */
  readonly #onPrefsUpdate = (payload: unknown): void => {
    if (payload === null || typeof payload !== "object") {
      return;
    }

    const { themeName, userPrefs } = payload as {
      themeName?: string;
      userPrefs?: KumohaUserPrefs;
    };

    if (themeName !== this.#themeName) {
      return;
    }

    this.#store.patch({ userPrefs: userPrefs ?? {} });
  };

  /**
   * Authenticates with the console, starts preference and profile sync, and fetches the profile
   * so every join reflects the current scenario.
   */
  async #join(): Promise<void> {
    this.#store.patchConnection({
      state: "authenticating",
      connection: null,
      error: null,
    });

    let connection: KumohaConnection;

    try {
      connection = await this.#request<KumohaConnection>(EVENTS.login, {
        themeName: this.#themeName,
      });
    } catch (error) {
      if (!this.#transport.connected) {
        return;
      }

      const kumohaError = toKumohaError(error);

      this.#stopProfilePolling();
      this.#store.patchConnection({
        state: "auth-error",
        connection: null,
        error: toConnectionError(kumohaError),
      });
      return;
    }

    // A dispose or disconnect while the login ack was in flight leaves nothing to join.
    if (!this.#transport.connected) {
      return;
    }

    this.#store.patchConnection({
      connected: true,
      state: "authenticated",
      connection,
      error: null,
    });
    this.#joined = true;
    void this.#fetchUserPrefs();
    this.#startProfilePolling();
    await this.#fetchProfile();
  }

  /** Fetches the console profile and applies it unless a newer scenario has superseded it. */
  async #fetchProfile(triggerScenarioId = this.#scenarioId): Promise<void> {
    try {
      const { simProfile } = await this.#request<{
        simProfile: SimulatorProfile | null;
      }>(EVENTS.profile);

      // A later frame may have moved on to another scenario while this response was in flight; the
      // superseded answer belongs to a scenario nobody is looking at anymore.
      if (triggerScenarioId !== this.#scenarioId) {
        if (this.#dev) {
          console.warn(
            `kumoha: dropped a stale profile response for scenario "${triggerScenarioId ?? ""}"`,
          );
        }

        return;
      }

      this.#applyProfile(simProfile ?? null);
    } catch (error) {
      if (this.#dev) {
        console.warn(`kumoha: profile fetch failed: ${toKumohaError(error).message}`);
      }
    }
  }

  /** Starts periodic profile refresh when the configured interval is nonzero and polling is idle. */
  #startProfilePolling(): void {
    if (this.#profileRefreshMs === 0 || this.#profilePolling !== null) {
      return;
    }

    this.#profilePolling = interval(() => {
      void this.#fetchProfile();
    }, this.#profileRefreshMs);
  }

  /** Stops periodic profile refresh and clears its timer handle. */
  #stopProfilePolling(): void {
    if (this.#profilePolling === null) {
      return;
    }

    this.#profilePolling.stop();
    this.#profilePolling = null;
  }

  /**
   * Fetches stored preferences for this theme and switches the connection to auth-error when the
   * theme is unknown.
   */
  async #fetchUserPrefs(): Promise<void> {
    try {
      const userPrefs = await this.#request<KumohaUserPrefs>(EVENTS.userPrefs, {
        themeName: this.#themeName,
      });
      this.#store.patch({ userPrefs: userPrefs ?? {} });
    } catch (error) {
      const kumohaError = toKumohaError(error);
      const state = this.#store.getSnapshot().connection.state;

      // The join succeeded; only the theme identity is wrong.
      if (kumohaError.reason === "THEME_NOT_FOUND" && state === "authenticated") {
        this.#stopProfilePolling();
        this.#store.patchConnection({
          state: "auth-error",
          error: toConnectionError(kumohaError),
        });
      }

      if (this.#dev) {
        console.warn(
          `kumoha: user prefs fetch failed for theme "${this.#themeName}": ${kumohaError.reason}`,
        );
      }
    }
  }

  /**
   * Applies or clears the profile, keeping the current wrapper when scenario and sequence are
   * unchanged and dropping same-scenario answers that carry an older sequence.
   */
  #applyProfile(simProfile: SimulatorProfile | null): void {
    if (simProfile === null) {
      if (this.#profile === null) {
        return;
      }

      this.#patchProfile(null);
      return;
    }

    this.#warnSchema(simProfile.schemaVersion, "profile");

    const current = this.#profile;

    // A profile is cacheable by scenarioId and sequence: an unchanged pair reuses the existing
    // wrapper and keeps React references stable, and an older sequence is a superseded answer
    // from a fetch that resolved late.
    if (
      current !== null &&
      current.raw.scenarioId === simProfile.scenarioId &&
      simProfile.sequence <= current.raw.sequence
    ) {
      return;
    }

    const profile = new KumohaProfile(simProfile);
    this.#patchProfile(profile);
  }

  /** Stores a profile and re-pairs the frame wrapper for capability-gated frame methods. */
  #patchProfile(profile: KumohaProfile | null): void {
    const { frame } = this.#store.getSnapshot();
    this.#profile = profile;
    this.#store.patch({ frame: new KumohaFrame(frame.raw, profile), profile });
  }

  /** Sends an event with the next sequence number and waits for the console acknowledgement. */
  async #send(event: string, payload: Record<string, unknown>): Promise<void> {
    await this.#request(event, {
      ...payload,
      sequenceNumber: this.#nextSequence(),
    });
  }

  /**
   * Logs capability warnings without blocking the send. A button action warns only when the profile
   * explicitly declares its capability.
   */
  #warnSendCapability(kind: CommandKind, action?: string): void {
    this.#warnCapability(kind, commandCapabilityKey(kind));

    if (action === undefined) {
      return;
    }

    const actionCapability = buttonCapabilityKey(action);

    if (this.#declaredCapabilitySupport(actionCapability) !== null) {
      this.#warnCapability(kind, actionCapability);
    }
  }

  /**
   * Returns whether the profile supports an explicitly declared capability, or null when the key
   * is absent or no profile is loaded.
   */
  #declaredCapabilitySupport(capability: string): boolean | null {
    const profile = this.#profile;

    if (profile === null || !declaresCapability(profile.raw.capabilities, capability)) {
      return null;
    }

    return profile.supports(capability);
  }

  /** Sends a transport request and turns an ack error response into a KumohaError. */
  async #request<Result>(event: string, payload?: unknown): Promise<Result> {
    const response = await this.#transport.emitWithAck(event, payload);

    if (isAckError(response)) {
      throw new KumohaError(response.because, response.message);
    }

    return response as Result;
  }

  /** Logs a one-time developer warning when the profile lacks the capability or has not loaded. */
  #warnCapability(kind: CommandKind, capability: string): void {
    if (this.#profile === null) {
      this.#warnMissingSupport(kind, "no-profile");
      return;
    }

    if (!this.#profile.supports(capability)) {
      this.#warnMissingSupport(kind, capability);
    }
  }

  /** Logs a capability warning once per command kind and reason. */
  #warnMissingSupport(kind: CommandKind, reason: string): void {
    this.#warnOnce(
      `capability:${kind}:${reason}`,
      `kumoha: sending "${kind}" without profile support (${reason})`,
    );
  }

  /**
   * Logs a one-time warning when an incoming frame or profile declares a schema newer than this
   * client's.
   */
  #warnSchema(schemaVersion: unknown, kind: "frame" | "profile"): void {
    if (typeof schemaVersion !== "string" || !isNewerVersion(schemaVersion, SCHEMA_VERSION)) {
      return;
    }

    this.#warnOnce(
      `schema:${kind}`,
      `kumoha: incoming ${kind} schemaVersion ${schemaVersion} is newer than ${SCHEMA_VERSION}; unknown sections pass through`,
    );
  }

  /** Logs once when a frame payload is not a Rudolf OutputDataFrame. */
  #warnLegacyPayload(): void {
    this.#warnOnce(
      "legacy-payload",
      'kumoha: dropped a non-Rudolf "data:post" payload; the console likely served the legacy room. Check that the theme package declares engines["tanuden-desktop-hakata"] with a range satisfying 5.0.0, and that the themeName passed to the client is installed and spelled exactly as registered.',
    );
  }

  /** Gates developer warnings and logs each key at most once per client. */
  #warnOnce(key: string, message: string): void {
    if (!this.#dev || this.#warned.has(key)) {
      return;
    }

    this.#warned.add(key);
    console.warn(message);
  }

  /** Reports whether an action was sent less than the supplied lockout window ago. */
  #buttonLockedOut(action: string, lockoutMs?: number): boolean {
    if (lockoutMs === undefined) {
      return false;
    }

    const last = this.#buttonSends.get(action);
    return last !== undefined && Date.now() - last < lockoutMs;
  }

  /** Increments and returns the outgoing message sequence number. */
  #nextSequence(): number {
    this.#sequenceNumber += 1;
    return this.#sequenceNumber;
  }
}
