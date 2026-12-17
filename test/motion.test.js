import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog";
import { freeGeom, pointGeom } from "../src/model/geom.js";
import { axesOf, isDriveTerminal, isMotor, motorDrives, movingParts, turningMotors } from "../src/model/motion.js";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));
const place = (parts) => Object.fromEntries(Object.entries(parts).map(([uid, id]) => {
  const d = byId[id];
  return [uid, { d, geom: d.free ? freeGeom(d) : pointGeom(d), x: 0, y: 0 }];
}));
const cable = (pos, a, la, b, lb) => {
  const pt = (uid, l) => { const i = pos[uid].geom.pts.findIndex((p) => p.label === l); if (i < 0) throw new Error(`${uid} has no ${l}`); return i; };
  return { a: { uid: a, pt: pt(a, la) }, b: { uid: b, pt: pt(b, lb) } };
};

describe("motor outputs", () => {
  it("counts the axes of drives, drive terminals and drive boxes", () => {
    expect(["AX5103", "AX5203", "AX8206", "EL7041", "EL7342", "EM7004", "EP7211-0034"].map((id) => axesOf(byId[id]))).toEqual([1, 2, 2, 1, 2, 4, 1]);
  });
  it("gives none to supply modules, encoder terminals, I/O boxes and motors", () => {
    for (const id of ["AX8620", "EL5101", "EL2008", "EK1100", "EP1008-0001", "AM8031"]) expect(axesOf(byId[id])).toBe(0);
    expect(isDriveTerminal(byId["EL7211-0010"])).toBe(true);
    expect(isMotor(byId["IGUS-DRYLIN-E"])).toBe(true);
  });
});

describe("a motor follows the drive it is wired to", () => {
  const pos = place({ k: "EK1100", d: "AX5103", s: "AX8620", box: "EP7211-0034", t: "EL7041", m1: "AM8031", m2: "AM8031", ax: "IGUS-DRYLIN-E" });
  it("through the motor cable, from a drive or an EtherCAT Box", () => {
    const wires = [cable(pos, "d", "OCT", "m1", "OCT"), cable(pos, "ax", "OCT", "box", "X20")];
    const map = motorDrives(wires, pos);
    expect([...map.get("m1")]).toEqual(["d"]);
    expect([...map.get("ax")]).toEqual(["box"]);
    expect([...turningMotors(wires, pos, (u) => u === "box")]).toEqual(["ax"]);
  });
  it("through its U / V / W leads, from a drive or a terminal's clamps", () => {
    const wires = [cable(pos, "d", "U", "m1", "U"), cable(pos, "t", "1", "m2", "V")];
    expect([...motorDrives(wires, pos).keys()].sort()).toEqual(["m1", "m2"]);
  });
  it("not through its earth lead, and not from a module without a motor output", () => {
    expect(motorDrives([cable(pos, "d", "⏚", "m1", "⏚")], pos).size).toBe(0);
    expect(motorDrives([cable(pos, "s", "L1", "m1", "OCT")], pos).size).toBe(0);
  });
  it("in design mode: only once the drive's network is cabled", () => {
    const motor = [cable(pos, "d", "OCT", "m1", "OCT")];
    expect(movingParts({ wires: motor, pos, powered: new Set() }).size).toBe(0);
    const net = [...motor, cable(pos, "k", "X2", "d", "X04")];
    expect([...movingParts({ wires: net, pos, powered: new Set() })].sort()).toEqual(["d", "m1"]);
  });
  it("in design mode: a drive terminal runs when its station is fed", () => {
    const wires = [cable(pos, "t", "1", "m2", "U")];
    expect([...movingParts({ wires, pos, powered: new Set() })]).toEqual([]);
    expect([...movingParts({ wires, pos, powered: new Set(["t"]) })]).toEqual(["m2"]);
  });
});
