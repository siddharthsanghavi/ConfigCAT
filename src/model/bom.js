/* Bill of materials: one row per resolved part number (variant-aware),
 * plus one row per cable type. Used by the BOM panel and the Excel export. */

import { wireById } from "./wires.js";

// resolved part number: swap the trailing -NNNN variant suffix (or append)
export const resolveId = (d, inst) => {
  const v = inst?.variant;
  if (!d) return "?";
  if (!v) return d.id;
  return /-\d{4}$/.test(d.id) ? d.id.replace(/-\d{4}$/, `-${v}`) : `${d.id}-${v}`;
};

// brandName(d) / catLabel(d) come from the UI tables (BRANDS, FN)
export function bomRows(doc, byId, brandName = (d) => d.brand || "", catLabel = (d) => d.fn) {
  const m = {};
  const add = (d, inst) => {
    if (!d) return;
    const id = resolveId(d, inst);
    (m[id] ||= { qty: 0, id, brand: brandName(d) || "", name: d.name, cat: catLabel(d) || d.fn, d }).qty++;
  };
  doc.rails.forEach((r) => r.items.forEach((it) => add(byId[it.catId], it)));
  (doc.free || []).forEach((f) => add(byId[f.catId], f));
  return Object.values(m).sort((a, b) => a.brand.localeCompare(b.brand) || a.id.localeCompare(b.id));
}

export function cableRows(wires) {
  const wc = {};
  wires.forEach((w) => { if (wireById[w.type]) wc[w.type] = (wc[w.type] || 0) + 1; });
  return Object.entries(wc).map(([t, n]) => ({ qty: n, type: t, name: wireById[t].name }));
}

export function bomText(doc, byId, brandName, catLabel) {
  return [
    ...bomRows(doc, byId, brandName, catLabel).map((r) => `${r.qty}×  ${r.id}  ${r.brand} · ${r.name}`),
    ...cableRows(doc.wires || []).map((c) => `${c.qty}×  wire — ${c.name}`),
  ].join("\n");
}
