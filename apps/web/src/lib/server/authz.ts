import { ADMIN_EMAILS } from "$app/env/private";

export function adminEmails(): string[] {
  return (ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter((email) => email.length > 0);
}

/** Admin is the ADMIN_EMAILS list alone; there is no mail provider, so emails stay unverified. */
export function isAdmin(user: { email?: string | null } | null | undefined): boolean {
  const email = user?.email?.trim().toLowerCase();
  return email ? adminEmails().includes(email) : false;
}
