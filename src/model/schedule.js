/* Cable schedule (from-to list), one row per cable, W1… in drawing order.
 * pos: uid → { d, geom } as the canvas layout keeps it. */

import { wireById } from "./wires.js";

export function cableSchedule(wires, pos) {
  const end = (e) => {
    const t = pos[e.uid];
    return { dev: t?.d.id ?? "?", uid: e.uid, pt: t?.geom.pts[e.pt]?.label ?? String(e.pt + 1) };
  };
  return wires.map((w, i) => {
    const a = end(w.a), b = end(w.b), t = wireById[w.type];
    return { tag: `W${i + 1}`, from: a, to: b, cable: t?.name ?? w.type, network: !!t?.net, label: w.label || "" };
  });
}

const q = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

export function scheduleCsv(rows) {
  const head = ["Tag", "From device", "From id", "From point", "To device", "To id", "To point", "Cable", "Kind", "Label"];
  return [head.join(","), ...rows.map((r) => [r.tag, r.from.dev, r.from.uid, r.from.pt, r.to.dev, r.to.uid, r.to.pt, r.cable, r.network ? "network" : "field wire", r.label].map(q).join(","))].join("\n");
}
