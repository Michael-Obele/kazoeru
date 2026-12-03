export type WatchAction = "remove" | "add" | "deny";

/**
 * What a watch toggle does. A row the user already holds is always removed, so a site that turned
 * private stays removable. Adding a watch needs the site to be visible to the user.
 */
export function watchAction(isWatching: boolean, visible: boolean): WatchAction {
  if (isWatching) return "remove";
  return visible ? "add" : "deny";
}
