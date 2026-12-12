import { describe, it, expect } from "vitest";
import { ENCLOSURES, enclosureById, panelLayout, smallestFit, usable } from "../src/model/enclosures.js";
import { heroDoc } from "./hero.js";
import { CATALOG } from "../src/catalog.js";
const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));

describe("enclosures", () => {
  it("every entry has outside size and a usable plate smaller than it", () => {
    for (const e of ENCLOSURES) {
      const u = usable(e);
      expect(u.W).toBeLessThan(e.W); expect(u.H).toBeLessThan(e.H);
    }
  });
  it("SCE inch values convert to mm", () => {
    const e = enclosureById["SCE-24N2008LP"];
    expect(e.W).toBeCloseTo(508); expect(e.plate.H).toBeCloseTo(22 * 25.4);
  });
  it("hero cell: fits a mid AX, not the smallest", () => {
    const { doc } = heroDoc();
    expect(panelLayout(doc.rails, byId, enclosureById["AX 1034.000"]).fits).toBe(false);
    const best = smallestFit(doc.rails, byId, "Rittal");
    expect(best).not.toBeNull();
    expect(panelLayout(doc.rails, byId, best).fits).toBe(true);
  });
});

describe("enclosure list", () => {
  it("ids are unique, every Rittal AX entry has a plate inside its housing", async () => {
    const { ENCLOSURES } = await import("../src/model/enclosures.js");
    const ids = ENCLOSURES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of ENCLOSURES.filter((x) => x.series.startsWith("AX"))) {
      expect(e.plate.W).toBeLessThan(e.W);
      expect(e.plate.H).toBeLessThan(e.H);
    }
  });
});
