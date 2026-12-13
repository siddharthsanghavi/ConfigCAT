import { epLayout, isEpSpec } from "./epbox.js";
/* Device geometry, no React: housing size, where each connection point
 * sits on a face (pointGeom for rail devices, freeGeom for free-placed
 * ones) and the layout constants the faces in App.jsx draw against.
 * The faces must mirror these coordinates. */

export const PX_PER_MM = 4.4;
// rail-device housing height. 336 px plus the 12 mm EL face's latch hooks
// (8 px above and below) is about the real terminal's 12 × 100 mm outline.
export const TH = 336;
// 12 mm EL face (M7, EL1002 pilot): four clamp rows, each a colour tab, a
// release button and a round wire entry `entry` px below the row top.
export const EL12 = { gTop: 68, gh: 62.5, entry: 42 };
// HD 16-point face (M7, EL1859 pilot): eight push-in rows, a gap for the
// brand print after row 3 and one for the 0 V power contact after row 5.
export const HD16 = { rows: [120, 144.5, 169, 206, 230.5, 268, 292.5, 317] };
// ED push-in face (M7, ED1008 / ED1859 pilots): four raised clamp blocks.
// 8-point: tab, push button, square entry per clamp; 16-point: 2 × 2 per block.
export const ED = { g: [78, 140, 202, 264] };
export const edPointY = (d, p) => {
  if (!d.hd) return ED.g[p % 4] + 41.5;
  const i = p % 8;
  return ED.g[i >> 1] + (i & 1) * 27 + 18;
};
export const RAIL_PAD_X = 26;
export const RAIL_GAP = 130;
export const RAIL_TOP = 44; // room for ID badges
export const RAIL_Y = Math.round(TH * 0.74); // DIN rail stripe, from the housing top

export const FEED_GROUPS = [
  { labels: ["24V", "0V"], colors: ["red", "blue"] },
  { labels: ["+", "+"],    colors: ["red", "red"] },
  { labels: ["−", "−"],    colors: ["blue", "blue"] },
  { labels: ["⏚", "⏚"],   colors: ["kh", "kh"] },
];
// EL9 potential feeds (Infosys pinouts, checked against the product finder
// pictures): clamps 1 / 5 are "not used", 2 / 6 feed the + (or L) power
// contact, 3 / 7 the − (or N) one, 4 / 8 PE. Rows hold clamps n and n + 4.
export const PC_FEED_GROUPS = [
  { labels: ["NC", "NC"], colors: ["gy", "gy"] },
  { labels: ["+", "+"],    colors: ["red", "red"] },
  { labels: ["−", "−"],    colors: ["blue", "blue"] },
  { labels: ["⏚", "⏚"],   colors: ["kh", "kh"] },
];
// 120…230 V AC (EL9150 / EL9160) and any-voltage (EL9190) feeds
export const AC_FEED_GROUPS = [
  { labels: ["NC", "NC"], colors: ["gy", "gy"] },
  { labels: ["L", "L"],   colors: ["gy", "gy"] },
  { labels: ["N", "N"],   colors: ["gy", "gy"] },
  { labels: ["⏚", "⏚"],  colors: ["kh", "kh"] },
];
// Feed terminals drawn on the 12 mm M7 face: marker colour and LED slots
// (slot 0 top-left, 1 top-right, …) from Beckhoff's pictures and Infosys.
// EL9410: Power (E-bus), Power, Diag Us, Diag Up, RUN; the EL91x0 parts have
// one Power LED top right; the EL9190 has none.
export const EFUSE_GROUPS = (two) => [
  { labels: ["I1", "O1"], colors: ["gy", "gy"] },
  { labels: ["+", "+"],   colors: ["red", "red"] },
  { labels: ["−", "−"],   colors: ["blue", "blue"] },
  { labels: two ? ["I2", "O2"] : ["X", "X"], colors: ["gy", "gy"] },
];
// face alias: a part drawn with another part's face tables (catalog-more-faces.js)
export const fk = (d) => d.face || d.id;
export const BLANK = { fill: "#A19D9A", edge: "#7E7A77", ink: "#A19D9A", text: "", fs: 6 };
export const OLIVE = (text) => ({ fill: "#B3B51B", edge: "#85870F", ink: "#2A2B10", text, fs: 6.4 });
export const EFUSE_TABS = { I1: OLIVE("I1"), O1: OLIVE("O1"), I2: OLIVE("I2"), O2: OLIVE("O2"), X: { hide: true } };
export const FEED12 = {
  EL9410: { mark: "grey", g: FEED_GROUPS, leds: ["us", "up", "diag", "diag", "run"] },
  EL9100: { mark: "orange", g: PC_FEED_GROUPS, leds: [null, "up"] },
  EL9110: { mark: "orange", g: PC_FEED_GROUPS, leds: [null, "up"] },
  EL9150: { mark: "orange", g: AC_FEED_GROUPS, leds: [null, "up"] },
  EL9160: { mark: "orange", g: AC_FEED_GROUPS, leds: [null, "up"] },
  EL9190: { mark: "orange", g: AC_FEED_GROUPS, leds: [] },
  // EL95xx supplies (same clamps as the EL9410 layout: 1 / 5 in, 2 / 6 U0
  // out, 3 / 7 0 V out, 4 / 8 PE); LEDs as on the pictures: two green power
  // LEDs, the red overcurrent LED (EL9505…9515), a third green one (EL9560)
  ...Object.fromEntries([["EL9505", "5V"], ["EL9508", "8V"], ["EL9510", "10V"], ["EL9512", "12V"], ["EL9515", "15V"]].map(([id, v]) =>
    [id, { mark: "grey", g: FEED_GROUPS, leds: ["us", "us", "diag"], tabs: { "+": { text: v, fs: 6.4 } } }])),
  // EL9520 (AS-i potential feed with filter; clamps from the product
  // picture): 1 Uin + / 5 Uin −, 2 / 6 ASI+, 3 / 7 ASI−, 4 / 8 unlabelled
  EL9520: { mark: "grey", leds: ["us", "us"],
    g: [
      { labels: ["Uin+", "Uin−"], colors: ["red", "blue"] },
      { labels: ["ASI+", "ASI+"], colors: ["gy", "gy"] },
      { labels: ["ASI−", "ASI−"], colors: ["gy", "gy"] },
      { labels: ["NC", "NC"],     colors: ["gy", "gy"] },
    ],
    tabs: {
      "Uin+": { fill: "#D3262B", edge: "#9B191D", ink: "#FFFFFF", text: "Uin", fs: 6 },
      "Uin−": { fill: "#2C7BC0", edge: "#1D5A90", ink: "#FFFFFF", text: "Uin", fs: 6 },
      "ASI+": { fill: "#E2D53A", edge: "#B3A71E", ink: "#2A2B10", text: "ASI+", fs: 5.6 },
      "ASI−": { fill: "#E2D53A", edge: "#B3A71E", ink: "#2A2B10", text: "ASI−", fs: 5.6 },
    } },
  // EL9501 (0…20 V supply, fed from the power contacts; product picture):
  // 1 / 5 U₀ out, 2 / 6 +, 3 / 7 −, 4 / 8 GND (output reference)
  EL9501: { mark: "grey", leds: ["us", "us", "diag", "us"],
    g: [
      { labels: ["U0", "U0"],   colors: ["red", "red"] },
      { labels: ["+", "+"],     colors: ["red", "red"] },
      { labels: ["−", "−"],     colors: ["blue", "blue"] },
      { labels: ["GND", "GND"], colors: ["blue", "blue"] },
    ],
    tabs: {
      U0: { fill: "#D3262B", edge: "#9B191D", ink: "#FFFFFF", text: "U₀", fs: 6.4 },
      GND: { fill: "#2C7BC0", edge: "#1D5A90", ink: "#FFFFFF", text: "GND", fs: 5.6 },
    } },
  EL9560: { mark: "grey", g: FEED_GROUPS, leds: ["us", "us", null, null, "us"], tabs: { "+": { text: "U₀", fs: 6.4 }, "−": { text: "0V", fs: 6.4 } } },
  // special terminals (board 03d): EL9195 shield feed (1 ↔ 5 bridged, blank
  // grey tabs), EL9540 / EL9550 surge filters, EL922x electronic fuses
  EL9195: { mark: "orange", g: [
    { labels: ["B", "B"], colors: ["gy", "gy"] }, { labels: ["L", "L"], colors: ["gy", "gy"] },
    { labels: ["N", "N"], colors: ["gy", "gy"] }, { labels: ["⏚", "⏚"], colors: ["kh", "kh"] }],
    leds: [], tabs: { B: BLANK, L: BLANK, N: BLANK, "⏚": BLANK } },
  EL9540: { mark: "orange", g: PC_FEED_GROUPS, leds: [null, "up"], tabs: { "+": { text: "24V", fs: 6.4 }, "−": { text: "0V", fs: 6.4 } } },
  EL9550: { mark: "orange", g: [
    { labels: ["S+", "S−"], colors: ["red", "blue"] }, { labels: ["+", "+"], colors: ["red", "red"] },
    { labels: ["−", "−"], colors: ["blue", "blue"] }, { labels: ["S+", "S−"], colors: ["red", "blue"] }],
    leds: ["up", "us"], tabs: { "S+": { fill: "#D3262B", edge: "#9B191D", ink: "#FFFFFF", text: "24V", fs: 6.4 }, "S−": { fill: "#2C7BC0", edge: "#1D5A90", ink: "#FFFFFF", text: "0V", fs: 6.4 },
      "+": { text: "24V", fs: 6.4 }, "−": { text: "0V", fs: 6.4 } } },
  // EL9561 / EL9562 isolated supplies (pictures): + / − from the power
  // contacts, the isolated output(s) on rows 1 and 4 (not on the contacts)
  EL9561: { mark: "grey", g: [
    { labels: ["U0", "U0"], colors: ["gy", "gy"] }, { labels: ["+", "+"], colors: ["red", "red"] },
    { labels: ["−", "−"], colors: ["blue", "blue"] }, { labels: ["GND", "GND"], colors: ["gy", "gy"] }],
    leds: ["run", "up"], tabs: { U0: { fill: "#C9CBCE", edge: "#9A9EA2", ink: "#3A3F44", text: "U₀", fs: 6.4 }, GND: { fill: "#C9CBCE", edge: "#9A9EA2", ink: "#3A3F44", text: "GND", fs: 5.4 } } },
  EL9562: { mark: "grey", g: [
    { labels: ["O1+", "O1−"], colors: ["red", "blue"] }, { labels: ["+", "+"], colors: ["red", "red"] },
    { labels: ["−", "−"], colors: ["blue", "blue"] }, { labels: ["O2+", "O2−"], colors: ["red", "blue"] }],
    leds: ["run", "up", "up"], tabs: { "O1+": { fill: "#D3262B", edge: "#9B191D", ink: "#FFFFFF", text: "24V", fs: 6.4 }, "O1−": { fill: "#2C7BC0", edge: "#1D5A90", ink: "#FFFFFF", text: "0V", fs: 6.4 }, "O2+": { fill: "#D3262B", edge: "#9B191D", ink: "#FFFFFF", text: "24V", fs: 6.4 }, "O2−": { fill: "#2C7BC0", edge: "#1D5A90", ink: "#FFFFFF", text: "0V", fs: 6.4 } } },
  EL9221: { mark: "grey", g: EFUSE_GROUPS(false), leds: ["run", "run", "up"], tabs: EFUSE_TABS },
  EL9222: { mark: "grey", g: EFUSE_GROUPS(true), leds: ["run", "run", "up", null, "up"], tabs: EFUSE_TABS },
  EL9227: { mark: "grey", g: EFUSE_GROUPS(true), leds: ["run", "run", "up", null, "up"], tabs: EFUSE_TABS },
};
// EL9570 buffer capacitor / EL9576 brake chopper: R tabs on clamps 1 / 5,
// LED slots from the pictures (EL9576: RUN and Out voltage OK green)
export const PIN_TABS = {
  EL9570: { 1: { fill: "#D3262B", edge: "#9B191D", ink: "#FFFFFF", text: "R", fs: 6.4 }, 5: { fill: "#2C7BC0", edge: "#1D5A90", ink: "#FFFFFF", text: "R", fs: 6.4 } },
};
PIN_TABS.EL9576 = PIN_TABS.EL9570;
export const PIN_LEDS = { EL9576: ["up", "up"] };
// EL9200 / EL9210 (Infosys; rows measured on the product picture): clamps
// 1-3 left, 4-6 right, n and n + 3 linked to the same power contact
export const FUSED = { rows: [94, 188.5, 254], labels: [["+", "+"], ["−", "−"], ["⏚", "⏚"]] };
export const feedGroupsFor = (d) => FEED12[fk(d)]?.g || (d.ac ? AC_FEED_GROUPS : FEED_GROUPS);

