import { io, type ManagerOptions, type Socket, type SocketOptions } from "socket.io-client";
import type { KumohaTransport } from "../types/transport.js";

export interface SocketIOTransportOptions {
  deviceType?: string;
  socketOptions?: Partial<ManagerOptions & SocketOptions>;
  autoConnect?: boolean;
}

export class SocketIOTransport implements KumohaTransport {
  private readonly _socket: Socket;

  /** Creates a Socket.IO transport for the console URI, defaulting to a display device. */
  constructor(uri: string, options: SocketIOTransportOptions = {}) {
    const { deviceType = "display", socketOptions = {}, autoConnect = true } = options;
    this._socket = io(uri, {
      // The console's auth cookie rides the handshake; cross-origin pages send cookies only
      // with this opt-in.
      withCredentials: true,
      ...socketOptions,
      autoConnect,
      extraHeaders: {
        ...socketOptions.extraHeaders,
        "X-Device-Type": deviceType,
      },
    });
  }

  /** Whether the underlying socket currently reports a connection. */
  get connected(): boolean {
    return this._socket.connected;
  }

  /** Opens the Socket.IO connection. */
  connect(): void {
    this._socket.connect();
  }

  /** Closes the Socket.IO connection. */
  disconnect(): void {
    this._socket.close();
  }

  /** Subscribes a listener to a socket event. */
  on(event: string, listener: (payload: unknown) => void): void {
    this._socket.on(event, listener as (...args: unknown[]) => void);
  }

  /** Removes a listener from a socket event. */
  off(event: string, listener: (payload: unknown) => void): void {
    this._socket.off(event, listener as (...args: unknown[]) => void);
  }

  /** Emits an event and resolves with the server acknowledgement. */
  emitWithAck(event: string, payload?: unknown): Promise<unknown> {
    return this._socket.emitWithAck(event, payload);
  }
}
