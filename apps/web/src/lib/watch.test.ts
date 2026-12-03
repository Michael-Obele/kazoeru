import { describe, expect, test } from "bun:test";
import { watchAction } from "./watch";

describe("watchAction", () => {
  test("a user who already watches a site can always remove the row, even once it is private", () => {
    expect(watchAction(true, true)).toBe("remove");
    expect(watchAction(true, false)).toBe("remove");
  });

  test("a site the user does not watch is added only while it is visible to them", () => {
    expect(watchAction(false, true)).toBe("add");
    expect(watchAction(false, false)).toBe("deny");
  });
});
