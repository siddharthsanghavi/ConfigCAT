import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog";
import { wireById } from "../src/model/wires.js";
import { buildStation } from "../src/sim/station.js";
import { buildCircuit, solveCircuit } from "../src/sim/electrical.js";
import { applyFaults } from "../src/sim/faults.js";
import { readMeter, meterFuseBlows, proveDead } from "../src/sim/meter.js";
import { heroDoc } from "./hero.js";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));
const { doc, pos } = heroDoc();
const pt = (uid, lb) => ({ uid, pt: pos[uid].geom.pts.findIndex((p) => p.label === lb) });
const d2 = { ...doc, wires: [...doc.wires,
  { id: "up+", type: "rd", a: pt("f1", "+"), b: pt("u20", "+") },
  { id: "up-", type: "bk", a: pt("f1", "−"), b: pt("u20", "−") },
  { id: "tlC", type: "bk", a: pt("f7", "C"), b: pt("f1", "−") }] };
const S = buildStation(d2, byId, pos, wireById, undefined);
const clean = buildCircuit(d2, byId, pos, wireById, S);
const ctx = (faults = [], st = {}) => {
  const cir = applyFaults(clean, faults);
  return { cir, sol: solveCircuit(cir, { act: {}, outputs: new Map(), ...st }) };
};
const P = pt("f1", "+"), N = pt("f1", "−");
const out1 = clean.railDo.filter((x) => x.uid === "u22")[0];

describe("multimeter", () => {
  it("V DC across the source reads 24 V, reversed −24 V", () => {
    expect(readMeter("vdc", P, N, ctx()).value).toBe(24);
    expect(readMeter("vdc", N, P, ctx()).value).toBe(-24);
  });
  it("a floating net drifts a few volts, flagged as floating", () => {
    const r = readMeter("vdc", pt("f7", "R"), N, ctx());
    expect(r.float).toBe(true);
    expect(r.value).toBeGreaterThan(0.3);
    expect(r.value).toBeLessThan(4);
  });
  it("an output that is on reads 24 V at the lamp", () => {
    const c = ctx([], { outputs: new Map([[out1.key, true]]) });
    expect(readMeter("vdc", pt("f7", "R"), N, c).value).toBe(24);
  });
  it("Ω on a live circuit warns", () => {
    expect(readMeter("ohm", P, N, ctx()).warn).toMatch(/live/);
  });
  it("Ω with the supply off: wire reads near 0, open is OL, through the lamp ~480", () => {
    const c = ctx([{ kind: "blown", uid: "f1" }]);
    expect(readMeter("ohm", pt("u22", "1"), pt("f7", "R"), c).value).toBeLessThan(1);
    expect(readMeter("cont", pt("u22", "1"), pt("f7", "R"), c).beep).toBe(true);
    expect(readMeter("ohm", pt("f7", "R"), pt("f7", "Y"), c).text).toBe("OL");
    expect(readMeter("ohm", pt("f7", "R"), pt("f7", "C"), c).value).toBe(480);
  });
  it("mA in series with the wire to a lit lamp reads its current", () => {
    const c = ctx([], { outputs: new Map([[out1.key, true]]) });
    const w = d2.wires.find((x) => x.la === "1" && x.b.uid === "f7");
    expect(readMeter("ma", null, null, { ...c, wire: w }).value).toBeCloseTo(50, 0);
  });
  it("mA probes across the supply blow the meter fuse", () => {
    expect(meterFuseBlows("ma", P, N, ctx().sol)).toBe(true);
    expect(meterFuseBlows("vdc", P, N, ctx().sol)).toBe(false);
  });
});

describe("prove dead", () => {
  it("live, dead, live passes", () => {
    expect(proveDead([{ tag: "known", value: 24 }, { tag: "test", value: 0 }, { tag: "known", value: 24 }]).ok).toBe(true);
  });
  it("a floating reading is not proof", () => {
    expect(proveDead([{ tag: "known", value: 24 }, { tag: "test", value: 0.5, float: true }, { tag: "known", value: 24 }]).ok).toBe(false);
  });
  it("skipping the second known-live check fails", () => {
    expect(proveDead([{ tag: "known", value: 24 }, { tag: "test", value: 0 }]).step).toBe(3);
  });
});
