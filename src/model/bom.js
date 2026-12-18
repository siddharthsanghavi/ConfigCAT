import { enclosureById } from "./enclosures.js";
import { accById } from "./accessories.js";
import { panelGlands } from "./panels.js";
/* Bill of materials: one row per resolved part number (variant-aware),
 * plus one row per cable type. Used by the BOM panel and the Excel export. */

import { wireById } from "./wires.js";

// resolved part number: swap the trailing -NNNN variant suffix (or append)
export const resolveId = (d, inst) => {
  const v = inst?.variant;
  if (!d) return "?";
  // parts that carry the maker's order number per variant
  // (a variant that is no longer offered keeps its old name)
  if (d.variants?.[0]?.pn) return v ? d.variants.find((x) => x.s === v)?.pn || `${d.id}-${v}` : d.variants[0].pn;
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

/* Enclosures (only panels whose enclosure was chosen) and their Rittal
 * accessories, summed over the panels. */
export function panelRows(doc, byId = null) {
  const ps = Array.isArray(doc.panels) && doc.panels.length ? doc.panels : doc.panel ? [doc.panel] : [];
  const m = {};
  const add = (id, brand, name, n) => { m[id] ||= { qty: 0, id, brand, name }; m[id].qty += n; };
  for (const p of ps) {
    const e = p.encl && enclosureById[p.encl];
    if (e) add(e.id, e.brand.toUpperCase(), `Enclosure ${e.series} ${Math.round(e.W)}×${Math.round(e.H)}×${Math.round(e.D)} mm`, 1);
    if (e?.plate?.id) add(e.plate.id, "SCE", "Subpanel", 1);
    for (const [id, n] of Object.entries(p.acc || {})) if (n > 0 && accById[id]) add(id, "RITTAL", accById[id], n);
  }
  // field cable glands, counted per metric size (the size is a default
  // until it is checked against each cable's outer diameter)
  if (byId) for (const gs of Object.values(panelGlands(doc, byId)))
    for (const g of gs) add(`GLAND-${g.size}`, "—", `Cable gland ${g.size} (check against the cable's outer diameter)`, 1);
  return Object.values(m);
}

export function bomText(doc, byId, brandName, catLabel) {
  return [
    ...bomRows(doc, byId, brandName, catLabel).map((r) => `${r.qty}×  ${r.id}  ${r.brand} · ${r.name}`),
    ...panelRows(doc, byId).map((r) => `${r.qty}×  ${r.id}  ${r.brand} · ${r.name}`),
    ...cableRows(doc.wires || []).map((c) => `${c.qty}×  wire — ${c.name}`),
  ].join("\n");
}
