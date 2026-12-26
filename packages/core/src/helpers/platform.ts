import { LineDirection } from "@tanuden/rudolf";

export interface PlatformNumberOptions {
  lineName?: string;
  ignoreIfDirection?: boolean;
  includeLineNameInDirection?: boolean;
  asNumber?: boolean;
}

/**
 * Turns a stop position name into a platform label, numeric platform number, or direction text,
 * returning undefined when it has no platform digits and the direction is unknown or direction-only
 * output is suppressed.
 */
export const getPlatformNumber = (
  positionName: string | null | undefined,
  directionOverride?: LineDirection,
  options: PlatformNumberOptions = {},
): number | string | undefined => {
  const name = positionName ?? "";
  const platformNumber = name.replace(/\D/g, "");

  const direction: LineDirection | undefined =
    directionOverride ??
    (name.includes("上")
      ? LineDirection.Upbound
      : name.includes("下")
        ? LineDirection.Downbound
        : undefined);

  if (platformNumber.length === 0) {
    if (
      direction === undefined ||
      options.ignoreIfDirection === true ||
      options.asNumber === true
    ) {
      return undefined;
    }

    return (
      (direction === LineDirection.Upbound ? "上" : "下") +
      (options.includeLineNameInDirection === true ? (options.lineName ?? "") : "")
    );
  }

  if (options.asNumber === true) {
    return parseInt(platformNumber, 10);
  }

  return `${platformNumber}番${options.lineName ?? ""}`;
};
