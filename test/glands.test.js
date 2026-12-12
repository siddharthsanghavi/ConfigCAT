import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog.js";
import { panelGlands } from "../src/model/panels.js";
import { panelRows } from "../src/model/bom.js";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));
const find = (kind) => CATALOG.find((d) => d.kind === kind)?.id;
const doc = {
  rails: [{ id: "r1", items: [{ uid: "u1", catId: "EK1100" }, { uid: "u2", catId: "EL1008" }] },
          { id: "r2", items: [{ uid: "u3", catId: "EK1100" }] }],
  free: [{ uid: "f1", catId: find("sensor") || find("estop"), x: 0, y: 0 },
         { uid: "f2", catId: find("estop"), x: 0, y: 0 }],
  wires: [{ id: "w1", a: { uid: "u2", pt: 0 }, b: { uid: "f1", pt: 0 } },
          { id: "w2", a: { uid: "u2", pt: 1 }, b: { uid: "f2", pt: 0 } },
          { id: "w3", a: { uid: "u1", pt: 0 }, b: { uid: "u3", pt: 0 } }],
  panels: [{ id: "p1", name: "CP-1", rails: ["r1"], glands: { f1: "M16" } }, { id: "p2", name: "CP-2", rails: ["r2"] }],
};

describe("panel glands", () => {
  it("one gland per field device, none for door operators, one per other panel", () => {
    const g = panelGlands(doc, byId);
    const keys = g.p1.map((x) => x.key).sort();
    expect(keys).toEqual(["f1", "panel:CP-2"]);
    expect(g.p1.find((x) => x.key === "f1").size).toBe("M16");
    expect(g.p2.map((x) => x.key)).toEqual(["panel:CP-1"]);
  });
  it("parts list counts glands per size", () => {
    const rows = panelRows(doc, byId);
    expect(rows.find((r) => r.id === "GLAND-M16").qty).toBe(1);
    expect(rows.find((r) => r.id === "GLAND-M20").qty).toBe(2);
  });
});
