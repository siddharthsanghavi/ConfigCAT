/* What the catalogue page says about a part. Everything comes from the
 * catalog entry: no figure is added here that the entry does not hold. */
import { EP_SPEC, isEpSpec } from "./epbox.js";
import { isAm } from "./motors.js";
import { axInferred, isAx } from "./drives.js";
import { gearOf, isGear } from "./switchgear.js";

const IO = { di: "digital input", do: "digital output", ai: "analog input", ao: "analog output" };

/* one line above a Beckhoff category */
export const CATEGORY_INTRO = {
  cplr: "They join a row of terminals to the EtherCAT cable, or extend and branch the line.",
  epc: "Controllers that sit on the DIN rail and run TwinCAT beside the terminals.",
  pc: "Cabinet PCs that run TwinCAT and master the EtherCAT line over Ethernet.",
  pnl: "Displays and panel PCs for the operator.",
  di: "Terminals that read switches, buttons and sensors.",
  do: "Terminals that switch valves, lamps and contactors.",
  ai: "Terminals that measure voltage, current, temperature and more.",
  ao: "Terminals that set a voltage or a current.",
  ed: "EtherCAT Terminals with push-in connections.",
  pos: "Terminals that read encoders and count pulses.",
  mot: "Terminals that drive stepper, servo and DC motors.",
  com: "Serial, IO-Link and fieldbus interfaces in terminal form.",
  saf: "Safe inputs, outputs and logic over EtherCAT (FSoE).",
  elx: "Terminals for intrinsically safe field circuits.",
  elm: "Measurement and servo terminals in metal housings.",
  sys: "Feeds, separation, distribution and end covers.",
  klbus: "The older Bus Terminal system on the K-bus.",
  drv1: "Economy servo drives for one or two axes, supplied straight from the mains.",
  drv5: "Compact servo drives for one or two axes, up to 170 A.",
  drv8: "Supply, axis and option modules that plug together in a row over the AX bridge.",
  boxd: "IP67 boxes that read and switch right at the machine, without a cabinet.",
  boxa: "IP67 boxes that measure and set analog values at the machine.",
  boxc: "IP67 boxes for encoders, serial devices and IO-Link.",
  boxm: "IP67 boxes that drive stepper, DC, servo and roller motors.",
  boxs: "Safe I/O, junctions, power distribution and special functions.",
  boxp: "EtherCAT and both supplies in one four-wire cable.",
  boxr: "Boxes in a die-cast zinc housing for rough places.",
  boxq: "Stainless steel boxes for washdown, and boxes for intrinsically safe circuits.",
  drv: "Servo drives for the cabinet.",
  mtr: "AM8000 and AM8100 servomotors, seen from the side.",
  pwr: "Power supplies and distribution.",
  net: "Switches, junctions and media converters.",
};

/* the short text of a card */
export function blurb(d) {
  if (d.etg) {
    const type = (d.desc || "").split(". ")[0].replace(/\.$/, "");
    return `${type}.${d.family ? " A product family: pick the exact model from the maker." : ""}`;
  }
  if (d.desc) {
    const t = d.desc.replace(/^beckhoff\.com: /, "").replace(/\.{2,}$/, "…").replace(/([^.])\.\.(?!\.)/g, "$1."), u = t[0].toUpperCase() + t.slice(1);
    return /[.!?)…]$/.test(u) ? u : `${u}.`;
  }
  if (IO[d.io]) return `${d.ch} ${IO[d.io]}${d.ch === 1 ? "" : "s"} in a ${d.w} mm terminal.`;
  return `${d.name}.`;
}

/* [label, value] rows, the most telling first */
export function specs(d) {
  const out = [], put = (k, v) => out.push([k, v]);
  if (IO[d.io] && d.ch) put("Channels", `${d.ch} ${d.ioLabel === "IO" ? "DI/DO" : d.io.toUpperCase()}`);
  else if (d.iolMaster && d.ch) put("IO-Link ports", `${d.ch} IO-Link port${d.ch === 1 ? "" : "s"}`);
  else if (d.motion && d.ch) put("Axes", `${d.ch} ax${d.ch === 1 ? "is" : "es"}`);
  if (d.axA) put("Rated current", `${d.ch > 1 ? `${d.ch} × ` : ""}${d.axA} A${d.ch ? "" : " DC"}${d.axPeak ? `, peak ${d.axPeak} A` : ""}`);
  if (d.axV) put("Supply", d.axV);
  if (d.axMm) put("Size", `${d.axMm.join(" × ")} mm (W × H × D)`);
  if (d.epMm) put("Housing", `${d.epMm[0]} × ${d.epMm[1]} mm`);
  else if (!d.free && d.w) put("Width", `${d.w} mm`);
  if (d.psu && d.psuV) put("Output", `${d.psuV} V DC, ${d.psuA} A`);
  if (d.ebus) put("E-bus current", d.ebus > 0 ? `supplies ${d.ebus} mA` : `draws ${-d.ebus} mA`);
  if (isGear(d)) {
    const g = gearOf(d);
    put("Size", `${g.mm.join(" × ")} mm (W × H × D)`);
    g.rows.forEach(([k, v]) => put(k, v));
    d.variants.forEach((v) => put(v.pn, v.d));
  }
  if (d.etg) put("Device type", d.etg);
  if (d.twinsafe || d.safety) put("Safety", d.tsLogic ? "TwinSAFE, with logic" : "Safety part");
  return out;
}

/* how far the picture and the data can be trusted */
export function provenance(d) {
  if (d.etg) return ["Entry from the EtherCAT Technology Group product guide. The picture and connections are a generic stand-in, not the maker's drawing."];
  if (isEpSpec(d)) return ["Front drawn to scale from Beckhoff's pages.", ...(EP_SPEC[d.id].inferred || []).map((t) => `Not confirmed: ${t}.`)];
  if (isAx(d)) return ["Front drawn to scale from Beckhoff's pages, with the underside and its plugs folded down below it.", ...axInferred(d).map((t) => `Not confirmed: ${t}.`)];
  if (isGear(d)) return [`Front drawn to scale from ${gearOf(d).maker}${gearOf(d).maker.endsWith("s") ? "'" : "'s"} data sheets and product pages.`, ...(gearOf(d).notes || []), ...(gearOf(d).inferred || []).map((t) => `Not confirmed: ${t}.`)];
  if (isAm(d)) return ["Side view drawn to the manual's dimensions; shading and small details are by eye."];
  if (d.brand !== "beckhoff") return ["The picture and the electrical data are approximate. Check the maker's data sheet."];
  if (d.pinout) return ["Connections checked against Beckhoff's documentation."];
  return ["Check connections and ratings against Beckhoff's documentation."];
}

/* every word must be found; a match at the start of the part number comes first */
export function searchParts(ids, byId, q, nameOf) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const first = [], rest = [];
  for (const id of ids) {
    const d = byId[id], text = `${id} ${d.name} ${blurb(d)} ${nameOf(d)} ${d.etg || ""}`.toLowerCase();
    if (!words.every((w) => text.includes(w))) continue;
    (id.toLowerCase().startsWith(words[0] || "") ? first : rest).push(id);
  }
  return [...first, ...rest];
}