// ---- clamp point geometry (must mirror rendering) ------------------
// number of network ports a RjTermFace device shows
export function portCount(d) {
  if (d.ports) return d.ports;
  if (typeof d.rj === "number" && d.rj > 1) return d.rj;
  return d.junction && !d.fiber ? 2 : 1;
}
// EL-24 compact connector terminals (board 06, product pictures): status
// LEDs [text, colour(s), state], connectors [kind, y, label] at x 44.
// Shared by pointGeom (ports) and Comm24Face (drawing).
export const RJ2 = [["rj45", 124, "X1"], ["rj45", 214, "X2"]];
export const C24 = {
  EL6601: { leds: [["Run", "g", "run"], ["", ""], ["Eth Err", "r"]], ports: [["rj45", 122, "X1"]], sub: "Ethernet" },
  EL6614: { leds: [["Run", "g", "run"], ["Eth Act", "g", "la"], ["Eth Err", "r"]], ports: [0, 1, 2, 3].map((k) => ["rj45", 88 + 60 * k, `X${k + 1}`]), small: true },
  EL6631: { leds: [["Run", "g", "run"], ["PN Run/Err", "gr", "run"], ["PN Err", "gr"]], ports: RJ2, sub: "PROFINET" },
  EL6652: { leds: [["Run", "g", "run"], ["EIP State", "gr", "run"], ["Net State", "r"]], ports: RJ2, sub: "EtherNet/IP" },
  EL6688: { leds: [["Run", "g", "run"], ["", ""], ["Err", "r"]], ports: [["rj45", 132, "X1"]], sub: "PTP IEEE1588" },
  EL6692: { leds: [["Run Prim", "g", "run"], ["Run Sec", "g"], ["Power", "g", "run"]], ports: [["rj45", 124, "X1"], ["rj45", 206, "X2"]], bridge: true, x3: true },
  EL6695: { leds: [["Status Prim", "g", "run"], ["Status Sec", "g"], ["Power/Err", "g", "run"]], ports: [["rj45", 124, "X1"], ["rj45", 206, "X2"]], bridge: true, x3: true },
  EL6731: { leds: [["Run", "g", "run"], ["BF", "r"], ["CPU Err", "r"]], ports: [["dsub", 142, "X1"]], female: true, sub: "PROFIBUS" },
  EL6751: { leds: [["Run", "g", "run"], ["CAN Err", "r"], ["CPU Err", "r"]], ports: [["dsub", 142, "X1"]], sub: "CANopen" },
  EL6752: { leds: [["Run", "g", "run"], ["MNS", "gr", "run"], ["", "r"]], ports: [["dnet", 127.5, "X1"]], sub: "DeviceNet" },
  EL6002: { leds: [["Run", "g", "run"], ["Rx/Tx Ch1", "gy"], ["Rx/Tx Ch2", "gy"]], ports: [["dsub", 120, "X1"], ["dsub", 232, "X2"]], sub: "RS232" },
  EL6022: { leds: [["Run", "g", "run"], ["Rx/Tx Ch1", "gy"], ["Rx/Tx Ch2", "gy"]], ports: [["dsub", 120, "X1"], ["dsub", 232, "X2"]], female: true, sub: "RS485" },
  EL6090: { display: true },
  "ED6001-0009": { leds: [["Run", "g", "run"], ["Ch1 Rx/Tx/Err", "gr"]], ports: [["dsub", 142, "X1"]], female: true, sub: "RS232" },
  "ED6002-0009": { leds: [["Run", "g", "run"], ["Ch1 Rx/Tx/Err", "gr"], ["Ch2 Rx/Tx/Err", "gr"]], ports: [["dsub", 120, "X1"], ["dsub", 232, "X2"]], female: true, sub: "RS232" },
  // missed-parts pass (catalog-more-faces.js), from the product pictures.
  // Port tuple: [kind, y, label, female?]. plug: a spring plug at the bottom,
  // its clamps wirable (role from the label where it is a supply)
  EL6251: { leds: [["Run", "g", "run"], ["Link/Act", "g", "la"], ["Err", "r"]], ports: [["rj45", 122, "X1"]], sub: "Modbus TCP" },
  EL6254: { leds: [["Run", "g", "run"], ["Link/Act", "g", "la"], ["Err", "r"]], ports: [0, 1, 2, 3].map((k) => ["rj45", 88 + 60 * k, `X${k + 1}`]), small: true, sub: "Modbus TCP" },
  EL6689: { leds: [["Run", "g", "run"], ["Status", "g"], ["Err", "r"]], ports: [["sma", 132, "X1"]], sub: "GNSS / GPS sync" },
  "EL6711-0010": { leds: [["Run", "g", "run"], ["CC-Link", "g"], ["DIAG", "r"]], plug: { lab: "X1", y0: 118, pitch: 17, pins: ["1", "2", "3", "4", "5"] }, sub: "CC-Link" },
  EL6720: { leds: [["Run", "g", "run"], ["Act", "g"], ["Err", "r"]], ports: [["fo", 132, "X1"]], sub: "LIGHTBUS" },
  "EL6740-0010": { leds: [["Run", "g", "run"], ["BA/CPU Err", "gr"], ["RC/RD", "g"]], ports: [["dsub", 120, "X1", false], ["dsub", 232, "X2", true]], sub: "INTERBUS" },
  EL6761: { leds: [["Run", "g", "run"], ["COM", "g"], ["State", "g"]], plug: { lab: "X1", y0: 216, pitch: 16, dark: true, pins: ["PP", "CP", "⏚", "n.c."] }, sub: "ISO 15118" },
  EL6861: { leds: [["Run", "g", "run"], ["Rx/Err", "gr"], ["Tx/Err", "gr"]], ports: [["dsub", 142, "X1"]], female: true, sub: "BACnet MS/TP" },
  "EL1262-0010": { leds: [["Run", "g", "run"], ["Rx/Tx Ch1", "g"], ["Rx/Tx Ch2", "g"]], ports: [["dsub", 120, "X1", true], ["dsub", 232, "X2", true]], sub: "RS422" },
  "EL3008-0003": { leds: [["Run", "g", "run"], ["OK/Err", "gr", "run"]], plug: { lab: "X1", y0: 100, pitch: 16, dark: true, pins: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"] }, sub: "±3 V" },
  "EL3008-0005": { leds: [["Run", "g", "run"], ["OK/Err", "gr", "run"]], plug: { lab: "X1", y0: 100, pitch: 16, dark: true, pins: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"] }, sub: "±5 V" },
  EL3475: { leds: [["Run", "g", "run"], ["System", "g"], ["State", "g"]], ports: [0, 1, 2, 3].map((k) => ["rjs", 88 + 60 * k, `X${k + 1}`]), small: true },
  EM3701: { leds: [["Run", "g", "run"], ["Overrange", "r"], ["Underrange", "r"]], ports: [["pneu", 140, "+"], ["pneu", 206, "−"]], sub: "±100 hPa" },
  EM3702: { leds: [["Run", "g", "run"], ["Error X1", "r"], ["Error X2", "r"]], ports: [["pneu", 140, "X1"], ["pneu", 206, "X2"]], sub: "0…7.5 bar" },
  EM3712: { leds: [["Run", "g", "run"], ["Error X1", "r"], ["Error X2", "r"]], ports: [["pneu", 140, "X1"], ["pneu", 206, "X2"]], sub: "±1 bar" },
  EM2042: { leds: [], ports: [["dsub25", 120, "X1", true]], plug: { lab: "X2", y0: 246, pitch: 16, pins: ["24V", "0V"] }, sub: "16 × DO" },
  "ED6011-0009": { leds: [["Run", "g", "run"], ["Rx/Tx", "gr"]], ports: [["dsub", 142, "X1"]], female: true, sub: "RS232/422/485" },
  "ED6012-0009": { leds: [["Run", "g", "run"], ["Ch1 Rx/Tx", "gr"], ["Ch2 Rx/Tx", "gr"]], ports: [["dsub", 120, "X1"], ["dsub", 232, "X2"]], female: true, sub: "RS232/422/485" },
};
// x of a C24 plug's clamps, and their y (shared by pointGeom and Comm24Face)
export const plugY = (pl, k) => pl.y0 + 3 + k * pl.pitch + pl.pitch / 2;
// EKM1101 X3 (picture): Us +, +, −, −; Up +, +, −, −; shield, shield
export const EKM_X3 = { y0: 150, pitch: 15 };
export const EKM_PTS = ["24V", "24V", "0V", "0V", "+", "+", "−", "−", "SH", "SH"];
export const EKM_TIPS = ["Us +24 V (system / E-bus)", "Us +24 V", "Us 0 V", "Us 0 V", "Up +24 V (power contacts)", "Up +24 V", "Up 0 V", "Up 0 V", "shield", "shield"];
// Embedded PCs (board 07, product pictures): where the connectors sit on
// each CX face, shared by pointGeom (ports) and CxM7Face (drawing). cxk:
// c7 CX70xx (16-point I/O block), c8 CX80xx / 81xx / 82xx, pc CX9020 /
// CX9240 / CX5xxx, c20 CX20xx (no block, a CX2100 powers it), psu CX2100,
// mod CX2500 / CX2550 (system bus, left of the CPU)
export function cxLayout(d, W) {
  const k = d.cxk, P = [];
  const port = (kind, x, y, label, female) => P.push({ kind, x, y, label, female });
  const dsubF = d.bus === "dsubF";
  if (k === "c7") {
    const lw = W - 53 - 68, x = lw / 2;
    if (d.bus === "sw") { port("rj45", x, 62, "X001"); port("rj45", x, 146, "X101"); port("rj45", x, 214, "X102"); }
    else {
      if (d.usb) port("usb", x, 34, "X002");
      port("rj45", x, 84, "X001");
      if (d.bus) port("dsub", x, 196, "X101", dsubF);
    }
    return { P, lw };
  }
  if (k === "c8") {
    const lw = Math.round((W - 53) * 0.42), x = lw / 2;
    let y = 56;
    if (d.usb) { port("usb", x, 32, "X002"); y = 84; }
    port("rj45", x, y, "X001");
    if (d.bus === "ecat" || d.bus === "sw") { port("rj45", x, y + 74, "X101"); port("rj45", x, y + 136, "X102"); }
    else if (d.bus) port("dsub", x, y + 104, "X101", dsubF);
    return { P, lw };
  }
  if (k === "pc" || k === "c20") {
    port("rj45", 36, 70, "X000"); port("rj45", 36, 124, "X001");
    [0, 1, 2, 3].forEach((i) => port("usb", 88 + (i >> 1) * 28, 64 + (i & 1) * 56, `X10${i}`));
    port(d.disp, 112, 228, "X200");
    return { P, lw: 152 };
  }
  if (k === "mod") {
    const ps = d.mports || [];
    ps.forEach(([kind, lab], i) => {
      if (kind.startsWith("dsub")) port("dsub", W / 2, 200, lab, kind === "dsubF");
      else port(kind, W / 2, (kind === "usb" ? 104 : 120) + i * (kind === "usb" ? 46 : 64), lab);
    });
    return { P, lw: W };
  }
  return { P, lw: W - 53 };
}

/* Beckhoff PS power supplies (board 09): DC outputs in the black top band
 * (+ + − −), mains / DC inputs in the black bottom band, the DC OK relay
 * contact 13 / 14 on the front. Shared by pointGeom and PsuFace. */
export const PSU = { top: 58, bot: 64 };
export function psuLayout(d, W) {
  const row = (labels, y) => {
    const n = labels.length, pitch = Math.min(34, (W - 16) / n), x0 = W / 2 - (pitch * (n - 1)) / 2;
    return labels.map((label, i) => ({ x: x0 + i * pitch, y, label }));
  };
  const inLabels = d.psIn === "3ph" ? ["L1", "L2", "L3", "\u23DA"] : d.psIn === "dc" ? ["IN+", "IN\u2212"] : ["N", "L", "\u23DA"];
  const out = row(["+", "+", "\u2212", "\u2212"], 30);
  const inp = row(inLabels, TH - 34);
  const relay = d.psRelay ? [{ x: W - 30, y: 150, label: "13" }, { x: W - 30, y: 172, label: "14" }] : [];
  return { out, inp, relay };
}

export function pointGeom(d) {
  const W = Math.round(d.w * PX_PER_MM);
  const pts = [];
  if (d.endcap) return { W, pts, block: { cap: true } };
  if (d.sep) return { W, pts, block: { sep: true } };
  if (d.blank) return { W, pts };
  // ELM metal housing (30 mm): connectors on the left, LED strip on the right
  if (d.elm) {
    const L = elmLayout(d, W);
    L.pts.forEach((q) => pts.push(q));
    return { W, pts, block: { elm: L } };
  }
  // ELX9560 Ex i supply (48 mm): 24 V / 0 V input plug on top
  if (d.exPs) {
    ["+", "−"].forEach((lb, k) => pts.push({ x: 30 + k * 14, y: 46, label: lb, size: 5, round: true, plug: true }));
    return { W, pts, block: { exps: true } };
  }
  // TwinSAFE Logic (EL6910 / EL6930): eight clamps, all "not used, no function"
  if (d.fn === "saf" && !d.io) return { W, pts, block: { cols: [W * 0.32, W * 0.68], el12: true, logic: true } };
  // EK1960 compact controller (must mirror CompactFace): plugs X3 / X4 /
  // X5–X9 in pinout order, then the two RJ45 jacks
  if (d.compact) {
    const add = (x, y, i) => pts.push({ x, y, label: String(i + 1), size: 5, round: true, plug: true });
    let i = 0;
    for (let k = 0; k < 4; k++) add(44, 278 + 12 * k, i++);
    for (let k = 0; k < 10; k++) add(278, 154.75 + 17.5 * k, i++);
    for (const mx of TS_MODS) for (let k = 0; k < 10; k++) add(mx + 66, 204.2 + 12.4 * k, i++);
    pts.push({ x: 46, y: 46, label: "X1", port: "rj45", size: 10, sock: "jack", ps: 0.78 });
    pts.push({ x: 46, y: 102, label: "X2", port: "rj45", size: 10, sock: "jack", ps: 0.78 });
    return { W, pts, block: { compact: true } };
  }
  // M7 coupler family (board 04): EK1110 mirrored (12 mm strip left, RJ45
  // housing right), 24 mm RJ45 junctions, couplers with the EL / HD block
  // new faces from the missed-parts pass (must mirror MoreFace): flat-ribbon
  // terminals (2 supply clamps), the EL6072 key slot (no clamps), the EM7004
  // module (24 V / 0 V plug), the EKM1101 (X1 / X2 and the 10-pin X3 plug)
  if (d.frc) {
    [0, 1].forEach((k) => pts.push({ x: W * 0.32 + k * W * 0.36, y: 286, label: String(k + 1), size: 5.6, col: k, round: true, tip: `Supply clamp ${k + 1} — role not verified` }));
    return { W, pts, block: { el12: true, nf: "frc" } };
  }
  if (d.keyslot) return { W, pts, block: { el12: true, nf: "key" } };
  if (d.emod) {
    ["24V", "0V"].forEach((lb, k) => pts.push({ x: 322 + k * 30, y: 310, label: lb, size: 5, round: true, plug: true, role: k ? "gnd" : "p24", tip: `${lb} — module supply` }));
    return { W, pts, block: { cplr: true, bx: null, nf: "emod" } };
  }
  if (d.ekm) {
    EKM_PTS.forEach((lb, k) => pts.push({ x: W - 33.5, y: plugY(EKM_X3, k), label: lb, size: 5, round: true, plug: true, tip: `X3 ${EKM_TIPS[k]}` }));
    pts.push({ x: 40, y: 70, label: "X1", port: "rj45", size: 10, sock: "jack" });
    pts.push({ x: 40, y: 150, label: "X2", port: "rj45", size: 10, sock: "jack" });
    return { W, pts, block: { cplr: true, bx: null, nf: "ekm" } };
  }
  if (d.extM7) {
    if (d.ejPorts !== 0) pts.push({ x: 67 + (W - 67) / 2, y: 64, label: "OUT", port: d.m8 ? "m8net" : "rj45", size: 10, sock: "jackL" });
    return { W, pts, block: { cplr: true, bx: 0 } };
  }
  if (d.jM7) {
    [124, 214].forEach((y, i) => pts.push({ x: 44, y, label: `X${i + 1}`, port: d.m8 ? "m8net" : "rj45", size: 10, sock: "jackL" }));
    return { W, pts, block: { cplr: true, bx: null } };
  }
  if (d.coupler && (!d.safety || d.ek18)) {
    const bx = W - 53, c12 = [bx + 53 * 0.32, bx + 53 * 0.68];
    if (d.ek18) {
      for (let p = 0; p < 16; p++) {
        const col = p < 8 ? 0 : 1;
        // EK1914: rows 6-8 are the safe I/O in a yellow insert
        pts.push({ x: c12[col], y: HD16.rows[p % 8], label: String(p + 1), size: 5.2, col, round: true, r: 5.2, ys: !!d.safety && p % 8 >= 5 });
      }
    } else {
      FEED_GROUPS.forEach((g, row) => g.labels.forEach((lb, col) =>
        pts.push({ x: c12[col], y: EL12.gTop + row * EL12.gh + EL12.entry, label: lb, size: 6.2, col, round: true })));
    }
    // network ports after the clamps, as before, so saved wire indexes stay valid
    const hx = (bx - 14) / 2;
    if (d.fbc) {
      d.fbc.ports.forEach(([kind, y, lab, fem]) => pts.push({ x: hx, y, label: lab, port: kind, size: 10, female: !!fem, sock: "jack" }));
    } else if (d.fiber) {
      pts.push({ x: hx - 8, y: 142, label: "X1", port: "fo", size: 10 });
      pts.push({ x: hx - 8, y: 254, label: "X2", port: "fo", size: 10 });
    } else {
      pts.push({ x: hx, y: 83, label: "X1", port: d.m8 ? "m8net" : "rj45", size: 10, sock: "jack" });
      pts.push({ x: hx, y: 189, label: "X2", port: d.m8 ? "m8net" : "rj45", size: 10, sock: "jack" });
    }
    return { W, pts, block: { cplr: true, bx, cols: c12 } };
  }
  if (d.c24) {
    // EL-24 connector terminals (must mirror Comm24Face): the connectors as
    // ports; the EL6692 / EL6695 X3 plug carries the secondary-side 24 V
    const f = C24[fk(d)] || {};
    (f.ports || []).forEach(([kind, y, lab, fem]) => pts.push({ x: 44, y, label: lab, port: kind, size: 10, female: fem ?? !!f.female, sock: "jackL", ps: f.small ? 0.84 : 1 }));
    if (f.plug) f.plug.pins.forEach((lb, k) => pts.push({ x: 34.5, y: plugY(f.plug, k), label: lb, size: 5, round: true, plug: true,
      role: lb === "24V" ? "p24" : lb === "0V" ? "gnd" : undefined, tip: `${f.plug.lab} ${lb}${lb === "24V" || lb === "0V" ? " — supply" : " — function not verified"}` }));
    if (f.x3) {
      pts.push({ x: 34.5, y: 259, label: "24V", size: 5, round: true, plug: true, role: "p24", tip: "X3 24 V — supply of the secondary (EtherCAT) side" });
      pts.push({ x: 34.5, y: 275, label: "0V", size: 5, round: true, plug: true, role: "gnd", tip: "X3 0 V — secondary side supply return" });
    }
    return { W, pts, block: { cplr: true, bx: null, c24: true } };
  }
  if (d.ext || d.junction || d.rj) {
    // network ports only — appended as wireable points (match RjTermFace)
    if (d.fiber) {
      pts.push({ x: W / 2, y: 100, label: "X1", port: "fo", size: 10 });
    } else {
      const n = portCount(d);
      const pitch = n > 2 ? 50 : 66;
      for (let i = 0; i < n; i++) {
        const lb = d.ext ? "OUT" : n > 1 ? `X${i + 1}` : "X1";
        pts.push({ x: W / 2, y: 78 + i * pitch + 13.5, label: lb, port: "rj45", size: 10 });
      }
    }
    return { W, pts };
  }
  if (d.coupler) {
    const bx = W - 76;
    const cols = [bx + 22, bx + 54];
    const gTop = 64, gh = (TH - 24 - gTop) / 4;
    FEED_GROUPS.forEach((g, gi) => g.labels.forEach((lb, ci) =>
      pts.push({ x: cols[ci], y: gTop + gi * gh + 32, label: lb, size: 7.5, col: ci })));
    // network ports appended AFTER feed points so saved wire indexes stay valid
    const housingCx = bx * 0.42;
    if (d.fiber) {
      pts.push({ x: housingCx, y: 56, label: "X1", port: "fo", size: 10 });
      pts.push({ x: housingCx, y: 128, label: "X2", port: "fo", size: 10 });
    } else {
      pts.push({ x: housingCx, y: 35.5, label: "X1", port: "rj45", size: 10 });
      pts.push({ x: housingCx, y: 91.5, label: "X2", port: "rj45", size: 10 });
    }
    return { W, pts, block: { bx, cols, gTop, gh } };
  }
  if (d.cxk) {
    // embedded PCs (must mirror CxM7Face): the 12 mm block on the right —
    // the CX70xx I/O block (Infosys pinout) or the coupler's power block —
    // then the connectors from cxLayout
    const k = d.cxk, blk = k !== "c20" && k !== "mod", bx = W - 53, c12 = [bx + 17, bx + 36];
    if (k === "c7") {
      for (let p = 0; p < 16; p++) {
        const col = p < 8 ? 0 : 1;
        pts.push({ x: c12[col], y: HD16.rows[p % 8], label: String(p + 1), size: 5.2, col, round: true, r: 5.2 });
      }
    } else if (blk) {
      FEED_GROUPS.forEach((g, row) => g.labels.forEach((lb, col) =>
        pts.push({ x: c12[col], y: EL12.gTop + row * EL12.gh + EL12.entry, label: lb, size: 6.2, col, round: true })));
    }
    cxLayout(d, W).P.forEach((q) => pts.push({ x: q.x, y: q.y, label: q.label, port: q.kind, size: q.kind === "usb" ? 7 : 10 }));
    return { W, pts, block: { cplr: true, bx: blk ? bx : null, cols: c12, cxk: k } };
  }
  if (d.psu) {
    const L = psuLayout(d, W);
    for (const c of [...L.out, ...L.inp, ...L.relay]) pts.push({ x: c.x, y: c.y, label: c.label, size: 7.5, col: 0 });
    return { W, pts };
  }
  if (d.fused) {
    // EL9200 / EL9210: fuse holder on top, three rows (must mirror FusedFace)
    const c12 = [W * 0.32, W * 0.68];
    FUSED.labels.forEach((pair, row) => pair.forEach((lb, col) =>
      pts.push({ x: c12[col], y: FUSED.rows[row] + EL12.entry, label: lb, size: 6.2, col, round: true })));
    return { W, pts, block: { cols: c12, el12: true, fused: true } };
  }
  if (d.feed && FEED12[fk(d)]) {
    // EL9 feeds on the 12 mm face (must mirror El12Face): point i sits in
    // row i >> 1, column i & 1, the same order as the feed groups
    const c12 = [W * 0.32, W * 0.68];
    feedGroupsFor(d).forEach((g, row) => g.labels.forEach((lb, col) =>
      pts.push({ x: c12[col], y: EL12.gTop + row * EL12.gh + EL12.entry, label: lb, size: 6.2, col, round: true })));
    return { W, pts, block: { cols: c12, gTop: EL12.gTop, gh: EL12.gh, el12: true, feed12: true } };
  }
  if (d.feed) {
    const cols = [W * 0.30, W * 0.70];
    const gTop = 64, gh = (TH - 24 - gTop) / 4;
    feedGroupsFor(d).forEach((g, gi) => g.labels.forEach((lb, ci) =>
      pts.push({ x: cols[ci], y: gTop + gi * gh + 32, label: lb, size: 7.5, col: ci })));
    return { W, pts, block: { cols, gTop, gh } };
  }
  // io / dist / motion / position / plain comm
  const hd = !!d.hd;
  const cols = [W * 0.30, W * 0.70];
  // 24 mm with two 16-point blocks (board 06): points 1-16 the left block,
  // 17-32 the right (the manuals' 1′-16′); ED (push-in) or HD (EL)
  if (d.blk === "ed2x16" || d.blk === "hd2x16") {
    const isEd = d.blk === "ed2x16";
    const c4 = isEd ? [53 * 0.31, 53 * 0.69, 53 + 53 * 0.31, 53 + 53 * 0.69] : [17, 36, 70, 89];
    for (let p = 0; p < 32; p++) {
      const q = p % 16, col = (p >> 4) * 2 + (q < 8 ? 0 : 1);
      pts.push(isEd
        ? { x: c4[col], y: edPointY({ hd: true }, q), label: String(p + 1), size: 6.5, col, round: true, sq: true }
        : { x: c4[col], y: HD16.rows[q % 8], label: String(p + 1), size: 5.2, col, round: true, r: 5.2 });
    }
    return { W, pts, block: isEd ? { cols: c4, ed: true, ed2: true } : { cols: c4, hd16: true, hd2: true } };
  }
  if (d.ed) {
    // ED push-in terminals (must mirror EdFace)
    const ce = [W * 0.31, W * 0.69], n = hd ? 16 : 8;
    for (let p = 0; p < n; p++) {
      const col = p < n / 2 ? 0 : 1;
      pts.push({ x: ce[col], y: edPointY(d, p), label: String(p + 1), size: 6.5, col, round: true, sq: true });
    }
    return { W, pts, block: { cols: ce, ed: true } };
  }
  if (hd && (d.pins || d.pinout || (!d.dist && d.fn !== "sys"))) {
    // HD terminals: the redrawn face (must mirror Hd16Face)
    const c16 = [W * 0.32, W * 0.68];
    for (let p = 0; p < 16; p++) {
      const col = p < 8 ? 0 : 1;
      pts.push({ x: c16[col], y: HD16.rows[p % 8], label: String(p + 1), size: 5.2, col, round: true, r: 5.2, ys: !!d.safety });
    }
    return { W, pts, block: { cols: c16, hd16: true } };
  }
  if (hd) {
    const rows = 8, top = 78, bot = TH - 22, pitch = (bot - top) / rows;
    for (let p = 0; p < 16; p++) {
      const col = p < rows ? 0 : 1, row = p % rows;
      pts.push({ x: cols[col], y: top + pitch * (row + 0.5), label: String(p + 1), size: 5.6, col });
    }
    return { W, pts, block: { cols, top, bot, rows, hd } };
  }
  // 24 mm with two 12 mm halves (TwinSAFE EL2904 / EL2911, board 06
  // EL7041 / EL5101 ...): clamps 1-8 left, 9-16 right (the manuals' 1'-8')
  if (d.w === 24 && (d.safety || d.blk === "el2x8")) {
    const c4 = [17, 36, 70, 89];
    for (let p = 0; p < 16; p++) {
      const col = Math.floor(p / 4), row = p % 4;
      pts.push({ x: c4[col], y: EL12.gTop + row * EL12.gh + EL12.entry, label: String(p + 1), size: 6.2, col, round: true, ys: !!d.safety });
    }
    return { W, pts, block: { cols: c4, gTop: EL12.gTop, gh: EL12.gh, el12: true, el24: true } };
  }
  // 12 mm EL terminals: the redrawn face (must mirror El12Face)
  if ((d.pins || !d.dist) && d.w === 12) {
    const c12 = [W * 0.32, W * 0.68];
    for (let p = 0; p < 8; p++) {
      const col = p < 4 ? 0 : 1, row = p % 4;
      pts.push({ x: c12[col], y: EL12.gTop + row * EL12.gh + EL12.entry, label: String(p + 1), size: 6.2, col, round: true, ys: !!d.safety });
    }
    return { W, pts, block: { cols: c12, gTop: EL12.gTop, gh: EL12.gh, el12: true } };
  }
  // other 8-point terminals share the coupler block's group spacing
  const gTop = 64, gh = (TH - 24 - gTop) / 4;
  for (let p = 0; p < 8; p++) {
    const col = p < 4 ? 0 : 1, row = p % 4;
    const lb = d.dist ? d.dist : String(p + 1);
    pts.push({ x: cols[col], y: gTop + row * gh + 32, label: lb, size: 7.5, col });
  }
  return { W, pts, block: { cols, gTop, gh } };
}

/* ---- free-placed component geometry --------------------------------- */
// Every pt: { x, y, label, size, tip, role?, port? }. role feeds wire
// validation (p24/gnd/pe/ac); port marks media ports (rj45/fo/usb/dp/hdmi/dvi).
export function freeGeom(d) {
  const W = d.fw, H = d.fh;
  const pts = [];
  const clamp = (x, y, label, role, tip) => pts.push({ x, y, label, size: 5.5, role, tip });
  const port = (x, y, label, kind, tip) => pts.push({ x, y, label, port: kind, size: 9, tip });
  switch (d.kind) {
    case "ipc": {
      // connector panel along the bottom edge (like the real front face)
      const list = [];
      for (let i = 0; i < (d.ethM12 || 0); i++) list.push([`X${i + 1}`, "m12net", `X${i + 1} — EtherCAT/Ethernet, M12 D-coded socket`]);
      for (let i = 0; i < (d.eth || 0); i++) list.push([`ETH${i + 1}`, "rj45", `ETH${i + 1} — Gigabit Ethernet / EtherCAT (RJ45)`]);
      for (let i = 0; i < (d.usb || 0); i++) list.push([`USB${i + 1}`, "usb", `USB${i + 1} — USB 3.0 type A`]);
      (d.video || []).forEach((v, i) => list.push([`${v}${i + 1}`, v.toLowerCase(), `${v} — monitor output`]));
      const perRow = Math.max(2, Math.floor((W - 28) / 30));
      const rows = Math.ceil(list.length / perRow);
      list.forEach((p, i) => {
        const r = Math.floor(i / perRow), c = i % perRow;
        port(26 + c * 30, H - 18 - (rows - 1 - r) * 26, p[0], p[1], p[2]);
      });
      // 3-pin power connector, top right
      clamp(W - 54, 18, "24V", "p24", "+24 V DC supply in");
      clamp(W - 36, 18, "0V", "gnd", "0 V supply return");
      clamp(W - 18, 18, "⏚", "pe", "PE — functional earth");
      break;
    }
    case "panel": {
      let px = 24;
      (d.video || []).forEach((v) => { port(px, H - 15, v, v.toLowerCase(), `${v} in — from PC video output`); px += 32; });
      for (let i = 0; i < (d.usb || 0); i++) { port(px, H - 15, `USB`, "usb", "USB — touch/peripheral link to PC"); px += 32; }
      for (let i = 0; i < (d.eth || 0); i++) { port(px, H - 15, `ETH${i + 1}`, "rj45", `ETH${i + 1} — Ethernet (built-in PC)`); px += 32; }
      clamp(W - 44, H - 15, "24V", "p24", "+24 V DC supply in");
      clamp(W - 22, H - 15, "0V", "gnd", "0 V supply return");
      break;
    }
    case "drive": {
      port(W / 2, 24, "X1", "rj45", "X1 IN — EtherCAT from master (RJ45)");
      port(W / 2, 52, "X2", "rj45", "X2 OUT — EtherCAT to next device (RJ45)");
      clamp(W * 0.3, 96, "DC+", null, "DC link + (shared across drive group)");
      clamp(W * 0.7, 96, "DC−", null, "DC link − (shared across drive group)");
      clamp(W * 0.3, 124, "24V", "p24", "+24 V control supply");
      clamp(W * 0.7, 124, "0V", "gnd", "0 V control return");
      port(W / 2, 156, "OCT", "oct", "OCT — motor power + feedback in one cable (to AM8xxx)");
      const mx = W / (4 + 1);
      ["U", "V", "W"].forEach((ph, i) => clamp(mx * (i + 1), H - 16, ph, "ac", `${ph} — motor phase (classic wiring)`));
      clamp(mx * 4, H - 16, "⏚", "pe", "PE — motor earth");
      break;
    }
    case "motor": {
      port(16, H / 2 - 10, "OCT", "oct", "OCT — power + feedback from the drive, one cable");
      const mx = (W - 30) / 4;
      ["U", "V", "W"].forEach((ph, i) => clamp(30 + mx * (i + 0.5), H - 12, ph, "ac", `${ph} — motor phase (classic wiring)`));
      clamp(30 + mx * 3.5, H - 12, "⏚", "pe", "PE — motor earth");
      break;
    }
    case "switch8": {
      const n = d.nports || 8;
      for (let i = 0; i < n; i++) {
        port(24 + (i % 4) * 36, i < 4 ? 32 : 66, `P${i + 1}`, "rj45", `Port ${i + 1} — Gigabit Ethernet (RJ45)`);
      }
      break;
    }
    case "conv": {
      port(26, H / 2 - 4, "X1", "rj45", "X1 — copper EtherCAT (RJ45)");
      port(W - 26, H / 2 - 4, "X2", "fo", "X2 — multi-mode fiber optic (SC)");
      break;
    }
    case "encf": {
      clamp(W / 2 - 28, H - 10, "+V", "p24", "+V — supply (5/24 V)");
      clamp(W / 2 - 14, H - 10, "0V", "gnd", "0 V — supply return");
      clamp(W / 2, H - 10, "A", null, "Channel A → encoder terminal (EL5101/EL5151)");
      clamp(W / 2 + 14, H - 10, "B", null, "Channel B → encoder terminal");
      clamp(W / 2 + 28, H - 10, "Z", null, "Zero pulse → encoder terminal");
      break;
    }
    case "valve": {
      clamp(W / 2 - 8, H - 10, "+", null, "Coil + — from a digital output");
      clamp(W / 2 + 8, H - 10, "−", "gnd", "Coil − — to 0 V");
      break;
    }
    case "stack": {
      // terminals live in the junction box at the base of the tower
      const items = [...(d.lights || [])];
      if (d.buzzer) items.push("BZ");
      const all = [["C", "gnd", "Common — to 0 V"],
        ...items.map((lb) => [lb, null, lb === "BZ" ? "Buzzer input — switch +24 V (from DO)" : `${lb} segment input — switch +24 V (from DO)`])];
      all.forEach(([lb, role, tip], i) => {
        const c = i % 4, r = Math.floor(i / 4);
        clamp(11 + c * 14, H - 22 + r * 14, lb, role, tip);
      });
      break;
    }
    case "btn": case "estop": {
      const rows = [];
      (d.contacts || []).forEach((c, i) => rows.push(c === "NO" ? [`${i + 1}3`, `${i + 1}4`, "NO contact"] : [`${i + 1}1`, `${i + 1}2`, "NC contact"]));
      if (d.illum) rows.push(["X1", "X2", "LED 24 V"]);
      rows.forEach(([a, b, what], i) => {
        const y = H - 14 - (rows.length - 1 - i) * 20;
        clamp(W * 0.3, y, a, null, `${a} — ${what}`);
        clamp(W * 0.7, y, b, what.includes("LED") ? "gnd" : null, `${b} — ${what}${what.includes("LED") ? " (to 0 V)" : ""}`);
      });
      break;
    }
    case "relay": {
      // scale the 5 pin positions to the actual width so narrow relay modules
      // keep their points inside the body (standard 62 px ≈ the old 9…55)
      const xs = [0.14, 0.34, 0.53, 0.72, 0.89].map((f) => f * W);
      clamp(xs[0], H - 10, "A1", null, "A1 — coil + (from DO / +24 V)");
      clamp(xs[1], H - 10, "A2", "gnd", "A2 — coil − (to 0 V)");
      clamp(xs[2], H - 10, "11", null, "11 — contact common");
      clamp(xs[3], H - 10, "12", null, "12 — NC contact");
      clamp(xs[4], H - 10, "14", null, "14 — NO contact");
      break;
    }
    case "contactor": {
      // scale to width so compact contactors/starters keep their points on the
      // body (standard 84 px reproduces the old 12 / 30·50·70 layout)
      clamp(W * 0.14, 34, "A1", null, "A1 — coil + (24 V DC)");
      clamp(W * 0.14, H - 40, "A2", "gnd", "A2 — coil − (0 V)");
      ["L1", "L2", "L3"].forEach((lb, i) => clamp(W * (0.36 + i * 0.235), 12, lb, "ac", `${lb} — mains in`));
      ["T1", "T2", "T3"].forEach((lb, i) => clamp(W * (0.36 + i * 0.235), H - 12, lb, "ac", `${lb} — to motor`));
      break;
    }
    case "sensor": {
      clamp(W / 2 - 14, H - 8, "BN", "p24", "BN (brown) — +24 V");
      clamp(W / 2, H - 8, d.analogOut ? "S" : "BK", null, d.analogOut ? "4-20 mA out — to AI terminal" : "BK (black) — switching output PNP → DI");
      clamp(W / 2 + 14, H - 8, "BU", "gnd", "BU (blue) — 0 V");
      break;
    }
    case "loop2": {
      clamp(W / 2 - 8, H - 8, "+", null, "loop + — from +24 V");
      clamp(W / 2 + 8, H - 8, "−", null, "loop − — 4-20 mA to AI terminal");
      break;
    }
    case "limit": {
      clamp(W * 0.25, H - 12, "C", null, "COM — common");
      clamp(W * 0.5, H - 12, "NO", null, "NO contact");
      clamp(W * 0.75, H - 12, "NC", null, "NC contact");
      break;
    }
    case "curtain": {
      // M12 pigtail terminals at the base of the receiver bar
      clamp(W / 2 - 21, H - 8, "24V", "p24", "+24 V supply");
      clamp(W / 2 - 7, H - 8, "0V", "gnd", "0 V return");
      clamp(W / 2 + 7, H - 8, "O1", null, "OSSD1 — safety output → safe input (EL1904)");
      clamp(W / 2 + 21, H - 8, "O2", null, "OSSD2 — safety output → safe input (EL1904)");
      break;
    }
    case "iol": {
      clamp(W / 2 - 14, H - 8, "L+", "p24", "L+ — +24 V (pin 1)");
      clamp(W / 2, H - 8, "C/Q", null, "C/Q — IO-Link data (pin 4) → IO-Link master port (EL6224)");
      clamp(W / 2 + 14, H - 8, "L−", "gnd", "L− — 0 V (pin 3)");
      break;
    }
    case "iolhub": {
      clamp(16, H - 26, "L+", "p24", "L+ — +24 V");
      clamp(38, H - 26, "L−", "gnd", "L− — 0 V");
      clamp(62, H - 26, "C/Q", null, "C/Q — IO-Link to master port (EL6224)");
      for (let i = 0; i < 8; i++) clamp(14 + i * 14, H - 9, String(i + 1), null, `Channel ${i + 1} — DI/DO to field device`);
      break;
    }
    case "busbar": {
      const role = d.pol === "24V" ? "p24" : d.pol === "0V" ? "gnd" : "pe";
      clamp(14, H / 2, "IN", role, `Feed — from PSU ${d.pol}`);
      for (let i = 0; i < (d.ch || 8); i++) clamp(40 + i * 21, H / 2, String(i + 1), role, `Tap ${i + 1} — ${d.pol}`);
      break;
    }
    case "wago": {
      for (let i = 0; i < 8; i++) clamp(16 + i * 17, 16, "+", "p24", "+24 V push-in (bridged row)");
      for (let i = 0; i < 8; i++) clamp(16 + i * 17, H - 12, "−", "gnd", "0 V push-in (bridged row)");
      break;
    }
    case "epbox": {
      if (isEpSpec(d)) { pts.push(...epLayout(d).pts); break; }
      // IP67 field box (third-party listings): generic layout: 2 network M12 at top, IO M8/M12 sockets down the body
      port(W * 0.32, 22, "X1", "m12net", `X1 IN — ${d.etherP ? "EtherCAT P" : "EtherCAT"} (M12 D-coded)`);
      port(W * 0.68, 22, "X2", "m12net", `X2 OUT — ${d.etherP ? "EtherCAT P" : "EtherCAT"} to next box (M12)`);
      const n = d.ioconn || 8, cols = 2, rows = Math.ceil(n / cols);
      const top = 46, bot = H - 26, pitch = (bot - top) / Math.max(1, rows - 1 || 1);
      for (let i = 0; i < n; i++) {
        const c = i % cols, r = Math.floor(i / cols);
        const x = W * (c ? 0.72 : 0.28), y = rows > 1 ? top + r * pitch : (top + bot) / 2;
        if (d.iolMaster) clamp(x, y, `${i + 1} C/Q`, null, `Port ${i + 1} — IO-Link C/Q (M12)`);
        else {
          const role = d.io === "di" ? "di" : d.io === "do" ? "do" : d.io === "ai" ? "ai" : d.io === "ao" ? "ao" : (i % 2 ? "do" : "di");
          clamp(x, y, `${d.ioLabel || "IO"}${i + 1}`, role, `${d.ioLabel || "I/O"} channel ${i + 1} (M${d.m12io ? 12 : 8})`);
        }
      }
      clamp(W * 0.5, H - 10, "⏚", "pe", "PE / shield");
      break;
    }
    case "supplybox": {
      clamp(W * 0.28, 14, "L", "ac", "L — AC line in");
      clamp(W * 0.5, 14, "N", "ac", "N — AC neutral in");
      clamp(W * 0.72, 14, "⏚", "pe", "PE — earth");
      clamp(W * 0.3, H - 10, "+", "p24", "+24 V DC output");
      clamp(W * 0.5, H - 10, "+", "p24", "+24 V DC output");
      clamp(W * 0.7, H - 10, "−", "gnd", "0 V DC output");
      break;
    }
    case "fusebox": {
      clamp(14, 14, "IN", "p24", "+24 V feed in");
      const n = d.ch || 4;
      for (let i = 0; i < n; i++) clamp(20 + i * ((W - 34) / Math.max(1, n - 1)), H - 10, String(i + 1), "p24", `Protected output ${i + 1}`);
      break;
    }
    case "breaker": {
      const p = d.poles || 1;
      for (let i = 0; i < p; i++) {
        const x = W * (0.5 + (i - (p - 1) / 2) * 0.28);
        clamp(x, 12, i === 0 && p > 1 ? "L1" : p === 1 ? "L" : `L${i + 1}`, "ac", "Line in");
        clamp(x, H - 12, p === 1 ? "T" : `T${i + 1}`, "ac", "Load out");
      }
      break;
    }
    case "disconnect": {
      ["L1", "L2", "L3"].forEach((l, i) => clamp(20 + i * ((W - 30) / 2), 12, l, "ac", `${l} — supply in`));
      ["T1", "T2", "T3"].forEach((l, i) => clamp(20 + i * ((W - 30) / 2), H - 12, l, "ac", `${l} — load out`));
      break;
    }
    case "valvebank": {
      if (d.netport) port(W - 16, 20, "X1", "m12net", "X1 — EtherCAT/fieldbus node (M12)");
      const n = d.ch || 5;
      for (let i = 0; i < n; i++) clamp(16 + i * ((W - 30) / Math.max(1, n - 1)), H - 10, `V${i + 1}`, "do", `Valve ${i + 1} solenoid — drive from DO / node`);
      clamp(W - 14, H - 10, "0V", "gnd", "0 V common");
      break;
    }
    case "scanner": {
      port(W / 2 - 16, H - 12, "NET", "m12net", "M12 — EtherCAT/config (D-coded)");
      clamp(W / 2 + 2, H - 12, "24V", "p24", "+24 V supply");
      clamp(W / 2 + 16, H - 12, "0V", "gnd", "0 V return");
      clamp(W / 2 + 30, H - 12, "O1", null, "OSSD1 — safety output → safe input");
      break;
    }
    case "linaxis": {
      port(16, H / 2, "OCT", "oct", "Motor cable to the drive (OCT/classic)");
      break;
    }
    case "box": {
      const n = d.ioconn || 4;
      for (let i = 0; i < n; i++) clamp(14 + i * ((W - 24) / Math.max(1, n - 1)), H - 10, String(i + 1), null, `Terminal ${i + 1}`);
      if (d.safety) { clamp(14, 14, "A1", "p24", "A1 — +24 V"); clamp(W - 14, 14, "A2", "gnd", "A2 — 0 V"); }
      break;
    }
    case "source": {
      // incoming supply feed — terminals along the bottom, wireable to
      // contactors / motors / PSUs / DC loads
      const y = H - 11;
      if (d.st === "3ph") {
        ["L1", "L2", "L3", "N"].forEach((lb, i) => clamp(W * (0.14 + i * 0.2), y, lb, "ac", `${lb} — 3-phase ${d.volt || ""}`));
        clamp(W * 0.94, y, "PE", "pe", "PE — protective earth");
      } else if (d.st === "1ph") {
        clamp(W * 0.3, y, "L", "ac", `L — line ${d.volt || ""}`);
        clamp(W * 0.5, y, "N", "ac", "N — neutral");
        clamp(W * 0.7, y, "PE", "pe", "PE — protective earth");
      } else {
        clamp(W * 0.3, y, "+", "p24", `+ DC ${d.volt || ""}`);
        clamp(W * 0.5, y, "−", "gnd", "− DC / 0 V");
        clamp(W * 0.7, y, "PE", "pe", "PE — protective earth");
      }
      break;
    }
    case "fan": case "cyl": case "echain": case "spool":
      break; // mechanical / accessory — no electrical points
    default: break; // accessories — no points
  }
  return { W, H, pts };
}

// what a connection point does — shown on hover

export const TS_MODS = [345, 475, 605, 735, 865];

// ELM layout (shared by pointGeom and ElmFace): plugs X1…Xn (push-in,
// 2 / 4 / 6 pins, channels split over columns), 4 mm sockets, BNC, LEMO,
// mini-TC sockets, the servo plugs or the E-bus supply plug
export function elmLayout(d, W) {
  const e = d.elm, top = 30, bot = TH - 30, pts = [], plugs = [], socks = [];
  const pin = (x, y, lb) => pts.push({ x, y, label: lb, size: 5, round: true, plug: true });
  if (e.kind === "plug") {
    const h = (bot - top) / e.plugs, pitch = Math.min(13, (h - 16) / e.pins);
    for (let p = 0; p < e.plugs; p++) {
      const y0 = top + p * h + (h - (e.pins * pitch + 8)) / 2, w = e.cols * 24 + 8;
      plugs.push({ x: 16, y: y0, w, h: e.pins * pitch + 8, lab: `X${p + 1}`, rows: e.pins, pitch });
      for (let c = 0; c < e.cols; c++) for (let k = 0; k < e.pins; k++) pin(16 + 12 + c * 24, y0 + 4 + k * pitch + pitch / 2, `X${p + 1}${e.cols > 1 ? "abcd"[c] : ""}.${k + 1}`);
    }
  } else if (e.kind === "drive") {
    const tot = e.plugs.reduce((a, n) => a + n, 0), gap = 13;
    const pitch = Math.min(13, (bot - top - 8 - e.plugs.length * (8 + gap)) / tot);
    let y = top + 4;
    e.plugs.forEach((n, p) => {
      const last = p === e.plugs.length - 1, hh = n * pitch + 8;
      if (last) y = bot - hh;
      plugs.push({ x: 16, y, w: 32, h: hh, lab: `X${p + 1}`, rows: n, pitch });
      for (let k = 0; k < n; k++) pin(16 + 12, y + 4 + k * pitch + pitch / 2, `X${p + 1}.${k + 1}`);
      y += hh + gap;
    });
  } else if (e.kind === "feed") {
    plugs.push({ x: 16, y: top + 4, w: 32, h: 34, lab: "X1", rows: 2, pitch: 13 });
    ["+", "−"].forEach((lb, k) => pin(28, top + 8 + k * 13 + 6.5, lb));
  } else {
    const n = d.ch || 1, h = (bot - top) / n, cx = (W - 30) / 2;
    for (let c = 0; c < n; c++) {
      const y0 = top + c * h;
      if (e.kind === "lab") {
        [["+", 0.32, "#C8262B"], ["−", 0.72, "#2A2D30"]].forEach(([s2, f, col]) => {
          socks.push({ kind: "lab", x: cx, y: y0 + h * f, col, lab: s2, ch: c + 1 });
          pts.push({ x: cx, y: y0 + h * f, label: `X${c + 1}${s2}`, bare: true, r: 11 });
        });
      } else {
        socks.push({ kind: e.kind, x: cx, y: y0 + h / 2, lab: `X${c + 1}` });
        pts.push({ x: cx, y: y0 + h / 2, label: `X${c + 1}`, bare: true, r: e.kind === "minitc" ? 10 : 14 });
      }
    }
  }
  return { pts, plugs, socks, top, bot };
}

