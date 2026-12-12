/* Panels of a system: each has a name, an enclosure, the rails mounted in
 * it and the operators on its door. Stored as doc.panels:
 *   [{ id, name, encl?, rails: [railId], door: { uid: {x,y} }, off: [uid] }]
 * - A rail in no panel's list belongs to the first panel.
 * - An operator is on a panel's door when its uid is a key of that panel's
 *   `door`; one in no door and in no `off` list goes on the first panel's
 *   door; one in an `off` list is a field device.
 * The v0.2 single doc.panel { encl, door, off } becomes the first panel. */

export const DOOR_KINDS = new Set(["btn", "estop", "disconnect"]);

export function panelsOf(doc) {
  let ps = Array.isArray(doc.panels) && doc.panels.length ? doc.panels
    : [{ id: "p1", name: "CP-1", ...(doc.panel || {}), rails: [] }];
  ps = ps.map((p) => ({ door: {}, off: [], rails: [], ...p }));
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
export function doorAssign(ps, ops) {
  const out = {};
  for (const uid of ops) {
    const p = ps.find((q) => q.door && uid in q.door);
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
export function setDoorOf(ps, uid, pid, at = null) {
  return ps.map((p) => {
    const door = { ...(p.door || {}) }, off = (p.off || []).filter((u) => u !== uid);
    const had = door[uid]; delete door[uid];
    if (p.id === pid) door[uid] = at || had || null;
    if (pid === null && p === ps[0]) off.push(uid);
    return { ...p, door, off };
  });
}

export function nextPanel(ps) {
  let n = ps.length + 1;
  while (ps.some((p) => p.name === `CP-${n}`)) n++;
  return { id: `p${Date.now().toString(36)}`, name: `CP-${n}`, rails: [], door: {}, off: [] };
}
