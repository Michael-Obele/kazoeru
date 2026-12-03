/** The one site-key rule. Forms, remote functions and queries all check against this. */
export const SITE_KEY_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;

export function isValidSiteKey(key: string): boolean {
  return SITE_KEY_RE.test(key);
}
