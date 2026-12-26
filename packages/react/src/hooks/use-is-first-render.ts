import { useEffect, useRef } from "react";

/** Returns true only on the first render, then false on every later render. */
export const useIsFirstRender = (): boolean => {
  const isFirstRenderRef = useRef(true);

  useEffect(() => {
    isFirstRenderRef.current = false;
  }, []);

  return isFirstRenderRef.current;
};
