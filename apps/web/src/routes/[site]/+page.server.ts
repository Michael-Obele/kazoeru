import { error } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";
import { isAdmin } from "#lib/server/authz";
import {
  botCount,
  breakdown,
  dailySeries,
  isWatching,
  recentEvents,
  referrers,
  siteSummary,
  topNames,
} from "#lib/server/queries";

const RANGES = [7, 30, 90] as const;

export const load: PageServerLoad = async ({ locals, params, url }) => {
  const admin = isAdmin(locals.user);

  // The route, not the component, decides what exists and what is visible. Private sites answer
  // 404 to non-admins because siteSummary filters them out, so a private key looks the same as a
  // missing one.
  const site = await siteSummary(params.site, admin);
  if (!site) error(404, "No such property.");

  // Only the signed-in viewer's own watchlist row is read here.
  const watched = locals.user ? await isWatching(locals.user.id, site.key) : false;

  const days = RANGES.find((range) => range === Number(url.searchParams.get("days"))) ?? 30;
  const pages = await topNames(site.key, days, "pageview");

  // The daily series is not part of the public surface, so anonymous viewers get no chart data at all.
  if (!admin) {
    return { site, admin, days, watched, series: null, pages, stats: null };
  }

  const [series, refs, countries, devices, names, bots, recent] = await Promise.all([
    dailySeries(site.key, days),
    referrers(site.key, days),
    breakdown(site.key, "country", days),
    breakdown(site.key, "device", days),
    topNames(site.key, days, "event", 50),
    botCount(site.key, days),
    recentEvents(site.key, 20),
  ]);

  return {
    site,
    admin,
    days,
    watched,
    series,
    pages,
    stats: { referrers: refs, countries, devices, eventNames: names, bots, recent },
  };
};
