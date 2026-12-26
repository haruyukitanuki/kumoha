import type { KumohaClient } from "@tanuden/kumoha";
import { useMemo } from "react";
import { useKumohaClient } from "../context.js";

/** Returns sendCommand, sendButton, canSend, and refetchProfile bound and memoized per client. */
export const useKumohaInput = (): Pick<
  KumohaClient,
  "sendCommand" | "sendButton" | "canSend" | "refetchProfile"
> => {
  const client = useKumohaClient();

  return useMemo(
    () => ({
      sendCommand: client.sendCommand.bind(client),
      sendButton: client.sendButton.bind(client),
      canSend: client.canSend.bind(client),
      refetchProfile: client.refetchProfile.bind(client),
    }),
    [client],
  );
};
