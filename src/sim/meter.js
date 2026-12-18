/* Multimeter, read against one solved instant of the circuit.
 *
 * Quasi-static: a net is +24 V, 0 V, L (230 V AC to N), N, shorted, or
 * floating. A floating net does not read a clean 0: it reads a few volts of
 * drift (stable per net), so "dead" has to be proven, not assumed.
 *
 * Probes are { uid, pt } points; node(p) = "uid:pt", as in electrical.js.
 */

export const METER_MODES = {
  vdc: "V DC",
  vac: "V AC",
  ohm: "Ω",
  cont: "Continuity",
  ma: "mA DC",
};

// typical resistances of the loads the model knows (24 V, from TYPICAL_A)
const LOAD_OHM = { lamp: 480, stack: 480, coil: 240, relay: 800, valvebank: 480, other: 480 };

const node = (p) => `${p.uid}:${p.pt}`;
// stable pseudo-random drift for a floating net: 0.4 … 3.9 V
const drift = (key) => {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  return 0.4 + (Math.abs(h) % 350) / 100;
};

function potential(sol, n) {
  const lv = sol.level(n);
  if (lv === "p24") return { dc: 24, ac: 0 };
  if (lv === "gnd") return { dc: 0, ac: 0 };
  if (lv === "L") return { dc: 0, ac: 230, mains: true };
  if (lv === "N") return { dc: 0, ac: 0, mains: true };
  if (lv === "short") return { dc: 0, ac: 0, short: true };
  return { float: true, dc: drift(String(sol.find(n))), ac: drift(String(sol.find(n))) / 3 };
}

const isLive = (sol, n) => ["p24", "L", "short"].includes(sol.level(n));

/**
 * readMeter(mode, red, black, { cir, sol, wire }) →
 *   { text, value, unit, warn?, beep?, blown? }
 * For mA, `wire` is the wire the meter is broken into ({ a, b } points);
 * red/black are ignored.
 */
export function readMeter(mode, red, black, { cir, sol, wire, kindOf = cir?.kindOf || {} } = {}) {
  if (mode === "ma") {
    if (!wire) return { text: "pick a wire", value: null, unit: "mA" };
    // the meter sits in series in that wire: the current of the loads it feeds
    const ends = new Set([node(wire.a), node(wire.b)]);
    let amps = 0;
    for (const l of cir.loads) {
      if (l.internal || !sol.on(l.a, l.b)) continue;
      if (ends.has(l.a) || ends.has(l.b)) amps += (24 / (LOAD_OHM[kindOf[l.uid]] || LOAD_OHM[l.key === "coil" ? "coil" : "other"]));
    }
    const ma = amps * 1000;
    return { text: ma.toFixed(1), value: ma, unit: "mA" };
  }
  if (!red || !black) return { text: "—", value: null, unit: mode === "ohm" || mode === "cont" ? "Ω" : "V" };
  const a = node(red), b = node(black);

  if (mode === "vdc" || mode === "vac") {
    const pa = potential(sol, a), pb = potential(sol, b);
    if (mode === "vdc") {
      // AC on a DC range reads near zero; a float drifts
      const v = pa.dc - pb.dc;
      return { text: v.toFixed(2), value: v, unit: "V DC", float: pa.float || pb.float };
    }
    const mainsBetween = (pa.mains || pb.mains) && sol.level(a) !== sol.level(b) && (sol.level(a) === "L" || sol.level(b) === "L");
    const v = mainsBetween ? 230 : Math.abs(pa.ac - pb.ac);
    return { text: v.toFixed(1), value: v, unit: "V AC", float: pa.float || pb.float };
  }

  // Ω / continuity: only meaningful on an isolated circuit
  if (isLive(sol, a) || isLive(sol, b)) {
    const junk = 12 + (drift(a + b) * 37) % 900;
    return { text: junk.toFixed(1), value: junk, unit: "Ω", warn: "Circuit is live: switch off and isolate before measuring resistance." };
  }
  let ohm = Infinity;
  if (sol.find(a) === sol.find(b)) ohm = 0.2;
  else {
    // through exactly one load between the two nets
    for (const l of cir.loads) {
      const ra = sol.find(l.a), rb = sol.find(l.b), x = sol.find(a), y = sol.find(b);
      if ((ra === x && rb === y) || (ra === y && rb === x)) {
        ohm = Math.min(ohm, LOAD_OHM[kindOf[l.uid]] || LOAD_OHM.other);
      }
    }
    for (const c of cir.coils) {
      if (c.mains) continue;
      const ra = sol.find(c.a), rb = sol.find(c.b), x = sol.find(a), y = sol.find(b);
      if ((ra === x && rb === y) || (ra === y && rb === x)) ohm = Math.min(ohm, LOAD_OHM.relay);
    }
  }
  if (mode === "cont") return { text: ohm === Infinity ? "OL" : ohm.toFixed(1), value: ohm, unit: "Ω", beep: ohm < 10 };
  return { text: ohm === Infinity ? "OL" : ohm.toFixed(1), value: ohm, unit: "Ω" };
}

/** mA mode with the probes across two nets that differ: the meter's fuse blows. */
export function meterFuseBlows(mode, red, black, sol) {
  if (mode !== "ma" || !red || !black) return false;
  const la = sol.level(node(red)), lb = sol.level(node(black));
  return (la === "p24" && lb === "gnd") || (la === "gnd" && lb === "p24") || (la === "L" && lb === "N") || (la === "N" && lb === "L");
}

/* Prove dead: live-dead-live. Steps are logged readings tagged by the user:
 * "known" (on a known live source), "test" (on the circuit under test).
 * Proven dead = a known-live reading ≥ 20 V, then a test reading under 1 V
 * with neither probe on a floating net, then another known-live ≥ 20 V. */
export function proveDead(log) {
  const k1 = log.findIndex((s) => s.tag === "known" && Math.abs(s.value) >= 20);
  if (k1 < 0) return { ok: false, step: 1, msg: "Check the meter on a known live source first." };
  const t = log.findIndex((s, i) => i > k1 && s.tag === "test");
  if (t < 0) return { ok: false, step: 2, msg: "Now measure the circuit under test." };
  const ts = log[t];
  if (ts.float) return { ok: false, step: 2, msg: "A probe is on a floating net: that drift is not proof of dead. Measure against a solid reference." };
  if (Math.abs(ts.value) >= 1) return { ok: false, step: 2, msg: `The circuit under test reads ${ts.value.toFixed(1)} V: it is live.` };
  const k2 = log.findIndex((s, i) => i > t && s.tag === "known" && Math.abs(s.value) >= 20);
  if (k2 < 0) return { ok: false, step: 3, msg: "Check the meter on the known live source again." };
  return { ok: true, step: 4, msg: "Proven dead: live, dead, live." };
}
