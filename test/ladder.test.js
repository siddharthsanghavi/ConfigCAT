import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog";
import { wireById } from "../src/model/wires.js";
import { buildStation } from "../src/sim/station.js";
import { createPlc } from "../src/sim/plc.js";
import { sanitizeDoc } from "../src/model/doc.js";
import { heroDoc } from "./hero.js";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));

describe("ladder MAIN", () => {
  const { doc, pos } = heroDoc();
  const S = buildStation(doc, byId, pos, wireById, undefined);
  const di = S.chans.find((c) => c.r === "di" && c.tag), dq = S.chans.find((c) => c.r === "do" && c.tag);
  const rungs = [{ id: "e1", comment: "", elements: [{ id: "e2", op: "XIC", ops: [di.tag] }, { id: "e3", op: "OTE", ops: [dq.tag] }] }];

  it("an XIC on an input drives an OTE on an output", () => {
    const p = createPlc(S, "", { lang: "LD", rungs });
    expect(p.errors).toEqual([]);
    p.ctrl.mode = "RUN";
    p.ctrl.io.inputs.set(di.address, true); p.ctrl.scan(1);
    expect(p.ctrl.io.outputs.get(dq.address)).toBe(true);
    expect(p.ctrl.power.get("e3")).toBe(true);
    p.ctrl.io.inputs.set(di.address, false); p.ctrl.scan(1);
    expect(p.ctrl.io.outputs.get(dq.address)).toBe(false);
  });
  it("reports an unknown tag with its rung", () => {
    const bad = [{ id: "e9", comment: "", elements: [{ id: "e10", op: "XIC", ops: ["Nope"] }, { id: "e11", op: "OTE", ops: [dq.tag] }] }];
    const p = createPlc(S, "", { lang: "LD", rungs: bad });
    expect(p.errors.length).toBeGreaterThan(0);
    expect(p.errors[0].rung).toBe(0);
  });
  it("rungs survive save and load", () => {
    const d = sanitizeDoc({ ...doc, plc: { lang: "LD", ld: rungs } });
    expect(d.plc.lang).toBe("LD");
    expect(d.plc.ld).toEqual(rungs);
  });
});

describe("FBD MAIN", () => {
  const { doc, pos } = heroDoc();
  const S = buildStation(doc, byId, pos, wireById, undefined);
  const di = S.chans.find((c) => c.r === "di" && c.tag), dq = S.chans.find((c) => c.r === "do" && c.tag);
  const blocks = [
    { id: "f1", type: "VAR_IN", x: 0, y: 0, tag: di.tag, ins: {} },
    { id: "f2", type: "NOT", x: 200, y: 0, tag: "", ins: { IN: { src: { b: "f1", p: "OUT" }, lit: "", inv: false } } },
    { id: "f3", type: "VAR_OUT", x: 400, y: 0, tag: dq.tag, ins: { IN: { src: { b: "f2", p: "OUT" }, lit: "", inv: false } } },
  ];
  it("VAR_IN -> NOT -> VAR_OUT inverts the input onto the output", () => {
    const p = createPlc(S, "", { lang: "FBD", blocks });
    expect(p.errors).toEqual([]);
    p.ctrl.mode = "RUN";
    p.ctrl.io.inputs.set(di.address, false); p.ctrl.scan(1);
    expect(p.ctrl.io.outputs.get(dq.address)).toBe(true);
    p.ctrl.io.inputs.set(di.address, true); p.ctrl.scan(1);
    expect(p.ctrl.io.outputs.get(dq.address)).toBe(false);
  });
  it("blocks survive save and load", () => {
    const d = sanitizeDoc({ ...doc, plc: { lang: "FBD", fbd: blocks } });
    expect(d.plc.lang).toBe("FBD");
    expect(d.plc.fbd).toEqual(blocks);
  });
});

describe("SFC MAIN", () => {
  const { doc, pos } = heroDoc();
  const S = buildStation(doc, byId, pos, wireById, undefined);
  const di = S.chans.find((c) => c.r === "di" && c.tag), dq = S.chans.find((c) => c.r === "do" && c.tag);
  const chart = {
    steps: [{ id: "s1", name: "Idle", initial: true, actions: [] }, { id: "s2", name: "Run", initial: false, actions: [{ q: "N", target: dq.tag }] }],
    transitions: [{ id: "s3", from: "s1", to: "s2", cond: di.tag }, { id: "s4", from: "s2", to: "s1", cond: `NOT ${di.tag}` }],
  };
  it("steps to Run when the input is on and drives the N action", () => {
    const p = createPlc(S, "", { lang: "SFC", ...chart });
    expect(p.errors).toEqual([]);
    p.ctrl.mode = "RUN";
    p.ctrl.io.inputs.set(di.address, false); p.ctrl.scan(1); p.ctrl.scan(1);
    expect(p.ctrl.io.outputs.get(dq.address)).toBeFalsy();
    p.ctrl.io.inputs.set(di.address, true); p.ctrl.scan(1); p.ctrl.scan(1);
    expect(p.ctrl.io.outputs.get(dq.address)).toBe(true);
  });
  it("chart survives save and load; dangling transitions dropped", () => {
    const d = sanitizeDoc({ ...doc, plc: { lang: "SFC", sfc: { ...chart, transitions: [...chart.transitions, { id: "x", from: "s1", to: "gone", cond: "TRUE" }] } } });
    expect(d.plc.lang).toBe("SFC");
    expect(d.plc.sfc).toEqual(chart);
  });
});
