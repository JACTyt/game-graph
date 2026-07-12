import { describe, expect, it } from "vitest";
import { deriveEffectiveYears, nodeYear, yearExtent } from "../graph/time.js";

describe("nodeYear", () => {
  it("reads type-specific and generic year fields", () => {
    expect(nodeYear({ properties: { release_year: 2013 } })).toBe(2013);
    expect(nodeYear({ properties: { founded: 1991 } })).toBe(1991);
    expect(nodeYear({ properties: { first_year: 1998 } })).toBe(1998);
    expect(nodeYear({ properties: { year: 2004 } })).toBe(2004);
    expect(nodeYear({ properties: {} })).toBeNull();
  });
});

describe("deriveEffectiveYears", () => {
  const graph = {
    nodes: [
      { id: "doom", properties: { release_year: 1993 } },
      { id: "quake", properties: { release_year: 1996 } },
      { id: "fps", properties: {} }, // genre, undated
      { id: "lonely", properties: {} }, // no dated neighbor
    ],
    edges: [
      { source: "doom", target: "fps" },
      { source: "quake", target: "fps" },
    ],
  };

  it("uses a node's own year", () => {
    expect(deriveEffectiveYears(graph).get("doom")).toBe(1993);
  });

  it("gives an undated node its earliest dated neighbor's year", () => {
    expect(deriveEffectiveYears(graph).get("fps")).toBe(1993);
  });

  it("leaves a node with no dated neighbor null", () => {
    expect(deriveEffectiveYears(graph).get("lonely")).toBeNull();
  });
});

describe("yearExtent", () => {
  it("returns min and max ignoring nulls", () => {
    const eff = new Map([
      ["a", 2001],
      ["b", 1993],
      ["c", null],
      ["d", 2013],
    ]);
    expect(yearExtent(eff)).toEqual([1993, 2013]);
  });

  it("returns [null, null] when nothing is dated", () => {
    expect(yearExtent(new Map([["a", null]]))).toEqual([null, null]);
  });
});
