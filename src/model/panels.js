/* Panels of a system: each has a name, an enclosure, the rails mounted in
 * it and the operators on its door. Stored as doc.panels:
 *   [{ id, name, encl?, rails: [railId], door: { uid: {x,y} }, off: [uid] }]
 * - A rail in no panel's list belongs to the first panel.
 * - An operator is on a panel's door when its uid is a key of that panel's
 *   `door`; one in no door and in no `off` list goes on the first panel's
 *   door; one in an `off` list is a field device.
 * The v0.2 single doc.panel { encl, door, off } becomes the first panel. */

export const DOOR_KINDS = new Set(["btn", "estop", "disconnect"]);
/* Metric cable-gland threads (EN 62444); the size is picked per gland,
 * stored in a panel's `glands` ({ gland key: "M20" }), M20 when unset. */
export const GLAND_SIZES = ["M12", "M16", "M20", "M25", "M32", "M40"];
/* Cabinet devices that mount on the plate: supplies, relays, contactors,
 * breakers, fuse boxes, busbars, drives, switches, IPCs, converters. Kept in
 * a panel's `plate` ({ uid: {x,y} } in enclosure mm) like operators on its
 * door; one in no plate and in no `off` list goes on the first panel. */
export const PLATE_KINDS = new Set(["source", "supplybox", "relay", "contactor", "breaker", "overload", "fusebox", "busbar", "drive", "switch8", "ipc", "conv"]);

export function panelsOf(doc) {
  let ps = Array.isArray(doc.panels) && doc.panels.length ? doc.panels
    : [{ id: "p1", name: "CP-1", ...(doc.panel || {}), rails: [] }];
  ps = ps.map((p) => ({ door: {}, plate: {}, off: [], rails: [], ...p }));
  const claimed = new Set(ps.flatMap((p) => p.rails));
  const railIds = (doc.rails || []).map((r) => r.id);
  const loose = railIds.filter((id) => !claimed.has(id));
  if (loose.length) ps = ps.map((p, i) => (i ? p : { ...p, rails: [...p.rails, ...loose] }));
  // keep rail order as on the canvas
  ps = ps.map((p) => ({ ...p, rails: railIds.filter((id) => p.rails.includes(id)) }));
  return ps;
}

/* Which panel's door each operator is on (uid → panel id), or null for a
 * field device. */
export function doorAssign(ps, ops, key = "door") {
  const out = {};
  for (const uid of ops) {
    const p = ps.find((q) => q[key] && uid in q[key]);
    if (p) out[uid] = p.id;
    else if (ps.some((q) => (q.off || []).includes(uid))) out[uid] = null;
    else out[uid] = ps[0]?.id ?? null;
  }
  return out;
}

/* Rail item uid → id of the panel its rail is in. */
export function railPanelOf(doc, ps) {
  const byRail = {};
  ps.forEach((p) => p.rails.forEach((r) => { byRail[r] = p.id; }));
  const out = {};
  (doc.rails || []).forEach((r) => r.items.forEach((x) => { out[x.uid] = byRail[r.id]; }));
  return out;
}

/* Move an operator onto panel `pid`'s door (null: make it a field device). */
export function setDoorOf(ps, uid, pid, at = null, key = "door") {
  return ps.map((p) => {
    const door = { ...(p[key] || {}) }, off = (p.off || []).filter((u) => u !== uid);
    const had = door[uid]; delete door[uid];
    if (p.id === pid) door[uid] = at || had || null;
    if (pid === null && p === ps[0]) off.push(uid);
    return { ...p, [key]: door, off };
  });
}
export const plateAssign = (ps, uids) => doorAssign(ps, uids, "plate");
export const setPlateOf = (ps, uid, pid, at = null) => setDoorOf(ps, uid, pid, at, "plate");

export function nextPanel(ps) {
  let n = ps.length + 1;
  while (ps.some((p) => p.name === `CP-${n}`)) n++;
  return { id: `p${Date.now().toString(36)}`, name: `CP-${n}`, rails: [], door: {}, plate: {}, off: [] };
}

/* Field cable glands of each panel: one per field device cabled to it, one
 * per other panel it is cabled to. Returns { panelId: [{ key, label, size }] }
 * where key is the device uid or "panel:<name>" and size comes from the
 * panel's `glands` map (M20 when unset). Operators on a door and devices on
 * a plate are inside a panel, so they need no gland. */
export function panelGlands(doc, byId) {
  const ps = panelsOf(doc);
  const free = doc.free || [];
  const freeById = Object.fromEntries(free.map((f) => [f.uid, f]));
  const kindOf = (uid) => byId[freeById[uid]?.catId]?.kind;
  const doorOf = doorAssign(ps, free.filter((f) => DOOR_KINDS.has(kindOf(f.uid))).map((f) => f.uid));
  const plateOf = plateAssign(ps, free.filter((f) => PLATE_KINDS.has(kindOf(f.uid))).map((f) => f.uid));
  const railOf = railPanelOf(doc, ps);
  const inside = (uid) => doorOf[uid] || plateOf[uid];
  const nameById = Object.fromEntries(ps.map((p) => [p.id, p.name]));
  const out = {};
  for (const p of ps) {
    const m = new Map();
    const mine = (uid) => plateOf[uid] === p.id;
    const toward = (f) => {
      if (!f) return;
      const other = railOf[f.uid] && railOf[f.uid] !== p.id ? nameById[railOf[f.uid]] : null;
      if (other) m.set("panel:" + other, `→ ${other}`);
      else if (freeById[f.uid] && !inside(f.uid)) m.set(f.uid, byId[freeById[f.uid].catId]?.id || f.uid);
    };
    for (const w of doc.wires || []) {
      const ends = [w.a, w.b].filter(Boolean);
      const railEnds = ends.filter((e) => railOf[e.uid] === p.id);
      if (!railEnds.length && ends.some((e) => mine(e.uid))) toward(ends.find((e) => !mine(e.uid)));
      if (railEnds.length === 1) toward(ends.find((e) => railOf[e.uid] !== p.id));
    }
    out[p.id] = [...m].map(([key, label]) => ({ key, label, size: p.glands?.[key] || "M20" }));
  }
  return out;
}
