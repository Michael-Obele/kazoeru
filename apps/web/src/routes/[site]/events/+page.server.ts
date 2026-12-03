import { error } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";
import { isAdmin } from "#lib/server/authz";
import { eventSummary, propBreakdown, recentEvents, siteSummary } from "#lib/server/queries";
import { shapeProps } from "#lib/events";

const DAYS = 30;
const NAME_LIMIT = 50;
const NAME_MAX = 300;

export const load: PageServerLoad = async ({ locals, params, url }) => {
  if (!isAdmin(locals.user)) error(403, "Admins only.");

  const site = await siteSummary(params.site, true);
  if (!site) error(404, "No such property.");

  // Fetch one extra row so the page can say when the list was cut short.
  const [summary, events] = await Promise.all([
    eventSummary(site.key, DAYS, NAME_LIMIT + 1),
    recentEvents(site.key, 50),
  ]);

  const names = summary.slice(0, NAME_LIMIT);
  const truncated = summary.length > NAME_LIMIT;

  // Only a name the page lists may be selected, so a crafted query string cannot probe other names.
  const requested = url.searchParams.get("name")?.slice(0, NAME_MAX) ?? null;
  const selected =
    requested !== null && names.some((row) => row.name === requested) ? requested : null;

  const props = selected === null ? [] : shapeProps(await propBreakdown(site.key, selected, DAYS));

  return { site, days: DAYS, names, truncated, selected, props, events };
};
