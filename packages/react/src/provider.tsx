import type { KumohaClientOptions, KumohaMockData } from "@tanuden/kumoha";
import { KumohaClient, MockTransport } from "@tanuden/kumoha";
import type { ReactElement, ReactNode } from "react";
import { useEffect, useRef } from "react";
import { KumohaReactContext } from "./context.js";

export type { KumohaMockData } from "@tanuden/kumoha";

/**
 * Props for `KumohaProvider`. All options are mount-time only, including `transport`, `mock`,
 * `uri`, `themeName`, `socketOptions`, `profileRefreshMs`, and `dev`. The client is created once
 * per mount, so later changes do not recreate it.
 */
export interface KumohaProviderProps extends KumohaClientOptions {
  children: ReactNode;
  mock?: KumohaMockData;
}

/**
 * Creates the provider client with auto-connect disabled, injects mock data into a MockTransport
 * when no transport is supplied, and returns the client and autoConnect flag.
 */
const createKumohaClient = (
  props: KumohaProviderProps,
): {
  client: KumohaClient;
  autoConnect: boolean;
} => {
  const { children: _children, mock, transport, autoConnect, ...clientOptions } = props;
  const mockTransport =
    transport === undefined && mock !== undefined ? new MockTransport() : undefined;

  const client = new KumohaClient({
    ...clientOptions,
    transport: transport ?? mockTransport,
    // Connecting stays a mount effect; effects never run during server render, so a live uri
    // cannot open a socket while renderToString runs.
    autoConnect: false,
  });

  if (mockTransport !== undefined && mock !== undefined) {
    mockTransport.injectMockData(mock, props.themeName);
  }

  return {
    client,
    autoConnect: autoConnect !== false,
  };
};

/**
 * Provides a KumohaClient to descendant hooks, connects after mount unless autoConnect is false,
 * and defers disposal so StrictMode remounts keep the same client.
 */
export const KumohaProvider = (props: KumohaProviderProps): ReactElement => {
  const pendingDisposeRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const createdRef = useRef<ReturnType<typeof createKumohaClient> | null>(null);

  if (createdRef.current === null) {
    createdRef.current = createKumohaClient(props);
  }

  const created = createdRef.current;

  useEffect(() => {
    const { client } = created;

    if (pendingDisposeRef.current !== null) {
      clearTimeout(pendingDisposeRef.current);
      pendingDisposeRef.current = null;
    }

    if (created.autoConnect) {
      client.connect();
    }

    return (): void => {
      pendingDisposeRef.current = setTimeout(() => {
        pendingDisposeRef.current = null;
        client.dispose();
      }, 0);
    };
  }, [created]);

  return (
    <KumohaReactContext.Provider value={created.client}>
      {props.children}
    </KumohaReactContext.Provider>
  );
};
