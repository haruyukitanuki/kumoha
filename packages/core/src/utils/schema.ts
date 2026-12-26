import type { OutputDataFrame } from "@tanuden/rudolf";
import { RudolfDocumentKind } from "@tanuden/rudolf";

/** Reports whether a payload is an object tagged as an OutputDataFrame. */
export const isOutputDataFrame = (payload: unknown): payload is OutputDataFrame =>
  payload !== null &&
  typeof payload === "object" &&
  (payload as { kind?: unknown }).kind === RudolfDocumentKind.OutputDataFrame;

/** Reports whether a dot-separated version is newer than base, treating missing parts as zero. */
export const isNewerVersion = (version: string, base: string): boolean => {
  const incoming = version.split(".").map((part) => Number(part));
  const compiled = base.split(".").map((part) => Number(part));
  const length = Math.max(incoming.length, compiled.length);

  for (let index = 0; index < length; index += 1) {
    const left = incoming[index] ?? 0;
    const right = compiled[index] ?? 0;

    if (left !== right) {
      return left > right;
    }
  }

  return false;
};
