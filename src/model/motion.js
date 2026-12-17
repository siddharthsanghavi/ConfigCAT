/* Motion: which parts turn.
 * A motor or linear axis follows the drive it is wired to, through its motor
 * cable, its U / V / W leads or its stepper windings. The drive is a free-standing one (AX5103, AKD,
 * CMMT…), a drive terminal (EL70xx stepper, EL72xx servo, EL73xx DC, EL74xx
 * BLDC and their ED / ELM / EM versions) or an EtherCAT Box with a motor
 * output. Design mode and Simulate share the wiring and differ only in which
 * drives run. */
const DRIVE_TERMINAL = /^(EL|ED|EJ|EM|ELM)7[0-4]\d\d/;
const NET_PORTS = new Set(["rj45", "m8net", "m8p", "m12net", "b23", "b17", "axb"]);
const MOTOR_POINTS = new Set(["U", "V", "W", "A1", "A2", "B1", "B2"]); // phases, stepper windings

export const isDriveTerminal = (d) => !!d && !d.free && DRIVE_TERMINAL.test(d.id);
export const isMotor = (d) => d?.kind === "motor" || d?.kind === "linaxis";
/* motor outputs a part has: 0 for a supply module such as the AX8620 */
export const axesOf = (d) => (!d ? 0 : d.kind === "drive" || isDriveTerminal(d) || (d.kind === "epbox" && d.motion) ? d.ch || 0 : 0);

// the second axis of a drive has its leads on X23
const isMotorPoint = (p) => !!p && (p.port === "oct" || MOTOR_POINTS.has(p.label.replace(/^X23 /, "")));

/* motor uid -> uids of the drives wired to it */
export function motorDrives(wires, pos) {
  const out = new Map();
  for (const w of wires || []) {
    for (const [m, dr] of [[w.a, w.b], [w.b, w.a]]) {
      const M = pos[m.uid], D = pos[dr.uid];
      if (!isMotor(M?.d) || !axesOf(D?.d)) continue;
      if (!isMotorPoint(M.geom.pts[m.pt])) continue;
      // a free drive or box has other sockets too; on a terminal every clamp
      // that a motor lead can reach is a motor clamp
      if (D.d.free && !isMotorPoint(D.geom.pts[dr.pt])) continue;
      if (!out.has(m.uid)) out.set(m.uid, new Set());
      out.get(m.uid).add(dr.uid);
    }
  }
  return out;
}

/* the motors that turn, given which drives run */
export function turningMotors(wires, pos, runs) {
  const out = new Set();
  for (const [m, drives] of motorDrives(wires, pos)) if ([...drives].some(runs)) out.add(m);
  return out;
}

/* Design mode: a drive counts as running once its network is cabled (its
 * supply is assumed to come from outside the drawing when it is not drawn, as
 * in Simulate); a drive terminal once its station has a coupler. */
export function movingParts({ wires, pos, powered }) {
  const cabled = new Set();
  for (const w of wires || []) for (const e of [w.a, w.b]) if (NET_PORTS.has(pos[e.uid]?.geom.pts[e.pt]?.port)) cabled.add(e.uid);
  const runs = (uid) => {
    const d = pos[uid]?.d;
    return !!axesOf(d) && (d.free ? cabled.has(uid) : !!powered?.has(uid));
  };
  const out = turningMotors(wires, pos, runs);
  for (const uid in pos) if (pos[uid]?.d?.free && runs(uid)) out.add(uid);
  return out;
}
