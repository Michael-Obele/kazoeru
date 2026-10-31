import type { LayoutServerLoad } from "./$types";
import { isAdmin } from "#lib/server/authz";

export const load: LayoutServerLoad = async ({ locals }) => {
  return {
    user: locals.user ?? null,
    isAdmin: isAdmin(locals.user),
  };
};
