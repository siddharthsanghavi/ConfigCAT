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
