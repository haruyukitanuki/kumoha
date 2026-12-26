import type { KumohaFrame } from "@tanuden/kumoha";
import { GameScreen } from "@tanuden/kumoha";
import { useEffect, useRef } from "react";
import { useKumohaClient } from "../context.js";
import { useKumohaSubscription } from "./use-kumoha-subscription.js";

/** Extracts scenarioId and the GameScreen.Loading flag used to detect diagram changes. */
const diagramState = (frame: KumohaFrame): { scenarioId: string; loading: boolean } => ({
  scenarioId: frame.scenarioId,
  loading: frame.gameState.screen === GameScreen.Loading,
});

/**
 * Calls the callback when scenarioId changes or a loading screen begins, seeding from the current
 * frame on mount.
 */
export const useDiagramChange = (callback: () => void): void => {
  const client = useKumohaClient();
  const previousRef = useRef<{ scenarioId: string; loading: boolean } | null>(null);

  useEffect(() => {
    previousRef.current = diagramState(client.getSnapshot().frame);
  }, [client]);

  useKumohaSubscription((frame) => {
    const next = diagramState(frame);
    const previous = previousRef.current ?? next;
    const changed = next.scenarioId !== previous.scenarioId || (next.loading && !previous.loading);
    previousRef.current = next;

    if (changed) {
      callback();
    }
  });
};
