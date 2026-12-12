import { describe, it, expect } from "vitest";
import { spareCapacity, spareText } from "../src/model/spare.js";
import { heroDoc } from "./hero.js";

describe("spare capacity", () => {
  const { doc, pos } = heroDoc();
  const rep = spareCapacity(doc.rails, doc.wires, pos);
  it("lists every I/O terminal and counts each channel once", () => {
    for (const r of rep.rows) for (const k of Object.values(r.by)) expect(k.used + k.free).toBeGreaterThan(0);
    const el1008 = rep.rows.find((r) => r.id === "EL1008");
    expect(el1008.by.di.used + el1008.by.di.free).toBe(8);
  });
  it("wired channels are counted as used", () => {
    const used = rep.rows.reduce((s, r) => s + Object.values(r.by).reduce((a, k) => a + k.used, 0), 0);
    expect(used).toBeGreaterThan(0);
  });
  it("text report has a header and a total line", () => {
    const t = spareText(rep);
    expect(t).toMatch(/^Spare capacity/);
    expect(t).toMatch(/Total DI \d+ free of \d+/);
  });
});
