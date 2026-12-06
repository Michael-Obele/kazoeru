import { describe, expect, test } from "bun:test";
import { describeError } from "./errors";

const HOME = { label: "Back to dashboard", href: "/dashboard" };

describe("describeError", () => {
  test("404 says the property is missing or private, whoever is asking", () => {
    const view = describeError(404, false);
    expect(view.title).toBe("Property not found");
    expect(view.message).toBe(
      "That property does not exist, or it is private. If it should be yours, sign in with the admin account.",
    );
    expect(view.action).toEqual(HOME);
  });

  test("404 keeps the same copy when signed in", () => {
    expect(describeError(404, true)).toEqual(describeError(404, false));
  });

  test("403 offers sign-in to a signed-out visitor", () => {
    const view = describeError(403, false);
    expect(view.title).toBe("Admins only");
    expect(view.message).toBe("This page is only for the site admin.");
    expect(view.action).toEqual({ label: "Sign in", href: "/login" });
  });

  test("403 sends a signed-in user home instead of to sign-in", () => {
    const view = describeError(403, true);
    expect(view.title).toBe("Admins only");
    expect(view.message).toBe("This page is only for the site admin.");
    expect(view.action).toEqual(HOME);
  });

  test("429 asks the visitor to wait", () => {
    expect(describeError(429, false)).toEqual({
      title: "Too many requests",
      message: "Wait a minute and try again.",
      action: HOME,
    });
    expect(describeError(429, true)).toEqual(describeError(429, false));
  });

  test("500 and other server errors fall back to the generic message", () => {
    const generic = {
      title: "Something broke",
      message: "The page could not be shown. Try again in a moment.",
      action: HOME,
    };
    expect(describeError(500, false)).toEqual(generic);
    expect(describeError(503, true)).toEqual(generic);
  });

  test("an unknown status gets the generic message too", () => {
    expect(describeError(0, false)).toEqual(describeError(500, false));
    expect(describeError(418, true)).toEqual(describeError(500, true));
  });
});
