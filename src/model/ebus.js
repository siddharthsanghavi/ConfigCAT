/* Where the E-bus runs: one rule set for validation, the topology view and
 * the simulator.
 *
 * The E-bus is a physical contact chain along the rail. A segment starts at
 * a coupler or embedded PC and ends at
 *   - an end cover (EL9011 / EL9012), which belongs to the segment,
 *   - a gap on the rail (the contacts no longer touch),
 *   - a rail PSU (no E-bus contacts), or
 *   - the next coupler / embedded PC (its left side has no E-bus contacts).
 * Devices with no coupler ahead of them form a segment with head = null:
 * they sit on the rail but are not on the network. CX2500 modules sit on the
 * CPU's system bus, left of it, and are skipped.
 *
 * Each segment: { ri, head, headD, items: [uid], startAfter, endBy }
 *   startAfter / endBy: "rail" | "endcap" | "gap" | "psu" | "coupler"
 *   endUid: the device that ended it (end cover, PSU or next coupler). */

export function ebusLayout(rails, byId) {
  const segs = [], psus = [];
  rails.forEach((rail, ri) => {
    let cur = null, after = "rail";
    const close = (why, uid = null) => {
      if (cur) { cur.endBy = why; cur.endUid = uid; segs.push(cur); after = why; }
      cur = null;
    };
    for (const inst of rail.items) {
      const d = byId[inst.catId]; if (!d) continue;
      if (inst.gap > 0) { if (cur) close("gap"); else after = "gap"; }
      if (d.psu) {
        if (cur) close("psu", inst.uid); else after = "psu";
        psus.push({ ri, uid: inst.uid, d });
        continue;
      }
      if (d.cxk === "mod") continue;
      if (d.coupler || d.cx) {
        if (cur) close("coupler", inst.uid);
        cur = { ri, head: inst.uid, headD: d, items: [], startAfter: after };
      }
      if (!cur) cur = { ri, head: null, headD: null, items: [], startAfter: after };
      cur.items.push(inst.uid);
      if (d.endcap) close("endcap", inst.uid);
    }
    if (cur) close("rail");
  });
  return { segs, psus };
}

export const ebusSegments = (rails, byId) => ebusLayout(rails, byId).segs;

/* E-bus current budget per segment, in rail order: couplers, embedded PCs
 * and EL9410-type supplies add (ebus > 0), terminals draw (ebus < 0).
 * overAt: the first device where the running draw exceeds what is supplied
 * so far (an EL9410 placed after that point does not help it). */
export function ebusBudget(rails, byId) {
  const inst = {};
  rails.forEach((r) => r.items.forEach((x) => { inst[x.uid] = x; }));
  return ebusSegments(rails, byId).map((sg) => {
    let supply = 0, consume = 0, overAt = null;
    for (const uid of sg.items) {
      const d = byId[inst[uid].catId];
      if (d.ebus > 0) supply += d.ebus; else consume += -(d.ebus || 0);
      if (!overAt && sg.head && consume > supply && supply > 0) overAt = uid;
    }
    return { ri: sg.ri, head: sg.head, supply, consume, overAt };
  });
}
