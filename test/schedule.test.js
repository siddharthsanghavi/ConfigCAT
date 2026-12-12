import { describe, it, expect } from "vitest";
import { cableSchedule, scheduleCsv } from "../src/model/schedule.js";
import { heroDoc } from "./hero.js";

describe("cable schedule", () => {
  const { doc, pos } = heroDoc();
  const rows = cableSchedule(doc.wires, pos);
  it("one row per cable, tagged in order, ends by device and point label", () => {
    expect(rows).toHaveLength(doc.wires.length);
    expect(rows[0]).toMatchObject({ tag: "W1", from: { dev: "SOURCE-DC24", pt: "+" }, to: { dev: "EK1100", pt: "24V" } });
  });
  it("network cables are marked as such", () => {
    expect(rows.filter((r) => r.network)).toHaveLength(5);
  });
  it("CSV quotes fields that need it", () => {
    const csv = scheduleCsv([{ ...rows[0], label: 'feed, "main"' }]).split("\n");
    expect(csv[0]).toBe("Tag,From device,From id,From point,To device,To id,To point,Cable,Kind,Label");
    expect(csv[1].endsWith(',"feed, ""main"""')).toBe(true);
  });
});
