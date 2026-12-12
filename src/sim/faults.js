/* Fault injection: what a trainee has to find with the meter.
 *
 * Faults live in doc.sim.faults (see src/model/doc.js) and are applied on
 * top of the clean design, so removing a fault restores it exactly.
 *
 * Wire faults  { kind, wire }:
 *   open     the conductor is broken: its two ends are no longer joined
 *   hiR      high-resistance joint. Quasi-static model: under load the drop
 *            leaves well under the 19 V a load needs, so it acts as open
 *   short0   the conductor touches 0 V
 *   shortPE  the conductor touches PE. In a PELV 24 V system 0 V is bonded to
 *            PE, so this behaves as a short to 0 V
 *   swap     { wire, wire2 }: the far ends of two wires are swapped
 * Device faults { kind, uid }:
 *   stuckOn / stuckOff  a sensor's output is stuck whatever it sees
 *   blown    a PSU's fuse is blown / its breaker has tripped: no output
 *   noUp     a coupler or feed terminal's Up (power-contact) feed is missing
 */

export const WIRE_FAULTS = {
  open: "Open wire",
  hiR: "High-resistance joint",
  short0: "Short to 0 V",
  shortPE: "Short to PE",
};
export const DEVICE_FAULTS = {
  stuckOn: "Sensor stuck on",
  stuckOff: "Sensor stuck off",
  blown: "Blown fuse / tripped breaker",
  noUp: "Missing Up feed",
};

// the design as wired, with swapped wires applied (before the circuit is built)
export function faultedDoc(doc, faults = []) {
  const swaps = faults.filter((f) => f.kind === "swap" && f.wire && f.wire2);
  if (!swaps.length) return doc;
  const wires = doc.wires.map((w) => ({ ...w }));
  const at = (id) => wires.find((w) => w.id === id);
  for (const f of swaps) {
    const a = at(f.wire), b = at(f.wire2);
    if (a && b) [a.b, b.b] = [b.b, a.b];
  }
  return { ...doc, wires };
}

// the built circuit with every other fault applied
export function applyFaults(cir, faults = []) {
  if (!faults.length) return cir;
  const broken = new Set(faults.filter((f) => f.kind === "open" || f.kind === "hiR").map((f) => f.wire));
  const shorted = new Set(faults.filter((f) => f.kind === "short0" || f.kind === "shortPE").map((f) => f.wire));
  const dev = (k) => new Set(faults.filter((f) => f.kind === k).map((f) => f.uid));
  const stuckOn = dev("stuckOn"), stuckOff = dev("stuckOff"), blown = dev("blown"), noUp = dev("noUp");

  const fixed = cir.fixed.filter((f) => !(f.uid && blown.has(f.uid)));
  for (const [a, , id] of cir.links) if (shorted.has(id)) fixed.push({ node: a, v: "gnd", fault: true });
  const links = cir.links.filter(([a, b, id]) => {
    if (id && broken.has(id)) return false;
    // a missing Up feed: the device's + / − no longer reach the power contacts
    const owner = a.split(":")[0];
    if (noUp.has(owner) && /^pc(24|0):/.test(b)) return false;
    return true;
  });
  return {
    ...cir,
    links,
    fixed,
    sensors: cir.sensors.map((s) => (stuckOn.has(s.uid) ? { ...s, stuck: "on" } : stuckOff.has(s.uid) ? { ...s, stuck: "off" } : s)),
    supplies: cir.supplies.map((s) => (blown.has(s.uid) ? { ...s, blown: true } : s)),
  };
}
