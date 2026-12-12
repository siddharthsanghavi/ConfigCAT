import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog";
import { pointGeom, freeGeom } from "../src/model/geom.js";

describe("geometry for every catalog part", () => {
  for (const d of CATALOG) {
    it(d.id, () => {
      const g = d.free ? freeGeom(d) : pointGeom(d);
      expect(g).toBeTruthy();
      for (const p of g.pts) {
        expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
      }
    });
  }
});

describe("known layouts", () => {
  const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));
  it("EK1100: X1 / X2 and the supply clamps", () => {
    const labels = pointGeom(byId.EK1100).pts.map((p) => p.label);
    expect(labels).toEqual(expect.arrayContaining(["X1", "X2", "24V", "0V", "+", "−"]));
  });
  it("EL1008: eight inputs", () => {
    const g = pointGeom(byId.EL1008);
    expect(g.pts).toHaveLength(8);
  });
  it("EL9100: clamps follow the feed groups", () => {
    const labels = pointGeom(byId.EL9100).pts.map((p) => p.label);
    expect(labels).toEqual(["NC", "NC", "+", "+", "−", "−", "⏚", "⏚"]);
  });
});
