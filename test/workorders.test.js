import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog";
import { WORK_ORDERS, workOrderDoc, reportFault, elapsed } from "../src/model/workorders.js";
import { sanitizeDoc } from "../src/model/doc.js";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));

describe("work orders", () => {
  it.each(WORK_ORDERS.map((w) => [w.id, w]))("%s opens with its faults hidden and survives a load", (_, wo) => {
    const doc = sanitizeDoc(workOrderDoc(wo, byId, "2026-12-13T10:00:00.000Z"));
    expect(doc.sim.faults).toHaveLength(wo.faults.length);
    expect(doc.workorder).toMatchObject({ title: wo.title, total: wo.faults.length, found: 0, wrong: 0 });
  });
  it("a wrong report counts, a right one repairs; open and high-resistance count alike", () => {
    const wo = WORK_ORDERS.find((w) => w.id === "wo4");
    const doc = workOrderDoc(wo, byId, "2026-12-13T10:00:00.000Z");
    const [f1, f2] = doc.sim.faults;
    let r = reportFault(doc.sim.faults, doc.workorder, { kind: "open", uid: "pe1" });
    expect(r.hit).toBe(false); expect(r.workorder.wrong).toBe(1);
    r = reportFault(r.faults, r.workorder, { kind: "hiR", wire: f1.wire });
    expect(r.hit).toBe(true); expect(r.faults).toEqual([f2]);
    r = reportFault(r.faults, r.workorder, { kind: "shortPE", wire: f2.wire }, "2026-12-13T10:03:07.000Z");
    expect(r.faults).toHaveLength(0);
    expect(r.workorder).toMatchObject({ found: 2, wrong: 1, doneAt: "2026-12-13T10:03:07.000Z" });
    expect(elapsed(r.workorder)).toBe("3:07");
  });
});

import { lotoUpdate, lotoScore, flagLoto } from "../src/model/workorders.js";
describe("lockout work order", () => {
  const wo = WORK_ORDERS.find((w) => w.id === "wo5");
  const t = (s) => `2026-12-13T10:0${s}:00.000Z`;
  it("done in order scores 100", () => {
    let d = workOrderDoc(wo, byId, t(0)), o = d.workorder;
    o = lotoUpdate(o, { isolated: true, locked: false, proven: false }, t(1));
    o = lotoUpdate(o, { isolated: true, locked: true, proven: false }, t(2));
    o = lotoUpdate(o, { isolated: true, locked: true, proven: true }, t(3));
    const r = reportFault(d.sim.faults, o, { kind: "open", wire: d.sim.faults[0].wire }, t(4), true);
    expect(r.workorder.doneAt).toBeUndefined();          // not done until restored
    o = lotoUpdate(r.workorder, { isolated: true, locked: true, proven: true }, t(5));
    expect(o.doneAt).toBeUndefined();
    o = lotoUpdate(o, { isolated: false, locked: false, proven: false }, t(6));
    expect(o.doneAt).toBe(t(6));
    expect(Object.keys(o.loto.steps)).toEqual(["isolated", "locked", "proven", "repaired", "restored"]);
    expect(lotoScore(o)).toBe(100);
    expect(sanitizeDoc({ ...d, workorder: o }).workorder.loto.steps.proven).toBe(t(3));
  });
  it("repairing live and Ω on a live circuit are flagged; skipped steps cost", () => {
    const d = workOrderDoc(wo, byId, t(0));
    let o = flagLoto(d.workorder, "Measured Ω on a live circuit");
    o = flagLoto(o, "Measured Ω on a live circuit");             // once only
    const r = reportFault(d.sim.faults, o, { kind: "open", wire: d.sim.faults[0].wire }, t(1), false);
    o = lotoUpdate(r.workorder, { isolated: false, locked: false, proven: false }, t(2));
    expect(o.loto.flags).toHaveLength(2);
    expect(lotoScore(o)).toBe(100 - 50 - 30);
  });
});
