import type { KumohaFrame } from "@tanuden/kumoha";
import { useEffect, useRef } from "react";
import { useKumohaClient } from "../context.js";

/**
 * Invokes the callback whenever a new KumohaFrame object arrives while mounted. Ignores connection
 * and preference updates.
 */
export const useKumohaSubscription = (callback: (frame: KumohaFrame) => void): void => {
  const client = useKumohaClient();
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    let lastFrame = client.getSnapshot().frame;

    return client.subscribe(() => {
      const frame = client.getSnapshot().frame;

      // Connection and prefs patches notify too; canvas and audio only care about new frames.
      if (frame === lastFrame) {
        return;
      }

      lastFrame = frame;
      callbackRef.current(frame);
    });
  }, [client]);
};
