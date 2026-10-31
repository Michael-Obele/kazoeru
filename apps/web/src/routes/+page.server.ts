import type { PageServerLoad } from "./$types";
import { isAdmin } from "#lib/server/authz";
import { listSites, watchlistFor } from "#lib/server/queries";

export const load: PageServerLoad = async ({ locals }) => {
  const admin = isAdmin(locals.user);
  const [rows, watch] = await Promise.all([
    listSites(admin),
    locals.user ? watchlistFor(locals.user.id) : Promise.resolve<string[]>([]),
  ]);

  return { sites: rows, watchlist: watch, admin };
};
