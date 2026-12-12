import { describe, it, expect } from "vitest";
import { panelsOf, doorAssign, railPanelOf, setDoorOf, nextPanel } from "../src/model/panels.js";

const doc = { rails: [{ id: "r1", items: [{ uid: "a" }] }, { id: "r2", items: [{ uid: "b" }] }] };

describe("panels", () => {
  it("an old single panel becomes CP-1 holding every rail", () => {
    const ps = panelsOf({ ...doc, panel: { encl: "AX 1060.000", off: ["x"] } });
    expect(ps).toHaveLength(1);
    expect(ps[0]).toMatchObject({ name: "CP-1", encl: "AX 1060.000", rails: ["r1", "r2"], off: ["x"] });
  });
  it("rails not listed go to the first panel; items map to their panel", () => {
    const ps = panelsOf({ ...doc, panels: [{ id: "p1", name: "CP-1", rails: [] }, { id: "p2", name: "CP-2", rails: ["r2"] }] });
    expect(ps.map((p) => p.rails)).toEqual([["r1"], ["r2"]]);
    expect(railPanelOf(doc, ps)).toEqual({ a: "p1", b: "p2" });
  });
  it("operators default to the first door, can move doors or become field devices", () => {
    let ps = panelsOf({ ...doc, panels: [{ id: "p1", name: "CP-1" }, { id: "p2", name: "CP-2" }] });
    expect(doorAssign(ps, ["e"])).toEqual({ e: "p1" });
    ps = setDoorOf(ps, "e", "p2", { x: 50, y: 60 });
    expect(doorAssign(ps, ["e"])).toEqual({ e: "p2" });
    expect(ps[1].door.e).toEqual({ x: 50, y: 60 });
    ps = setDoorOf(ps, "e", null);
    expect(doorAssign(ps, ["e"])).toEqual({ e: null });
  });
  it("new panels get the next free name", () => {
    expect(nextPanel([{ name: "CP-1" }, { name: "CP-2" }]).name).toBe("CP-3");
  });
});

import { plateAssign, setPlateOf } from "../src/model/panels.js";
describe("cabinet devices on the plate", () => {
  it("go on the first panel by default, move between panels, and can be made field devices", () => {
    let ps = [{ id: "p1", name: "CP-1", rails: [], door: {}, plate: {}, off: [] }, { id: "p2", name: "CP-2", rails: [], door: {}, plate: {}, off: [] }];
    expect(plateAssign(ps, ["k1"])).toEqual({ k1: "p1" });
    ps = setPlateOf(ps, "k1", "p2", { x: 100, y: 200 });
    expect(plateAssign(ps, ["k1"])).toEqual({ k1: "p2" });
    expect(ps[1].plate.k1).toEqual({ x: 100, y: 200 });
    ps = setPlateOf(ps, "k1", null);
    expect(plateAssign(ps, ["k1"])).toEqual({ k1: null });
  });
});
