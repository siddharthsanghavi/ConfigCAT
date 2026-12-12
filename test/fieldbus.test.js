import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog";
import { wireById } from "../src/model/wires.js";
import { pointGeom } from "../src/model/geom.js";
import { buildStation } from "../src/sim/station.js";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));

// rail 1: EK1100, EL6631, EL9011; rail 2: EK9300, EL1008, EL9011
function scene(cable) {
  const rails = [
    { id: "r1", items: [["c1", "EK1100"], ["pn", "EL6631"], ["e1", "EL9011"]].map(([uid, catId]) => ({ uid, catId })) },
    { id: "r2", items: [["k9", "EK9300"], ["di", "EL1008"], ["e2", "EL9011"]].map(([uid, catId]) => ({ uid, catId })) },
  ];
  const pos = {};
  rails.forEach((r, ri) => r.items.forEach((it) => { const d = byId[it.catId]; pos[it.uid] = { d, geom: pointGeom(d), ri, x: 0, y: 0 }; }));
  const pt = (uid, label) => pos[uid].geom.pts.findIndex((p) => p.label === label);
  const wires = cable ? [{ id: "w1", type: "cat6a", a: { uid: "pn", pt: pt("pn", "X1") }, b: { uid: "k9", pt: pt("k9", "X001") } }] : [];
  return { doc: { name: "fb", rails, free: [], wires }, pos };
}

describe("fieldbus coupler stations", () => {
  it("run behind a matching master that is on the bus", () => {
    const { doc, pos } = scene(true);
    const S = buildStation(doc, byId, pos, wireById, undefined);
    expect(S.slaves.map((s) => s.part)).toContain("EL1008");
    expect(S.chans.filter((c) => c.uid === "di")).toHaveLength(8);
    expect(S.notes.some((n) => /runs over PROFINET RT from EL6631/.test(n.msg))).toBe(true);
  });
  it("warn when the coupler has no cable to a master", () => {
    const { doc, pos } = scene(false);
    const S = buildStation(doc, byId, pos, wireById, undefined);
    expect(S.slaves.map((s) => s.part)).not.toContain("EL1008");
    expect(S.notes.some((n) => n.level === "warn" && /no cable to a master.*EL6631/.test(n.msg))).toBe(true);
  });
});
