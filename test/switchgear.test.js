/* Switchgear drawn to scale: point order that saved projects rely on, order
 * numbers, and the overload relay stopping the contactor in Simulate. */
import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog.js";
import { freeGeom } from "../src/model/geom.js";
import { resolveId } from "../src/model/bom.js";
import { GEAR, isGear } from "../src/model/switchgear.js";
import { provenance, specs } from "../src/model/catalogue.js";
import { buildCircuit, solveCircuit } from "../src/sim/electrical.js";
import { wireById } from "../src/model/wires.js";
import { actuatorKind } from "../src/sim/useSim.js";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));
const labels = (id) => freeGeom(byId[id]).pts.map((p) => p.label);
const gear = CATALOG.filter(isGear);

describe("switchgear drawn to scale", () => {
  it("every entry exists", () => expect(gear.length).toBe(Object.keys(GEAR).length));
  it("keeps the point order of saved projects", () => {
    expect(labels("SIEMENS-3RT2015")).toEqual(["A1", "A2", "L1", "L2", "L3", "T1", "T2", "T3", "13", "14"]);
    expect(labels("SIEMENS-3RV2011")).toEqual(["L1", "T1", "L2", "T2", "L3", "T3"]);
    expect(labels("SIEMENS-3RU21")).toEqual(["95", "96", "97", "98", "T1", "T2", "T3", "A2", "14/22", "L1", "L2", "L3", "14/22 pin", "A2 pin"]);
  });
  it.each(gear.map((d) => [d.id, d]))("%s: size and points", (_, d) => {
    const g = freeGeom(d);
    expect([g.W, g.H]).toEqual([d.fw, d.fh]);
    expect(new Set(g.pts.map((p) => p.label)).size).toBe(g.pts.length);
    g.pts.forEach((a, i) => {
      expect(a.tip).toBeTruthy();
      expect(a.x > 0 && a.x < g.W && a.y > 0 && a.y < g.H).toBe(true);
      g.pts.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(Math.max(a.hit.r, b.hit.r)));
    });
    expect(new Set(d.variants.map((v) => v.pn)).size).toBe(d.variants.length);
    expect(specs(d).map((r) => r[0])).toContain("Size");
    expect(provenance(d)[0]).toMatch(/drawn to scale from Siemens' product pages/);
  });
  it("lists the order number of the chosen variant", () => {
    const d = byId["SIEMENS-3RT2015"];
    expect(resolveId(d)).toBe("3RT2015-1BB41");
    expect(resolveId(d, { variant: "12A" })).toBe("3RT2017-1BB41");
    // a rating that belongs to a bigger housing is not passed off as another one
    expect(resolveId(byId["SIEMENS-3RU21"], { variant: "40" })).toBe("SIEMENS-3RU21-40");
  });
  it("a trip stops the contactor and reports it", () => {
    expect(actuatorKind(byId["SIEMENS-3RU21"])).toBe("toggle");
    const part = { s: "SOURCE-DC24", k: "SIEMENS-3RT2015", f: "SIEMENS-3RU21", q: "SIEMENS-3RV2011", m: "SOURCE-3P400" };
    const free = Object.entries(part).map(([uid, catId]) => ({ uid, catId, x: 0, y: 0 }));
    const pos = Object.fromEntries(free.map((f) => [f.uid, { d: byId[f.catId], geom: freeGeom(byId[f.catId]), free: true }]));
    const at = (uid, lb) => { const pt = pos[uid].geom.pts.findIndex((p) => p.label === lb); expect(pt).toBeGreaterThanOrEqual(0); return { uid, pt }; };
    const minus = pos.s.geom.pts.find((p) => p.label !== "+" && p.role === "gnd").label;
    const wires = [
      ["s", "+", "f", "95"], ["f", "96", "k", "A1"], ["f", "95", "k", "13"], ["s", "+", "f", "97"],
      ["s", minus, "f", "A2"], ["f", "A2 pin", "k", "A2"], ["k", "14", "f", "14/22 pin"],
      ["m", "L1", "q", "L1"], ["q", "T1", "k", "L1"], ["k", "T1", "f", "L1"],
    ].map(([a, x, b, y], i) => ({ id: `w${i}`, type: "rd", a: at(a, x), b: at(b, y) }));
    const cir = buildCircuit({ rails: [], free, wires }, byId, pos, wireById);
    const run = (act) => {
      const r = solveCircuit(cir, { act, outputs: new Map() });
      const lv = (u, l) => r.level(`${u}:${at(u, l).pt}`);
      return [!!r.coil.k, lv("f", "14/22"), lv("f", "98"), lv("f", "T1")];
    };
    expect(run({})).toEqual([true, "p24", "float", "L"]);
    expect(run({ f: true })).toEqual([false, "float", "p24", "float"]);
    expect(run({ q: true })).toEqual([true, "p24", "float", "float"]);
  });
});
