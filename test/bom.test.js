import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog";
import { resolveId, bomRows, cableRows, bomText } from "../src/model/bom.js";
import { ebusBudget } from "../src/model/ebus.js";
import { BROKEN } from "../scripts/shots/scenes.mjs";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));
const doc = {
  rails: [{ id: "r1", items: [
    { uid: "a", catId: "EK1100" }, { uid: "b", catId: "EL1008" }, { uid: "c", catId: "EL1008" },
    { uid: "d", catId: "EL1008", variant: "0020" }, { uid: "e", catId: "EL9011" },
  ] }],
  free: [{ uid: "f", catId: "SOURCE-DC24", x: 0, y: 0 }],
  wires: [{ id: "w1", type: "rd" }, { id: "w2", type: "rd" }, { id: "w3", type: "cat5e" }],
};

describe("BOM", () => {
  it("resolves variants: swaps a -NNNN suffix or appends one", () => {
    expect(resolveId(byId.EL1008, { variant: "0020" })).toBe("EL1008-0020");
    expect(resolveId({ id: "EL3174-0002" }, { variant: "0032" })).toBe("EL3174-0032");
    expect(resolveId(byId.EL1008, {})).toBe("EL1008");
  });
  it("counts parts per resolved number, rails and free devices", () => {
    const rows = Object.fromEntries(bomRows(doc, byId).map((r) => [r.id, r.qty]));
    expect(rows).toEqual({ EK1100: 1, EL1008: 2, "EL1008-0020": 1, EL9011: 1, "SOURCE-DC24": 1 });
  });
  it("counts cables per type", () => {
    expect(cableRows(doc.wires).map((c) => [c.type, c.qty])).toEqual([["rd", 2], ["cat5e", 1]]);
  });
  it("text lists parts then cables", () => {
    const t = bomText(doc, byId).split("\n");
    expect(t).toHaveLength(7);
    expect(t[t.length - 1]).toMatch(/^1×  wire — EtherCAT/);
  });
});

describe("E-bus budget", () => {
  it("BROKEN rail 2 goes over at the EL6614, as validation says", () => {
    const b = ebusBudget(BROKEN.rails, byId).find((x) => x.ri === 1);
    expect(b.supply).toBe(2000);
    expect(b.consume).toBeGreaterThan(2000);
    const uid = b.overAt, inst = BROKEN.rails[1].items.find((x) => x.uid === uid);
    expect(inst.catId).toBe("EL6614");
  });
  it("two stations on one rail are budgeted apart", () => {
    // enough EL3174s to pass 2 A on their own coupler
    const n = Math.ceil(2000 / -byId.EL3174.ebus) + 1, heavy = Array(n).fill("EL3174");
    const ids = ["EK1100", ...heavy, "EL9011", "EK1100", "EL1008", "EL9011"];
    const rails = [{ id: "r", items: ids.map((catId, i) => ({ uid: `x${i}`, catId, ...(i === n + 2 ? { gap: 1 } : {}) })) }];
    const b = ebusBudget(rails, byId);
    expect(b).toHaveLength(2);
    expect(b[0].overAt).not.toBe(null);
    expect(b[1].overAt).toBe(null);
  });
  it("an EL9410 adds 2 A to its station", () => {
    const rails = [{ id: "r", items: ["EK1100", "EL9410", "EL9011"].map((catId, i) => ({ uid: `y${i}`, catId })) }];
    expect(ebusBudget(rails, byId)[0].supply).toBe(4000);
  });
});

import { panelRows } from "../src/model/bom.js";
describe("panel BOM rows", () => {
  it("chosen enclosures, SCE subpanels and Rittal accessories, summed", () => {
    const rows = panelRows({ panels: [
      { id: "p1", encl: "AX 1060.000", acc: { "2394210": 2, "2500100": 1 } },
      { id: "p2", encl: "SCE-24EL2008LP", acc: { "2500100": 1 } },
      { id: "p3" },
    ] });
    const q = Object.fromEntries(rows.map((r) => [r.id, r.qty]));
    expect(q).toEqual({ "AX 1060.000": 1, "2394210": 2, "2500100": 2, "SCE-24EL2008LP": 1, "SCE-24P20": 1 });
  });
});
