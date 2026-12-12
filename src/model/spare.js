/* Spare-capacity report: per I/O terminal, how many channels of each kind
 * have a field wire on them and how many are free. A channel counts as used
 * when any of its clamps carries a wire. pos: uid → { d, geom }. */

import { railPointRole, ioChannels } from "../sim/station.js";

const KINDS = ["di", "do", "ai", "ao"];

export function spareCapacity(rails, wires, pos) {
  const wired = new Set();
  for (const w of wires) { wired.add(`${w.a.uid}:${w.a.pt}`); wired.add(`${w.b.uid}:${w.b.pt}`); }
  const rows = [];
  const total = Object.fromEntries(KINDS.map((k) => [k, { used: 0, free: 0 }]));
  rails.forEach((rail, ri) => rail.items.forEach((x) => {
    const t = pos[x.uid]; if (!t) return;
    const chans = ioChannels(t.d).filter((c) => KINDS.includes(c.r));
    if (!chans.length) return;
    const used = new Set();
    t.geom.pts.forEach((p, i) => {
      if (!wired.has(`${x.uid}:${i}`)) return;
      const r = railPointRole(t.d, p.label);
      if (r && KINDS.includes(r.r)) used.add(`${r.r}:${r.ch}`);
    });
    const by = {};
    for (const c of chans) {
      const k = (by[c.r] ||= { used: 0, free: 0 });
      if (used.has(`${c.r}:${c.ch}`)) { k.used++; total[c.r].used++; } else { k.free++; total[c.r].free++; }
    }
    rows.push({ uid: x.uid, id: t.d.id, ri, by });
  }));
  return { rows, total };
}

export function spareText(rep) {
  const L = { di: "DI", do: "DO", ai: "AI", ao: "AO" };
  const cell = (k) => (k ? `${k.free}/${k.used + k.free}` : "-");
  const lines = ["Spare capacity (free / total channels)", "", "Rail  Terminal         DI      DO      AI      AO"];
  for (const r of rep.rows) lines.push(`${String(r.ri + 1).padEnd(6)}${r.id.padEnd(17)}${KINDS.map((k) => cell(r.by[k]).padEnd(8)).join("")}`.trimEnd());
  lines.push("", "Total " + KINDS.filter((k) => rep.total[k].used + rep.total[k].free).map((k) => `${L[k]} ${rep.total[k].free} free of ${rep.total[k].used + rep.total[k].free}`).join(" · "));
  return lines.join("\n");
}
