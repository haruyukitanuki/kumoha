import type { KumohaClient } from "@tanuden/kumoha";
import { createContext, useContext } from "react";

export const KumohaReactContext = createContext<KumohaClient | null>(null);

KumohaReactContext.displayName = "KumohaReactContext";

export const useKumohaClient = (): KumohaClient => {
  const client = useContext(KumohaReactContext);

  if (client === null) {
    throw new Error("kumoha: this hook requires a <KumohaProvider> above it in the tree");
  }

  return client;
};
