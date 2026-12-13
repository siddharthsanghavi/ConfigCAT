import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog";
import { wireById } from "../src/model/wires.js";
import { buildStation } from "../src/sim/station.js";
import { buildCircuit } from "../src/sim/electrical.js";
import { traceSignal } from "../src/sim/trace.js";
import { heroDoc } from "./hero.js";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));

describe("signal trace on the hero cell", () => {
  const { doc, pos } = heroDoc();
  const st = buildStation(doc, byId, pos, wireById);
  const cir = buildCircuit(doc, byId, pos, wireById, st);
  const w = (ua, la) => doc.wires.find((x) => x.a.uid === ua && x.la === la);

  it("sensor output lands on one input channel with an address and tag", () => {
    const s = w("f4", "BK");
    const t = traceSignal(cir, st, s.a.uid, s.a.pt);
    expect(t.wires.has(s.id)).toBe(true);
    expect(t.chans).toHaveLength(1);
    expect(t.chans[0].r).toBe("di");
    expect(t.chans[0].address).toMatch(/^%IX/);
    expect(t.chans[0].tag).toBeTruthy();
  });
  it("stack-light lamp traces back to an output channel", () => {
    const s = w("u22", "1");
    const t = traceSignal(cir, st, s.b.uid, s.b.pt);
    expect(t.chans.map((c) => c.r)).toEqual(["do"]);
    expect(t.chans[0].address).toMatch(/^%QX/);
  });
  it("e-stop loop follows through the NC contact to the safe input", () => {
    const s = w("u8", "1");
    const t = traceSignal(cir, st, s.a.uid, s.a.pt);
    expect(t.contacts).toContain("f6");
    expect(t.wires.size).toBe(2);
    expect(t.chans.some((c) => c.r === "di")).toBe(true);
  });
  it("a supply wire reaches no I/O channel", () => {
    const s = w("f1", "+");
    expect(traceSignal(cir, st, s.a.uid, s.a.pt).chans).toHaveLength(0);
  });
});
