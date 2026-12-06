export type ErrorView = {
  title: string;
  message: string;
  action: { label: string; href: string };
};

const BACK_HOME = { label: "Back to dashboard", href: "/dashboard" };

/**
 * Plain copy for the error page. 404 covers both a missing and a private property, because the
 * server answers the same way for both. 403 means an admin-only page, so only a signed-out
 * visitor is sent to sign in.
 */
export function describeError(status: number, signedIn: boolean): ErrorView {
  if (status === 404) {
    return {
      title: "Property not found",
      message:
        "That property does not exist, or it is private. If it should be yours, sign in with the admin account.",
      action: BACK_HOME,
    };
  }

  if (status === 403) {
    return {
      title: "Admins only",
      message: "This page is only for the site admin.",
      action: signedIn ? BACK_HOME : { label: "Sign in", href: "/login" },
    };
  }

  if (status === 429) {
    return {
      title: "Too many requests",
      message: "Wait a minute and try again.",
      action: BACK_HOME,
    };
  }

  return {
    title: "Something broke",
    message: "The page could not be shown. Try again in a moment.",
    action: BACK_HOME,
  };
}
