/* Live 24 V load currents, summed per supply.
 *
 * The catalog has no per-load current data, so each load type gets a
 * TYPICAL value (not from a datasheet) and the UI shows the totals as
 * estimates (≈). A load's current is booked to the supply that sources its
 * + side: directly, or through the digital output / Up feed that drives it.
 */

export const TYPICAL_A = {
  lamp: 0.05,      // LED pilot light / illuminated button
  stack: 0.05,     // one LED stack-light segment
  coil: 0.1,       // solenoid valve coil, ~2.5 W
  relay: 0.03,     // relay / contactor coil (small interface relay)
  valvebank: 0.05, // one valve-terminal output
  other: 0.05,
};

const kindOf = (cir, l) => (l.key === "lamp" ? "lamp" : l.key === "coil" ? "coil" : cir.kindOf?.[l.uid] || "other");

/** { perSupply: { uid → amps }, loads: [{ uid, key, amps, supply }], unknown: amps not traced to a supply } */
export function loadCurrents(cir, sol) {
  const perSupply = {}, loads = [];
  let unknown = 0;
  const doByKey = {};
  for (const o of cir.railDo) doByKey[o.key] = o;
  // trace a node back to the supply that feeds it (≤ 4 hops: output → Up → supply)
  const supplyOf = (node, depth = 0) => {
    for (const s of sol.srcOf(node)) {
      if (s.supply) return s.supply;
      if (s.out && depth < 4) {
        const o = doByKey[s.out];
        const up = o?.sup ? o.sup[0] : o && o.group != null ? `pc24:${o.group}` : null;
        const r = up && supplyOf(up, depth + 1);
        if (r) return r;
      }
    }
    return null;
  };
  const book = (uid, key, a, amps) => {
    const sup = supplyOf(a);
    loads.push({ uid, key, amps, supply: sup });
    if (sup) perSupply[sup] = (perSupply[sup] || 0) + amps; else unknown += amps;
  };
  for (const l of cir.loads) {
    if (l.internal || !sol.on(l.a, l.b)) continue;
    book(l.uid, l.key, l.a, TYPICAL_A[kindOf(cir, l)] ?? TYPICAL_A.other);
  }
  for (const c of cir.coils) if (sol.on(c.a, c.b)) book(c.uid, "coil", c.a, TYPICAL_A.relay);
  return { perSupply, loads, unknown };
}
