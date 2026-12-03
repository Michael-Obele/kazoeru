import { error } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";
import { isAdmin } from "#lib/server/authz";
import { recentEvents, siteSummary, topNames } from "#lib/server/queries";

const DAYS = 30;

export const load: PageServerLoad = async ({ locals, params }) => {
  if (!isAdmin(locals.user)) error(403, "Admins only.");

  const site = await siteSummary(params.site, true);
  if (!site) error(404, "No such property.");

  const [names, events] = await Promise.all([
    topNames(site.key, DAYS, "event", 50),
    recentEvents(site.key, 50),
  ]);

  return { site, days: DAYS, names, events };
};
