import { describe, expect, mock, test } from "bun:test";

// `$app/env/private` is a SvelteKit virtual module, so the test supplies its own value.
await mock.module("$app/env/private", () => ({
  ADMIN_EMAILS: "boss@example.com, Other@Example.com , ,",
}));

const { adminEmails, isAdmin } = await import("./authz");

describe("adminEmails", () => {
  test("lowercases, trims and drops blank entries", () => {
    expect(adminEmails()).toEqual(["boss@example.com", "other@example.com"]);
  });
});

describe("isAdmin", () => {
  test("accepts a listed email, whatever its case", () => {
    expect(isAdmin({ email: "BOSS@Example.com" })).toBe(true);
    expect(isAdmin({ email: "other@example.com" })).toBe(true);
  });

  test("refuses an email that is not listed", () => {
    expect(isAdmin({ email: "stranger@example.com" })).toBe(false);
    expect(isAdmin({ email: "boss@example.com.evil" })).toBe(false);
  });

  test("rejects null, undefined and missing email", () => {
    expect(isAdmin(null)).toBe(false);
    expect(isAdmin(undefined)).toBe(false);
    expect(isAdmin({})).toBe(false);
    expect(isAdmin({ email: null })).toBe(false);
    expect(isAdmin({ email: "   " })).toBe(false);
  });
});
