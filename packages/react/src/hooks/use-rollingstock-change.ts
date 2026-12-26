import type { KumohaProfile } from "@tanuden/kumoha";
import { useEffect, useRef } from "react";
import { useKumohaClient } from "../context.js";

/**
 * Splits mixed-model text on `+` and sorts the parts so display order does not affect the key.
 * Returns an empty array for an empty string.
 */
const sortedParts = (value: string): string[] => (value === "" ? [] : value.split("+").sort());

/**
 * Serializes an order-insensitive rollingstock identity from sorted profile.vehicle name and model
 * parts, operator, and sorted per-car models. Returns null when profile is null or profile.vehicle
 * has empty name, model, and operator fields and no cars.
 */
const rollingstockKey = (profile: KumohaProfile | null): string | null => {
  if (profile === null) {
    return null;
  }

  const { name, model, operator, cars } = profile.vehicle;

  if (name === "" && model === "" && operator === "" && cars.length === 0) {
    return null;
  }

  return JSON.stringify({
    name: sortedParts(name),
    model: sortedParts(model),
    operator,
    cars: cars.map((car) => car.model).sort(),
  });
};

/**
 * Subscribes without re-rendering and calls the callback when the profile's rollingstock model,
 * operator, or formation changes. Treats null profiles and empty profile.vehicle fields as
 * unknown, keeps the last known key, and seeds the first known profile without firing.
 */
export const useRollingstockChange = (callback: () => void): void => {
  const client = useKumohaClient();
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    let lastProfile = client.getSnapshot().profile;
    let previousKey = rollingstockKey(lastProfile);

    return client.subscribe(() => {
      const profile = client.getSnapshot().profile;

      if (profile === lastProfile) {
        return;
      }

      lastProfile = profile;
      const nextKey = rollingstockKey(profile);

      if (nextKey === null) {
        return;
      }

      const previous = previousKey;
      previousKey = nextKey;

      if (previous !== null && previous !== nextKey) {
        callbackRef.current();
      }
    });
  }, [client]);
};
