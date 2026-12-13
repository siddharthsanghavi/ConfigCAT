import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog";
import { wireById } from "../src/model/wires.js";
import { pointGeom, freeGeom } from "../src/model/geom.js";
import { buildDoc } from "../src/model/build.js";
import { BENCHES } from "../src/model/benches.js";
import { sanitizeDoc } from "../src/model/doc.js";
import { buildStation } from "../src/sim/station.js";
import { createPlc } from "../src/sim/plc.js";
import { sanitizeHmi } from "../src/model/hmi.js";
import { buildCircuit, solveCircuit, readCircuit } from "../src/sim/electrical.js";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));
const posOf = (doc) => {
  const pos = {};
  doc.rails.forEach((r, ri) => r.items.forEach((it) => { pos[it.uid] = { d: byId[it.catId], geom: pointGeom(byId[it.catId]), ri }; }));
  doc.free.forEach((f) => { pos[f.uid] = { d: byId[f.catId], geom: freeGeom(byId[f.catId]), free: true, x: f.x, y: f.y }; });
  return pos;
};

describe.each(BENCHES.map((b) => [b.id, b]))("bench %s", (_, b) => {
  const doc = buildDoc(b.spec, byId);
  const pos = posOf(doc);
  const st = buildStation(doc, byId, pos, wireById);
  it("loads unchanged", () => {
    const d = sanitizeDoc(doc);
    expect(d.wires).toHaveLength(doc.wires.length);
    expect(d.free).toHaveLength(doc.free.length);
  });
  it("every I/O tag the program uses is on the bus", () => {
    const tags = new Set(st.chans.map((c) => c.tag));
    const used = [...new Set(b.spec.plc.code.match(/Term\d+_(?:In|Out)\d+/g))];
    expect(used.length).toBeGreaterThan(0);
    for (const t of used) expect(tags.has(t), t).toBe(true);
  });
  it("its program compiles, and the HMI tiles point at real tags", () => {
    const p = createPlc(st, b.spec.plc.code);
    expect(p.errors).toEqual([]);
    for (const i of b.spec.hmi?.items || []) {
      const t = p.project.tags.tags.get(i.tag);
      expect(t, i.tag).toBeTruthy();
      if (i.kind === "button" || i.kind === "switch") expect(t.dir).toBe("mem");
    }
    if (b.spec.hmi) expect(sanitizeDoc(doc).hmi).toEqual(sanitizeHmi(b.spec.hmi));
  });
  it("powers up without shorts", () => {
    const cir = buildCircuit(doc, byId, pos, wireById, st);
    const sol = solveCircuit(cir, { act: {}, outputs: new Map() });
    expect(sol.shorts).toHaveLength(0);
  });
});

describe("bench 1 inputs follow the buttons", () => {
  const b = BENCHES.find((x) => x.id === "lamps");
  const doc = buildDoc(b.spec, byId);
  const pos = posOf(doc);
  const st = buildStation(doc, byId, pos, wireById);
  const cir = buildCircuit(doc, byId, pos, wireById, st);
  const key = (tag) => st.chans.find((c) => c.tag === tag).key;
  const di = (act) => readCircuit(cir, solveCircuit(cir, { act, outputs: new Map() })).di;
  it("at rest: Start off, Stop (NC) on, selector off", () => {
    const v = di({});
    expect([v[key("Term2_In1")], v[key("Term2_In2")], v[key("Term2_In3")]]).toEqual([false, true, false]);
  });
  it("pressing Start and Stop", () => {
    expect(di({ b1: true })[key("Term2_In1")]).toBe(true);
    expect(di({ b2: true })[key("Term2_In2")]).toBe(false);
    expect(di({ b3: true })[key("Term2_In3")]).toBe(true);
  });
});
