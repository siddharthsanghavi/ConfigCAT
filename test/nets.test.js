import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog";
import { pointGeom, freeGeom } from "../src/model/geom.js";
import { wireById } from "../src/model/wires.js";
import { buildStation } from "../src/sim/station.js";
import { buildCircuit, solveCircuit } from "../src/sim/electrical.js";
import { CELL, CELL_WIRES } from "../scripts/shots/scenes.mjs";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));

// the hero cell (README / docs shots) wired as the app's wire tool wires it
function heroDoc() {
  const pos = {};
  CELL.rails.forEach((r, ri) => r.items.forEach((it) => {
    const d = byId[it.catId]; pos[it.uid] = { d, geom: pointGeom(d), ri, x: 0, y: 0 };
  }));
  CELL.free.forEach((f) => { const d = byId[f.catId]; pos[f.uid] = { d, geom: freeGeom(d), x: f.x, y: f.y }; });
  const pt = (uid, label) => {
    const i = pos[uid].geom.pts.findIndex((p) => p.label === label);
    if (i < 0) throw new Error(`${uid} has no point ${label}`);
    return { uid, pt: i, p: pos[uid].geom.pts[i] };
  };
  const wires = CELL_WIRES.map(([[ua, la], [ub, lb]], k) => {
    const a = pt(ua, la), b = pt(ub, lb);
    const type = a.p.port || b.p.port ? (la === "OCT" ? "oct" : "cat5e") : la === "+" ? "rd" : la === "−" ? "bk" : "bu";
    return { id: `w${k}`, type, a: { uid: a.uid, pt: a.pt }, b: { uid: b.uid, pt: b.pt }, la, lb };
  });
  return { doc: { ...CELL, wires }, pos };
}

describe("hero cell nets", () => {
  const { doc, pos } = heroDoc();
  const station = buildStation(doc, byId, pos, wireById, undefined);
  const cir = buildCircuit(doc, byId, pos, wireById, station);
  const sol = solveCircuit(cir, { act: {}, outputs: new Map() });
  const node = (e) => `${e.uid}:${e.pt}`;
  const field = doc.wires.filter((w) => !wireById[w.type].net);

  it("every field wire joins its two ends into one net", () => {
    expect(field.length).toBe(12); // 17 wires less 4 EtherCAT cables and the OCT motor cable
    expect(field.filter((w) => w.type === "rd")).toHaveLength(2);
    for (const w of field) expect(sol.find(node(w.a)), `${w.la} → ${w.lb}`).toBe(sol.find(node(w.b)));
  });
  it("network cables carry no electrical net", () => {
    for (const w of doc.wires.filter((x) => wireById[x.type].net)) expect(cir.wired.has(node(w.a))).toBe(false);
  });
  it("24 V feed wires sit at +24 V, 0 V wires at 0 V", () => {
    for (const w of field.filter((x) => x.type === "rd")) expect(sol.level(node(w.a))).toBe("p24");
    for (const w of field.filter((x) => x.type === "bk")) expect(sol.level(node(w.a))).toBe("gnd");
  });
  it("e-stop loop: clock outputs reach the safe inputs through the closed NC contacts", () => {
    const loops = field.filter((w) => w.a.uid === "u8" || w.b.uid === "u8");
    expect(loops).toHaveLength(4);
    for (const w of loops) expect(sol.level(node(w.a))).toBe("p24");
  });
  it("no shorts in the hero cell", () => {
    expect(sol.shorts).toHaveLength(0);
  });
});
