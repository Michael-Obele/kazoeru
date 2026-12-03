import * as v from "valibot";
import { error, invalid } from "@sveltejs/kit";
import { form, getRequestEvent } from "$app/server";
import { isAdmin } from "#lib/server/authz";
import {
  addSite as insertSite,
  isWatching,
  setSiteVisibility,
  siteExists,
  siteVisibleTo,
  toggleWatch as flipWatch,
} from "#lib/server/queries";
import { SITE_KEY_RE } from "#lib/site-key";
import { watchAction } from "#lib/watch";

const KINDS = ["site", "app", "mcp", "cli", "other"] as const;
const KEY_RULE = "Lowercase letters, digits and dashes only.";

function currentUser() {
  return getRequestEvent().locals.user ?? null;
}

export const addSite = form(
  v.object({
    key: v.pipe(v.string(), v.trim(), v.toLowerCase(), v.regex(SITE_KEY_RE, KEY_RULE)),
    name: v.pipe(v.string(), v.trim(), v.nonEmpty("Name is required.")),
    kind: v.picklist(KINDS, "Unknown kind."),
    public: v.optional(v.boolean(), false),
  }),
  async ({ key, name, kind, public: isPublic }, issue) => {
    if (!isAdmin(currentUser())) error(403, "Only admins can add properties");
    if (await siteExists(key))
      invalid(issue.key(`A property with the key "${key}" already exists.`));

    await insertSite({ key, name, kind, public: isPublic });
    return { success: `Added ${name}.` };
  },
);

export const setVisibility = form(
  v.object({
    key: v.pipe(v.string(), v.regex(SITE_KEY_RE, KEY_RULE)),
    public: v.optional(v.boolean(), false),
  }),
  async ({ key, public: isPublic }) => {
    if (!isAdmin(currentUser())) error(403, "Only admins can change visibility");
    if (!(await siteExists(key))) error(404, "No such property");

    await setSiteVisibility(key, isPublic);
    return { success: isPublic ? "Property is now public." : "Property is now private." };
  },
);

export const toggleWatch = form(
  v.object({ key: v.pipe(v.string(), v.regex(SITE_KEY_RE, KEY_RULE)) }),
  async ({ key }) => {
    const user = currentUser();
    if (!user) error(403, "Sign in to watch a property");

    // Removing a row needs no visibility check, so a site that turned private stays removable.
    const watching = await isWatching(user.id, key);
    // Adding follows the page's rule: a private property is missing to non-admins, not forbidden.
    const visible = watching || (await siteVisibleTo(key, isAdmin(user)));
    if (watchAction(watching, visible) === "deny") error(404, "No such property");

    await flipWatch(user.id, key);
    return { success: "Watchlist updated." };
  },
);
