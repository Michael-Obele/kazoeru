import type { PageServerLoad } from "./$types";
import { isAdmin } from "#lib/server/authz";
import { listSites, portfolioSparklines, watchlistFor } from "#lib/server/queries";
import { filterKind, needsAttention, parseKind, parseSort, sortSites } from "#lib/portfolio";

export const load: PageServerLoad = async ({ locals, url }) => {
  const admin = isAdmin(locals.user);
  const sort = parseSort(url.searchParams.get("sort"));
  const kind = parseKind(url.searchParams.get("kind"));

  const [rows, watch, sparks] = await Promise.all([
    listSites(admin),
    locals.user ? watchlistFor(locals.user.id) : Promise.resolve<string[]>([]),
    // The daily series is admin only, so anonymous viewers never trigger that query.
    admin ? portfolioSparklines() : Promise.resolve<Record<string, number[]>>({}),
  ]);

  // Attention is computed over every property, so a kind filter never hides a dying site.
  const attention = admin ? needsAttention(rows).map(({ key, name }) => ({ key, name })) : [];

  return {
    sites: sortSites(filterKind(rows, kind), sort),
    total: rows.length,
    watchlist: watch,
    admin,
    sort,
    kind,
    attention,
    sparks,
  };
};
