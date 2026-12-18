/* Scenes for scripts/shots/shoot.mjs -- see that file for the step vocabulary.
 *
 * Point labels come from the app itself; list them for any scene with
 *   npm run shots -- --labels <scene>
 * Coordinates for free-placed devices are canvas pixels.
 */

const M = "−"; // the app labels negative/0 V points with a real minus sign

const rail = (id, catIds, uidPrefix, start = 1) => ({
  id,
  items: catIds.map((catId, i) => ({ uid: `${uidPrefix}${start + i}`, catId })),
});

// ---- a realistic two-station pick-and-place cell ---------------------------------
// Station 1 carries the I/O and the TwinSAFE group (EL1904 / EL2904 with an EL6910
// logic, so FSoE is complete); EK1110 hands the EtherCAT line to station 2, which
// continues through the servo drive, an IP67 box and a valve terminal. Field
// devices sit in the free band right of rail 2, bottom-aligned on its DIN rail.
export const CELL = {
  name: "Line 3 · Pick & place cell",
  rails: [
    rail("r1", ["EK1100", "EL1008", "EL1008", "EL2008", "EL3004", "EL4004", "EL9410",
      "EL1904", "EL2904", "EL6910", "EK1110", "EL9011"], "u", 1),
    rail("r2", ["EK1101-0010", "EL1809", "EL2809", "EL9011"], "u", 20),
  ],
  free: [
    { uid: "f1", catId: "SOURCE-DC24", x: 392, y: 610 },
    { uid: "f2", catId: "AX5103", x: 474, y: 440 },
    { uid: "f3", catId: "AM8031", x: 708, y: 488 },            // its cable drops at x = 985
    { uid: "f4", catId: "BANNER-QS18", x: 1012, y: 578 },
    { uid: "f6", catId: "EATON-M22-ESTOP", x: 1070, y: 594 },
    { uid: "f7", catId: "BANNER-TL50", x: 1136, y: 560 },
    { uid: "f8", catId: "EP2338-0001", x: 628, y: 412 },
    { uid: "f9", catId: "SMC-EX600", x: 1010, y: 60 },         // above, right of rail 1
  ],
  wires: [],
};

// every one of these goes through the app's own wire tool, which picks the cable
export const CELL_WIRES = [
  [["f1", "+"], ["u1", "24V"]],          // 24 V feed to both couplers
  [["f1", M], ["u1", "0V"]],
  [["f1", "+"], ["u20", "24V"]],
  [["f1", M], ["u20", "0V"]],
  [["u11", "OUT"], ["u20", "X1"]],       // EtherCAT: station 1 -> station 2 ->
  [["u20", "X2"], ["f2", "X04"]],         //   servo drive -> IP67 box -> valve terminal
  [["f2", "X05"], ["f8", "X40"]],
  [["f8", "X41"], ["f9", "X1"]],
  [["f2", "OCT"], ["f3", "OCT"]],        // one-cable motor connection
  [["f4", "BK"], ["u21", "1"]],          // sensor -> digital input
  [["u22", "1"], ["f7", "R"]],           // digital outputs -> stack light
  [["u22", "2"], ["f7", "Y"]],
  [["u22", "3"], ["f7", "G"]],
  [["u8", "1"], ["f6", "11"]],           // e-stop: EL1904 clock out 1 -> NC 11-12 -> safe input 1
  [["f6", "12"], ["u8", "2"]],
  [["u8", "5"], ["f6", "21"]],           //   clock out 2 -> NC 21-22 -> safe input 2
  [["f6", "22"], ["u8", "6"]],
];

// ---- topology: every rule the network view knows ---------------------------------
const TOPO = {
  name: "Topology walkthrough",
  rails: [
    rail("r1", ["EK1100", "EL1008", "EL2008", "EK1122", "EL9410", "EK1110", "EL9011"], "t", 1),
    rail("r2", ["EK1101-0010", "EL1904", "EL2904", "EL6910", "EL9011"], "t", 20),
    rail("r3", ["PS1011-2410-0000", "EL1008", "EL9011"], "t", 30),   // no coupler: off the network
  ],
  free: [
    { uid: "g1", catId: "ABB-ACS355", x: 60, y: 900 },
    { uid: "g2", catId: "BALLUFF-IO-Link-Master", x: 200, y: 900 },
    { uid: "g3", catId: "EP2338-0001", x: 330, y: 900 },
  ],
  wires: [],
};

