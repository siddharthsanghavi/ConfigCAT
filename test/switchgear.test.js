/* Switchgear drawn to scale: point order that saved projects rely on, order
 * numbers, and the overload relay stopping the contactor in Simulate. */
import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog.js";
import { freeGeom } from "../src/model/geom.js";
import { resolveId } from "../src/model/bom.js";
import { GEAR, isGear, partOf } from "../src/model/switchgear.js";
import { sanitizeDoc } from "../src/model/doc.js";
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
  it("old contactors, breakers and switches keep their first points", () => {
    // wires point at them by index, so these must not move
    gear.filter((d) => d.kind !== "overload").forEach((d) => {
      const l = labels(d.id), poles = d.poles || 3;
      if (d.kind === "breaker") expect(l.slice(0, 2 * poles), d.id).toEqual(poles === 1 ? ["L", "T"] : Array.from({ length: 2 * poles }, (_, i) => `${i % 2 ? "T" : "L"}${(i >> 1) + 1}`));
      else if (d.kind === "disconnect") expect(l.slice(0, 6), d.id).toEqual(["L1", "L2", "L3", "T1", "T2", "T3"]);
      else { expect(l.slice(2, 8), d.id).toEqual(["L1", "L2", "L3", "T1", "T2", "T3"]); expect(l[1], d.id).toBe({ "SCHNEIDER-ATS": "COM", "PHOENIX-CONTACTRON": "⊥", "PHOENIX-ELR": "⊥" }[d.id] || "A2"); }
    });
  });
  // every part in every housing its variants bring
  const all = gear.flatMap((d) => [d, ...Object.keys(GEAR[d.id].by || {}).map((v) => partOf(d, { variant: v }))]);
  it.each(all.map((d) => [d.id + (d.gv ? ` ${d.gv}` : ""), d]))("%s: size and points", (_, d) => {
    const g = freeGeom(d);
    expect([g.W, g.H]).toEqual([d.fw, d.fh]);
    expect(new Set(g.pts.map((p) => p.label)).size).toBe(g.pts.length);
    g.pts.forEach((a, i) => {
      expect(a.tip).toBeTruthy();
      expect(a.x > 0 && a.x < g.W && a.y > 0 && a.y < g.H).toBe(true);
      g.pts.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.label} / ${b.label}`).toBeGreaterThan(Math.max(a.hit.r, b.hit.r)));
    });
    expect(d.variants.every((v) => v.pn && v.d)).toBe(true);
    expect(new Set(d.variants.map((v) => v.pn)).size).toBe(d.variants.length);
    Object.keys(GEAR[d.id].by || {}).forEach((v) => expect(d.variants.map((x) => x.s)).toContain(v));
    expect(specs(d).map((r) => r[0])).toContain("Size");
    expect(provenance(d)[0]).toMatch(/^Front drawn to scale from .*('|'s) data sheets and product pages\.$/);
  });
  it("a variant in another housing has its own size and poles", () => {
    const d = byId["SIEMENS-5SL6"], three = partOf(d, { variant: "3" });
    expect(partOf(d, { variant: "3" })).toBe(three);
    expect(partOf(d, {})).toBe(d);
    expect(three.poles).toBe(3);
    expect(freeGeom(three).pts.map((p) => p.label)).toEqual(["L1", "T1", "L2", "T2", "L3", "T3"]);
    expect(three.fw).toBeCloseTo(3 * d.fw, 1);
  });
  it("opens projects made with entries that were merged or replaced", () => {
    const old = { "SIEMENS-3RT": "SIEMENS-3RT2015", "SIEMENS-3RV": "SIEMENS-3RV2011", "SIEMENS-3RW": "SIEMENS-3RW30", "SIEMENS-3RW44": "SIEMENS-3RW55", "SIEMENS-3NP": "SIEMENS-3NP1", "SIEMENS-3NP1-BASE": "SIEMENS-3NP1" };
    const doc = sanitizeDoc({ rails: [], wires: [], free: Object.keys(old).map((catId, i) => ({ uid: `f${i}`, catId, x: 0, y: 0 })) });
    expect(doc.free.map((f) => f.catId)).toEqual(Object.values(old));
    Object.values(old).forEach((id) => expect(byId[id]).toBeTruthy());
  });
  it("keeps the rating when an old entry became a variant", () => {
    const free = [["EATON-FAZ-3P"], ["EATON-DILM-STD"], ["EATON-DILM-STD", "38"], ["EATON-FAZ-B", "2"]].map(([catId, variant], i) => ({ uid: `f${i}`, catId, x: 0, y: 0, ...(variant && { variant }) }));
    expect(sanitizeDoc({ rails: [], wires: [], free }).free.map((f) => resolveId(byId[f.catId], f))).toEqual(["FAZ-C16/3", "DILM7-10(24VDC)", "DILM38-10(RDC24)", "FAZ-C16/2"]);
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

/* one part with 24 V DC and mains beside it; wires: [part point, source, source point] */
function bench(id, wires, variant) {
  const d = partOf(byId[id], { variant });
  const parts = { x: d, s: byId["SOURCE-DC24"], m: byId["SOURCE-3P400"] };
  const free = Object.entries(parts).map(([uid, p]) => ({ uid, catId: p.id, x: 0, y: 0 }));
  const pos = Object.fromEntries(Object.entries(parts).map(([uid, p]) => [uid, { d: p, geom: freeGeom(p), free: true }]));
  const at = (uid, lb) => { const pt = pos[uid].geom.pts.findIndex((p) => p.label === lb); if (pt < 0) throw new Error(`${uid} has no ${lb}`); return { uid, pt }; };
  const doc = { rails: [], free, wires: wires.map(([a, u, b], i) => ({ id: `w${i}`, type: "rd", a: at("x", a), b: at(u, b) })) };
  const cir = buildCircuit(doc, byId, pos, wireById);
  return (act = {}) => {
    const r = solveCircuit(cir, { act, outputs: new Map() });
    return { on: !!r.coil.x, on2: !!r.coil["x#2"], lv: (...l) => l.map((q) => r.level(`x:${at("x", q).pt}`)) };
  };
}
const M = "−", mains = [["L1", "m", "L1"], ["L2", "m", "L2"], ["L3", "m", "L3"]];
describe("starters in Simulate", () => {
  it("auxiliary contacts follow the coil", () => {
    const aux = [["13", "s", "+"], ["21", "s", "+"]];
    expect(bench("SIEMENS-3RT2025", [["A1", "s", "+"], ["A2", "s", M], ...aux])().lv("14", "22")).toEqual(["p24", "float"]);
    expect(bench("SIEMENS-3RT2025", aux)().lv("14", "22")).toEqual(["float", "p24"]);
    expect(bench("SIEMENS-3RT1065", [["A1", "s", "+"], ["A2", "s", M], ["43", "s", "+"], ["31", "s", "+"]])().lv("44", "32")).toEqual(["p24", "float"]);
  });
  it("a reversing assembly runs one way at a time", () => {
    const z = ["A2", "s", M], f = ["22/Q12", "s", "+"], r = ["22/Q11", "s", "+"];
    const state = (w) => { const q = bench("SIEMENS-3RA23", [z, ...mains, ...w])(); return [q.on, q.on2, q.lv("T1")[0]]; };
    expect(state([])).toEqual([false, false, "float"]);
    expect(state([f])).toEqual([true, false, "L"]);
    expect(state([r])).toEqual([false, true, "L"]);
    expect(state([f, r]).slice(0, 2).filter(Boolean).length).toBe(1);
  });
  it("star-delta: both ends of the windings are fed", () => {
    expect(bench("SIEMENS-3RA24", [["A1", "s", "+"], ["A2", "s", M], ...mains])().lv("T1", "T1/Q13")).toEqual(["L", "L"]);
  });
  it("soft starter runs from its start input and needs its supply", () => {
    const go = ["1", "s", "+"], sup = [["A1", "s", "+"], ["A2", "s", M]];
    expect(bench("SIEMENS-3RW30", [...sup])().on).toBe(false);
    expect(bench("SIEMENS-3RW30", [...sup, go, ...mains])().lv("T1")).toEqual(["L"]);
    expect(bench("SIEMENS-3RW30", [["A2", "s", M], go])().on).toBe(false);
  });
  it("3RW55: mains supply, start from its own 24 V", () => {
    const n = [["A1", "m", "L1"], ["A2", "m", "N"]];
    expect(bench("SIEMENS-3RW55", n)().on).toBe(false);
    expect(bench("SIEMENS-3RW55", [...n, ["DI1", "x", "L+"]])().on).toBe(true);
    expect(bench("SIEMENS-3RW55", [["A1", "m", "L1"], ["DI1", "x", "L+"]])().on).toBe(false);
  });
  it("the Altistart runs from LI2, fed by its own 24 V output", () => {
    expect(bench("SCHNEIDER-ATS", mains)().on).toBe(false);
    expect(bench("SCHNEIDER-ATS", [...mains, ["LI2", "x", "LI+"]])().lv("T1")).toEqual(["L"]);
  });
  it("Phoenix starters run from their inputs, both ways, and stop when ⊥E opens", () => {
    const sup = [["Us", "s", "+"], ["⊥", "s", M], ...mains], e = ["⊥E", "s", M], run = (id, ...w) => bench(id, [...sup, ...w]);
    expect(run("PHOENIX-ELR", e, ["ON", "s", "+"])().lv("T1")).toEqual(["L"]);
    expect(run("PHOENIX-ELR", ["ON", "s", "+"])().on).toBe(false);
    const both = (...w) => { const q = run("PHOENIX-CONTACTRON", ...w)(); return [q.on, q.on2, q.lv("T1")[0]]; };
    expect(both(e, ["R", "s", "+"])).toEqual([true, false, "L"]);
    expect(both(e, ["L", "s", "+"])).toEqual([false, true, "L"]);
    expect(both(["L", "s", "+"])).toEqual([false, false, "float"]);
    const t = run("PHOENIX-CONTACTRON", e, ["L", "s", "+"], ["96", "s", "+"]);
    expect(t().lv("T1", "95", "97")).toEqual(["L", "p24", "float"]);
    expect(t({ x: true }).lv("T1", "95", "97")).toEqual(["float", "float", "p24"]);
  });
  it("24 V breakers report their state", () => {
    const w = bench("WAGO-787-CB", [["L", "s", "+"], ["GND 4", "s", M]]);
    expect(w().lv("T", "Vout+ 7", "S2", "GND 8")).toEqual(["p24", "p24", "p24", "gnd"]);
    expect(w({ x: true }).lv("T", "S2")).toEqual(["float", "float"]);
    const c = bench("PHOENIX-CB-TM1", [["L", "s", "+"], ["11", "s", "+"]]);
    expect(c().lv("T", "14", "12")).toEqual(["p24", "p24", "float"]);
    expect(c({ x: true }).lv("T", "14", "12")).toEqual(["float", "float", "p24"]);
  });
  it("a tripped starter opens its motor contacts and reports it", () => {
    for (const [id, start] of [["SIEMENS-3RM1", "IN1"], ["SIEMENS-3RA6", "A1"], ["EATON-EMS", "ON"]]) {
      expect(actuatorKind(byId[id])).toBe("toggle");
      const run = bench(id, [["A1", "s", "+"], ["A2", "s", M], ["95", "s", "+"], ...(start === "A1" ? [] : [[start, "s", "+"]]), ...mains]);
      expect(run().lv("T1", "96", "98")).toEqual(["L", "p24", "float"]);
      expect(run({ x: true }).lv("T1", "96", "98")).toEqual(["float", "float", "p24"]);
    }
    expect(actuatorKind(byId["SIEMENS-3RT2015"])).toBe(null);
  });
});
