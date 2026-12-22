import { GameAction, VehicleAction } from "@tanuden/rudolf";

/** Union of every button action name modeled by Rudolf. */
export type KnownButtonAction = VehicleAction | GameAction;

/** Known Rudolf button action names plus freeform custom action strings. */
export type ButtonAction = KnownButtonAction | (string & {});

/** Every button action name exported by `@tanuden/rudolf`. */
export const BUTTON_ACTIONS: readonly KnownButtonAction[] = [
  ...Object.values(VehicleAction),
  ...Object.values(GameAction),
];

const knownButtonActions: ReadonlySet<string> = new Set(BUTTON_ACTIONS);

/** Reports whether a string is a button action name exported by `@tanuden/rudolf`. */
export const isKnownButtonAction = (action: string): action is KnownButtonAction =>
  knownButtonActions.has(action);