// ---- validation: three distinct problems whose messages all fit the panel's ---------
// 190 px issue list (the stranded-terminal and TwinSAFE messages run ~6 lines each)
export const BROKEN = {
  name: "Station with problems",
  rails: [
    // a terminal placed after the EK1110 extension
    rail("r1", ["EK1100", "EL2008", "EK1110", "EL3004", "EL9011"], "b", 1),
    // a condition-monitoring station drawing 2050 mA from a 2000 mA coupler
    rail("r2", ["EK1100", "EL1008", "EL1008", "EL2008", "EL2008", "EL3174", "EL3174", "EL3174",
      "EL3174", "EL3632", "EL3632", "EL3681", "EL6614", "EL9011"], "b", 20),
    // a station with no end cover
    rail("r3", ["EK1100", "EL1008"], "b", 40),
  ],
  free: [],
  wires: [],
};

// ---- a small design for showing an ETG-directory part in the inspector -------------
const ETG_PART = {
  name: "Directory part",
  rails: [rail("r1", ["EK1100", "EL1008", "EL9011"], "e", 1)],
  free: [{ uid: "e10", catId: "ABB-ACS355", x: 300, y: 380 }],
  wires: [],
};

// ---- earlier saves for the library dialog (the cell itself is saved live) ----------
const day = (d, h) => new Date(Date.UTC(2026, 9, d, h, 15)).toISOString();
const saved = (id, name, savedAt, rails, free = []) =>
  [id, { id, name, savedAt, doc: { name, rails, free, wires: [] } }];
const LIBRARY = Object.fromEntries([
  saved("p2", "Palletiser safety upgrade", day(26, 10),
    [rail("r1", ["EK1100", "EL1904", "EL2904", "EL6910", "EL9011"], "s", 1)]),
  saved("p3", "Conveyor 4 · remote I/O", day(24, 14),
    [rail("r1", ["EK1101-0010", "EL1809", "EL2809", "EL9011"], "c", 1)],
    [{ uid: "c10", catId: "EP2338-0001", x: 300, y: 380 }]),
  saved("p4", "Test bench (spare)", day(19, 9),
    [rail("r1", ["EK1100", "EL3004", "EL4004", "EL9011"], "x", 1)]),
]);

// ---- servo drives: an AX8000 row on its bridge, an AX5000 and an AX1000 ------------
const DRIVES = {
  name: "Servo drives",
  rails: [rail("r1", ["EK1100", "EL1008", "EL9011"], "v", 1)],
  free: [
    { uid: "d0", catId: "SOURCE-DC24", x: 60, y: 720 },
    { uid: "d1", catId: "AX8620", x: 240, y: 440 },
    { uid: "d2", catId: "AX8108", x: 360, y: 440 },
    { uid: "d3", catId: "AX8206", x: 480, y: 440 },
    { uid: "d4", catId: "AX5203", x: 660, y: 440 },
    { uid: "d5", catId: "AX1203-1101-0000", x: 870, y: 440 },
    { uid: "d6", catId: "AM8031", x: 1040, y: 560 },
  ],
  wires: [],
};
const DRIVE_WIRES = [
  [["d0", "+"], ["d1", "24V"]], [["d0", M], ["d1", "0V"]],
  [["v1", "X2"], ["d1", "X04"]],
  [["d1", "AX-Bridge OUT"], ["d2", "AX-Bridge IN"]], [["d2", "AX-Bridge OUT"], ["d3", "AX-Bridge IN"]],
  [["d1", "X05"], ["d4", "X04"]], [["d4", "X05"], ["d5", "X04"]],
  [["d3", "OCT2"], ["d6", "OCT"]],
];

// ---- a motor starter: breaker, contactor and overload relay ---------------------------
const STARTER = {
  name: "Motor starter",
  rails: [rail("r1", ["EK1100", "EL1008", "EL2008", "EL9011"], "v", 1)],
  free: [
    { uid: "g0", catId: "SOURCE-3P400", x: 60, y: 520 },
    { uid: "g1", catId: "SIEMENS-3RV2011", x: 300, y: 440 },
    { uid: "g2", catId: "SIEMENS-3RT2015", x: 480, y: 440 },
    { uid: "g3", catId: "SIEMENS-3RU21", x: 480, y: 590 },
    { uid: "g4", catId: "SOURCE-DC24", x: 680, y: 620 },
  ],
  wires: [],
};
const STARTER_WIRES = [
  ...["L1", "L2", "L3"].flatMap((l, i) => [[["g0", l], ["g1", l]], [["g1", `T${i + 1}`], ["g2", l]], [["g2", `T${i + 1}`], ["g3", l]]]),
  [["g4", "+"], ["g3", "95"]], [["g3", "96"], ["g2", "A1"]],
  [["g4", M], ["g3", "A2"]], [["g3", "A2 pin"], ["g2", "A2"]],
  [["g3", "14/22 pin"], ["g2", "14"]],
];

