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
