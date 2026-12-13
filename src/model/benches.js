/* Starter benches (M5, roadmap #29): trainer-bench templates to start from.
 * Each is a buildDoc spec (src/model/build.js) with a small working program. */
const M = "\u2212";
const power = (u) => [[["s1", "+"], [u, "24V"]], [["s1", M], [u, "0V"]], [["s1", "+"], [u, "+"]], [["s1", M], [u, "−"]]];

export const BENCHES = [
  {
    id: "lamps",
    title: "Bench 1 · Buttons and lamps",
    blurb: "One station, a start / stop pair, a selector, two pilot lamps and a stack light. Learn I/O, latching and the process image.",
    spec: {
      name: "Bench 1 · Buttons and lamps",
      rails: [["EK1100", "EL1008", "EL2008", "EL9011"]],
      free: [
        { uid: "s1", catId: "SOURCE-DC24" },
        { uid: "b1", catId: "EATON-M22-BTN" }, { uid: "b2", catId: "EATON-M22-BTN" }, { uid: "b3", catId: "EATON-M22-SEL" },
        { uid: "l1", catId: "EATON-M22-PILOT" }, { uid: "l2", catId: "EATON-M22-PILOT" }, { uid: "h1", catId: "BANNER-TL50" },
      ],
      wires: [
        ...power("r1t1"),
        [["s1", "+"], ["b1", "13"]], [["b1", "14"], ["r1t2", "In1"]],   // Start: NO contact
        [["s1", "+"], ["b2", "21"]], [["b2", "22"], ["r1t2", "In2"]],   // Stop: NC contact
        [["s1", "+"], ["b3", "13"]], [["b3", "14"], ["r1t2", "In3"]],   // Auto / manual selector
        [["r1t3", "Out1"], ["l1", "X1"]], [["l1", "X2"], ["s1", M]],
        [["r1t3", "Out2"], ["l2", "X1"]], [["l2", "X2"], ["s1", M]],
        [["r1t3", "Out3"], ["h1", "G"]], [["r1t3", "Out4"], ["h1", "Y"]], [["r1t3", "Out5"], ["h1", "R"]], [["h1", "C"], ["s1", M]],
      ],
      plc: { code: [
        "PROGRAM MAIN",
        "(* Bench 1: Start (In1, NO) latches Run, Stop (In2, NC) drops it.",
        "   Selector In3: auto (green) or manual (amber). *)",
        "VAR",
        "    Run       : BOOL;",
        "    HMI_Start : BOOL;   // written by the HMI",
        "    HMI_Stop  : BOOL;",
        "    Starts    : INT;    // shown on the HMI",
        "    StartEdge : R_TRIG;",
        "END_VAR",
        "",
        "IF (Term2_In1 OR HMI_Start) AND Term2_In2 AND NOT HMI_Stop THEN Run := TRUE; END_IF;",
        "IF NOT Term2_In2 OR HMI_Stop THEN Run := FALSE; END_IF;",
        "StartEdge(CLK := Run);",
        "IF StartEdge.Q THEN Starts := Starts + 1; END_IF;",
        "Term3_Out1 := Run;                    // pilot lamp 1: running",
        "Term3_Out2 := NOT Run;                // pilot lamp 2: stopped",
        "Term3_Out3 := Run AND Term2_In3;      // stack light green: auto",
        "Term3_Out4 := Run AND NOT Term2_In3;  // stack light amber: manual",
        "Term3_Out5 := NOT Term2_In2;          // stack light red: stop pressed",
        "END_PROGRAM",
      ].join("\n") },
      hmi: { items: [
        { id: "h1", kind: "button", tag: "HMI_Start", label: "Start", color: "green" },
        { id: "h2", kind: "button", tag: "HMI_Stop", label: "Stop", color: "red" },
        { id: "h3", kind: "lamp", tag: "Run", label: "Running", color: "green" },
        { id: "h4", kind: "value", tag: "Starts", label: "Starts" },
      ] },
    },
  },
  {
    id: "conveyor",
    title: "Bench 2 · Conveyor cell",
    blurb: "Two photo-eyes, start / stop, a motor contactor and a pusher valve. Sequence a part down the belt and kick it off at the end.",
    spec: {
      name: "Bench 2 · Conveyor cell",
      rails: [["EK1100", "EL1008", "EL2008", "EL9011"]],
      free: [
        { uid: "s1", catId: "SOURCE-DC24" },
        { uid: "pe1", catId: "BANNER-QS18" }, { uid: "pe2", catId: "BANNER-QS18" },
        { uid: "b1", catId: "EATON-M22-BTN" }, { uid: "b2", catId: "EATON-M22-BTN" },
        { uid: "k1", catId: "EATON-DILM" }, { uid: "y1", catId: "FESTO-VUVG" }, { uid: "h1", catId: "BANNER-TL50" },
      ],
      wires: [
        ...power("r1t1"),
        [["s1", "+"], ["pe1", "BN"]], [["pe1", "BU"], ["s1", M]], [["pe1", "BK"], ["r1t2", "In1"]],   // infeed eye
        [["s1", "+"], ["pe2", "BN"]], [["pe2", "BU"], ["s1", M]], [["pe2", "BK"], ["r1t2", "In2"]],   // end-of-belt eye
        [["s1", "+"], ["b1", "13"]], [["b1", "14"], ["r1t2", "In3"]],
        [["s1", "+"], ["b2", "21"]], [["b2", "22"], ["r1t2", "In4"]],
        [["r1t3", "Out1"], ["k1", "A1"]], [["k1", "A2"], ["s1", M]],     // belt motor contactor coil
        [["r1t3", "Out2"], ["y1", "+"]], [["y1", M], ["s1", M]],         // pusher valve
        [["r1t3", "Out3"], ["h1", "G"]], [["r1t3", "Out4"], ["h1", "R"]], [["h1", "C"], ["s1", M]],
      ],
      plc: { code: [
        "PROGRAM MAIN",
        "(* Bench 2: Start (In3) / Stop (In4, NC) run the belt (Out1).",
        "   A part at the end eye (In2) stops the belt and fires the pusher",
        "   (Out2) for 0.5 s; the belt restarts once the eye clears. *)",
        "VAR",
        "    Run    : BOOL;",
        "    Kick   : TP;",
        "    AtEnd  : R_TRIG;",
        "END_VAR",
        "",
        "IF Term2_In3 AND Term2_In4 THEN Run := TRUE; END_IF;",
        "IF NOT Term2_In4 THEN Run := FALSE; END_IF;",
        "AtEnd(CLK := Term2_In2);",
        "Kick(IN := AtEnd.Q AND Run, PT := T#500ms);",
        "Term3_Out1 := Run AND NOT Term2_In2;  // belt",
        "Term3_Out2 := Kick.Q;                 // pusher",
        "Term3_Out3 := Run;                    // green",
        "Term3_Out4 := NOT Run;                // red",
        "END_PROGRAM",
      ].join("\n") },
      machine: { motor: "k1", eyes: ["pe1", "pe2"], pusher: "y1", feed: true },
    },
  },
  {
    id: "safety",
    title: "Bench 3 · Safety cell",
    blurb: "A two-channel e-stop on TwinSAFE inputs, a reset button, a safe output to a contactor and a stack light.",
    spec: {
      name: "Bench 3 · Safety cell",
      rails: [["EK1100", "EL1008", "EL2008", "EL1904", "EL2904", "EL6910", "EL9011"]],
      free: [
        { uid: "s1", catId: "SOURCE-DC24" }, { uid: "es", catId: "EATON-M22-ESTOP" },
        { uid: "b1", catId: "EATON-M22-BTN" }, { uid: "k1", catId: "EATON-DILM" }, { uid: "h1", catId: "BANNER-TL50" },
      ],
      wires: [
        ...power("r1t1"),
        [["r1t4", "1"], ["es", "11"]], [["es", "12"], ["r1t4", "2"]],   // channel 1: clock out 1 → NC → safe in 1
        [["r1t4", "5"], ["es", "21"]], [["es", "22"], ["r1t4", "6"]],   // channel 2
        [["s1", "+"], ["b1", "13"]], [["b1", "14"], ["r1t2", "In1"]],     // reset
        [["r1t5", "Out1"], ["k1", "A1"]], [["k1", "A2"], ["s1", M]],       // safe output → contactor
        [["r1t3", "Out1"], ["h1", "G"]], [["r1t3", "Out2"], ["h1", "R"]], [["h1", "C"], ["s1", M]],
      ],
      plc: { code: [
        "PROGRAM MAIN",
        "(* Bench 3: the e-stop loop is read on the EL1904 (Term4).",
        "   Green when both channels are closed, red otherwise.",
        "   Reset (Term2_In1) is wired for the safety logic in the EL6910. *)",
        "Term3_Out1 := Term4_In1 AND Term4_In2;",
        "Term3_Out2 := NOT (Term4_In1 AND Term4_In2);",
        "END_PROGRAM",
      ].join("\n") },
    },
  },
  {
    id: "mains",
    title: "Bench 4 · Mains-fed station",
    blurb: "240 V through the Q1 main disconnect into a PS1011 24 V supply on the rail. The bench for lockout / tagout practice.",
    spec: {
      name: "Bench 4 · Mains-fed station",
      rails: [["PS1011-2410-0000", "EK1100", "EL1008", "EL2008", "EL9011"]],
      free: [
        { uid: "ac", catId: "SOURCE-1P240" }, { uid: "q1", catId: "EATON-P1" },
        { uid: "b1", catId: "EATON-M22-BTN" }, { uid: "b2", catId: "EATON-M22-BTN" },
        { uid: "l1", catId: "EATON-M22-PILOT" }, { uid: "k1", catId: "EATON-DILM" },
      ],
      wires: [
        [["ac", "L"], ["q1", "L1"], "bk"], [["ac", "N"], ["q1", "L2"], "bu"],
        [["q1", "T1"], ["r1t1", "L"], "bk"], [["q1", "T2"], ["r1t1", "N"], "bu"],
        [["r1t1", "+"], ["r1t2", "24V"], "rd"], [["r1t1", M], ["r1t2", "0V"], "bk"], [["r1t1", "+"], ["r1t2", "+"], "rd"], [["r1t1", M], ["r1t2", M], "bk"],
        [["r1t1", "+"], ["b1", "13"]], [["b1", "14"], ["r1t3", "In1"]],   // Start: NO
        [["r1t1", "+"], ["b2", "21"]], [["b2", "22"], ["r1t3", "In2"]],   // Stop: NC
        [["r1t4", "Out1"], ["l1", "X1"]], [["l1", "X2"], ["r1t1", M]],    // run lamp
        [["r1t4", "Out2"], ["k1", "A1"]], [["k1", "A2"], ["r1t1", M]],    // motor contactor
      ],
      plc: { code: [
        "PROGRAM MAIN",
        "(* Bench 4: Start (In1) / Stop (In2, NC) latch Run; the run lamp and the",
        "   motor contactor follow it. Q1 isolates the whole station. *)",
        "VAR",
        "    Run : BOOL;",
        "END_VAR",
        "",
        "IF Term2_In1 AND Term2_In2 THEN Run := TRUE; END_IF;",
        "IF NOT Term2_In2 THEN Run := FALSE; END_IF;",
        "Term3_Out1 := Run;",
        "Term3_Out2 := Run;",
        "END_PROGRAM",
      ].join("\n") },
    },
  },
];
