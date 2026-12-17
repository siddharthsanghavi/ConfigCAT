/* Wire and cable types: colour, width, and which are network cables (net)
 * with which plug (conn). Shared by the canvas, the net model and docs. */

// ec: EtherCAT-capable cable (gets a green glow; blinks yellow when the
// station carries Safety over EtherCAT / FSoE — i.e. safe I/O + a TwinSAFE
// Logic are both present, so the black-channel telegrams ride these cables)
export const WIRES = [
  { id: "rd",   name: "Red 0.75 mm² — +24 V DC",        stroke: "#C4262E", w: 2.6 },
  { id: "bk",   name: "Black 0.75 mm² — 0 V DC",        stroke: "#23262A", w: 2.6 },
  { id: "bu",   name: "Blue 0.75 mm² — 24 V signal (DI/DO)", stroke: "#2456C4", w: 2.6 },
  { id: "og",   name: "Orange 1.5 mm² — AC control",    stroke: "#E8781E", w: 2.8 },
  { id: "bulg", name: "Lt-Blue 0.75 mm² — jumper/bridge", stroke: "#7FA8E0", w: 2.6 },
  { id: "gnye", name: "GN/YE — protective earth",       stroke: "#1E8A3C", w: 3.2, gnye: true },
  { id: "sh",   name: "Gray shielded — analog/encoder pair", stroke: "#8D939A", w: 3.2, shield: true },
  // network / connector cabling (Beckhoff ZB/ZK pre-assembled cable families)
  { id: "cat5e", name: "EtherCAT Cat.5e RJ45 (ZB9010)", stroke: "#1F9D4D", w: 3.6, net: "eth", conn: "rj45", ec: true },
  { id: "cat6a", name: "Ethernet Cat.6A RJ45 (ZB9020)", stroke: "#E3C51E", w: 3.6, net: "eth", conn: "rj45" },
  { id: "ecm12", name: "EtherCAT M12 D-coded (ZK1090-3131)", stroke: "#177A52", w: 3.6, net: "eth", conn: "m12", ec: true },
  { id: "ecm12rj", name: "EtherCAT M12↔RJ45 cord (ZK1090-3191)", stroke: "#2C8A5E", w: 3.6, net: "eth", conn: "m12", ec: true },
  { id: "ecm8", name: "EtherCAT M8 4-pin cable", stroke: "#147047", w: 3.4, net: "eth", conn: "m8", ec: true },
  { id: "ecm8rj", name: "EtherCAT M8↔RJ45 cord", stroke: "#2A8257", w: 3.4, net: "eth", conn: "m8", ec: true },
  { id: "ecp",  name: "EtherCAT P — power over EtherCAT, M8 (ZK700x)", stroke: "#0F7A3D", w: 4.0, net: "eth", conn: "m8", ec: true },
  { id: "ecm8m12", name: "EtherCAT M8↔M12 D-coded cord", stroke: "#1A7550", w: 3.5, net: "eth", conn: "m8", ec: true },
  { id: "ecb23", name: "EtherCAT + 24 V hybrid cable, B23 ENP", stroke: "#0D5E3A", w: 5.0, net: "eth", conn: "m12", ec: true },
  { id: "ecb17", name: "EtherCAT + power hybrid cable, B17 ENP", stroke: "#0D5E3A", w: 4.6, net: "eth", conn: "m12", ec: true },
  { id: "axb", name: "AX bridge — quick connection between AX8000 modules (24 V, DC link, EtherCAT)", stroke: "#2B2F33", w: 6.0, net: "eth", conn: "plug", ec: true },
  { id: "fog",  name: "Glass fiber duplex — SC (ZK109x)", stroke: "#12A5C6", w: 3.2, net: "fo", conn: "sc", ec: true },
  { id: "pofd", name: "POF duplex — versatile link",    stroke: "#F07820", w: 3.2, net: "fo", conn: "vl", ec: true },
  { id: "oct",  name: "OCT motor cable — One Cable Technology (ZK4500 / ZK4704 / ZK4800)", stroke: "#F08A1D", w: 4.2, net: "oct", conn: "m12" },
  { id: "m8s",  name: "M8 3-pin sensor cable (ZK2000-2xxx)", stroke: "#7A5CC4", w: 2.8, conn: "m8" },
  { id: "m12s", name: "M12 A-coded sensor/IO-Link (ZK2000-5xxx)", stroke: "#3E8E8E", w: 3.0, conn: "m12" },
  { id: "m12p", name: "M12 L-coded 24 V power (ZK2020)", stroke: "#6E3B3B", w: 3.6, conn: "m12" },
  // PC / panel connections
  { id: "usb",  name: "USB 3.0 cable",                  stroke: "#1273B8", w: 3.4, net: "usb",  conn: "plug" },
  { id: "hdmi", name: "HDMI cable",                     stroke: "#3A3F47", w: 3.8, net: "hdmi", conn: "plug" },
  { id: "dp",   name: "DisplayPort cable",              stroke: "#5A616C", w: 3.8, net: "dp",   conn: "plug" },
  { id: "cpl4", name: "CP-Link 4 — panel link over Cat.6A (CU8803)", stroke: "#C9A227", w: 3.6, net: "dp", conn: "rj45" },
  { id: "dvi",  name: "DVI-D cable",                    stroke: "#8A8F98", w: 3.8, net: "dvi",  conn: "plug" },
  // fieldbus / serial cabling on the EL6xxx connectors (board 06)
  { id: "fbus", name: "Fieldbus cable — D-sub 9 / DeviceNet plug (PROFIBUS, CAN, serial)", stroke: "#8E44AD", w: 3.4, net: "bus", conn: "dsub" },
];
export const wireById = Object.fromEntries(WIRES.map((w) => [w.id, w]));
