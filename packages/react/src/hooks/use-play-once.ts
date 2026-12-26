import { useEffect, useRef } from "react";
import { useDiagramChange } from "./use-diagram-change.js";

interface PlayState {
  key: string;
  play: boolean;
}

/**
 * Returns true on the first play for a key when play turns true or the key changes. Clears played
 * keys whenever the diagram changes.
 */
export const usePlayOnce = (key: string, play: boolean): boolean => {
  const playedRef = useRef(new Set<string>());
  const previousRef = useRef<PlayState>({ key, play: false });
  const rising = play && (previousRef.current.key !== key || !previousRef.current.play);
  const shouldPlay = rising && !playedRef.current.has(key);

  useEffect(() => {
    if (shouldPlay) {
      playedRef.current.add(key);
    }

    previousRef.current = { key, play };
  }, [key, play, shouldPlay]);

  useDiagramChange(() => {
    playedRef.current.clear();
  });

  return shouldPlay;
};
