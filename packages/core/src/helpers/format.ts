/**
 * Formats a meter distance as rounded 10-meter steps below 1 km and one-decimal kilometers from
 * 1 km, clamping negative values to zero.
 */
export const formatDistance = (meters: number): string => {
  const distance = meters < 0 ? 0 : meters;

  if (distance >= 1000) {
    return `${(distance / 1000).toFixed(1)}km`;
  }

  return `${Math.round(distance / 10) * 10}m`;
};

/** Splits a local date into zero-padded hours, minutes, and seconds strings. */
export const formatTime = (date: Date): [string, string, string] => {
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  const seconds = date.getSeconds().toString().padStart(2, "0");

  return [hours, minutes, seconds];
};
