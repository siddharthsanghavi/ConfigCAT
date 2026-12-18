import { describe, it, expect } from "vitest";
import { CATALOG, GROUPS } from "../src/catalog";
import { blurb, specs, provenance, searchParts, CATEGORY_INTRO } from "../src/model/catalogue.js";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));
const ids = CATALOG.map((d) => d.id);
const find = (q) => searchParts(ids, byId, q, (d) => d.brand);

describe("catalogue texts", () => {
  it("every part has a description, clean specs and a source note", () => {
    for (const d of CATALOG) {
      expect(blurb(d).length, d.id).toBeGreaterThan(5);
      expect(`${blurb(d)} ${specs(d).flat().join(" ")} ${provenance(d).join(" ")}`, d.id).not.toMatch(/undefined|null|NaN|(?<!\.)\.\.(?!\.)/);
      expect(provenance(d).length, d.id).toBeGreaterThan(0);
    }
  });
  it("every listed part exists, and only once under a heading", () => {
    const listed = GROUPS.flatMap((g) => g.ids);
    expect(listed.filter((id) => !byId[id])).toEqual([]);
    for (const g of GROUPS) expect(g.ids.length, g.key).toBe(new Set(g.ids).size);
  });
  it("directory listings do not pass for checked parts", () => {
    for (const d of CATALOG.filter((x) => x.etg)) expect(provenance(d)[0]).toMatch(/generic stand-in/);
  });
  it("the Beckhoff box groups have an introduction", () => {
    for (const g of GROUPS.filter((x) => /^box/.test(x.key))) expect(CATEGORY_INTRO[g.key]).toBeTruthy();
  });
});

describe("catalogue search", () => {
  it("puts part numbers that start with the text first", () => {
    expect(find("EL3174")[0]).toBe("EL3174");
    expect(find("ep1008").slice(0, 3).every((id) => id.startsWith("EP1008"))).toBe(true);
  });
  it("needs every word, in any order", () => {
    const hits = find("io-link box");
    expect(hits).toContain("EP6224-0002");
    expect(hits).not.toContain("EL6224");
    expect(find("zzz nothing")).toEqual([]);
  });
});
