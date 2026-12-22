import type { Physics, Station, Stations } from "@tanuden/rudolf";
import { StopType } from "@tanuden/rudolf";

/** Next station ahead from the stations pointer, or null at the terminus. */
export const getNextStation = (stations: Stations): Station | null =>
  stations.nextIndex === null ? null : (stations.list[stations.nextIndex] ?? null);

/** Signed distance in meters from the train's current position to the station, positive ahead. */
export const getDistanceToStation = (station: Station, physics: Physics): number =>
  station.fromStartDistance - physics.fromStartDistance;

/** Upcoming stations starting at the next station, optionally including the previous one. */
export const getRemainingStations = (
  stations: Stations,
  options: { includePrevious?: boolean } = {},
): Station[] => {
  const base = stations.nextIndex ?? stations.list.length;
  const start = options.includePrevious === true && base > 0 ? base - 1 : base;

  return stations.list.slice(start);
};

/** Finds the first station from the pointer ahead that matches the predicate, or null. */
const findNextStation = (
  stations: Stations,
  predicate: (station: Station) => boolean,
): Station | null => {
  if (stations.nextIndex === null) {
    return null;
  }

  for (let index: number = stations.nextIndex; index < stations.list.length; index += 1) {
    const station = stations.list[index];

    if (station !== undefined && predicate(station)) {
      return station;
    }
  }

  return null;
};

/** First station ahead that is not a pass stop, or null when none remains. */
export const getNextStopStation = (stations: Stations): Station | null =>
  findNextStation(stations, (station) => station.stopType !== StopType.Passing);

/** First station ahead marked as a timing point, or null when none remains. */
export const getNextTimeTakenStation = (stations: Stations): Station | null =>
  findNextStation(stations, (station) => station.isTimeTaken === true);
