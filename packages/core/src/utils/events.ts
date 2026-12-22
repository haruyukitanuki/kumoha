export const EVENTS = {
  login: "auth:login",
  frame: "data:post",
  profile: "data:sim-profile",
  userPrefs: "data:user-prefs",
  userPrefsUpdate: "data:update-user-prefs",
  command: "data:post-command",
  button: "data:post-button",
} as const;
