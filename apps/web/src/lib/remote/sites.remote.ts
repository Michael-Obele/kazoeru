import * as v from "valibot";
import { error, invalid } from "@sveltejs/kit";
import { form, getRequestEvent } from "$app/server";
import { isAdmin } from "#lib/server/authz";
import {
  addSite as insertSite,
  setSiteVisibility,
  siteExists,
  toggleWatch as flipWatch,
} from "#lib/server/queries";

const KINDS = ["site", "app", "mcp", "cli", "other"] as const;

function currentUser() {
  return getRequestEvent().locals.user ?? null;
}

export const addSite = form(
  v.object({
    key: v.pipe(
      v.string(),
      v.trim(),
      v.toLowerCase(),
      v.regex(/^[a-z0-9][a-z0-9-]{0,63}$/, "Lowercase letters, digits and dashes only."),
    ),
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
  v.object({ key: v.string(), public: v.optional(v.boolean(), false) }),
  async ({ key, public: isPublic }) => {
    if (!isAdmin(currentUser())) error(403, "Only admins can change visibility");

    await setSiteVisibility(key, isPublic);
    return { success: isPublic ? "Property is now public." : "Property is now private." };
  },
);

export const toggleWatch = form(v.object({ key: v.string() }), async ({ key }) => {
  const user = currentUser();
  if (!user) error(403, "Sign in to watch a property");

  await flipWatch(user.id, key);
  return { success: "Watchlist updated." };
});
