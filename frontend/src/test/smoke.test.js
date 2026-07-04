import { describe, expect, it } from "vitest";
import { NODE_TYPES } from "../constants.js";

describe("toolchain", () => {
  it("loads constants", () => {
    expect(NODE_TYPES).toContain("Game");
    expect(NODE_TYPES).toContain("Genre");
    expect(NODE_TYPES).toHaveLength(7);
  });
});
