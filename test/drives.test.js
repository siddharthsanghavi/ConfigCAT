/* Beckhoff's AX1000, AX5000 and AX8000: the range, the point order that saved
 * projects rely on, and power and EtherCAT passing along the AX bridge. */
import { describe, it, expect } from "vitest";
import { CATALOG, GROUPS } from "../src/catalog.js";
import { freeGeom, pointGeom } from "../src/model/geom.js";
import { wireById } from "../src/model/wires.js";
import { AX_DRIVES, axFace, axJoined, isAx } from "../src/model/drives.js";
import { motorDrives, movingParts } from "../src/model/motion.js";
import { sanitizeDoc } from "../src/model/doc.js";
import { buildStation } from "../src/sim/station.js";
import { buildCircuit, readCircuit, solveCircuit } from "../src/sim/electrical.js";
import { validateWires } from "../src/validate.js";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));
const drives = CATALOG.filter(isAx);
const labels = (d) => freeGeom(d).pts.map((p) => p.label);

describe("AX servo drives", () => {
  it("has the three series", () => {
    const n = (s) => drives.filter((d) => d.id.startsWith(s)).length;
    expect([n("AX1"), n("AX5"), n("AX8")]).toEqual([10, 16, 13]);
    for (const [key, len] of [["drv1", 10], ["drv5", 16], ["drv8", 13]]) expect(GROUPS.find((g) => g.key === key).ids.length).toBe(len);
    expect(drives.length).toBe(Object.keys(AX_DRIVES).length);
  });
  it.each(drives.map((d) => [d.id, d]))("%s: drawing, size and points", (id, d) => {
    const g = freeGeom(d), F = axFace(d), l = labels(d);
    expect([g.W, g.H]).toEqual([d.fw, d.fh]);
    expect(new Set(l).size).toBe(l.length);
    for (const p of g.pts) {
      expect(p.tip).toBeTruthy();
      expect(p.x).toBeGreaterThan(-3); expect(p.x).toBeLessThan(g.W);
      expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(g.H);
    }
    // no contact covers the middle of another one
    g.pts.forEach((a, i) => g.pts.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(Math.max(a.hit.r, b.hit.r))));
    for (const pair of axJoined(d)) for (const x of pair) expect(l).toContain(x);
    expect(JSON.stringify(F.s)).not.toMatch(/NaN|undefined/);
    // every axis can carry a motor; only the modules without axes cannot
    const leads = l.filter((x) => /^(X23 )?[UVW]$/.test(x));
    expect(leads.length).toBe(3 * d.ch);
  });
  it("keeps the point order of the drives that were there before", () => {
    const tail = ["DC+", "DC−", "24V", "0V", "OCT", "U", "V", "W", "⏚"];
    for (const id of ["AX5103", "AX5203"]) expect(labels(byId[id]).slice(0, 11)).toEqual(["X04", "X05", ...tail]);
    for (const id of ["AX8108", "AX8206"]) expect(labels(byId[id]).slice(0, 11)).toEqual(["AX-Bridge IN", "AX-Bridge OUT", ...tail]);
    expect(labels(byId.AX8620).slice(0, 6)).toEqual(["X04", "X05", "DC+", "DC−", "24V", "0V"]);
  });
  it("opens an old project with an AX8100 as the AX8620", () => {
    const doc = sanitizeDoc({ v: 2, rails: [], free: [{ uid: "f1", catId: "AX8100", x: 0, y: 0 }], wires: [] });
    expect(doc.free[0].catId).toBe("AX8620");
  });
});

describe("a row of AX8000 modules", () => {
  const parts = { s: "SOURCE-DC24", p: "AX8620", a: "AX8108", b: "AX8206", m: "AM8031", k: "AX1103-1101-0000" };
  const doc0 = { v: 2, rails: [], free: Object.entries(parts).map(([uid, catId], i) => ({ uid, catId, x: i * 300, y: 0 })) };
  const pos = Object.fromEntries(Object.entries(parts).map(([uid, id]) => [uid, { d: byId[id], geom: freeGeom(byId[id]), x: 0, y: 0, free: true }]));
  const e = (uid, l) => { const pt = pos[uid].geom.pts.findIndex((p) => p.label === l); if (pt < 0) throw new Error(`${uid} ${l}`); return { uid, pt }; };
  const w = (id, type, a, al, b, bl) => ({ id, type, a: e(a, al), b: e(b, bl) });
  const supply = [w("1", "rd", "s", "+", "p", "24V"), w("2", "bk", "s", "−", "p", "0V")];
  const bridge = [w("3", "axb", "p", "AX-Bridge OUT", "a", "AX-Bridge IN"), w("4", "axb", "a", "AX-Bridge OUT", "b", "AX-Bridge IN")];
  const powered = (wires) => {
    const doc = { ...doc0, wires }, S = buildStation(doc, byId, pos, wireById, undefined), cir = buildCircuit(doc, byId, pos, wireById, S);
    return readCircuit(cir, solveCircuit(cir, { act: {}, outputs: new Map() })).powered;
  };
  it("gets its 24 V through the bridge, module by module", () => {
    const all = powered([...supply, ...bridge]);
    expect([all.p, all.a, all.b]).toEqual([true, true, true]);
    // supply side reversed: nothing behind the bridge is fed either
    const bad = powered([w("1", "rd", "s", "+", "p", "0V"), w("2", "bk", "s", "−", "p", "24V"), ...bridge]);
    expect([!!bad.p, !!bad.a, !!bad.b]).toEqual([false, false, false]);
  });
  it("an AX1000 needs no 24 V supply", () => {
    expect("k" in powered(supply)).toBe(false);
  });
  const resolve = (uid, pt) => ({ d: pos[uid].d, label: pos[uid].geom.pts[pt].label, port: pos[uid].geom.pts[pt].port });
  it("flags a network cable on the bridge, and accepts the bridge", () => {
    const flagged = (wires) => JSON.stringify([...validateWires(wires, resolve)]);
    expect(flagged([w("9", "ec", "p", "X05", "a", "AX-Bridge IN")])).toMatch(/AX bridge/);
    expect(flagged(bridge)).not.toMatch(/bridge only/);
  });
  it("passes EtherCAT on to the last module", () => {
    const wires = [...bridge, w("7", "oct", "b", "OCT", "m", "OCT")];
    const pos2 = { ...pos, c: { d: byId.EK1100, geom: pointGeom(byId.EK1100), x: 0, y: 0 } };
    const net = { id: "8", type: "cat5e", a: { uid: "c", pt: pos2.c.geom.pts.findIndex((p) => p.label === "X2") }, b: e("p", "X04") };
    expect([...movingParts({ wires: [...wires, net], pos: pos2, powered: new Set() })]).toEqual(expect.arrayContaining(["b", "m"]));
  });
  it("turns a motor on the second axis", () => {
    expect([...motorDrives([w("5", "oct", "b", "OCT2", "m", "OCT")], pos).get("m")]).toEqual(["b"]);
    expect([...motorDrives([w("6", "bl", "b", "X23 U", "m", "U")], pos).get("m")]).toEqual(["b"]);
  });
});
