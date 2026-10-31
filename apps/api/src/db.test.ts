import { describe, expect, test } from "bun:test";
import { isIgnored } from "./db";

describe("isIgnored - IPv4", () => {
  test("matches an exact address", () => {
    expect(isIgnored("203.0.113.7", "203.0.113.7")).toBe(true);
    expect(isIgnored("203.0.113.8", "203.0.113.7")).toBe(false);
  });

  test("matches inside a CIDR and not outside it", () => {
    expect(isIgnored("203.0.113.7", "203.0.113.0/24")).toBe(true);
    expect(isIgnored("203.0.114.7", "203.0.113.0/24")).toBe(false);
  });

  test("does not apply an IPv4 rule to an IPv6 address", () => {
    expect(isIgnored("2001:db8::1", "203.0.113.0/24")).toBe(false);
  });
});

describe("isIgnored - IPv6", () => {
  test("matches inside a /32 and not an unrelated address", () => {
    expect(isIgnored("2001:db8:abcd::1", "2001:db8::/32")).toBe(true);
    expect(isIgnored("2001:db9::1", "2001:db8::/32")).toBe(false);
  });

  test("matches a private address inside a /48", () => {
    expect(isIgnored("fd00:1234:5678::9", "fd00:1234:5678::/48")).toBe(true);
    expect(isIgnored("fd00:1234:5679::9", "fd00:1234:5678::/48")).toBe(false);
  });

  test("matches an IPv4-mapped address against an IPv4 rule", () => {
    expect(isIgnored("::ffff:203.0.113.7", "203.0.113.0/24")).toBe(true);
  });

  test("does not apply an IPv6 rule to an IPv4 address", () => {
    expect(isIgnored("203.0.113.7", "2001:db8::/32")).toBe(false);
  });
});

describe("isIgnored - malformed rules", () => {
  test("skips a rule that is not an address", () => {
    expect(isIgnored("203.0.113.7", "not-an-ip/24")).toBe(false);
  });

  test("keeps checking the rules after a malformed one", () => {
    expect(isIgnored("203.0.113.7", "not-an-ip/24, 203.0.113.0/24")).toBe(true);
  });
});
