import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog";
import { wireById } from "../src/model/wires.js";
import { buildStation } from "../src/sim/station.js";
import { buildCircuit } from "../src/sim/electrical.js";
import { checkoutRows, checkoutSummary, checkoutCsv, sanitizeCheckout } from "../src/model/checkout.js";
import { sanitizeDoc } from "../src/model/doc.js";
import { heroDoc } from "./hero.js";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));

describe("I/O checkout sheet", () => {
  const { doc, pos } = heroDoc();
  const st = buildStation(doc, byId, pos, wireById);
  const cir = buildCircuit(doc, byId, pos, wireById, st);
  const rows = checkoutRows(st, cir, pos);

  it("one row per mapped channel, in process-image order", () => {
    expect(rows.length).toBe(st.chans.filter((c) => c.address).length);
    expect(rows.every((r) => r.address && r.tag)).toBe(true);
  });
  it("names the field device wired to a channel", () => {
    const eye = rows.find((r) => r.field.some((f) => f.startsWith("BANNER-QS18")));
    expect(eye?.kind).toBe("DI");
    const lamp = rows.filter((r) => r.field.some((f) => f.startsWith("BANNER-TL50")));
    expect(lamp.map((r) => r.kind)).toEqual(["DO", "DO", "DO"]);
  });
  it("summary and CSV", () => {
    const res = { [rows[0].key]: { res: "pass" }, [rows[1].key]: { res: "fail", note: 'no "24 V"' } };
    expect(checkoutSummary(rows, res)).toEqual({ total: rows.length, pass: 1, fail: 1, open: rows.length - 2 });
    const csv = checkoutCsv(rows, res, "Cell");
    expect(csv.split("\n")[1]).toMatch(/^Address,Tag/);
    expect(csv).toContain('"no ""24 V"""');
  });
  it("sanitizes saved results and keeps them through a load", () => {
    expect(sanitizeCheckout({ "u3:1": { res: "pass", at: "2026-12-12" }, bad: { res: "pass" }, "u3:2": { res: "maybe" } }))
      .toEqual({ "u3:1": { res: "pass", at: "2026-12-12" } });
    const d = sanitizeDoc({ ...doc, checkout: { [rows[0].key]: { res: "fail", note: "x" } } });
    expect(d.checkout[rows[0].key]).toEqual({ res: "fail", note: "x" });
  });
});