// ---- other starters: reversing assembly, soft starter, S2 contactor ----------------------
const STARTERS = {
  name: "Starters",
  rails: [rail("r1", ["EK1100", "EL1008", "EL2008", "EL9011"], "v", 1)],
  free: [
    { uid: "g0", catId: "SOURCE-3P400", x: 40, y: 480 },
    { uid: "g1", catId: "SIEMENS-5SL6", variant: "3", x: 250, y: 450 },
    { uid: "g2", catId: "SIEMENS-3RA23", x: 420, y: 470 },
    { uid: "g3", catId: "SIEMENS-3RW30", variant: "25A", x: 650, y: 440 },
    { uid: "g4", catId: "SIEMENS-3RT2035", x: 800, y: 440 },
    { uid: "g5", catId: "SIEMENS-3LD", x: 960, y: 450 },
    { uid: "g6", catId: "SOURCE-DC24", x: 300, y: 650 },
  ],
  wires: [],
};
const STARTERS_WIRES = [
  ...["L1", "L2", "L3"].flatMap((l, i) => [[["g0", l], ["g1", l]], [["g1", `T${i + 1}`], ["g2", l]]]),
  [["g6", "+"], ["g2", "22/Q11"]], [["g6", M], ["g2", "A2"]],
  [["g6", "+"], ["g3", "A1"]], [["g6", M], ["g3", "A2"]], [["g3", "A1"], ["g3", "1"]],
];

