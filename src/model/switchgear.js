/* Switchgear of other makers, drawn to scale: the register of all parts and
 * what the app asks about them. The drawings are in gear-<maker>.js.
 *
 * GEAR[id]: draw() → face, mm [W, H, D], rows for the catalogue page,
 * inferred / notes (shown there too), by: { variant: changes }, trip: the part
 * has a fault contact a click operates, sim: see gearSim().
 *
 * Saved projects point at connection points by index: never reorder the
 * slots, add new ones at the end. */
import { EATON_GEAR } from "./gear-eaton.js";
import { MORE_GEAR } from "./gear-more.js";
import { SCHNEIDER_GEAR } from "./gear-schneider.js";
import { SIEMENS_GEAR } from "./gear-siemens.js";

export const GEAR = { ...SIEMENS_GEAR, ...EATON_GEAR, ...SCHNEIDER_GEAR, ...MORE_GEAR };
export const isGear = (d) => !!d && !!GEAR[d.id];

/* the entry of a part, with what its chosen variant changes */
export function gearOf(d) {
  const g = GEAR[d.id], v = g?.by?.[d.gv];
  return v ? { ...g, ...v } : g;
}

const CACHE = new Map();
export function gearFace(d) {
  const { draw } = gearOf(d);
  if (!CACHE.has(draw)) CACHE.set(draw, draw());
  return CACHE.get(draw);
}
export function gearLayout(d) {
  const F = gearFace(d);
  return { W: F.W, H: F.H, pts: F.pts.map((p) => ({ ...p })) };
}

/* The catalog entry as the placed part `inst` shows it: a variant in another
 * housing has its own size, poles and points. Same object for same input. */
const PARTS = new Map();
export function partOf(d, inst) {
  const v = inst?.variant;
  if (!v || !isGear(d) || !GEAR[d.id].by?.[v]) return d;
  const key = `${d.id}|${v}`;
  if (!PARTS.has(key)) {
    const p = { ...d, gv: v }, F = gearFace(p), { poles } = gearOf(p);
    PARTS.set(key, { ...p, fw: F.W, fh: F.H, ...(poles ? { poles, ch: poles } : null) });
  }
  return PARTS.get(key);
}

/* contacts joined inside the part, whatever its state */
export const gearJoined = (d) => GEAR[d.id]?.joined || (d.kind === "overload" ? [["L1", "T1"], ["L2", "T2"], ["L3", "T3"], ["A2 pin", "A2"], ["14/22 pin", "14/22"]] : []);
/* How a contactor-like part runs, where it differs from a coil on A1 / A2:
 * start and ref: the start input and its 0 V; supply: the terminals of its own
 * supply (ac: mains, else 24 V); own: terminals it feeds itself; coil2: the
 * command of a second contactor; paths: [from, to, "coil" | "coil2"]. */
export const gearSim = (d) => GEAR[d.id]?.sim || {};
/* an output joined to a supply terminal while a breaker is on */
export const gearSignal = (d) => GEAR[d.id]?.signal;
export const canTrip = (d) => !!GEAR[d.id]?.trip;
