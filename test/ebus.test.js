import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog";
import { ebusLayout } from "../src/model/ebus.js";
import { validateRails } from "../src/validate.js";
import { BROKEN } from "../scripts/shots/scenes.mjs";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));
let n = 0;
const rail = (ids, gaps = {}) => ({ id: `r${++n}`, items: ids.map((catId, i) => ({ uid: `u${n}_${i}`, catId, ...(gaps[i] ? { gap: gaps[i] } : {}) })) });
const ids = (rails, seg) => seg.items.map((uid) => rails.flatMap((r) => r.items).find((x) => x.uid === uid).catId);
const psu = CATALOG.find((d) => d.psu && d.psuV === 24).id;

describe("ebusLayout", () => {
  it("one station, end cover included", () => {
    const rails = [rail(["EK1100", "EL1008", "EL9011"])];
    const { segs } = ebusLayout(rails, byId);
    expect(segs).toHaveLength(1);
    expect(ids(rails, segs[0])).toEqual(["EK1100", "EL1008", "EL9011"]);
    expect(segs[0].endBy).toBe("endcap");
  });
  it("breaks at a gap, a PSU and the next coupler", () => {
    const rails = [rail(["EK1100", "EL1008", "EL1008", psu, "EL2008", "EK1100", "EL9011"], { 2: 1 })];
    const { segs, psus } = ebusLayout(rails, byId);
    expect(segs.map((s) => [s.head ? "head" : "stray", s.startAfter, s.endBy])).toEqual([
      ["head", "rail", "gap"], ["stray", "gap", "psu"], ["stray", "psu", "coupler"], ["head", "coupler", "endcap"],
    ]);
    expect(psus).toHaveLength(1);
  });
  it("skips CX2500 modules", () => {
    const mod = CATALOG.find((d) => d.cxk === "mod");
    if (!mod) return;
    const rails = [rail([mod.id, "CX2020", "EL9011"].filter((x) => byId[x]))];
    const { segs } = ebusLayout(rails, byId);
    expect(segs.flatMap((s) => ids(rails, s))).not.toContain(mod.id);
  });
});

describe("validateRails follows the same segments", () => {
  it("BROKEN scene: three stations, the problems the app shows", () => {
    const issues = validateRails(BROKEN.rails, byId);
    const errs = issues.filter((i) => i.level === "error").map((i) => i.msg);
    const warns = issues.filter((i) => i.level === "warn").map((i) => i.msg);
    expect(errs.some((m) => m.includes("EK1110 extension must be the last device"))).toBe(true);
    expect(errs.some((m) => m.startsWith("E-bus over budget at EL6614"))).toBe(true);
    expect(warns.some((m) => m.includes("terminate the station with an end cover"))).toBe(true);
    expect(errs).toHaveLength(2);
    expect(warns).toHaveLength(1);
  });
  it("agrees with the layout: every BROKEN station is coupler-headed", () => {
    const { segs } = ebusLayout(BROKEN.rails, byId);
    expect(segs.filter((s) => s.head)).toHaveLength(3);
    expect(segs.filter((s) => !s.head)).toHaveLength(0);
  });
  it("terminals after a PSU are off the bus", () => {
    const issues = validateRails([rail(["EK1100", "EL1008", psu, "EL2008", "EL9011"])], byId);
    expect(issues.some((i) => i.level === "error" && i.msg.includes("power supply unit"))).toBe(true);
  });
  it("a coupler right after terminals asks for an end cover, not a mid-group warning", () => {
    const issues = validateRails([rail(["EK1100", "EL1008", "EK1100", "EL1008", "EL9011"])], byId);
    expect(issues.some((i) => i.msg.includes("starts a new station directly after EL1008"))).toBe(true);
    expect(issues.some((i) => i.msg.includes("mid-group"))).toBe(false);
  });
});
