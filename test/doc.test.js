import { describe, it, expect } from "vitest";
import { sanitizeDoc, droppedBy, DOC_V } from "../src/model/doc.js";

const v1 = {
  name: "Old project",
  rails: [{ id: "r1", items: [{ uid: "n1", catId: "EK1100" }, { uid: "n2", catId: "EL7222" }, { uid: "n3", catId: "NOPE" }] }],
  wires: [{ id: "w1", type: "rd", a: { uid: "n1", pt: 0 }, b: { uid: "n2", pt: 0 } }, { id: "w2", type: "rd", a: { uid: "n1", pt: 0 }, b: { uid: "n3", pt: 0 } }],
  free: [],
};

describe("sanitizeDoc", () => {
  it("migrates a v0.1 file to the current version", () => {
    const d = sanitizeDoc(v1);
    expect(d.v).toBe(DOC_V);
    expect(d.rails[0].items.map((x) => x.catId)).toEqual(["EK1100", "EL7211-0010"]);
    expect(d.wires.map((w) => w.id)).toEqual(["w1"]);
    expect(droppedBy(v1, d)).toEqual({ n: 2, unknown: ["NOPE"] });
  });
  it("keeps valid sim state and drops the rest", () => {
    const d = sanitizeDoc({ ...v1, v: 2, sim: {
      faults: [{ kind: "open", wire: "w1" }, { kind: "open", wire: "gone" }],
      probes: [{ uid: "n1", pt: 0, lead: "com" }, { uid: "zz", pt: 0 }],
      junk: 1,
    } });
    expect(d.sim).toEqual({ faults: [{ kind: "open", wire: "w1" }], probes: [{ uid: "n1", pt: 0, lead: "com" }] });
  });
  it("keeps the panel: enclosure, door positions of existing operators, off-door list", () => {
    const d = sanitizeDoc({ ...v1, free: [{ uid: "f1", catId: "EATON-M22-ESTOP", x: 0, y: 0 }],
      panel: { encl: "AX 1060.000", door: { f1: { x: 80.4, y: 120 }, gone: { x: 1, y: 1 } }, off: ["f1", "gone"], junk: 1 } });
    expect(d.panel).toEqual({ encl: "AX 1060.000", door: { f1: { x: 80, y: 120 } }, off: ["f1"] });
    expect("panel" in sanitizeDoc(v1)).toBe(false);
  });
  it("leaves sim out when there is none", () => {
    expect("sim" in sanitizeDoc(v1)).toBe(false);
  });
  it("rejects non-projects", () => {
    expect(sanitizeDoc(null)).toBe(null);
    expect(sanitizeDoc({ rails: "x" })).toBe(null);
  });
});

describe("lockout state", () => {
  it("keeps locks on existing devices only, without repeats", () => {
    const d = sanitizeDoc({ rails: [], free: [{ uid: "q1", catId: "EATON-M22-ESTOP", x: 0, y: 0 }], wires: [],
      sim: { locks: ["q1", "q1", "gone", 5] } });
    expect(d.sim.locks).toEqual(["q1"]);
  });
});

describe("gland sizes", () => {
  it("keeps metric sizes only", () => {
    const d = sanitizeDoc({ rails: [], free: [], wires: [], panels: [{ id: "p1", name: "CP-1", rails: [], glands: { s1: "M25", s2: "M99", s3: 4 } }] });
    expect(d.panels[0].glands).toEqual({ s1: "M25" });
  });
});