// ---- the scenes ------------------------------------------------------------------------
export const SCENES = [
  {
    name: "starter",
    doc: STARTER,
    viewport: { width: 1500, height: 1190 },
    steps: [
      { wires: STARTER_WIRES },
      { expect: { wires: STARTER_WIRES.length } },
      { press: "▶ Simulate" },
      { shot: { name: "starter", region: "canvas",
        caption: "A motor starter in Simulate: breaker, contactor and overload relay, drawn to scale" } },
    ],
  },
  {
    name: "starters",
    doc: STARTERS,
    viewport: { width: 1680, height: 1190 },
    steps: [
      { wires: STARTERS_WIRES },
      { expect: { wires: STARTERS_WIRES.length } },
      { press: "▶ Simulate" },
      { shot: { name: "starters", region: "canvas",
        caption: "Reversing assembly running in reverse, soft starter, S2 contactor and main switch, drawn to scale" } },
    ],
  },
  {
    name: "drives",
    doc: DRIVES,
    viewport: { width: 1860, height: 1200 },
    steps: [
      { wires: DRIVE_WIRES },
      { expect: { wires: DRIVE_WIRES.length } },
      { shot: { name: "drives", region: "canvas",
        caption: "Servo drives: AX8000 modules joined by the AX bridge, an AX5000 and an AX1000, with their undersides folded down" } },
    ],
  },
  {
    name: "hero",
    doc: CELL,
    // the canvas grows to the rightmost device + 90 px; 1840 lets all of it show
    viewport: { width: 1840, height: 1000 },
    steps: [
      { wires: CELL_WIRES },
      { expect: { wires: CELL_WIRES.length } },
      { select: "f2" },
      { shot: { name: "hero", region: "viewport",
        caption: "A wired two-station cell: TwinSAFE group, EtherCAT chained through a servo drive, IP67 box and valve terminal" } },
    ],
  },
  {
    name: "wiring",
    doc: CELL,
    viewport: { width: 1840, height: 490 },            // short: just rail 2 and its devices
    steps: [
      { wires: CELL_WIRES.slice(0, 13) },
      { pending: ["u22", "4"] },                       // half-made: tool shows its prompt
      { scroll: { region: "canvas", y: 420 } },         // bring rail 2 under the tool bar
      { expect: { text: /^From EL2809/ } },
      { shot: { name: "wiring", region: "stage",
        caption: "Wire tool mid-connection — press two points and the right cable is chosen for you" } },
    ],
  },
  {
    name: "topology",
    doc: TOPO,
    viewport: { width: 900, height: 1400 },             // narrow: the modal hugs the drawing
    steps: [
      { press: "Topology" },
      { expect: { text: "Not on the E-bus" } },
      { shot: { name: "topology", region: "modal",
        caption: "EtherCAT topology in the style of TwinCAT: E-bus and RJ45 links, a junction drop line, and devices that are not on the network" } },
    ],
  },
  {
    name: "topology-cabled",
    doc: CELL,
    viewport: { width: 900, height: 1500 },
    steps: [
      { wires: CELL_WIRES },
      { wireMode: false },
      { press: "Topology" },
      { expect: { text: "follows the EtherCAT cables" } },
      { expect: { text: "Expected WKC" } },
      { shot: { name: "topology-cabled", region: "modal",
        caption: "Topology built from the drawn cables: station 1, station 2, then the servo drive, IP67 box and valve terminal in cable order" } },
    ],
  },
  {
    name: "panel",
    doc: CELL,
    viewport: { width: 1400, height: 1000 },
    steps: [
      { wires: CELL_WIRES },
      { wireMode: false },
      { press: "Panel" },
      { expect: { text: "✓ Fits" } },
      { expect: { text: "On the door" } },
      { shot: { name: "panel", region: "[data-testid=\"panel-view\"]",
        caption: "Panel view: the rails to scale on a Rittal AX mounting plate with wiring ducts and glands, and the door with its operators" } },
    ],
  },
  {
    name: "panels",
    doc: CELL,
    viewport: { width: 1500, height: 1100 },
    steps: [
      { wires: CELL_WIRES },
      { wireMode: false },
      { press: "Panel" },
      { press: "+ Add panel" },
      { expect: { text: "CP-2 · 0 rails" } },
      { clickTestId: "panel-rail-1" },
      { expect: { text: "CP-2 · 1 rail" } },
      { expect: { text: "→ CP-1" } },
      { shot: { name: "panels", region: "main",
        caption: "Several panels in one system: CP-2 holds rail 2, and the cable back to CP-1 leaves through its own gland" } },
    ],
  },
  {
    name: "diagram",
    doc: CELL,
    viewport: { width: 2400, height: 1000 },            // wide: the whole diagram, no scrolling
    steps: [
      { wires: CELL_WIRES },
      { wireMode: false },
      { press: "Diagram" },
      { expect: { text: "Device-to-device overview" } },
      { shot: { name: "diagram", region: "modal",
        caption: "Electrical connection diagram, exportable as PDF with a cable schedule" } },
    ],
  },
  {
    name: "simulate",
    doc: CELL,
    viewport: { width: 1840, height: 1260 },            // tall: the sim panel docks under the canvas
    steps: [
      { wires: CELL_WIRES },
      { wire: [["f1", "+"], ["u20", "+"]] },          // the cell feeds only Us; outputs switch Up
      { wire: [["f1", M], ["u20", M]] },
      { wire: [["f7", "C"], ["f1", M]] },             // the stack light's common, or no lamp can light
      { wireMode: false },
      { press: "▶ Simulate" },
      { expect: { text: "PLC RUN" } },
      { actuate: "f4" },                                // the sensor sees its target
      { wait: 400 },
      { shot: { name: "simulate", region: "viewport",
        caption: "Simulate: a TwinCAT master runs the I/O check program; the sensor lights its input LED, the stack light follows the output" } },
    ],
  },
  {
    name: "ladder",
    doc: { ...CELL, plc: { lang: "LD", ld: [
      { id: "e1", comment: "", elements: [{ id: "e2", op: "XIC", ops: ["Term13_In1"] }, { id: "e3", op: "OTE", ops: ["Term14_Out3"] }] },
      { id: "e4", comment: "", elements: [{ id: "e5", op: "XIO", ops: ["Term13_In1"] }, { id: "e6", op: "OTE", ops: ["Term14_Out1"] }] },
    ] } },
    viewport: { width: 1840, height: 1260 },
    steps: [
      { wires: CELL_WIRES },
      { wire: [["f1", "+"], ["u20", "+"]] },
      { wire: [["f1", M], ["u20", M]] },
      { wire: [["f7", "C"], ["f1", M]] },
      { wireMode: false },
      { press: "▶ Simulate" },
      { expect: { text: "PLC RUN" } },
      { press: "Program (LD)" },
      { expect: { text: "Loaded and running." } },
      { actuate: "f4" },
      { wait: 400 },
      { shot: { name: "ladder", region: "viewport",
        caption: "Ladder MAIN: the photo-eye's input energises rung 0 (green lamp on) and opens rung 1 (red lamp off); power flow is drawn live" } },
    ],
  },
  {
    name: "fbd",
    doc: { ...CELL, plc: { lang: "FBD", fbd: [
      { id: "f1", type: "VAR_IN", x: 40, y: 40, tag: "Term13_In1", ins: {} },
      { id: "f2", type: "VAR_OUT", x: 440, y: 30, tag: "Term14_Out3", ins: { IN: { src: { b: "f1", p: "OUT" }, lit: "", inv: false } } },
      { id: "f3", type: "NOT", x: 240, y: 120, tag: "", ins: { IN: { src: { b: "f1", p: "OUT" }, lit: "", inv: false } } },
      { id: "f4", type: "VAR_OUT", x: 440, y: 130, tag: "Term14_Out1", ins: { IN: { src: { b: "f3", p: "OUT" }, lit: "", inv: false } } },
    ] } },
    viewport: { width: 1840, height: 1260 },
    steps: [
      { wires: CELL_WIRES },
      { wire: [["f1", "+"], ["u20", "+"]] },
      { wire: [["f1", M], ["u20", M]] },
      { wire: [["f7", "C"], ["f1", M]] },
      { wireMode: false },
      { press: "▶ Simulate" },
      { expect: { text: "PLC RUN" } },
      { press: "Program (FBD)" },
      { expect: { text: "Loaded and running." } },
      { actuate: "f4" },
      { wait: 400 },
      { shot: { name: "fbd", region: "viewport",
        caption: "FBD MAIN: the photo-eye input drives the green lamp directly and the red lamp through a NOT; live values on the wires" } },
    ],
  },
  {
    name: "sfc",
    doc: { ...CELL, plc: { lang: "SFC", sfc: {
      steps: [
        { id: "s1", name: "Idle", initial: true, actions: [{ q: "N", target: "Term14_Out1" }] },
        { id: "s2", name: "PartSeen", initial: false, actions: [{ q: "N", target: "Term14_Out3" }] },
      ],
      transitions: [
        { id: "s3", from: "s1", to: "s2", cond: "Term13_In1" },
        { id: "s4", from: "s2", to: "s1", cond: "NOT Term13_In1" },
      ] } } },
    viewport: { width: 1840, height: 1260 },
    steps: [
      { wires: CELL_WIRES },
      { wire: [["f1", "+"], ["u20", "+"]] },
      { wire: [["f1", M], ["u20", M]] },
      { wire: [["f7", "C"], ["f1", M]] },
      { wireMode: false },
      { press: "▶ Simulate" },
      { expect: { text: "PLC RUN" } },
      { press: "Program (SFC)" },
      { expect: { text: "Loaded and running." } },
      { actuate: "f4" },
      { wait: 400 },
      { shot: { name: "sfc", region: "viewport",
        caption: "SFC MAIN: the photo-eye moves the chart from Idle (red lamp) to PartSeen (green lamp); the active step is highlighted live" } },
    ],
  },
  {
    name: "faults",
    doc: { ...CELL, sim: { faults: [{ kind: "stuckOn", uid: "f4" }] } },
    viewport: { width: 1840, height: 1260 },
    steps: [
      { wires: CELL_WIRES },
      { wire: [["f1", "+"], ["u20", "+"]] },
      { wire: [["f1", M], ["u20", M]] },
      { wire: [["f7", "C"], ["f1", M]] },
      { wireMode: false },
      { press: "▶ Simulate" },
      { expect: { text: "PLC RUN" } },
      { force: ["u22", "2"] },
      { expect: { text: "forced ON" } },
      { select: "u22" },
      { expect: { text: "Live tags" } },
      { press: "Faults" },
      { expect: { text: "Sensor stuck on: BANNER-QS18" } },
      { wait: 400 },
      { shot: { name: "faults", region: "viewport",
        caption: "Fault injection: the photo-eye is stuck on, so its input reads 1 with nothing in front of it; output 2 is forced on from the canvas (right-click), so the amber lamp lights" } },
    ],
  },
  {
    name: "trace",
    doc: CELL,
    viewport: { width: 1840, height: 1260 },
    steps: [
      { wires: CELL_WIRES },
      { wireMode: false },
      { press: "⌖ Trace signal" },
      { probe: ["f4", "BK"] },
      { expect: { text: "%IX" } },
      { wait: 300 },
      { shot: { name: "trace", region: "viewport",
        caption: "Signal trace: click the photo-eye's output and its conductor lights up through to the EL1008 input, with the process-image address and tag" } },
    ],
  },
  {
    name: "checkout",
    doc: { ...CELL, checkout: { "u21:1": { res: "pass", at: "2026-12-12 09:14" }, "u22:1": { res: "pass", at: "2026-12-12 09:16" }, "u22:2": { res: "fail", note: "amber lamp dim, check wiring", at: "2026-12-12 09:17" } } },
    viewport: { width: 1840, height: 1260 },
    steps: [
      { wires: CELL_WIRES },
      { wireMode: false },
      { press: "▶ Simulate" },
      { expect: { text: "PLC RUN" } },
      { press: "I/O checkout" },
      { expect: { text: "Force ON" } },
      { press: "Force ON" },
      { wait: 400 },
      { shot: { name: "checkout", region: "[data-testid=\"checkout\"]",
        caption: "I/O checkout: every channel with its address, tag and field wiring; inputs live, outputs forced from the row, pass / fail and notes saved with the project" } },
    ],
  },
  {
    name: "aml",
    doc: CELL,
    viewport: { width: 1840, height: 1000 },
    steps: [
      { wires: CELL_WIRES },
      { wireMode: false },
      { press: "AML" },
      { expect: { text: "AutomationML export" } },
      { wait: 300 },
      { shot: { name: "aml", region: "[data-testid=\"aml\"]",
        caption: "AutomationML export: the stations, slots, cables, channels and PLC variables of the drawing in the format TwinCAT 3 and EPLAN import" } },
    ],
  },
  {
    name: "psu",
    doc: { name: "Power supplies", wires: [], free: [], rails: [
      rail("r1", ["PS1111-2402-0002", "PS1111-2403-0000", "PS1111-2403-0002", "PS1061-2405-0000", "PS1021-2405-0000", "PS1061-2410-0000", "PS1011-2410-0000", "PS1061-2420-0000", "PS1011-2420-0000"], "a"),
      rail("r2", ["PS2001-2405-0000", "PS2001-2410-0000", "PS2001-4810-0000", "PS2031-2410-0000", "PS2001-2420-0000", "PS2001-2410-1001", "PS2001-4810-1001", "PS2001-2420-1001"], "b"),
      rail("r3", ["PS3001-2410-0001", "PS3031-4810-0001", "PS3001-2420-0001", "PS3011-4820-0000", "PS3031-2420-0001", "PS3031-4820-0000"], "c"),
      rail("r4", ["PS3011-2440-0000", "PS3031-2440-0000", "PS9711-2410-0000", "PS9731-2410-0000", "PS9771-2440-0000"], "e"),
    ] },
    viewport: { width: 2400, height: 1900 },
    steps: [
      { wait: 300 },
      { shot: { name: "psu", region: "stage",
        caption: "Beckhoff PS power supplies (board 09): PS1000, PS2000 (incl. EtherCAT -1001), PS3000 and PS9700 DC/DC, at their real widths" } },
    ],
  },
  {
    name: "epbox",
    doc: { name: "EtherCAT Box", rails: [rail("r1", ["EK1100", "EL9011"], "a")], wires: [], free: [
      { uid: "e1", catId: "EP1008-0001", x: 40, y: 460 },
      { uid: "e2", catId: "EP1018-0001", x: 140, y: 460 },
      { uid: "e3", catId: "EP2008-0002", x: 240, y: 460 },
      { uid: "e4", catId: "EP2338-0001", x: 340, y: 460 },
      { uid: "e5", catId: "EP3174-0002", x: 440, y: 460 },
      { uid: "e6", catId: "EP3182-1002", x: 540, y: 460 },
      { uid: "e7", catId: "EP4174-0002", x: 640, y: 460 },
      { uid: "e8", catId: "EP5151-0002", x: 740, y: 460 },
      { uid: "e9", catId: "EP7041-0002", x: 840, y: 460 },
      { uid: "e10", catId: "EPP2334-0061", x: 940, y: 460 },
      { uid: "e11", catId: "EP1809-0021", x: 40, y: 860 },
      { uid: "e12", catId: "EP2809-0021", x: 212, y: 860 },
      { uid: "e13", catId: "EP6224-2022", x: 384, y: 860 },
      { uid: "e14", catId: "EP7211-0034", x: 556, y: 860 },
      { uid: "e15", catId: "EQ2339-0022", x: 1040, y: 460 },
      { uid: "e16", catId: "EP7402-0057", x: 744, y: 860 },
    ] },
    viewport: { width: 1800, height: 1500 },
    steps: [
      { wait: 300 },
      { shot: { name: "epbox", region: "stage",
        caption: "Beckhoff EtherCAT Box IP67 (board 10): 30, 60 and 72 mm housings to scale, EtherCAT IN / OUT at the top, US / UP at the bottom" } },
    ],
  },
  {
    name: "bench",
    doc: CELL,
    viewport: { width: 1840, height: 1100 },
    steps: [
      { press: "Starter benches" },
      { expect: { text: "Bench 2 · Conveyor cell" } },
      { wait: 200 },
      { shot: { name: "benches", region: "[data-testid=\"benches\"]", caption: "Starter benches: wired, programmed trainer templates" } },
      { press: "Open" },
      { expect: { text: "Opened Bench 1" } },
      { press: "▶ Simulate" },
      { expect: { text: "PLC RUN" } },
      { actuate: "b1" },
      { wait: 600 },
      { shot: { name: "bench", region: "viewport",
        caption: "Bench 1 running: Start pressed, the program latches Run, pilot lamp 1 and the amber light come on" } },
    ],
  },
  {
    name: "workorder",
    doc: CELL,
    viewport: { width: 1840, height: 1100 },
    steps: [
      { press: "Starter benches" },
      { expect: { text: "WO-102" } },
      { clickTestId: "wo-start-wo2" },
      { expect: { text: "WO-102" } },
      { press: "▶ Simulate" },
      { expect: { text: "PLC RUN" } },
      { press: "Work order" },
      { expect: { text: "0 of 1 found" } },
      { actuate: "b1" },
      { wait: 600 },
      { shot: { name: "workorder", region: "viewport",
        caption: "Work order WO-102: the belt won't start; the trainee has the symptom, a timer and a report form, the fault stays hidden" } },
    ],
  },
  {
    name: "loto",
    doc: CELL,
    viewport: { width: 1840, height: 1100 },
    steps: [
      { press: "Starter benches" },
      { clickTestId: "wo-start-wo5" },
      { expect: { text: "WO-105" } },
      { press: "▶ Simulate" },
      { expect: { text: "PLC RUN" } },
      { press: "Work order" },
      { expect: { text: "Score 100" } },
      { actuate: "q1" },
      { wait: 400 },
      { press: "Lock off" },
      { wait: 400 },
      { expect: { text: "Remove lock" } },
      { shot: { name: "loto", region: "viewport",
        caption: "WO-105 under lockout: Q1 opened and locked, the station is dead; next, prove dead with the meter" } },
    ],
  },
  {
    name: "hmi",
    doc: CELL,
    viewport: { width: 1840, height: 1100 },
    steps: [
      { press: "Starter benches" },
      { press: "Open" },
      { expect: { text: "Opened Bench 1" } },
      { press: "▶ Simulate" },
      { expect: { text: "PLC RUN" } },
      { press: "HMI" },
      { expect: { text: "Running" } },
      { pointer: "[data-hmi=\"h1\"]" },
      { wait: 700 },
      { shot: { name: "hmi", region: "viewport",
        caption: "Bench 1 with its HMI: Start pressed on the panel, Run latched, the pilot lamp, the amber light and the start counter follow" } },
    ],
  },
  {
    name: "machine",
    doc: CELL,
    viewport: { width: 1840, height: 1100 },
    steps: [
      { press: "Starter benches" },
      { clickTestId: "bench-open-conveyor" },
      { expect: { text: "Opened Bench 2" } },
      { press: "▶ Simulate" },
      { expect: { text: "PLC RUN" } },
      { press: "Machine" },
      { expect: { text: "kicked off" } },
      { actuate: "b1" },
      { wait: 7600 },
      { shot: { name: "machine", region: "[data-testid=\"machine\"]",
        caption: "Bench 2's conveyor: the belt runs on the K1 contactor, parts block the photo-eyes as they pass, and the Y1 pusher kicks each one off at the end" } },
    ],
  },
  {
    name: "meter",
    doc: CELL,
    viewport: { width: 1840, height: 1260 },
    steps: [
      { wires: CELL_WIRES },
      { wire: [["f1", "+"], ["u20", "+"]] },
      { wire: [["f1", M], ["u20", M]] },
      { wire: [["f7", "C"], ["f1", M]] },
      { wireMode: false },
      { press: "▶ Simulate" },
      { expect: { text: "PLC RUN" } },
      { press: "Multimeter" },
      { probe: ["u20", "+"] },
      { probe: ["u20", "−"] },
      { expect: { text: "24.00" } },
      { wait: 300 },
      { shot: { name: "meter", region: "viewport",
        caption: "Multimeter: probes on the EK1100's Up supply read 24 V DC; the panel also logs a live-dead-live test" } },
    ],
  },
  {
    name: "scope",
    doc: CELL,
    viewport: { width: 1840, height: 1260 },
    steps: [
      { wires: CELL_WIRES },
      { wire: [["f1", "+"], ["u20", "+"]] },
      { wire: [["f1", M], ["u20", M]] },
      { wire: [["f7", "C"], ["f1", M]] },
      { wireMode: false },
      { press: "▶ Simulate" },
      { expect: { text: "PLC RUN" } },
      { press: "Oscilloscope" },
      { press: "Point" },
      { probe: ["f4", "BK"] },
      { wait: 300 }, { actuate: "f4" }, { wait: 250 }, { actuate: "f4" }, { wait: 300 },
      { actuate: "f4" }, { wait: 200 }, { actuate: "f4" }, { wait: 250 },
      { shot: { name: "scope", region: "viewport",
        caption: "Oscilloscope: CH1 on the photo-eye's output while it sees, loses and sees its target" } },
    ],
  },
  {
    name: "cable-move",
    doc: CELL,
    steps: [
      { wires: CELL_WIRES },
      { wireMode: false },
      { moveCableHold: [["u20", "X1"], ["u1", "X2"]] },   // the RJ45 patch cable into station 2 picked up, over the EK1100's free X2
      { shot: { name: "cable-move", region: "canvas",
        caption: "Moving a cable: pick a plug up off its port; the free ports it fits are ringed and the plug snaps in" } },
    ],
  },
  {
    name: "cable-move-done",
    doc: CELL,
    steps: [
      { wires: CELL_WIRES },
      { wireMode: false },
      { moveCable: [["u20", "X1"], ["u1", "X2"]] },
      { expect: { text: "moved to" } },
    ],
  },
  {
    name: "catalogue",
    doc: CELL,
    steps: [
      { press: "Browse the catalogue" },
      { wait: 500 },
      { shot: { name: "catalogue-overview", region: "viewport", caption: "Catalogue: every category with a picture" } },
      { clickTestId: "cat-beckhoff-boxd" },
      { wait: 600 },
      { shot: { name: "catalogue", region: "viewport", caption: "Catalogue page: parts with picture and short description" } },
      { clickTestId: "catpart-EP1008-0001" },
      { wait: 400 },
      { shot: { name: "catalogue-part", region: "viewport", caption: "One part: large picture, data, connections" } },
    ],
  },
  {
    name: "palette",
    doc: CELL,
    steps: [
      { expand: ["!Couplers & Junctions", "Panels & HMI"] },
      { shot: { name: "palette", region: "palette", maxHeight: 720,
        caption: "Palette by company, then category" } },
    ],
  },
  {
    name: "search",
    doc: CELL,
    steps: [
      { search: "AX8" },
      { expect: { text: "BECKHOFF-AX8000" } },
      { shot: { name: "search", region: "palette", maxHeight: 520,
        caption: "One company folder holds curated parts and ETG-directory parts side by side" } },
    ],
  },
  {
    name: "etg-part",
    doc: ETG_PART,
    steps: [
      { select: "e10" },
      { expect: { text: "ETG directory entry" } },
      { shot: { name: "etg-part", region: "inspector", maxHeight: 700,
        caption: "Every ETG-directory part says what is real (vendor, listing, link) and what is a representative default" } },
    ],
  },
  {
    name: "validation",
    doc: BROKEN,
    steps: [
      { expect: { text: "2 errors · 1 warning" } },
      { expect: { text: "E-bus over budget at EL6614" } },
      { shot: { name: "validation", region: "inspector", maxHeight: 516,
        caption: "Validation catches rail-structure and E-bus budget problems as you build, and says how to fix them" } },
    ],
  },
  {
    name: "insert-feed",
    doc: BROKEN,
    steps: [
      { expect: { text: "Insert EL9410 before EL6614" } },
      { clickTestId: "insert-feed-" },
      { wait: 300 },
      { expect: { noText: "E-bus over budget at EL6614" } },
    ],
  },
  {
    name: "projects",
    doc: CELL,
    library: LIBRARY,
    steps: [
      { wires: CELL_WIRES },
      { wireMode: false },
      { press: "Projects" },                // save the wired cell through the real dialog,
      { press: "Save current" },            // then reopen it to show the library
      { press: "Projects" },
      { expect: { text: `${CELL_WIRES.length} wire(s)` } },
      { shot: { name: "projects", region: "modal",
        caption: "Named projects saved in the browser, plus JSON save and import" } },
    ],
  },
  {
    name: "about",
    doc: CELL,
    steps: [
      { press: "About" },
      { shot: { name: "about", region: "modal",
        caption: "The About dialog ships the licence, trademark and data-source notices inside the app" } },
    ],
  },
];
