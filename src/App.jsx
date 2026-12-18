import { useState, useMemo, useEffect, useRef } from "react";
import { useSim, actuatorKind } from "./sim/useSim.js";
import SimPanel from "./sim/SimPanel.jsx";
import MeterPanel from "./sim/MeterPanel.jsx";
import ScopePanel from "./sim/ScopePanel.jsx";
import { jsPDF } from "jspdf";
import { CATALOG, GROUPS } from "./catalog";
import { ETG_BRANDS } from "./catalog-etg.js";
import { validateStation, classifyPoint } from "./validate";
import { WIRES, wireById } from "./model/wires.js";
import { sanitizeDoc, droppedBy, cleanName, DEF_NAME, DOC_V } from "./model/doc.js";
import { ebusLayout, ebusBudget } from "./model/ebus.js";
import { buildStation, railPointRole, freeSlaveChannels } from "./sim/station.js";
import { buildCircuit } from "./sim/electrical.js";
import { traceSignal } from "./sim/trace.js";
import { checkoutRows, checkoutSummary, checkoutCsv } from "./model/checkout.js";
import { amlModel, amlRows, amlXml } from "./model/aml.js";
import { buildDoc } from "./model/build.js";
import { BENCHES } from "./model/benches.js";
import { WORK_ORDERS, workOrderDoc, reportFault, authorWorkOrder, lotoUpdate, flagLoto } from "./model/workorders.js";
import { proveDead } from "./sim/meter.js";
import { isEpSpec } from "./model/epbox.js";
import { EpBoxFace } from "./EpBoxFace.jsx";
import { isAm } from "./model/motors.js";
import MotorFace from "./MotorFace.jsx";
import DriveFace from "./DriveFace.jsx";
import { isAx } from "./model/drives.js";
import GearFace from "./GearFace.jsx";
import { isGear, partOf } from "./model/switchgear.js";
import { movingParts, axesOf } from "./model/motion.js";
import HmiPanel from "./sim/HmiPanel.jsx";
import MachinePanel from "./sim/MachinePanel.jsx";
import { frameStats, dcDelays } from "@plcsim/ecat/model.js";
import { cableSchedule, scheduleCsv } from "./model/schedule.js";
import { spareCapacity, spareText } from "./model/spare.js";
import PanelView from "./PanelView.jsx";
import CataloguePage, { CATALOGUE_CSS } from "./CataloguePage.jsx";
import { panelsOf, doorAssign, plateAssign, railPanelOf, setDoorOf, setPlateOf, nextPanel, DOOR_KINDS, PLATE_KINDS } from "./model/panels.js";
import { resolveId, bomRows as bomRowsOf, cableRows as cableRowsOf, bomText, panelRows } from "./model/bom.js";
import {
  C24, ED, EKM_PTS, EKM_X3, EL12, FEED12, FEED_GROUPS, FUSED, HD16, PIN_LEDS, PIN_TABS, PX_PER_MM, RAIL_GAP, RAIL_PAD_X, RAIL_TOP, RAIL_Y, TH, TS_MODS, cxLayout, edPointY, feedGroupsFor, fk, freeGeom, plugY, pointGeom, portCount,
  psuLayout, PSU,
} from "./model/geom.js";

/* ------------------------------------------------------------------ *
 * Beckhoff EtherCAT Station Configurator
 * Faces drawn from official Beckhoff product imagery + infosys docs:
 * light-grey housings, recessed rectangular LED window, stacked-square
 * spring clamp units, colored designation tabs (24V/0V/+/−/PE), orange
 * marking labels + side latch, vertical BECKHOFF/type print, EtherCAT
 * logo, ID-switch badge above the rail for EK1101/EK1501.
 * ------------------------------------------------------------------ */

const C = {
  bg: "#EDEFF1", panel: "#FFFFFF", ink: "#1C2126", muted: "#69727C",
  line: "#D9DDE1", brand: "#D71920",
};
const M = {
  // housing (light grey, per product photos)
  hL: "#F5F6F7", h: "#E9EAEC", hR: "#D3D5D8", hEdge: "rgba(0,0,0,0.18)",
  groove: "rgba(0,0,0,0.10)", hi: "rgba(255,255,255,0.75)",
  // safety yellow
  yL: "#F6D34E", y: "#F0C33C", yR: "#D9A926",
  // LED window
  win: "#3B3E42", winFrame: "#F2F3F4", winEdge: "rgba(0,0,0,0.25)",
  ledOn: "#7DE24A", ledOff: "#565B54", ledYel: "#E8D21E",
  // clamp unit
  sq: "#17181A", sqRim: "#43464A", oval: "#101113",
  // tabs
  red: "#D0342C", blue: "#2E6DB4", kh: "#A8A23E", org: "#E8821E", orgDk: "#B85F0E",
  // misc
  txt: "#3A3D40", txtDim: "#7A7E82",
  gold: "#CDA84F", goldDk: "#9C7E33",
  rjBez: "#C9CBCD", rjPort: "#26221D", pin: "#C8A24A",
  yellow: "#F2C21E",
};
const FN = {
  di:   { c: "#F2B705", label: "Digital in" },
  elx:  { c: "#2B8ACB", label: "ELX Ex i" },
  elm:  { c: "#8E959C", label: "ELM metal" },
  do:   { c: "#E8503A", label: "Digital out" },
  ai:   { c: "#25A37A", label: "Analog in" },
  ao:   { c: "#2F80ED", label: "Analog out" },
  mot:  { c: "#8A5CF6", label: "Motion / drive" },
  pos:  { c: "#8A5CF6", label: "Position" },
  com:  { c: "#7A828C", label: "Communication" },
  sys:  { c: "#7A828C", label: "System" },
  cplr: { c: "#373C42", label: "Coupler / junction" },
  epc:  { c: "#2F3A8F", label: "Embedded PC" },
  pc:   { c: "#2F4BD8", label: "Industrial PC" },
  pnl:  { c: "#0FA3A3", label: "Panel / HMI" },
  drv:  { c: "#B02FB8", label: "Servo drive" },
  fld:  { c: "#D97706", label: "Field device" },
  distb: { c: "#B7791F", label: "Power distribution" },
  net:  { c: "#5A6B7A", label: "Network" },
  acc:  { c: "#98A2AC", label: "Accessory" },
  psu:  { c: "#4A5560", label: "Power supply" },
  saf:  { c: "#E8C400", label: "TwinSAFE" },
  // palette-group colors for the branded / mixed sections
  iobox: { c: "#0069B4", label: "IP67 I/O box" },
  boxd: { c: "#F2B705", label: "Box digital" }, boxa: { c: "#25A37A", label: "Box analog" },
  boxc: { c: "#7A828C", label: "Box interface" }, boxm: { c: "#8A5CF6", label: "Box motion" },
  boxs: { c: "#E8C400", label: "Box system" }, boxp: { c: "#C4262E", label: "EtherCAT P Box" },
  boxr: { c: "#B4AFA6", label: "Zinc box" }, boxq: { c: "#8E959C", label: "Steel / Ex i box" },
  sens: { c: "#25A37A", label: "Sensor" },
  hmi:  { c: "#E8503A", label: "Operator / signaling" },
  safe: { c: "#E8C400", label: "Safety device" },
  sw:   { c: "#7A828C", label: "Switching / protection" },
  pwr:  { c: "#4A5560", label: "Power / distribution" },
  pneu: { c: "#2F80ED", label: "Pneumatics" },
  drv3: { c: "#B02FB8", label: "Drive / motor" },
  mech: { c: "#8A5CF6", label: "Mechanical" },
  src:  { c: "#C4262E", label: "Power source" },
  klbus: { c: "#0090B2", label: "Beckhoff KL (K-bus)" },
  w750: { c: "#6DA544", label: "WAGO 750 I/O" },
};
// manufacturer badge: wordmark text + brand color (NOT the real logo art)
const BRANDS = {
  beckhoff:   { name: "BECKHOFF", c: "#D71920" },
  wago:       { name: "WAGO", c: "#009B3E" },
  murr:       { name: "MURR", c: "#00833E" },
  banner:     { name: "BANNER", c: "#F2C200" },
  eaton:      { name: "EATON", c: "#005DAA" },
  balluff:    { name: "BALLUFF", c: "#0069B4" },
  smc:        { name: "SMC", c: "#004B9B" },
  festo:      { name: "FESTO", c: "#0091DC" },
  igus:       { name: "igus", c: "#FF6600" },
  leuze:      { name: "LEUZE", c: "#003F87" },
  siemens:    { name: "SIEMENS", c: "#009999" },
  phoenix:    { name: "PHOENIX", c: "#0098A1" },
  sick:       { name: "SICK", c: "#005AAA" },
  turck:      { name: "TURCK", c: "#004E9E" },
  ifm:        { name: "ifm", c: "#00558C" },
  pilz:       { name: "PILZ", c: "#E2001A" },
  schneider:  { name: "SCHNEIDER", c: "#3DCD58" },
  kollmorgen: { name: "KOLLMORGEN", c: "#0033A0" },
  omron:      { name: "OMRON", c: "#0068B7" },
  adc:        { name: "AUTOMATIONDIRECT", c: "#E31837" },
  generic:    { name: "SUPPLY", c: "#C4262E" },
  weidmuller: { name: "WEIDMÜLLER", c: "#F58220" },
  // vendors from the ETG directory import: name-only wordmarks in a neutral
  // slate — their real brand colours are not known here, and guessing one
  // would put fake branding on the drawing
  ...ETG_BRANDS,
};
/* The palette is a two-level tree: company → category → parts, so a vendor's
 * folder holds everything it makes, EtherCAT directory imports and curated
 * parts alike. The category comes from the GROUPS entry a part already belongs
 * to (hand-listed or auto-filed by kind), relabelled for use as a subfolder;
 * `drv3`/`psu` fold into their siblings so a company never shows two subfolders
 * that mean the same thing. Every key here must exist in FN — the subfolder
 * dot is FN[key].c. */
const brandName = (d) => BRANDS[d.brand]?.name || d.brand;
const catLabel = (d) => FN[d.fn]?.label || d.fn;
const CAT_CANON = { drv3: "drv", psu: "pwr" };
const CAT_LABEL = {
  cplr: "Couplers & Junctions", epc: "Embedded PCs", pc: "Industrial PCs", pnl: "Panels & HMI",
  di: "Digital Input", do: "Digital Output", ai: "Analog Input", ao: "Analog Output",
  pos: "Position & Encoder", mot: "Motion Terminals", com: "Communication",
  ed: "ED I/O (push-in)", saf: "TwinSAFE", elx: "ELX · Intrinsically safe (Ex i)", elm: "ELM · Measurement & servo (metal)", sys: "System & Power Terminals",
  klbus: "KL Bus Terminals (K-bus)", w750: "WAGO 750 I/O",
  boxd: "EtherCAT Box · Digital I/O", boxa: "EtherCAT Box · Analog & Measurement", boxc: "EtherCAT Box · Encoder, Serial, IO-Link",
  boxm: "EtherCAT Box · Motion", boxs: "EtherCAT Box · TwinSAFE & System", boxp: "EtherCAT P Box (EPP)",
  boxr: "EtherCAT Box · Die-cast Zinc (ER / ERP)", boxq: "EtherCAT Box · Stainless (EQ) & Ex i (EPX)",
  iobox: "IP67 I/O & IO-Link", drv: "Drives & Motors", drv1: "Servo Drives AX1000", drv5: "Servo Drives AX5000", drv8: "Servo Drives AX8000", mtr: "Servomotors", sens: "Sensors",
  hmi: "Operators & Signaling", safe: "Safety Devices", pneu: "Pneumatics & Valves",
  net: "Network & Infrastructure", sw: "Switching & Protection",
  pwr: "Power & Distribution", src: "Power Sources",
};
// controllers first, then rail I/O, then field devices, then supporting kit
const CAT_ORDER = ["cplr", "epc", "pc", "pnl", "di", "do", "ai", "ao", "ed", "pos", "mot", "com", "saf", "elx", "elm",
  "sys", "klbus", "w750", "boxd", "boxa", "boxc", "boxm", "boxs", "boxp", "boxr", "boxq", "iobox", "drv1", "drv5", "drv8", "drv", "mtr", "sens", "hmi", "safe", "pneu", "net", "sw", "pwr", "src"];
// how many matched parts a search may auto-expand before the palette leaves the
// company folders closed instead (1500-odd buttons per keystroke is not useful)
const EXPAND_LIMIT = 250;
// simulation: halo on a wire by the level its net sits at
const SIM_GLOW = { p24: "#FF6B5E", L: "#FFA24A", short: "#E040FB" };
const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));

let SEQ = 1;
const mkInst = (catId) => ({ uid: `n${SEQ++}`, catId, idNum: byId[catId]?.idSwitch ? 1 : undefined });
const findUidCat = (rails, uid) => {
  for (const r of rails) {
    const it = r.items.find((x) => x.uid === uid);
    if (it) return it.catId;
  }
  return null;
};

/* ---- smart cable selection ------------------------------------------
 * Which pre-assembled cables physically fit a pair of connection points.
 * Mirrors Beckhoff's cable program: RJ45 patch (ZB9010/ZB9020), M12
 * D-coded (ZK1090-3131), M12↔RJ45 cords (ZK1090-3191), EtherCAT P
 * (ZK700x), fiber, sensor M8/M12 (ZK2000), M12 power (ZK2020).
 * ------------------------------------------------------------------- */
const NET_FEASIBLE = {
  "rj45+rj45": ["cat5e", "cat6a"],
  "m12net+m12net": ["ecm12", "ecp"],
  "m12net+rj45": ["ecm12rj"],
  "m8net+m8net": ["ecm8"],
  "m8net+rj45": ["ecm8rj"],
  "m12net+m8net": ["ecm8m12"],
  "m8p+m8p": ["ecp"],
  "b23+b23": ["ecb23"],
  "b17+b17": ["ecb17"],
  "axb+axb": ["axb"],
  "fo+fo": ["fog", "pofd"],
  "usb+usb": ["usb"],
  "dp+dp": ["dp", "cpl4"],
  "hdmi+hdmi": ["hdmi"],
  "dvi+dvi": ["dvi"],
  "dp+hdmi": ["dp", "hdmi"],
  "dp+dvi": ["dp", "dvi"],
  "dvi+hdmi": ["dvi", "hdmi"],
  "oct+oct": ["oct"],
  "dsub+dsub": ["fbus"],
  "dnet+dnet": ["fbus"],
};
// field devices that come with a pre-configured connection cable; the
// device setting `cbl` switches between "m12" (default) and "braid"
const SENSOR_KINDS = new Set(["sensor", "iol", "loop2", "curtain", "iolhub", "encf", "valve"]);
// A/B: { d, p, inst } — every wire id this pair of points can legitimately use
function feasibleWireIds(A, B) {
  const pa = A.p.port, pb = B.p.port;
  if (pa || pb) {
    if (!pa || !pb) return []; // media port to bare clamp: nothing fits
    return NET_FEASIBLE[[pa, pb].sort().join("+")] || [];
  }
  return WIRES.filter((w) => !w.net).map((w) => w.id);
}
// best-guess cable for a new connection (null = infeasible pair)
function autoWireType(A, B) {
  const feas = feasibleWireIds(A, B);
  if (!feas.length) return null;
  if (A.p.port || B.p.port) return feas[0];
  // pre-configured field-device cabling (unless switched to braided pigtail)
  const sensorish = (X) => SENSOR_KINDS.has(X.d.kind);
  const braided = (X) => X.inst?.cbl === "braid";
  if ((sensorish(A) && !braided(A)) || (sensorish(B) && !braided(B))) return "m12s";
  const ra = A.p.role || classifyPoint(A.d, A.p.label);
  const rb = B.p.role || classifyPoint(B.d, B.p.label);
  const has = (r) => ra === r || rb === r;
  if (has("pe")) return "gnye";
  if (has("ac")) return "og";
  if (has("ai") || has("ao") || has("agnd")) return "sh";
  // encoder / motion terminals default to shielded pairs
  if (A.d.fn === "mot" || A.d.fn === "pos" || B.d.fn === "mot" || B.d.fn === "pos") return "sh";
  if (has("p24")) return "rd";
  if (has("gnd")) return "bk";
  return "bu";
}

/* ---- persistence ---------------------------------------------------- */
const APP_VERSION = "0.1";
const STORE_KEY = "beckhoff-configurator-v1";        // the working doc (autosaved)
const LIB_KEY = "beckhoff-configurator-library-v1";  // named in-browser saves
const FILE_TAG = "sids-ethercat-configurator";
const slug = (s) => cleanName(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "station";

// the library is a plain { id: {id, name, savedAt, doc} } map so a corrupt
// entry can never take out the rest of the list
function loadLibrary() {
  try {
    const raw = JSON.parse(localStorage.getItem(LIB_KEY));
    if (!raw || typeof raw !== "object") return {};
    const out = {};
    for (const [id, e] of Object.entries(raw)) {
      const doc = sanitizeDoc(e?.doc);
      if (doc) out[id] = { id, name: cleanName(e.name) || DEF_NAME, savedAt: e.savedAt || "", doc };
    }
    return out;
  } catch { return {}; }
}
function saveLibrary(lib) {
  try { localStorage.setItem(LIB_KEY, JSON.stringify(lib)); return true; }
  catch { return false; } // quota / private mode
}
function reseedSeq(rails, free = []) {
  let m = 0;
  const bump = (uid) => { const n = Number(String(uid).slice(1)); if (n > m) m = n; };
  rails.forEach((r) => r.items.forEach((i) => bump(i.uid)));
  free.forEach((f) => bump(f.uid));
  SEQ = m + 1;
}
const demoDoc = () => ({
  v: DOC_V,
  name: "Demo station",
  rails: [{ id: "r1", items: ["EK1100", "EL1008", "EL2008", "EL3004", "EL4004", "EL9410", "EL1904", "EK1110", "EL9011"].map(mkInst) }],
  wires: [],
  free: [],
});
function loadInitial() {
  try {
    const doc = sanitizeDoc(JSON.parse(localStorage.getItem(STORE_KEY)));
    if (doc && doc.rails.length) { reseedSeq(doc.rails, doc.free); return doc; }
  } catch { /* fall through to demo */ }
  return demoDoc();
}
function download(name, content, type) {
  const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
function pointRole(d, p) {
  const lb = p.label;
  if (p.tip) return p.tip;
  if (p.port) {
    if (p.port === "fo") return `${lb} — fiber optic port`;
    if (d.fbc) return `${lb} — ${d.fbc.bus} ${p.port === "dsub" ? "D-sub 9 socket" : "RJ45"} (fieldbus network not simulated yet)`;
    if (p.port === "dsub") return d.cxk ? `${lb} — D-sub 9 (${d.busTxt || d.name.replace("CX Module ", "")})` : `${lb} — D-sub 9 ${(p.female ?? C24[fk(d)]?.female) ? "socket" : "plug"} (${C24[fk(d)]?.sub || "fieldbus"})`;
    if (p.port === "dsub25") return `${lb} — D-sub 25 (16 outputs; breakout cabling not modelled)`;
    if (p.port === "sma") return `${lb} — SMA antenna socket (GNSS antenna not modelled)`;
    if (p.port === "pneu") return `${lb} — pneumatic fitting (hose not modelled)`;
    if (p.port === "rjs") return `${lb} — sensor port, RJ45-type (not Ethernet; sensor cabling not modelled)`;
    if (p.port === "m8net") return `${lb} — EtherCAT ${d.coupler ? (lb === "X1" ? "IN" : "OUT") : "OUT"} (M8 socket)`;
    if (p.port === "dnet") return `${lb} — DeviceNet 5-pin open-style plug`;
    if (p.port === "usb") return `${lb} — USB port`;
    if (p.port === "dvi") return `${lb} — DVI-D video output`;
    if (p.port === "dp") return `${lb} — DisplayPort video output`;
    if (d.cxk && p.port === "rj45") return d.bus === "ecat" && lb !== "X001" ? `${lb} — EtherCAT slave ${lb === "X101" ? "IN" : "OUT"} (RJ45)` : lb === "X001" || lb === "X000" ? `${lb} — Ethernet (TwinCAT / ADS; the EtherCAT master runs on the E-bus)` : `${lb} — Ethernet (RJ45${d.busTxt ? `, ${d.busTxt}` : ""})`;
    if (lb === "OUT") return "OUT — E-bus extension to next station (RJ45)";
    if (lb === "X1" && d.coupler) return "X1 IN — EtherCAT from master (RJ45)";
    if (lb === "X2" && d.coupler) return "X2 OUT — EtherCAT to next station (RJ45)";
    return `${lb} — Ethernet/EtherCAT port (RJ45)`;
  }
  if (d.psu) {
    if (lb === "L") return "L \u2014 AC line input";
    if (lb === "N") return "N \u2014 AC neutral input";
    if (lb === "\u23DA") return "PE \u2014 protective earth";
    if (lb === "+") return "+24 V DC output (supply source)";
    return "0 V DC output (supply return)";
  }
  if (d.safety && d.pinout) {
    // TwinSAFE (Beckhoff manuals): EK1960 clamps go by their printed name
    const n = Number(lb), q = d.pinout[n - 1];
    const tag = q?.t && d.compact ? `${q.t}` : `Pt ${lb}`;
    if (!q || (!q.r && !q.rel)) return `${tag} — not used, no function`;
    if (q.rel) return `${tag} — relay ${q.rel} make contact, ${q.io === "in" ? "input" : "output"} side (relay option, not simulated)`;
    if (q.r === "clk") return `${tag} — Input ${q.ch}+ · clock output (test pulses) for safe input ${q.ch}`;
    if (q.r === "di") return `${tag} — ${q.safe || !d.coupler || d.compact ? "safe " : "standard "}input ${q.ch}${d.coupler ? "" : ` (Input ${q.ch}−)`}`;
    if (q.r === "do") return `${tag} — ${q.t && !d.compact ? q.t : `${q.safe || !d.coupler || d.compact ? "safe " : "standard "}output ${q.ch}`}${q.sup ? ` from Up${q.sup.slice(1)}` : ""}`;
    if (q.r === "usup") return `${tag} — Up${q.k.slice(1)} +24 V, supply of its four outputs`;
    if (q.r === "link") return `${tag} — ${q.t || `same signal as Pt ${q.to}`}`;
    if (q.r === "us24") return `${tag} — Us +24 V, ${d.compact ? "internal logic and E-bus" : "coupler, E-bus and the power contacts"}`;
    if (q.r === "us0") return `${tag} — Us 0 V (GND)`;
    if (q.r === "up24") return `${tag} — ${q.t || "Up +24 V"}`;
    if (q.r === "up0") return `${tag} — ${q.t || "Up 0 V (GND)"}`;
    if (q.r === "p24") return `${tag} — + power contact (24 V Up)`;
    if (q.r === "gnd") return `${tag} — ${q.t ? `${q.t}, on the − power contact` : "− power contact (GND Up)"}`;
  }
  if ((d.coupler || d.cx) && d.pinout) {
    const q = d.pinout[Number(lb) - 1];
    if (!q) return `Pt ${lb} \u2014 not connected`;
    if (q.r === "us24") return `Pt ${lb} \u2014 Us +24 V, ${d.cx ? "CPU" : "coupler"} and E-bus supply`;
    if (q.r === "us0") return `Pt ${lb} \u2014 Us 0 V`;
    if (q.r === "up24") return `Pt ${lb} \u2014 Up +24 V, feeds the power contacts`;
    if (q.r === "up0") return `Pt ${lb} \u2014 Up 0 V, the \u2212 power contact`;
    if (q.r === "di") return `Pt ${lb} \u2014 digital input ${q.ch} (signal sink)`;
    return `Pt ${lb} \u2014 digital output ${q.ch} (sources +24 V from Up)`;
  }
  if (d.feed && (lb === "NC" || lb === "X")) return "Not used (no internal connection)";
  if (d.feed && lb === "B") return "Bridged to the other B clamp (1 \u2194 5) only";
  if (d.efuse) {
    if (lb[0] === "I") return `DI${lb[1]} \u2014 switches channel ${lb[1]} on / off`;
    if (lb === "O1") return "Protected output 1 \u2014 drives the + power contact";
    if (lb === "O2") return "Protected output 2";
    if (lb === "+") return "+24 V supply in";
    if (lb === "\u2212") return "0 V in (to the 0 V power contact)";
  }
  if (d.sysFilter) {
    if (lb === "S+") return "System +24 V (4 in, 1 filtered out)";
    if (lb === "S\u2212") return "System 0 V (8 in, 5 filtered out)";
    if (lb === "+") return "Field +24 V in \u2014 feeds the + power contact";
    if (lb === "\u2212") return "Field 0 V \u2014 the \u2212 power contact";
  }
  if (d.feed && (d.ac || d.anyV)) {
    if (lb === "L") return d.anyV ? "L \u2014 feed up to 230 V AC/DC to power contacts" : "L \u2014 120\u2026230 V AC feed to power contacts";
    if (lb === "N") return "N \u2014 neutral to power contacts";
    return "PE \u2014 earth power contact";
  }
  if (d.feed && d.uOut) {
    if (lb === "24V") return "+24 V input";
    if (lb === "0V") return "0 V input";
    if (lb === "+") return `U0 output ${d.uOut} V DC (to the power contact)`;
    if (lb === "\u2212") return d.iso ? "0 V output (isolated)" : "0 V output";
    return "PE \u2014 earth power contact";
  }
  if (d.feed && d.ebus > 0 && lb === "24V") return "+24 V for the E-bus supply (Us)";
  if (d.feed && d.ebus > 0 && lb === "0V") return "0 V for the E-bus supply";
  if (d.coupler || d.feed) {
    if (lb === "24V") return "Us +24 V in \u2014 powers coupler & E-bus";
    if (lb === "0V") return "Us 0 V in \u2014 supply return";
    if (lb === "+") return "Up +24 V in \u2014 feeds power contacts (source)";
    if (lb === "\u2212") return "Up 0 V \u2014 power contact return";
    return "PE \u2014 earth power contact";
  }
  if (d.pins) {
    const p = d.pins[Number(lb) - 1];
    if (p === "p24") return `Pt ${lb} \u2014 +24 V (from the + power contact)`;
    if (p === "gnd") return `Pt ${lb} \u2014 0 V (from the \u2212 power contact)`;
    if (p === "pe") return `Pt ${lb} \u2014 PE (from the PE power contact)`;
    if (p === "up") return `Pt ${lb} \u2014 + power contact (any voltage up to 230 V)`;
    if (p === "un") return `Pt ${lb} \u2014 \u2212 power contact (any voltage up to 230 V)`;
    if (p[0] === "r") return `Pt ${lb} \u2014 external resistor`;
    const mates = d.pins.map((q, i) => (q === p && i !== Number(lb) - 1 ? i + 1 : null)).filter(Boolean);
    return `Pt ${lb} \u2014 free bridge, connected to ${mates.join(", ")} only`;
  }
  if (d.dist) return d.dist === "24V" ? "+24 V source (from power contacts)" : "0 V common (from power contacts)";
  const n = Number(lb);
  if (d.pinout) {
    const pi = d.pinout[n - 1];
    if (pi) {
      // motion / encoder clamps: the manual's name (24 mm: right block 1′…)
      const half = d.blk === "el2x8" ? 8 : d.blk ? 16 : 0;
      const tag = half && n > half ? `Pt ${n - half}′` : `Pt ${n}`;
      if (pi.t && (!pi.r || pi.r === "p24" || pi.r === "gnd")) return `${tag} — ${pi.t}`;
      if (pi.r === "di") return `Pt ${n} \u2014 digital input ${pi.ch} (signal sink)`;
      if (pi.r === "do") return `Pt ${n} \u2014 digital output ${pi.ch} (sources +24 V)`;
      if (pi.r === "p24") return `Pt ${n} \u2014 +24 V sensor supply (source)`;
      if (pi.r === "gnd") return `Pt ${n} \u2014 0 V (\u2192 negative power contact)`;
      if (pi.r === "ai") return `Pt ${n} \u2014 analog input ${pi.ch} (signal)`;
      if (pi.r === "ao") return `Pt ${n} \u2014 analog output ${pi.ch} (signal)`;
      if (pi.r === "agnd") return `Pt ${n} \u2014 analog GND (signal return)`;
      if (pi.r === "pe") return `Pt ${n} \u2014 PE`;
    }
  }
  if (d.noSig || (d.io === "mix" && !d.pinout)) return `Pt ${n} — pinout not yet verified`;
  const aux = n % 2 ? "+24 V supply (source)" : "0 V return (sink)";
  if (d.io === "di") return n <= d.ch ? `Pt ${n} \u2014 digital input ${n} (signal sink)` : `Pt ${n} \u2014 ${aux}`;
  if (d.io === "do") return n <= d.ch ? `Pt ${n} \u2014 digital output ${n} (sources +24 V)` : `Pt ${n} \u2014 ${aux}`;
  if (d.io === "ai") return n <= d.ch ? `Pt ${n} \u2014 analog input ${n}+` : `Pt ${n} \u2014 analog GND / shield`;
  if (d.io === "ao") return n <= d.ch ? `Pt ${n} \u2014 analog output ${n}` : `Pt ${n} \u2014 analog GND 0 V`;
  if (d.fn === "mot" || d.fn === "pos") return `Pt ${n} \u2014 motor / encoder connection`;
  return `Pt ${lb}`;
}

// ==================================================================
export default function BeckhoffConfigurator() {
  const [doc, setDoc] = useState(loadInitial);
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const { rails, wires } = doc;
  const free = doc.free || [];
  const [activeRail, setActiveRail] = useState(0);
  const [newGroup, setNewGroup] = useState(false); // one-shot: next add starts a separated group
  const [selected, setSelected] = useState(null);
  const [selWire, setSelWire] = useState(null);
  const [wireMode, setWireMode] = useState(false);
  const [pending, setPending] = useState(null);
  const [wireCursor, setWireCursor] = useState(null);
  // drag a cable straight from one point to another (no wire tool needed)
  const cableDragRef = useRef(null); // { a: { uid, pt }, sx, sy, moved }
  const [cableCursor, setCableCursor] = useState(null);
  const [flash, setFlash] = useState(null);
  const flashRef = useRef(null);
  const showFlash = (msg) => {
    setFlash(msg);
    clearTimeout(flashRef.current);
    flashRef.current = setTimeout(() => setFlash(null), 2600);
  };
  const [hover, setHover] = useState(null);
  const [showWires, setShowWires] = useState(true);
  // main view: the wiring canvas or the to-scale panel; each has its own zoom
  const [view, setView] = useState("wiring");
  const [panelId, setPanelId] = useState(null);
  const [zoomW, setZoomW] = useState(1), [zoomP, setZoomP] = useState(1);
  const zoom = view === "panel" ? zoomP : zoomW, setZoom = view === "panel" ? setZoomP : setZoomW;
  const clampZ = (z) => Math.max(0.25, Math.min(4, Math.round(z * 100) / 100));
  // field-wire routing style, kept per browser: panel ducts / short runs / direct
  // M5 signal trace: click a point to follow its conductor to the PLC
  const [traceOn, setTraceOn] = useState(false);
  const [ckOpen, setCkOpen] = useState(false);
  const [amlOpen, setAmlOpen] = useState(false);
  const [amlVars, setAmlVars] = useState("all"); // which PLC variables the AutomationML file gets
  const [benchOpen, setBenchOpen] = useState(false);
  const [hmiOn, setHmiOn] = useState(false);
  const [machOn, setMachOn] = useState(false);
  const [traceAt, setTraceAt] = useState(null);
  const [routing, setRouting] = useState(() => { try { return localStorage.getItem("sec.routing") || "duct"; } catch { return "duct"; } });
  useEffect(() => { try { localStorage.setItem("sec.routing", routing); } catch {} }, [routing]);
  const [copied, setCopied] = useState(false);
  const [q, setQ] = useState("");
  const [brandFilter, setBrandFilter] = useState("all");
  const [srcFilter, setSrcFilter] = useState("all"); // all | curated | etg
  const [detail, setDetail] = useState(null);
  const [diagOpen, setDiagOpen] = useState(false);
  const [topoOpen, setTopoOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false); // the catalogue page
  // palette folders: keyed by company, and by `company/category` for subfolders
  const [openGroups, setOpenGroups] = useState({ beckhoff: true, "beckhoff/cplr": true });
  const svgRef = useRef(null);
  const fileRef = useRef(null);

  // every undoable mutation goes through update()
  const update = (fn) => {
    const nd = fn(doc);
    if (nd === doc) return;
    setPast((p) => [...p.slice(-59), doc]);
    setFuture([]);
    setDoc(nd);
  };
  const setRailsW = (fn) => update((d) => ({ ...d, rails: fn(d.rails) }));
  const setWiresW = (fn) => update((d) => ({ ...d, wires: fn(d.wires) }));
  const undo = () => {
    if (!past.length) return;
    setFuture((f) => [doc, ...f.slice(0, 59)]);
    setDoc(past[past.length - 1]);
    setPast((p) => p.slice(0, -1));
    setSelected(null); setSelWire(null); setPending(null);
  };
  const redo = () => {
    if (!future.length) return;
    setPast((p) => [...p.slice(-59), doc]);
    setDoc(future[0]);
    setFuture((f) => f.slice(1));
    setSelected(null); setSelWire(null); setPending(null);
  };

  // autosave the project to localStorage
  useEffect(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(doc)); } catch { /* storage full/blocked */ }
  }, [doc]);

  const addRail = () => setRailsW((r) => [...r, { id: `r${Date.now()}`, items: [] }]);
  const removeRail = (ri) => {
    const uids = new Set(rails[ri].items.map((i) => i.uid));
    update((d) => ({
      ...d,
      rails: d.rails.filter((_, i) => i !== ri),
      wires: d.wires.filter((x) => !uids.has(x.a.uid) && !uids.has(x.b.uid)),
    }));
    setActiveRail(0); setSelected(null); setPending(null);
  };
  const NEW_GROUP_GAP = 16; // mm of clear rail between separate groups
  const add = (catId) => {
    const d = byId[catId];
    if (d?.free) { addFree(catId); return; }
    const inst = mkInst(catId);
    const startsGroup = d.coupler || d.cx;
    setRailsW((r) => r.map((rail, i) => {
      if (i !== activeRail) return rail;
      const items = rail.items;
      const last = items[items.length - 1];
      const lastIsCap = last && byId[last.catId]?.endcap;
      // Explicit "new group", or a coupler placed after a finished station:
      // append as a separated group with a visible gap on this first item.
      if ((newGroup && items.length) || (startsGroup && lastIsCap)) {
        return { ...rail, items: [...items, { ...inst, gap: NEW_GROUP_GAP }] };
      }
      // Never let a device dangle past the end cover: slot it in before the
      // trailing cover so it joins the station instead.
      if (lastIsCap && !d.endcap) {
        return { ...rail, items: [...items.slice(0, -1), inst, last] };
      }
      return { ...rail, items: [...items, inst] };
    }));
    setNewGroup(false);
    setSelected(inst.uid);
  };
  const addFree = (catId, x, y) => {
    // the first place on a uniform pitch where the part covers no other
    const me = byId[catId], x0 = 60, y0 = RAIL_TOP + rails.length * (TH + RAIL_GAP) + 60;
    const clear = (n) => {
      const px = x0 + (n % 6) * 240, py = y0 + Math.floor(n / 6) * 280;
      return (free || []).every((f) => {
        const o = byId[f.catId];
        return px + me.fw + 16 <= f.x || f.x + o.fw + 16 <= px || py + me.fh + 20 <= f.y || f.y + o.fh + 20 <= py;
      });
    };
    let n = 0;
    while (n < 2000 && !clear(n)) n++;
    const inst = {
      ...mkInst(catId),
      x: x ?? x0 + (n % 6) * 240,
      y: y ?? y0 + Math.floor(n / 6) * 280,
    };
    update((dd) => ({ ...dd, free: [...(dd.free || []), inst] }));
    setSelected(inst.uid);
  };
  const findTerm = (uid) => {
    for (let ri = 0; ri < rails.length; ri++) {
      const ii = rails[ri].items.findIndex((x) => x.uid === uid);
      if (ii >= 0) return { ri, ii, inst: rails[ri].items[ii] };
    }
    return null;
  };
  const findFree = (uid) => free.find((f) => f.uid === uid) || null;
  const remove = (uid) => {
    update((d) => ({
      rails: d.rails.map((rail) => ({ ...rail, items: rail.items.filter((x) => x.uid !== uid) })),
      wires: d.wires.filter((x) => x.a.uid !== uid && x.b.uid !== uid),
      free: (d.free || []).filter((f) => f.uid !== uid),
    }));
    if (selected === uid) setSelected(null);
    if (pending?.uid === uid) setPending(null);
  };
  const duplicate = (uid) => {
    const fr = findFree(uid);
    if (fr) {
      const inst = { ...mkInst(fr.catId), x: fr.x + 28, y: fr.y + 28 };
      update((d) => ({ ...d, free: [...(d.free || []), inst] }));
      setSelected(inst.uid);
      return;
    }
    const loc = findTerm(uid); if (!loc) return;
    const inst = mkInst(loc.inst.catId);
    setRailsW((r) => r.map((rail, ri) => (ri === loc.ri
      ? { ...rail, items: [...rail.items.slice(0, loc.ii + 1), inst, ...rail.items.slice(loc.ii + 1)] }
      : rail)));
    setSelected(inst.uid);
  };
  const move = (uid, dir) => {
    const loc = findTerm(uid); if (!loc) return;
    setRailsW((r) => r.map((rail, ri) => {
      if (ri !== loc.ri) return rail;
      const j = loc.ii + dir;
      if (j < 0 || j >= rail.items.length) return rail;
      const items = [...rail.items];
      [items[loc.ii], items[j]] = [items[j], items[loc.ii]];
      return { ...rail, items };
    }));
  };
  const moveToRail = (uid, target) => {
    const loc = findTerm(uid); if (!loc || target === loc.ri) return;
    const inst = loc.inst;
    setRailsW((r) => r.map((rail, ri) => {
      if (ri === loc.ri) return { ...rail, items: rail.items.filter((x) => x.uid !== uid) };
      if (ri === target) return { ...rail, items: [...rail.items, inst] };
      return rail;
    }));
  };
  const setIdNum = (uid, v) => setRailsW((r) => r.map((rail) => ({
    ...rail,
    items: rail.items.map((x) => (x.uid === uid ? { ...x, idNum: Math.max(0, Math.min(4095, v)) } : x)),
  })));
  // gap (mm) placed before a rail item — separates groups on the same rail
  const setGap = (uid, mm) => setRailsW((r) => r.map((rail) => ({
    ...rail,
    items: rail.items.map((x) => {
      if (x.uid !== uid) return x;
      const g = Math.max(0, Math.min(200, Math.round(mm) || 0));
      const { gap, ...rest } = x;
      return g > 0 ? { ...rest, gap: g } : rest;
    }),
  })));
  // set the variant suffix on a rail item or a free component
  // a variant with fewer poles loses the wires on the poles that go
  const setVariant = (uid, v) => update((d) => ({
    ...d,
    wires: d.wires.filter((w) => [w.a, w.b].every((e) => {
      const f = e.uid === uid && (d.free || []).find((x) => x.uid === uid);
      return !f || e.pt < freeGeom(partOf(byId[f.catId], { variant: v })).pts.length;
    })),
    rails: d.rails.map((rail) => ({ ...rail, items: rail.items.map((x) => (x.uid === uid ? { ...x, variant: v } : x)) })),
    free: (d.free || []).map((f) => (f.uid === uid ? { ...f, variant: v } : f)),
  }));

  // wiring: press a point to start, then click OR drag-release on the target.
  // The cable type is chosen automatically from what the two points are.
  const resolveEnd = (e) => {
    const t = layout.pos[e.uid]; if (!t) return null;
    const p = t.geom.pts[e.pt]; if (!p) return null;
    return { d: t.d, p, inst: t.inst };
  };
  const completeWire = (a, b) => {
    const A = resolveEnd(a), B = resolveEnd(b);
    setPending(null); setWireCursor(null);
    if (!A || !B) return;
    const type = autoWireType(A, B);
    if (!type) {
      showFlash(`✕ no compatible cable between ${A.d.id}·${A.p.label} and ${B.d.id}·${B.p.label}`);
      return;
    }
    setWiresW((w) => [...w, { id: `w${Date.now()}`, a, b, type, label: "" }]);
    showFlash(`✓ ${wireById[type].name}`);
  };
  // Simulate: right-click a digital I/O clamp to force it on, then off, then release
  const forceAt = (uid, pt) => {
    const P = layout.pos[uid];
    if (!P) return;
    const p = P.geom?.pts?.[pt];
    let key = null, r = null;
    if (P.free) {
      const c = freeSlaveChannels(P.d, P.geom.pts).find((x) => x.pt === pt);
      if (c) { key = `${uid}:${c.ch}`; r = c.r; }
    } else if (p) {
      const c = railPointRole(P.d, p.label);
      if (c && ["di", "do", "ai", "ao"].includes(c.r)) { key = `${uid}:${c.n ?? c.ch}`; r = c.r; }
    }
    if (!key || !sim.station?.chans.some((c) => c.key === key)) return showFlash("Not an I/O channel on the bus");
    if (r === "ai" || r === "ao") return showFlash("Force analog values from the I/O table");
    const f = sim.forces[key];
    const next = f === undefined ? true : f === true ? false : null;
    sim.setForce(key, next);
    const name = sim.station.chans.find((c) => c.key === key)?.name || key;
    showFlash(next === null ? `${name}: force released` : `${name}: forced ${next ? "ON" : "OFF"}`);
  };
  // returns true when the press was used (the caller then stops it bubbling
  // up to the device, so the device does not start dragging)
  const pointDown = (uid, pt, e) => {
    if (traceOn && e?.button !== 2) { setTraceAt({ uid, pt }); return true; }
    if (simOn && e?.button === 2) { forceAt(uid, pt); return true; }
    if (simOn && scope.on && scope.pick !== null) {
      setScope((s) => ({ ...s, chans: s.chans.map((c, k) => (k === s.pick ? { src: "pt", uid, pt, vdiv: c?.src === "pt" ? c.vdiv : undefined } : c)), pick: null }));
      return true;
    }
    if (simOn && meter.on) { meterPick(uid, pt); return true; }
    if (!wireMode) {
      if (simOn || !e) return false;
      e.preventDefault(); // no text selection while the cable is in the hand
      // a network port holds one plug: pressing an occupied port picks that
      // cable's end up, to move it; a clamp starts a new cable
      const here = resolveEnd({ uid, pt });
      const held = here?.p.port && wires.find((w) => (w.a.uid === uid && w.a.pt === pt) || (w.b.uid === uid && w.b.pt === pt));
      if (held) {
        const far = held.a.uid === uid && held.a.pt === pt ? held.b : held.a;
        cableDragRef.current = { a: far, move: held.id, from: { uid, pt }, sx: e.clientX, sy: e.clientY, moved: false };
        return true;
      }
      cableDragRef.current = { a: { uid, pt }, sx: e.clientX, sy: e.clientY, moved: false };
      return true;
    }
    if (!pending) { setPending({ uid, pt }); return true; }
    if (pending.uid === uid && pending.pt === pt) { setPending(null); setWireCursor(null); return true; }
    completeWire(pending, { uid, pt });
    return true;
  };
  const pointUp = (uid, pt) => {
    if (!wireMode) {
      const cd = cableDragRef.current;
      if (!cd) return false;
      cableDragRef.current = null; setCableCursor(null);
      if (!cd.moved || (cd.a.uid === uid && cd.a.pt === pt)) return true;
      if (cd.move) { moveWireEnd(cd, { uid, pt }); return true; }
      completeWire(cd.a, { uid, pt });
      return true;
    }
    if (!pending) return false;
    if (pending.uid === uid && pending.pt === pt) return true; // same point → click-click flow continues
    completeWire(pending, { uid, pt });
    return true;
  };
  // move a held cable end to another point, if the cable fits there
  const moveWireEnd = (cd, to) => {
    if (to.uid === cd.from.uid && to.pt === cd.from.pt) return;
    const w = wires.find((x) => x.id === cd.move); if (!w) return;
    const A = resolveEnd(cd.a), B = resolveEnd(to);
    if (!A || !B || !feasibleWireIds(A, B).includes(w.type)) {
      showFlash(`✕ a ${wireById[w.type].name} does not fit ${B ? `${B.d.id}·${B.p.label}` : "there"}`);
      return;
    }
    if (B.p.port && wires.some((x) => x.id !== w.id && ((x.a.uid === to.uid && x.a.pt === to.pt) || (x.b.uid === to.uid && x.b.pt === to.pt)))) {
      showFlash("✕ that port already has a cable"); return;
    }
    const fromA = w.a.uid === cd.from.uid && w.a.pt === cd.from.pt;
    setWiresW((ws) => ws.map((x) => (x.id === w.id ? { ...x, [fromA ? "a" : "b"]: to } : x)));
    showFlash(`✓ moved to ${B.d.id}·${B.p.label}`);
  };
  // ports a cable in the hand fits (free ones), for highlighting and snapping
  const fitPorts = (cd) => {
    if (!cd) return [];
    const src = resolveEnd(cd.a); if (!src?.p.port) return [];
    const moving = cd.move && wires.find((w) => w.id === cd.move);
    const type = moving ? moving.type : null;
    const busy = new Set();
    wires.forEach((w) => { if (w.id !== cd.move) { busy.add(`${w.a.uid}:${w.a.pt}`); busy.add(`${w.b.uid}:${w.b.pt}`); } });
    const out = [];
    for (const uid in layout.pos) {
      layout.pos[uid].geom.pts.forEach((p, i) => {
        if (!p.port || busy.has(`${uid}:${i}`) || (uid === cd.a.uid && i === cd.a.pt)) return;
        const f = feasibleWireIds(src, { d: layout.pos[uid].d, p, inst: layout.pos[uid].inst });
        if (type ? f.includes(type) : f.length) { const q = absPoint(uid, i); if (q) out.push({ uid, pt: i, x: q.x, y: q.y }); }
      });
    }
    return out;
  };
  const deleteWire = (id) => { setWiresW((w) => w.filter((x) => x.id !== id)); if (selWire === id) setSelWire(null); };
  const setWireLabel = (id, label) => setWiresW((w) => w.map((x) => (x.id === id ? { ...x, label } : x)));
  const setWireTypeOf = (id, type) => setWiresW((w) => w.map((x) => (x.id === id ? { ...x, type } : x)));

  /* ---- project I/O + exports ---------------------------------------- */
  const projName = doc.name || DEF_NAME;
  // renaming is not a structural edit — keep it out of the undo stack
  const setProjName = (name) => setDoc((d) => ({ ...d, name }));
  // swap the whole document in (file import or library open)
  const openDoc = (nd) => {
    reseedSeq(nd.rails, nd.free);
    update(() => nd);
    setSelected(null); setSelWire(null); setPending(null); setActiveRail(0);
  };
  const saveProject = () =>
    download(`${slug(projName)}.json`,
      JSON.stringify({ app: FILE_TAG, version: 1, name: projName, savedAt: new Date().toISOString(), ...doc }, null, 2),
      "application/json");
  const loadProject = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    f.text().then((txt) => {
      const raw = JSON.parse(txt);
      const nd = sanitizeDoc(raw);
      if (!nd || !nd.rails.length) throw new Error("empty");
      // fall back to the file name when the project carries no name of its own
      if (!cleanName(raw.name)) nd.name = cleanName(f.name.replace(/\.json$/i, "")) || DEF_NAME;
      openDoc(nd);
      const lost = droppedBy(raw, nd);
      showFlash(lost
        ? `Loaded “${nd.name}” — ${lost.n} item(s) skipped${lost.unknown.length ? `: unknown part(s) ${lost.unknown.slice(0, 4).join(", ")}` : ""}`
        : `Loaded “${nd.name}”`);
    }).catch(() => alert("Not a valid station project file (expected JSON with rails/wires)."));
  };

  /* ---- in-browser project library ------------------------------------ */
  const [library, setLibrary] = useState(loadLibrary);
  const [projOpen, setProjOpen] = useState(false);
  const writeLibrary = (lib) => {
    if (!saveLibrary(lib)) { alert("Could not save — browser storage is full or blocked. Use Save to keep a JSON file instead."); return false; }
    setLibrary(lib);
    return true;
  };
  // save the current design into a slot; omit id to create a new one
  const libSave = (name, id) => {
    const key = id || `p${Date.now()}`;
    const entry = { id: key, name: cleanName(name) || DEF_NAME, savedAt: new Date().toISOString(), doc: { ...doc, name: cleanName(name) || DEF_NAME } };
    if (!writeLibrary({ ...library, [key]: entry })) return;
    setProjName(entry.name);
    showFlash(`Saved “${entry.name}” to this browser`);
  };
  const libOpen = (id) => {
    const e = library[id]; if (!e) return;
    openDoc({ ...e.doc, name: e.name });
    setProjOpen(false);
    showFlash(`Opened “${e.name}”`);
  };
  const libDelete = (id) => {
    const rest = { ...library }; delete rest[id];
    writeLibrary(rest);
  };
  const libRename = (id, name) => {
    const e = library[id]; if (!e) return;
    const nm = cleanName(name) || DEF_NAME;
    writeLibrary({ ...library, [id]: { ...e, name: nm, doc: { ...e.doc, name: nm } } });
  };
  const bomRows = () => bomRowsOf({ rails, free }, byId, brandName, catLabel);
  const cableRows = () => cableRowsOf(wires);
  // genuine Excel spreadsheet via SpreadsheetML 2003 (no dependency)
  const exportXlsx = () => {
    const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const cell = (v, type = "String") => `<Cell><Data ss:Type="${type}">${esc(v)}</Data></Cell>`;
    const row = (cells) => `<Row>${cells}</Row>`;
    const hdr = (arr) => row(arr.map((h) => `<Cell ss:StyleID="hdr"><Data ss:Type="String">${esc(h)}</Data></Cell>`));
    const bom = bomRows();
    const cables = cableRows();
    const bomSheet = [
      hdr(["Qty", "Part Number", "Manufacturer", "Description", "Category"]),
      ...bom.map((r) => row(cell(r.qty, "Number") + cell(r.id) + cell(r.brand) + cell(r.name) + cell(r.cat))),
      ...panelRows(doc, byId).map((r) => row(cell(r.qty, "Number") + cell(r.id) + cell(r.brand) + cell(r.name) + cell("Enclosure"))),
    ].join("");
    const cableSheet = [
      hdr(["Qty", "Cable"]),
      ...cables.map((r) => row(cell(r.qty, "Number") + cell(r.name))),
    ].join("");
    const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Styles><Style ss:ID="hdr"><Font ss:Bold="1"/><Interior ss:Color="#D9DDE1" ss:Pattern="Solid"/></Style></Styles>
<Worksheet ss:Name="Bill of Materials"><Table>${bomSheet}</Table></Worksheet>
<Worksheet ss:Name="Cables"><Table>${cableSheet}</Table></Worksheet>
</Workbook>`;
    download("sids-ethercat-bom.xls", xml, "application/vnd.ms-excel");
  };
  const exportXml = () => {
    const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const lines = ['<?xml version="1.0" encoding="utf-8"?>', "<!-- device order for comparison against TwinCAT EtherCAT > Scan -->", "<EtherCATConfig>"];
    rails.forEach((rail, ri) => {
      lines.push(`  <Rail no="${ri + 1}">`);
      rail.items.forEach((it, ii) => {
        const d = byId[it.catId];
        const rid = resolveId(d, it);
        const idAttr = d.idSwitch ? ` stationId="${it.idNum ?? 1}"` : "";
        lines.push(`    <Device pos="${ii + 1}" type="${esc(rid)}" name="${esc(`Term ${ii + 1} (${rid})`)}"${idAttr}/>`);
      });
      lines.push("  </Rail>");
    });
    if (free.length) {
      lines.push("  <FieldDevices>");
      free.forEach((f) => {
        const d = byId[f.catId];
        lines.push(`    <Device type="${esc(resolveId(d, f))}" name="${esc(d.name)}"/>`);
      });
      lines.push("  </FieldDevices>");
    }
    lines.push("</EtherCATConfig>");
    download("beckhoff-station.xml", lines.join("\n"), "application/xml");
  };
  const exportPng = () => {
    const svg = svgRef.current; if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas");
      cv.width = svg.width.baseVal.value * 2;
      cv.height = svg.height.baseVal.value * 2;
      const ctx = cv.getContext("2d");
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.scale(2, 2);
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      cv.toBlob((b) => b && download("beckhoff-station.png", b));
    };
    img.src = url;
  };

  // Delete key removes selection; Ctrl+Z / Ctrl+Y (or Ctrl+Shift+Z) undo/redo
  useEffect(() => {
    const h = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault(); redo();
      } else if (e.key === "Delete") {
        if (selWire) deleteWire(selWire);
        else if (selected) remove(selected);
      } else if (e.key === "Escape") {
        setDetail(null); setPending(null); setWireCursor(null); setTraceAt(null);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  const layout = useMemo(() => {
    const pos = {};
    let maxW = 820;
    rails.forEach((rail, ri) => {
      let x = RAIL_PAD_X;
      const y = RAIL_TOP + ri * (TH + RAIL_GAP);
      rail.items.forEach((inst) => {
        const d = byId[inst.catId];
        const geom = pointGeom(d);
        // an optional gap (mm) sets this item — and everything after it —
        // discernibly apart, starting a separate group on the same rail
        if (inst.gap > 0) x += Math.round(inst.gap * PX_PER_MM);
        pos[inst.uid] = { x, y, d, geom, ri, inst };
        x += geom.W + 1;
      });
      maxW = Math.max(maxW, x + RAIL_PAD_X + 40);
    });
    // free-placed components expand the canvas in both directions
    let maxH = RAIL_TOP + rails.length * (TH + RAIL_GAP);
    free.forEach((f) => {
      const d = partOf(byId[f.catId], f);
      const geom = freeGeom(d);
      pos[f.uid] = { x: f.x, y: f.y, d, geom, free: true, inst: f };
      maxW = Math.max(maxW, f.x + geom.W + 90);
      maxH = Math.max(maxH, f.y + geom.H + 90);
    });
    return { pos, canvasW: maxW, canvasH: maxH + 60 };
  }, [rails, free]);

  // Panel-style field wiring: off the clamp straight down into the wiring
  // duct under its rail, along the duct in a lane, then up to a clamp on the
  // same rail; to another rail via the vertical duct on the left; to a field
  // device out of the bottom rail's duct. Free-to-free wires keep the short
  // run just below the lower end.
  const fieldRoute = (A, B, wi, ductY) => {
    const lane = (wi % DUCT_LANES) * DUCT_LANE_W;
    const laneY = (ri) => RAIL_TOP + ri * (TH + RAIL_GAP) + TH + DUCT_TOP + 5 + lane;
    const trunkX = 6 + (wi % 4) * 3;
    let pts;
    if (A.ri < 0 && B.ri < 0) pts = [[A.x, A.y], [A.x, ductY], [B.x, ductY], [B.x, B.y]];
    else if (A.ri >= 0 && B.ri >= 0) {
      const ya = laneY(A.ri), yb = laneY(B.ri);
      pts = A.ri === B.ri
        ? [[A.x, A.y], [A.x, ya], [B.x, ya], [B.x, B.y]]
        : [[A.x, A.y], [A.x, ya], [trunkX, ya], [trunkX, yb], [B.x, yb], [B.x, B.y]];
    } else {
      // one end on a rail, the other a field device: drop onto the device
      // from the nearest duct above it, reached through the side duct
      const [R, F, flip] = A.ri >= 0 ? [A, B, false] : [B, A, true];
      let tr = R.ri;
      for (let k = R.ri + 1; k < rails.length; k++) if (laneY(k) < F.y - 20) tr = k;
      const yr = laneY(R.ri), yt = laneY(tr);
      pts = tr === R.ri
        ? [[R.x, R.y], [R.x, yr], [F.x, yr], [F.x, F.y]]
        : [[R.x, R.y], [R.x, yr], [trunkX, yr], [trunkX, yt], [F.x, yt], [F.x, F.y]];
      if (flip) pts.reverse();
    }
    return roundedPath(pts, 6);
  };
  const absPoint = (uid, pt) => {
    const t = layout.pos[uid]; if (!t) return null;
    const p = t.geom.pts[pt]; if (!p) return null;
    // while a free component is being dragged, wires follow it live
    const dragging = freeVis && freeVis.uid === uid;
    const bx = dragging ? freeVis.x : t.x;
    const by = dragging ? freeVis.y : t.y;
    // duct = the y level just below this device where its wires may travel
    const duct = t.free ? by + t.geom.H + 24 : RAIL_TOP + t.ri * (TH + RAIL_GAP) + TH + 30;
    return { x: bx + p.x, y: by + p.y, duct, free: !!t.free, ri: t.free ? -1 : t.ri, sock: p.ang ? "ang" : p.sock || "small", dir: p.ang || 0, sw: p.sw || 0, ps: p.ps || 1, mot: p.mot };
  };
  const wiredPts = useMemo(() => {
    const s = new Set();
    wires.forEach((w) => { s.add(`${w.a.uid}:${w.a.pt}`); s.add(`${w.b.uid}:${w.b.pt}`); });
    return s;
  }, [wires]);

  // ---- simulation (PLCSIM engine over the drawn station) ----
  const [simOn, setSimOn] = useState(false);
  // multimeter (M2): probes clip onto connection points while Simulate is on
  const [meter, setMeter] = useState({ on: false, mode: "vdc", red: null, black: null, wire: null, next: "red", log: [], blown: false });
  // oscilloscope (M2): 4 channels, a point or a tag each
  const [scope, setScope] = useState({ on: false, chans: [null, null, null, null], pick: null, tb: 100, trig: { mode: "auto", ch: 0, edge: "rise", level: 12 } });
  const meterPick = (uid, pt) => setMeter((m) => {
    if (m.blown) return m;
    if (m.mode === "ma") {
      const w = doc.wires.find((x) => !wireById[x.type]?.net && ((x.a.uid === uid && x.a.pt === pt) || (x.b.uid === uid && x.b.pt === pt)));
      return w ? { ...m, wire: w.id } : m;
    }
    return m.next === "red" ? { ...m, red: { uid, pt }, next: "black" } : { ...m, black: { uid, pt }, next: "red" };
  });
  const setPlc = (patch) => setDoc((d) => ({ ...d, plc: { ...(d.plc || {}), ...patch } })); // not undoable
  // meter probes are saved with the project (doc.sim.probes) and clip back on when Simulate starts
  useEffect(() => {
    if (!simOn) return;
    const ps = doc.sim?.probes || [];
    const red = ps.find((p) => p.lead === "v"), black = ps.find((p) => p.lead === "com");
    if (red || black) setMeter((m) => (m.red || m.black ? m : { ...m, red: red ? { uid: red.uid, pt: red.pt } : null, black: black ? { uid: black.uid, pt: black.pt } : null }));
  }, [simOn]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!simOn) return;
    const probes = [meter.red && { ...meter.red, lead: "v" }, meter.black && { ...meter.black, lead: "com" }].filter(Boolean);
    const cur = JSON.stringify(doc.sim?.probes || []);
    if (JSON.stringify(probes) !== cur) setDoc((d) => ({ ...d, sim: { ...(d.sim || {}), probes } }));
  }, [meter.red, meter.black]); // eslint-disable-line react-hooks/exhaustive-deps
  const setFaults = (faults) => setDoc((d) => ({ ...d, sim: { ...(d.sim || {}), faults } })); // not undoable
  const setLocks = (locks) => setDoc((d) => ({ ...d, sim: { ...(d.sim || {}), locks } }));
  const disconnects = useMemo(() => (doc.free || []).filter((f) => byId[f.catId]?.kind === "disconnect").map((f) => ({ uid: f.uid, label: f.tag || byId[f.catId].id })), [doc.free]);
  // what can take a fault: every field wire, and the devices by kind
  const faultTargets = useMemo(() => {
    if (!simOn) return null;
    const nm = (uid) => { const t = layout.pos[uid]; return t ? `${t.d.id} (${uid})` : uid; };
    const ptl = (e) => layout.pos[e.uid]?.geom.pts[e.pt]?.label ?? e.pt;
    const ws = wires.filter((w) => !wireById[w.type]?.net).map((w) => ({ id: w.id, label: `${nm(w.a.uid)} ${ptl(w.a)} → ${nm(w.b.uid)} ${ptl(w.b)}` }));
    const devices = [];
    for (const uid in layout.pos) {
      const d = layout.pos[uid].d, kinds = [];
      if (d.kind === "sensor" || d.kind === "curtain" || d.kind === "scanner") kinds.push("stuckOn", "stuckOff");
      if (d.psu || d.kind === "supplybox" || (d.kind === "source" && d.st === "dc")) kinds.push("blown");
      if (d.coupler || d.pcFeed) kinds.push("noUp");
      if (layout.pos[uid].ri !== undefined && !d.coupler && !d.cx && !d.psu && !d.endcap && d.ebus < 0) kinds.push("ebusBreak");
      if (d.io && (layout.pos[uid].ri !== undefined || d.ecat)) kinds.push("safeop");
      if (kinds.length) devices.push({ id: uid, label: nm(uid), kinds });
    }
    return { wires: ws, devices };
  }, [simOn, wires, layout]);
  const meterWire = meter.wire ? wires.find((w) => w.id === meter.wire) : null;
  const sim = useSim({ enabled: simOn, doc, byId, pos: layout.pos, wireById, runtimeId: doc.plc?.runtime, code: doc.plc?.code,
    main: doc.plc?.lang === "LD" ? { lang: "LD", rungs: doc.plc.ld || [] } : doc.plc?.lang === "FBD" ? { lang: "FBD", blocks: doc.plc.fbd || [] }
      : doc.plc?.lang === "SFC" ? { lang: "SFC", ...(doc.plc.sfc || { steps: [], transitions: [] }) } : null,
    meter: meter.on ? { mode: meter.mode, red: meter.red, black: meter.black, wire: meterWire } : null,
    scope: scope.on ? scope.chans : null });
  const traceRes = useMemo(() => {
    if (!traceAt || !layout.pos[traceAt.uid]) return null;
    try {
      const st = sim.station || buildStation(doc, byId, layout.pos, wireById);
      return traceSignal(buildCircuit(doc, byId, layout.pos, wireById, st), st, traceAt.uid, traceAt.pt);
    } catch { return null; }
  }, [traceAt, doc, layout, sim.station]); // eslint-disable-line react-hooks/exhaustive-deps
  const ckRows = useMemo(() => {
    if (!ckOpen) return [];
    try {
      const st = sim.station || buildStation(doc, byId, layout.pos, wireById);
      return checkoutRows(st, buildCircuit(doc, byId, layout.pos, wireById, st), layout.pos);
    } catch { return []; }
  }, [ckOpen, doc.rails, doc.wires, doc.free, layout, sim.station]); // eslint-disable-line react-hooks/exhaustive-deps
  const aml = useMemo(() => {
    if (!amlOpen) return null;
    try {
      const st = buildStation(doc, byId, layout.pos, wireById);
      const rows = checkoutRows(st, buildCircuit(doc, byId, layout.pos, wireById, st), layout.pos);
      return amlModel({ ...doc, name: projName }, byId, layout.pos, wireById, st, { vars: amlVars, brandName, fields: Object.fromEntries(rows.map((r) => [r.key, r.field])) });
    } catch { return null; }
  }, [amlOpen, amlVars, projName, doc, layout]); // eslint-disable-line react-hooks/exhaustive-deps
  const exportAml = () => {
    const file = `${slug(projName)}.aml`;
    const writer = { name: "Sid's EtherCAT Configurator", id: "sids-ethercat-configurator", url: "https://github.com/siddharthsanghavi/ConfigCAT", version: APP_VERSION };
    download(file, amlXml(aml, { writer, file }), "application/automationml-aml+xml");
    showFlash(`Saved ${file}`);
  };
  const setCheck = (key, patch) => update((d) => {
    const prev = d.checkout?.[key] || {};
    const next = { ...prev, ...patch, at: new Date().toISOString().slice(0, 16).replace("T", " ") };
    if (!next.res) delete next.res;
    if (!next.note) delete next.note;
    const ck = { ...(d.checkout || {}) };
    if (next.res || next.note) ck[key] = next; else delete ck[key];
    const { checkout: _o, ...rest } = d;
    return Object.keys(ck).length ? { ...rest, checkout: ck } : rest;
  });
  // new sources: start the trace over
  const scopeSig = JSON.stringify(scope.chans.map((c) => c && [c.src, c.uid, c.pt, c.key]));
  useEffect(() => { sim.scope.clear(); }, [scopeSig]); // eslint-disable-line react-hooks/exhaustive-deps
  const scopeTags = useMemo(() => (sim.station ? sim.station.chans.filter((c) => c.address).map((c) => ({ key: c.key, label: `${c.address} ${c.name || c.key}` })) : []), [sim.station]);
  // lockout / tagout work orders follow the isolation, the lock and the meter's prove-dead log
  const lockList = doc.sim?.locks || [];
  const lotoState = {
    isolated: simOn && disconnects.length > 0 && disconnects.every((x) => sim.view?.dev?.[x.uid]?.act),
    locked: disconnects.length > 0 && disconnects.every((x) => lockList.includes(x.uid)),
    proven: proveDead(meter.log).ok,
  };
  useEffect(() => {
    if (!doc.workorder?.loto) return;
    setDoc((d) => { const w = lotoUpdate(d.workorder, lotoState); return w === d.workorder ? d : { ...d, workorder: w }; });
  }, [doc.workorder?.loto ? 1 : 0, lotoState.isolated, lotoState.locked, lotoState.proven]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (doc.workorder?.loto && meter.on && meter.mode === "ohm" && sim.view?.meter?.warn)
      setDoc((d) => { const w = flagLoto(d.workorder, "Measured Ω on a live circuit"); return w === d.workorder ? d : { ...d, workorder: w }; });
  }, [sim.view?.meter?.warn, meter.mode, meter.on]); // eslint-disable-line react-hooks/exhaustive-deps
  // a blown meter fuse stays blown until it is replaced
  useEffect(() => { if (sim.view?.meter?.blown && !meter.blown) setMeter((m) => ({ ...m, blown: true })); }, [sim.view?.meter?.blown]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!simOn) { setMeter((m) => ({ ...m, on: false })); setScope((s) => ({ ...s, on: false, pick: null })); } }, [simOn]);
  const meterLabel = {
    pt: (p) => { const t = layout.pos[p.uid]; return t ? `${t.d.id} (${p.uid}) ${t.geom.pts[p.pt]?.label ?? p.pt}` : p.uid; },
    wire: (id) => { const w = wires.find((x) => x.id === id); if (!w) return id; const f = (e) => meterLabel.pt(e); return `${f(w.a)} → ${f(w.b)}`; },
  };
  const sv = simOn ? sim.view : null;
  useEffect(() => {
    if (!simOn) return undefined;
    const up = () => sim.releaseAll();
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
  });
  const toggleSim = () => {
    setSimOn((v) => !v);
    setWireMode(false); setPending(null); setWireCursor(null);
  };
  const actuate = (uid, down) => sim.actuate(uid, layout.pos[uid]?.d, down);

  // rail items that actually receive power/E-bus: a terminal is powered only
  // if it sits in a segment fed by a coupler/embedded PC and before the end
  // cover. Stranded terminals (no coupler in the segment, or past a cover)
  // are dead — their LEDs stay off.
  const poweredUids = useMemo(() => {
    const s = new Set();
    rails.forEach((rail) => {
      let seg = [], head = false;
      const flush = () => { if (head) seg.forEach((u) => s.add(u)); seg = []; head = false; };
      for (const inst of rail.items) {
        const d = byId[inst.catId]; if (!d) continue;
        if (d.endcap) { flush(); continue; } // end cover terminates the segment
        if (d.coupler || d.cx) head = true;  // a coupler/embedded PC sources it
        seg.push(inst.uid);
      }
      flush();
    });
    return s;
  }, [rails]);

  // design mode: drives whose network is cabled, and the motors wired to them
  const moving = useMemo(() => movingParts({ wires, pos: layout.pos, powered: poweredUids }), [wires, layout, poweredUids]);

  // FSoE (Safety over EtherCAT) is a "black channel" protocol: safe I/O
  // (EL1904/EL2904…) only exchange telegrams once a TwinSAFE Logic
  // (EL6910/EL6930/EK1960, or a TwinCAT Safety PLC) is present to be their
  // FSoE master. Those telegrams ride the EtherCAT cables — and the E-bus
  // backplane — never the 24 V field wiring. So FSoE is active only when a
  // twinsafe bus node AND a logic instance both exist.
  const twinsafe = useMemo(() => {
    let node = false, logic = false;
    const scan = (d) => { if (!d) return; if (d.twinsafe) node = true; if (d.tsLogic) logic = true; };
    rails.forEach((r) => r.items.forEach((i) => scan(byId[i.catId])));
    free.forEach((f) => scan(byId[f.catId]));
    return { node, logic, active: node && logic };
  }, [rails, free]);
  const fsoeActive = twinsafe.active;

  const issues = useMemo(() => validateStation(rails, wires, byId, (uid, pt) => {
    const t = layout.pos[uid]; if (!t) return null;
    const p = t.geom.pts[pt]; if (!p) return null;
    return { d: t.d, label: p.label, port: p.port, role: p.role };
  }, free), [rails, free, wires, layout]);
  const nErr = issues.filter((i) => i.level === "error").length;
  const nWarn = issues.length - nErr;

  const stats = useMemo(() => {
    let di = 0, do_ = 0, ai = 0, ao = 0;
    // E-bus per station (shared rules with validation): the rail shows the
    // sum over its coupler-headed stations, and is over when any one is
    const budget = ebusBudget(rails, byId);
    const perRail = rails.map((rail, ri) => {
      let mm = 0;
      const mine = budget.filter((b) => b.ri === ri && b.head);
      const supply = mine.reduce((a, b) => a + b.supply, 0), consume = mine.reduce((a, b) => a + b.consume, 0);
      // the first terminal that tips a station over its budget: a feed goes in front of it
      const over = mine.find((b) => b.overAt)?.overAt || null;
      rail.items.forEach((inst) => {
        const d = byId[inst.catId]; if (!d) return;
        mm += d.w;
        if (d.io === "di") di += d.ch; if (d.io === "do") do_ += d.ch;
        if (d.io === "ai") ai += d.ch; if (d.io === "ao") ao += d.ch;
        if (d.io === "mix") (d.pinout || []).forEach((p) => { if (p?.r === "di") di++; if (p?.r === "do") do_++; });
      });
      return { supply, consume, mm, over };
    });
    return { di, do_, ai, ao, perRail };
  }, [rails]);

  const bom = useMemo(() => bomText(doc, byId, brandName, catLabel), [doc]);
  // one-click fix for an E-bus overload: an EL9410 in front of the terminal
  // that tips the station over
  const insertFeed = (beforeUid) => {
    const inst = mkInst("EL9410");
    update((d) => ({ ...d, rails: d.rails.map((r) => {
      const i = r.items.findIndex((x) => x.uid === beforeUid);
      return i < 0 ? r : { ...r, items: [...r.items.slice(0, i), inst, ...r.items.slice(i)] };
    }) }));
    setSelected(inst.uid);
    showFlash("✓ EL9410 inserted: it refreshes the E-bus with 2 A");
  };
  const spare = useMemo(() => spareCapacity(rails, wires, layout.pos), [rails, wires, layout]);
  const copyBom = async () => { try { await navigator.clipboard.writeText(bom || ""); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch {} };

  // rail index from Y, insertion index from X (optionally ignoring a dragged item)
  const svgXY = (e) => {
    const r = svgRef.current.getBoundingClientRect();
    return { x: (e.clientX - r.left) / zoomW, y: (e.clientY - r.top) / zoomW };
  };
  const dropTarget = (x, y, excludeUid) => {
    let ri = Math.round((y - RAIL_TOP - TH / 2) / (TH + RAIL_GAP));
    ri = Math.max(0, Math.min(rails.length - 1, ri));
    const items = rails[ri].items.filter((it) => it.uid !== excludeUid);
    let idx = items.length;
    for (let i = 0; i < items.length; i++) {
      const p = layout.pos[items[i].uid];
      if (p && x < p.x + p.geom.W / 2) { idx = i; break; }
    }
    return { ri, idx, railItems: items };
  };
  // drop a palette part onto the canvas
  const onCanvasDrop = (e) => {
    e.preventDefault();
    const catId = e.dataTransfer.getData("text/catid");
    const d = byId[catId];
    if (!d || !svgRef.current) return;
    const { x, y } = svgXY(e);
    if (d.free) { addFree(catId, Math.max(0, x - d.fw / 2), Math.max(0, y - d.fh / 2)); return; }
    const { ri, idx } = dropTarget(x, y);
    const inst = mkInst(catId);
    setRailsW((r) => r.map((rail, i) => (i === ri
      ? { ...rail, items: [...rail.items.slice(0, idx), inst, ...rail.items.slice(idx)] }
      : rail)));
    setSelected(inst.uid);
    setActiveRail(ri);
  };
  // drag a placed terminal along/between rails
  const dragTermRef = useRef(null); // { uid, startX, startY, moved }
  const [dragVis, setDragVis] = useState(null); // { uid, x, y, ri, idx }
  const startDragTerm = (uid, e) => {
    if (wireMode) return;
    dragTermRef.current = { uid, startX: e.clientX, startY: e.clientY, moved: false };
  };
  // free components drag with a live position override, committed on release
  const dragFreeRef = useRef(null); // { uid, offX, offY, moved }
  const [freeVis, setFreeVis] = useState(null); // { uid, x, y }
  const startDragFree = (uid, e) => {
    if (wireMode) return;
    const f = findFree(uid); if (!f) return;
    const { x, y } = svgXY(e);
    dragFreeRef.current = { uid, offX: x - f.x, offY: y - f.y, moved: false };
  };
  const onCanvasPointerMove = (e) => {
    const cd = cableDragRef.current;
    if (cd) {
      if (!cd.moved && Math.hypot(e.clientX - cd.sx, e.clientY - cd.sy) < 5) return;
      cd.moved = true;
      const c = svgXY(e);
      if (!cd.fits) cd.fits = fitPorts(cd);
      const near = cd.fits.reduce((b, q) => { const dd = Math.hypot(q.x - c.x, q.y - c.y); return dd < 22 && (!b || dd < b.dd) ? { ...q, dd } : b; }, null);
      cd.snap = near;
      setCableCursor(near ? { x: near.x, y: near.y, snap: true } : c);
      return;
    }
    if (wireMode) {
      if (pending) setWireCursor(svgXY(e));
      return;
    }
    const df = dragFreeRef.current;
    if (df) {
      const { x, y } = svgXY(e);
      df.moved = true;
      setFreeVis({ uid: df.uid, x: Math.max(0, x - df.offX), y: Math.max(0, y - df.offY) });
      return;
    }
    const dr = dragTermRef.current;
    if (!dr) return;
    if (!dr.moved && Math.hypot(e.clientX - dr.startX, e.clientY - dr.startY) < 6) return;
    dr.moved = true;
    const { x, y } = svgXY(e);
    setDragVis({ uid: dr.uid, x, y, ...dropTarget(x, y, dr.uid) });
  };
  // a cable in the hand survives the pointer passing over an overlay (hover
  // panels, toasts); it ends on the next pointer-up anywhere on the page
  const endDragRef = useRef(null);
  useEffect(() => {
    const up = () => { if (cableDragRef.current) endDragRef.current?.(); };
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
  }, []);
  const endCanvasDrag = () => {
    const cd = cableDragRef.current;
    if (cd) {
      cableDragRef.current = null; setCableCursor(null);
      if (cd.moved && cd.snap) {
        const to = { uid: cd.snap.uid, pt: cd.snap.pt };
        if (cd.move) moveWireEnd(cd, to); else completeWire(cd.a, to);
        return;
      }
      if (cd.moved) showFlash(cd.move ? "Cable left where it was: drop it on a free port it fits" : "Drop the cable on a connection point to plug it in");
      return;
    }
    const df = dragFreeRef.current;
    if (df) {
      dragFreeRef.current = null;
      if (df.moved && freeVis) {
        const fv = freeVis;
        update((d) => ({ ...d, free: (d.free || []).map((f) => (f.uid === fv.uid ? { ...f, x: fv.x, y: fv.y } : f)) }));
        setSelected(df.uid);
      }
      setFreeVis(null);
      return;
    }
    const dr = dragTermRef.current;
    dragTermRef.current = null;
    if (dr?.moved && dragVis) {
      const loc = findTerm(dr.uid);
      if (loc) {
        const inst = loc.inst;
        update((d) => ({
          ...d,
          rails: d.rails.map((rail, i) => {
            const items = rail.items.filter((x) => x.uid !== dr.uid);
            if (i === dragVis.ri) {
              return { ...rail, items: [...items.slice(0, dragVis.idx), inst, ...items.slice(dragVis.idx)] };
            }
            return items.length === rail.items.length ? rail : { ...rail, items };
          }),
        }));
        setSelected(dr.uid);
        setActiveRail(dragVis.ri);
      }
    }
    setDragVis(null);
  };
  endDragRef.current = endCanvasDrag;

  const selLoc = selected ? findTerm(selected) : null;
  const selFree = selected && !selLoc ? findFree(selected) : null;
  const selD = selLoc ? byId[selLoc.inst.catId] : selFree ? byId[selFree.catId] : null;
  const detailLoc = detail ? findTerm(detail) : null;
  const detailD = detailLoc ? byId[detailLoc.inst.catId] : null;
  const wireOf = (id) => wires.find((w) => w.id === id);
  const ptName = (e) => {
    const t = layout.pos[e.uid]; if (!t) return "?";
    const lb = t.geom.pts[e.pt]?.label ?? e.pt + 1;
    return `${t.d.id}·${lb}`;
  };
  const filt = (ids) => {
    const needle = q.trim().toLowerCase();
    return ids.filter((id) => {
      const d = byId[id];
      if (brandFilter !== "all" && d.brand !== brandFilter) return false;
      if (srcFilter === "etg" && !d.etg) return false;
      if (srcFilter === "curated" && d.etg) return false;
      if (!needle) return true;
      // vendor and device type are searchable too, so grouping the ETG import
      // by company doesn't lose the "show me every servo drive" question
      return id.toLowerCase().includes(needle)
        || d.name.toLowerCase().includes(needle)
        || (BRANDS[d.brand]?.name || d.brand).toLowerCase().includes(needle)
        || (d.etg || "").toLowerCase().includes(needle);
    });
  };
  // manufacturers present in the catalog, for the filter dropdown
  const brandList = useMemo(() => {
    const set = new Set(CATALOG.map((d) => d.brand));
    return [...set].sort((a, b) => (BRANDS[a]?.name || a).localeCompare(BRANDS[b]?.name || b));
  }, []);

  // company → category → parts. Beckhoff leads (it is what this app is for),
  // everyone else alphabetical; categories keep CAT_ORDER, not alphabetical.
  const palTree = useMemo(() => {
    const catOf = {};
    GROUPS.forEach((g) => g.ids.forEach((id) => { catOf[id] = CAT_CANON[g.key] || g.key; }));
    const cos = {};
    CATALOG.forEach((d) => {
      const co = (cos[d.brand] ||= { brand: d.brand, name: BRANDS[d.brand]?.name || d.brand, cats: {}, n: 0 });
      (co.cats[catOf[d.id] || "sens"] ||= []).push(d.id);
      co.n++;
    });
    return Object.values(cos)
      .sort((a, b) => (a.brand === "beckhoff" ? -1 : b.brand === "beckhoff" ? 1 : a.name.localeCompare(b.name)))
      .map((co) => ({
        ...co,
        cats: Object.entries(co.cats)
          .sort((a, b) => CAT_ORDER.indexOf(a[0]) - CAT_ORDER.indexOf(b[0]))
          .map(([key, ids]) => ({ key, label: CAT_LABEL[key] || key, ids })),
      }));
  }, []);

  // the filtered palette, recomputed only when a filter actually changes
  const palView = useMemo(() => {
    const cos = [];
    let total = 0;
    for (const co of palTree) {
      const cats = co.cats.map((c) => ({ ...c, hits: filt(c.ids) })).filter((c) => c.hits.length);
      if (!cats.length) continue;
      const n = cats.reduce((sum, c) => sum + c.hits.length, 0);
      cos.push({ ...co, cats, total: n });
      total += n;
    }
    return { cos, total };
  }, [palTree, q, brandFilter, srcFilter]);

  return (
    <div style={S.root}>
      <style>{CSS}</style>
      <header style={S.header}>
        <div style={S.brandBlock}>
          <span style={S.brandMark}>SID'S</span>
          <span style={S.brandSub}>EtherCAT Configurator</span>
          <span style={S.brandVer}>v{APP_VERSION}</span>
        </div>
        <div style={S.headerActions}>
          <button style={{ ...S.btnGhost, opacity: past.length ? 1 : 0.4 }} disabled={!past.length} onClick={undo} title="Undo (Ctrl+Z)">↶</button>
          <button style={{ ...S.btnGhost, opacity: future.length ? 1 : 0.4 }} disabled={!future.length} onClick={redo} title="Redo (Ctrl+Y)">↷</button>
          <button style={{ ...S.btnGhost, ...(simOn ? S.btnSim : null) }} onClick={toggleSim}
            title="Run the station: a simulated EtherCAT master executes a PLC program, and inputs, outputs and device lights follow the wiring">
            {simOn ? "■ Stop simulation" : "▶ Simulate"}
          </button>
          <button style={{ ...S.btnGhost, ...(wireMode ? S.btnOn : null), ...(simOn ? { opacity: 0.4 } : null) }} disabled={simOn}
            onClick={() => { setWireMode((v) => !v); setPending(null); setWireCursor(null); }}>
            {wireMode ? "✕ Exit wire tool" : "⚡ Wire tool"}
          </button>
          <button style={{ ...S.btnGhost, ...(showWires ? null : S.btnOn) }} onClick={() => setShowWires((v) => !v)}>
            {showWires ? "Hide wires" : `Show wires (${wires.length})`}
          </button>
          <select aria-label="Wire routing" title="How field wires are routed" value={routing} onChange={(e) => setRouting(e.target.value)}
            style={{ ...S.btnGhost, paddingRight: 6 }}>
            <option value="duct">Routing: panel ducts</option>
            <option value="short">Routing: short runs</option>
            <option value="direct">Routing: direct</option>
          </select>
          <button data-testid="trace-btn" style={{ ...S.btnGhost, ...(traceOn ? S.btnOn : null) }} title="Click any clamp or port to follow its conductor to the I/O channel, address and tag"
            onClick={() => { setTraceOn((v) => !v); setTraceAt(null); if (wireMode) { setWireMode(false); setPending(null); setWireCursor(null); } }}>
            {traceOn ? "✕ Exit trace" : "⌖ Trace signal"}
          </button>
          <button style={S.btnGhost} onClick={addRail}>+ Add rail</button>
          <input style={S.projName} value={projName} onChange={(e) => setProjName(e.target.value.slice(0, 60))}
            onFocus={(e) => e.target.select()} title="Project name — used for the saved file and the in-browser library" />
          <button style={S.btnGhost} onClick={() => setProjOpen(true)} title="Save to / open from this browser (no file needed)">
            Projects{Object.keys(library).length ? ` (${Object.keys(library).length})` : ""}
          </button>
          <button style={S.btnGhost} onClick={saveProject} title="Download the project as a JSON file">Save file</button>
          <button style={S.btnGhost} onClick={() => fileRef.current?.click()} title="Import a project JSON file">Import</button>
          <input ref={fileRef} type="file" accept=".json,application/json" style={{ display: "none" }} onChange={loadProject} />
          <button style={S.btnGhost} onClick={exportPng} title="Export the station drawing as PNG">PNG</button>
          <button style={S.btnGhost} onClick={exportXlsx} title="Export the BOM as an Excel spreadsheet">Excel</button>
          <button style={S.btnGhost} onClick={exportXml} title="Export a TwinCAT-style device list (compare against EtherCAT > Scan)">XML</button>
          <button style={S.btnGhost} onClick={() => setAmlOpen(true)} title="Export the EtherCAT stations, channels and variables for TwinCAT 3 or EPLAN (AutomationML)">AML</button>
          <button style={S.btnGhost} onClick={() => setDiagOpen(true)} title="Generate a compact electrical connection diagram">Diagram</button>
          <button style={S.btnGhost} onClick={() => setCkOpen(true)} title="Commissioning sheet: walk every I/O channel, record pass / fail">I/O checkout</button>
          <button style={{ ...S.btnGhost, ...(view === "panel" ? S.btnOn : null) }} onClick={() => setView((v) => (v === "panel" ? "wiring" : "panel"))} title="Lay the rails out to scale in a Rittal or SCE enclosure">Panel</button>
          <button style={S.btnGhost} onClick={() => setTopoOpen(true)} title="Show the EtherCAT network topology (master → couplers → terminals → next station)">Topology</button>
          <button style={S.btnGhost} onClick={() => setCatOpen(true)} title="Leaf through every part with its picture and a short description">Catalogue</button>
          <button style={S.btnGhost} onClick={() => setBenchOpen(true)} title="Start from a trainer-bench template">Starter benches</button>
          <button style={S.btnGhost} onClick={() => { update(() => ({ name: DEF_NAME, rails: [{ id: "r1", items: [] }], wires: [], free: [] })); setSelected(null); setPending(null); setSelWire(null); setActiveRail(0); }}>Clear all</button>
          <button style={S.btnGhost} onClick={() => setAboutOpen(true)}
            title="Version, data sources, trademarks and accuracy notice">About</button>
        </div>
      </header>

      {wireMode && (
        <div style={S.wireBar}>
          <span style={{ fontSize: 12, fontWeight: 600, color: C.muted, marginRight: 4 }}>
            {pending
              ? `From ${ptName(pending)} — click or drag-release on the target point (cable is picked automatically)`
              : "Press a connection point to start a wire — the right cable type is chosen for you"}
          </span>
          {flash && (
            <span style={{ fontSize: 12, fontWeight: 700, color: flash.startsWith("✕") ? C.brand : "#1F7A4D" }}>
              {flash}
            </span>
          )}
        </div>
      )}

      {/* the wire bar owns the flash while wiring; everywhere else it toasts */}
      {flash && !wireMode && (
        <div style={{ ...S.toast, color: flash.startsWith("✕") ? "#FF9A9A" : "#fff" }}>{flash}</div>
      )}

      <div style={S.layout}>
        <aside style={S.palette} className="scroll">
          <div style={S.railPick}>
            <span style={{ fontSize: 11, fontWeight: 700, color: C.muted }}>ADD TO</span>
            <select value={activeRail} onChange={(e) => setActiveRail(+e.target.value)} style={S.railSelect}>
              {rails.map((_, i) => <option key={i} value={i}>Rail {i + 1}</option>)}
            </select>
            <button
              onClick={() => setNewGroup((v) => !v)}
              title="Start a separate station on the same rail: the next device you add is placed after the end cover with a visible gap. Auto-clears after one add."
              style={{
                ...S.btnGhost, padding: "3px 8px", fontSize: 11, whiteSpace: "nowrap",
                ...(newGroup ? { background: C.brand, color: "#fff", border: `1px solid ${C.brand}` } : {}),
              }}>
              ＋ new group
            </button>
          </div>
          {newGroup && (
            <div style={{ fontSize: 10.5, color: C.brand, margin: "-4px 0 8px", lineHeight: 1.3 }}>
              Next device starts a gapped station on Rail {activeRail + 1}.
            </div>
          )}
          <button style={{ ...S.btnGhost, width: "100%", marginBottom: 8, fontWeight: 700 }} onClick={() => setCatOpen(true)}
            title="Leaf through every part with its picture and a short description">Browse the catalogue</button>
          <input className="wireInput" style={{ ...S.wireInput, width: "100%", boxSizing: "border-box", marginBottom: 8 }}
            placeholder="Search catalog… (EL32, relay, ABB, servo)" value={q} onChange={(e) => setQ(e.target.value)} />
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: C.muted }}>MFR</span>
            <select value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)}
              style={{ ...S.railSelect, flex: 1 }}>
              <option value="all">All manufacturers</option>
              {brandList.map((b) => <option key={b} value={b}>{BRANDS[b]?.name || b}</option>)}
            </select>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: C.muted }}>SRC</span>
            <select value={srcFilter} onChange={(e) => setSrcFilter(e.target.value)}
              style={{ ...S.railSelect, flex: 1 }}
              title="Curated = hand-checked specs. ETG = the EtherCAT Technology Group directory import (representative specs)">
              <option value="all">All parts</option>
              <option value="curated">Curated catalog only</option>
              <option value="etg">ETG / EtherCAT directory only</option>
            </select>
          </div>
          {(() => {
            // A search or a manufacturer pick opens what it matched — but only
            // while that stays a sane number of rows. A one-letter query matches
            // most of the catalog, and expanding every company then paints
            // ~1500 buttons on each keystroke; past the limit the companies stay
            // closed with their counts, which is the more useful view anyway.
            const searching = !!q.trim() || brandFilter !== "all";
            const forced = searching && palView.total <= EXPAND_LIMIT;
            const anyHit = palView.cos.length > 0;
            const rows = palView.cos.map((co) => {
              const { cats, total } = co;
              const coOpen = forced || !!openGroups[co.brand];
              return (
                <div key={co.brand} style={{ marginBottom: 8 }}>
                  <button style={S.groupBtn}
                    onClick={() => setOpenGroups((o) => ({ ...o, [co.brand]: !o[co.brand] }))}>
                    <span style={{ ...S.groupDot, background: BRANDS[co.brand]?.c || "#5A6B7A" }} />
                    <span style={{ flex: 1, textAlign: "left" }}>{co.name}</span>
                    <span style={{ color: C.muted, fontWeight: 500 }}>{total} {coOpen ? "▾" : "▸"}</span>
                  </button>
                  {coOpen && cats.map((c) => {
                    const ck = `${co.brand}/${c.key}`;
                    // with one category there is nothing to choose between, so
                    // skip the extra click and show the parts directly
                    const catOpen = forced || cats.length === 1 || !!openGroups[ck];
                    return (
                      <div key={ck} style={{ marginLeft: 8 }}>
                        <button style={S.catBtn} onClick={() => setOpenGroups((o) => ({ ...o, [ck]: !o[ck] }))}>
                          <span style={{ ...S.catDot, background: FN[c.key]?.c || "#98A2AC" }} />
                          <span style={{ flex: 1, textAlign: "left" }}>{c.label}</span>
                          <span style={{ color: C.muted, fontWeight: 500 }}>{c.hits.length} {catOpen ? "▾" : "▸"}</span>
                        </button>
                        {catOpen && c.hits.map((id) => {
                          const d = byId[id];
                          return (
                            <button key={id} className="palItem" style={S.palItem} onClick={() => add(id)} title={d.desc || d.name}
                              draggable onDragStart={(e) => e.dataTransfer.setData("text/catid", id)}>
                              <span style={{ ...S.palStripe, background: FN[d.fn].c }} />
                              <span style={S.palId}>{id}</span>
                              <span style={S.palName}>{d.name}</span>
                              <span style={S.palPlus}>+</span>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              );
            });
            if (!anyHit) return (
              <div style={{ fontSize: 12, color: C.muted, padding: "6px 2px" }}>
                Nothing matches that search and filter combination.
              </div>
            );
            return (
              <>
                {searching && !forced && (
                  <div style={{ fontSize: 11, color: C.muted, margin: "-2px 0 8px", lineHeight: 1.4 }}>
                    {palView.total} matches in {palView.cos.length} {palView.cos.length === 1 ? "company" : "companies"} —
                    open one, or narrow the search to expand them automatically.
                  </div>
                )}
                {rows}
              </>
            );
          })()}
        </aside>

        <div style={{ display: "flex", flexDirection: "column", minWidth: 0, minHeight: 0 }}>
        <div style={{ display: "flex", gap: 4, padding: "6px 10px 0", background: C.bg }} role="tablist">
          {[["wiring", "Wiring"], ["panel", "Panel"]].map(([k, t]) => (
            <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)}
              style={{ ...S.btnGhost, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, ...(view === k ? { background: "#fff", fontWeight: 700 } : { opacity: 0.75 }) }}>{t}</button>
          ))}
        </div>
        <main style={{ ...S.stage, flex: 1, minHeight: 0, position: "relative" }} className="scroll"
          onWheel={(e) => { if (e.ctrlKey) { e.preventDefault(); setZoom((z) => clampZ(z * (e.deltaY < 0 ? 1.1 : 1 / 1.1))); } }}>
          {traceOn && view !== "panel" && (() => {
            const nm = (uid, pt) => { const p = layout.pos[uid]; return p ? `${p.d.id} ${p.geom.pts[pt]?.label ?? pt}` : uid; };
            return (
              <div style={{ position: "sticky", top: 8, left: 12, height: 0, zIndex: 7 }}>
                <div data-testid="trace-card" style={{ width: 300, background: "#fff", border: "1px solid #E9B7F0", borderRadius: 8, padding: "8px 10px", boxShadow: "0 2px 8px rgba(0,0,0,0.15)", fontSize: 12 }}>
                  <div style={{ fontWeight: 700, color: "#A21CAF", marginBottom: 4 }}>Signal trace</div>
                  {!traceRes ? <div style={{ color: C.muted }}>Click any clamp or port to follow its conductor. Esc clears.</div> : (
                    <>
                      <div>From <b>{nm(traceRes.start.uid, traceRes.start.pt)}</b></div>
                      <div style={{ color: C.muted, margin: "2px 0 6px" }}>
                        {traceRes.wires.size} wire{traceRes.wires.size === 1 ? "" : "s"}, {traceRes.points.length} point{traceRes.points.length === 1 ? "" : "s"}
                        {traceRes.contacts.length ? `, through ${traceRes.contacts.map((u) => layout.pos[u]?.d.id || u).join(", ")} (contacts, any state)` : ""}
                      </div>
                      {traceRes.chans.length ? traceRes.chans.map((c) => (
                        <div key={c.key} style={{ fontFamily: "ui-monospace,Consolas,monospace", fontSize: 11.5, background: "#FDF4FF", borderRadius: 4, padding: "3px 6px", marginBottom: 3 }}>
                          {layout.pos[c.uid]?.d.id} {c.r.toUpperCase()} {c.ch} → {c.address || "not mapped"} {c.tag ? `· ${c.tag}` : ""}
                        </div>
                      )) : <div style={{ color: C.muted }}>No I/O channel on this conductor.</div>}
                      <div style={{ marginTop: 6, color: C.muted, maxHeight: 90, overflow: "auto" }}>{traceRes.points.map((q) => nm(q.uid, q.pt)).join(" · ")}</div>
                    </>
                  )}
                </div>
              </div>
            );
          })()}
          <div style={{ position: "sticky", top: 8, height: 0, zIndex: 7, display: "flex", justifyContent: "flex-end", paddingRight: 12 }}>
            <div data-testid="zoom" style={{ display: "flex", gap: 2, alignItems: "center", background: "#fff", border: `1px solid ${C.line}`, borderRadius: 8, padding: 2, boxShadow: "0 1px 4px rgba(0,0,0,0.12)", height: 30 }}>
              <button style={{ ...S.btnGhost, padding: "2px 9px" }} title="Zoom out (Ctrl + wheel)" onClick={() => setZoom((z) => clampZ(z / 1.25))}>−</button>
              <span style={{ fontSize: 12, minWidth: 42, textAlign: "center" }}>{Math.round(zoom * 100)}%</span>
              <button style={{ ...S.btnGhost, padding: "2px 9px" }} title="Zoom in (Ctrl + wheel)" onClick={() => setZoom((z) => clampZ(z * 1.25))}>+</button>
              <button style={{ ...S.btnGhost, padding: "2px 9px" }} title="Back to 100%" onClick={() => setZoom(1)}>Fit</button>
            </div>
          </div>
          {view === "panel" && (() => {
            const ps = panelsOf(doc);
            const cur = ps.find((p) => p.id === panelId) || ps[0];
            const setPanels = (fn) => update((d) => { const { panel: _old, ...rest } = d; return { ...rest, panels: fn(panelsOf(d)) }; });
            const setCur = (fn) => setPanels((all) => all.map((p) => (p.id === cur.id ? fn(p) : p)));
            const opUids = free.filter((f) => DOOR_KINDS.has(byId[f.catId]?.kind)).map((f) => f.uid);
            const doorOf = doorAssign(ps, opUids);
            const plateOf = plateAssign(ps, free.filter((f) => PLATE_KINDS.has(byId[f.catId]?.kind)).map((f) => f.uid));
            const rp = { ...railPanelOf(doc, ps), ...Object.fromEntries(Object.entries({ ...doorOf, ...plateOf }).filter(([, v]) => v)) };
            const nameById = Object.fromEntries(ps.map((p) => [p.id, p.name]));
            const myRails = rails.map((r, i) => ({ r, n: i + 1 })).filter((x) => cur.rails.includes(x.r.id));
            return (
              <>
                <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", padding: "46px 16px 0" }} data-testid="panel-bar">
                  <span style={{ fontSize: 12, color: C.muted, marginRight: 4 }}>Panels</span>
                  {ps.map((p) => (
                    <button key={p.id} onClick={() => setPanelId(p.id)}
                      style={{ ...S.btnGhost, ...(p.id === cur.id ? S.btnOn : null) }}>{p.name} · {p.rails.length} rail{p.rails.length === 1 ? "" : "s"}</button>
                  ))}
                  <button style={S.btnGhost} onClick={() => { const np = nextPanel(ps); setPanels((all) => [...all, np]); setPanelId(np.id); }}>+ Add panel</button>
                  <span style={{ flex: 1 }} />
                  <input aria-label="Panel name" value={cur.name} maxLength={24} onChange={(e) => setCur((p) => ({ ...p, name: e.target.value }))}
                    style={{ ...S.btnGhost, width: 90 }} />
                  {ps.length > 1 && (
                    <button style={S.btnGhost} title="Remove this panel; its rails go back to the first panel"
                      onClick={() => { setPanels((all) => all.filter((p) => p.id !== cur.id)); setPanelId(null); }}>Remove panel</button>
                  )}
                </div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", padding: "8px 16px 0", fontSize: 12 }}>
                  <span style={{ color: C.muted }}>Rails in {cur.name}:</span>
                  {rails.map((r, i) => (
                    <label key={r.id} style={{ display: "flex", gap: 4, alignItems: "center" }}>
                      <input type="checkbox" data-testid={`panel-rail-${i}`} checked={cur.rails.includes(r.id)}
                        onChange={(e) => setPanels((all) => all.map((p) => ({ ...p,
                          rails: p.id === cur.id ? (e.target.checked ? [...p.rails, r.id] : p.rails.filter((x) => x !== r.id))
                            : p.rails.filter((x) => !(e.target.checked && x === r.id)) })))} />
                      Rail {i + 1}{rp[r.items[0]?.uid] && rp[r.items[0]?.uid] !== cur.id ? ` (in ${nameById[rp[r.items[0]?.uid]]})` : ""}
                    </label>
                  ))}
                </div>
                <PanelView inline zoom={zoomP} rails={myRails.map((x) => x.r)} railNos={myRails.map((x) => x.n)} wires={wires} free={free} pos={layout.pos} byId={byId}
                  fnColor={(d) => FN[d?.fn]?.c || "#7A828A"}
                  panel={cur} setPanel={setCur} pid={cur.id} panels={ps} doorOf={doorOf}
                  setOpDoor={(uid, pid, at) => setPanels((all) => setDoorOf(all, uid, pid, at))}
                  plateOf={plateOf} setDevPlate={(uid, pid, at) => setPanels((all) => setPlateOf(all, uid, pid, at))}
                  otherPanelOf={(uid) => (rp[uid] && rp[uid] !== cur.id ? nameById[rp[uid]] : null)}
                  enclId={cur.encl} setEncl={(id) => setCur((p) => ({ ...p, encl: id }))}
                  onClose={() => setView("wiring")} C={C} S={S} download={download} />
              </>
            );
          })()}
          <div style={{ display: view === "panel" ? "none" : "block" }}>
          {simOn && (meter.on || scope.on || hmiOn || machOn) && (
            <div style={{ position: "sticky", top: 0, height: 0, zIndex: 6 }}>
              {machOn && (
                <div style={{ position: "absolute", left: hmiOn ? 356 : 12, top: 10 }}>
                  <MachinePanel machine={doc.machine} sim={sim} onClose={() => setMachOn(false)}
                    devices={(doc.free || []).map((f) => ({ uid: f.uid, kind: byId[f.catId]?.kind, label: `${f.tag || byId[f.catId]?.id} (${f.uid})` }))}
                    setMachine={(machine) => setDoc((d) => ({ ...d, machine }))} />
                </div>
              )}
              {hmiOn && (
                <div style={{ position: "absolute", left: 12, top: 10 }}>
                  <HmiPanel hmi={doc.hmi} setHmi={(hmi) => setDoc((d) => { const { hmi: _h, ...rest } = d; return hmi ? { ...rest, hmi } : rest; })} sim={sim} onClose={() => setHmiOn(false)} />
                </div>
              )}
              {meter.on && (
                <div style={{ position: "absolute", right: 12, top: 10 }}>
                  <MeterPanel meter={meter} setMeter={setMeter} reading={sim.view?.meter} label={meterLabel} onClose={() => setMeter((m) => ({ ...m, on: false }))} />
                </div>
              )}
              {scope.on && (
                <div style={{ position: "absolute", right: meter.on ? 326 : 12, top: 10 }}>
                  <ScopePanel scope={scope} setScope={setScope} sim={sim} label={meterLabel} tags={scopeTags} onClose={() => setScope((s) => ({ ...s, on: false, pick: null }))} />
                </div>
              )}
            </div>
          )}
          <svg ref={svgRef} onContextMenu={(e) => { if (simOn) e.preventDefault(); }} xmlns="http://www.w3.org/2000/svg" width={layout.canvasW * zoomW} height={layout.canvasH * zoomW}
            viewBox={`0 0 ${layout.canvasW} ${layout.canvasH}`} style={{ display: "block" }}
            onDragOver={(e) => e.preventDefault()} onDrop={onCanvasDrop}
            onPointerMove={onCanvasPointerMove} onPointerUp={endCanvasDrag}
            onPointerLeave={() => { if (!cableDragRef.current) endCanvasDrag(); }}>
            <defs>
              <linearGradient id="railg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#F1F3F4" /><stop offset="0.22" stopColor="#C9CDD2" />
                <stop offset="0.5" stopColor="#AEB4BA" /><stop offset="0.78" stopColor="#C4C8CD" />
                <stop offset="1" stopColor="#8F959B" />
              </linearGradient>
              <linearGradient id="tbody" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={M.hL} /><stop offset="0.5" stopColor={M.h} /><stop offset="1" stopColor={M.hR} />
              </linearGradient>
              <linearGradient id="psbody" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#E2E5E8" /><stop offset="0.5" stopColor="#C9CDD1" /><stop offset="1" stopColor="#ADB2B7" />
              </linearGradient>
              <linearGradient id="cplrbody" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#E6E8EA" /><stop offset="0.6" stopColor="#DCDFE2" /><stop offset="1" stopColor="#CDD1D5" />
              </linearGradient>
              <linearGradient id="rjshield" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#EEF0F2" /><stop offset="1" stopColor="#B8BDC2" />
              </linearGradient>
              <linearGradient id="ybody" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={M.yL} /><stop offset="0.5" stopColor={M.y} /><stop offset="1" stopColor={M.yR} />
              </linearGradient>
              <linearGradient id="xbody" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#4FA6DE" /><stop offset="0.5" stopColor="#2B8ACB" /><stop offset="1" stopColor="#1F6FA6" />
              </linearGradient>
              <linearGradient id="mbody" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#F2F3F4" /><stop offset="0.35" stopColor="#D9DCDF" /><stop offset="0.7" stopColor="#C6CACE" /><stop offset="1" stopColor="#A9AEB3" />
              </linearGradient>
            </defs>

            {rails.map((rail, ri) => {
              const y = RAIL_TOP + ri * (TH + RAIL_GAP);
              const st = stats.perRail[ri];
              return (
                <g key={rail.id}>
                  <text x={RAIL_PAD_X} y={y - 26} fill={activeRail === ri ? C.ink : C.muted} fontSize="11.5"
                    fontWeight="700" style={{ cursor: "pointer" }} onClick={() => setActiveRail(ri)}>
                    RAIL {ri + 1}{activeRail === ri ? " ●" : ""}
                  </text>
                  <text x={RAIL_PAD_X + 70} y={y - 26} fill={st.over ? C.brand : C.muted} fontSize="10.5">
                    {st.mm} mm · E-bus {st.consume}/{st.supply} mA{st.over ? " — OVER" : ""}
                    {st.over && (
                      <tspan dx="8" fontWeight="700" textDecoration="underline" style={{ cursor: "pointer" }}
                        data-testid={`insert-feed-${ri}`} onClick={(e) => { e.stopPropagation(); insertFeed(st.over); }}>
                        ＋ Insert EL9410 before {byId[findTerm(st.over)?.inst.catId]?.id ?? "it"}
                      </tspan>
                    )}
                  </text>
                  {rails.length > 1 && (
                    <text x={layout.canvasW - RAIL_PAD_X} y={y - 26} fill={C.brand} fontSize="10.5" textAnchor="end"
                      style={{ cursor: "pointer" }} onClick={() => removeRail(ri)}>remove rail ✕</text>
                  )}
                  <rect x="8" y={y + RAIL_Y} width={layout.canvasW - 16} height="28" fill="url(#railg)" />
                  <rect x="8" y={y + RAIL_Y} width={layout.canvasW - 16} height="1.6" fill="#FAFBFC" />
                  <rect x="8" y={y + RAIL_Y + 26} width={layout.canvasW - 16} height="2" fill="#767C82" />
                  {Array.from({ length: Math.floor((layout.canvasW - 30) / 26) }).map((_, i) => (
                    <rect key={i} x={18 + i * 26} y={y + RAIL_Y + 9} width="12" height="10" rx="2.5" fill="#878D93" stroke="#6E747A" strokeWidth="0.6" />
                  ))}
                  {rail.items.length === 0 && (
                    <text x={layout.canvasW / 2} y={y + 140} fill={C.muted} fontSize="12" textAnchor="middle">
                      Empty rail — select it and add devices from the palette
                    </text>
                  )}
                  {routing === "duct" && <WireDuct x0={8} x1={layout.canvasW - 8} y={y + TH + DUCT_TOP} />}
                  {rail.items.map((inst) => (
                    <TerminalG key={inst.uid} inst={inst} layout={layout} selected={selected === inst.uid}
                      wireMode={wireMode} pending={pending} wiredPts={wiredPts} powered={poweredUids.has(inst.uid)}
                      sim={sv ? sv.term[inst.uid] || {} : null}
                      dragging={dragVis?.uid === inst.uid}
                      onSelect={() => { setSelected(inst.uid); setSelWire(null); }}
                      onDetail={() => setDetail(inst.uid)}
                      onDragStart={simOn ? null : (e) => startDragTerm(inst.uid, e)}
                      onPointDown={pointDown} onPointUp={pointUp}
                      onHover={(u, i) => setHover({ uid: u, pt: i })}
                      onLeave={() => setHover(null)} />
                  ))}
                  <BackplaneLayer rail={rail} y={y} layout={layout} fsoeActive={fsoeActive} />
                </g>
              );
            })}

            {showWires && wires.map((w, wi) => {
              if (cableCursor && cableDragRef.current?.move === w.id) return null;
              const A = absPoint(w.a.uid, w.a.pt), B = absPoint(w.b.uid, w.b.pt);
              if (!A || !B) return null;
              const t = wireById[w.type];
              // orthogonal route: run just below the LOWER of the two endpoints
              // (not all the way down to the rail) so wires stay near their
              // ports and cover as little of the devices as possible. Staggered
              // into thin lanes so parallel runs stay readable. Never route
              // deeper than the old rail-duct level.
              const near = Math.max(A.y, B.y) + 14 + (wi % 6) * 5;
              const ductY = Math.min(near, Math.max(A.duct, B.duct) + (wi % 6) * 5);
              // connector cables hang from their plugs in a soft curve
              const cab = cableLook(t, A, B);
              const path = cab ? cab.d
                : routing === "direct" ? `M ${A.x} ${A.y} L ${B.x} ${B.y}`
                : routing === "short" ? roundedPath([[A.x, A.y], [A.x, ductY], [B.x, ductY], [B.x, B.y]], 6)
                : fieldRoute(A, B, wi, ductY);
              const isSel = selWire === w.id;
              // FSoE telegrams ride only EtherCAT-capable cabling, and only
              // when the station has a working safety loop (I/O + logic).
              // Field wiring to a safe terminal is plain 24 V — never FSoE.
              const fsoe = t.ec && fsoeActive;
              // IO-Link segment: either endpoint is an IO-Link C/Q port → blink blue
              const iolink = [w.a, w.b].some((e2) => {
                const tp = layout.pos[e2.uid];
                return (tp?.geom.pts[e2.pt]?.label || "").includes("C/Q");
              });
              return (
                <g key={w.id} onClick={(e) => { e.stopPropagation(); setSelWire(w.id); setSelected(null); }} style={{ cursor: "pointer" }}>
                  <path d={path} fill="none" stroke="transparent" strokeWidth="12" />
                  {isSel && <path d={path} fill="none" stroke="#1C2126" strokeWidth={t.w + 4} opacity="0.25" />}
                  {traceRes?.wires.has(w.id) && <path d={path} fill="none" stroke="#D946EF" strokeWidth={t.w + 7} opacity="0.55" strokeLinecap="round" pointerEvents="none" />}
                  {t.ec && <path d={path} fill="none" stroke="#7FE2A9" strokeWidth={t.w + 4} opacity="0.45" strokeLinecap="round" />}
                  {sv && SIM_GLOW[sv.wires[w.id]] && (
                    <path d={path} fill="none" stroke={SIM_GLOW[sv.wires[w.id]]} strokeWidth={t.w + 5} opacity="0.42" strokeLinecap="round" pointerEvents="none" />
                  )}
                  {iolink && <path d={path} fill="none" stroke="#4AA3FF" strokeWidth={t.w + 4} opacity="0.4" strokeLinecap="round" />}
                  {t.shield && <path d={path} fill="none" stroke="#5F656C" strokeWidth={t.w + 2} />}
                  {cab && <CablePlug x={A.x} y={A.y} t={t} s={cab.sa} sock={A.sock} dir={A.dir} sw={A.sw} mot={A.mot} />}
                  {cab && <CablePlug x={B.x} y={B.y} t={t} s={cab.sb} sock={B.sock} dir={B.dir} sw={B.sw} mot={B.mot} />}
                  {cab ? <CableBody d={path} t={t} /> : <path d={path} fill="none" stroke={t.stroke} strokeWidth={t.w} strokeLinecap="round" strokeLinejoin="round" />}
                  {t.gnye && <path d={path} fill="none" stroke="#F2D703" strokeWidth={t.w} strokeLinecap="round" strokeDasharray="7 9" />}
                  {t.net === "fo" && <path d={path} fill="none" stroke="#FFFFFF" strokeWidth="1" strokeDasharray="5 5" opacity="0.8" />}
                  {iolink && (
                    <path d={path} fill="none" stroke="#2E8BFF" strokeWidth={t.w + 1} strokeDasharray="9 8" strokeLinecap="round">
                      <animate attributeName="opacity" values="0.95;0.1;0.95" dur="1.1s" repeatCount="indefinite" />
                    </path>
                  )}
                  {fsoe && (
                    <path d={path} fill="none" stroke="#F2C21E" strokeWidth={t.w + 1} strokeDasharray="10 8" strokeLinecap="round">
                      <animate attributeName="opacity" values="0.95;0.1;0.95" dur="1.1s" repeatCount="indefinite" />
                    </path>
                  )}
                  {!cab && <WireEnd x={A.x} y={A.y} t={t} />}
                  {!cab && <WireEnd x={B.x} y={B.y} t={t} />}
                  {w.label && (
                    <text x={(A.x + B.x) / 2} y={cab ? cab.midY + 14 : ductY - 5} fill={C.ink} fontSize="10" textAnchor="middle"
                      style={{ paintOrder: "stroke", stroke: "#EDEFF1", strokeWidth: 4 }}>{w.label}</text>
                  )}
                </g>
              );
            })}

            {/* free-placed components (PCs, panels, drives, field devices…) */}
            {free.map((f) => {
              const vis = freeVis?.uid === f.uid ? freeVis : null;
              const lay = vis
                ? { pos: { ...layout.pos, [f.uid]: { ...layout.pos[f.uid], x: vis.x, y: vis.y } } }
                : layout;
              return (
                <FreeCompG key={f.uid} inst={f} layout={lay} selected={selected === f.uid}
                  wireMode={wireMode} pending={pending} moving={moving.has(f.uid)}
                  sim={sv ? sv.dev[f.uid] || {} : null}
                  actuator={simOn && !!actuatorKind(layout.pos[f.uid]?.d)}
                  onSelect={() => { setSelected(f.uid); setSelWire(null); }}
                  onDragStart={simOn ? (e) => { if (actuate(f.uid, true)) e.stopPropagation(); } : (e) => startDragFree(f.uid, e)}
                  onPointDown={pointDown} onPointUp={pointUp}
                  onHover={(u, i) => setHover({ uid: u, pt: i })}
                  onLeave={() => setHover(null)} />
              );
            })}

            {/* live wire preview while picking the second point */}
            {wireMode && pending && wireCursor && (() => {
              const P = absPoint(pending.uid, pending.pt);
              if (!P) return null;
              return (
                <line x1={P.x} y1={P.y} x2={wireCursor.x} y2={wireCursor.y}
                  stroke="#1C2126" strokeWidth="1.6" strokeDasharray="6 5" opacity="0.55" pointerEvents="none" />
              );
            })()}

            {/* cables to free devices: drawn again above those devices, so the
                plug sits in the device's socket instead of behind its body */}
            {traceRes && (
              <g data-testid="trace-pts" pointerEvents="none">
                {traceRes.points.map((q) => {
                  const P = absPoint(q.uid, q.pt);
                  if (!P) return null;
                  const st = q.uid === traceRes.start.uid && q.pt === traceRes.start.pt;
                  return <circle key={`${q.uid}:${q.pt}`} cx={P.x} cy={P.y} r={st ? 9 : 7} fill="none" stroke="#C026D3" strokeWidth={st ? 3 : 2} />;
                })}
              </g>
            )}
            {showWires && wires.map((w) => {
              const t = wireById[w.type];
              if (!isCable(t)) return null;
              if (cableCursor && cableDragRef.current?.move === w.id) return null;
              const A = absPoint(w.a.uid, w.a.pt), B = absPoint(w.b.uid, w.b.pt);
              if (!A || !B || !(A.free || B.free)) return null;
              const cab = cableLook(t, A, B);
              return (
                <g key={`top-${w.id}`} pointerEvents="none">
                  <CablePlug x={A.x} y={A.y} t={t} s={cab.sa} sock={A.sock} dir={A.dir} sw={A.sw} mot={A.mot} />
                  <CablePlug x={B.x} y={B.y} t={t} s={cab.sb} sock={B.sock} dir={B.dir} sw={B.sw} mot={B.mot} />
                  <CableBody d={cab.d} t={t} />
                </g>
              );
            })}

            {/* a cable being dragged out of a point */}
            {cableCursor && cableDragRef.current && (() => {
              const P = absPoint(cableDragRef.current.a.uid, cableDragRef.current.a.pt);
              const src = resolveEnd(cableDragRef.current.a);
              if (!P || !src) return null;
              const mv = cableDragRef.current.move && wires.find((w) => w.id === cableDragRef.current.move);
              const t = wireById[mv ? mv.type : previewWireType(src.p)];
              const Q = { x: cableCursor.x, y: cableCursor.y, free: P.free, loose: !cableCursor.snap };
              const fits = cableDragRef.current.fits || [];
              const cab = cableLook(t, P, Q);
              return (
                <g pointerEvents="none" opacity="0.92">
                  {fits.map((q) => <circle key={`${q.uid}:${q.pt}`} cx={q.x} cy={q.y} r="13" fill="rgba(37,163,122,.12)" stroke="#25A37A" strokeWidth="1.6" strokeDasharray="4 3" />)}
                  {cab ? <CableBody d={cab.d} t={t} /> : (
                    <path d={`M ${P.x} ${P.y} Q ${(P.x + Q.x) / 2} ${Math.max(P.y, Q.y) + 30} ${Q.x} ${Q.y}`} fill="none" stroke={t.stroke} strokeWidth={t.w} strokeLinecap="round" />
                  )}
                  {cab ? <CablePlug x={P.x} y={P.y} t={t} s={cab.sa} sock={P.sock} dir={P.dir} sw={P.sw} mot={P.mot} /> : <WireEnd x={P.x} y={P.y} t={t} />}
                  {cab ? <CablePlug x={Q.x} y={Q.y} t={t} s={cab.sb} loose /> : <Ferrule x={Q.x} y={Q.y} />}
                </g>
              );
            })()}

            {/* drag ghost + insertion caret */}
            {dragVis && (() => {
              const railY = RAIL_TOP + dragVis.ri * (TH + RAIL_GAP);
              const items = dragVis.railItems;
              let caretX;
              if (dragVis.idx < items.length) {
                caretX = layout.pos[items[dragVis.idx].uid]?.x ?? RAIL_PAD_X;
              } else if (items.length) {
                const last = layout.pos[items[items.length - 1].uid];
                caretX = last ? last.x + last.geom.W + 2 : RAIL_PAD_X;
              } else {
                caretX = RAIL_PAD_X;
              }
              const dd = byId[findUidCat(rails, dragVis.uid)] || null;
              return (
                <g pointerEvents="none">
                  <line x1={caretX} y1={railY - 8} x2={caretX} y2={railY + TH + 8} stroke="#D71920" strokeWidth="2.5" strokeDasharray="6 4" />
                  <rect x={dragVis.x - 30} y={dragVis.y - 14} width="60" height="24" rx="5" fill="#1C2126" opacity="0.85" />
                  <text x={dragVis.x} y={dragVis.y + 2} fill="#fff" fontSize="9.5" textAnchor="middle" fontFamily="ui-monospace,monospace">
                    {dd ? dd.id : ""}
                  </text>
                </g>
              );
            })()}

            {hover && (() => {
              const t = layout.pos[hover.uid]; if (!t) return null;
              const p = t.geom.pts[hover.pt]; if (!p) return null;
              const x = t.x + p.x, y = t.y + p.y - (selected === hover.uid && !t.free ? 8 : 0);
              const txt = pointRole(t.d, p);
              const w = txt.length * 5.7 + 18;
              const bx = Math.max(4, Math.min(x - w / 2, layout.canvasW - w - 4));
              return (
                <g pointerEvents="none">
                  <rect x={bx} y={y - 38} width={w} height="19" rx="4" fill="#1C2126" opacity="0.93" />
                  <path d={`M ${x - 4} ${y - 19} l 4 5 l 4 -5 z`} fill="#1C2126" opacity="0.93" />
                  <text x={bx + w / 2} y={y - 24.5} fill="#fff" fontSize="9.5" textAnchor="middle" fontFamily="system-ui">{txt}</text>
                </g>
              );
            })()}
            {simOn && meter.on && [[meter.red, "#D71920", "V"], [meter.black, "#1C2126", "COM"]].map(([p, col, lb]) => {
              if (!p || meter.mode === "ma") return null;
              const q = absPoint(p.uid, p.pt); if (!q) return null;
              return (
                <g key={lb} pointerEvents="none">
                  <path d={`M ${q.x} ${q.y} l ${lb === "V" ? -14 : 14} -26`} stroke={col} strokeWidth="3" strokeLinecap="round" />
                  <circle cx={q.x} cy={q.y} r="4.5" fill={col} stroke="#fff" strokeWidth="1.5" />
                  <text x={q.x + (lb === "V" ? -16 : 16)} y={q.y - 30} fill={col} fontSize="9" fontWeight="700" textAnchor="middle" fontFamily="system-ui">{lb}</text>
                </g>
              );
            })}
            {simOn && meter.on && meter.mode === "ma" && meterWire && (() => {
              const a = absPoint(meterWire.a.uid, meterWire.a.pt), b = absPoint(meterWire.b.uid, meterWire.b.pt);
              if (!a || !b) return null;
              return <g pointerEvents="none">{[a, b].map((q, i) => <circle key={i} cx={q.x} cy={q.y} r="6" fill="none" stroke="#D71920" strokeWidth="2" strokeDasharray="3 2" />)}</g>;
            })()}
          </svg>
          </div>
        </main>
        {simOn && (
          <SimPanel sim={sim} code={sim.code} setCode={(code) => setPlc({ code })}
            lang={doc.plc?.lang || "ST"} setLang={(lang) => setPlc({ lang: lang === "ST" ? undefined : lang })}
            rungs={doc.plc?.ld || []} setRungs={(ld) => setPlc({ ld })}
            blocks={doc.plc?.fbd || []} setBlocks={(fbd) => setPlc({ fbd })}
            chart={doc.plc?.sfc} setChart={(sfc) => setPlc({ sfc })}
            runtimeId={doc.plc?.runtime} setRuntime={(runtime) => setPlc({ runtime: runtime || undefined })}
            onReset={() => setPlc({ code: undefined })}
            faults={doc.sim?.faults || []} setFaults={setFaults} faultTargets={faultTargets}
            workorder={doc.workorder || null}
            onReport={(guess) => {
              const r = reportFault(doc.sim?.faults || [], doc.workorder, guess, undefined, lotoState.isolated && lotoState.locked && lotoState.proven);
              setDoc((d) => ({ ...d, sim: { ...(d.sim || {}), faults: r.faults }, workorder: r.workorder }));
              return r.hit;
            }}
            onAuthor={(title, symptom) => setDoc((d) => ({ ...d, workorder: authorWorkOrder(title, symptom, d.sim?.faults || []) }))}
            onEndWorkOrder={() => {
              const done = !!doc.workorder?.doneAt;
              setDoc((d) => { const { workorder: _w, ...rest } = d; return rest; });
              showFlash(done ? "Work order closed" : "Work order abandoned: the remaining faults are listed in the Faults tab");
            }}
            locks={doc.sim?.locks || []} setLocks={setLocks} disconnects={disconnects}
            meterOn={meter.on} toggleMeter={() => setMeter((m) => ({ ...m, on: !m.on }))}
            hmiOn={hmiOn} toggleHmi={() => setHmiOn((x) => !x)}
            machOn={machOn} toggleMachine={() => setMachOn((x) => !x)}
            scopeOn={scope.on} toggleScope={() => setScope((s) => ({ ...s, on: !s.on, pick: null }))} />
        )}
        </div>

        <aside style={S.side} className="scroll">
          <section style={S.card}>
            <div style={S.cardHead}>Station summary</div>
            <div style={S.ioGrid}>
              <IoStat label="DI" v={stats.di} c={FN.di.c} />
              <IoStat label="DO" v={stats.do_} c={FN.do.c} />
              <IoStat label="AI" v={stats.ai} c={FN.ai.c} />
              <IoStat label="AO" v={stats.ao} c={FN.ao.c} />
            </div>
            {stats.perRail.map((st, i) => (
              <div key={i} style={{ marginBottom: 8 }}>
                <div style={S.meterTop}>
                  <span>Rail {i + 1} E-bus</span>
                  <span style={{ color: st.over ? C.brand : C.ink, fontVariantNumeric: "tabular-nums" }}>{st.consume} / {st.supply} mA</span>
                </div>
                <div style={S.meterTrack}>
                  <div style={{ ...S.meterFill, width: st.supply ? `${Math.min(100, (st.consume / st.supply) * 100)}%` : "0%", background: st.over ? C.brand : "#25A37A" }} />
                </div>
              </div>
            ))}
            <div style={S.factRow}><span>Wires</span><b>{wires.length}</b></div>
          </section>

          <section style={S.card}>
            <div style={S.cardHead}>
              Validation
              {issues.length > 0 && (
                <span style={{ fontWeight: 700, textTransform: "none", letterSpacing: 0 }}>
                  {nErr > 0 && <span style={{ color: C.brand }}>{nErr} error{nErr > 1 ? "s" : ""}</span>}
                  {nErr > 0 && nWarn > 0 && " · "}
                  {nWarn > 0 && <span style={{ color: "#B7791F" }}>{nWarn} warning{nWarn > 1 ? "s" : ""}</span>}
                </span>
              )}
            </div>
            {issues.length === 0 ? (
              <p style={{ color: "#25A37A", fontSize: 13, margin: 0 }}>✓ No issues — structure, E-bus, power contacts and wiring check out.</p>
            ) : (
              <div className="scroll" style={{ maxHeight: 190, overflowY: "auto", display: "flex", flexDirection: "column", gap: 7 }}>
                {issues.map((it, i) => (
                  <div key={i} style={{ display: "flex", gap: 7, fontSize: 11.5, lineHeight: 1.4 }}>
                    <span style={{ color: it.level === "error" ? C.brand : "#B7791F", fontWeight: 800, flex: "0 0 auto" }}>
                      {it.level === "error" ? "✕" : "⚠"}
                    </span>
                    <span>{it.rail != null && <b>Rail {it.rail + 1}: </b>}{it.msg}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section style={S.card}>
            <div style={S.cardHead}>{selWire ? "Wire" : selD ? "Device" : "Inspector"}</div>
            {selWire && wireOf(selWire) ? (() => {
              const w = wireOf(selWire), t = wireById[w.type];
              return (
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <WireSwatch type={w.type} big />
                    <div style={{ fontSize: 12.5, fontWeight: 600 }}>{t.name}</div>
                  </div>
                  <div style={{ fontSize: 12, color: C.muted, marginBottom: 10 }}>{ptName(w.a)} → {ptName(w.b)}</div>
                  {(() => {
                    const A = resolveEnd(w.a), B = resolveEnd(w.b);
                    const opts = (A && B ? feasibleWireIds(A, B) : []).filter((t2) => t2 !== w.type);
                    if (!opts.length) return null;
                    return (
                      <div style={{ marginBottom: 10 }}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: C.muted, marginBottom: 5 }}>Change cable (compatible only):</div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                          {opts.map((t2) => (
                            <button key={t2} onClick={() => setWireTypeOf(w.id, t2)}
                              style={{ ...S.wireChip, outline: "1px solid " + C.line }}>
                              <WireSwatch type={t2} />
                              <span style={{ fontSize: 11, textAlign: "left" }}>{wireById[t2].name}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                  <input className="wireInput" style={{ ...S.wireInput, width: "100%", boxSizing: "border-box" }}
                    placeholder="Signal / wire label" value={w.label}
                    onChange={(e) => setWireLabel(w.id, e.target.value)} />
                  <div style={S.inspBtns}>
                    <button style={{ ...S.btnMini, color: C.brand, border: "1px solid #F3C7C9" }} onClick={() => deleteWire(w.id)}>Delete wire</button>
                  </div>
                </div>
              );
            })() : selD ? (
              <div>
                <div style={S.inspHead}>
                  <span style={{ ...S.inspTag, background: FN[selD.fn].c }} />
                  <div>
                    <div style={S.inspId}>{resolveId(selD, selLoc?.inst || selFree)}</div>
                    <div style={S.inspName}>{(BRANDS[selD.brand]?.name || "")} · {selD.name}</div>
                  </div>
                </div>
                {selD.etg && (
                  <div style={S.etgNote}>
                    <b>ETG directory entry — {selD.etg}.</b> {selD.family
                      ? "This is a product family, not an orderable part number — pick the exact model from the vendor."
                      : "Part number as listed in the directory."}
                    {" "}Size, channel count and pinout are representative defaults, not the vendor's data sheet.
                    {selD.etgCert
                      ? " Listed as certified in the ETG product guide."
                      : " Certification status is not listed in the ETG product guide (the guide is incomplete; this is not a statement that the product is uncertified)."}
                  </div>
                )}
                {/* a directory part's description only repeats the note above */}
                {selD.desc && !selD.etg && <div style={S.inspDesc}>{selD.desc}</div>}
                <div style={S.inspMeta}>
                  <span>{FN[selD.fn].label}</span>
                  <span>{selD.free ? "free-placed — drag to move" : `${selD.ebus > 0 ? `+${selD.ebus}` : selD.ebus} mA E-bus`}</span>
                </div>
                {simOn && (() => {
                  const uid = selLoc?.inst.uid || selFree?.uid;
                  const ch = (sim.station?.chans || []).filter((c) => c.uid === uid && c.tag);
                  if (!ch.length) return null;
                  return (
                    <div style={{ marginTop: 10 }} data-testid="insp-tags">
                      <div style={{ fontSize: 11, fontWeight: 600, color: C.muted, marginBottom: 5 }}>Live tags (right-click a clamp to force):</div>
                      {ch.map((c) => {
                        const v = sim.view?.io?.[c.key], f = sim.forces[c.key];
                        const dig = c.r === "di" || c.r === "do";
                        return (
                          <div key={c.key} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontFamily: "ui-monospace,Consolas,monospace", fontSize: 11.5, padding: "1px 4px", background: f !== undefined ? "#FFF6E0" : undefined }}>
                            <span>{c.tag}</span>
                            <span style={{ fontWeight: 700, color: dig ? (v ? "#16A34A" : C.muted) : C.ink }}>
                              {dig ? (v ? "TRUE" : "FALSE") : (v ?? 0)}{f !== undefined ? " (forced)" : ""}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
                {selD.variants && (
                  <div style={{ marginTop: 10 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: C.muted, marginBottom: 5 }}>Variant:</div>
                    <select className="wireInput" style={{ ...S.wireInput, width: "100%", boxSizing: "border-box" }}
                      value={(selLoc?.inst || selFree)?.variant || selD.variants[0].s}
                      onChange={(e) => setVariant(selected, e.target.value)}>
                      {selD.variants.map((v) => (
                        <option key={v.s} value={v.s}>{v.pn || `-${v.s}`} — {v.d}</option>
                      ))}
                    </select>
                  </div>
                )}
                {selLoc && selD.idSwitch && (
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10 }}>
                    <span style={{ fontSize: 12, fontWeight: 600 }}>Station ID switch</span>
                    <input type="number" min="0" max="4095" value={selLoc.inst.idNum ?? 1}
                      onChange={(e) => setIdNum(selected, +e.target.value)}
                      className="wireInput" style={{ ...S.wireInput, width: 76 }} />
                  </div>
                )}
                {selLoc && (
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10 }}>
                    <span style={{ fontSize: 12, fontWeight: 600 }}>Gap before</span>
                    <input type="number" min="0" max="200" step="2" value={selLoc.inst.gap ?? 0}
                      onChange={(e) => setGap(selected, +e.target.value)}
                      className="wireInput" style={{ ...S.wireInput, width: 72 }} />
                    <span style={{ fontSize: 11, color: C.muted }}>mm — separates a new group on this rail</span>
                  </div>
                )}
                {selFree && SENSOR_KINDS.has(selD.kind) && (
                  <div style={{ marginTop: 10 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: C.muted, marginBottom: 5 }}>Connection style (affects auto-cable):</div>
                    <div style={{ display: "flex", gap: 6 }}>
                      {[["m12", "M12 connector"], ["braid", "Braided pigtail"]].map(([v, lb]) => (
                        <button key={v}
                          style={{ ...S.btnMini, ...((selFree.cbl || "m12") === v ? { background: C.ink, color: "#fff", border: `1px solid ${C.ink}` } : null) }}
                          onClick={() => update((dd) => ({ ...dd, free: (dd.free || []).map((f) => (f.uid === selected ? { ...f, cbl: v } : f)) }))}>
                          {lb}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div style={S.inspBtns}>
                  {selLoc && <button style={S.btnMini} onClick={() => move(selected, -1)}>◀ Move</button>}
                  {selLoc && <button style={S.btnMini} onClick={() => move(selected, +1)}>Move ▶</button>}
                  <button style={S.btnMini} onClick={() => duplicate(selected)}>⧉ Dup</button>
                  <button style={{ ...S.btnMini, color: C.brand, border: "1px solid #F3C7C9" }} onClick={() => remove(selected)}>Remove</button>
                </div>
                <div style={S.inspBtns}>
                  {selLoc && <button style={S.btnMini} onClick={() => setDetail(selected)}>🔍 Detail view</button>}
                  <a href={selD.url
                      ? selD.url
                      : selD.brand === "beckhoff"
                        ? `https://www.beckhoff.com/en-us/search-results/?q=${encodeURIComponent(selD.id)}`
                        : `https://duckduckgo.com/?q=${encodeURIComponent((BRANDS[selD.brand]?.name || "") + " " + selD.id)}`}
                    target="_blank" rel="noreferrer"
                    style={{ ...S.btnMini, textDecoration: "none", textAlign: "center", lineHeight: 1.4 }}>
                    {selD.url ? "ethercat.org ↗" : selD.brand === "beckhoff" ? "beckhoff.com ↗" : "web ↗"}
                  </a>
                </div>
                {selLoc && rails.length > 1 && (
                  <div style={{ marginTop: 8 }}>
                    <select style={{ ...S.railSelect, width: "100%" }} value={selLoc.ri}
                      onChange={(e) => moveToRail(selected, +e.target.value)}>
                      {rails.map((_, i) => <option key={i} value={i}>On Rail {i + 1}</option>)}
                    </select>
                  </div>
                )}
              </div>
            ) : (
              <p style={{ color: C.muted, fontSize: 13, margin: 0 }}>
                Select a terminal or a wire. Toggle the <b>Wire tool</b> and click two clamp points to run a wire — across rails too.
              </p>
            )}
          </section>

          <section style={S.card}>
            <div style={S.cardHead}>Wire list</div>
            {wires.length === 0 ? <p style={{ color: C.muted, fontSize: 13, margin: 0 }}>No wires yet.</p> : (
              <div className="scroll" style={{ maxHeight: 150, overflowY: "auto", display: "flex", flexDirection: "column", gap: 5 }}>
                {wires.map((w) => (
                  <button key={w.id} onClick={() => { setSelWire(w.id); setSelected(null); setShowWires(true); }}
                    style={{ ...S.wireRowBtn, outline: selWire === w.id ? `2px solid ${C.ink}` : "1px solid " + C.line }}>
                    <WireSwatch type={w.type} />
                    <span style={{ fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {w.label || `${ptName(w.a)} → ${ptName(w.b)}`}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section style={S.card}>
            <div style={S.cardHead}>Bill of materials<button style={S.copyBtn} onClick={copyBom}>{copied ? "Copied" : "Copy"}</button></div>
            {!bom ? <p style={{ color: C.muted, fontSize: 13, margin: 0 }}>Nothing yet.</p>
              : <textarea className="scroll" readOnly style={S.bomBox} value={bom} />}
          </section>

          {spare.rows.length > 0 && (
            <section style={S.card} data-testid="spare">
              <div style={S.cardHead}>Spare capacity
                <button style={S.copyBtn} onClick={() => navigator.clipboard?.writeText(spareText(spare)).catch(() => {})}>Copy</button>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
                {["di", "do", "ai", "ao"].filter((k) => spare.total[k].used + spare.total[k].free).map((k) => (
                  <span key={k} style={{ fontSize: 11.5, padding: "2px 8px", borderRadius: 10, background: C.bg, border: `1px solid ${C.line}` }}>
                    <b>{k.toUpperCase()}</b> {spare.total[k].free} free of {spare.total[k].used + spare.total[k].free}
                  </span>
                ))}
              </div>
              <div className="scroll" style={{ maxHeight: 150, overflowY: "auto", fontSize: 11.5, fontFamily: "ui-monospace,monospace" }}>
                {spare.rows.map((r) => (
                  <div key={r.uid} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "1px 0" }}>
                    <span>{r.id}</span>
                    <span style={{ color: C.muted }}>{Object.entries(r.by).map(([k, v]) => `${k.toUpperCase()} ${v.free}/${v.used + v.free}`).join("  ")}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>

      {benchOpen && (
        <div style={S.modalWrap} onClick={() => setBenchOpen(false)}>
          <div data-testid="benches" style={{ ...S.modal, width: 620, maxWidth: "94vw" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ ...S.inspId, fontSize: 16 }}>Starter benches</span>
              <button style={S.btnGhost} onClick={() => setBenchOpen(false)}>&#10005; Close</button>
            </div>
            <div style={{ fontSize: 12, color: C.muted, marginBottom: 10 }}>Wired and programmed, ready for Simulate. Opening one replaces the canvas (Undo brings yours back).</div>
            <div style={{ fontWeight: 700, fontSize: 12, color: C.muted, margin: "4px 0 6px" }}>BENCHES</div>
            {BENCHES.map((b) => (
              <div key={b.id} style={{ border: `1px solid ${C.line}`, borderRadius: 8, padding: "10px 12px", marginBottom: 8, display: "flex", gap: 12, alignItems: "center" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{b.title}</div>
                  <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{b.blurb}</div>
                </div>
                <button data-testid={`bench-open-${b.id}`} style={S.btnGhost} onClick={() => { openDoc(sanitizeDoc(buildDoc(b.spec, byId))); setBenchOpen(false); showFlash(`Opened ${b.title}`); }}>Open</button>
              </div>
            ))}
            <div style={{ fontWeight: 700, fontSize: 12, color: C.muted, margin: "12px 0 6px" }}>WORK ORDERS · find the hidden fault</div>
            {WORK_ORDERS.map((w) => (
              <div key={w.id} style={{ border: `1px solid ${C.line}`, borderRadius: 8, padding: "10px 12px", marginBottom: 8, display: "flex", gap: 12, alignItems: "center" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{w.title}</div>
                  <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{w.symptom}</div>
                </div>
                <button data-testid={`wo-start-${w.id}`} style={S.btnGhost} onClick={() => { openDoc(sanitizeDoc(workOrderDoc(w, byId))); setBenchOpen(false); showFlash(`${w.title}: start Simulate, the Work order tab has the details`); }}>Start</button>
              </div>
            ))}
          </div>
        </div>
      )}
      {ckOpen && (
        <CheckoutModal rows={ckRows} results={doc.checkout || {}} setCheck={setCheck} project={projName}
          simOn={simOn} live={sim.view?.io || {}} forces={sim.forces || {}}
          onForce={(key) => { const f = sim.forces[key]; sim.setForce(key, f === undefined ? true : f === true ? false : null); }}
          onClose={() => setCkOpen(false)} />
      )}
      {amlOpen && <AmlModal model={aml} vars={amlVars} setVars={setAmlVars} onSave={exportAml} onClose={() => setAmlOpen(false)} />}
      {diagOpen && <DiagramModal rails={rails} free={free} wires={wires} layout={layout} onClose={() => setDiagOpen(false)} />}
      {topoOpen && <TopologyModal rails={rails} free={free} wires={wires} pos={layout.pos} onClose={() => setTopoOpen(false)} />}
      {catOpen && (
        <>
          <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true"><FaceDefs /></svg>
          <CataloguePage tree={palTree} byId={byId} Picture={PartPicture} pointsOf={partPoints}
            target={`rail ${activeRail + 1}`} onAdd={add} onClose={() => setCatOpen(false)} />
        </>
      )}
      {aboutOpen && <AboutModal onClose={() => setAboutOpen(false)} />}
      {projOpen && (
        <ProjectsModal library={library} current={projName} doc={doc}
          onSave={libSave} onOpen={libOpen} onDelete={libDelete} onRename={libRename}
          onClose={() => setProjOpen(false)} />
      )}

      {/* zoomed terminal detail view (double-click a terminal or 🔍 Detail) */}
      {detailD && detailLoc && (() => {
        const d = detailD;
        const inst = detailLoc.inst;
        const geom = pointGeom(d);
        const fakeLayout = { pos: { [inst.uid]: { x: 0, y: 0, d, geom, ri: 0 } } };
        const scale = 1.8;
        return (
          <div style={S.modalWrap} onClick={() => setDetail(null)}>
            <div style={S.modal} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <div>
                  <span style={{ ...S.inspId, fontSize: 17 }}>{d.id}</span>
                  <span style={{ color: C.muted, fontSize: 13, marginLeft: 10 }}>{d.name}</span>
                </div>
                <button style={S.btnGhost} onClick={() => setDetail(null)}>✕ Close</button>
              </div>
              <div style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>
                <svg width={geom.W * scale + 24} height={TH * scale + 64} style={{ flex: "0 0 auto" }}>
                  <g transform={`translate(12, 52) scale(${scale})`}>
                    <TerminalG inst={inst} layout={fakeLayout} selected={false} wireMode={false}
                      pending={null} wiredPts={new Set()}
                      onSelect={() => {}} onPointDown={() => {}} onPointUp={() => {}} onHover={() => {}} onLeave={() => {}} />
                  </g>
                </svg>
                <div style={{ minWidth: 260, maxWidth: 380 }}>
                  {d.desc && <p style={{ fontSize: 13, marginTop: 0 }}>{d.desc}</p>}
                  <div style={S.inspMeta}>
                    <span>{FN[d.fn].label}</span>
                    <span>{d.w} mm · {d.ebus > 0 ? `+${d.ebus}` : d.ebus} mA E-bus</span>
                  </div>
                  {geom.pts.length > 0 && (
                    <table style={{ borderCollapse: "collapse", width: "100%", marginTop: 12, fontSize: 12 }}>
                      <thead>
                        <tr style={{ textAlign: "left", color: C.muted }}>
                          <th style={S.tCell}>Pt</th><th style={S.tCell}>Assignment{d.pinout ? " (verified)" : " (approx.)"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {geom.pts.map((p, i) => (
                          <tr key={i}>
                            <td style={{ ...S.tCell, fontFamily: "ui-monospace,monospace", fontWeight: 700 }}>{p.label}</td>
                            <td style={S.tCell}>{pointRole(d, p)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  <a href={`https://www.beckhoff.com/en-us/search-results/?q=${encodeURIComponent(d.id)}`}
                    target="_blank" rel="noreferrer" style={{ display: "inline-block", marginTop: 12, fontSize: 12.5, color: C.brand }}>
                    Look up {d.id} on beckhoff.com ↗
                  </a>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

// wire endpoint glyph — shows the connector type (RJ45/SC/VL plug, M8/M12 screw)
// ---- realistic connector cables ------------------------------------------
// Connector cables (RJ45, M8, M12, fibre, PC plugs, D-sub) hang from their
// plugs: the cable leaves each plug downwards and sags between them. Field
// wiring keeps the orthogonal duct routing.
const isCable = (t) => !!t?.conn;
// plug scale at a point: free devices have small sockets
const plugScale = (P) => (P.loose ? (P.free ? 0.62 : 1) : P.free ? 0.5 : P.ps || 1);
// where the cable leaves the plug: from the boot facing the viewer (centre of
// a front socket), sideways out of an angled EC slot, or below a loose plug
function cableExit(P, s) {
  if (P.loose) return { x: P.x, y: P.y + 22 * s };
  if (P.sock === "ang") return { x: P.x + P.dir * (P.sw / 2 + 13), y: P.y + 1 };
  if (P.sock === "jack") return { x: P.x + 5 * s, y: P.y + 1 * s };
  if (P.sock === "jackL") return { x: P.x - 5 * s, y: P.y + 1 * s };
  if (P.sock === "mot") {
    // straight out of the plug, over in a curve, and down beside the motor
    const x = P.x + P.mot.l + 22, y = P.y + 22, q = (u, v) => `${+u.toFixed(1)} ${+v.toFixed(1)}`;
    const p = [q(x - 22, P.y), q(x - 9, P.y), q(x, P.y + 9), q(x, y)];
    return { x, y, out: `M ${p[0]} C ${p[1]}, ${p[2]}, ${p[3]}`, back: `C ${p[2]}, ${p[1]}, ${p[0]}`, floor: P.duct };
  }
  return { x: P.x, y: P.y };
}
function cableLook(t, A, B) {
  if (!isCable(t)) return null;
  // an AX bridge is no cable: a flat bar that slides across from one module to
  // the next, whose ends the modules' own pictures already show
  if (t.id === "axb") { const sg = B.x >= A.x ? 1 : -1; return { d: `M ${A.x - 9 * sg} ${A.y} L ${B.x + 9 * sg} ${B.y}`, sa: 1, sb: 1, midY: Math.max(A.y, B.y) }; }
  const sa = plugScale(A), sb = plugScale(B);
  const a = cableExit(A, sa), b = cableExit(B, sb);
  const dx = b.x - a.x, sg = dx >= 0 ? 1 : -1;
  const from = a.out || `M ${a.x} ${a.y}`, to = b.back || "";
  // ports nearly above one another: a soft loop bowed to the side
  if (Math.abs(dx) < 30) {
    const k = Math.min(120, 30 + Math.abs(b.y - a.y) * 0.3), bow = (46 - Math.abs(dx)) * sg;
    return { d: `${from} C ${a.x + bow} ${a.y + k}, ${b.x + bow} ${b.y + k}, ${b.x} ${b.y} ${to}`, sa, sb, midY: Math.max(a.y, b.y) + 0.75 * k };
  }
  // otherwise the cable hangs straight down from each plug and runs level
  // below the lower one, with rounded bends (no slanted runs across devices)
  const low = Math.max(a.floor || a.y + 34, b.floor || b.y + 34), r = 12;
  const d = `${from} V ${low - r} Q ${a.x} ${low} ${a.x + sg * r} ${low} H ${b.x - sg * r} Q ${b.x} ${low} ${b.x} ${low - r} V ${b.y} ${to}`;
  return { d, sa, sb, midY: low };
}
// the cable type a drag preview shows, before the far end is known
function previewWireType(p) {
  const k = String(p?.port || "");
  if (!k) return "bu";
  if (k.includes("m8")) return "ecm8";
  if (k.includes("m12")) return "ecm12";
  if (k === "fo") return "fog";
  if (k === "axb") return "axb";
  if (k.startsWith("dsub")) return "fbus";
  if (k === "usb") return "usb";
  if (k === "hdmi") return "hdmi";
  if (k === "dp") return "dp";
  if (k === "dvi") return "dvi";
  return "cat5e";
}
const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
};
// round jacket: soft shadow, darker edge, the colour, a highlight
function CableBody({ d, t }) {
  const w = t.w + 1.8;
  return (
    <g>
      <path d={d} fill="none" stroke="#000" strokeOpacity="0.16" strokeWidth={w + 2} strokeLinecap="round" transform="translate(1.6 2.2)" />
      <path d={d} fill="none" stroke={shade(t.stroke, 0.62)} strokeWidth={w + 1.4} strokeLinecap="round" />
      <path d={d} fill="none" stroke={t.stroke} strokeWidth={w} strokeLinecap="round" />
      <path d={d} fill="none" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth={Math.max(1, w * 0.28)} strokeLinecap="round" transform={`translate(${-w * 0.22} 0)`} />
    </g>
  );
}
// boot / strain relief below a plug, narrowing into the cable
function Boot({ top, wTop, len, wEnd, fill }) {
  return (
    <g>
      <path d={`M ${-wTop / 2} ${top} L ${wTop / 2} ${top} L ${wEnd / 2} ${top + len} L ${-wEnd / 2} ${top + len} Z`} fill={fill} stroke={shade(fill, 0.6)} strokeWidth="0.6" />
      {[0.35, 0.55, 0.75].map((f) => {
        const hw = (wTop + (wEnd - wTop) * f) / 2 - 1;
        return <line key={f} x1={-hw} x2={hw} y1={top + len * f} y2={top + len * f} stroke="#000" strokeOpacity="0.22" strokeWidth="0.6" />;
      })}
    </g>
  );
}
// the plug seen from the front, sitting in its socket; loose = held at the
// cursor while dragging (contacts showing)
function CablePlug({ x, y, t, s = 1, loose = false, sock = "small", dir = 0, sw = 0, mot = null }) {
  if (t.id === "axb") return null;
  const cw = t.w + 1.8;
  if (!loose && mot) return <MotorPlug x={x} y={y} mot={mot} cw={cw} />;
  const boot = t.conn === "rj45" ? t.stroke : "#2A2D31";
  if (!loose) return <SeatedPlug x={x} y={y} t={t} s={s} sock={sock} dir={dir} sw={sw} cw={cw} boot={boot} />;
  let body;
  if (t.conn === "rj45") {
    body = (
      <g>
        <rect x="-13" y="-11" width="26" height="20" rx="2" fill="#DCE6EC" fillOpacity="0.88" stroke="#8FA3B3" strokeWidth="0.7" />
        {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={-10.6 + i * 2.9} y="-9.6" width="1.4" height="5" fill="#C9A23A" />)}
        <rect x="-5" y="1" width="10" height="6" rx="1" fill="#C5D2DB" stroke="#8FA3B3" strokeWidth="0.5" />
        <Boot top={8} wTop={16} len={14} wEnd={cw + 1} fill={boot} />
      </g>
    );
  } else if (t.conn === "m8" || t.conn === "m12") {
    const r = t.conn === "m8" ? 7 : 9.5;
    body = (
      <g>
        <circle r={r} fill="#A7ADB3" stroke="#5E6368" strokeWidth="0.9" />
        <circle r={r - 1.4} fill="none" stroke="#7D8389" strokeWidth="1.6" strokeDasharray="1.2 1.2" />
        <circle r={r * 0.45} fill="#2A2D31" />
        {loose && [0, 1, 2, 3].map((i) => <circle key={i} cx={Math.cos(i * 1.57 + 0.78) * r * 0.24} cy={Math.sin(i * 1.57 + 0.78) * r * 0.24} r="0.8" fill="#C9A23A" />)}
        <Boot top={r - 1} wTop={r * 1.3} len={14} wEnd={cw + 1} fill={boot} />
      </g>
    );
  } else if (t.conn === "sc" || t.conn === "vl") {
    body = (
      <g>
        <rect x="-11" y="-8" width="22" height="15" rx="1.5" fill={t.conn === "sc" ? "#2F7FC1" : "#3A3F45"} stroke="#1E2124" strokeWidth="0.6" />
        <circle cx="-5" cy="-1" r="2.2" fill="#F2F4F5" /><circle cx="5" cy="-1" r="2.2" fill="#F2F4F5" />
        <Boot top={7} wTop={12} len={14} wEnd={cw + 1} fill={boot} />
      </g>
    );
  } else if (t.conn === "dsub") {
    body = (
      <g>
        <path d="M -15 -9 L 15 -9 L 12 9 L -12 9 Z" fill="#4A5058" stroke="#23272B" strokeWidth="0.7" />
        <circle cx="-12.5" cy="0" r="1.6" fill="#C9CDD2" /><circle cx="12.5" cy="0" r="1.6" fill="#C9CDD2" />
        <Boot top={9} wTop={14} len={13} wEnd={cw + 1} fill={boot} />
      </g>
    );
  } else {
    body = (
      <g>
        <rect x="-9" y="-6" width="18" height="11" rx="1.5" fill="#B8BEC4" stroke="#6E747A" strokeWidth="0.7" />
        <rect x="-6" y="-3.5" width="12" height="5" fill="#2A2D31" />
        <Boot top={5} wTop={14} len={13} wEnd={cw + 1} fill={boot} />
      </g>
    );
  }
  return <g transform={`translate(${x} ${y}) scale(${s})`} pointerEvents="none">{body}</g>;
}
/* the plug of a motor cable, seen from the side in line with the motor's
 * connector: coupling nut (it covers the connector's sleeve), an orange band,
 * the black grip and the boot */
function MotorPlug({ x, y, mot, cw }) {
  const { d, l, over } = mot, r = d / 2, nut = l * 0.26, grip = l * 0.74;
  const tube = (a, b, ra, rb, fill) => (
    <g>
      <path d={`M${a} ${-ra}L${b} ${-rb}V${rb}L${a} ${ra}Z`} fill={fill} stroke={shade(fill, 0.5)} strokeWidth="0.6" strokeLinejoin="round" />
      <path d={`M${a + 0.5} ${-ra * 0.5}L${b - 0.5} ${-rb * 0.5}`} stroke="#FFFFFF" strokeWidth={ra * 0.36} opacity={fill === "#B4B9BD" ? 0.75 : 0.28} />
      <path d={`M${a + 0.5} ${ra * 0.74}L${b - 0.5} ${rb * 0.74}`} stroke="#000" strokeWidth={ra * 0.44} opacity="0.24" />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      {tube(grip, l, r * 0.7, cw / 2 + 0.6, "#2E3235")}
      {tube(nut, grip, r * 0.9, r * 0.84, "#3A3F43")}
      {Array.from({ length: 5 }).map((_, i) => <path key={i} d={`M${nut + (grip - nut) * (0.42 + i * 0.12)} ${-r * 0.8}V${r * 0.8}`} stroke="#15181A" strokeWidth="0.8" opacity="0.7" />)}
      {tube(nut, nut + l * 0.1, r * 0.93, r * 0.93, "#EE7F1A")}
      {tube(-over, nut, r, r, "#B4B9BD")}
      {[-0.8, -0.5, -0.17, 0.17, 0.5, 0.8].map((f) => <path key={f} d={`M${-over + 2} ${r * f}H${nut - 2}`} stroke="#6E747A" strokeWidth="0.6" />)}
    </g>
  );
}
// boot seen end-on (pointing at the viewer): rounded block, ribs, the cable
function BootEnd({ x, y, w, h, fill, cw }) {
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={Math.min(w, h) * 0.28} fill={fill} stroke={shade(fill, 0.55)} strokeWidth="0.7" />
      <rect x={x - w / 2 + 1.2} y={y - h / 2 + 1.2} width={w - 2.4} height={h * 0.3} rx={Math.min(w, h) * 0.2} fill="#FFFFFF" opacity="0.18" />
      <circle cx={x} cy={y + h * 0.08} r={cw * 0.62} fill={shade(fill, 0.72)} stroke={shade(fill, 0.5)} strokeWidth="0.5" />
    </g>
  );
}
// a plug sitting in its socket. Front sockets: the clear plug body fills the
// opening (latch in the latch step), the boot points at the viewer and the
// cable leaves from it. Angled EC slot: the plug fills the slot and the boot
// leaves sideways out of it.
// EC1100 (push-in): the EK1100 clamp block with orange push-in release
// buttons instead of spring openings
function EcBlock({ d, W, cols, states }) {
  return (
    <g>
      {[4.5, W - 25].map((x) => <rect key={x} x={x} y="6" width="20.5" height="13" rx="1" fill="#E6E8EA" stroke="#B9BDC1" strokeWidth="0.5" />)}
      <rect x="6" y="23" width={W - 12} height="40" rx="1.5" fill="#C9CCCF" stroke="#999DA1" strokeWidth="0.5" />
      <rect x="8" y="25" width={W - 16} height="36" rx="1" fill="#2C2F32" />
      {Array.from({ length: 8 }).map((_, s) => (
        <rect key={s} x={cols[s % 2] - 7} y={27.5 + Math.floor(s / 2) * 8.5} width="14" height="5" rx="0.8" fill={states[s] ? "#46E36E" : "#4A4E52"} />
      ))}
      {[0, 1, 2, 3].map((row) => {
        const g = EL12.gTop + row * EL12.gh;
        return (
          <g key={row}>
            <rect x="3" y={g - 3} width={W - 6} height={EL12.gh - 4} rx="1.2" fill="#ECEEF0" stroke="#C3C7CB" strokeWidth="0.5" />
            {cols.map((cx, ci) => {
              const n = ci * 4 + row + 1, t = row < 3 ? el12Tab(d, n) : { hide: true }, by = g + EL12.entry - 17.5;
              return (
                <g key={ci}>
                  {t.hide ? <rect x={cx - 9.5} y={g} width="19" height="11" rx="1" fill="#DADDE0" stroke="#B4B8BC" strokeWidth="0.5" />
                    : <rect x={cx - 9.5} y={g} width="19" height="11" rx="1" fill={t.fill} stroke={t.edge} strokeWidth="0.5" />}
                  {!t.hide && <text x={cx} y={g + 5.5 + t.fs * 0.36} fill={t.ink} fontSize={t.fs} fontWeight="700" fontFamily="system-ui" textAnchor="middle">{t.text}</text>}
                  <rect x={cx - 6.5} y={by} width="13" height="7.5" rx="0.8" fill="#EE7A3C" stroke="#B9561F" strokeWidth="0.5" />
                  <rect x={cx - 5.5} y={by + 3} width="11" height="0.7" fill="#B9561F" opacity="0.7" />
                  <rect x={cx - 5.5} y={by + 5} width="11" height="0.7" fill="#B9561F" opacity="0.7" />
                  <circle cx={cx - 0.5} cy={by + 0.6} r="1.7" fill="#2B2E31" />
                  <text x={cx + 9.1} y={by + 6.6} fill="#3A3F44" fontSize="4.6" fontWeight="500" fontFamily="system-ui" textAnchor="middle">{n}</text>
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}
function SeatedPlug({ x, y, t, s, sock, dir, sw, cw, boot }) {
  let g;
  if (t.conn === "rj45" && (sock === "jack" || sock === "jackL")) {
    g = (
      <g transform={sock === "jackL" ? "scale(-1 1)" : undefined}>
        <path d="M -8 -25 H 21 V 27 H -8 V 13 H -17 V -7 H -8 Z" fill="#DCE5EB" fillOpacity="0.94" stroke="#93A6B4" strokeWidth="0.7" strokeLinejoin="round" />
        {Array.from({ length: 8 }).map((_, i) => <rect key={i} x="13" y={-14.6 + i * 4.2} width="6" height="1.3" rx="0.4" fill="#C9A23A" opacity="0.55" />)}
        <rect x="-16" y="-6" width="9" height="18" rx="1.2" fill="#C8D4DD" stroke="#93A6B4" strokeWidth="0.6" />
        <BootEnd x={5} y={1} w={20} h={40} fill={boot} cw={cw} />
      </g>
    );
  } else if (t.conn === "rj45" && sock === "ang") {
    const e = dir * sw / 2;
    g = (
      <g>
        <rect x={-sw / 2 + 2.5} y="-5.5" width={sw - 5} height="11" rx="1" fill="#DCE5EB" fillOpacity="0.94" stroke="#93A6B4" strokeWidth="0.6" />
        {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={-sw / 2 + 5 + i * ((sw - 10) / 8)} y="-4.5" width="1" height="3" fill="#C9A23A" opacity="0.6" />)}
        <path d={`M ${e} -7 L ${e + dir * 13} -3.5 L ${e + dir * 13} 5.5 L ${e} 8 Z`} fill={boot} stroke={shade(boot, 0.55)} strokeWidth="0.6" strokeLinejoin="round" />
        {[0.35, 0.65].map((f) => <line key={f} x1={e + dir * 13 * f} x2={e + dir * 13 * f} y1={-7 + 3.5 * f + 0.8} y2={8 - 2.5 * f - 0.8} stroke="#000" strokeOpacity="0.22" strokeWidth="0.6" />)}
      </g>
    );
  } else if (t.conn === "rj45") {
    g = (
      <g>
        <rect x="-14" y="-10.5" width="28" height="15" rx="1" fill="#DCE5EB" fillOpacity="0.94" stroke="#93A6B4" strokeWidth="0.6" />
        <rect x="-4" y="3.7" width="8" height="8" rx="0.8" fill="#C8D4DD" stroke="#93A6B4" strokeWidth="0.5" />
        <BootEnd x={0} y={-2} w={20} h={14} fill={boot} cw={cw} />
      </g>
    );
  } else if (t.conn === "m8" || t.conn === "m12") {
    const r = t.conn === "m8" ? 7 : 9.5;
    g = (
      <g>
        <circle r={r} fill="#A7ADB3" stroke="#5E6368" strokeWidth="0.9" />
        <circle r={r - 1.4} fill="none" stroke="#7D8389" strokeWidth="1.6" strokeDasharray="1.2 1.2" />
        <circle r={r * 0.62} fill={boot} stroke="#151719" strokeWidth="0.6" />
        <circle r={cw * 0.55} fill={shade(t.stroke, 0.8)} />
      </g>
    );
  } else if (t.conn === "sc" || t.conn === "vl") {
    g = (
      <g>
        <rect x="-11" y="-8" width="22" height="15" rx="1.5" fill={t.conn === "sc" ? "#2F7FC1" : "#3A3F45"} stroke="#1E2124" strokeWidth="0.6" />
        <BootEnd x={0} y={-0.5} w={13} h={11} fill={boot} cw={cw} />
      </g>
    );
  } else if (t.conn === "dsub") {
    g = (
      <g>
        <path d="M -15 -9 L 15 -9 L 12 9 L -12 9 Z" fill="#4A5058" stroke="#23272B" strokeWidth="0.7" />
        <circle cx="-12.5" cy="0" r="1.6" fill="#C9CDD2" /><circle cx="12.5" cy="0" r="1.6" fill="#C9CDD2" />
        <BootEnd x={0} y={0} w={16} h={12} fill={boot} cw={cw} />
      </g>
    );
  } else {
    g = (
      <g>
        <rect x="-9" y="-6" width="18" height="11" rx="1.5" fill="#B8BEC4" stroke="#6E747A" strokeWidth="0.7" />
        <BootEnd x={0} y={-0.5} w={13} h={9} fill={boot} cw={cw} />
      </g>
    );
  }
  return <g transform={`translate(${x} ${y}) scale(${s})`} pointerEvents="none">{g}</g>;
}

// a bare wire end with its ferrule, held at the cursor while dragging
function Ferrule({ x, y }) {
  return (
    <g pointerEvents="none">
      <rect x={x - 2} y={y - 7} width="4" height="7" rx="0.8" fill="#C9CDD2" stroke="#7B8187" strokeWidth="0.6" />
      <rect x={x - 2.6} y={y} width="5.2" height="5" rx="1" fill="#E8781E" />
    </g>
  );
}

function WireEnd({ x, y, t }) {
  if (t.conn === "rj45" || t.conn === "sc" || t.conn === "vl" || t.conn === "plug") {
    return <rect x={x - 4} y={y - 3} width="8" height="6" rx="1" fill="#2B2F33" stroke="#C9CDD2" strokeWidth="0.8" />;
  }
  if (t.conn === "m8") {
    return (
      <g>
        <circle cx={x} cy={y} r="3.4" fill="#9BA0A6" stroke="#54585C" strokeWidth="1" />
        <circle cx={x} cy={y} r="1.2" fill="#26282B" />
      </g>
    );
  }
  if (t.conn === "m12") {
    return (
      <g>
        <circle cx={x} cy={y} r="4.4" fill="#9BA0A6" stroke="#54585C" strokeWidth="1.2" />
        <circle cx={x} cy={y} r="1.6" fill="#26282B" />
      </g>
    );
  }
  return <circle cx={x} cy={y} r="2.2" fill="#C9CDD2" stroke="#7B8187" strokeWidth="0.6" />;
}

function WireSwatch({ type, big }) {
  const t = wireById[type];
  const w = big ? 34 : 24, h = big ? 10 : 8;
  return (
    <svg width={w} height={h} style={{ flex: "0 0 auto" }}>
      {t.shield && <rect x="0" y="0" width={w} height={h} rx={h / 2} fill="#5F656C" />}
      <rect x={t.shield ? 1 : 0} y={t.shield ? 1 : 0} width={w - (t.shield ? 2 : 0)} height={h - (t.shield ? 2 : 0)} rx={h / 2} fill={t.stroke} />
      {t.gnye && <rect x="2" y={h / 2 - 1} width={w - 4} height="2" fill="#F2D703" />}
    </svg>
  );
}

/* ================= REALISTIC FACE PRIMITIVES ================= */

// stacked-square spring clamp unit (release sq + entry sq + wire hole)
function ClampUnit({ x, y, size = 7.5, hl }) {
  const s = size, rel = s * 0.72;
  return (
    <g>
      {hl && <rect x={x - s} y={y - s * 2.3} width={s * 2} height={s * 3.6} rx="2" fill="none" stroke="#D71920" strokeWidth="1.4" strokeDasharray="3 2" />}
      <rect x={x - rel / 2} y={y - s / 2 - rel - 2.4} width={rel} height={rel} rx="1" fill={M.sq} stroke={M.sqRim} strokeWidth="0.5" />
      <rect x={x - s / 2 - 0.8} y={y - s / 2 - 0.8} width={s + 1.6} height={s + 1.6} rx="1.4" fill={M.sqRim} />
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx="1" fill={M.sq} />
      <ellipse cx={x} cy={y + s / 2 + 3.4} rx={s * 0.34} ry={s * 0.26} fill={M.oval} />
    </g>
  );
}

// colored designation tab (24V / 0V / + / − / ⏚)
function Tab({ x, y, w = 15, h = 9.5, color, text }) {
  const fill = color === "red" ? M.red : color === "blue" ? M.blue : color === "kh" ? M.kh : color === "gy" ? "#8A9096" : M.org;
  return (
    <g>
      <rect x={x - w / 2} y={y} width={w} height={h} rx="1.2" fill={fill} stroke="rgba(0,0,0,0.25)" strokeWidth="0.5" />
      <rect x={x - w / 2 + 0.8} y={y + 0.8} width={w - 1.6} height="1.4" rx="0.7" fill="rgba(255,255,255,0.28)" />
      <text x={x} y={y + h / 2 + 2.1} fill="#fff" fontSize="5.4" fontWeight="700" fontFamily="system-ui" textAnchor="middle">{text}</text>
    </g>
  );
}

// recessed LED window with rectangular LEDs
// a state is true / false, "blink" (2.5 Hz), "flash" (single flash, EtherCAT
// SAFEOP) or "red" (error). Blinking uses SMIL so the screenshot tool can
// freeze it on a fixed frame.
function LedWindow({ x, y, w, h, states }) {
  const rows = Math.ceil(states.length / 2);
  const px = [x + w * 0.30, x + w * 0.70];
  const pitch = rows ? (h - 10) / rows : 0;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="2" fill={M.winFrame} stroke={M.winEdge} strokeWidth="0.7" />
      <rect x={x + 2.5} y={y + 2.5} width={w - 5} height={h - 5} rx="1.5" fill={M.win} />
      {states.map((on, i) => {
        const col = i % 2, row = Math.floor(i / 2);
        const lx = px[col], ly = y + 6 + pitch * row + pitch / 2 - 2;
        return (
          <g key={i}>
            <rect x={lx - 3.4} y={ly - 1.8} width="6.8" height="3.6" rx="0.8" fill={M.ledOff} />
            {on && (
              <g>
                <rect x={lx - 3.4} y={ly - 1.8} width="6.8" height="3.6" rx="0.8" fill={on === "red" ? "#FF3B30" : M.ledOn} />
                <rect x={lx - 3.4} y={ly - 1.8} width="6.8" height="3.6" rx="0.8" fill={on === "red" ? "#FF3B30" : M.ledOn} opacity="0.5" filter="blur(2px)" />
                {(on === "blink" || on === "flash") && (
                  <animate attributeName="opacity" values={on === "blink" ? "1;1;0;0" : "1;0;0;0;0"} dur={on === "blink" ? "0.4s" : "1.2s"} calcMode="discrete" repeatCount="indefinite" />
                )}
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}

// two orange marking labels at the terminal top
function OrangeLabels({ cx1, cx2, y = 6 }) {
  return (
    <g>
      {[cx1, cx2].map((cx, i) => (
        <g key={i}>
          <rect x={cx - 7.5} y={y} width="15" height="9" rx="1.2" fill={M.org} stroke={M.orgDk} strokeWidth="0.6" />
          <rect x={cx - 6} y={y + 1.5} width="12" height="6" rx="0.8" fill="rgba(255,255,255,0.22)" />
        </g>
      ))}
    </g>
  );
}

function Rj45({ cx, y, tag, ledL = true, ledR = true }) {
  const w = 34, h = 27;
  return (
    <g>
      <rect x={cx - w / 2 - 2.5} y={y - 2.5} width={w + 5} height={h + 5} rx="2.5" fill={M.rjBez} stroke="rgba(0,0,0,0.3)" strokeWidth="0.7" />
      <rect x={cx - w / 2} y={y} width={w} height={h} rx="1.5" fill="#B9BBBD" stroke="rgba(0,0,0,0.35)" strokeWidth="0.6" />
      <rect x={cx - w / 2 + 3} y={y + 3} width={w - 6} height={h * 0.55} rx="1" fill={M.rjPort} />
      {Array.from({ length: 8 }).map((_, i) => (
        <rect key={i} x={cx - w / 2 + 4.8 + i * ((w - 9.6) / 8)} y={y + 4} width="1.4" height={h * 0.3} fill={M.pin} />
      ))}
      <rect x={cx - 4} y={y + h * 0.58 + 1.5} width="8" height={h * 0.3} fill={M.rjPort} />
      {ledL && <rect x={cx - w / 2 + 1} y={y + h - 5} width="4.5" height="3.5" rx="0.8" fill={M.ledYel} />}
      {ledR && <rect x={cx + w / 2 - 5.5} y={y + h - 5} width="4.5" height="3.5" rx="0.8" fill={M.ledOn} />}
      {tag && <text x={cx} y={y + h + 8} fill={M.txtDim} fontSize="5" fontFamily="system-ui" textAnchor="middle">{tag}</text>}
    </g>
  );
}

// vertical EtherCAT logo mark
function EtherCatMark({ x, y }) {
  return (
    <g transform={`rotate(-90 ${x} ${y})`}>
      <text x={x} y={y} fontSize="7.5" fontFamily="system-ui" fill={M.txt}>
        Ether<tspan fontWeight="800">CAT.</tspan>
      </text>
      <path d={`M ${x - 12} ${y - 6} l 5 -4 l -2 4 l 5 -1 l -8 6 l 2.5 -4.5 z`} fill={C.brand} />
    </g>
  );
}

// circled point numbers printed on housing
function NumberKey({ x, y }) {
  const pairs = [["1", "5"], ["2", "6"], ["3", "7"], ["4", "8"]];
  return (
    <g>
      {pairs.map(([a, b], i) => (
        <g key={i}>
          <circle cx={x} cy={y + i * 13} r="4" fill="none" stroke={M.txtDim} strokeWidth="0.7" />
          <text x={x} y={y + i * 13 + 2} fill={M.txtDim} fontSize="4.8" textAnchor="middle" fontFamily="system-ui">{a}</text>
          <circle cx={x + 13} cy={y + i * 13} r="4" fill="none" stroke={M.txtDim} strokeWidth="0.7" />
          <text x={x + 13} y={y + i * 13 + 2} fill={M.txtDim} fontSize="4.8" textAnchor="middle" fontFamily="system-ui">{b}</text>
        </g>
      ))}
    </g>
  );
}

function VerticalBrand({ x, yBottom, id }) {
  return (
    <g>
      <text x={x} y={yBottom} fill={C.brand} fontSize="8.5" fontWeight="800" fontFamily="system-ui"
        transform={`rotate(-90 ${x} ${yBottom})`} style={{ letterSpacing: "0.5px" }}>BECKHOFF</text>
      <text x={x + 11} y={yBottom} fill={M.txt} fontSize="7.5" fontWeight="700" fontFamily="ui-monospace,monospace"
        transform={`rotate(-90 ${x + 11} ${yBottom})`}>{id}</text>
    </g>
  );
}

/* ================= TERMINAL RENDERER ================= */
/* --- backplane buses: the E-bus (EtherCAT comms + FSoE black channel) runs
 * above the terminals; the power contacts (Up) run as potential groups near
 * the rail. Both are made by clipping terminals together — no drawn cable —
 * so we visualize them as bars in the clear lanes above and below. --------- */
// backplane geometry for one station segment (already end-cover-bounded and
// known to have a coupler/CX head). Returns the E-bus span, the FSoE sub-span
// and the power-contact potential groups.
function segBackplane(seg, fsoeActive) {
  const eb = seg.filter((x) => !x.d.psu);
  const ebus = eb.length
    ? { x0: eb[0].p.x, x1: eb[eb.length - 1].p.x + eb[eb.length - 1].p.geom.W }
    : null;
  const ts = seg.filter((x) => x.d.twinsafe);
  const fsoeSpan = fsoeActive && ts.length && ebus
    ? { x0: ebus.x0, x1: ts[ts.length - 1].p.x + ts[ts.length - 1].p.geom.W }
    : null;
  const groups = [];
  let g = null;
  const push = () => { if (g && g.r != null) { g.x1 = g.r; groups.push(g); } g = null; };
  for (const x of seg) {
    const d = x.d, L = x.p.x, R = x.p.x + x.p.geom.W;
    if (d.psu) continue;
    if (d.blank) { if (g) g.r = Math.max(g.r ?? L, R); continue; }
    if (d.coupler || d.cx) { push(); g = { x0: L, volt: "24", src: d.id, r: R }; continue; }
    if (d.pcFeed) { push(); g = { x0: L, volt: d.ac ? "230" : d.anyV ? "any" : d.uOut ? String(d.uOut) : "24", src: d.id, r: R }; continue; }
    if (d.pcBreak) { push(); g = { x0: L, volt: null, src: d.id, r: R }; continue; }
    if (g) g.r = R;
  }
  push();
  return { ebus, fsoeSpan, groups };
}

const DUCT_TOP = 4, DUCT_H = 32, DUCT_LANES = 7, DUCT_LANE_W = 3.4;
/* Orthogonal polyline with rounded corners; drops repeated points. */
function roundedPath(pts, r) {
  const P = pts.filter((p, i) => !i || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
  let d = `M ${P[0][0]} ${P[0][1]}`;
  for (let i = 1; i < P.length - 1; i++) {
    const [x0, y0] = P[i - 1], [x1, y1] = P[i], [x2, y2] = P[i + 1];
    const l1 = Math.hypot(x1 - x0, y1 - y0), l2 = Math.hypot(x2 - x1, y2 - y1);
    const k = Math.min(r, l1 / 2, l2 / 2);
    const ax = x1 - ((x1 - x0) / (l1 || 1)) * k, ay = y1 - ((y1 - y0) / (l1 || 1)) * k;
    const bx = x1 + ((x2 - x1) / (l2 || 1)) * k, by = y1 + ((y2 - y1) / (l2 || 1)) * k;
    d += ` L ${ax} ${ay} Q ${x1} ${y1} ${bx} ${by}`;
  }
  const e = P[P.length - 1];
  return d + ` L ${e[0]} ${e[1]}`;
}
/* Slotted wiring duct under a rail: grey channel with comb fingers top and
 * bottom, like a panel's cable trunking. Wires run inside it. */
function WireDuct({ x0, x1, y }) {
  const n = Math.floor((x1 - x0) / 12);
  return (
    <g pointerEvents="none">
      <rect x={x0} y={y} width={x1 - x0} height={DUCT_H} rx="2" fill="#D9DDE1" stroke="#B4BBC2" strokeWidth="0.8" />
      <rect x={x0} y={y + 6} width={x1 - x0} height={DUCT_H - 12} fill="#C9CED3" />
      {Array.from({ length: n }).map((_, i) => (
        <g key={i}>
          <rect x={x0 + 4 + i * 12} y={y} width="3" height="6" fill="#EEF0F2" />
          <rect x={x0 + 4 + i * 12} y={y + DUCT_H - 6} width="3" height="6" fill="#EEF0F2" />
        </g>
      ))}
    </g>
  );
}

function BackplaneLayer({ rail, y, layout, fsoeActive }) {
  const its = rail.items
    .map((inst) => ({ d: byId[inst.catId], p: layout.pos[inst.uid] }))
    .filter((x) => x.d && x.p);
  if (!its.length) return null;

  const busY = y - 8;      // E-bus lane, just above the terminals
  const pcY = y + TH + 40; // power-contact lane, under the terminals (below the wire duct)

  // A rail may hold several separate stations, each closed by an end cover
  // (EL9011/EL9012) and set apart by a gap. Split at each end cover and draw
  // buses per segment — only for segments that have a coupler/CX to source
  // them, so a device stranded past an end cover shows nothing.
  const segments = [];
  let cur = [];
  for (const x of its) { cur.push(x); if (x.d.endcap) { segments.push(cur); cur = []; } }
  if (cur.length) segments.push(cur);

  const pcColor = (v) => (v === "230" ? "#E8781E" : v === "24" ? "#2E9E5B" : v === "any" ? "#8A7A2E" : v ? "#5B7FA6" : "#9AA0A6");
  const pcText = (v) => (v === "230" ? "230 V" : v === "24" ? "24 V" : v === "any" ? "≤ 230 V AC/DC" : v ? `${v} V` : "no feed");

  return (
    <g pointerEvents="none">
      {segments.map((segAll, si) => {
        const seg = segAll.filter((x) => !x.d.endcap); // buses stop at the cover
        if (!seg.some((x) => x.d.coupler || x.d.cx)) return null; // no source → no bus
        const { ebus, fsoeSpan, groups } = segBackplane(seg, fsoeActive);
        return (
          <g key={si}>
            {ebus && <rect x={ebus.x0} y={busY} width={ebus.x1 - ebus.x0} height="5" rx="2.5" fill="#3E8E8E" opacity="0.85" />}
            {ebus && <text x={ebus.x0 + 3} y={busY - 3} fill="#2F7070" fontSize="7" fontWeight="700" style={{ letterSpacing: "0.5px" }}>E-BUS</text>}
            {fsoeSpan && (
              <>
                <rect x={fsoeSpan.x0} y={busY} width={fsoeSpan.x1 - fsoeSpan.x0} height="5" rx="2.5" fill="none" stroke="#F2C21E" strokeWidth="2" strokeDasharray="8 6">
                  <animate attributeName="opacity" values="1;0.2;1" dur="1.1s" repeatCount="indefinite" />
                </rect>
                <text x={fsoeSpan.x1 - 3} y={busY - 3} fill="#B8930A" fontSize="7" fontWeight="700" textAnchor="end">FSoE</text>
              </>
            )}
            {groups.length > 0 && ebus && (
              <text x={ebus.x0} y={pcY + 26} fill={C.muted} fontSize="7" fontWeight="700" style={{ letterSpacing: "0.5px" }}>POWER CONTACTS (Up)</text>
            )}
            {groups.map((gr, gi) => (
              <g key={gi}>
                <rect x={gr.x0} y={pcY} width={Math.max(gr.x1 - gr.x0, 2)} height="6" rx="3" fill={pcColor(gr.volt)} opacity="0.8" />
                <text x={gr.x0 + 3} y={pcY + 15} fill={pcColor(gr.volt)} fontSize="7.5" fontWeight="600">{pcText(gr.volt)} · {gr.src}</text>
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
}

function TerminalG({ inst, layout, selected, wireMode, pending, wiredPts, powered = true, sim = null, dragging, onSelect, onDetail, onDragStart, onPointDown, onPointUp, onHover, onLeave }) {
  const t = layout.pos[inst.uid];
  if (!t) return null;
  const { d, geom } = t;
  const W = geom.W;
  const uid = inst.uid;
  // TwinSAFE housings are yellow, except the EK1914 (grey, a yellow insert under its safe clamps)
  const body = d.psu ? "url(#psbody)" : d.elx ? "url(#xbody)" : d.elm ? "url(#mbody)" : d.safety && !(d.coupler && !d.compact) ? "url(#ybody)" : "url(#tbody)";
  const hd16 = !!geom.block?.hd16, ed = !!geom.block?.ed;
  const cap = !!geom.block?.cap; // EL9011 / EL9012 end cover
  const sep = !!geom.block?.sep; // EL9080 separation terminal
  const cplr = geom.block?.cplr ? geom.block : null; // M7 coupler / extension / junction
  const compact = !!geom.block?.compact; // EK1960
  const el12 = !!geom.block?.el12 || hd16 || ed || cap || sep || !!cplr || compact; // the M7 12 mm housing
  const yHooks = d.safety && (!d.coupler || compact); // TwinSAFE latch hooks are yellow
  const blockRight = !cplr || cplr.bx === W - 53; // E-bus springs and release tab on the right

  return (
    <g transform={`translate(${t.x}, ${t.y + (selected ? -8 : 0)})`} data-uid={uid}
      opacity={dragging ? 0.45 : 1}
      onClick={(e) => { if (!wireMode) { e.stopPropagation(); onSelect(); } }}
      onDoubleClick={(e) => { if (!wireMode && onDetail) { e.stopPropagation(); onDetail(); } }}
      onPointerDown={(e) => { if (!wireMode && onDragStart) onDragStart(e); }}
      style={{ cursor: wireMode ? "crosshair" : "pointer" }}
      filter={selected ? "drop-shadow(0 10px 14px rgba(0,0,0,0.25))" : "drop-shadow(0 2px 4px rgba(0,0,0,0.16))"}>

      {/* ID switch badge above the rail */}
      {d.idSwitch && (
        <g>
          <rect x={W / 2 - 26} y={-24} width="52" height="17" rx="4" fill="#2B2F33" />
          <circle cx={W / 2 - 16} cy={-15.5} r="4.5" fill="#4A4F54" stroke="#1A1D20" strokeWidth="0.8" />
          <rect x={W / 2 - 17.6} y={-16.2} width="3.2" height="1.4" rx="0.7" fill="#C9CDD2" transform={`rotate(35 ${W / 2 - 16} ${-15.5})`} />
          <text x={W / 2 + 8} y={-11.5} fill="#fff" fontSize="8" fontWeight="700" fontFamily="ui-monospace,monospace" textAnchor="middle">
            {String(inst.idNum ?? 1).padStart(3, "0")}
          </text>
          <path d={`M ${W / 2} -7 l 4 5 h -8 z`} fill="#2B2F33" />
        </g>
      )}

      {/* latch hooks above and below the 12 mm EL housing */}
      {el12 && !(cplr && cplr.bx == null) && [-7.5, TH - 1.5].map((y) => {
        const x0 = cplr ? cplr.bx : 0, w = cplr ? 53 : W;
        return (
          <g key={y}>
            <rect x={x0 + 3} y={y} width={w - 6} height="9" rx="1" fill={yHooks ? "#F2C414" : "#F3F4F5"} stroke={yHooks ? "#C99A00" : "#A9ADB1"} strokeWidth="0.5" />
            <rect x={x0 + Math.min(9, w / 2 - 4)} y={y + 2.7} width={Math.max(8, w - 18)} height="3.6" rx="0.6" fill={yHooks ? "#D9A90A" : "#C5C9CC"} />
          </g>
        );
      })}

      {/* housing */}
      <rect x="0.5" y={el12 ? 0 : 1.5} width={W - 1} height={el12 ? TH : TH - 3} rx={el12 ? 1.5 : 3} fill={body} stroke={selected ? C.ink : el12 ? "#A3A7AB" : M.hEdge} strokeWidth={selected ? 1.6 : el12 ? 0.6 : 0.9} />
      <rect x="2" y="3" width="1" height={TH - 8} fill={M.hi} />
      {!el12 && <rect x={W - 3} y="3" width="1" height={TH - 8} fill={M.groove} />}
      {/* silver rail-latch nub near rail line */}
      {!el12 && <rect x="-1.2" y={190} width="3" height="12" rx="1.2" fill="#C9CDD2" stroke="rgba(0,0,0,0.25)" strokeWidth="0.5" />}

      {compact ? <CompactFace d={d} W={W} sim={sim} /> :
        geom.block?.nf ? <MoreFace d={d} W={W} geom={geom} sim={sim} /> :
        geom.block?.elm ? <ElmFace d={d} W={W} L={geom.block.elm} sim={sim} /> :
        geom.block?.exps ? <ExPsFace d={d} W={W} sim={sim} /> :
        d.coupler && cplr ? <CouplerM7Face d={d} W={W} geom={geom} sim={sim} /> :
        cplr && d.extM7 ? <ExtensionFace d={d} W={W} sim={sim} /> :
        cplr && d.c24 ? <Comm24Face d={d} W={W} sim={sim} /> :
        cplr && d.cxk ? <CxM7Face d={d} W={W} geom={geom} sim={sim} /> :
        cplr && d.jM7 ? <JunctionFace d={d} W={W} sim={sim} /> :
        d.coupler ? <CouplerFace d={d} W={W} uid={uid} sim={sim} /> :
        d.psu ? <PsuFace d={d} W={W} sim={sim} /> :
        d.cx ? <CxFace d={d} W={W} sim={sim} /> :
        cap && !d.klEnd ? <EndCoverFace d={d} W={W} /> :
        sep ? <SeparationFace d={d} W={W} /> :
        d.endcap || d.blank ? <PlainFace d={d} W={W} /> :
        d.ext || d.junction || d.rj ? <RjTermFace d={d} W={W} sim={sim} /> :
        <ElFace d={d} W={W} uid={uid} geom={geom} wiredPts={wiredPts} powered={powered} sim={sim} />}

      {/* interactive clamp points + network ports */}
      {geom.pts.map((p, i) => {
        const isPending = pending && pending.uid === uid && pending.pt === i;
        const ptHandlers = {
          onPointerDown: (e) => { if (onPointDown(uid, i, e)) e.stopPropagation(); },
          onPointerUp: (e) => { if (onPointUp(uid, i)) e.stopPropagation(); },
          onMouseEnter: () => onHover(uid, i),
          onMouseLeave: onLeave,
        };
        // inert addressing for automation (scripts/shots): device uid on the
        // root group, point index + label here
        const ptData = { "data-pt": i, "data-label": p.label };
        if (p.port) {
          return (
            <g key={i} {...ptHandlers} {...ptData} style={{ cursor: wireMode ? "crosshair" : "grab" }}>
              {isPending && <rect x={p.x - (p.sw ? p.sw / 2 + 2 : 21)} y={p.y - (p.sw ? 11 : 17)} width={p.sw ? p.sw + 4 : 42} height={p.sw ? 22 : 34} rx="3" fill="none" stroke="#D71920" strokeWidth="1.4" strokeDasharray="3 2" />}
              <rect x={p.x - (p.sw ? p.sw / 2 : 20)} y={p.y - (p.sw ? 10 : 16)} width={p.sw || 40} height={p.sw ? 20 : 32} fill="transparent">
                <title>{pointRole(d, p)}</title>
              </rect>
            </g>
          );
        }
        if (p.bare) {
          return (
            <g key={i} {...ptHandlers} {...ptData} style={{ cursor: wireMode ? "crosshair" : "grab" }}>
              {isPending && <circle cx={p.x} cy={p.y} r={p.r + 3} fill="none" stroke="#D71920" strokeWidth="1.4" strokeDasharray="3 2" />}
              <circle cx={p.x} cy={p.y} r={p.r} fill="transparent"><title>{pointRole(d, p)}</title></circle>
            </g>
          );
        }
        if (p.round) {
          return (
            <g key={i} {...ptHandlers} {...ptData} style={{ cursor: wireMode ? "crosshair" : "grab" }}>
              {p.sq ? <PushIn x={p.x} y={p.y} hl={isPending} /> : p.plug ? <PlugHole x={p.x} y={p.y} hl={isPending} /> : <RoundClamp x={p.x} y={p.y} r={p.r} hl={isPending} ys={p.ys} />}
              <rect x={p.x - (p.plug ? 7 : p.sq ? 8 : p.r ? 7.5 : 9.5)} y={p.y - (p.plug ? 5.5 : p.sq ? 18.5 : p.r ? 15.5 : 27)} width={p.plug ? 22 : p.sq ? 16 : p.r ? 15 : 19} height={p.plug ? 11 : p.sq ? 26 : p.r ? 22 : 36} fill="transparent">
                <title>{pointRole(d, p)}</title>
              </rect>
            </g>
          );
        }
        return (
          <g key={i} {...ptHandlers} {...ptData} style={{ cursor: wireMode ? "crosshair" : "grab" }}>
            <ClampUnit x={p.x} y={p.y} size={p.size} hl={isPending} />
            <rect x={p.x - 9.5} y={p.y - p.size * 2.2 - 3} width="19" height={p.size * 3.6 + 6} fill="transparent">
              <title>{pointRole(d, p)}</title>
            </rect>
          </g>
        );
      })}

      {/* 12 mm EL sides: E-bus springs and the orange release tab on the
          right, the three power contacts (+24 V, 0 V, PE) on the left */}
      {el12 && !cap && (
        <g>
          {!ed && blockRight && [0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={W - 1.4} y={hd16 ? 38 + i * 11 : 29 + i * 14} width="2.6" height={hd16 ? 5 : 6} rx="0.6" fill="#CDD0D3" stroke="#979B9F" strokeWidth="0.4" />
          ))}
          {!sep && blockRight && <rect x={W - 2} y={hd16 || ed ? 206 : 208} width="4.2" height={hd16 ? 22 : 30} rx="1.6" fill={ed ? "#EE7A3C" : "#F0961C"} stroke={ed ? "#B9561F" : "#BF730E"} strokeWidth="0.5" />}
          {(sep || cplr || compact ? [] : ed ? [168, 232] : hd16 ? [179, 241] : d.noPE ? [179, 246] : [179, 246, 310]).map((y) => (
            <rect key={y} x="-0.9" y={y} width="2.4" height="8" rx="0.5" fill={d.safety ? "#B08304" : "#9A9EA2"} />
          ))}
        </g>
      )}
      {/* gold power contact blades on right edge */}
      {!el12 && !d.endcap && !d.blank && !d.psu && [0, 1, 2].map((i) => (
        <rect key={i} x={W - 1.8} y={168 + i * 26} width="3.2" height="15" rx="1" fill={M.gold} stroke={M.goldDk} strokeWidth="0.5" />
      ))}
      {/* orange release latch on right edge */}
      {!el12 && !d.endcap && !d.blank && !d.psu && (
        <rect x={W - 2.4} y={128} width="4.8" height="22" rx="2" fill={M.org} stroke={M.orgDk} strokeWidth="0.6" />
      )}
    </g>
  );
}

/* --- standard EL terminal face -------------------------------------- */
// LED slot → channel (0-based): four-channel terminals pair LEDs across
// (1 2 / 3 4); on eight- and sixteen-channel ones each LED sits over a clamp
// column, so it shows the channel wired to that column's clamp — which the
// verified pinout gives (EL1008: 1 3 5 7 left, 2 4 6 8 right).
const ledChannel = (slot, d) => {
  if (d.ch <= 4) return slot;
  const idx = (slot % 2) * (d.ch / 2) + Math.floor(slot / 2);
  const p = d.pinout?.[idx];
  return p?.ch ? p.ch - 1 : idx;
};

// clamp point index (0-based) that carries channel c (0-based)
const SIGNAL_ROLES = ["di", "do", "ai", "ao"];
const channelPoint = (d, c) => {
  if (!d.pinout) return c;
  const i = d.pinout.findIndex((p) => p?.ch === c + 1 && SIGNAL_ROLES.includes(p.r));
  return i < 0 ? c : i;
};

// colour tab over a 12 mm EL clamp, from the verified pinout. Without one
// the tab only shows the clamp number, so nothing unverified is claimed.
const EL12_TAB = {
  sig: { fill: "#DCD13B", edge: "#A39A22", ink: "#2A2A22" },
  p24: { fill: "#D3262B", edge: "#9B191D", ink: "#FFFFFF" },
  gnd: { fill: "#2C7BC0", edge: "#1D5A90", ink: "#FFFFFF" },
  pe:  { fill: "#BCA957", edge: "#8A7C3B", ink: "#3A3420" },
  none: { fill: "#C9CBCE", edge: "#9A9EA2", ink: "#3A3F44" },
};
const FEED_TAB = {
  "24V": { ...EL12_TAB.p24, text: "24V", fs: 6.4 },
  "0V": { ...EL12_TAB.gnd, text: "0V", fs: 6.4 },
  "+": { ...EL12_TAB.p24, text: "+", fs: 9 },
  "−": { ...EL12_TAB.gnd, text: "−", fs: 9 },
  "⏚": { ...EL12_TAB.pe, text: "⏚", fs: 8 },
  L: { fill: "#B3B51B", edge: "#85870F", ink: "#2A2B10", text: "L", fs: 7 },
  N: { fill: "#B3B51B", edge: "#85870F", ink: "#2A2B10", text: "N", fs: 7 },
  NC: { fill: "#A19D9A", edge: "#7E7A77", ink: "#A19D9A", text: "", fs: 6 },
};
const DIST_TAB = { p24: "+", up: "+", gnd: "−", un: "−", pe: "⏚" };
// TwinSAFE tab texts as printed on the product pictures (EL1904 I1-I8 across
// the rows, EL2904 O1-O8 on its right half, plain grey tabs elsewhere)
const TS_OLIVE = (t) => ({ fill: "#B3B31C", edge: "#85860F", ink: "#2A2B10", text: t, fs: 6.4 });
const TS_GREY = { fill: "#A8A4A1", edge: "#7E7A77", ink: "#A8A4A1", text: "", fs: 6 };
const tsRows = (n0, pre) => Object.fromEntries([0, 1, 2, 3].flatMap((r) => [[n0 + r + 1, TS_OLIVE(`${pre}${r * 2 + 1}`)], [n0 + r + 5, TS_OLIVE(`${pre}${r * 2 + 2}`)]]));
const tsGrey = (a, b) => Object.fromEntries(Array.from({ length: b - a + 1 }, (_, i) => [a + i, TS_GREY]));
const TS_TABS = {
  EL1904: tsRows(0, "I"),
  EL2904: { ...tsGrey(1, 8), ...tsRows(8, "O") },
  EL2911: tsGrey(1, 16),
  EL2912: tsGrey(1, 8),
};
// yellow TwinSAFE housing parts
const TS_Y = { push: "#E7B10E", pushEdge: "#B98A05", slot: "#6B500C", entry: "#DDA70A", entryEdge: "#B08304", hole: "#3B2E0E", num: "#5E4A08", win: "#D8C21A", winEdge: "#A8960C" };
// EK1960 I/O module left edges (X5-X9), shared by pointGeom and CompactFace
function el12Tab(d, n) {
  if (d.safety) return TS_TABS[d.id]?.[n] || { hide: true };
  if (d.coupler || (d.cxk && !d.pinout)) return FEED_TAB[FEED_GROUPS[(n - 1) % 4].labels[n > 4 ? 1 : 0]];
  if (FEED12[fk(d)]) {
    const lb = feedGroupsFor(d)[(n - 1) % 4].labels[n > 4 ? 1 : 0];
    return { ...FEED_TAB[lb], ...FEED12[fk(d)].tabs?.[lb] };
  }
  if (d.pins) {
    // EL9186 / EL9187 carry olive marker tabs numbered across the rows
    // (01 02 / 03 04 …), the others show their potential
    if (PIN_TABS[fk(d)]?.[n]) return PIN_TABS[fk(d)][n];
    if (d.distTabs === "num") return { ...FEED_TAB.L, text: `0${((n - 1) % 4) * 2 + (n <= 4 ? 1 : 2)}`, fs: 6.4 };
    return FEED_TAB[DIST_TAB[d.pins[n - 1]] || "NC"];
  }
  const p = d.pinout?.[n - 1];
  const sig = { di: "I", do: "O", ai: "AI", ao: "AO" };
  if (p?.tab === "+") return { ...EL12_TAB.p24, text: "+", fs: 9 };
  if (p?.tab === "\u2212") return { ...EL12_TAB.gnd, text: "\u2212", fs: 9 };
  if (p?.tab) return { ...EL12_TAB.sig, text: p.tab, fs: p.tab.length > 2 ? 5.6 : 7 };
  if (p && sig[p.r]) return { ...EL12_TAB.sig, text: `${sig[p.r]}${p.ch ?? ""}`, fs: p.r.length > 1 && p.r[0] === "a" ? 6 : 7 };
  if (p?.r === "p24") return { ...EL12_TAB.p24, text: "+", fs: 9 };
  if (p?.r === "gnd") return { ...EL12_TAB.gnd, text: "−", fs: 9 };
  if (p?.r === "agnd") return { ...EL12_TAB.gnd, text: "GND", fs: 5.6 };
  if (p?.r === "pe") return { ...EL12_TAB.pe, text: "⏚", fs: 8 };
  return { ...EL12_TAB.none, text: String(n), fs: 6.4 };
}

// round wire entry of a 12 mm EL clamp (the clickable wiring point)
function RoundClamp({ x, y, hl, r, ys }) {
  const hd = !!r, R = r || 6.2;
  return (
    <g>
      {hl && (hd
        ? <rect x={x - 7.5} y={y - 15.5} width="15" height="22" rx="2" fill="none" stroke="#D71920" strokeWidth="1.4" strokeDasharray="3 2" />
        : <rect x={x - 9.5} y={y - 27} width="19" height="36" rx="2" fill="none" stroke="#D71920" strokeWidth="1.4" strokeDasharray="3 2" />)}
      <circle cx={x} cy={y} r={R} fill={ys ? TS_Y.entry : "#9EA2A6"} stroke={ys ? TS_Y.entryEdge : "#7C8084"} strokeWidth="0.5" />
      <circle cx={x} cy={y} r={R * 0.7} fill={ys ? TS_Y.hole : "#2E3134"} />
    </g>
  );
}

// wire opening of a black spring plug (EK1960 X3-X9)
function PlugHole({ x, y, hl }) {
  return (
    <g>
      {hl && <rect x={x - 6.5} y={y - 6} width="21" height="12" rx="2" fill="none" stroke="#D71920" strokeWidth="1.4" strokeDasharray="3 2" />}
      <circle cx={x} cy={y} r="4.4" fill="#0E1012" stroke="#4A4E52" strokeWidth="0.5" />
    </g>
  );
}

// square push-in opening of an ED clamp (the clickable wiring point)
function PushIn({ x, y, hl }) {
  return (
    <g>
      {hl && <rect x={x - 8} y={y - 18.5} width="16" height="26" rx="2" fill="none" stroke="#D71920" strokeWidth="1.4" strokeDasharray="3 2" />}
      <rect x={x - 6.5} y={y - 6.5} width="13" height="13" rx="0.8" fill="#D9DCDF" stroke="#A3A7AB" strokeWidth="0.5" />
      <rect x={x - 4.5} y={y - 4.5} width="9" height="9" rx="0.5" fill="#7D8185" />
      <rect x={x - 4.5} y={y - 4.5} width="9" height="1.6" rx="0.5" fill="#55595D" />
    </g>
  );
}

// ED marker-label colour by signal type, as on Beckhoff's ED terminals:
// inputs yellow, outputs red, analog inputs green, analog outputs blue
const ED_MARK = { di: ["#EBC31E", "#B8941A"], do: ["#D8322E", "#9E1F1C"], ai: ["#3DAF4B", "#28803A"], ao: ["#2F7FD0", "#1F5C9A"] };
// EL marker labels by signal type (checked against Beckhoff pictures: EL1008
// yellow, EL2008 red, EL3004 green, EL4004 blue). Inputs and mixed keep the
// approved EL yellow.
const elMark = (d) => {
  if (d.coupler) return ["#C96E14", "#94500B"]; // couplers: orange
  // TwinSAFE (product pictures): olive on safe inputs, red on safe outputs, grey on the logic
  if (d.safety) return !d.io ? ["#A8A4A1", "#7E7A77"] : d.io === "di" ? ["#B9B81E", "#878710"] : ["#D3262B", "#9B191D"];
  const f = FEED12[fk(d)];
  if (f) return f.mark === "grey" ? ["#A8A4A1", "#7E7A77"] : ["#C96E14", "#94500B"]; // feeds: orange, EL9410 grey
  if (d.pins) return ["#A8A4A1", "#7E7A77"]; // distribution: grey
  return d.io === "do" || d.io === "ai" || d.io === "ao" ? ED_MARK[d.io] : ["#DCD13B", "#A39A22"];
};

// ED push-in face (M7, confirmed on the ED1008 and ED1859). Geometry
// mirrors pointGeom's ED branch; LED n sits beside clamp n's column.
function EdFace({ d, W, cols, states, print = true, prime = false }) {
  const n = d.hd ? 16 : 8, rows = n / 2;
  // communication / encoder / drive EDs carry orange markers (ED7062 picture)
  const [mk, mkE] = ED_MARK[d.io] || (d.fn === "mot" || d.fn === "sys" ? ["#F0961C", "#BF730E"] : ED_MARK.di);
  // an illustrative Data Matrix pattern, stable per part (not a real code)
  let seed = [...d.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
  const dots = [];
  for (let cx = 0; cx < 26; cx++) for (let cy = 0; cy < 7; cy++)
    if (cx === 0 || cy === 6 || rnd() < 0.45) dots.push(<rect key={`${cx}-${cy}`} x={W / 2 - 13 + cx} y={2.4 + cy} width="1" height="1" fill="#1E2124" />);
  const top = 29.5, h = rows === 4 ? 44 : 46, pitch = (h - 6) / rows;
  const sig = { di: "I", do: "O", ai: "AI", ao: "AO" };
  return (
    <g>
      {ED.g.map((g) => <rect key={g} x="3" y={g - 4} width={W - 6} height="58" rx="1.2" fill="#ECEEF0" stroke="#C3C7CB" strokeWidth="0.5" />)}
      <rect x={W / 2 - 14} y="1.6" width="28" height="8.4" rx="0.6" fill="#FFFFFF" stroke="#C3C7CB" strokeWidth="0.4" />
      {dots}
      <rect x="4.5" y="11.5" width="21.5" height="15.5" rx="1" fill={mk} stroke={mkE} strokeWidth="0.5" />
      <rect x={W - 26} y="11.5" width="21.5" height="15.5" rx="1" fill={mk} stroke={mkE} strokeWidth="0.5" />
      <rect x={W / 2 - 9.5} y={top} width="19" height={h} rx="1" fill="#D3E3CC" stroke="#A9BBA2" strokeWidth="0.5" />
      <rect x={W / 2 - 7.9} y={top + 1.6} width="15.8" height={h - 3.2} rx="0.6" fill="#5B5F63" />
      {Array.from({ length: n }).map((_, s) => {
        const c = s < rows ? 0 : 1, r = s % rows;
        const y = top + 3 + r * pitch + (pitch - 3.4) / 2, x = c ? W / 2 + 1.3 : W / 2 - 6.3, on = states[s];
        const col = on === "red" ? "#FF3B30" : "#B7EE3F";
        return (
          <g key={s}>
            <rect x={x} y={y} width="5" height="3.4" rx="0.5" fill="#747A7F" />
            {on && <rect x={x} y={y} width="5" height="3.4" rx="0.5" fill={col} />}
            {on && <rect x={x} y={y} width="5" height="3.4" rx="0.5" fill={col} opacity="0.55" filter="blur(1.2px)" />}
            <text x={c ? W - 11.5 : 11.5} y={y + 2.9} fill="#3A3F44" fontSize={rows === 4 ? 5.2 : 3.9} fontWeight="500" fontFamily="system-ui" textAnchor="middle">{s + 1}</text>
          </g>
        );
      })}
      {Array.from({ length: n }).map((_, s) => {
        const ci = s < rows ? 0 : 1, cx = cols[ci], y = edPointY(d, s), by = y - (d.hd ? 16.5 : 17.5);
        const p = d.pinout?.[s];
        const tab = !d.hd && (p && sig[p.r] ? { fill: "#EBC31E", edge: "#B8941A", ink: "#1E1E16", text: `${sig[p.r]}${p.ch ?? ""}`, fs: p.r[0] === "a" ? 7 : 9 }
          : p?.r === "p24" ? { ...EL12_TAB.p24, text: "+", fs: 10 } : p?.r === "gnd" ? { ...EL12_TAB.gnd, text: "\u2212", fs: 10 }
          : p?.r === "pe" ? { ...EL12_TAB.pe, text: "\u23DA", fs: 9 } : { ...EL12_TAB.none, text: String(s + 1), fs: 7.5 });
        return (
          <g key={s}>
            {tab && <rect x={cx - 10.25} y={y - 41.5} width="20.5" height="17" rx="1" fill={tab.fill} stroke={tab.edge} strokeWidth="0.5" />}
            {tab && <text x={cx} y={y - 41.5 + 8.5 + tab.fs * 0.36} fill={tab.ink} fontSize={tab.fs} fontWeight="600" fontFamily="system-ui" textAnchor="middle">{tab.text}</text>}
            <rect x={cx - 6.5} y={by} width="13" height="7.5" rx="0.8" fill="#EE7A3C" stroke="#B9561F" strokeWidth="0.5" />
            <rect x={cx - 5.5} y={by + 3} width="11" height="0.7" fill="#B9561F" opacity="0.7" />
            <rect x={cx - 5.5} y={by + 5} width="11" height="0.7" fill="#B9561F" opacity="0.7" />
            <circle cx={cx - 0.5} cy={by + 0.6} r="1.7" fill="#2B2E31" />
            <text x={cx + 9.1} y={by + 6.6} fill="#3A3F44" fontSize="4.6" fontWeight="500" fontFamily="system-ui" textAnchor="middle">{s + 1}{prime ? "′" : ""}</text>
          </g>
        );
      })}
      {print && <text x="5" y={TH - 13.8} fill="#2B2F33" fontSize="6" fontWeight="800" fontFamily="system-ui" style={{ letterSpacing: "0.2px" }}>BECKHOFF</text>}
      {print && <text x="5" y={TH - 5.6} fill="#2B2F33" fontSize="5.6" fontWeight="600" fontFamily="ui-monospace,monospace">{d.id}</text>}
    </g>
  );
}

// index into sim.ch (channel key n - 1) for clamp point s, or -1
function pointChannelIdx(d, s) {
  const p = d.pinout?.[s];
  if (d.io === "mix") return p && SIGNAL_ROLES.includes(p.r) ? s : -1;
  if (d.pinout) return p && SIGNAL_ROLES.includes(p.r) ? p.ch - 1 : -1;
  return d.io && d.io !== "mix" && !d.noSig && s < d.ch ? s : -1;
}

// HD 16-point face (M7, confirmed on the EL1859 pilot). Rows mirror
// pointGeom's hd16 branch; LED n sits beside signal n, 1-8 left, 9-16 right.
function Hd16Face({ d, W, cols, states, print = true, prime = false }) {
  const beckhoff = print && (!d.brand || d.brand === "beckhoff");
  const ysRow = (row) => !!d.safety && (!d.coupler || row >= 5);
  return (
    <g>
      {d.safety && d.coupler && <rect x="1" y="251" width={W - 2} height={TH - 252} rx="1" fill="url(#ybody)" stroke="#C99A00" strokeWidth="0.5" />}
      {print && <text x={W / 2} y="9.2" fill="#2B2F33" fontSize="6.4" fontWeight="700" fontFamily="ui-monospace,monospace" textAnchor="middle">{d.id}</text>}
      <rect x="4.5" y="12" width="20.5" height="12" rx="1" fill={elMark(d)[0]} stroke={elMark(d)[1]} strokeWidth="0.5" />
      <rect x={W - 25} y="12" width="20.5" height="12" rx="1" fill={elMark(d)[0]} stroke={elMark(d)[1]} strokeWidth="0.5" />
      <rect x={W / 2 - 13.5} y="28" width="27" height="72" rx="1.5" fill={d.safety && !d.coupler ? TS_Y.win : "#C9CCCF"} stroke={d.safety && !d.coupler ? TS_Y.winEdge : "#999DA1"} strokeWidth="0.5" />
      <rect x={W / 2 - 11.5} y="30" width="23" height="68" rx="1" fill={d.pins ? "#4F5859" : "#2C2F32"} />
      {!d.pins && Array.from({ length: 16 }).map((_, s) => {
        const c = s < 8 ? 0 : 1, y = 32.5 + (s % 8) * 8.4, x = W / 2 - 10 + c * 11, on = states[s];
        const col = on === "red" ? "#FF3B30" : "#46E36E";
        return (
          <g key={s}>
            <rect x={x} y={y} width="9" height="4.5" rx="0.7" fill="#4A4E52" />
            {on && <rect x={x} y={y} width="9" height="4.5" rx="0.7" fill={col} />}
            {on && <rect x={x} y={y} width="9" height="4.5" rx="0.7" fill={col} opacity="0.55" filter="blur(1.6px)" />}
            <text x={c ? W - 9 : 9.6} y={y + 3.6} fill="#51565B" fontSize="4.2" fontWeight="600" fontFamily="system-ui" textAnchor="middle">{s + 1}</text>
          </g>
        );
      })}
      {HD16.rows.map((cy, row) => cols.map((cx, ci) => (
        <g key={`${row}-${ci}`}>
          <rect x={cx - 6.5} y={cy - 14.5} width="13" height="8.5" rx="1" fill={ysRow(row) ? TS_Y.push : "#B3B7BB"} stroke={ysRow(row) ? TS_Y.pushEdge : "#8C9094"} strokeWidth="0.5" />
          <rect x={cx - 4.5} y={cy - 12.5} width="9" height="4.5" rx="0.6" fill={ysRow(row) ? TS_Y.slot : "#585C60"} />
          <text x={cx - 9} y={cy - 9} fill={ysRow(row) ? TS_Y.num : "#51565B"} fontSize="4.2" fontWeight="600" fontFamily="system-ui" textAnchor="middle">{ci * 8 + row + 1}{prime ? "′" : ""}</text>
        </g>
      )))}
      {beckhoff && <text x={W / 2} y="185.2" fill="#2B2F33" fontSize="5.6" fontWeight="800" fontFamily="system-ui" textAnchor="middle" style={{ letterSpacing: "0.3px" }}>BECKHOFF</text>}
      <rect x="2.5" y="244.4" width={W - 5} height="0.7" fill="#B9BDC1" />
    </g>
  );
}

// 12 mm EL terminal face (M7, confirmed on the EL1002 pilot). Geometry
// mirrors pointGeom's el12 branch: rows at EL12.gTop + row·gh, each a tab,
// a release button and the wire entry (drawn by TerminalG).
function El12Face({ d, W, cols, states, print = true, n0 = 0, prime = false }) {
  const led = (on, x, y, key) => {
    const col = on === "red" ? "#FF3B30" : "#46E36E";
    return (
      <g key={key}>
        <rect x={x} y={y} width="14" height="5" rx="0.8" fill="#4A4E52" />
        {on && (
          <g>
            <rect x={x} y={y} width="14" height="5" rx="0.8" fill={col} />
            <rect x={x} y={y} width="14" height="5" rx="0.8" fill={col} opacity="0.55" filter="blur(2px)" />
            {(on === "blink" || on === "flash") && (
              <animate attributeName="opacity" values={on === "blink" ? "1;1;0;0" : "1;0;0;0;0"} dur={on === "blink" ? "0.4s" : "1.2s"} calcMode="discrete" repeatCount="indefinite" />
            )}
          </g>
        )}
      </g>
    );
  };
  const beckhoff = print && (!d.brand || d.brand === "beckhoff");
  return (
    <g>
      {/* marker labels */}
      <rect x="4.5" y="6" width="20.5" height="13" rx="1" fill={elMark(d)[0]} stroke={elMark(d)[1]} strokeWidth="0.5" />
      <rect x={W - 25} y="6" width="20.5" height="13" rx="1" fill={elMark(d)[0]} stroke={elMark(d)[1]} strokeWidth="0.5" />
      {/* KL housings: round LEDs, 2 per row, straight on the housing */}
      {d.kled === 8 ? (
        // newer KL: 8 small round LEDs on a grey panel
        <g>
          <rect x="7" y="24" width={W - 14} height="38" rx="1.2" fill="#BFC3C7" stroke="#A3A7AB" strokeWidth="0.5" />
          {Array.from({ length: 8 }).map((_, s) => {
            const on = states[s] || false, x = W / 2 + (s % 2 ? 4.6 : -4.6), y = 30 + Math.floor(s / 2) * 8.6;
            return (
              <g key={`kl${s}`}>
                <circle cx={x} cy={y} r="3" fill={on ? "#46E36E" : "#7E8A72"} stroke="#6F746F" strokeWidth="0.4" />
                {on && <circle cx={x} cy={y} r="3" fill="#46E36E" opacity="0.55" filter="blur(1.5px)" />}
              </g>
            );
          })}
        </g>
      ) : d.kled ? Array.from({ length: d.kled }).map((_, s) => {
        // older KL: large round LEDs straight on the housing
        const on = states[s] || false, x = cols[s % 2], y = 31 + Math.floor(s / 2) * 14;
        const red = d.kledC === "red", lit = red ? "#FF3B30" : "#46E36E";
        return (
          <g key={`kl${s}`}>
            <circle cx={x} cy={y} r="6" fill="#B9BDC1" />
            <circle cx={x} cy={y} r="5" fill={on ? lit : red ? "#6A2E2B" : "#4B403B"} stroke={on ? shade(lit, 0.75) : "#2E2723"} strokeWidth="0.5" />
            {on && <circle cx={x} cy={y} r="5" fill={lit} opacity="0.55" filter="blur(2px)" />}
          </g>
        );
      }) : <>
      {/* LED window: 4 rows × 2, slot s at row ⌊s/2⌋, column s mod 2 */}
      <rect x="6" y="23" width={W - 12} height="40" rx="1.5" fill={d.safety ? TS_Y.win : "#C9CCCF"} stroke={d.safety ? TS_Y.winEdge : "#999DA1"} strokeWidth="0.5" />
      <rect x="8" y="25" width={W - 16} height="36" rx="1" fill="#2C2F32" />
      {Array.from({ length: 8 }).map((_, s) => led(states[s] || false, cols[s % 2] - 7, 27.5 + Math.floor(s / 2) * 8.5, s))}
      </>}
      {/* clamp rows */}
      {[0, 1].map((ci) => [0, 1, 2, 3].map((row) => {
        const n = n0 + ci * 4 + row + 1, g = EL12.gTop + row * EL12.gh, cx = cols[ci], t = el12Tab(d, n), ys = !!d.safety;
        return (
          <g key={n}>
            {!t.hide && <rect x={cx - 9.5} y={g} width="19" height="11" rx="1" fill={t.fill} stroke={t.edge} strokeWidth="0.5" />}
            {!t.hide && <text x={cx} y={g + 5.5 + t.fs * 0.36} fill={t.ink} fontSize={t.fs} fontWeight="700" fontFamily="system-ui" textAnchor="middle">{t.text}</text>}
            <rect x={cx - 7} y={g + 15} width="14" height="13" rx="1.2" fill={ys ? TS_Y.push : "#B3B7BB"} stroke={ys ? TS_Y.pushEdge : "#8C9094"} strokeWidth="0.5" />
            <rect x={cx - 5} y={g + 17} width="10" height="8" rx="0.8" fill={ys ? TS_Y.slot : "#585C60"} />
            <text x={cx - 8.2} y={g + 33.6} fill={ys ? TS_Y.num : "#51565B"} fontSize="4.4" fontWeight="600" fontFamily="system-ui" textAnchor="middle">{prime ? `${n - n0}′` : n}</text>
          </g>
        );
      }))}
      {/* part print */}
      {print && <text x={W / 2} y={TH - 20.5} fill="#2B2F33" fontSize={d.id.length > 6 ? 5 : 6.4} fontWeight="700" fontFamily="ui-monospace,monospace" textAnchor="middle">{d.id}</text>}
      {beckhoff && <text x={W / 2} y={TH - 12} fill="#2B2F33" fontSize="5.6" fontWeight="800" fontFamily="system-ui" textAnchor="middle" style={{ letterSpacing: "0.3px" }}>BECKHOFF</text>}
    </g>
  );
}

function ElFace({ d, W, uid, geom, wiredPts, powered = true, sim = null }) {
  const b = geom.block || {};
  const cols = b.cols || [W * 0.30, W * 0.70];
  const isFeedLike = !!d.feed;
  // LEDs light only when the terminal actually receives power/E-bus; a dead
  // (stranded) terminal keeps its LED dots but shows them all off.
  // While simulating, a channel LED shows that channel's real state.
  const ledStates = [];
  if (sim) {
    if (d.io && sim.ch) for (let s = 0; s < d.ch; s++) ledStates.push(!!sim.ch[ledChannel(s, d)]);
    else if (d.feed) ledStates.push(!!sim.up, !!sim.up);
    else if (d.fn === "mot" || d.fn === "pos") ledStates.push(sim.run || false, false, false, false);
    else if (d.fn === "saf" && !d.io) ledStates.push(sim.run || false, false);
  } else if (d.io) for (let c = 0; c < d.ch; c++) ledStates.push(powered && wiredPts.has(`${uid}:${channelPoint(d, c)}`));
  else if (d.feed) ledStates.push(powered, powered); // Us / Up
  else if (d.fn === "mot" || d.fn === "pos") ledStates.push(powered, false, false, false);
  else if (d.fn === "saf" && !d.io) ledStates.push(powered, false);

  if (b.fused) {
    const fed = geom.pts.some((p, i) => p.label === "+" && wiredPts.has(`${uid}:${i}`));
    return <FusedFace d={d} W={W} cols={cols} power={sim ? !!sim.up : powered && fed} />;
  }
  if (b.feed12) {
    // us: E-bus supply (clamp 1 / 5), up: power-contact feed (+ or L), run:
    // E-bus alive. Off-sim a supply LED lights once its clamp is wired; the
    // diag LEDs stay off.
    const fed = (lbs) => geom.pts.some((p, i) => lbs.includes(p.label) && wiredPts.has(`${uid}:${i}`));
    const lit = (k) => k === "us" ? (sim ? !!sim.us : powered && fed(["24V", "S+"]))
      : k === "up" ? (sim ? !!sim.up : powered && fed(["+", "L"]))
      : k === "run" ? (sim ? !!sim.alive : powered) : false;
    return <El12Face d={d} W={W} cols={cols} states={FEED12[fk(d)].leds.map(lit)} />;
  }
  if (b.logic) {
    // EL6910 / EL6930: the LEDs sit in the bottom two rows (Run green, the rest red diag)
    const run = sim ? sim.run || false : powered;
    return <El12Face d={d} W={W} cols={cols} states={[false, false, false, false, run, false, false, false]} />;
  }
  if (b.el24) {
    // inputs light the left window in channel order, outputs the right one
    const lit = (i) => (sim ? !!sim.ch?.[i] : powered && wiredPts.has(`${uid}:${i}`));
    const sigs = (r) => (d.pinout || []).map((q, i) => ({ q, i })).filter((x) => x.q?.r === r).sort((a, b) => a.q.ch - b.q.ch);
    let left, right = [];
    if (d.io === "mix") {
      left = sigs("di").map((x) => lit(x.i));
      right = sigs("do").map((x) => lit(x.i));
    } else left = ledStates.slice(0, 8);
    return (
      <g>
        <rect x="52.6" y="4" width="0.8" height={TH - 8} fill="#000" opacity="0.08" />
        <El12Face d={d} W={53} cols={[17, 36]} states={left} />
        <g transform="translate(53 0)"><El12Face d={d} W={53} cols={[17, 36]} states={right} print={false} n0={8} prime={!d.safety} /></g>
      </g>
    );
  }
  if (b.el12 && PIN_LEDS[fk(d)]) return <El12Face d={d} W={W} cols={cols} states={PIN_LEDS[fk(d)].map(() => (sim ? !!sim.up : powered))} />;
  if (b.el12) return <El12Face d={d} W={W} cols={cols} states={ledStates.slice(0, 8)} />;
  if (b.ed2 || b.hd2) {
    // two 16-point blocks side by side (board 06); the run LED on the left
    const st = [ledStates[0] || false];
    const L = [b.cols[0], b.cols[1]], R = [b.cols[0], b.cols[1]];
    return (
      <g>
        <rect x="52.6" y="4" width="0.8" height={TH - 8} fill="#000" opacity="0.08" />
        {b.ed2 ? <EdFace d={{ ...d, hd: true }} W={53} cols={L} states={st} />
          : <Hd16Face d={d} W={53} cols={L} states={st} />}
        <g transform="translate(53 0)">
          {b.ed2 ? <EdFace d={{ ...d, hd: true }} W={53} cols={R} states={[]} print={false} prime />
            : <Hd16Face d={d} W={53} cols={R} states={[]} print={false} prime />}
        </g>
      </g>
    );
  }
  if (b.ed) {
    const st = Array.from({ length: d.hd ? 16 : 8 }, (_, s) => {
      const i = pointChannelIdx(d, s);
      if (i < 0) return false;
      return sim ? !!sim.ch?.[i] : powered && wiredPts.has(`${uid}:${s}`);
    });
    return <EdFace d={d} W={W} cols={cols} states={st} />;
  }
  if (b.hd16) {
    const hd = Array.from({ length: 16 }, (_, s) => {
      const i = pointChannelIdx(d, s);
      if (i < 0) return false;
      return sim ? !!sim.ch?.[i] : powered && wiredPts.has(`${uid}:${s}`);
    });
    return <Hd16Face d={d} W={W} cols={cols} states={hd} />;
  }

  return (
    <g>
      <OrangeLabels cx1={cols[0]} cx2={cols[1]} />
      <LedWindow x={W * 0.13} y={18} w={W * 0.74} h={d.hd ? 52 : 44} states={ledStates.slice(0, d.hd ? 16 : 8)} />
      {/* type print: vertical along center seam like the real housing */}
      <text x={W / 2} y={172} fill={M.txt} fontSize="5.8" fontWeight="700"
        fontFamily="ui-monospace,monospace" textAnchor="middle"
        transform={`rotate(-90 ${W / 2} 172)`} style={{ letterSpacing: "0.4px" }}>{d.id}</text>
      {d.safety && <text x={W / 2} y={TH - 14} fill={M.txt} fontSize="4.4" fontFamily="system-ui" textAnchor="middle">TwinSAFE</text>}

      {isFeedLike ? (
        // feed terminals: colored tab groups like the coupler power section
        feedGroupsFor(d).map((g, gi) => {
          const gTop = (geom.block?.gTop ?? 64) + gi * (geom.block?.gh ?? (TH - 24 - 64) / 4);
          return (
            <g key={gi}>
              <Tab x={cols[0]} y={gTop + 4} color={g.colors[0]} text={g.labels[0]} />
              <Tab x={cols[1]} y={gTop + 4} color={g.colors[1]} text={g.labels[1]} />
            </g>
          );
        })
      ) : d.dist ? (
        geom.pts.map((p, i) => (
          <Tab key={i} x={p.x} y={p.y - 28} color={d.dist === "24V" ? "red" : "blue"} text={d.dist} w={16} h={8.5} />
        ))
      ) : (
        // grey number tabs above each clamp pair, matching the coupler block look
        geom.pts.length > 0 && !d.hd && geom.pts.map((p, i) => (
          <g key={i}>
            <rect x={p.x - 6.5} y={p.y - 28} width="13" height="8.5" rx="1.2" fill="#C9CBCE" stroke="rgba(0,0,0,0.25)" strokeWidth="0.5" />
            <rect x={p.x - 5.5} y={p.y - 27.2} width="11" height="1.2" rx="0.6" fill="rgba(255,255,255,0.5)" />
            <text x={p.x} y={p.y - 21.6} fill={M.txt} fontSize="5.2" fontWeight="700" fontFamily="ui-monospace,monospace" textAnchor="middle">{p.label}</text>
          </g>
        ))
      )}
    </g>
  );
}

/* --- M7 coupler family (board 04) ------------------------------------ */
// RJ45 jack as Beckhoff mounts it: turned 90°, the contacts in a column on
// one side, the latch notch and the two LEDs on the other (EK1100: contacts
// right; EK1110 / EK1122: contacts left, yellow LED over green).
function RjJack({ cx, cy, contacts = "right", la = true, top = "#46E36E", bot = "#8FCB3A" }) {
  // drawn contacts-right (EK1100) and mirrored for contacts-left; proportions
  // from the product picture: a tall opening with the latch step on the LED
  // side, a small LED window above it and a larger LED below
  const flip = contacts === "right" ? "" : " scale(-1 1)";
  return (
    <g transform={`translate(${cx} ${cy})${flip}`}>
      <rect x="-27.5" y="-33.5" width="55" height="67" rx="3.5" fill="#C4C8CC" stroke="#8E9398" strokeWidth="0.6" />
      <rect x="-26" y="-32" width="52" height="64" rx="2.5" fill="url(#rjshield)" stroke="rgba(255,255,255,0.7)" strokeWidth="0.6" />
      {/* opening with the latch step */}
      <path d="M -8 -25 H 21 V 27 H -8 V 13 H -17 V -7 H -8 Z" fill="#141618" stroke="#5E6368" strokeWidth="0.7" strokeLinejoin="round" />
      <path d="M -6.5 -23.5 H 19.5 V -19 H -6.5 Z" fill="#000" opacity="0.35" />
      {/* contact carrier and the eight gold contacts */}
      <rect x="10" y="-17" width="9.5" height="36" rx="0.8" fill="#34383C" />
      {Array.from({ length: 8 }).map((_, i) => (
        <rect key={i} x="11" y={-14.6 + i * 4.2} width="8.5" height="1.5" rx="0.5" fill="#D7B24A" />
      ))}
      {/* LEDs: small window above the step, a larger lens below */}
      <rect x="-21" y="-27" width="10" height="12" rx="1" fill={la ? top : "#4A4E52"} stroke="rgba(0,0,0,0.25)" strokeWidth="0.5" />
      <rect x="-20" y="-26" width="8" height="3" rx="0.6" fill="#fff" opacity="0.35" />
      <rect x="-21" y="15" width="10" height="12" rx="1" fill={bot} opacity={la ? 1 : 0.4} stroke="rgba(0,0,0,0.25)" strokeWidth="0.5" />
      <rect x="-20" y="16" width="8" height="3" rx="0.6" fill="#fff" opacity="0.35" />
    </g>
  );
}

// SC duplex fiber socket pair (EK1501)
function ScPort({ cx, cy }) {
  return (
    <g>
      <rect x={cx - 26} y={cy - 38} width="52" height="76" rx="2" fill="#C9CCCF" stroke="#9A9EA2" strokeWidth="0.6" />
      {[-18, 18].map((dy) => (
        <g key={dy}>
          <rect x={cx - 18} y={cy + dy - 15} width="36" height="30" rx="2" fill="#5A5F64" stroke="#3E4246" strokeWidth="0.6" />
          <rect x={cx - 11} y={cy + dy - 8} width="22" height="16" rx="1.5" fill="#2A2D30" />
          <rect x={cx - 3} y={cy + dy - 3} width="6" height="6" rx="1" fill="#8A8F94" />
        </g>
      ))}
    </g>
  );
}

const vprint = (x, y, txt, fs, fill, mono = false) => (
  <text x={x} y={y} transform={`rotate(-90 ${x} ${y})`} fill={fill} fontSize={fs} fontWeight={mono ? 700 : 800}
    fontFamily={mono ? "ui-monospace,monospace" : "system-ui"} style={{ letterSpacing: mono ? "0" : "0.4px" }}>{txt}</text>
);

// EK1960 TwinSAFE compact controller (board 05): network / address module,
// status strip, red brand band, then the relay module X4 and the I/O modules
// X5-X9, each a black LED panel over a spring plug. Plug labels, LED names
// and the pin order are the EK1960 manual's; wire openings are drawn by
// TerminalG (pointGeom's compact branch).
function CompactFace({ d, W, sim = null }) {
  const alive = sim ? !!sim.alive : true;
  const pins = d.pinout || [];
  const G = "#46E36E", R = "#FF3B30", INK = "#E8EAEC";
  const plug = (x, y0, n, pitch) => (
    <g>
      <rect x={x - 2} y={y0 - 4} width="34" height={n * pitch + 8} rx="2" fill="#26292C" stroke="#111315" strokeWidth="0.6" />
      <rect x={x + 32} y={y0 + 6} width="5" height={n * pitch - 12} rx="1" fill="#3A3E42" />
    </g>
  );
  const pusher = (x, cy, pitch, key) => <rect key={key} x={x + 18} y={cy - pitch * 0.36} width="9" height={pitch * 0.72} rx="1" fill="#E7E9EB" stroke="#9EA3A8" strokeWidth="0.4" />;
  const pinTxt = (x, cy, t, key) => <text key={key} x={x} y={cy + 1.8} fill={TS_Y.num} fontSize="5" fontWeight="600" fontFamily="system-ui">{t}</text>;
  const chLit = (i) => !!(sim?.ch?.[i]);
  // module list: [x, width, plug name, first point, count, legend]
  const mods = [[212, 133, "X4", 4, 10, "Relais"], ...TS_MODS.map((x, k) => [x, k === 4 ? W - x - 2 : 130, `X${5 + k}`, 14 + k * 10, 10, k % 2 ? "dig in" : "dig out"])];
  const status = [["EC Link 1", alive], ["EC Run", alive], ["EC Err", false, R], ["EC Link 2", alive], ["S PLC", sim ? sim.run || false : true], ["FSoE", alive], ["Us", alive], ["GND"], ["Up", alive], ["GND"]];
  return (
    <g>
      {/* network / address module */}
      <rect x="108" y="0" width="1" height={TH} fill="#000" opacity="0.12" />
      <text x="100" y="14" fill="#3A3F44" fontSize="5.4" fontWeight="600" fontFamily="system-ui" textAnchor="end">X1</text>
      <text x="100" y="132" fill="#3A3F44" fontSize="5.4" fontWeight="600" fontFamily="system-ui" textAnchor="end">X2</text>
      <g transform="translate(46 46) scale(0.78)"><RjJack cx={0} cy={0} la={alive} /></g>
      <g transform="translate(46 102) scale(0.78)"><RjJack cx={0} cy={0} la={alive} /></g>
      {[[164, "×256"], [202, "×16"], [238, "×1"]].map(([y, t]) => (
        <g key={t}>
          <circle cx="40" cy={y} r="11" fill="#E3B10C" stroke="#C99A00" strokeWidth="0.5" />
          {Array.from({ length: 16 }).map((_, k) => <circle key={k} cx={40 + 14.5 * Math.cos(k * Math.PI / 8)} cy={y + 14.5 * Math.sin(k * Math.PI / 8)} r="0.7" fill="#3A3F44" />)}
          <circle cx="40" cy={y} r="8" fill="#2B2E31" />
          <rect x="39" y={y - 7} width="2" height="7" fill="#C9CCCF" />
          <text x="58" y={y + 5} fill="#3A3F44" fontSize="5" fontFamily="system-ui">{t}</text>
        </g>
      ))}
      {plug(36, 272, 4, 12)}
      {[0, 1, 2, 3].map((k) => pusher(36, 278 + 12 * k, 12, `p${k}`))}
      {[0, 1, 2, 3].map((k) => pinTxt(14, 278 + 12 * k, pins[k]?.t, `t${k}`))}
      <text x="78" y="326" fill="#3A3F44" fontSize="5.4" fontWeight="600" fontFamily="system-ui">X3</text>
      {/* status strip, serial label, red BECKHOFF band */}
      <rect x="114" y="14" width="70" height="114" rx="2" fill="#151719" />
      {status.map(([t, on, col = G], k) => {
        const y = 24 + k * 10.2;
        return (
          <g key={k}>
            {on === undefined
              ? <rect x="120" y={y - 1.2} width="5" height="2.4" fill={INK} />
              : <circle cx="122.5" cy={y} r="2.6" fill={on ? col : "#3A3E42"} />}
            <text x="129" y={y + 2} fill={INK} fontSize="5.2" fontFamily="system-ui">{t}</text>
          </g>
        );
      })}
      <rect x="126" y="218" width="20" height="20" fill="#FFFFFF" stroke="#2B2F33" strokeWidth="0.6" />
      {[[128, 220], [139, 220], [128, 231], [134, 226], [141, 232], [136, 221], [130, 228]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="4" height="4" fill="#2B2F33" />)}
      <text x="124" y="254" fill="#3A3F44" fontSize="5" fontFamily="system-ui">Serial No.</text>
      <text x="124" y="262" fill="#3A3F44" fontSize="5" fontFamily="system-ui">date code</text>
      <rect x="186" y="0" width="26" height={TH} fill="#D9262B" />
      {vprint(203, TH - 8, "BECKHOFF", 11, "#FFFFFF")}
      {vprint(209.5, 242, d.id, 5, "#FFE3E3", true)}
      {/* relay and I/O modules */}
      {mods.map(([x, w, name, i0, n, leg], k) => {
        const relay = k === 0, pitch = relay ? 17.5 : 12.4, y0 = relay ? 146 : 198;
        return (
          <g key={name}>
            <rect x={x} y="0" width="1" height={TH} fill="#000" opacity="0.12" />
            <rect x={x + 6} y="14" width={w - 12} height="114" rx="2" fill="#151719" />
            {k === 2 && <path d={`M${x + 6} 14 h${w - 40} l-40 114 h-${w - 52} z`} fill="#FFFFFF" opacity="0.08" />}
            <text x={x + w - 12} y="24" fill={INK} fontSize="5.2" fontFamily="system-ui" textAnchor="end">{leg}</text>
            {relay && <text x={x + w - 12} y="31" fill={INK} fontSize="5.2" fontFamily="system-ui" textAnchor="end">in/out</text>}
            {(relay || leg === "dig out") && <text x={x + w - 12} y={23 + 5 * 10.4 + 2} fill={INK} fontSize="5.2" fontFamily="system-ui" textAnchor="end">{relay ? "Relais" : "dig out"}</text>}
            {relay && <text x={x + w - 12} y={23 + 5 * 10.4 + 9} fill={INK} fontSize="5.2" fontFamily="system-ui" textAnchor="end">in/out</text>}
            {Array.from({ length: n }).map((_, j) => {
              const i = i0 + j, q = pins[i];
              if (!q || q.t === "n.c.") return null;
              // the LED panel lists the signals top to bottom (relay: 4.1-4.4, gap, 4.5-4.8)
              const row = relay ? (j < 4 ? j : j - 1) : j, y = 23 + row * 10.4;
              const up = q.r === "usup";
              const on = up ? alive : relay ? false : chLit(i);
              return (
                <g key={j}>
                  <text x={x + 38} y={y + 2} fill={INK} fontSize="5" fontFamily="system-ui" textAnchor="end">{q.t}</text>
                  {relay && q.io === "out"
                    ? <rect x={x + 43.5} y={y - 1.2} width="5" height="2.4" fill={INK} />
                    : <circle cx={x + 46} cy={y} r="2.6" fill={on ? G : "#3A3E42"} />}
                  {up && <text x={x + w - 12} y={y + 2} fill={INK} fontSize="5.2" fontFamily="system-ui" textAnchor="end">24V</text>}
                </g>
              );
            })}
            {plug(x + 58, y0, n, pitch)}
            {Array.from({ length: n }).map((_, j) => {
              const q = pins[i0 + j], cy = y0 + pitch * (j + 0.5);
              return q && q.t !== "n.c." ? <g key={j}>{pusher(x + 58, cy, pitch)}{pinTxt(x + 30, cy, q.t)}</g> : null;
            })}
            <text x={x + w - 10} y="326" fill="#3A3F44" fontSize="5.4" fontWeight="600" fontFamily="system-ui" textAnchor="end">{name}</text>
          </g>
        );
      })}
    </g>
  );
}

function CouplerM7Face({ d, W, geom, sim = null }) {
  const b = geom.block, bx = b.bx, hx = (bx - 14) / 2;
  const la = sim ? !!sim.alive : true;
  const states = sim ? [!!sim.us, !!sim.up, !!sim.alive, sim.run || false] : [true, false, true, true];
  const hd = Array.from({ length: 16 }, (_, s) => {
    const q = d.pinout?.[s];
    return !!(q && (q.r === "di" || q.r === "do") && sim?.ch?.[s]);
  });
  return (
    <g>
      {/* housing (left), seam strip, rail latch */}
      <rect x="0.5" y="0" width={bx - 14} height={TH} rx="1.5" fill="url(#cplrbody)" />
      <rect x={bx - 14} y="0" width="14" height={TH} fill="#E9EBED" stroke="#B9BDC1" strokeWidth="0.4" />
      <rect x="-3" y="182" width="5" height="24" rx="1.2" fill="#E8A21A" stroke="#B87A0E" strokeWidth="0.5" />
      {d.fiber ? (
        <g>
          {[0, 1].map((k) => <circle key={k} cx={hx - 22} cy={18 + k * 10} r="3.4" fill={la ? "#46E36E" : "#4A4E52"} />)}
          <ScPort cx={hx - 8} cy={142} />
          <ScPort cx={hx - 8} cy={254} />
          {[["RUN", sim ? sim.run || false : true], ["LINK/ACT", la]].map(([t, on], k) => (
            <g key={t}>
              <circle cx={bx - 52} cy={44 + k * 24} r="3" fill={on ? "#46E36E" : "#4A4E52"} />
              <text x={bx - 46} y={46 + k * 24} fill="#3A3F44" fontSize="5" fontWeight="600" fontFamily="system-ui">{t}</text>
            </g>
          ))}
        </g>
      ) : d.fbc ? <FbcPanel d={d} hx={hx} bx={bx} sim={sim} /> : (
        <g>
          <text x={hx - 27} y="45" fill={M.txtDim} fontSize="5" fontFamily="system-ui">X1 IN</text>
          {d.m8 ? <M8Jack cx={hx} cy={83} la={la} /> : <RjJack cx={hx} cy={83} la={la} />}
          <text x={hx - 27} y="151" fill={M.txtDim} fontSize="5" fontFamily="system-ui">X2 OUT</text>
          {d.m8 ? <M8Jack cx={hx} cy={189} la={la} /> : <RjJack cx={hx} cy={189} la={la} />}
          {d.idSwitch && <NumberKey x={bx - 36} y={136} />}
        </g>
      )}
      {!d.fbc && <EtherCatMark x={bx - 4} y={84} />}
      {vprint(bx - 18, TH - 6, "BECKHOFF", 12, C.brand)}
      {vprint(bx - 5, TH - 8, d.id, 6.6, M.txt, true)}
      {/* the terminal block: the EL face, or the HD face on the EK18xx */}
      <g transform={`translate(${bx} 0)`}>
        {d.ec ? <EcBlock d={d} W={53} cols={[17, 36]} states={states} />
          : d.ek18
          ? <Hd16Face d={d} W={53} cols={[17, 36]} states={hd} print={false} />
          : <El12Face d={d} W={53} cols={[17, 36]} states={states} print={false} />}
      </g>
    </g>
  );
}


// EK1110: 12 mm strip on the left (RUN LED, unused clamp openings), the
// RJ45 housing on the right
function ExtensionFace({ d, W, sim = null }) {
  const run = sim ? sim.run || false : true;
  return (
    <g>
      <rect x="53" y="0" width="14" height={TH} fill="#E9EBED" stroke="#B9BDC1" strokeWidth="0.4" />
      <rect x="67" y="0" width={W - 67.5} height={TH} rx="1.5" fill="url(#cplrbody)" />
      <rect x={W - 2} y="244" width="5" height="24" rx="1.2" fill="#E8A21A" stroke="#B87A0E" strokeWidth="0.5" />
      {[4.5, 28].map((x) => <rect key={x} x={x} y="6" width="20.5" height="13" rx="1" fill="#E3E5E7" stroke="#B9BDC1" strokeWidth="0.5" />)}
      <rect x="6" y="23" width="41" height="40" rx="1.5" fill="#C9CCCF" stroke="#999DA1" strokeWidth="0.5" />
      <rect x="8" y="25" width="37" height="36" rx="1" fill="#2C2F32" />
      {Array.from({ length: 8 }).map((_, s) => (
        <rect key={s} x={[10, 29][s % 2]} y={27.5 + Math.floor(s / 2) * 8.5} width="14" height="5" rx="0.8" fill={s === 0 && run ? "#46E36E" : "#4A4E52"} />
      ))}
      {[0, 1, 2, 3].map((r) => [17, 36].map((cx) => {
        const g = EL12.gTop + r * EL12.gh;
        return (
          <g key={`${r}${cx}`}>
            {d.ec ? (
              // EC1110 (push-in): orange release buttons above the openings
              <g>
                <rect x={cx - 6.5} y={g + EL12.entry - 17.5} width="13" height="7.5" rx="0.8" fill="#EE7A3C" stroke="#B9561F" strokeWidth="0.5" />
                <rect x={cx - 5.5} y={g + EL12.entry - 14.5} width="11" height="0.7" fill="#B9561F" opacity="0.7" />
                <rect x={cx - 5.5} y={g + EL12.entry - 12.5} width="11" height="0.7" fill="#B9561F" opacity="0.7" />
                <circle cx={cx - 0.5} cy={g + EL12.entry - 16.9} r="1.7" fill="#2B2E31" />
              </g>
            ) : (
              <g>
                <rect x={cx - 7} y={g + 15} width="14" height="13" rx="1.2" fill="#B3B7BB" stroke="#8C9094" strokeWidth="0.5" />
                <rect x={cx - 5} y={g + 17} width="10" height="8" rx="0.8" fill="#585C60" />
              </g>
            )}
            <circle cx={cx} cy={g + EL12.entry} r="6.2" fill="#9EA2A6" stroke="#7C8084" strokeWidth="0.5" />
            <circle cx={cx} cy={g + EL12.entry} r="4.3" fill="#2E3134" />
          </g>
        );
      }))}
      <EtherCatMark x={63} y={84} />
      {vprint(64, TH - 6, "BECKHOFF", 9, C.brand)}
      {vprint(76, TH - 8, d.id, 6.4, M.txt, true)}
      {d.ejPorts === 0 ? <text x={67 + (W - 67) / 2} y="66" fill={M.txtDim} fontSize="5.6" textAnchor="middle" fontFamily="system-ui">EJ</text>
        : d.m8 ? <M8Jack cx={67 + (W - 67) / 2} cy={64} la={sim ? !!sim.alive : true} />
        : <RjJack cx={67 + (W - 67) / 2} cy={64} contacts="left" la={sim ? !!sim.alive : true} top="#C9B23A" bot="#46E36E" />}
    </g>
  );
}

// EK1122: 24 mm junction, Run LED, EtherCAT mark, X1 OUT / X2 OUT
// 9-pin D-sub turned upright as on the pictures (board 06)
function DSub({ cx, cy, female }) {
  return (
    <g>
      <rect x={cx - 17} y={cy - 47} width="34" height="94" rx="4" fill="#C9CDD1" stroke="#8E9398" strokeWidth="0.6" />
      {[-38, 38].map((dy) => (
        <g key={dy}>
          <circle cx={cx} cy={cy + dy} r="5.6" fill="#B2B7BC" stroke="#7E8388" strokeWidth="0.6" />
          <circle cx={cx} cy={cy + dy} r="2.6" fill="#3E4246" />
        </g>
      ))}
      <path d={`M${cx - 12} ${cy - 27} H${cx + 12} L${cx + 9.5} ${cy + 27} H${cx - 9.5} Z`} fill="#9EA4AA" stroke="#6E7378" strokeWidth="0.8" strokeLinejoin="round" />
      <path d={`M${cx - 9.5} ${cy - 24.5} H${cx + 9.5} L${cx + 7.4} ${cy + 24.5} H${cx - 7.4} Z`} fill={female ? "#5A5F64" : "#2A2D30"} stroke="#3A3E42" strokeWidth="0.5" />
      {[0, 1, 2, 3, 4].map((k) => <circle key={`a${k}`} cx={cx - 3.6} cy={cy - 18 + k * 9} r={female ? 1.4 : 1.6} fill={female ? "#1A1C1E" : "#D7B24A"} />)}
      {[0, 1, 2, 3].map((k) => <circle key={`b${k}`} cx={cx + 3.6} cy={cy - 13.5 + k * 9} r={female ? 1.4 : 1.6} fill={female ? "#1A1C1E" : "#D7B24A"} />)}
    </g>
  );
}
// orange spring plug (EL6752 DeviceNet, EL6692 / EL6695 X3)
function OrangePlug({ cx, y0, n, pitch = 17, nums = true, dark = false }) {
  return (
    <g>
      <rect x={cx - 15} y={y0} width="30" height={n * pitch + 6} rx="2" fill={dark ? "#3A3D40" : "#F2A21A"} stroke={dark ? "#1E2022" : "#B87708"} strokeWidth="0.6" />
      {Array.from({ length: n }).map((_, k) => {
        const y = y0 + 3 + k * pitch;
        return (
          <g key={k}>
            <rect x={cx - 11} y={y + 2} width="11" height={pitch - 4} rx="1.2" fill="#2E3134" />
            <rect x={cx + 2} y={y + 3.5} width="8" height={pitch - 7} rx="1" fill={dark ? "#E9EBED" : "#F7C35A"} stroke={dark ? "#8E9398" : "#C98A10"} strokeWidth="0.4" />
            {nums && <text x={cx + 20} y={y + pitch / 2 + 2} fill="#3A3F44" fontSize="5.2" fontFamily="system-ui">{k + 1}</text>}
          </g>
        );
      })}
    </g>
  );
}
// SMA antenna socket (EL6689), blue push-in pneumatic fitting (EM37xx),
// round M8 EtherCAT socket (EKxxxx-0008), all as on the pictures
function SmaJack({ cx, cy }) {
  return (
    <g>
      <path d={`M${cx - 9} ${cy} l 4.5 -7.8 h 9 l 4.5 7.8 l -4.5 7.8 h -9 z`} fill="#D9BE5C" stroke="#9C8228" strokeWidth="0.7" />
      <circle cx={cx} cy={cy} r="5.2" fill="#E8D58A" stroke="#9C8228" strokeWidth="0.6" />
      <circle cx={cx} cy={cy} r="2.6" fill="#F4F0E2" stroke="#9C8228" strokeWidth="0.4" />
      <circle cx={cx} cy={cy} r="0.9" fill="#9C8228" />
    </g>
  );
}
function PneuFitting({ cx, cy }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="13" fill="#9DA2A7" stroke="#6E7378" strokeWidth="0.6" />
      <circle cx={cx} cy={cy} r="10" fill="#2E6FC2" stroke="#1D4F90" strokeWidth="0.8" />
      <circle cx={cx} cy={cy} r="4.6" fill="#1A1C1E" />
    </g>
  );
}
function M8Jack({ cx, cy, la = true }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="13" fill="#C9CDD1" stroke="#8E9398" strokeWidth="0.7" />
      <circle cx={cx} cy={cy} r="9.4" fill="#A9AEB3" stroke="#6E7378" strokeWidth="0.6" />
      <circle cx={cx} cy={cy} r="6" fill="#2A2D30" />
      {[[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]].map(([dx, dy], i) => <circle key={i} cx={cx + dx} cy={cy + dy} r="0.95" fill="#D7B24A" />)}
      <rect x={cx - 1.2} y={cy - 7.8} width="2.4" height="2" fill="#2A2D30" />
      <circle cx={cx - 15} cy={cy - 14} r="2.4" fill={la ? "#46E36E" : "#4A4E52"} />
    </g>
  );
}
// EL-24 compact housing with a fieldbus connector (board 06, product
// pictures): orange top bar, status LEDs, connectors from C24 (pointGeom
// places the ports), light-pipe notches, print at the bottom
function Comm24Face({ d, W, sim = null }) {
  const f = C24[fk(d)] || {};
  const run = sim ? sim.run || false : true, la = sim ? !!sim.alive : true;
  const COL = { g: "#46E36E", r: "#FF3B30", y: "#E8C21A" };
  const lit = (k) => (k === "run" ? run : k === "la" ? la : false);
  const T = (x, y, t, o = {}) => <text x={x} y={y} fill="#3A3F44" fontSize={o.fs || 6} fontWeight={o.fw || 600} fontFamily="system-ui" textAnchor={o.a || "start"}>{t}</text>;
  return (
    <g>
      <rect x="22" y="2" width="62" height="7" rx="1" fill="#F0961C" stroke="#BF730E" strokeWidth="0.5" />
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={W - 3.4} y={26 + i * 12} width="2.6" height="5" rx="0.6" fill="#CDD0D3" stroke="#979B9F" strokeWidth="0.4" />)}
      {(f.leds || []).map(([t, c, k], i) => {
        const cy = 22 + i * 10.5, on = c && lit(k);
        return (
          <g key={i}>
            <circle cx="36" cy={cy} r="3.6" fill="#4A4E52" />
            {on && <circle cx="36" cy={cy} r="3.6" fill={COL[c[0]]} />}
            {on && <circle cx="36" cy={cy} r="3.6" fill={COL[c[0]]} opacity="0.55" filter="blur(1.4px)" />}
            {t && <text x="43" y={cy + 2.1} fill="#3A3F44" fontSize="5.6" fontFamily="system-ui">{t}</text>}
          </g>
        );
      })}
      {f.bridge && (
        <g>
          <text x="14" y="72" fill="#3A3F44" fontSize="9" fontWeight="500" fontFamily="system-ui">Ether<tspan fontWeight="800">CAT</tspan></text>
          {T(22, 82, "BRIDGE", { fs: 7 })}
        </g>
      )}
      {(f.ports || []).map(([kind, y, lab, fem], i) => (
        <g key={i}>
          {kind === "rj45" && (f.small
            ? <g transform={`translate(44 ${y}) scale(0.84) translate(-44 ${-y})`}><RjJack cx={44} cy={y} contacts="left" la={la} top="#C9B23A" bot="#46E36E" /></g>
            : <RjJack cx={44} cy={y} contacts="left" la={la} top="#C9B23A" bot="#46E36E" />)}
          {kind === "rj45" && (f.bridge
            ? <g>{T(74, y - 14, i ? "OUT" : "IN")}{T(74, y - 7, lab)}</g>
            : T(f.small ? 72 : 74, y - (f.small ? 10 : 14), lab))}
          {kind === "dsub" && <g><DSub cx={44} cy={y} female={fem ?? f.female} />{T(65, y + 2, lab)}</g>}
          {kind === "dsub25" && <g><g transform={`translate(44 ${y}) scale(1 1.9) translate(-44 ${-y})`}><DSub cx={44} cy={y} /></g>{T(65, y + 2, lab)}</g>}
          {kind === "sma" && <g><SmaJack cx={44} cy={y} />{T(62, y - 12, lab)}</g>}
          {kind === "fo" && <g><ScPort cx={44} cy={y} /><path d={`M30 ${y - 20} l -4 -4 m 4 4 l -4 4`} stroke="#3A3F44" strokeWidth="0.8" fill="none" />{T(66, y - 20, lab)}</g>}
          {kind === "rjs" && <g><g transform={`translate(44 ${y}) scale(0.84) translate(-44 ${-y})`}><RjJack cx={44} cy={y} contacts="left" la={false} top="#4A4E52" bot="#4A4E52" /></g>{T(72, y - 10, lab)}</g>}
          {kind === "pneu" && <g><PneuFitting cx={44} cy={y} />{T(64, y - 16, lab)}</g>}
          {kind === "dnet" && <g>{T(38, y - 51.5, lab)}<OrangePlug cx={44} y0={y - 45.5} n={5} /></g>}
        </g>
      ))}
      {f.x3 && (
        <g>
          <OrangePlug cx={40} y0={248} n={2} pitch={16} nums={false} />
          {T(64, 260, "24V", { fs: 5.6, fw: 400 })}{T(64, 270, "X3", { fs: 5.6, fw: 400 })}{T(64, 280, "0V", { fs: 5.6, fw: 400 })}
        </g>
      )}
      {f.plug && (
        <g>
          {T(34, f.plug.y0 - 4, f.plug.lab, { fs: 5.6 })}
          <OrangePlug cx={40} y0={f.plug.y0} n={f.plug.pins.length} pitch={f.plug.pitch} nums={false} dark={!!f.plug.dark} />
          {f.plug.pins.map((t, k) => <g key={k}>{T(60, plugY(f.plug, k) + 2, t, { fs: 5.2, fw: 400 })}</g>)}
        </g>
      )}
      {f.display && (
        <g>
          <circle cx="53" cy="54" r="22" fill="#D9DCDF" stroke="#8E9398" strokeWidth="0.8" />
          <circle cx="53" cy="54" r="17" fill="#2E3134" stroke="#1A1C1E" strokeWidth="0.6" />
          <circle cx="53" cy="54" r="13" fill="#3E4246" />
          <text x="53" y="56" fill="#C9CCCF" fontSize="5.6" fontFamily="system-ui" textAnchor="middle">nav</text>
          {T(53, 88, "enter", { fs: 5.2, fw: 400, a: "middle" })}
          <rect x="38" y="92" width="30" height="7" rx="3.5" fill="#3E4246" />
          <rect x="34" y="116" width="38" height="170" rx="2" fill="#B7BBBF" stroke="#8E9398" strokeWidth="0.6" />
          <rect x="37" y="119" width="32" height="164" rx="1" fill={run ? "#24303A" : "#1D2124"} />
          {run && <text x="52" y="278" fill="#E6E8EA" fontSize="10" fontWeight="600" fontFamily="ui-monospace,monospace" transform="rotate(-90 52 278)" style={{ letterSpacing: "1px" }}>BECKHOFF</text>}
          {run && <text x="64" y="278" fill="#E6E8EA" fontSize="10" fontWeight="600" fontFamily="ui-monospace,monospace" transform="rotate(-90 64 278)" style={{ letterSpacing: "1px" }}>{d.id}</text>}
        </g>
      )}
      {f.sub && T(W - 14, 304, f.sub, { fs: 6.4, a: "end" })}
      <text x="10" y="320" fill="#2B2F33" fontSize="6.6" fontWeight="800" fontFamily="system-ui" style={{ letterSpacing: "0.3px" }}>BECKHOFF</text>
      <text x={d.id.length > 6 ? 56 : 62} y="320" fill="#2B2F33" fontSize={d.id.length > 6 ? 5 : 6.4} fontWeight="700" fontFamily="ui-monospace,monospace">{d.id}</text>
    </g>
  );
}

/* --- Embedded PCs (board 07) ------------------------------------------ */
// connector drawings as on the pictures: upright RJ45 (contacts on top,
// green / yellow LEDs left), USB-A, DVI-D, DisplayPort, the X300 option plate
function RjUp({ cx, cy, la = true }) {
  return (
    <g>
      <rect x={cx - 15} y={cy - 13} width="30" height="26" rx="2" fill="#C9CDD1" stroke="#8E9398" strokeWidth="0.6" />
      <rect x={cx - 11} y={cy - 9} width="22" height="16" rx="1" fill="#1E2023" />
      <rect x={cx - 5} y={cy + 6} width="10" height="4" fill="#1E2023" />
      {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={cx - 8.6 + i * 2.4} y={cy - 9} width="1.2" height="5" fill="#D7B24A" />)}
      <rect x={cx - 14} y={cy - 12} width="4" height="3" rx="0.5" fill={la ? "#46E36E" : "#4A4E52"} />
      <rect x={cx - 14} y={cy + 9} width="4" height="3" rx="0.5" fill="#E8C21A" />
    </g>
  );
}
function UsbA({ cx, cy, vert = false, usb3 = false }) {
  const w = vert ? 11 : 24, h = vert ? 24 : 11;
  return (
    <g>
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx="1" fill="#B9BEC3" stroke="#7E8388" strokeWidth="0.6" />
      <rect x={cx - w / 2 + 1.6} y={cy - h / 2 + 1.6} width={w - 3.2} height={h - 3.2} fill="#1E2023" />
      {vert
        ? <rect x={cx - 1} y={cy - h / 2 + 3} width="3.2" height={h - 6} fill={usb3 ? "#2F6FD6" : "#DADDE0"} />
        : <rect x={cx - w / 2 + 3} y={cy - 2.2} width={w - 6} height="3.2" fill={usb3 ? "#2F6FD6" : "#DADDE0"} />}
    </g>
  );
}
function DviPort({ cx, cy }) {
  return (
    <g>
      {[-34, 34].map((dy) => <circle key={dy} cx={cx} cy={cy + dy} r="3.6" fill="#B2B7BC" stroke="#7E8388" strokeWidth="0.5" />)}
      <path d={`M${cx - 10} ${cy - 27} H${cx + 10} V${cy + 23} L${cx + 6} ${cy + 27} H${cx - 6} L${cx - 10} ${cy + 23} Z`} fill="#C9CDD1" stroke="#7E8388" strokeWidth="0.6" />
      <rect x={cx - 7} y={cy - 23} width="14" height="46" rx="1" fill="#E9E4D0" stroke="#8C8670" strokeWidth="0.4" />
      {Array.from({ length: 24 }).map((_, i) => <rect key={i} x={cx - 5 + (i % 3) * 4} y={cy - 20 + Math.floor(i / 3) * 4.6} width="2" height="2.4" fill="#2E3134" />)}
    </g>
  );
}
function DpPort({ cx, cy }) {
  return (
    <g>
      <path d={`M${cx - 7} ${cy - 15} H${cx + 7} V${cy + 15} H${cx - 3} L${cx - 7} ${cy + 11} Z`} fill="#B9BEC3" stroke="#7E8388" strokeWidth="0.6" />
      <rect x={cx - 4} y={cy - 12} width="8" height="23" rx="0.8" fill="#1E2023" />
      <rect x={cx - 0.8} y={cy - 10} width="2.4" height="19" fill="#D7B24A" />
    </g>
  );
}
function OptionPlate({ cx, cy, label }) {
  return (
    <g>
      <rect x={cx - 15} y={cy - 36} width="30" height="72" rx="2" fill="#D3D6D9" stroke="#9EA3A8" strokeWidth="0.6" />
      {[-28, 28].map((dy) => <circle key={dy} cx={cx} cy={cy + dy} r="3.2" fill="#B2B7BC" stroke="#7E8388" strokeWidth="0.5" />)}
      <text x={cx} y={cy + 2} fill="#7A8086" fontSize="5" fontFamily="system-ui" textAnchor="middle">{label}</text>
    </g>
  );
}
function CxM7Face({ d, W, geom, sim = null }) {
  const k = d.cxk, b = geom.block, bx = b.bx ?? W, L = cxLayout(d, W), lw = L.lw;
  const us = sim ? !!sim.us : true, la = sim ? !!sim.alive || !!sim.us : true;
  const tc = sim ? (sim.plc === "RUN" ? "#46E36E" : sim.plc === "FAULT" ? "#FF3B30" : null) : "#46E36E";
  const ledCol = (n) => (n === "PWR" ? (us ? "#46E36E" : null) : n === "TC" ? tc : /^(EC Run|PN|MS|FB1)$/.test(n) && sim?.plc === "RUN" ? "#46E36E" : null);
  const T = (x, y, t, o = {}) => <text x={x} y={y} fill={o.c || "#3A3F44"} fontSize={o.fs || 5.4} fontWeight={o.fw || 500} fontFamily={o.mono ? "ui-monospace,monospace" : "system-ui"} textAnchor={o.a || "start"}>{t}</text>;
  const leds = (x, y0, pitch = 13, dark = false) => (d.leds || []).map((n, i) => (
    <g key={n}>
      <rect x={x} y={y0 + i * pitch} width="9" height="7" rx="1" fill={ledCol(n) || (dark ? "#3E4246" : "#6A6F74")} stroke={dark ? "#1A1C1E" : "#4A4E52"} strokeWidth="0.4" />
      {T(x + 12, y0 + i * pitch + 6, n, { c: dark ? "#E6E8EA" : "#3A3F44", fs: 5.6 })}
    </g>
  ));
  const sc = (q) => (q.kind === "rj45" || q.kind === "usb" ? `translate(${q.x} ${q.y}) scale(1.35) translate(${-q.x} ${-q.y})` : undefined);
  const ports = L.P.map((q, i) => (
    <g key={i}>
      <g transform={sc(q)}>
      {q.kind === "rj45" && <RjUp cx={q.x} cy={q.y} la={la} />}
      {q.kind === "usb" && <UsbA cx={q.x} cy={q.y} vert={k === "pc" || k === "c20"} usb3={/CX82|CX52|CX53|CX56|CX20|CX9240|CX2500-0070/.test(d.id)} />}
      {q.kind === "dsub" && <DSub cx={q.x} cy={q.y} female={q.female} />}
      {q.kind === "dvi" && <DviPort cx={q.x} cy={q.y} />}
      {q.kind === "dp" && <DpPort cx={q.x} cy={q.y} />}
      </g>
      {k === "pc" || k === "c20"
        ? T(q.x, q.kind === "usb" ? (q.label === "X100" || q.label === "X102" ? q.y - 20 : q.y + 25) : q.kind === "rj45" ? q.y + (q.label === "X000" ? -21 : 27) : q.y + 44, q.label, { fs: 4.6, a: "middle" })
        : T(q.x + (q.kind === "dsub" ? 22 : 24), q.y + (q.kind === "dsub" ? 2 : 17), q.label, { fs: 4.8 })}
    </g>
  ));
  const hd = Array.from({ length: 16 }, (_, s) => !!sim?.ch?.[s]);
  const block = k === "c7"
    ? <g transform={`translate(${bx} 0)`}><Hd16Face d={d} W={53} cols={[17, 36]} states={hd} print={false} /></g>
    : bx < W ? <g transform={`translate(${bx} 0)`}><El12Face d={d} W={53} cols={[17, 36]} states={sim ? [us, !!sim.up, la, sim.run || false] : [true, false, true, true]} print={false} /></g> : null;
  const redStripe = (x, w, id = true) => (
    <g>
      <rect x={x} y="0" width={w} height={TH} fill="#C8102E" />
      {vprint(x + w / 2 + 3.5, TH - 10, "BECKHOFF", Math.min(10, w - 4), "#FFFFFF")}
      {id && vprint(x + w / 2 + 3.5, 112, d.id, 6.4, "#FFFFFF", true)}
    </g>
  );
  const body = (x, w, fill = "url(#cplrbody)") => <rect x={x} y="0" width={w} height={TH} fill={fill} stroke="#B9BDC1" strokeWidth="0.4" />;

  if (k === "c7") {
    return (
      <g>
        {body(0.5, lw)}
        <rect x={lw} y="0" width="30" height={TH} fill="#2A2D30" />
        {leds(lw + 4, 60, 14, true)}
        <rect x={lw + 5} y="150" width="20" height="40" rx="1.5" fill="#1C1E20" stroke="#44484C" strokeWidth="0.6" />
        {T(lw + 15, 202, "SD", { c: "#E6E8EA", fs: 6, fw: 700, a: "middle" })}
        {redStripe(lw + 30, 16, false)}
        {body(lw + 46, 22, "#EEF0F1")}
        {vprint(lw + 61, 96, d.id, 9, "#2B2F33", true)}
        {d.busTxt && T(lw / 2, TH - 14, d.busTxt, { fs: 6, fw: 700, a: "middle" })}
        {ports}
        {block}
      </g>
    );
  }
  if (k === "c8") {
    const fx = lw + 58;
    return (
      <g>
        {body(0.5, lw, "#ECEEEF")}
        {body(lw, 58, "#F3F4F5")}
        {T(lw + 6, 18, "BECKHOFF", { c: "#C8102E", fs: 8, fw: 800 })}
        {T(lw + 6, 28, d.id, { fs: 6.4, fw: 700, mono: true })}
        {leds(lw + 8, 40, 14)}
        <rect x={fx} y="0" width={bx - fx} height={TH} fill="#26292C" />
        {Array.from({ length: 26 }).map((_, i) => <rect key={i} x={fx + 2} y={8 + i * 12.4} width={bx - fx - 4} height="5" rx="1" fill="#3A3E42" />)}
        {d.bus && d.bus.startsWith("dsub") && [0, 1].map((i) => (
          <g key={i}>
            <circle cx={lw / 2} cy={232 + i * 40} r="11" fill="#D9DCDF" stroke="#8E9398" strokeWidth="0.6" />
            <circle cx={lw / 2} cy={232 + i * 40} r="6" fill="#3E4246" />
            {T(lw / 2 + 20, 236 + i * 40, `S10${i + 1}`, { fs: 4.6 })}
          </g>
        ))}
        {(d.bus === "sw" || d.bus === "ecat") && (
          <g>
            <rect x={lw / 2 - 10} y="248" width="20" height="56" rx="1" fill="#2E3134" />
            {Array.from({ length: 10 }).map((_, i) => <rect key={i} x={lw / 2 - 2} y={251 + i * 5.2} width="8" height="3.2" fill="#E9EBED" />)}
            {T(lw / 2 + 14, 300, "S101", { fs: 4.6 })}
          </g>
        )}
        {d.busTxt && T(lw / 2, TH - 10, d.busTxt, { fs: 6, fw: 700, a: "middle" })}
        {ports}
        {block}
      </g>
    );
  }
  if (k === "pc" || k === "c20") {
    const small = W - 53 < 330; // CX9020 / CX9240
    const optX = 40, optY = 228;
    const panel = (
      <g>
        {body(0.5, lw, "#E3E6E8")}
        <OptionPlate cx={optX} cy={optY} label="X300" />
        {T(optX, optY + 46, "option", { fs: 4.4, a: "middle" })}
        {ports}
      </g>
    );
    if (k === "c20") {
      return (
        <g>
          {panel}
          {body(lw, 26, "#F3F4F5")}
          {T(lw + 3, 16, d.id, { fs: 6.6, fw: 700, mono: true })}
          {leds(lw + 3, 30, 14)}
          {redStripe(lw + 26, 14, false)}
          {body(lw + 40, W - lw - 41, "#EEF0F1")}
          <rect x={lw + 50} y="60" width="10" height="240" fill="#1E2023" />
          <rect x={lw + 70} y="70" width={W - lw - 90} height="210" rx="2" fill="#F6F7F8" stroke="#C9CDD1" strokeWidth="0.6" />
          <rect x={W - 30} y="60" width="10" height="240" fill="#1E2023" />
        </g>
      );
    }
    return (
      <g>
        {panel}
        {body(lw, (small ? bx : bx - 24) - lw, "#F3F4F5")}
        {small ? T(lw + 6, 22, d.id, { fs: 8, fw: 700, mono: true }) : null}
        {leds(lw + 6, 40, 14)}
        {small ? (
          <g>
            {[128, 214].map((y) => <rect key={y} x={lw + 10} y={y} width="30" height="74" rx="1.5" fill="#E6E8EA" stroke="#B9BDC1" strokeWidth="0.6" />)}
            {[128, 214].map((y) => <rect key={y} x={lw + 22} y={y + 6} width="6" height="62" fill="#2E3134" />)}
            {redStripe(bx - 22, 20, false)}
          </g>
        ) : (
          <g>
            <rect x={lw + 54} y="24" width={bx - 24 - lw - 62} height="286" rx="1" fill="#F8F9FA" stroke="#C9CDD1" strokeWidth="0.5" />
            {Array.from({ length: 18 }).map((_, i) => <rect key={i} x={lw + 60} y={36 + i * 15} width={bx - 24 - lw - 74} height="7" fill="#26292C" />)}
            {redStripe(bx - 24, 22)}
          </g>
        )}
        {block}
      </g>
    );
  }
  if (k === "psu") {
    const cx0 = bx / 2, sfx = d.id.split("-")[1];
    return (
      <g>
        {body(0.5, bx)}
        {T(bx - 22, 26, "CX2100", { fs: 10, fw: 700, mono: true, a: "end" })}
        {vprint(bx - 10, 32, sfx, 5, "#C8102E", true)}
        <circle cx={cx0} cy="74" r="17" fill="#D9DCDF" stroke="#8E9398" strokeWidth="0.8" />
        <circle cx={cx0} cy="74" r="12" fill="#2E3134" />
        {T(cx0, 76, "nav", { c: "#C9CCCF", fs: 5, a: "middle" })}
        {T(cx0, 106, "enter", { fs: 5, a: "middle" })}
        <rect x={cx0 - 13} y="110" width="26" height="5" rx="2.5" fill="#2E3134" />
        <rect x={cx0 - 18} y="130" width="36" height="170" rx="1.5" fill="#1D2124" stroke="#8E9398" strokeWidth="0.6" />
        {us && vprint(cx0 - 2, 290, "BECKHOFF CX2000", 6.4, "#E6E8EA", true)}
        {us && vprint(cx0 + 9, 290, sim ? (sim.plc === "RUN" ? "TWINCAT PLC RUN" : "TWINCAT PLC STOP") : "TWINCAT PLC RUN", 6.4, "#E6E8EA", true)}
        {/09[01]4$/.test(d.id) && T(14, 300, d.id.endsWith("0914") ? "UPS · ext. battery" : "UPS", { fs: 5.6, fw: 600 })}
        {block}
      </g>
    );
  }
  // CX2500 / CX2550 module
  const [base, sfx] = d.id.split("-");
  return (
    <g>
      {body(0.5, W - 1)}
      {T(W - 16, 24, base, { fs: 9, fw: 700, mono: true, a: "end" })}
      {vprint(W - 6, 30, sfx, 4.8, "#C8102E", true)}
      {d.mports?.some(([kd]) => kd.startsWith("dsub")) && (
        <g>
          {T(14, 46, "BF", { fs: 5 })}{T(40, 46, "FB1", { fs: 5 })}{T(14, 60, "DIA", { fs: 5 })}{T(40, 60, "FB2", { fs: 5 })}
          {[0, 1].map((i) => <circle key={i} cx={W / 2} cy={92 + i * 40} r="10" fill="#D9DCDF" stroke="#8E9398" strokeWidth="0.6" />)}
        </g>
      )}
      {!d.mports?.length && (
        <g>
          <rect x={W / 2 - 18} y="80" width="36" height="150" rx="2" fill="#E6E8EA" stroke="#B9BDC1" strokeWidth="0.6" />
          <rect x={W / 2 - 4} y="90" width="8" height="130" fill="#2E3134" />
        </g>
      )}
      {ports}
      {T(W / 2, TH - 10, d.name.replace("CX Module ", "").replace("CX ", ""), { fs: 5, a: "middle" })}
    </g>
  );
}

function JunctionFace({ d, W, sim = null }) {
  const run = sim ? sim.run || false : true, la = sim ? !!sim.alive : true;
  return (
    <g>
      <rect x="12" y="2" width={W - 46} height="7" rx="1" fill="#F0961C" stroke="#BF730E" strokeWidth="0.5" />
      <circle cx="34" cy="32" r="4.4" fill={run ? "#46E36E" : "#4A4E52"} />
      <text x="42" y="34.5" fill="#3A3F44" fontSize="6" fontFamily="system-ui">Run</text>
      <text x="14" y="68" fill="#3A3F44" fontSize="11" fontWeight="500" fontFamily="system-ui">Ether<tspan fontWeight="800">CAT</tspan></text>
      {[[124, "X1"], [214, "X2"]].map(([cy, t]) => (
        <g key={t}>
          {d.m8 ? <M8Jack cx={44} cy={cy} la={la} /> : <RjJack cx={44} cy={cy} contacts="left" la={la} top="#C9B23A" bot="#46E36E" />}
          <text x="74" y={cy - 14} fill="#3A3F44" fontSize="6" fontWeight="600" fontFamily="system-ui">{t}</text>
          <text x="74" y={cy - 7} fill="#3A3F44" fontSize="6" fontWeight="600" fontFamily="system-ui">OUT</text>
        </g>
      ))}
      <text x={W / 2} y="292" fill="#3A3F44" fontSize="7" textAnchor="middle" fontFamily="system-ui">Junction</text>
      <text x="8" y="318" fill="#2B2F33" fontSize="6.6" fontWeight="800" fontFamily="system-ui" style={{ letterSpacing: "0.3px" }}>BECKHOFF</text>
      <text x="62" y="318" fill="#2B2F33" fontSize="6.4" fontWeight="700" fontFamily="ui-monospace,monospace">{d.id}</text>
    </g>
  );
}

/* --- missed-parts faces (catalog-more-faces.js) ------------------------ */
// fieldbus coupler left panel (EK9xxx / EK3100 pictures): three LEDs, the
// bus connectors, the address switches, the bus name
function FbcPanel({ d, hx, bx, sim = null }) {
  const f = d.fbc, run = sim ? !!sim.us : true;
  return (
    <g>
      {f.leds.map((t, k) => (
        <g key={t}>
          <circle cx={16} cy={24 + k * 11} r="3.4" fill={k === 0 && run ? "#46E36E" : "#4A4E52"} />
          <text x={23} y={26 + k * 11} fill="#3A3F44" fontSize="5.2" fontWeight="600" fontFamily="system-ui">{t}</text>
        </g>
      ))}
      {f.ports.map(([kind, y, lab, fem]) => (
        <g key={lab}>
          <text x={hx - 27} y={y - (kind === "dsub" ? 54 : 40)} fill={M.txtDim} fontSize="5" fontFamily="system-ui">{lab}</text>
          {kind === "dsub" ? <DSub cx={hx} cy={y} female={fem} /> : <RjJack cx={hx} cy={y} la={false} />}
        </g>
      ))}
      {f.sw === "dip" ? (
        <g>
          <text x={hx - 16} y={210} fill={M.txtDim} fontSize="4.8" fontFamily="system-ui">S001</text>
          <rect x={hx - 16} y={214} width="32" height="12" rx="1" fill="#2E6FC2" stroke="#1D4F90" strokeWidth="0.5" />
          {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={hx - 14 + i * 3.6} y={216.5} width="2.4" height="7" fill="#F1F2F3" />)}
        </g>
      ) : (
        <g>
          {[0, 1].map((k) => (
            <g key={k}>
              <circle cx={hx - 10 + k * 20} cy={226} r="7" fill="#E9EBED" stroke="#8E9398" strokeWidth="0.6" />
              <rect x={hx - 11.2 + k * 20} y={220} width="2.4" height="7" rx="1" fill="#3A3F44" />
              <text x={hx - 10 + k * 20} y={240} fill={M.txtDim} fontSize="4.6" textAnchor="middle" fontFamily="system-ui">{`S00${k + 1}`}</text>
            </g>
          ))}
        </g>
      )}
      <text x={hx} y={272} fill="#3A3F44" fontSize="7" fontWeight="700" textAnchor="middle" fontFamily="system-ui">{f.logo}</text>
      <text x={hx} y={284} fill={M.txtDim} fontSize="4.6" textAnchor="middle" fontFamily="system-ui">network not simulated yet</text>
    </g>
  );
}

// faces for pointGeom's nf blocks

// ELM face (product pictures): silver metal housing, part number on top,
// black connectors on the left, black LED strip with green LEDs on the right
function ElmFace({ d, W, L, sim = null }) {
  const run = sim ? sim.run || false : true;
  const sx = W - 26, nLed = Math.max(2, Math.min(8, (d.ch || 1) + 1));
  return (
    <g>
      <rect x="3" y="4" width={W - 6} height={TH - 8} rx="2" fill="none" stroke="#9CA1A6" strokeWidth="0.6" />
      <path d={`M 9 14 V 8 H 15`} fill="none" stroke="#2B2F33" strokeWidth="1.6" />
      <path d={`M 9 ${TH - 14} V ${TH - 8} H 15`} fill="none" stroke="#2B2F33" strokeWidth="1.6" />
      <text x="20" y="20" fill="#2B2F33" fontSize="7" fontWeight="700" fontFamily="ui-monospace,monospace">{d.id}</text>
      {/* LED strip */}
      <rect x={sx} y="8" width="18" height={TH - 16} rx="1.5" fill="#202326" />
      {Array.from({ length: 6 }).map((_, k) => <rect key={k} x={sx + 3} y={150 + k * 28} width="12" height="18" rx="1" fill="#2C3034" />)}
      {Array.from({ length: nLed }).map((_, k) => (
        <rect key={`l${k}`} x={sx + 4} y={26 + k * 15} width="10" height="6" rx="1" fill={k === 0 ? (run ? "#46E36E" : "#2E4A36") : sim ? "#2E4A36" : "#3FBF5F"} />
      ))}
      {/* push-in plugs */}
      {L.plugs.map((pl) => (
        <g key={pl.lab}>
          <rect x={pl.x} y={pl.y} width={pl.w} height={pl.h} rx="1.5" fill="#26292C" stroke="#111315" strokeWidth="0.6" />
          {Array.from({ length: pl.rows }).map((_, k) => (
            <g key={k}>
              {Array.from({ length: Math.max(1, Math.round((pl.w - 8) / 24)) }).map((__, c) => (
                <rect key={c} x={pl.x + 18 + c * 24} y={pl.y + 4 + k * pl.pitch + pl.pitch / 2 - 2.5} width="5" height="5" rx="0.8" fill="#E08A1E" />
              ))}
              <text x={pl.x - 3} y={pl.y + 4 + k * pl.pitch + pl.pitch / 2 + 2} fill="#3A3F44" fontSize="5" textAnchor="end" fontFamily="system-ui">{k + 1}</text>
            </g>
          ))}
          <text x={pl.x - 4} y={pl.y + pl.h + 7} fill="#2B2F33" fontSize="6.4" fontWeight="700" fontFamily="system-ui">{pl.lab}</text>
        </g>
      ))}
      {/* sockets */}
      {L.socks.map((k, i) => (
        <g key={i}>
          {k.kind === "lab" && (
            <g>
              <circle cx={k.x} cy={k.y} r="11" fill={k.col} stroke="#111" strokeWidth="0.6" />
              <circle cx={k.x} cy={k.y} r="6.5" fill="#B78B3E" stroke="#5A4520" strokeWidth="0.6" />
              <circle cx={k.x} cy={k.y} r="3" fill="#1A1A1A" />
              <text x={k.x - 20} y={k.y + 3} fill="#2B2F33" fontSize="9" fontWeight="700" textAnchor="middle" fontFamily="system-ui">{k.lab}</text>
              {k.lab === "−" && <text x={k.x - 20} y={k.y + 20} fill="#2B2F33" fontSize="6.4" fontWeight="700" fontFamily="system-ui" textAnchor="middle">X{k.ch}</text>}
            </g>
          )}
          {k.kind === "bnc" && (
            <g>
              <circle cx={k.x} cy={k.y} r="15" fill="#C9CDD1" stroke="#6E7378" strokeWidth="0.8" />
              <circle cx={k.x} cy={k.y} r="10" fill="#9EA4AA" stroke="#5A5F64" strokeWidth="0.6" />
              <circle cx={k.x} cy={k.y} r="5" fill="#2A2D30" />
              <circle cx={k.x} cy={k.y} r="1.6" fill="#D7B24A" />
              <text x={k.x - 24} y={k.y + 22} fill="#2B2F33" fontSize="6.4" fontWeight="700" fontFamily="system-ui">{k.lab}</text>
            </g>
          )}
          {k.kind === "lemo" && (
            <g>
              <circle cx={k.x} cy={k.y} r="13" fill="#B9BEC3" stroke="#6E7378" strokeWidth="0.8" />
              <circle cx={k.x} cy={k.y} r="8" fill="#2A2D30" />
              <circle cx={k.x} cy={k.y - 11} r="1.8" fill="#D3262B" />
              <text x={k.x - 24} y={k.y + 20} fill="#2B2F33" fontSize="6.4" fontWeight="700" fontFamily="system-ui">{k.lab}</text>
            </g>
          )}
          {k.kind === "minitc" && (
            <g>
              <rect x={k.x - 14} y={k.y - 7} width="28" height="14" rx="2" fill="#F2F3F4" stroke="#6E7378" strokeWidth="0.8" />
              <rect x={k.x - 8} y={k.y - 2} width="5" height="4" fill="#2A2D30" /><rect x={k.x + 3} y={k.y - 2} width="5" height="4" fill="#2A2D30" />
              <text x={k.x - 24} y={k.y + 3} fill="#2B2F33" fontSize="6.4" fontWeight="700" fontFamily="system-ui">{k.lab}</text>
            </g>
          )}
        </g>
      ))}
      <text x="18" y={TH - 14} fill="#2B2F33" fontSize="8" fontWeight="800" fontFamily="system-ui" style={{ letterSpacing: "0.4px" }}>BECKHOFF</text>
    </g>
  );
}

// ELX9560 (picture): 48 mm blue Ex i supply, 24 V / 0 V input plug on top,
// three LEDs, a raised centre section with the Ex mark
function ExPsFace({ d, W, sim = null }) {
  const run = sim ? sim.run || false : true;
  return (
    <g>
      <rect x="18" y="34" width="40" height="24" rx="2" fill="#1A5F8E" stroke="#0E3F60" strokeWidth="0.6" />
      <text x="20" y="30" fill="#FFFFFF" fontSize="5.6" fontWeight="700" fontFamily="system-ui">X1 24V 0V</text>
      {[0, 1, 2].map((k) => <rect key={k} x={W / 2 - 36 + k * 16} y="70" width="10" height="5" rx="1" fill={k === 0 ? (run ? "#46E36E" : "#2E4A36") : "#46E36E"} />)}
      <rect x={W * 0.42} y="96" width={W * 0.26} height={TH - 130} rx="3" fill="#2479B4" stroke="#1A5F8E" strokeWidth="0.6" />
      <circle cx={W * 0.8} cy="170" r="20" fill="none" stroke="#10324A" strokeWidth="2.2" />
      <text x={W * 0.8} y="177" fill="#10324A" fontSize="18" fontWeight="700" fontStyle="italic" textAnchor="middle" fontFamily="system-ui">Ex</text>
      <text x="20" y={TH - 16} fill="#10324A" fontSize="7.4" fontWeight="800" fontFamily="system-ui">BECKHOFF</text>
      <text x={W - 16} y={TH - 16} fill="#10324A" fontSize="6.4" fontWeight="700" textAnchor="end" fontFamily="ui-monospace,monospace">{d.id}</text>
    </g>
  );
}

function MoreFace({ d, W, geom, sim = null }) {
  const nf = geom.block.nf, run = sim ? sim.run || false : true;
  const T = (x, y, t, o = {}) => <text x={x} y={y} fill={o.c || "#3A3F44"} fontSize={o.fs || 6} fontWeight={o.fw || 600} fontFamily="system-ui" textAnchor={o.a || "start"}>{t}</text>;
  const print = (y = TH - 20.5) => (
    <g>
      <text x={W / 2} y={y} fill="#2B2F33" fontSize={d.id.length > 6 ? 5 : 6.4} fontWeight="700" fontFamily="ui-monospace,monospace" textAnchor="middle">{d.id}</text>
      <text x={W / 2} y={y + 8.5} fill="#2B2F33" fontSize="5.6" fontWeight="800" fontFamily="system-ui" textAnchor="middle" style={{ letterSpacing: "0.3px" }}>BECKHOFF</text>
    </g>
  );
  if (nf === "frc") {
    // flat-ribbon terminals (pictures): 16 LEDs on top (green inputs, red
    // outputs), the shrouded ribbon header, two supply clamps at the bottom
    const isOut = (i) => d.io === "do" || (d.io === "mix" && i >= 8);
    return (
      <g>
        <rect x="6" y="8" width={W - 12} height="72" rx="1.5" fill="#C9CCCF" stroke="#999DA1" strokeWidth="0.5" />
        <rect x="8" y="10" width={W - 16} height="68" rx="1" fill="#2C2F32" />
        {Array.from({ length: 16 }).map((_, i) => (
          <rect key={i} x={i < 8 ? 11 : W / 2 + 2} y={13 + (i % 8) * 8} width={W / 2 - 13} height="4.6" rx="0.8"
            fill={i >= d.ch ? "#3A3D40" : i === 0 && run ? (isOut(i) ? "#FF3B30" : "#46E36E") : "#4A4E52"} />
        ))}
        {T(W / 2, 92, "X1", { fs: 5.4, a: "middle" })}
        <rect x={W / 2 - 14} y="96" width="28" height="150" rx="2" fill="#2A2D30" stroke="#16181A" strokeWidth="0.6" />
        <rect x={W / 2 - 9} y="102" width="18" height="138" rx="1" fill="#1A1C1E" />
        <rect x={W / 2 - 16} y="164" width="3" height="14" fill="#2A2D30" />
        {Array.from({ length: 10 }).map((_, i) => [0, 1].map((c) => <rect key={`${i}${c}`} x={W / 2 - 5 + c * 6} y={106 + i * 13} width="2" height="2" fill="#D7B24A" />))}
        {[0, 1].map((k) => (
          <g key={k}>
            <rect x={W * 0.32 + k * W * 0.36 - 7} y={272} width="14" height="26" rx="1.2" fill="#B3B7BB" stroke="#8C9094" strokeWidth="0.5" />
            <circle cx={W * 0.32 + k * W * 0.36} cy={286} r="5" fill="#2E3134" />
          </g>
        ))}
        {print(TH - 22)}
      </g>
    );
  }
  if (nf === "key") {
    // EL6072 (picture): licence-key slot, A Presence / B Battery check LEDs
    return (
      <g>
        <rect x="4.5" y="6" width={W - 9} height="13" rx="1" fill="#A8A4A1" stroke="#7E7A77" strokeWidth="0.5" />
        {[["A", "Presence"], ["B", "Battery"]].map(([k, t], i) => (
          <g key={k}>
            <circle cx="12" cy={32 + i * 12} r="3.2" fill={i === 0 && run ? "#46E36E" : "#4A4E52"} />
            {T(18, 34 + i * 12, `${k} ${t}`, { fs: 4.6, fw: 500 })}
          </g>
        ))}
        <rect x={W / 2 - 10} y="80" width="20" height="150" rx="3" fill="#2E3134" stroke="#16181A" strokeWidth="0.6" />
        <rect x={W / 2 - 6} y="88" width="12" height="134" rx="2" fill="#1A1C1E" />
        {T(W / 2, 246, "KEY", { fs: 5.4, a: "middle" })}
        {print()}
      </g>
    );
  }
  if (nf === "emod") {
    // EM7004 (product picture): light grey module, eight white spring plugs
    // in two rows (X0 / X1 IN and X2 / X3 OUT with four clamp columns, X4–X7
    // with one column and a marking strip), screw flanges top and bottom, the
    // orange X8 24 V / 0 V plug between the second and third columns
    const btn = ["#A3A8AD", "#D3262B", "#D3262B", "#2C7BC0"];
    const plug = (x, y, w, h, wide, key) => {
      const cols = wide ? 4 : 1, rows = 11, cw = wide ? (w - 8) / 4 : 22, rp = (h - 10) / rows;
      return (
        <g key={key}>
          <rect x={x + w / 2 - 9} y={y - 9} width="18" height="9" rx="1" fill="#2E3134" />
          <circle cx={x + w / 2} cy={y - 4.5} r="3" fill="#C9CDD1" stroke="#7E8388" strokeWidth="0.5" />
          <rect x={x + w / 2 - 9} y={y + h} width="18" height="9" rx="1" fill="#2E3134" />
          <circle cx={x + w / 2} cy={y + h + 4.5} r="3" fill="#C9CDD1" stroke="#7E8388" strokeWidth="0.5" />
          <rect x={x} y={y} width={w} height={h} rx="1.5" fill="#F4F5F6" stroke="#B9BDC1" strokeWidth="0.6" />
          {Array.from({ length: cols * rows }).map((_, i) => {
            const c = i % cols, r = Math.floor(i / cols), bx = x + 4 + c * cw, by = y + 5 + r * rp;
            const col = wide ? (r % 2 ? "#BFC3C7" : btn[c]) : r === 0 ? "#D3262B" : r === rows - 1 ? "#2C7BC0" : "#BFC3C7";
            return (
              <g key={i}>
                <rect x={bx + 1} y={by + 1} width={cw * 0.42} height={rp - 3} rx="0.6" fill="#3A3D40" />
                <rect x={bx + cw * 0.5} y={by + 1.5} width={cw * 0.36} height={rp - 4} rx="0.6" fill={col} />
              </g>
            );
          })}
          {!wide && <rect x={x + 28} y={y + 4} width={w - 32} height={h - 8} rx="1" fill="#FFFFFF" stroke="#D5D8DB" strokeWidth="0.5" />}
        </g>
      );
    };
    const C4 = [[44, 99, true], [205, 97, true], [370, 58, false], [532, 60, false]];
    return (
      <g>
        <rect x="0.5" y="0" width={W - 1} height={TH} rx="2" fill="#E3E5E7" stroke="#A9ADB1" strokeWidth="0.6" />
        <rect x="18" y="10" width={W - 36} height={TH - 20} rx="2" fill="#CDD0D3" stroke="#A9ADB1" strokeWidth="0.5" />
        {C4.map(([x, w, wide], ci) => [0, 1].map((row) => plug(x, row ? 183 : 26, w, row ? (ci === 1 ? 131 : 131) : 133, wide, `${ci}${row}`)))}
        {C4.map(([x, w], ci) => (
          <g key={`l${ci}`}>
            {T(x + w / 2 - 22, 166, `X${ci * 2}`, { fs: 5.6 })}
            {T(x + w / 2 - 22, 178, `X${ci * 2 + 1}`, { fs: 5.6 })}
            {ci < 2 && T(x + w / 2 + 12, 166, ci ? "OUT" : "IN", { fs: 5.2 })}
            {ci < 2 && T(x + w / 2 + 12, 178, ci ? "OUT" : "IN", { fs: 5.2 })}
          </g>
        ))}
        {/* X8: orange 2-pin supply plug, openings side by side */}
        {T(318, 271, "24V", { fs: 5.4, a: "middle" })}{T(352, 271, "0V", { fs: 5.4, a: "middle" })}
        <rect x="306" y="276" width="62" height="50" rx="2" fill="#F2A21A" stroke="#B87708" strokeWidth="0.6" />
        {[322, 352].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy={289} r="6.5" fill="#F7C35A" stroke="#C98A10" strokeWidth="0.5" />
            <rect x={cx - 1} y={284} width="2" height="10" fill="#B87708" />
            <rect x={cx - 7} y={302} width="14" height="16" rx="1.2" fill="#2E3134" />
          </g>
        ))}
        {T(296, 322, "X8", { fs: 5.4, a: "end" })}
        <text x="458" y="300" fill="#2B2F33" fontSize="14" fontWeight="800" fontFamily="system-ui" transform="rotate(-90 458 300)" style={{ letterSpacing: "0.5px" }}>BECKHOFF</text>
        <text x="448" y="326" fill="#2B2F33" fontSize="6.4" fontWeight="700" fontFamily="ui-monospace,monospace">{d.id}</text>
      </g>
    );
  }
  if (nf === "ekm") {
    // EKM1101 (picture): X1 IN / X2 OUT, ID rotaries x1 / x16, the black
    // 10-pin X3 plug, the red BECKHOFF stripe
    const la = sim ? !!sim.alive : true;
    const lab = (t, k) => (t === "SH" ? "Shield" : k < 4 ? `Us ${t === "24V" ? "+" : "−"}` : `Up ${t}`);
    return (
      <g>
        <rect x="0.5" y="0" width={W - 1} height={TH} rx="1.5" fill="url(#cplrbody)" />
        <rect x={W - 9} y="0" width="8.5" height={TH} fill={C.brand} />
        {T(14, 38, "X1 IN", { fs: 5.2, fw: 500 })}
        <RjJack cx={40} cy={70} la={la} />
        {T(14, 118, "X2 OUT", { fs: 5.2, fw: 500 })}
        <RjJack cx={40} cy={150} la={la} />
        {[["x1", 214], ["x16", 244]].map(([t, y]) => (
          <g key={t}>
            <circle cx="30" cy={y} r="8" fill="#E9EBED" stroke="#8E9398" strokeWidth="0.6" />
            <rect x="28.8" y={y - 6.5} width="2.4" height="7" rx="1" fill="#3A3F44" />
            {T(18, y + 15, t, { fs: 4.8, fw: 400 })}
          </g>
        ))}
        {T(W - 42, EKM_X3.y0 - 4, "X3", { fs: 5.6 })}
        <OrangePlug cx={W - 28} y0={EKM_X3.y0} n={10} pitch={EKM_X3.pitch} nums={false} dark />
        {EKM_PTS.map((t, k) => <g key={k}>{T(W - 47, plugY(EKM_X3, k) + 2, lab(t, k), { fs: 4.4, fw: 400, a: "end" })}</g>)}
        {vprint(W - 2.5, TH - 8, "BECKHOFF", 6.4, "#FFFFFF", true)}
        <text x="10" y="324" fill="#2B2F33" fontSize="6.2" fontWeight="700" fontFamily="ui-monospace,monospace">{d.id}</text>
      </g>
    );
  }
  return null;
}

/* --- EK1914 / EK1960 coupler (old face until the TwinSAFE family) ------ */
function CouplerFace({ d, W, uid, sim = null }) {
  const bx = W - 76;                       // terminal block left edge
  const cols = [bx + 22, bx + 54];
  const housingCx = bx * 0.42;
  return (
    <g>
      {/* housing details, left section */}
      <rect x={bx - 1} y="3" width="1.2" height={TH - 8} fill={M.groove} />
      <rect x={bx - 14} y="3" width="1" height={TH - 8} fill={M.groove} opacity="0.6" />
      {d.fiber ? (
        <g>
          <M8 cx={housingCx} cy={56} />
          <M8 cx={housingCx} cy={128} />
          <text x={housingCx} y={92} fill={M.txtDim} fontSize="5" textAnchor="middle" fontFamily="system-ui">POF</text>
        </g>
      ) : (
        <g>
          <Rj45 cx={housingCx} y={22} tag="X1 IN" />
          <Rj45 cx={housingCx} y={78} tag="X2 OUT" />
        </g>
      )}
      <EtherCatMark x={bx - 22} y={78} />
      <NumberKey x={bx - 34} y={150} />
      <VerticalBrand x={housingCx - 6} yBottom={TH - 14} id={d.id} />

      {/* terminal block section (right) */}
      <rect x={bx} y="2" width={W - bx - 1} height={TH - 4} fill="url(#tbody)" opacity="0.6" />
      <OrangeLabels cx1={cols[0]} cx2={cols[1]} />
      {/* RUN · link X1 · link X2 · ERR · Us · Up */}
      <LedWindow x={bx + 6} y={18} w={64} h={40} states={sim
        ? [sim.run || false, !!sim.alive, !!sim.alive, false, !!sim.us, !!sim.up, false, false]
        : [true, true, true, false, true, false, false, false]} />
      {FEED_GROUPS.map((g, gi) => {
        const gTop = 64 + gi * ((TH - 24 - 64) / 4);
        return (
          <g key={gi}>
            <Tab x={cols[0]} y={gTop + 4} color={g.colors[0]} text={g.labels[0]} />
            <Tab x={cols[1]} y={gTop + 4} color={g.colors[1]} text={g.labels[1]} />
          </g>
        );
      })}
    </g>
  );
}

function M8({ cx, cy }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="15" fill="#C9CBCD" stroke="rgba(0,0,0,0.3)" strokeWidth="0.8" />
      <circle cx={cx} cy={cy} r="11" fill="#AEB0B2" stroke="rgba(0,0,0,0.25)" strokeWidth="0.6" />
      <circle cx={cx} cy={cy} r="7" fill="#2E7D32" />
      {[[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]].map(([dx, dy], i) => (
        <circle key={i} cx={cx + dx} cy={cy + dy} r="1" fill="#101113" />
      ))}
    </g>
  );
}

/* --- PS-series power supply ------------------------------------------ */
function PsuFace({ d, W, sim = null }) {
  // board 09: black bands top (DC out) and bottom (input), silver front,
  // DC OK LED, output adjust, DC OK contact 13 / 14 (from the product pictures)
  const L = psuLayout(d, W);
  const ok = !sim || sim.ok, ovl = !!sim?.overload;
  const ser = d.psSer || "";
  const spring = /PS2000|PS3000/.test(ser) && !/screw/.test(d.desc || "");
  const clamp = (c) => (
    <g key={c.label + c.x}>
      <rect x={c.x - 12} y={c.y - 11} width="24" height="22" rx="2" fill="#2A2D30" stroke="#121416" strokeWidth="0.8" />
      {spring || d.psPush
        ? <><rect x={c.x - 6} y={c.y - 7} width="12" height="9" rx="1" fill="#0B0C0D" /><rect x={c.x - 5} y={c.y + 4} width="10" height="4" rx="1" fill={d.psPush ? M.org : "#4A4F54"} /></>
        : <><circle cx={c.x} cy={c.y} r="7" fill="#9EA4AA" stroke="#5E6368" strokeWidth="0.8" /><path d={`M ${c.x - 4.5} ${c.y} H ${c.x + 4.5} M ${c.x} ${c.y - 4.5} V ${c.y + 4.5}`} stroke="#3B3F43" strokeWidth="1.6" /></>}
    </g>
  );
  const lbl = (c, y) => <text key={"t" + c.label + c.x} x={c.x} y={y} fill="#F2F3F4" fontSize="8" fontWeight="700" textAnchor="middle" fontFamily="system-ui">{c.label}</text>;
  const midY = TH / 2;
  return (
    <g>
      {/* top band: DC output */}
      <rect x="0" y="0" width={W} height={PSU.top} fill="#1E2023" />
      <text x={W / 2} y="10" fill="#C9CDD1" fontSize="6" textAnchor="middle" fontFamily="system-ui">DC {d.psuV}V {d.psuA}A</text>
      {L.out.map(clamp)}
      {L.out.map((c) => lbl(c, 53))}
      {/* front */}
      <text transform={`translate(16 ${midY + 10}) rotate(-90)`} fill="#3A3F44" fontSize="11" fontWeight="600" fontFamily="system-ui" style={{ letterSpacing: "0.5px" }}>POWER SUPPLY</text>
      <text x={W - 44} y="84" fill="#2E3236" fontSize="6" textAnchor="end" fontFamily="system-ui">DC ok</text>
      <circle cx={W - 30} cy="82" r="5.5" fill={ok && !ovl ? M.ledOn : M.ledOff} stroke="rgba(0,0,0,0.3)" strokeWidth="0.6" />
      {ser === "PS3000" && <>
        <text x={W - 44} y="100" fill="#2E3236" fontSize="6" textAnchor="end" fontFamily="system-ui">Overload</text>
        <circle cx={W - 30} cy="98" r="5.5" fill={ovl ? "#FF3B30" : M.ledOff} stroke="rgba(0,0,0,0.3)" strokeWidth="0.6">
          {ovl && <animate attributeName="opacity" values="1;0" dur="0.5s" calcMode="discrete" repeatCount="indefinite" />}
        </circle>
      </>}
      {/* output adjust: pot on PS1000 / PS9700, a slide cover on PS2000 / PS3000 */}
      {/PS2000|PS3000/.test(ser)
        ? <><rect x={W - 42} y="112" width="22" height="14" rx="2" fill="#2A2D30" /><text x={W - 46} y="122" fill="#2E3236" fontSize="5.6" textAnchor="end" fontFamily="system-ui">{d.psuV === 48 ? "48–56V" : "24–28V"}</text></>
        : <><circle cx={W - 30} cy="118" r="6" fill="#A7ADB3" stroke="#6B7076" strokeWidth="0.8" /><path d={`M ${W - 34} ${118} H ${W - 26}`} stroke="#4B5055" strokeWidth="1.4" /><text x={W - 42} y="120" fill="#2E3236" fontSize="5.6" textAnchor="end" fontFamily="system-ui">{d.psuV === 48 ? "48–56V" : "24–28V"}</text></>}
      {/* DC OK relay contact */}
      {L.relay.length > 0 && <>
        <rect x={W - 44} y="138" width="28" height="46" rx="2" fill="#1E2023" />
        {L.relay.map((c) => <text key={"r" + c.label} x={W - 49} y={c.y + 2} fill="#2E3236" fontSize="6" textAnchor="end" fontFamily="system-ui">{c.label}</text>)}
        <text x={W - 30} y="194" fill="#2E3236" fontSize="5.4" textAnchor="middle" fontFamily="system-ui">DC ok</text>
      </>}
      {d.psEcat && [0, 1].map((k) => <rect key={k} x={W / 2 - 34 + k * 36} y="206" width="32" height="26" rx="2" fill="#1E2023" stroke="#5E6368" strokeWidth="0.8" />)}
      {d.psEcat && <text x={W / 2} y="244" fill="#2E3236" fontSize="5.6" textAnchor="middle" fontFamily="system-ui">EtherCAT</text>}
      <text x="12" y={TH - PSU.bot - 22} fill={C.brand} fontSize={W > 180 ? 13 : 10} fontWeight="800" fontFamily="system-ui" style={{ letterSpacing: "0.3px" }}>BECKHOFF</text>
      <text x="12" y={TH - PSU.bot - 10} fill="#2E3236" fontSize="6" fontFamily="ui-monospace,monospace">{d.id}</text>
      {/* bottom band: input */}
      <rect x="0" y={TH - PSU.bot} width={W} height={PSU.bot} fill="#1E2023" />
      <text x={W / 2} y={TH - PSU.bot + 10} fill="#C9CDD1" fontSize="5.6" textAnchor="middle" fontFamily="system-ui">{d.psInV || "AC 100–240V"}</text>
      {L.inp.map(clamp)}
      {L.inp.map((c) => lbl(c, TH - 6))}
    </g>
  );
}

/* --- CX7000 embedded PC --------------------------------------------- */
function CxFace({ d, W, sim = null }) {
  return (
    <g>
      <text x="12" y="22" fill={C.brand} fontSize="9" fontWeight="800" fontFamily="system-ui" style={{ letterSpacing: "0.5px" }}>BECKHOFF</text>
      <text x="12" y="34" fill={M.txt} fontSize="8" fontWeight="700" fontFamily="ui-monospace,monospace">{d.id}</text>
      <LedWindow x={12} y={44} w={40} h={34} states={sim
        ? [!!sim.us, sim.plc === "RUN" ? true : sim.plc === "FAULT" ? false : "blink", sim.plc === "FAULT" ? "red" : false, false]
        : [true, true, false, false]} />
      <text x={14} y={88} fill={M.txtDim} fontSize="4.6" fontFamily="system-ui">PWR · TC · ERR</text>
      <Rj45 cx={32} y={100} tag="X001 ETH" />
      <rect x="14" y="150" width="36" height="12" rx="2" fill={M.rjPort} />
      <text x="32" y="171" fill={M.txtDim} fontSize="4.6" textAnchor="middle" fontFamily="system-ui">USB</text>
      <rect x={W - 44} y="18" width="1" height={TH - 40} fill={M.groove} />
      <text x={W - 26} y={TH - 60} fill={M.txtDim} fontSize="4.6" textAnchor="middle" fontFamily="system-ui">24V DC</text>
    </g>
  );
}

/* --- comm terminals with RJ45, extensions, junctions ----------------- */
function RjTermFace({ d, W, sim = null }) {
  const n = portCount(d);
  const pitch = n > 2 ? 50 : 66;
  return (
    <g>
      <OrangeLabels cx1={W * 0.32} cx2={W * 0.68} />
      <LedWindow x={W * 0.13} y={18} w={W * 0.74} h={36} states={sim ? [sim.run || false, false, !!sim.alive, false] : [true, false, true, false]} />
      <text x={W / 2} y={64} fill={M.txt} fontSize="5.6" fontWeight="700" fontFamily="ui-monospace,monospace" textAnchor="middle">{d.id}</text>
      {d.fiber ? (
        <g>
          <M8 cx={W / 2} cy={100} />
          <text x={W / 2} y={126} fill={M.txtDim} fontSize="5" textAnchor="middle" fontFamily="system-ui">{d.id.startsWith("EK156") ? "POF" : "FO"}</text>
        </g>
      ) : (
        Array.from({ length: n }).map((_, i) => (
          <Rj45 key={i} cx={W / 2} y={78 + i * pitch} tag={n > 1 ? `X${i + 1}` : d.ext ? "OUT" : "X1"} />
        ))
      )}
    </g>
  );
}

// EL9080: the orange front that marks the break in the power contacts
// (E-bus passes through); grey recesses as on the product picture
function SeparationFace({ d, W }) {
  return (
    <g>
      <rect x="4.5" y="6" width="20.5" height="13" rx="1" fill="#C96E14" stroke="#94500B" strokeWidth="0.5" />
      <rect x={W - 25} y="6" width="20.5" height="13" rx="1" fill="#C96E14" stroke="#94500B" strokeWidth="0.5" />
      <rect x="3" y="23" width={W - 6} height="282" rx="1" fill="#CA8200" stroke="#9C6400" strokeWidth="0.5" />
      {[W * 0.32, W * 0.68].map((cx) => <rect key={cx} x={cx - 5} y="206" width="10" height="16" rx="1.5" fill="#8C5A00" opacity="0.55" />)}
      <text x={W / 2} y={TH - 20.5} fill="#2B2F33" fontSize="6.4" fontWeight="700" fontFamily="ui-monospace,monospace" textAnchor="middle">{d.id}</text>
      <text x={W / 2} y={TH - 12} fill="#2B2F33" fontSize="5.6" fontWeight="800" fontFamily="system-ui" textAnchor="middle" style={{ letterSpacing: "0.3px" }}>BECKHOFF</text>
    </g>
  );
}

// EL9200 / EL9210: orange markers, Error (red, left) and Power (green,
// right) LEDs, the fuse holder, three clamp rows at FUSED.rows
function FusedFace({ d, W, cols, power }) {
  return (
    <g>
      <rect x="4.5" y="6" width="20.5" height="13" rx="1" fill="#C96E14" stroke="#94500B" strokeWidth="0.5" />
      <rect x={W - 25} y="6" width="20.5" height="13" rx="1" fill="#C96E14" stroke="#94500B" strokeWidth="0.5" />
      {cols.map((cx, i) => {
        const on = i === 1 && power;
        return (
          <g key={i}>
            <circle cx={cx} cy="37" r="6.4" fill="#C9CCCF" stroke="#999DA1" strokeWidth="0.5" />
            <circle cx={cx} cy="37" r="4.8" fill="#4A4E52" />
            {on && <circle cx={cx} cy="37" r="4.8" fill="#46E36E" />}
            {on && <circle cx={cx} cy="37" r="4.8" fill="#46E36E" opacity="0.55" filter="blur(2px)" />}
          </g>
        );
      })}
      <rect x="4" y="57" width={W - 8} height="33" rx="2" fill="#EE9E0C" stroke="#B87708" strokeWidth="0.6" />
      <rect x={W / 2 - 11.5} y="64" width="23" height="8" rx="1" fill="none" stroke="#2A2010" strokeWidth="0.8" />
      <line x1={W / 2 - 15.5} y1="68" x2={W / 2 + 15.5} y2="68" stroke="#2A2010" strokeWidth="0.8" />
      <text x={W / 2} y="84" fill="#2A2010" fontSize="5.6" fontWeight="700" fontFamily="system-ui" textAnchor="middle">250V/6,3A</text>
      {FUSED.rows.map((g, row) => cols.map((cx, ci) => {
        const n = ci * 3 + row + 1, t = FEED_TAB[FUSED.labels[row][ci]];
        return (
          <g key={n}>
            <rect x={cx - 9.5} y={g} width="19" height="11" rx="1" fill={t.fill} stroke={t.edge} strokeWidth="0.5" />
            <text x={cx} y={g + 5.5 + t.fs * 0.36} fill={t.ink} fontSize={t.fs} fontWeight="700" fontFamily="system-ui" textAnchor="middle">{t.text}</text>
            <rect x={cx - 7} y={g + 15} width="14" height="13" rx="1.2" fill="#B3B7BB" stroke="#8C9094" strokeWidth="0.5" />
            <rect x={cx - 5} y={g + 17} width="10" height="8" rx="0.8" fill="#585C60" />
            <text x={cx - 8.2} y={g + 33.6} fill="#51565B" fontSize="4.4" fontWeight="600" fontFamily="system-ui" textAnchor="middle">{n}</text>
          </g>
        );
      }))}
      <text x={W / 2} y={TH - 20.5} fill="#2B2F33" fontSize="6.4" fontWeight="700" fontFamily="ui-monospace,monospace" textAnchor="middle">{d.id}</text>
      <text x={W / 2} y={TH - 12} fill="#2B2F33" fontSize="5.6" fontWeight="800" fontFamily="system-ui" textAnchor="middle" style={{ letterSpacing: "0.3px" }}>BECKHOFF</text>
    </g>
  );
}

// EL9011 / EL9012 end cover on the M7 housing: plain cover, the slots that
// take the last terminal's E-bus springs on the left, print up the middle
function EndCoverFace({ d, W }) {
  return (
    <g>
      <rect x={W - 2.5} y="2" width="1" height={TH - 4} fill="#000000" opacity="0.08" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x="-0.6" y={29 + i * 14} width="2" height="6" rx="0.5" fill="#B9BDC1" />
      ))}
      <text x={W / 2} y="168" fill="#2B2F33" fontSize="6.4" fontWeight="700" fontFamily="ui-monospace,monospace"
        textAnchor="middle" transform={`rotate(-90 ${W / 2} 168)`}>{d.id}</text>
    </g>
  );
}

function PlainFace({ d, W }) {
  return (
    <g>
      {d.klEnd && (
        // KL9010 (product picture): four dark round windows at the top, then
        // eight clamp openings in four pairs; the clamps carry nothing
        <g>
          {[0, 1].map((r) => [0, 1].map((c) => (
            <circle key={`${r}${c}`} cx={W / 2 + (c ? 7 : -7)} cy={40 + r * 13} r="5.2" fill="#3A3633" stroke="#211F1D" strokeWidth="0.8" />
          )))}
          {[0, 1, 2, 3].map((k) => {
            const y = 78 + k * 62;
            return (
              <g key={k}>
                <rect x={W / 2 - 13} y={y} width="26" height="4" rx="1" fill="#8E9398" />
                {[0, 1].map((c) => (
                  <g key={c}>
                    <rect x={W / 2 + (c ? 2 : -11)} y={y + 14} width="9" height="18" rx="2" fill="#5C6166" />
                    <rect x={W / 2 + (c ? 3.5 : -9.5)} y={y + 33} width="6" height="8" rx="1.5" fill="#2E3236" />
                    <text x={W / 2 + (c ? 6.5 : -6.5)} y={y + 11} fill={M.txtDim} fontSize="5" textAnchor="middle" fontFamily="system-ui">{k + 1 + c * 4}</text>
                  </g>
                ))}
              </g>
            );
          })}
        </g>
      )}
      {d.klEnd ? (
        <g fontFamily="ui-monospace,monospace" textAnchor="middle">
          <text x={W / 2} y={TH - 20} fill={M.txtDim} fontSize="7" fontWeight="700">{d.id}</text>
        </g>
      ) : (
        <text x={W / 2} y={150} fill={M.txtDim} fontSize="7" fontWeight="700" fontFamily="ui-monospace,monospace"
          textAnchor="middle" transform={`rotate(-90 ${W / 2} 150)`}>{d.id}</text>
      )}
    </g>
  );
}

/* ---- electrical connection diagram ---------------------------------- *
 * Modal shows the device-to-device overview using the SAME component
 * drawings as the canvas (one lane per device pair, no overlapping
 * runs). "Export PDF" produces page 1 = this overview and page 2+ =
 * the cable schedule (one row per cable, W# tags, color swatches).
 * --------------------------------------------------------------------- */
const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const EMPTY_SET = new Set();
const noop = () => {};
// connection-point ring color by electrical role (clarity)
const ROLE_COLOR = {
  p24: "#C4262E", gnd: "#23262A", pe: "#1E8A3C", ac: "#8A5A2B",
  di: "#F2B705", do: "#E8503A", ai: "#25A37A", ao: "#2F80ED", agnd: "#7FA8B8",
};

/* --- About: the disclaimers have to ship INSIDE the single HTML file, because
 * that file is what gets downloaded and passed around, and nothing in the repo
 * travels with it. --------------------------------------------------------- */
function AboutModal({ onClose }) {
  const P = { fontSize: 12.5, lineHeight: 1.5, margin: "0 0 10px", color: C.ink };
  return (
    <div style={S.modalWrap} onClick={onClose}>
      <div style={{ ...S.modal, width: 560, maxWidth: "94vw" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <span style={{ ...S.inspId, fontSize: 16 }}>Sid&apos;s EtherCAT Configurator v{APP_VERSION}</span>
          <button style={S.btnGhost} onClick={onClose}>&#10005; Close</button>
        </div>
        <p style={P}>
          A design aid and learning tool &mdash; <b>not an engineering or procurement system</b>.
          Verify everything against the manufacturer&apos;s data sheet before using it for real
          design, ordering or installation. Use at your own risk.
        </p>
        <p style={P}>
          <b>Independent project.</b> Not affiliated with, authorised, endorsed or sponsored by
          Beckhoff Automation, the EtherCAT Technology Group, or any other company named here.
          All company names, product names and part numbers are trademarks of their respective
          owners, used for identification only. EtherCAT&reg; is a registered trademark and
          patented technology licensed by Beckhoff Automation GmbH. No company logos or product
          photographs are reproduced: device drawings are original stylised SVG and manufacturer
          badges are plain name-in-colour wordmarks.
        </p>
        <p style={P}>
          <b>Catalog data.</b> Beckhoff entries are the most accurate; other parts are
          representative models with approximate specs. Entries marked as coming from the
          <b> EtherCAT Technology Group product guide</b> (ethercat.org/en/products.html) are
          member-submitted listings: ETG assumes no responsibility for their content, correctness,
          completeness or quality, and the guide is incomplete. Sizes, channel counts and pinouts
          for those parts are representative defaults chosen per product type, not vendor data.
        </p>
        <p style={{ ...P, color: C.muted, margin: 0 }}>
          Copyright &copy; 2026 Siddharth Sanghavi. Code and original artwork are released under
          the MIT License, provided "as is", without warranty of any kind. The licence covers neither third-party
          trademarks and product names nor third-party catalog data.
        </p>
      </div>
    </div>
  );
}

/* --- in-browser project library: named saves in localStorage, so a design
 * survives a reload without juggling JSON files. Files remain the way to move
 * a design between machines / browsers. ------------------------------------ */
function ProjectsModal({ library, current, doc, onSave, onOpen, onDelete, onRename, onClose }) {
  const [name, setName] = useState(current);
  const [confirmDel, setConfirmDel] = useState(null);
  const [renaming, setRenaming] = useState(null);
  const [renameTo, setRenameTo] = useState("");

  const rows = Object.values(library).sort((a, b) => (b.savedAt || "").localeCompare(a.savedAt || ""));
  const count = (d) => d.rails.reduce((n, r) => n + r.items.length, 0) + (d.free?.length || 0);
  const when = (s) => { const t = new Date(s); return isNaN(t) ? "—" : t.toLocaleString(); };
  const clash = rows.find((r) => r.name.toLowerCase() === cleanName(name).toLowerCase());

  return (
    <div style={S.modalWrap} onClick={onClose}>
      <div style={{ ...S.modal, width: 620, maxWidth: "94vw" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <span style={{ ...S.inspId, fontSize: 16 }}>Projects</span>
          <button style={S.btnGhost} onClick={onClose}>✕ Close</button>
        </div>
        <p style={{ color: C.muted, fontSize: 12, margin: "0 0 12px" }}>
          Saved in this browser on this machine — clearing site data removes them. Use <b>Save file</b> in the header
          for a JSON copy you can back up, email, or open on another machine.
        </p>

        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}>
          <input style={{ ...S.wireInput, flex: 1 }} value={name} placeholder="Project name"
            onChange={(e) => setName(e.target.value.slice(0, 60))} />
          <button style={{ ...S.btnGhost, ...S.btnOn }} onClick={() => { onSave(name, clash?.id); onClose(); }}>
            {clash ? "Overwrite" : "Save current"}
          </button>
        </div>
        <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 14 }}>
          {clash ? `“${clash.name}” already exists — saving replaces it.` : `Saves ${count(doc)} device(s) and ${doc.wires.length} wire(s).`}
        </div>

        {rows.length === 0 ? (
          <p style={{ color: C.muted, fontSize: 13 }}>Nothing saved yet.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td style={S.tCell}>
                    {renaming === r.id ? (
                      <input style={{ ...S.wireInput, width: "100%" }} value={renameTo} autoFocus
                        onChange={(e) => setRenameTo(e.target.value.slice(0, 60))}
                        onKeyDown={(e) => { if (e.key === "Enter") { onRename(r.id, renameTo); setRenaming(null); } if (e.key === "Escape") setRenaming(null); }} />
                    ) : (
                      <>
                        <div style={{ fontWeight: 600 }}>{r.name}</div>
                        <div style={{ color: C.muted, fontSize: 11 }}>
                          {when(r.savedAt)} · {count(r.doc)} device(s) · {r.doc.wires.length} wire(s)
                        </div>
                      </>
                    )}
                  </td>
                  <td style={{ ...S.tCell, textAlign: "right", whiteSpace: "nowrap" }}>
                    {renaming === r.id ? (
                      <>
                        <button style={S.btnMini} onClick={() => { onRename(r.id, renameTo); setRenaming(null); }}>Save name</button>{" "}
                        <button style={S.btnMini} onClick={() => setRenaming(null)}>Cancel</button>
                      </>
                    ) : confirmDel === r.id ? (
                      <>
                        <span style={{ color: C.muted, fontSize: 11.5, marginRight: 6 }}>Delete?</span>
                        <button style={{ ...S.btnMini, color: C.brand }} onClick={() => { onDelete(r.id); setConfirmDel(null); }}>Yes</button>{" "}
                        <button style={S.btnMini} onClick={() => setConfirmDel(null)}>No</button>
                      </>
                    ) : (
                      <>
                        <button style={S.btnMini} onClick={() => onOpen(r.id)}>Open</button>{" "}
                        <button style={S.btnMini} onClick={() => { onSave(r.name, r.id); onClose(); }} title="Replace this save with the current design">Update</button>{" "}
                        <button style={S.btnMini} onClick={() => { setRenaming(r.id); setRenameTo(r.name); }}>Rename</button>{" "}
                        <button style={S.btnMini} onClick={() => setConfirmDel(r.id)}>Delete</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/* --- EtherCAT topology view: the logical slave order (master → coupler →
 * terminals over the E-bus → extension → next station). Each coupler-headed
 * segment on a rail is a station row; field devices attach via cabling. ----- */
function TopologyModal({ rails, free, wires = [], pos, onClose }) {
  const tref = useRef(null);

  // Stations and strays from the shared E-bus rules (src/model/ebus.js), the
  // same ones validation and Simulate use. Devices outside a coupler-headed
  // segment sit on the rail but are NOT on the network: listed apart rather
  // than drawn into the chain.
  const { stations, strays } = useMemo(() => {
    const out = [], stray = [];
    const inst = {};
    rails.forEach((r) => r.items.forEach((x) => { inst[x.uid] = x; }));
    const { segs, psus } = ebusLayout(rails, byId);
    const railCount = {};
    const items = (sg) => sg.items.map((uid) => ({ uid, d: byId[inst[uid].catId] })).filter((x) => !x.d.endcap);
    segs.forEach((sg) => {
      if (sg.head) {
        railCount[sg.ri] = (railCount[sg.ri] || 0) + 1;
        out.push({ items: items(sg), ri: sg.ri, part: railCount[sg.ri] });
      } else items(sg).forEach((x) => stray.push({ ...x, ri: sg.ri, why: "no coupler ahead of it" }));
    });
    psus.forEach((p) => stray.push({ d: p.d, uid: p.uid, ri: p.ri, why: "no E-bus contacts" }));
    // list them in rail order
    const pos = {};
    rails.forEach((r, ri) => r.items.forEach((x, i) => { pos[x.uid] = ri * 1e4 + i; }));
    stray.sort((a, b) => pos[a.uid] - pos[b.uid]);
    out.forEach((st) => { st.multi = railCount[st.ri] > 1; });
    return { stations: out, strays: stray };
  }, [rails]);

  // Built from the real cables when the network is cabled: walk outward from
  // the master over EtherCAT cables (the simulator's station graph), depth
  // first, so a line runs down the page and a branch hangs off its port.
  const station = useMemo(() => {
    if (!pos) return null;
    try { return buildStation({ name: "", rails, free: free || [], wires }, byId, pos, wireById); } catch { return null; }
  }, [rails, free, wires, pos]);
  // one process-data frame per cycle: its size, time on the wire, bus load,
  // and the ring delay out to the last slave and back
  const frame = useMemo(() => {
    if (!station?.slaves.length) return null;
    const f = frameStats(station.network, station.image);
    const d = dcDelays(station.network);
    return { ...f, ringUs: (2 * (d[d.length - 1]?.delayNs || 0)) / 1000 };
  }, [station]);
  const net = useMemo(() => {
    if (!wires.some((w) => wireById[w.type]?.net)) return null;
    const S = station;
    if (!S?.master) return null;
    const order = [], parent = {}, seen = new Set();
    const dfs = (u) => { seen.add(u); order.push(u); for (const v of S.adj[u] || []) if (!seen.has(v)) { parent[v] = u; dfs(v); } };
    dfs(S.master.unit);
    if (order.length < 2) return null;
    return { S, order, parent };
  }, [station, wires]);

  // free-placed devices that sit on the EtherCAT network: the kinds that are
  // EtherCAT by construction, plus anything from the ETG directory — every
  // product in it is an EtherCAT device, whatever face it borrows to draw
  const ecFree = useMemo(() => (free || [])
    .map((f) => ({ f, d: byId[f.catId] }))
    .filter((x) => x.d && !x.d.passive && (x.d.etg || ["epbox", "iol", "iolhub", "drive", "linaxis"].includes(x.d.kind))), [free]);

  // TwinCAT's online topology draws one box per slave top-down: the frame enters
  // a station at the coupler, runs the E-bus terminals in order, leaves over
  // RJ45 to the next station. Branch ports (junctions) drop to a second column.
  const NW = 190, NH = 40, VGAP = 22, X0 = 34, TOPY = 22;
  const MASTER_W = 214, MASTER_H = 46, PORTX = 24, COLGAP = 78, LABEL_H = 20, SGAP = 50;

  // --- lay out the trunk: master → station → station, one node per slave ---
  let nodes = [], bands = [];
  let y = TOPY + MASTER_H + 40 + LABEL_H, slaveNo = 0;
  stations.forEach((st, si) => {
    const y0 = y;
    st.items.forEach((it) => {
      nodes.push({ ...it, x: X0, y, no: ++slaveNo, si, first: !nodes.length || nodes[nodes.length - 1].si !== si });
      y += NH + VGAP;
    });
    bands.push({ si, ri: st.ri, part: st.part, multi: st.multi, y0, y1: y - VGAP, n: si + 1 });
    y += SGAP - VGAP;
  });
  let trunkBottom = nodes.length ? nodes[nodes.length - 1].y + NH : TOPY + MASTER_H;

  // links between consecutive slaves: inside a station it is the E-bus, across
  // stations it is a real Ethernet hop out of the extension / coupler port
  let links = nodes.map((n, k) => {
    const prev = k ? nodes[k - 1] : null;
    return { k, from: prev, to: n, type: !prev ? "master" : prev.si === n.si ? "ebus" : "rj45" };
  });
  const netStrays = [];
  if (net) {
    const { S, order, parent } = net;
    nodes = []; bands = []; links = [];
    y = TOPY + MASTER_H + 40 + LABEL_H; slaveNo = 0;
    const firstOf = {}, lastOf = {};
    const railCount = {};
    order.forEach((u, ui) => {
      let its;
      if (u[0] === "s") {
        const sg = S.segs[+u.slice(1)];
        its = sg.items.map((uid) => ({ uid, d: pos[uid]?.d })).filter((x) => x.d && !x.d.endcap && !x.d.blank && !(x.d.cx && !x.d.io));
        railCount[sg.ri] = (railCount[sg.ri] || 0) + 1;
        bands.push({ si: ui, ri: sg.ri, part: railCount[sg.ri], y0: y, n: bands.length + 1, kind: "station" });
      } else {
        const uid = u.slice(1), d = pos[uid]?.d;
        if (!d || u === S.master.unit) { firstOf[u] = lastOf[u] = null; return; }
        its = [{ uid, d }];
        bands.push({ si: ui, y0: y, n: bands.length + 1, kind: "device" });
      }
      const y0 = y;
      its.forEach((it, k) => {
        nodes.push({ ...it, x: X0, y, no: ++slaveNo, si: ui });
        if (k) links.push({ k: links.length, from: nodes[nodes.length - 2], to: nodes[nodes.length - 1], type: "ebus" });
        y += NH + VGAP;
      });
      firstOf[u] = its.length ? nodes[nodes.length - its.length] : null;
      lastOf[u] = its.length ? nodes[nodes.length - 1] : null;
      bands[bands.length - 1].y1 = its.length ? y - VGAP : y0;
      y += SGAP - VGAP;
      // the cable into this unit, from the last slave of the unit it hangs off
      const to = firstOf[u]; if (!to) return;
      const from = parent[u] !== undefined ? lastOf[parent[u]] : null;
      const prevNode = nodes[nodes.length - its.length - 1] || null;
      links.push({ k: links.length, from, to, type: from ? "rj45" : "master", branch: !!from && from !== prevNode });
    });
    bands.forEach((b) => { b.multi = b.kind === "station" && railCount[b.ri] > 1; });
    trunkBottom = nodes.length ? nodes[nodes.length - 1].y + NH : TOPY + MASTER_H;
    // on the drawing but not reached over a cable
    const reached = new Set(order);
    S.segs.forEach((sg, i) => {
      if (sg.head && !reached.has(`s${i}`) && !sg.headD?.fbc)
        sg.items.map((uid) => ({ uid, d: pos[uid]?.d })).filter((x) => x.d && !x.d.endcap).forEach((x) => netStrays.push({ ...x, ri: sg.ri, why: "station not cabled to the master" }));
    });
    ecFree.forEach(({ f, d }) => { if (!reached.has(`f${f.uid}`)) netStrays.push({ uid: f.uid, d, ri: -1, why: "not cabled to the master" }); });
  }

  // field devices hang off the last junction if there is one, else off the master
  const anchor = [...nodes].reverse().find((n) => n.d.junction) || null;
  const bx = X0 + NW + COLGAP;
  const branchY0 = anchor ? anchor.y : TOPY + MASTER_H + 40 + LABEL_H;
  const freeNodes = (net ? [] : ecFree).map((x, k) => ({ ...x, x: bx, y: branchY0 + k * (NH + VGAP) }));
  const branchBottom = freeNodes.length ? freeNodes[freeNodes.length - 1].y + NH : 0;

  // on the rail but off the network — drawn unlinked so nothing implies a bus
  const strayY0 = (nodes.length ? trunkBottom + SGAP : TOPY + MASTER_H + 40) + LABEL_H;
  const strayNodes = [...strays, ...netStrays].map((s, k) => ({ ...s, x: X0, y: strayY0 + k * (NH + 12) }));
  const strayBottom = strayNodes.length ? strayNodes[strayNodes.length - 1].y + NH : 0;

  const width = Math.max(700, X0 * 2 + NW + (freeNodes.length ? COLGAP + NW : 0));
  const height = Math.max(trunkBottom, branchBottom, strayBottom) + 46;

  const color = (d) => FN[d.fn]?.c || "#7A828A";
  const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
  const masterCx = X0 + MASTER_W / 2, masterBot = TOPY + MASTER_H, masterPortX = X0 + PORTX;
  const inP = (n) => [n.x + PORTX, n.y], outP = (n) => [n.x + PORTX, n.y + NH];
  const L = { ebus: "#5B93C7", rj45: "#1F9D4D", master: "#1F9D4D", drop: "#1F9D4D" };

  // small square straddling the box edge, like the port stubs in the TwinCAT view
  const Port = ({ px, py, label, side }) => (
    <g>
      <rect x={px - 3.5} y={py - 3.5} width="7" height="7" rx="1" fill="#fff" stroke="#6E7781" strokeWidth="1" />
      {label && (
        <text x={side === "right" ? px + 7 : px - 7} y={py + 3} fontSize="7.5" fontWeight="700"
          textAnchor={side === "right" ? "start" : "end"} fill={C.muted}>{label}</text>
      )}
    </g>
  );

  const Node = ({ n, term, chain, off }) => {
    const d = n.d, c = off ? "#A8B0B8" : color(d);
    // port letters only where the device really has RJ45 sockets (A in / B out)
    const rj = d.coupler || d.cx || d.ext || d.junction;
    const sub = off
      ? `${n.ri >= 0 ? `Rail ${n.ri + 1} · ` : ""}${n.why}`
      : [FN[d.fn]?.label, d.ch ? `${d.ch} ch` : null, d.ebus ? `${d.ebus > 0 ? "+" : ""}${d.ebus} mA` : null]
        .filter(Boolean).join("  ·  ");
    return (
      <g>
        {!off && <rect x={n.x + 1.5} y={n.y + 2.5} width={NW} height={NH} rx="4" fill="rgba(28,33,38,0.10)" />}
        <rect x={n.x} y={n.y} width={NW} height={NH} rx="4" fill={off ? "#F4F6F8" : "#fff"}
          stroke={off ? "#B6BEC6" : "#8E97A0"} strokeWidth="1" strokeDasharray={off ? "4 3" : ""} />
        <path d={`M ${n.x + 4} ${n.y} h -0.5 a 3.5 3.5 0 0 0 -3.5 3.5 v ${NH - 7} a 3.5 3.5 0 0 0 3.5 3.5 h 0.5 z`} fill={c} />
        <rect x={n.x + 4} y={n.y} width="2.5" height={NH} fill={c} />
        <text x={n.x + 14} y={n.y + 17} fontSize="10.5" fontWeight="700" fill={off ? C.muted : C.ink} fontFamily="ui-monospace,monospace">
          {clip(term ? `Term ${n.no} (${d.id})` : d.id, 26)}
        </text>
        <text x={n.x + 14} y={n.y + 30} fontSize="8" fill={C.muted}>{clip(sub, off ? 40 : 34)}</text>
        {chain && <Port px={inP(n)[0]} py={inP(n)[1]} label={rj ? "A" : ""} />}
        {chain && <Port px={outP(n)[0]} py={outP(n)[1]} label={rj ? "B" : ""} />}
        {chain && d.junction && <Port px={n.x + NW} py={n.y + NH / 2} label="C" side="right" />}
      </g>
    );
  };

  const exportPng = () => {
    const svg = tref.current; if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas");
      cv.width = width * 2; cv.height = height * 2;
      const ctx = cv.getContext("2d");
      ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.scale(2, 2); ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      cv.toBlob((b) => b && download("beckhoff-ethercat-topology.png", b));
    };
    img.src = url;
  };

  return (
    <div style={S.modalWrap} onClick={onClose}>
      <div style={{ ...S.modal, maxWidth: "94vw" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <span style={{ ...S.inspId, fontSize: 16 }}>EtherCAT topology</span>
          <div style={{ display: "flex", gap: 8 }}>
            <button style={S.btnGhost} onClick={exportPng}>Export PNG</button>
            <button style={S.btnGhost} onClick={onClose}>✕ Close</button>
          </div>
        </div>
        {nodes.length === 0 && freeNodes.length === 0 && strayNodes.length === 0 ? (
          <p style={{ color: C.muted, fontSize: 13 }}>No EtherCAT devices yet — add a coupler and some terminals.</p>
        ) : (
          <>
            <p style={{ color: C.muted, fontSize: 12, margin: "0 0 8px" }}>
              Logical slave order, as the TwinCAT online topology shows it — the frame runs master → coupler → terminals (over the E-bus) → extension → next station.
              <b> Term n</b> is the auto-increment position; ports <b>A</b> in / <b>B</b> out / <b>C</b> branch.
              A link is only drawn where the devices really touch: an end cover, a gap, a PSU or the next coupler breaks the E-bus.
              {net ? " The order follows the EtherCAT cables you drew, from the master outward; anything not cabled is listed below." : " Nothing is cabled yet, so stations are shown in rail order."}
            </p>
            {frame && (
              <div data-testid="frame-stats" style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "0 0 8px" }}>
                {[
                  ["Slaves", station.slaves.length],
                  ["Process data", `${frame.payload} B`],
                  ["Frame", `${frame.frameBytes} B · ${frame.frameUs.toFixed(1)} µs on the wire`],
                  ["Cycle", `${frame.cycleUs >= 1000 ? `${frame.cycleUs / 1000} ms` : `${frame.cycleUs} µs`} (${station.runtime.name.split(" · ")[0]})`],
                  ["Bus load", `${frame.busLoadPct < 0.1 ? "<0.1" : frame.busLoadPct.toFixed(1)} %`],
                  ["Ring delay", `≈${frame.ringUs.toFixed(1)} µs`],
                  ["Expected WKC", frame.wkc],
                ].map(([k, v]) => (
                  <span key={k} style={{ fontSize: 11.5, padding: "3px 9px", borderRadius: 10, background: C.bg, border: `1px solid ${C.line}` }}>
                    <span style={{ color: C.muted }}>{k}</span> <b>{v}</b>
                  </span>
                ))}
              </div>
            )}
            <div className="scroll" style={{ overflow: "auto", maxHeight: "74vh" }}>
              <svg ref={tref} width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ background: "#FBFCFD", borderRadius: 8 }}>
                <defs>
                  <pattern id="topogrid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E7EBEF" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect x="0" y="0" width={width} height={height} fill="url(#topogrid)" />

                {/* station frames, drawn behind everything */}
                {bands.map((b) => (
                  <g key={"B" + b.si}>
                    <rect x={X0 - 14} y={b.y0 - LABEL_H + 4} width={NW + 28} height={b.y1 - b.y0 + LABEL_H + 4}
                      rx="6" fill="#FFFFFF" stroke="#DCE2E8" strokeWidth="1" strokeDasharray="4 3" />
                    <text x={X0 - 6} y={b.y0 - 8} fontSize="9" fontWeight="700" fill={C.muted}>
                      {b.kind === "device" ? "EtherCAT field device" : `Station ${b.n} · Rail ${b.ri + 1}${b.multi ? ` (part ${b.part})` : ""}`}
                    </text>
                  </g>
                ))}

                {/* master */}
                <rect x={X0} y={TOPY} width={MASTER_W} height={MASTER_H} rx="5" fill="#1C2A3A" />
                <text x={masterCx} y={TOPY + 20} fontSize="11" fontWeight="700" textAnchor="middle" fill="#fff">EtherCAT Master</text>
                <text x={masterCx} y={TOPY + 34} fontSize="8.5" textAnchor="middle" fill="#9FB0C2">
                  {net ? (net.S.master.virtual ? "TwinCAT on the engineering PC" : `${net.S.master.part} · ${net.S.runtime.name.split(" · ")[0]}`.slice(0, 44)) : "TwinCAT on IPC / Embedded PC"}
                </text>
                <Port px={masterPortX} py={masterBot} />

                {/* the chain: E-bus inside a station, RJ45 hop between stations */}
                {links.map((l) => {
                  const [fx, fy] = l.from ? outP(l.from) : [masterPortX, masterBot];
                  const [tx, ty] = inP(l.to);
                  const ebus = l.type === "ebus";
                  if (l.branch) {
                    // a branch: out of the port it hangs off, down the left margin, into the device
                    const lx = X0 - 24;
                    return (
                      <g key={"L" + l.k}>
                        <path d={`M ${fx} ${fy} V ${fy + 8} H ${lx} V ${ty - 10} H ${tx} V ${ty}`} fill="none" stroke={L.rj45} strokeWidth="2.5" strokeLinejoin="round" />
                        <text x={tx + 10} y={ty - 13} fontSize="8" fill="#1F9D4D">branch from {l.from.d.id}</text>
                      </g>
                    );
                  }
                  return (
                    <g key={"L" + l.k}>
                      <line x1={fx} y1={fy} x2={tx} y2={ty} stroke={L[l.type]} strokeWidth={ebus ? 2 : 2.5} />
                      {!ebus && (
                        <text x={tx + 10} y={(fy + ty) / 2 + 3} fontSize="8" fill="#1F9D4D">
                          {l.type === "master" ? "Ethernet / EtherCAT" : net ? "cable" : "RJ45 to next station"}
                        </text>
                      )}
                    </g>
                  );
                })}

                {nodes.map((n) => <Node key={n.uid} n={n} term chain />)}

                {/* branch column: EtherCAT field devices dropped off a junction port */}
                {freeNodes.length > 0 && (
                  <text x={bx - 6} y={branchY0 - 8} fontSize="9" fontWeight="700" fill={C.muted}>
                    {anchor ? `Drop line off ${anchor.d.id} (port C)` : "EtherCAT field devices"}
                  </text>
                )}
                {freeNodes.map((n) => {
                  const [ax, ay] = anchor ? [anchor.x + NW, anchor.y + NH / 2] : [masterPortX, masterBot];
                  const midX = (ax + n.x) / 2, ly = n.y + NH / 2;
                  return (
                    <g key={n.f.uid}>
                      <path d={`M ${ax} ${ay} L ${midX} ${ay} L ${midX} ${ly} L ${n.x} ${ly}`}
                        fill="none" stroke={L.drop} strokeWidth="1.75" strokeDasharray={anchor ? "" : "5 4"} />
                      <Node n={n} />
                      <Port px={n.x} py={ly} label="A" />
                    </g>
                  );
                })}

                {/* on the rail, off the network — no links drawn to these */}
                {strayNodes.length > 0 && (
                  <>
                    <rect x={X0 - 14} y={strayY0 - LABEL_H + 4} width={NW + 28} height={strayBottom - strayY0 + LABEL_H + 4}
                      rx="6" fill="#FFFFFF" stroke="#E3C6C6" strokeWidth="1" strokeDasharray="4 3" />
                    <text x={X0 - 6} y={strayY0 - 8} fontSize="9" fontWeight="700" fill={C.brand}>
                      Not on the E-bus — no connection to the network
                    </text>
                    {strayNodes.map((n) => <Node key={n.uid} n={n} off />)}
                  </>
                )}

                {/* legend */}
                <g>
                  <line x1={X0} y1={height - 16} x2={X0 + 22} y2={height - 16} stroke={L.ebus} strokeWidth="2" />
                  <text x={X0 + 28} y={height - 13} fontSize="8.5" fill={C.muted}>E-bus (inside station)</text>
                  <line x1={X0 + 150} y1={height - 16} x2={X0 + 172} y2={height - 16} stroke={L.rj45} strokeWidth="2.5" />
                  <text x={X0 + 178} y={height - 13} fontSize="8.5" fill={C.muted}>Ethernet / RJ45 hop</text>
                </g>
              </svg>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// renders the diagram nodes (assembled rail strips + free comps) and the
// per-wire lane routing; shared by the modal preview and the PDF raster
/* the gradients the part drawings refer to */
function FaceDefs() {
  return (
    <defs>
      <linearGradient id="railg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#F1F3F4" /><stop offset="0.5" stopColor="#AEB4BA" /><stop offset="1" stopColor="#8F959B" />
      </linearGradient>
      <linearGradient id="tbody" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={M.hL} /><stop offset="0.5" stopColor={M.h} /><stop offset="1" stopColor={M.hR} />
      </linearGradient>
      <linearGradient id="psbody" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#E2E5E8" /><stop offset="0.5" stopColor="#C9CDD1" /><stop offset="1" stopColor="#ADB2B7" />
      </linearGradient>
      <linearGradient id="cplrbody" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#E6E8EA" /><stop offset="0.6" stopColor="#DCDFE2" /><stop offset="1" stopColor="#CDD1D5" />
      </linearGradient>
      <linearGradient id="rjshield" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#EEF0F2" /><stop offset="1" stopColor="#B8BDC2" />
      </linearGradient>
      <linearGradient id="ybody" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={M.yL} /><stop offset="0.5" stopColor={M.y} /><stop offset="1" stopColor={M.yR} />
      </linearGradient>
      <linearGradient id="xbody" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#4FA6DE" /><stop offset="0.5" stopColor="#2B8ACB" /><stop offset="1" stopColor="#1F6FA6" />
      </linearGradient>
      <linearGradient id="mbody" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#F2F3F4" /><stop offset="0.35" stopColor="#D9DCDF" /><stop offset="0.7" stopColor="#C6CACE" /><stop offset="1" stopColor="#A9AEB3" />
      </linearGradient>
    </defs>
  );
}

/* a part by itself, drawn as on the canvas and fitted into maxW × maxH (the
 * catalogue page) */
function PartPicture({ d, maxW, maxH }) {
  const geom = d.free ? freeGeom(d) : pointGeom(d);
  const uid = `cat-${d.id}`, inst = { uid, catId: d.id };
  const W = geom.W, H = d.free ? geom.H : TH;
  // room for what stands out: latch hooks, the ID badge, the maker's name
  const own = isEpSpec(d) || isAm(d) || isAx(d) || isGear(d);
  const [l, t, r, b] = d.free ? [5 + (geom.over || 0), 5, own ? 5 : 13, 18] : [5, d.idSwitch ? 28 : 11, 5, 12];
  const w = W + l + r, h = H + t + b, k = Math.min(maxW / w, maxH / h, 2.4);
  const layout = { pos: { [uid]: { x: 0, y: 0, d, geom, inst, ri: 0, free: !!d.free } } };
  const P = d.free ? FreeCompG : TerminalG;
  return (
    <svg width={w * k} height={h * k} viewBox={`${-l} ${-t} ${w} ${h}`} aria-hidden="true">
      <P inst={inst} layout={layout} selected={false} wireMode={false} pending={null} wiredPts={EMPTY_SET}
        onSelect={noop} onDetail={noop} onPointDown={noop} onPointUp={noop} onHover={noop} onLeave={noop} />
    </svg>
  );
}
const partPoints = (d) => (d.free ? freeGeom(d) : pointGeom(d)).pts.map((p) => [p.label, pointRole(d, p)]);

function DiagramSvg({ dref, width, height, nodes, edges, layout, NODE_PAD, NODES_Y, TOP_PAD, DRAW_H, nodesBottom }) {
  return (
    <svg ref={dref} xmlns="http://www.w3.org/2000/svg" width={width} height={height} style={{ display: "block", background: "#fff" }}>
      <FaceDefs />
      <text x={NODE_PAD} y="24" fontSize="12" fontWeight="700" fill={C.ink} fontFamily="system-ui">
        Device-to-device overview — cables attach at their real connection points
      </text>
      {nodes.map((n) => {
        const gx = n.x + (n.w - n.drawW) / 2, gy = NODES_Y + TOP_PAD;
        if (n.type === "rail") {
          // fake layout: each item positioned by cumulative width from strip start
          const pos = {}; let cx = 0;
          n.items.forEach((it) => {
            const t = layout.pos[it.uid];
            if (t) { pos[it.uid] = { ...t, x: cx, y: 0 }; cx += t.geom.W + 1; }
          });
          const fake = { pos };
          return (
            <g key={n.key}>
              <g transform={`translate(${gx}, ${gy}) scale(${n.scale})`}>
                <rect x="8" y={TH + 4} width={cx - 8} height="14" fill="url(#railg)" rx="2" />
                {n.items.map((it) => (
                  <TerminalG key={it.uid} inst={it} layout={fake} selected={false} wireMode={false}
                    pending={null} wiredPts={EMPTY_SET}
                    onSelect={noop} onDetail={noop} onDragStart={noop} onPointDown={noop} onPointUp={noop} onHover={noop} onLeave={noop} />
                ))}
              </g>
              <text x={n.x + n.w / 2} y={NODES_Y + TOP_PAD + DRAW_H + 20} fontSize="10" fontWeight="700" textAnchor="middle" fill={C.ink} fontFamily="ui-monospace,monospace">{n.label}</text>
            </g>
          );
        }
        const fake = { pos: { [n.t.inst.uid]: { ...n.t, x: 0, y: 0 } } };
        return (
          <g key={n.key}>
            <g transform={`translate(${gx}, ${gy}) scale(${n.scale})`}>
              <FreeCompG inst={n.t.inst} layout={fake} selected={false} wireMode={false} pending={null}
                onSelect={noop} onDragStart={noop} onPointDown={noop} onPointUp={noop} onHover={noop} onLeave={noop} />
            </g>
            <text x={n.x + n.w / 2} y={NODES_Y + TOP_PAD + DRAW_H + 20} fontSize="10" fontWeight="700" textAnchor="middle" fill={C.ink} fontFamily="ui-monospace,monospace">{n.label}</text>
          </g>
        );
      })}
      {edges.map((e) => {
        const t = wireById[e.w.type];
        const d = `M ${e.A.x} ${e.A.y} V ${e.laneY - 6} Q ${e.A.x} ${e.laneY} ${e.ax + 6 * Math.sign(e.bx - e.ax || 1)} ${e.laneY} H ${e.bx - 6 * Math.sign(e.bx - e.ax || 1)} Q ${e.bx} ${e.laneY} ${e.bx} ${e.laneY - 6} V ${e.B.y}`;
        return (
          <g key={e.w.id}>
            {t.shield && <path d={d} fill="none" stroke="#5F656C" strokeWidth={t.w + 2} />}
            <path d={d} fill="none" stroke={t.stroke} strokeWidth={t.w} strokeLinecap="round" strokeLinejoin="round" />
            {t.gnye && <path d={d} fill="none" stroke="#F2D703" strokeWidth={t.w} strokeDasharray="7 9" />}
            <circle cx={e.A.x} cy={e.A.y} r="2.4" fill="#fff" stroke={t.stroke} strokeWidth="1.2" />
            <circle cx={e.B.x} cy={e.B.y} r="2.4" fill="#fff" stroke={t.stroke} strokeWidth="1.2" />
            <rect x={(e.ax + e.bx) / 2 - 13} y={e.laneY - 7} width="26" height="13" rx="6.5" fill="#fff" stroke={C.line} />
            <text x={(e.ax + e.bx) / 2} y={e.laneY + 3} fontSize="8" fontWeight="700" textAnchor="middle" fill={C.ink} fontFamily="system-ui">W{e.i + 1}</text>
          </g>
        );
      })}
    </svg>
  );
}
/* AutomationML export: what goes into the file, before it is saved */
function AmlModal({ model, vars, setVars, onSave, onClose }) {
  const rows = model ? amlRows(model) : [];
  const empty = !model || (!model.stations.length && !model.cpu.uid);
  const nets = model && model.nets.length > 1;
  const cell = { padding: "5px 8px", borderBottom: `1px solid ${C.line}`, fontSize: 12.5, textAlign: "left", verticalAlign: "top" };
  return (
    <div style={S.modalWrap} onClick={onClose}>
      <div data-testid="aml" style={{ ...S.modal, width: 900, maxWidth: "96vw" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
          <span style={{ ...S.inspId, fontSize: 16, marginRight: "auto" }}>AutomationML export</span>
          <select value={vars} onChange={(e) => setVars(e.target.value)} style={S.btnGhost} aria-label="Variables in the file">
            <option value="all">Variables: every channel</option>
            <option value="wired">Variables: wired channels</option>
            <option value="none">No variables</option>
          </select>
          <button data-testid="aml-save" style={{ ...S.btnGhost, ...(empty ? { opacity: 0.4 } : S.btnOn) }} disabled={empty} onClick={onSave}>Save .aml file</button>
          <button style={S.btnGhost} onClick={onClose}>&#10005; Close</button>
        </div>
        <div style={{ fontSize: 12.5, color: C.muted, marginBottom: 10 }}>
          For TwinCAT 3 (Build 4024 or later): right-click the TwinCAT project in the Solution Explorer and choose Import AutomationML. EPLAN Electric P8 reads the same format.
        </div>
        {empty ? <div style={{ padding: 20, color: C.muted }}>Nothing to export yet. Put a coupler or an embedded PC on a rail first.</div> : (
          <table style={{ borderCollapse: "collapse", width: "100%" }}>
            <thead><tr style={{ fontSize: 11.5, color: C.muted }}>
              {["Station", "Terminals in its slots", "Cable comes from", ...(nets ? ["Network"] : []), "Variables"].map((h) => <th key={h} scope="col" style={{ ...cell, fontWeight: 600 }}>{h}</th>)}
            </tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name}>
                  <td style={{ ...cell, fontWeight: 700, whiteSpace: "nowrap" }}>{r.name}</td>
                  <td style={{ ...cell, color: r.n ? C.ink : C.muted }}>{r.n ? r.parts.join(", ") : "–"}</td>
                  <td style={{ ...cell, color: r.from ? C.ink : C.muted }}>{r.from || (r.loose ? "not cabled" : "–")}</td>
                  {nets && <td style={cell}>{r.net || "–"}</td>}
                  <td style={{ ...cell, color: r.vars ? C.ink : C.muted }}>{r.vars || "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!empty && model.notes.length > 0 && (
          <ul style={{ margin: "12px 0 0", paddingLeft: 18, fontSize: 12.5, color: C.ink }}>
            {model.notes.map((n) => <li key={n} style={{ marginBottom: 4 }}>{n}</li>)}
          </ul>
        )}
      </div>
    </div>
  );
}

/* --- I/O checkout (M5): the commissioning sheet. One row per mapped channel
 * with its field wiring; while simulating, inputs show live and outputs can be
 * forced from the row. Pass / fail and notes save with the project. ---- */
function CheckoutModal({ rows, results, setCheck, project, simOn, live, forces, onForce, onClose }) {
  const [only, setOnly] = useState("all");
  const sum = checkoutSummary(rows, results);
  const shown = rows.filter((r) => only === "all" || (only === "open" ? !results[r.key]?.res : results[r.key]?.res === only));
  const printSheet = () => {
    const esc = (v) => String(v ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
    const body = rows.map((r) => { const x = results[r.key] || {}; return `<tr><td>${esc(r.address)}</td><td>${esc(r.tag)}</td><td>${r.kind}</td><td>${esc(r.device)} ch ${r.ch}</td><td>${esc(r.field.join(" / "))}</td><td>${esc(x.res || "")}</td><td>${esc(x.note || "")}</td><td>${esc(x.at || "")}</td></tr>`; }).join("");
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<!doctype html><title>I/O checkout</title><style>body{font:12px system-ui;margin:20px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:3px 6px;text-align:left}</style><h2>I/O checkout — ${esc(project)}</h2><p>${sum.pass} pass · ${sum.fail} fail · ${sum.open} open of ${sum.total} channels</p><table><tr><th>Address</th><th>Tag</th><th>Kind</th><th>Terminal</th><th>Wired to</th><th>Result</th><th>Note</th><th>Checked</th></tr>${body}</table><p style="margin-top:30px">Checked by: ____________________ &nbsp; Date: ____________ &nbsp; Signature: ____________________</p>`);
    w.document.close(); w.print();
  };
  const cell = { padding: "3px 6px", borderBottom: `1px solid ${C.line}`, fontSize: 12, verticalAlign: "middle" };
  const resBtn = (r, v, col) => {
    const on = results[r.key]?.res === v;
    return <button style={{ ...S.btnGhost, padding: "1px 8px", fontSize: 11.5, ...(on ? { background: col, color: "#fff", borderColor: col } : null) }}
      onClick={() => setCheck(r.key, { res: on ? null : v })}>{v === "pass" ? "Pass" : "Fail"}</button>;
  };
  return (
    <div style={S.modalWrap} onClick={onClose}>
      <div data-testid="checkout" style={{ ...S.modal, width: 1100, maxWidth: "96vw" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
          <span style={{ ...S.inspId, fontSize: 16, marginRight: "auto" }}>I/O checkout</span>
          <span style={{ fontSize: 12.5 }}><b style={{ color: "#16A34A" }}>{sum.pass} pass</b> · <b style={{ color: "#DC2626" }}>{sum.fail} fail</b> · {sum.open} open of {sum.total}</span>
          <select value={only} onChange={(e) => setOnly(e.target.value)} style={S.btnGhost} aria-label="Filter rows">
            <option value="all">All channels</option><option value="open">Open only</option><option value="pass">Passed</option><option value="fail">Failed</option>
          </select>
          <button style={S.btnGhost} onClick={() => download(`${project || "project"}-io-checkout.csv`, checkoutCsv(rows, results, project), "text/csv")}>Export CSV</button>
          <button style={S.btnGhost} onClick={printSheet}>Print</button>
          <button style={S.btnGhost} onClick={onClose}>&#10005; Close</button>
        </div>
        <div style={{ fontSize: 12, color: C.muted, marginBottom: 8 }}>
          {simOn ? "Simulating: actuate each input on the canvas and watch Live; force each output from its row and check the field device." : "Start Simulate to see inputs live and force outputs from here. Results save with the project."}
        </div>
        {!rows.length ? <div style={{ padding: 20, color: C.muted }}>No I/O channels on the EtherCAT bus yet.</div> : (
          <table style={{ borderCollapse: "collapse", width: "100%" }}>
            <thead><tr style={{ textAlign: "left", fontSize: 11.5, color: C.muted }}>
              {["Address", "Tag", "Kind", "Terminal", "Wired to", "Live", "Test", "Result", "Note"].map((h) => <th key={h} style={{ ...cell, fontWeight: 600 }}>{h}</th>)}
            </tr></thead>
            <tbody>
              {shown.map((r) => {
                const x = results[r.key] || {}, v = live[r.key], f = forces[r.key];
                const dig = r.r === "di" || r.r === "do";
                return (
                  <tr key={r.key} style={{ background: x.res === "fail" ? "#FEF2F2" : x.res === "pass" ? "#F0FDF4" : undefined }}>
                    <td style={{ ...cell, fontFamily: "ui-monospace,Consolas,monospace" }}>{r.address}</td>
                    <td style={{ ...cell, fontFamily: "ui-monospace,Consolas,monospace" }}>{r.tag}</td>
                    <td style={cell}>{r.kind}</td>
                    <td style={cell}>{r.device} ch {r.ch}</td>
                    <td style={{ ...cell, color: r.field.length ? C.ink : C.muted }}>{r.field.length ? r.field.join(" / ") : "not wired"}</td>
                    <td style={{ ...cell, fontWeight: 700, color: dig && v ? "#16A34A" : C.muted }}>{simOn ? (dig ? (v ? "ON" : "off") : (v ?? 0)) : "—"}</td>
                    <td style={cell}>{simOn && r.r === "do" ? (
                      <button style={{ ...S.btnGhost, padding: "1px 8px", fontSize: 11.5, ...(f !== undefined ? { background: "#FFF6E0" } : null) }} onClick={() => onForce(r.key)}>
                        {f === undefined ? "Force ON" : f ? "Force OFF" : "Release"}
                      </button>) : null}</td>
                    <td style={{ ...cell, whiteSpace: "nowrap" }}>{resBtn(r, "pass", "#16A34A")} {resBtn(r, "fail", "#DC2626")}</td>
                    <td style={cell}><input defaultValue={x.note || ""} placeholder={x.at ? x.at : ""} onBlur={(e) => { if ((e.target.value || "") !== (x.note || "")) setCheck(r.key, { note: e.target.value.slice(0, 200) }); }}
                      style={{ width: 150, fontSize: 11.5, border: `1px solid ${C.line}`, borderRadius: 4, padding: "2px 4px" }} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function DiagramModal({ rails, free, wires, layout, onClose }) {
  const dref = useRef(null);
  const NODE_PAD = 26, DRAW_H = 112, NODES_Y = 40, TOP_PAD = 18;

  const rows = useMemo(
    () => wires.filter((w) => layout.pos[w.a.uid] && layout.pos[w.b.uid]),
    [wires, layout]
  );
  const wiredUids = useMemo(() => new Set(rows.flatMap((w) => [w.a.uid, w.b.uid])), [rows]);

  // nodes: each rail with wired devices renders as the ASSEMBLED strip
  // (coupler + its terminals, same drawings as the canvas); wired free
  // components render individually
  const nodes = useMemo(() => {
    const list = [];
    let x = NODE_PAD;
    rails.forEach((r, ri) => {
      if (!r.items.some((it) => wiredUids.has(it.uid))) return;
      const scale = DRAW_H / TH;
      const drawW = r.items.reduce((s, it) => s + (layout.pos[it.uid]?.geom.W ?? 0) + 1, 0) * scale;
      const w = Math.max(96, drawW);
      list.push({ key: `rail${ri}`, type: "rail", items: r.items, label: `Rail ${ri + 1}`, scale, drawW, w, x });
      x += w + 36;
    });
    (free || []).forEach((f) => {
      if (!wiredUids.has(f.uid)) return;
      const t = layout.pos[f.uid];
      const scale = Math.min(DRAW_H / Math.max(t.geom.H, 60), 1.1);
      const drawW = t.geom.W * scale;
      const w = Math.max(78, drawW);
      list.push({ key: f.uid, type: "free", t, label: t.d.id, scale, drawW, w, x });
      x += w + 36;
    });
    return list;
  }, [rails, free, wiredUids, layout]);

  const nodeOfUid = useMemo(() => {
    const m = {};
    nodes.forEach((n) => {
      if (n.type === "rail") n.items.forEach((it) => { m[it.uid] = n; });
      else m[n.t.inst.uid] = n;
    });
    return m;
  }, [nodes]);

  // PDF page configuration
  const [inc, setInc] = useState({});
  const [schedOn, setSchedOn] = useState(true);
  const isOn = (key) => inc[key] !== false;

  // where a wire endpoint sits in the diagram — the REAL connection
  // point on the drawing (ports/clamps it typically connects from)
  const diagPt = (e) => {
    const t = layout.pos[e.uid];
    const p = t?.geom.pts[e.pt];
    const nd = nodeOfUid[e.uid];
    if (!t || !p || !nd) return null;
    const localX = nd.type === "rail" ? (t.x - RAIL_PAD_X) + p.x : p.x;
    return {
      x: nd.x + (nd.w - nd.drawW) / 2 + localX * nd.scale,
      y: NODES_Y + TOP_PAD + p.y * nd.scale,
    };
  };

  const visWires = rows.filter((w) => isOn(nodeOfUid[w.a.uid]?.key) && isOn(nodeOfUid[w.b.uid]?.key));

  // routes: exact point → jog → own lane → jog → exact point. One lane
  // per wire plus per-x jogs on the verticals ⇒ runs never overlap.
  const nodesBottom = NODES_Y + TOP_PAD + DRAW_H + 26;
  const edges = (() => {
    const pts = visWires
      .map((w) => ({ w, A: diagPt(w.a), B: diagPt(w.b) }))
      .filter((e) => e.A && e.B)
      .sort((e1, e2) => Math.min(e1.A.x, e1.B.x) - Math.min(e2.A.x, e2.B.x));
    const xCount = {};
    const jog = (x) => {
      const k = Math.round(x / 4);
      const n = (xCount[k] = (xCount[k] || 0) + 1);
      return x + (n - 1) * 5;
    };
    return pts.map((e, i) => ({ ...e, laneY: nodesBottom + 16 + i * 16, ax: jog(e.A.x), bx: jog(e.B.x), i }));
  })();

  const ptLabel = (e) => {
    const t = layout.pos[e.uid];
    return `${t?.d.id}·${t?.geom.pts[e.pt]?.label ?? e.pt + 1}`;
  };

  const visNodes = nodes.filter((n) => isOn(n.key));
  const width = Math.max(700, (nodes.length ? nodes[nodes.length - 1].x + nodes[nodes.length - 1].w : 0) + NODE_PAD);
  const height = nodesBottom + 16 + edges.length * 16 + 34;

  const exportPdf = async () => {
    const svg = dref.current; if (!svg) return;
    // page 1: rasterize the overview
    const xml = new XMLSerializer().serializeToString(svg);
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
    const cv = document.createElement("canvas");
    cv.width = width * 2; cv.height = height * 2;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.scale(2, 2); ctx.drawImage(img, 0, 0);
    URL.revokeObjectURL(url);
    const overview = cv.toDataURL("image/png");

    const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const M = 12;
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(15);
    pdf.text("Electrical connection diagram", M, M + 4);
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(9); pdf.setTextColor(105);
    pdf.text("1 · Device-to-device overview", M, M + 11);
    pdf.setTextColor(0);
    let iw = 297 - M * 2;
    let ih = iw * (height / width);
    if (ih > 210 - 34) { ih = 210 - 34; iw = ih * (width / height); }
    pdf.addImage(overview, "PNG", M, M + 16, iw, ih);

    if (!schedOn || visWires.length === 0) { pdf.save("beckhoff-wiring-diagram.pdf"); return; }
    // page 2+: cable schedule, drawn as vector rows
    pdf.addPage("a4", "portrait");
    const PW = 210;
    let y = 18;
    const header = () => {
      pdf.setFont("helvetica", "bold"); pdf.setFontSize(12);
      pdf.text("2 · Cable schedule", M, y);
      y += 8;
      pdf.setFontSize(8); pdf.setTextColor(105);
      pdf.text("#", M, y); pdf.text("From", M + 10, y); pdf.text("Cable", M + 62, y); pdf.text("To", M + 150, y);
      pdf.setTextColor(0);
      pdf.setDrawColor(200); pdf.setLineWidth(0.2);
      pdf.line(M, y + 1.5, PW - M, y + 1.5);
      y += 6;
    };
    header();
    visWires.forEach((w, i) => {
      if (y > 280) { pdf.addPage("a4", "portrait"); y = 18; header(); }
      const t = wireById[w.type];
      pdf.setFont("helvetica", "bold"); pdf.setFontSize(8);
      pdf.text(`W${i + 1}`, M, y);
      pdf.setFont("helvetica", "normal");
      pdf.text(ptLabel(w.a), M + 10, y);
      pdf.text(ptLabel(w.b), M + 150, y);
      // color swatch line (with shield/PE patterns)
      const sx = M + 62, ex = M + 92, sy = y - 1.2;
      if (t.shield) { pdf.setDrawColor(95, 101, 108); pdf.setLineWidth(2.2); pdf.line(sx, sy, ex, sy); }
      pdf.setDrawColor(...hexToRgb(t.stroke));
      pdf.setLineWidth(t.shield ? 1.2 : 1.6);
      pdf.line(sx, sy, ex, sy);
      if (t.gnye) {
        pdf.setDrawColor(242, 215, 3); pdf.setLineWidth(1.2);
        pdf.setLineDashPattern([2, 2.4], 0);
        pdf.line(sx, sy, ex, sy);
        pdf.setLineDashPattern([], 0);
      }
      pdf.setFontSize(7); pdf.setTextColor(105);
      const nm = t.name + (w.label ? `  —  "${w.label}"` : "");
      pdf.text(nm.length > 58 ? nm.slice(0, 57) + "…" : nm, sx, y + 3.4);
      pdf.setTextColor(0);
      y += 9;
    });
    pdf.save("beckhoff-wiring-diagram.pdf");
  };

  return (
    <div style={S.modalWrap} onClick={onClose}>
      <div style={{ ...S.modal, maxWidth: "94vw" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <span style={{ ...S.inspId, fontSize: 16 }}>Electrical connection diagram</span>
          <div style={{ display: "flex", gap: 8 }}>
            <button style={S.btnGhost} title="Every cable as a from-to list (W1…), for a spreadsheet or the panel builder"
              onClick={() => download("sids-ethercat-cable-schedule.csv", scheduleCsv(cableSchedule(wires, layout.pos)), "text/csv")}>Cable schedule CSV</button>
            <button style={S.btnGhost} onClick={exportPdf}>Export PDF</button>
            <button style={S.btnGhost} onClick={onClose}>✕ Close</button>
          </div>
        </div>
        {rows.length === 0 ? (
          <p style={{ color: C.muted, fontSize: 13 }}>No wires yet — run some connections first.</p>
        ) : (
          <div style={{ display: "flex", gap: 12 }}>
            <div className="scroll" style={{ overflow: "auto", maxHeight: "76vh", flex: 1 }}>
              <DiagramSvg dref={dref} width={width} height={height} nodes={visNodes} edges={edges}
                layout={layout} NODE_PAD={NODE_PAD} NODES_Y={NODES_Y} TOP_PAD={TOP_PAD} DRAW_H={DRAW_H} nodesBottom={nodesBottom} />
            </div>
            {/* PDF configuration panel */}
            <div style={{ width: 210, flex: "0 0 auto", borderLeft: `1px solid ${C.line}`, paddingLeft: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>PDF contents</div>
              <div style={{ fontSize: 11, color: C.muted, marginBottom: 6 }}>Include in overview:</div>
              <div className="scroll" style={{ maxHeight: "40vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: 5 }}>
                {nodes.map((n) => (
                  <label key={n.key} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12, cursor: "pointer" }}>
                    <input type="checkbox" checked={isOn(n.key)} onChange={() => setInc((o) => ({ ...o, [n.key]: !isOn(n.key) }))} />
                    <span>{n.label}</span>
                  </label>
                ))}
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12, cursor: "pointer", marginTop: 12, paddingTop: 10, borderTop: `1px solid ${C.line}` }}>
                <input type="checkbox" checked={schedOn} onChange={() => setSchedOn((v) => !v)} />
                <span>Cable schedule pages</span>
              </label>
              <div style={{ fontSize: 11, color: C.muted, marginTop: 8 }}>
                {visWires.length} of {rows.length} cables shown
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// the clickable area of a connection point drawn on a face: the socket, or
// the half of it on the point's pin side
function faceHitPath(h) {
  if (!h.half) return null;
  const [cx, cy] = h.half, a1 = h.ang - Math.PI / 2, a2 = h.ang + Math.PI / 2;
  return `M ${cx + h.r * Math.cos(a1)} ${cy + h.r * Math.sin(a1)} A ${h.r} ${h.r} 0 0 1 ${cx + h.r * Math.cos(a2)} ${cy + h.r * Math.sin(a2)} Z`;
}

/* ---- free-placed component renderer --------------------------------- */
function PortGlyph({ x, y, kind, label }) {
  return (
    <g>
      {kind === "rj45" ? (
        <g>
          <rect x={x - 7} y={y - 5.5} width="14" height="11" rx="1.5" fill="#26221D" stroke="#C9CBCD" strokeWidth="0.8" />
          <rect x={x - 4.5} y={y - 4} width="9" height="3" fill="#C8A24A" />
        </g>
      ) : kind === "fo" ? (
        <g>
          <circle cx={x} cy={y} r="6" fill="#AEB0B2" stroke="rgba(0,0,0,0.3)" strokeWidth="0.7" />
          <circle cx={x} cy={y} r="3" fill="#2E7D32" />
        </g>
      ) : kind === "oct" ? (
        <g>
          <circle cx={x} cy={y} r="7.5" fill="#E98A2B" stroke="#9A5410" strokeWidth="1.4" />
          <circle cx={x} cy={y} r="3" fill="#26282B" />
        </g>
      ) : kind === "m12net" ? (
        <g>
          <circle cx={x} cy={y} r="6.5" fill="#9BA0A6" stroke="#54585C" strokeWidth="1.2" />
          {[[-2, -2], [2, -2], [-2, 2], [2, 2]].map(([dx, dy], i) => (
            <circle key={i} cx={x + dx} cy={y + dy} r="0.9" fill="#26282B" />
          ))}
        </g>
      ) : kind === "m8net" ? (
        <g>
          <circle cx={x} cy={y} r="5.5" fill="#B5BABF" stroke="#54585C" strokeWidth="1" />
          <circle cx={x} cy={y} r="2.6" fill="#26282B" />
        </g>
      ) : kind === "sma" ? (
        <circle cx={x} cy={y} r="5" fill="#D9BE5C" stroke="#9C8228" strokeWidth="1" />
      ) : kind === "pneu" ? (
        <circle cx={x} cy={y} r="5.5" fill="#2E6FC2" stroke="#1D4F90" strokeWidth="1" />
      ) : kind === "rjs" ? (
        <rect x={x - 7} y={y - 5.5} width="14" height="11" rx="1.5" fill="#4A4E52" stroke="#C9CBCD" strokeWidth="0.8" />
      ) : kind === "dsub" || kind === "dsub25" ? (
        <path d={`M ${x - 7} ${y - 5} h 14 l -2 10 h -10 z`} fill="#9EA4AA" stroke="#54585C" strokeWidth="0.8" />
      ) : kind === "dnet" ? (
        <rect x={x - 4} y={y - 7} width="8" height="14" rx="1" fill="#F2A21A" stroke="#B87708" strokeWidth="0.8" />
      ) : kind === "usb" ? (
        <rect x={x - 6.5} y={y - 3.5} width="13" height="7" rx="1" fill="#1E2126" stroke="#8A9096" strokeWidth="0.8" />
      ) : (
        // dp / hdmi / dvi
        <path d={`M ${x - 7} ${y - 4} h 11 l 3 3 v 5 h -14 z`} fill="#1E2126" stroke="#8A9096" strokeWidth="0.8" />
      )}
      {label && <text x={x} y={y + 13} fill={M.txtDim} fontSize="4.6" textAnchor="middle" fontFamily="system-ui">{label}</text>}
    </g>
  );
}

/* a mark that turns on the spot. Its children are drawn around 0,0: the outer
 * group places it and the inner one only rotates. (Rotating about a centre
 * and setting a transform-origin as well adds the two offsets, which swings
 * the mark around a point outside the part.) */
function Spin({ x, y, on, dur = 0.9, children }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <g>
        {children}
        {on && <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur={`${dur}s`} repeatCount="indefinite" />}
      </g>
    </g>
  );
}

function FreeCompG({ inst, layout, selected, wireMode, pending, moving = false, sim = null, actuator = false, onSelect, onDragStart, onPointDown, onPointUp, onHover, onLeave }) {
  const t = layout.pos[inst.uid];
  if (!t) return null;
  const { d, geom } = t;
  const { W, H } = geom;
  const uid = inst.uid;
  const brand = BRANDS[d.brand] || BRANDS.beckhoff;
  const brandColor = brand.c;
  // faces with a dark housing need the wordmark lifted toward white, or a
  // dark brand colour disappears into the body
  const brandOnDark = (() => {
    const [r, g, b] = hexToRgb(brandColor);
    const m = (v) => Math.round(v + (255 - v) * 0.42);
    return `rgb(${m(r)},${m(g)},${m(b)})`;
  })();
  // design mode: see movingParts(); while simulating: the drive is powered, on
  // the bus and in OP, and a motor follows the drive it is wired to
  const animate = sim ? !!sim.run : moving;
  const lit = sim?.lit || {};
  const glow = (c) => ({ filter: `drop-shadow(0 0 3px ${c}) drop-shadow(0 0 7px ${c})` });
  const face = (() => {
    if (isGear(d)) return <GearFace d={d} sim={sim} />;
    switch (d.kind) {
      case "ipc": return (
        <g>
          <rect x="0" y="0" width={W} height={H} rx="5" fill="url(#psbody)" stroke={M.hEdge} strokeWidth="0.9" />
          <text x="10" y="16" fill={brandColor} fontSize="7.5" fontWeight="800" fontFamily="system-ui">{brand.name}</text>
          <text x="10" y="26" fill={M.txt} fontSize="6.5" fontWeight="700" fontFamily="ui-monospace,monospace">{d.id}</text>
          {Array.from({ length: 4 }).map((_, i) => (
            <rect key={i} x="10" y={36 + i * 7} width={W * 0.4} height="2.4" rx="1.2" fill="rgba(0,0,0,0.14)" />
          ))}
          {sim && <rect x={W - 22} y="34" width="9" height="4" rx="1" fill={sim.powered ? M.ledOn : M.ledOff} style={sim.powered ? glow(M.ledOn) : null} />}
        </g>
      );
      case "panel": return (
        <g>
          <rect x="0" y="0" width={W} height={H - 30} rx="5" fill="#2B2F33" stroke="#54585C" strokeWidth="1" />
          <rect x="7" y="7" width={W - 14} height={H - 52} rx="2" fill={sim && !sim.powered ? "#15191D" : "#12405E"} />
          <text x={W / 2} y={(H - 30) / 2} fill="#7FB6D9" fontSize="7" textAnchor="middle" fontFamily="system-ui">{d.name}</text>
          <text x={W - 10} y={H - 36} fill="#C9CDD2" fontSize="5" textAnchor="end" fontFamily="system-ui">{brand.name} {d.id}</text>
          <rect x="0" y={H - 30} width={W} height="30" rx="3" fill="url(#psbody)" stroke={M.hEdge} strokeWidth="0.7" />
        </g>
      );
      case "drive": if (isAx(d)) return <DriveFace d={d} sim={sim} running={animate} />; return (
        <g>
          <rect x="0" y="0" width={W} height={H} rx="4" fill="#3A3F45" stroke="#1E2126" strokeWidth="1" />
          {Array.from({ length: 7 }).map((_, i) => (
            <rect key={i} x={W - 8} y={12 + i * 27} width="6" height="20" rx="1" fill="#2A2E33" />
          ))}
          <text x="8" y="14" fill={brandOnDark} fontSize="6.5" fontWeight="800" fontFamily="system-ui">{brand.name}</text>
          <text x="8" y={H - 34} fill="#C9CDD2" fontSize="6.5" fontWeight="700" fontFamily="ui-monospace,monospace">{d.id}</text>
          <rect x={W * 0.2} y={72} width={W * 0.6} height="12" rx="2" fill="#16242E" stroke="#1E2126" strokeWidth="0.6" />
          <rect x={W * 0.2 + 3} y={75} width="6" height="6" rx="1" fill={sim && !sim.powered ? M.ledOff : sim && !sim.alive ? "#FF3B30" : M.ledOn} />
          <text x={W * 0.2 + 12} y={80.2} fill="#8FD3F4" fontSize="5.6" fontWeight="700" fontFamily="ui-monospace,monospace">
            {sim ? (!sim.powered ? "" : !sim.alive ? "NO BUS" : sim.run ? "RUN" : sim.esm || "") : animate ? "RUN" : ""}
          </text>
          {/* one rotor per axis, beside the motor connector: it turns while the drive runs */}
          {Array.from({ length: Math.min(2, axesOf(d)) }).map((_, i) => {
            const r = Math.min(8, W / 4 - 11), x = i ? W / 4 - 6 : W * 0.75 + 2;
            return (
              <g key={i} data-testid="rotor">
                <circle cx={x} cy="156" r={r} fill="#2A2E33" stroke="#565D64" strokeWidth="1" />
                <Spin x={x} y={156} on={animate} dur={0.9}>
                  <circle r={r * 0.5} fill="#8A9096" />
                  <rect x={-r * 0.14} y={-r * 0.5} width={r * 0.28} height={r * 0.34} fill="#2A2E33" />
                  <path d={`M 0 ${-r * 0.76} A ${r * 0.76} ${r * 0.76} 0 0 1 ${r * 0.76} 0`} fill="none" stroke={animate ? "#7DE24A" : "#565D64"} strokeWidth="1.8" strokeLinecap="round" />
                </Spin>
                {axesOf(d) > 1 && <text x={x} y={156 + r + 6} fill="#9AA1A8" fontSize="4.6" textAnchor="middle" fontFamily="system-ui">{i ? "axis 2" : "axis 1"}</text>}
              </g>
            );
          })}
        </g>
      );
      case "switch8": case "conv": return (
        <g>
          <rect x="0" y="0" width={W} height={H} rx="4" fill="url(#psbody)" stroke={M.hEdge} strokeWidth="0.9" />
          <text x="8" y="14" fill={M.txt} fontSize="6" fontWeight="700" fontFamily="ui-monospace,monospace">{d.id}</text>
          {d.kind === "conv" && <path d={`M 40 ${H / 2 - 4} h ${W - 80}`} stroke={M.txtDim} strokeWidth="1.4" strokeDasharray="4 3" markerEnd="" />}
        </g>
      );
      case "motor": return <MotorFace d={d} on={animate} />;
      case "encf": return (
        <g>
          <circle cx={W / 2} cy={(H - 26) / 2} r={(H - 46) / 2} fill="#B7BCC2" stroke="#7A8086" strokeWidth="1" />
          <circle cx={W / 2} cy={(H - 26) / 2} r="6" fill="#54585C" />
          <rect x={W / 2 - 2.5} y={(H - 26) / 2 - (H - 46) / 2 - 8} width="5" height="10" rx="2" fill="#8A9096" />
          <line x1={W / 2} y1={(H - 26) / 2 + (H - 46) / 2} x2={W / 2} y2={H - 22} stroke="#3A3F45" strokeWidth="2.4" />
        </g>
      );
      case "valve": return (
        <g>
          <rect x="8" y={H - 52} width={W - 16} height="22" rx="3" fill="#B7BCC2" stroke="#7A8086" strokeWidth="1" />
          <rect x={W / 2 - 16} y="6" width="32" height={H - 60} rx="3" fill="#3A3F45" stroke="#1E2126" strokeWidth="1" />
          <text x={W / 2} y={H / 2 - 18} fill="#C9CDD2" fontSize="5.2" textAnchor="middle" fontFamily="system-ui">24VDC</text>
          {sim && <circle cx={W / 2} cy="16" r="3.2" fill={lit.coil ? "#FFD60A" : "#4A4F55"} style={lit.coil ? glow("#FFD60A") : null} />}
        </g>
      );
      case "stack": {
        const items = [...(d.lights || [])];
        const colors = { R: "#D0342C", Y: "#E8C400", G: "#25A37A", B: "#2E6DB4", W: "#E8EAEC", BZ: "#54585C" };
        const nRows = Math.ceil((items.length + (d.buzzer ? 1 : 0) + 1) / 4);
        const boxTop = H - 14 - nRows * 14 - 6;
        return (
          <g>
            {/* junction box holding the terminals */}
            <rect x="0" y={boxTop} width={W} height={H - boxTop} rx="3" fill="#3A3F45" stroke="#1E2126" strokeWidth="0.9" />
            <rect x={W / 2 - 6} y={boxTop - 12} width="12" height="12" fill="#54585C" />
            {items.map((lb, i) => (
              <rect key={i} x={W / 2 - 13} y={boxTop - 32 - i * 20} width="26" height="19" rx="2"
                fill={colors[lb] || "#888"} stroke="rgba(0,0,0,0.3)" strokeWidth="0.7"
                opacity={!sim ? 0.9 : lit[lb] ? 1 : 0.26} style={sim && lit[lb] ? glow(colors[lb] || "#fff") : null} />
            ))}
            {d.buzzer && <rect x={W / 2 - 13} y={boxTop - 32 - items.length * 20 + 8} width="26" height="11" rx="4" fill="#54585C" />}
            {d.buzzer && sim && lit.BZ && (
              <path d={`M ${W / 2 + 16} ${boxTop - 30 - items.length * 20 + 8} q 5 5 0 10 M ${W / 2 + 20} ${boxTop - 33 - items.length * 20 + 8} q 8 8 0 16`} fill="none" stroke="#54585C" strokeWidth="1.2">
                <animate attributeName="opacity" values="1;0.2;1" dur="0.4s" repeatCount="indefinite" />
              </path>
            )}
            <rect x={W / 2 - 9} y={boxTop - 38 - (items.length + (d.buzzer ? 1 : 0)) * 20 + (d.buzzer ? 8 : 0)} width="18" height="6" rx="3" fill="#3A3F45" />
          </g>
        );
      }
      case "btn": case "estop": {
        // pressed: the cap sinks (smaller, darker rim); an illuminated cap lights
        // only when its lamp terminals see 24 V
        const pressed = !!sim?.act;
        const lampOn = !!lit.lamp;
        const capR = W * (pressed ? 0.245 : 0.28);
        const cap = d.kind === "estop" ? "#C4262E" : d.illum ? (!sim ? "#E8C400" : lampOn ? "#FFE14D" : "#8C7A2A") : "#3A3F45";
        return (
          <g>
            <rect x="0" y="0" width={W} height={W * 0.85} rx="6" fill={d.kind === "estop" ? "#E8C400" : "#DADDE0"} stroke={M.hEdge} strokeWidth="0.9" />
            {sim && <circle cx={W / 2} cy={W * 0.42} r={W * 0.3} fill="rgba(0,0,0,0.22)" />}
            <circle cx={W / 2} cy={W * 0.42} r={capR} fill={cap} stroke={pressed ? "rgba(0,0,0,0.6)" : "rgba(0,0,0,0.35)"} strokeWidth={pressed ? 1.8 : 1}
              style={sim && lampOn ? glow("#FFD60A") : null} />
            {d.sel && <rect x={W / 2 - 2} y={W * 0.42 - 12} width="4" height="24" rx="2" fill="#DADDE0" transform={`rotate(${pressed ? -35 : 35} ${W / 2} ${W * 0.42})`} />}
            {d.kind === "estop" && <circle cx={W / 2} cy={W * 0.42} r={W * (pressed ? 0.12 : 0.15)} fill="#A31C24" />}
            {d.kind === "estop" && sim && pressed && (
              <text x={W / 2} y={W * 0.8} fill="#7A1618" fontSize="5" fontWeight="800" textAnchor="middle" fontFamily="system-ui">PRESSED</text>
            )}
          </g>
        );
      }
      case "relay": return (
        <g>
          <rect x="4" y="0" width={W - 8} height={H - 22} rx="3" fill="#E9EAEC" stroke={M.hEdge} strokeWidth="0.9" />
          <rect x="10" y="8" width={W - 20} height="14" rx="1.5" fill="#C9CDD2" />
          <text x={W / 2} y={40} fill={M.txt} fontSize="5.4" textAnchor="middle" fontFamily="system-ui">24VDC · 1CO</text>
          {sim && <rect x={W / 2 - 3.5} y="12" width="7" height="5" rx="1" fill={sim.coil ? "#FFD60A" : M.ledOff} style={sim.coil ? glow("#FFD60A") : null} />}
          {/* socket base the pins sit in */}
          <rect x="0" y={H - 22} width={W} height="22" rx="2.5" fill="#C4C9CE" stroke={M.hEdge} strokeWidth="0.8" />
        </g>
      );
      case "contactor": return (
        <g>
          {/* lug strips top and bottom, coil terminals on the left face */}
          <rect x="20" y="2" width={W - 24} height="18" rx="2" fill="#54585C" />
          <rect x="20" y={H - 22} width={W - 24} height="20" rx="2" fill="#54585C" />
          <rect x="4" y="18" width={W - 8} height={H - 40} rx="3" fill="#3A3F45" stroke="#1E2126" strokeWidth="0.9" />
          <text x={W / 2 + 4} y={H / 2} fill="#C9CDD2" fontSize="5.6" textAnchor="middle" fontFamily="system-ui">3P · 24VDC</text>
          {sim && (
            <g>
              <rect x={W / 2 - 4} y={H / 2 + 6} width="16" height="10" rx="1.5" fill={sim.coil ? "#25A37A" : "#2A2E33"} stroke="#1E2126" strokeWidth="0.6" />
              <text x={W / 2 + 4} y={H / 2 + 13.6} fill="#fff" fontSize="6" fontWeight="800" textAnchor="middle" fontFamily="system-ui">{sim.coil ? "I" : "O"}</text>
            </g>
          )}
        </g>
      );
      case "sensor": case "iol": case "loop2": return (
        <g>
          <rect x={W / 2 - 8} y="8" width="16" height={H - 44} rx="4" fill="#B7BCC2" stroke="#7A8086" strokeWidth="0.9" />
          {Array.from({ length: 5 }).map((_, i) => (
            <line key={i} x1={W / 2 - 8} y1={16 + i * 7} x2={W / 2 + 8} y2={16 + i * 7} stroke="#8A9096" strokeWidth="0.7" />
          ))}
          <circle cx={W / 2} cy="12" r="5" fill={!sim || d.kind !== "sensor" ? (d.kind === "iol" ? "#25A37A" : "#E8781E") : sim.out ? "#FFD60A" : sim.powered ? "#25A37A" : "#5A5F64"}
            style={sim && sim.out ? glow("#FFD60A") : null} />
          {sim && d.kind === "sensor" && sim.act && (
            <path d={`M ${W / 2 + 9} 4 l 6 -2 M ${W / 2 + 9} 12 h 7 M ${W / 2 + 9} 20 l 6 2`} stroke="#E8781E" strokeWidth="1.4" strokeLinecap="round" />
          )}
          {/* cable stub down to the wiring terminals */}
          <line x1={W / 2} y1={H - 36} x2={W / 2} y2={H - 20} stroke="#3A3F45" strokeWidth="2.4" />
        </g>
      );
      case "limit": return (
        <g>
          <rect x="6" y="24" width={W - 12} height={H - 44} rx="3" fill="#E9EAEC" stroke={M.hEdge} strokeWidth="0.9" />
          <line x1={W / 2} y1="24" x2={sim?.act ? W - 4 : W - 8} y2={sim?.act ? 16 : 6} stroke="#54585C" strokeWidth="3" strokeLinecap="round" />
          <circle cx={sim?.act ? W - 4 : W - 8} cy={sim?.act ? 16 : 6} r="5" fill="#B7BCC2" stroke="#54585C" strokeWidth="1" />
        </g>
      );
      case "curtain": return (
        <g>
          <rect x={W / 2 - 13} y="0" width="26" height={H - 40} rx="3" fill="#E8C400" stroke="#A38A00" strokeWidth="1" />
          <rect x={W / 2 - 4} y="8" width="8" height={H - 58} rx="2" fill="#7A1618" />
          {Array.from({ length: 8 }).map((_, i) => (
            <circle key={i} cx={W / 2} cy={16 + i * (H - 76) / 7} r="1.6"
              fill={!sim ? "#E85055" : !sim.powered ? "#5A1012" : sim.act ? "#FF3B30" : "#3DD16B"} />
          ))}
          {/* M12 pigtail down to the wiring terminals */}
          <line x1={W / 2} y1={H - 40} x2={W / 2} y2={H - 20} stroke="#3A3F45" strokeWidth="2.4" />
        </g>
      );
      case "iolhub": return (
        <g>
          <rect x="0" y="0" width={W} height={H} rx="4" fill="#3A3F45" stroke="#1E2126" strokeWidth="0.9" />
          {Array.from({ length: 4 }).map((_, i) => (
            <circle key={i} cx={18 + i * 28} cy="22" r="8" fill="#AEB0B2" stroke="#54585C" strokeWidth="1" />
          ))}
          <text x={W - 8} y="12" fill="#C9CDD2" fontSize="5" textAnchor="end" fontFamily="system-ui">IO-Link</text>
        </g>
      );
      case "busbar": {
        const barFill = d.pol === "24V" ? "#B4622D" : d.pol === "0V" ? "#5C7FB8" : "#3F9A4D";
        return (
          <g>
            <rect x="0" y={H / 2 - 7} width={W} height="14" rx="2" fill={barFill} stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" />
            {Array.from({ length: d.ch || 8 }).map((_, i) => (
              <circle key={i} cx={40 + i * 21} cy={H / 2} r="2.4" fill="rgba(0,0,0,0.35)" />
            ))}
            <text x={W - 4} y={H / 2 - 10} fill={M.txtDim} fontSize="5" textAnchor="end" fontFamily="system-ui">{d.pol}</text>
          </g>
        );
      }
      case "wago": return (
        <g>
          <rect x="0" y="4" width={W} height={H - 8} rx="3" fill="#D8DBDE" stroke={M.hEdge} strokeWidth="0.9" />
          {Array.from({ length: 8 }).map((_, i) => (
            <g key={i}>
              <rect x={12 + i * 17} y="8" width="9" height="7" rx="1" fill="#E8781E" />
              <rect x={12 + i * 17} y={H - 19} width="9" height="7" rx="1" fill="#2E6DB4" />
            </g>
          ))}
        </g>
      );
      case "epbox": if (isEpSpec(d)) return <EpBoxFace d={d} sim={sim} running={animate} />; return (
        <g>
          <rect x="0" y="0" width={W} height={H} rx="6" fill="#2B2F33" stroke="#15181B" strokeWidth="1" />
          <rect x="0" y="0" width={W} height="12" rx="6" fill={brandColor} opacity="0.9" />
          <rect x="6" y="34" width={W - 12} height={H - 44} rx="3" fill="#23262A" stroke="#3A3F45" strokeWidth="0.7" />
          {geom.pts.filter((p) => !p.port).map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="6.5" fill="#9BA0A6" stroke="#54585C" strokeWidth="1.1" />
          ))}
          {sim?.ch && geom.pts.filter((p) => !p.port && p.label !== "⏚").map((p, i) => (
            <rect key={`l${i}`} x={p.x + (p.x < W / 2 ? 9 : -14)} y={p.y - 2} width="5" height="4" rx="1"
              fill={sim.ch[i + 1] ? "#FFD60A" : "#3A3F45"} style={sim.ch[i + 1] ? glow("#FFD60A") : null} />
          ))}
          <text x={W / 2} y={H - 3} fill="#C9CDD2" fontSize="5" textAnchor="middle" fontFamily="ui-monospace,monospace">IP67</text>
        </g>
      );
      case "supplybox": return (
        <g>
          <rect x="0" y="0" width={W} height={H} rx="4" fill="url(#psbody)" stroke={M.hEdge} strokeWidth="0.9" />
          <rect x={W - 30} y="26" width="22" height="11" rx="2" fill={M.winFrame} stroke={M.winEdge} strokeWidth="0.6" />
          <rect x={W - 27} y="29" width="6" height="4" rx="1" fill={!sim || sim.ok ? M.ledOn : sim.overload ? "#FF3B30" : M.ledOff}>
            {sim?.overload && <animate attributeName="opacity" values="1;0" dur="0.5s" calcMode="discrete" repeatCount="indefinite" />}
          </rect>
          {Array.from({ length: 10 }).map((_, i) => (
            <rect key={i} x={W * 0.16} y={48 + i * 8} width={W * 0.68} height="2.6" rx="1.3" fill="rgba(0,0,0,0.14)" />
          ))}
          <text x="8" y={H - 34} fill={M.txt} fontSize="5.4" fontWeight="700" fontFamily="ui-monospace,monospace">{d.psuV || 24}V</text>
        </g>
      );
      case "fusebox": return (
        <g>
          <rect x="0" y="0" width={W} height={H} rx="4" fill="#E9EAEC" stroke={M.hEdge} strokeWidth="0.9" />
          {Array.from({ length: d.ch || 4 }).map((_, i) => (
            <rect key={i} x={12 + i * ((W - 24) / (d.ch || 4))} y="26" width="8" height="8" rx="1.5" fill={!sim || sim.ok ? M.ledOn : M.ledOff} />
          ))}
          <text x={W / 2} y={H / 2 + 8} fill={M.txt} fontSize="5.4" textAnchor="middle" fontFamily="system-ui">24VDC</text>
        </g>
      );
      case "breaker": return (
        <g>
          <rect x={W * 0.15} y="0" width={W * 0.7} height={H} rx="2.5" fill="#E9EAEC" stroke={M.hEdge} strokeWidth="0.9" />
          <rect x={W / 2 - 5} y={H / 2 - 12} width="10" height="20" rx="2" fill="#3A3F45" />
          <rect x={W / 2 - 3} y={sim?.act ? H / 2 + 0 : H / 2 - 8} width="6" height="7" rx="1" fill={sim?.act ? "#25A37A" : "#D0342C"} />
        </g>
      );
      case "disconnect": return (
        <g>
          <rect x="2" y="2" width={W - 4} height={H - 4} rx="4" fill="#E8C400" stroke="#A38A00" strokeWidth="1" />
          <circle cx={W / 2} cy={H / 2} r={Math.min(W, H) * 0.26} fill="#C4262E" stroke="#7A1618" strokeWidth="1.5" />
          <rect x={W / 2 - 2.5} y={H / 2 - 14} width="5" height="28" rx="2.5" fill="#3A3F45" transform={`rotate(${sim?.act ? -55 : 35} ${W / 2} ${H / 2})`} />
          <text x={W / 2} y={H - 6} fill="#3A3F45" fontSize="5" fontWeight="700" textAnchor="middle" fontFamily="system-ui">O–I</text>
        </g>
      );
      case "valvebank": return (
        <g>
          <rect x="0" y="18" width={W} height={H - 40} rx="3" fill="#8A9096" stroke="#54585C" strokeWidth="1" />
          {Array.from({ length: d.ch || 5 }).map((_, i) => (
            <rect key={i} x={8 + i * ((W - 16) / (d.ch || 5))} y="10" width={((W - 16) / (d.ch || 5)) - 4} height={H - 44} rx="2" fill="#3A3F45" stroke="#1E2126" strokeWidth="0.7" />
          ))}
          {sim && Array.from({ length: d.ch || 5 }).map((_, i) => {
            const onV = d.netport ? !!sim.ch?.[i + 1] : !!lit[`V${i + 1}`];
            return <rect key={`v${i}`} x={8 + i * ((W - 16) / (d.ch || 5)) + 2} y="14" width="6" height="4" rx="1"
              fill={onV ? "#FFD60A" : "#54585C"} style={onV ? glow("#FFD60A") : null} />;
          })}
          <text x="6" y={H - 26} fill="#C9CDD2" fontSize="5" fontFamily="system-ui">manifold</text>
        </g>
      );
      case "scanner": return (
        <g>
          <rect x={W / 2 - 22} y={H - 34} width="44" height="24" rx="3" fill="#3A3F45" stroke="#1E2126" strokeWidth="1" />
          <ellipse cx={W / 2} cy={H - 44} rx="26" ry="20" fill="#1E2126" stroke="#E8C400" strokeWidth="2" />
          <path d={`M ${W / 2 - 20} ${H - 44} A 20 16 0 0 1 ${W / 2 + 20} ${H - 44}`} fill="none" stroke="#454A50" strokeWidth="3" />
          <circle cx={W / 2} cy={H - 46} r="4" fill="#E85055" />
        </g>
      );
      case "linaxis": return (
        <g>
          <rect x="30" y={H / 2 - 8} width={W - 34} height="16" rx="3" fill="#B7BCC2" stroke="#7A8086" strokeWidth="1" />
          <rect x="2" y={H / 2 - 16} width="30" height="32" rx="3" fill="#54585C" stroke="#2A2E33" strokeWidth="1" />
          {/* the carriage runs the stroke, easing in and out at both ends */}
          <g>
            <rect x="38" y={H / 2 - 12} width="26" height="24" rx="2" fill="#3A3F45" stroke="#1E2126" strokeWidth="0.8" />
            {[[42, -8], [56, -8], [42, 5], [56, 5]].map(([x, y]) => <circle key={`${x}${y}`} cx={x + 2} cy={H / 2 + y + 1.5} r="1.6" fill="#8A9096" />)}
            {animate && <animateTransform attributeName="transform" type="translate" values={`0 0; ${W - 76} 0; ${W - 76} 0; 0 0; 0 0`} dur="4s"
              keyTimes="0; 0.42; 0.5; 0.92; 1" calcMode="spline" keySplines="0.45 0 0.55 1; 0 0 1 1; 0.45 0 0.55 1; 0 0 1 1" repeatCount="indefinite" />}
          </g>
        </g>
      );
      case "fan": return (
        <g>
          <rect x="0" y="0" width={W} height={H} rx="4" fill="#3A3F45" stroke="#1E2126" strokeWidth="1" />
          <circle cx={W / 2} cy={H / 2} r={Math.min(W, H) * 0.36} fill="none" stroke="#8A9096" strokeWidth="2" />
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <path key={a} d={`M ${W / 2} ${H / 2} l ${12 * Math.cos(a * Math.PI / 180)} ${12 * Math.sin(a * Math.PI / 180)}`} stroke="#8A9096" strokeWidth="2.5" strokeLinecap="round" />
          ))}
        </g>
      );
      case "cyl": return (
        <g>
          <rect x="20" y={H / 2 - 12} width={W - 40} height="24" rx="6" fill="#B7BCC2" stroke="#7A8086" strokeWidth="1" />
          <rect x={W - 20} y={H / 2 - 3} width="18" height="6" rx="3" fill="#8A9096" />
          <rect x="6" y={H / 2 - 8} width="16" height="16" rx="2" fill="#54585C" />
        </g>
      );
      case "echain": return (
        <g>
          {Array.from({ length: 7 }).map((_, i) => (
            <rect key={i} x={6 + i * ((W - 12) / 7)} y={H / 2 - 12} width={((W - 12) / 7) - 3} height="24" rx="3" fill="#3A3F45" stroke="#1E2126" strokeWidth="0.8" />
          ))}
        </g>
      );
      case "spool": return (
        <g>
          <circle cx={W / 2} cy={H / 2} r={Math.min(W, H) * 0.42} fill="#3A3F45" stroke="#1E2126" strokeWidth="1.5" />
          <circle cx={W / 2} cy={H / 2} r={Math.min(W, H) * 0.28} fill="none" stroke="#54585C" strokeWidth="3" />
          <circle cx={W / 2} cy={H / 2} r="4" fill="#8A9096" />
        </g>
      );
      case "box": return (
        <g>
          <rect x="2" y="0" width={W - 4} height={H} rx="3" fill={d.safety ? "url(#ybody)" : "#E9EAEC"} stroke={M.hEdge} strokeWidth="0.9" />
          <rect x="8" y="8" width={W - 16} height="12" rx="1.5" fill={M.win} />
          <rect x="11" y="11" width="5" height="3" rx="0.6" fill={M.ledOn} />
          <text x={W / 2} y={H / 2 + 12} fill={M.txt} fontSize="5.2" textAnchor="middle" fontFamily="system-ui">{d.safety ? "SAFETY" : "MODULE"}</text>
        </g>
      );
      case "source": return (
        <g>
          <rect x="2" y="0" width={W - 4} height={H - 16} rx="4" fill={d.st === "dc" ? "#1F3A5F" : "#8A4A16"} stroke="#12202F" strokeWidth="1" />
          <rect x="6" y="5" width={W - 12} height="2.6" rx="1.3" fill={d.st === "dc" ? "#5B8FD0" : "#E8A05A"} />
          <text x={W / 2} y={H * 0.4} fill="#fff" fontSize="11" fontWeight="800" textAnchor="middle" fontFamily="system-ui">{d.volt || ""}</text>
          <text x={W / 2} y={H * 0.4 + 13} fill="#CBD6E2" fontSize="6.4" textAnchor="middle" fontFamily="system-ui">{d.st === "3ph" ? "3-PHASE AC" : d.st === "1ph" ? "1-PHASE AC" : "DC SUPPLY"}</text>
          <rect x="0" y={H - 16} width={W} height="16" rx="2.5" fill="#C4C9CE" stroke={M.hEdge} strokeWidth="0.8" />
        </g>
      );
      default: return (
        <g>
          <rect x="0" y="0" width={W} height={H} rx="5" fill="none" stroke={M.txtDim} strokeWidth="1" strokeDasharray="5 4" />
          <text x={W / 2} y={H / 2 - 2} fill={M.txt} fontSize="6.5" fontWeight="700" textAnchor="middle" fontFamily="system-ui">{d.name}</text>
          <text x={W / 2} y={H / 2 + 9} fill={M.txtDim} fontSize="5" textAnchor="middle" fontFamily="system-ui">accessory · BOM item</text>
        </g>
      );
    }
  })();

  return (
    <g transform={`translate(${t.x}, ${t.y})`} data-uid={uid}
      onClick={(e) => { if (!wireMode) { e.stopPropagation(); onSelect(); } }}
      onPointerDown={(e) => { if (!wireMode && onDragStart) onDragStart(e); }}
      style={{ cursor: wireMode ? "crosshair" : actuator ? "pointer" : sim ? "default" : "grab" }}
      filter={selected ? "drop-shadow(0 8px 12px rgba(0,0,0,0.28))" : "drop-shadow(0 2px 4px rgba(0,0,0,0.14))"}>
      {selected && <rect x="-6" y="-6" width={W + 12} height={H + 12} rx="7" fill="none" stroke={C.ink} strokeWidth="1.4" strokeDasharray="5 4" />}
      {face}
      {/* manufacturer wordmark badge on the right side (brand color); the
          to-scale EtherCAT Box faces print it themselves */}
      {!isEpSpec(d) && !isAm(d) && !isAx(d) && !isGear(d) && <g transform={`translate(${W + 5}, ${H})`}>
        <text x="0" y="0" fill={brandColor} fontSize="7" fontWeight="800" fontFamily="system-ui"
          transform="rotate(-90)" style={{ letterSpacing: "0.4px" }}>{brand.name}</text>
      </g>}
      {/* backing plates: ground each row of terminals/ports on the housing */}
      {!["wago", "busbar", "switch8", "epbox", "supplybox", "fusebox", "breaker", "disconnect", "valvebank", "scanner", "linaxis", "fan", "cyl", "echain", "spool", "box"].includes(d.kind) && (() => {
        const rows = [];
        geom.pts.filter((p) => !p.face).sort((a, b) => a.y - b.y).forEach((p) => {
          const row = rows.find((r) => Math.abs(r.y - p.y) <= 10 && r.port === !!p.port);
          if (row) { row.pts.push(p); row.y = (row.y + p.y) / 2; }
          else rows.push({ y: p.y, port: !!p.port, pts: [p] });
        });
        return rows.map((r, i) => {
          const xs = r.pts.map((p) => p.x);
          const minX = Math.min(...xs), maxX = Math.max(...xs);
          return r.port ? (
            <rect key={i} x={minX - 12} y={r.y - 11} width={maxX - minX + 24} height="28" rx="3"
              fill="#2E3338" stroke="#1E2126" strokeWidth="0.8" />
          ) : (
            <rect key={i} x={minX - 9} y={r.y - 12} width={maxX - minX + 18} height="20" rx="2.5"
              fill="#DFE2E5" stroke="rgba(0,0,0,0.22)" strokeWidth="0.7" />
          );
        });
      })()}
      <text x={W / 2} y={H + 13} fill={M.txtDim} fontSize="6" textAnchor="middle" fontFamily="ui-monospace,monospace">{isGear(d) ? resolveId(d, inst) : d.id}</text>
      {geom.pts.map((p, i) => {
        const isPending = pending && pending.uid === uid && pending.pt === i;
        return (
          <g key={i} data-pt={i} data-label={p.label}
            onPointerDown={(e) => { if (onPointDown(uid, i, e)) e.stopPropagation(); }}
            onPointerUp={(e) => { if (onPointUp(uid, i)) e.stopPropagation(); }}
            onMouseEnter={() => onHover(uid, i)} onMouseLeave={onLeave}
            style={{ cursor: wireMode ? "crosshair" : "grab" }}>
            {p.face ? (
              <g>
                {p.hit.half
                  ? <path className="faceHit" d={faceHitPath(p.hit)} fill="transparent"><title>{pointRole(d, p)}</title></path>
                  : <circle className="faceHit" cx={p.hit.c[0]} cy={p.hit.c[1]} r={p.hit.r} fill="transparent"><title>{pointRole(d, p)}</title></circle>}
                {isPending && <circle cx={p.hit.half ? p.x : p.hit.c[0]} cy={p.hit.half ? p.y : p.hit.c[1]} r={p.hit.half ? 4 : p.hit.r + 2}
                  fill="none" stroke="#D71920" strokeWidth="1.4" strokeDasharray="3 2" />}
              </g>
            ) : p.port ? (
              <g>
                <PortGlyph x={p.x} y={p.y} kind={p.port} label={p.label} />
                {isPending && <rect x={p.x - 12} y={p.y - 10} width="24" height="20" rx="3" fill="none" stroke="#D71920" strokeWidth="1.3" strokeDasharray="3 2" />}
              </g>
            ) : (
              <g>
                {/* role-colored halo makes the terminal purpose clear */}
                <circle cx={p.x} cy={p.y} r="5.6" fill="#fff" stroke={ROLE_COLOR[p.role] || "#8A9096"} strokeWidth="1.6" />
                <circle cx={p.x} cy={p.y} r="2.4" fill="#17181A" />
                <text x={p.x} y={p.y - 8} fill={M.txt} fontSize="5" fontWeight="600" textAnchor="middle" fontFamily="system-ui"
                  style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 2.4 }}>{p.label}</text>
                {isPending && <circle cx={p.x} cy={p.y} r="8.5" fill="none" stroke="#D71920" strokeWidth="1.4" strokeDasharray="3 2" />}
              </g>
            )}
            {!p.face && <rect x={p.x - 11} y={p.y - 11} width="22" height="22" fill="transparent">
              <title>{pointRole(d, p)}</title>
            </rect>}
          </g>
        );
      })}
    </g>
  );
}

function IoStat({ label, v, c }) {
  return (<div style={S.ioStat}><span style={{ ...S.ioDot, background: c }} /><span style={S.ioVal}>{v}</span><span style={S.ioLbl}>{label}</span></div>);
}

/* ================= styles ================= */
const S = {
  root: { fontFamily: "-apple-system,system-ui,'Segoe UI',Roboto,sans-serif", color: C.ink, background: C.bg, height: "100%", display: "flex", flexDirection: "column", minHeight: 560 },
  header: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 20px", borderBottom: `1px solid ${C.line}`, background: C.panel },
  brandBlock: { display: "flex", flexDirection: "column", lineHeight: 1.15 },
  brandMark: { fontWeight: 800, letterSpacing: "0.14em", color: C.brand, fontSize: 15 },
  brandVer: { fontSize: 10.5, fontWeight: 700, color: C.muted, marginLeft: 6, letterSpacing: "0.04em" },
  brandSub: { fontSize: 12, color: C.muted },
  headerActions: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", justifyContent: "flex-end", rowGap: 8 },
  btnGhost: { border: `1px solid ${C.line}`, background: C.panel, color: C.ink, padding: "7px 12px", borderRadius: 8, fontSize: 12.5, cursor: "pointer", fontWeight: 500 },
  btnOn: { background: C.ink, color: "#fff", border: `1px solid ${C.ink}` },
  btnSim: { background: "#1F7A4D", color: "#fff", border: "1px solid #1F7A4D", fontWeight: 700 },
  projName: { border: `1px solid ${C.line}`, background: C.panel, color: C.ink, padding: "7px 10px", borderRadius: 8, fontSize: 12.5, fontWeight: 600, width: 168, outline: "none" },
  toast: { position: "fixed", top: 68, left: "50%", transform: "translateX(-50%)", background: C.ink, padding: "9px 16px", borderRadius: 9, fontSize: 12.5, fontWeight: 600, zIndex: 80, boxShadow: "0 10px 28px rgba(0,0,0,0.28)", maxWidth: "70vw" },
  wireBar: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", padding: "8px 20px", background: "#FAFBFC", borderBottom: `1px solid ${C.line}` },
  wireChip: { display: "flex", alignItems: "center", gap: 6, padding: "5px 9px", borderRadius: 7, background: C.panel, border: "none", cursor: "pointer" },
  layout: { display: "grid", gridTemplateColumns: "244px 1fr 300px", flex: 1, minHeight: 0 },
  palette: { borderRight: `1px solid ${C.line}`, padding: 14, overflowY: "auto", background: C.panel },
  railPick: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10, paddingBottom: 10, borderBottom: `1px solid ${C.line}` },
  railSelect: { border: `1px solid ${C.line}`, borderRadius: 7, padding: "5px 8px", fontSize: 12, background: C.panel, color: C.ink },
  groupHead: { display: "flex", alignItems: "center", gap: 8, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: C.muted, margin: "2px 0 8px" },
  groupBtn: { display: "flex", alignItems: "center", gap: 8, width: "100%", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: C.ink, background: C.bg, border: `1px solid ${C.line}`, borderRadius: 7, padding: "7px 9px", margin: "0 0 6px", cursor: "pointer" },
  catBtn: { display: "flex", alignItems: "center", gap: 7, width: "100%", fontSize: 10.5, fontWeight: 600, color: C.muted, background: C.panel, border: `1px solid ${C.line}`, borderRadius: 6, padding: "5px 8px", margin: "0 0 5px", cursor: "pointer" },
  catDot: { width: 6, height: 6, borderRadius: 2, flex: "0 0 auto" },
  groupDot: { width: 8, height: 8, borderRadius: 2 },
  palItem: { display: "grid", gridTemplateColumns: "6px auto 1fr auto", alignItems: "center", gap: 8, width: "100%", textAlign: "left", background: C.panel, border: `1px solid ${C.line}`, borderRadius: 8, padding: "7px 10px", marginBottom: 5, cursor: "pointer" },
  palStripe: { width: 6, height: 24, borderRadius: 3 },
  palId: { fontFamily: "ui-monospace,Menlo,Consolas,monospace", fontSize: 12, fontWeight: 700 },
  palName: { fontSize: 10.5, color: C.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  palPlus: { color: C.muted, fontSize: 16 },
  stage: { overflow: "auto", padding: 10, background: C.bg },
  side: { borderLeft: `1px solid ${C.line}`, padding: 14, overflowY: "auto", background: C.bg, display: "flex", flexDirection: "column", gap: 12 },
  card: { background: C.panel, border: `1px solid ${C.line}`, borderRadius: 10, padding: 14 },
  cardHead: { fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: C.muted, marginBottom: 12, display: "flex", alignItems: "center", justifyContent: "space-between" },
  ioGrid: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8, marginBottom: 14 },
  ioStat: { background: C.bg, borderRadius: 8, padding: "8px 4px", textAlign: "center", position: "relative" },
  ioDot: { position: "absolute", top: 6, left: 6, width: 6, height: 6, borderRadius: 2 },
  ioVal: { display: "block", fontSize: 19, fontWeight: 800, fontVariantNumeric: "tabular-nums" },
  ioLbl: { display: "block", fontSize: 10, color: C.muted, fontWeight: 600 },
  meterTop: { display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 600, marginBottom: 5 },
  meterTrack: { height: 8, borderRadius: 4, background: C.bg, overflow: "hidden" },
  meterFill: { height: "100%", borderRadius: 4, transition: "width .2s ease" },
  factRow: { display: "flex", justifyContent: "space-between", fontSize: 12.5, padding: "5px 0", borderTop: `1px solid ${C.line}`, color: C.muted },
  inspHead: { display: "flex", alignItems: "center", gap: 10, marginBottom: 8 },
  inspTag: { width: 10, height: 34, borderRadius: 3 },
  inspId: { fontFamily: "ui-monospace,Menlo,Consolas,monospace", fontWeight: 700, fontSize: 15 },
  inspName: { fontSize: 12, color: C.muted },
  inspDesc: { fontSize: 12.5, marginBottom: 8 },
  etgNote: { fontSize: 11.5, lineHeight: 1.45, color: "#7A5B12", background: "#FFF8E6", border: "1px solid #F0DFAE", borderRadius: 7, padding: "7px 9px", marginBottom: 8 },
  inspMeta: { display: "flex", justifyContent: "space-between", fontSize: 11.5, color: C.muted, borderTop: `1px solid ${C.line}`, borderBottom: `1px solid ${C.line}`, padding: "7px 0" },
  inspBtns: { display: "flex", gap: 6, marginTop: 12 },
  btnMini: { flex: 1, border: `1px solid ${C.line}`, background: C.panel, borderRadius: 7, padding: "7px 4px", fontSize: 11.5, cursor: "pointer", fontWeight: 600, color: C.ink },
  wireInput: { border: `1px solid ${C.line}`, borderRadius: 6, padding: "6px 8px", fontSize: 12.5, outline: "none" },
  wireRowBtn: { display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", borderRadius: 7, background: C.panel, border: "none", cursor: "pointer", textAlign: "left" },
  copyBtn: { border: `1px solid ${C.line}`, background: C.panel, borderRadius: 6, padding: "3px 10px", fontSize: 11, cursor: "pointer", fontWeight: 600, color: C.ink, textTransform: "none", letterSpacing: 0 },
  bomBox: { width: "100%", boxSizing: "border-box", minHeight: 92, border: `1px solid ${C.line}`, borderRadius: 8, padding: 10, fontFamily: "ui-monospace,Menlo,Consolas,monospace", fontSize: 11.5, resize: "vertical", background: C.bg },
  modalWrap: { position: "fixed", inset: 0, background: "rgba(20,24,28,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60 },
  modal: { background: C.panel, borderRadius: 12, padding: 18, maxHeight: "90vh", maxWidth: "90vw", overflow: "auto", boxShadow: "0 18px 50px rgba(0,0,0,0.3)" },
  tCell: { borderBottom: `1px solid ${C.line}`, padding: "4px 8px 4px 0", verticalAlign: "top" },
};

const CSS = `
  .scroll::-webkit-scrollbar{width:9px;height:9px}
  .scroll::-webkit-scrollbar-thumb{background:#C4C9CE;border-radius:6px}
  .scroll::-webkit-scrollbar-track{background:transparent}
  .palItem:hover{border-color:#B7BEC6;box-shadow:0 1px 3px rgba(0,0,0,.06)}
${CATALOGUE_CSS}
  .wireInput:focus{border-color:#8A929B;box-shadow:0 0 0 2px rgba(28,33,38,.08)}
  .ptHit:hover{stroke:#1C2126;stroke-width:1.4}
  .faceHit:hover{fill:rgba(255,200,40,.32);stroke:#D9A000;stroke-width:1}
  button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid #1C2126;outline-offset:1px}
`;
