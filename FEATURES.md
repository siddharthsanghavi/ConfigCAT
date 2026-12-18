# Sid's EtherCAT Configurator — Feature Documentation

A single-file, offline web app for visually building Beckhoff EtherCAT
stations and multi-vendor control panels, wiring them, validating them,
and exporting documentation. Deliverable: **`Sids-EtherCAT-Configurator.html`**
— double-click to open in any browser, no server or install needed.

---

## 1. Canvas & layout
- **DIN-rail terminal strips**: couplers/embedded PCs + EL terminals drawn
  to scale (4.4 px/mm), positioned by cumulative width.
- **Multiple rails**, add/remove, per-rail E-bus budget readout.
- **Free-placed components** (PCs, panels, drives, motors, field devices,
  IP67 boxes, power/distribution, safety, pneumatics): dragged anywhere,
  canvas auto-expands and scrolls in all directions.
- **Silver rail-latch nubs** between terminals.
- **Multiple stations per rail**: a single DIN rail can carry several
  separate groups. Devices are never added dangling past an end cover —
  a normal add slots in before the trailing cover. To start a *separate*
  station on the same rail, arm **＋ new group** (a one-shot toggle in the
  ADD TO row) and add a coupler: it's placed after the end cover with a
  visible gap. Any rail terminal also has a **Gap before (mm)** field in
  the inspector to set the separation manually.
- **Visible backplane buses**: the two buses that are made by clipping
  terminals together — not by any drawn cable — are shown in the clear
  lanes around each rail. A teal **E-BUS** bar above the terminals spans
  the EtherCAT-communication backplane (and shows the **FSoE** black-
  channel span when a safety loop is active); **POWER CONTACTS (Up)**
  bars below the rail show each potential group coloured by voltage
  (green 24 V, orange 230 V, grey = no feed) and labelled with its source
  terminal. Drawn **per station** and terminated at each end cover, so a
  second gapped group gets its own buses and nothing shows past a cover.
  Makes "what's connected to what" legible without wiring.

## 2. Catalog (~2,380 parts, 281 manufacturers, all branded)
- **Power sources / feeds**: incoming-supply blocks — **DC 12/24/48 V** and
  **1-phase 120/240/300 V** and **3-phase 208/240/400/480/600 V AC** — with
  the right terminals (DC +/−/PE, AC L·N·PE or L1·L2·L3·N·PE). Wireable to
  contactors, motors, PSUs and 24 V devices.
- **Beckhoff KL Bus Terminals (K-bus)** behind a **BK1120** coupler, and the
  **WAGO 750 I/O** system behind a **750-354** EtherCAT coupler. (The
  terminals are K-bus / 750-bus, not native EtherCAT — bridged by the coupler.)
- Bulk expansion parts live in **`src/catalog-extended.js`** (spread into the
  catalog at load) so the core `catalog.js` stays lean.
- **Siemens SIRIUS motor starter, drawn to scale** — 3RT2015 contactor,
  3RV2011 breaker and 3RU2116 overload relay with their real terminals.
  Variants carry the order number used in the bill of materials. In Simulate
  the contactor's auxiliary contact switches with the coil, and a click trips
  or resets the overload relay (95/96 opens, 97/98 closes).
- **EtherCAT Technology Group directory** — 893 devices from 259 further
  vendors (drives, I/O systems, sensors, gateways, FSoE safety, valve
  manifolds, panels), each linking to its ethercat.org product page.
  Directory parts sit in the same company folders as the curated ones —
  Beckhoff's drives are sorted into *Servo Drives AX1000*, *AX5000* and
  *AX8000* (39 parts, drawn to scale with the plugs of the underside
  folded down; AX8000 modules pass 24 V, DC link and EtherCAT on over the
  AX bridge), *Servomotors* holds the AM8000 and AM8100. The
  **SRC** filter switches between all parts / curated catalog only / ETG
  directory only, and search matches part number, name, **manufacturer**
  and **device type** ("servo drive", "gateway", "lenze"). Generated from the ETG
  CSV export; the directory carries no electrical data, so sizes, channel
  counts and pinouts are representative defaults per product type and the
  inspector says so on every one. Rows that are product families rather
  than orderable part numbers are marked as such.
- **Large control-gear expansion**: contactors, soft starters &
  solid-state contactors, thermal/electronic overload relays, motor
  protectors, MCB/MCCB, switch-disconnectors, control/timing/interface
  relays, monitoring relays, hardwired safety relays, 22 mm command &
  signaling (buttons, selectors, key switches, pilot lights, E-stops),
  signal towers, and position/limit switches — across **Siemens SIRIUS/
  SENTRON, Eaton, Schneider, Omron, Phoenix Contact, WAGO, Weidmüller,
  AutomationDirect and Murr**. Everything is **hardwired (digital) or
  EtherCAT — no PROFINET/PROFIBUS bus devices** (e.g. SIMOCODE is
  deliberately excluded). Rating ranges are modelled with variants.
- Includes IPC accessories: **UPS modules** (CU8110 capacitive, CU8130
  battery, C9900-U330 external), the **CX2100-0914 system power supply +
  UPS** with its matching **battery pack** (CX2900-0192), and the
  **cabinet dome** (CU8210-M001 WLAN/mobile antenna). Embedded-PC (CX) and
  Industrial-PC (C-series) coverage expanded (CX8110, CX5140, C6027, C6905).
- **Beckhoff**: couplers/junctions (EK), embedded PCs (CX), industrial
  PCs (C6/C7), panels (CP), servo drives (AX), the whole **AM8000 / AM8100
  servomotor range** (36 motors, 0.2 to 92 Nm standstill torque), power supplies
  (PS 1-/3-phase), full EL terminal families (DI/DO/AI/AO/encoder/comm/
  motion/system), TwinSAFE, and **EtherCAT Box** (all 331 EP/EPP/EQ/ER/ERP/EPX boxes).
- **Third-party** (representative real part numbers, approximate specs):
  WAGO, Murr, Banner, Eaton, Balluff, SMC, Festo, igus, Leuze, Siemens,
  Phoenix Contact, SICK, Turck, ifm, Pilz, Schneider, Kollmorgen, Omron,
  AutomationDirect, Weidmüller.
- **Component types**: sensors (inductive/photo/ultrasonic/pressure/temp/
  flow/RFID/barcode/encoder), operators (buttons, E-stops, selectors,
  pilot lights, stack lights), switching/protection (contactors, circuit
  breakers, **main disconnect switches / power shutoffs**, relays,
  electronic fuses), power & distribution (supplies, UPS, busbars),
  safety (light curtains, laser scanners, safety relays, door switches),
  pneumatics (valve manifolds, valves, regulators), IP67 I/O & IO-Link
  masters, 3rd-party EtherCAT drives & motors.
- **No non-electrical parts** — every catalog item has electrical
  connection points.
- **Variants**: devices expose a variant dropdown in the inspector
  (e.g. EP6224 → -0002 / -0022 / -0042 / -0092 / -2022). The resolved
  part number flows through the BOM, on-screen label, and XML export.
  Series that differ only by rating (PSU amperage, contactor size) are
  modelled as one entry + variants rather than many near-duplicates.
- **Adding parts is low-friction**: new catalog entries are auto-filed
  into the correct palette group from their `kind`/`fn`, so no GROUPS
  edit is needed.

## 3. Palette
- **Collapsible groups** by function, with counts.
- **Search** by part number or name.
- **Manufacturer filter** dropdown (All + every brand present).

## 3b. Catalogue page
Opened with **Browse the catalogue** (palette) or **Catalogue** (toolbar).
- An overview with one picture per category, then a page of cards per
  category: the part's drawing, number, name, a three-line description, its
  key data and an Add button. Links at the foot lead to the next category.
- A part opens with a large picture, its data, every connection and a note on
  how far picture and data are checked. ETG directory entries say that their
  picture is a generic stand-in.
- Search finds parts by number, function and maker (every word must match).
- The pictures are the app's own drawings (no photos) and are drawn only while
  they are near the window. Texts: `src/model/catalogue.js`; page:
  `src/CataloguePage.jsx`.

## 4. Wiring
- **Smart auto-cable**: press a point, click/drag-release on the target —
  the correct cable is chosen from what the two points are, matched to
  Beckhoff's ZB/ZK cable program plus USB/HDMI/DP/DVI.
- **Feasibility enforced**: incompatible pairs (port↔clamp, RJ45↔fiber)
  are blocked; the inspector's "change cable" list shows only cables
  that physically fit.
- **Drag-and-drop cables** (v0.2-dev): no wire tool needed — press on a
  port or clamp, drag, and drop on another point; the cable is chosen as
  above. The cable in the hand shows its plug (RJ45 / M8 / M12 / fibre /
  PC plug) or a ferrule for field wire. The wire tool's click-click flow
  still works. Press a port that already has a cable to pick its plug up
  and move it. While a network cable is in the hand, the free ports it fits
  are ringed in green and the plug snaps into one within ~22 px; a port it
  does not fit refuses it with a message.
- **Realistic connector cables**: RJ45, M8, M12, fibre, PC and D-sub
  cables hang in a soft curve from real plugs (clear RJ45 body with gold
  contacts, latch and coloured boot; knurled M8 / M12 nuts) with a round
  jacket. Cables hang straight down from the plug and run level with
  rounded bends (no slanted runs across devices); field wiring keeps the
  orthogonal duct routing below.
- **Plugs sit in their sockets**: a connected port shows the plug seated in
  the opening (clear body, latch in the latch step) with the boot facing the
  viewer and the cable leaving from it, matched to each socket's orientation.
- **Cable color convention**: red = +24 V, black = 0 V, blue = 24 V
  signal, orange = AC, GN/YE = PE, gray = shielded analog/encoder.
- **Highlighting**:
  - EtherCAT-capable cables get a green glow.
  - **Safety over EtherCAT (FSoE)** rides the EtherCAT cabling and the
    E-bus backplane — never the field wiring. It blinks **yellow** only
    when the station has both TwinSAFE safe I/O *and* a TwinSAFE Logic
    (EL6910/EL6930/EK1960 or a TwinCAT Safety PLC) to act as FSoE master.
    Hardwired safety devices (E-stops, safety relays, curtains) no longer
    false-trigger it, and 24 V field wires to a safe terminal are never
    mislabelled as FSoE.
  - **IO-Link** segments (any wire touching a C/Q port) blink **blue**.
- **Clean routing**: wires run just below the lower of the two connection
  points (not down to the rail), so they hug their ports and cover as
  little of the devices as possible; staggered lanes keep parallel runs
  readable; live preview while dragging; wires track a component in real
  time as it's moved.
- **Role-colored connection points**: every terminal has a colored halo
  (red/black/green/amber/…) so its purpose is obvious at a glance.

## 5. Validation (MX-System-Designer style)
- Rail structure, **per station** (each coupler…end-cover segment on a
  rail is validated independently: must start with coupler/CX; end-cover
  reminder; EK1110 placement; devices stranded past a cover flagged).
- E-bus budget with EL9410 placement suggestion.
- Power-contact (Up) 10 A budget & potential-group tracking.
- 230 V/24 V mixing, Hot-Connect ID uniqueness, PSU sizing.
- **TwinSAFE**: safe I/O needs an FSoE master, but that is **not**
  necessarily an EL6910. It can be a TwinSAFE Logic terminal
  (EL6910/EL6930), the EK1960 compact controller, a safe terminal with
  **integrated logic (EL1918)**, or a **TwinCAT Safety PLC** running on
  any Beckhoff IPC/embedded PC. The validator warns only when none of
  these is present (and softens the note when an embedded PC that could
  host the Safety PLC is on the rail).
- Wiring faults: shorts, back-feed, media mismatches, port↔clamp.

## 6. Motion animation & powered indicators
A **drive runs** once its network is cabled (a drive terminal: once its
station has a coupler), and a **motor or linear axis follows the drive it is
wired to**, through its motor cable or its U / V / W leads. That works from a
free-standing drive, a drive terminal (EL70xx, EL72xx, EL73xx…) and an
EtherCAT Box with a motor output (EP7211-0034). Drives show RUN and one
turning rotor per axis, motors show the shaft's key coming round, and
linear axes run their full stroke. While simulating, a drive runs only when
it is powered, on the bus and in OP, and its display shows the EtherCAT state
(`src/model/motion.js`). Terminal **LEDs
light only when the device actually receives power** — i.e. it sits in a
coupler/embedded-PC-fed segment before the end cover. Terminals stranded
past an end cover (or with no coupler in their segment) stay dark.

### Servomotors
Beckhoff motors lie flat and are drawn from the side, to scale, from the side
views in the AM8000 manual: shaft and key, centring collar, flange, housing
with its recessed corners, connector and its place (`src/model/motors.js`,
`src/MotorFace.jsx`). Shading, the plug and details of the connector are by
eye from pictures. The type plate carries the app's own figures: standstill
torque, rated speed, standstill current and supply voltage.
- The round view below the connector is its contact side (itec, M23 or M40)
  with all eight contacts where the manual shows them: U, V, W, ⏚, BR+, BR−,
  OCT+ and OCT−. Wire single contacts there, or plug the orange one-cable
  motor lead straight onto the connector.
- Other makers' motors use typical sizes. Stepper motors have their winding
  ends A1, A2, B1, B2, named as on the stepper terminals.

## 7. Manufacturer badges
Every free component shows a **wordmark badge** (brand name in the
brand's color) on its right side. Note: these are name-in-color badges,
**not** reproductions of copyrighted logo artwork.

## 8. Detail view & diagram
- **Detail view**: double-click a terminal for a zoomed drawing + full
  point-assignment table + external lookup link.
- **Diagram**: device-to-device overview using the real component
  drawings (assembled rail strips), non-overlapping lanes, with a config
  panel to choose which nodes/pages go into the **PDF export**
  (overview page + cable schedule).
- **EtherCAT Topology**: a network view showing the logical slave order —
  master → coupler → terminals (over the E-bus) → extension → next
  station. Drawn like the TwinCAT online topology: one box per slave,
  `Term n (ID)`, ports A/B/C, blue E-bus links inside a station and green
  RJ45 hops between stations; free EtherCAT field devices (EP boxes,
  drives) drop off a junction port. A link appears only where the devices
  really touch — an end cover, a gap, a PSU or the next coupler breaks the
  E-bus — and anything off the network is listed separately as **not on
  the E-bus**. Once EtherCAT cables are drawn, the order follows them
  from the master outward: field devices sit in the chain where they are
  cabled, a device off another port is drawn as a branch, and stations or
  devices nobody cabled are listed apart. A strip above it estimates the
  cyclic frame: slaves, process-data bytes, frame size and time on the
  wire, cycle time, bus load, ring delay and expected working counter.
  Exports PNG.

- **Wiring / Panel tabs and zoom**: the main area switches between the
  wiring canvas and the panel. Each has its own zoom (−, +, Fit, or
  Ctrl + mouse wheel, 25–400 %); dragging and wiring work at any zoom.
- **98 enclosures, each read from the maker's site**: Rittal AX compact in
  sheet steel (39), stainless 1.4301 / 1.4404 (20) and plastic (14), KX (3),
  VX25 (3); SCE NEMA 1 "N" (7) and NEMA 3R/4/12 "EL" (12) with their
  subpanels. "Smallest" picks painted steel; stainless and plastic are
  chosen by hand.
- **Cabinet devices on the plate**: supplies, relays, contactors, breakers,
  fuse boxes, busbars, drives, switches and IPCs go on a panel's mounting
  plate (first panel by default); drag them to place, or set one to
  "field". Cables from them to field devices leave through a gland. Drawn
  at a schematic size.
- **Rittal accessories per panel**: the accessories rittal.com lists for the
  AX (gland plates, support strips, interior rails, swing frames, LED light,
  viewing windows, handles and lock inserts, hinges, roof, wall brackets,
  wiring-plan pocket). Set a quantity and they go in the BOM with the
  enclosure and any SCE subpanel. Listed for AX sheet steel only so far.
- **Several panels per system**: on the Panel tab, "+ Add panel" makes
  CP-2, CP-3…; each panel has its own name, enclosure, rails (tick the
  rails it holds) and door. Every door operator is assigned to one
  panel's door or to "field". A cable between rails in different panels
  leaves through a gland marked "→ CP-n" in each. Older projects with one
  panel open as CP-1.
- **Panel view** (the "Panel" tab or toolbar button): the rails drawn to scale on the
  mounting plate of a real enclosure: Rittal AX (9 sizes), KX (3), VX25
  (3), and SCE NEMA 1 "N" and NEMA 4/12/4X "EL" (5, in mm and inches) with
  their subpanels. Every size was read on the maker's product page. 40 mm
  slotted ducts above and below each rail and down the left, field wires
  dropping into the ducts, one cable gland per field device along the
  bottom. Glands are counted per metric size (M20 by default) in the parts
  list and the Excel export, together with each panel's enclosure, subpanel
  and accessories. A fit check gives the plate size needed and flags rails that
  are too long; "Smallest Rittal / SCE" picks the smallest that fits. The
  choice is saved with the project; Export SVG. **The door** is drawn
  beside the plate: push-buttons, selectors, pilot lamps, e-stops and
  disconnect handles in the drawing go on it by default (tick them off to
  keep them as field devices with a gland) and are dragged into place;
  their positions are saved with the project. KX boxes have no mounting
  plate: their usable area (base less 20 mm a side) is an assumption, and
  gland sizes are not chosen yet.
- **Wire routing** (toolbar): *panel ducts* (default) drops each field
  wire straight off its clamp into a slotted wiring duct under its rail,
  runs it in a lane, and reaches other rails through a side duct on the
  left and field devices from the nearest duct above them; *short runs*
  is the earlier routing just below the lower end; *direct* draws straight
  lines. Network cables keep their hanging plugs. The choice is kept per
  browser.
- **One-click power feed**: when a station is over its E-bus budget the
  rail header offers "＋ Insert EL9410 before …", which puts the feed in
  front of the terminal that tips it over.
- **Cable schedule CSV** (Diagram window): every cable as a from-to row,
  W1… in drawing order, with device, id, point, cable type and label.
- **Spare capacity** (sidebar): free / total channels per I/O terminal and
  totals per DI / DO / AI / AO. A channel counts as used when a wire lands
  on any of its clamps. Copy gives a plain-text table.

## 8b. Palette
- **Company → category → part.** 281 company folders (Beckhoff first, the
  rest alphabetical), each holding subfolders for what that company makes:
  Couplers & Junctions, Embedded PCs, Digital Input, Drives & Motors,
  Sensors, Operators & Signaling, Safety Devices, Power & Distribution…
  A company with only one category skips the extra click. Searching or
  picking a manufacturer expands what matched.
- Category comes from the group a part already belongs to, so nothing
  needs per-part tagging; `drv3` and `psu` fold into their siblings so a
  company never shows two subfolders meaning the same thing.

## 9. Persistence & export
- **Autosave** of the working design to localStorage — reopening the app
  picks up exactly where you left off.
- **Project name** in the header; it names the saved file and the library
  entry.
- **Projects library** — named saves inside the browser (Save current /
  Open / Update / Rename / Delete, each showing date and device + wire
  counts). No file juggling for day-to-day work; cleared if you clear
  site data.
- **Save file / Import** — JSON copy named after the project
  (`line-3-panel.json`) carrying `app`, `version`, `name`, `savedAt`.
  Use it to back up a design, send it to someone, or move it to another
  machine or browser. Import reports anything it had to skip (parts no
  longer in the catalog).
- **Excel (.xls)** BOM export — genuine SpreadsheetML spreadsheet with
  a Bill-of-Materials sheet (Qty, Part Number, Manufacturer, Description,
  Category) and a Cables sheet.
- **PNG** of the station, **PDF** wiring diagram, **XML** TwinCAT-style
  device list (variant-aware).
- **AutomationML (.aml)** for TwinCAT 3 (Build 4024 and later, *Import
  AutomationML…* on the TwinCAT project) and EPLAN Electric P8
  (`src/model/aml.js`). The file holds the CPU, every coupler with its
  terminals slot by slot, EtherCAT Boxes and drives, the cables from plug to
  plug (`X2 OUT` → `X1 IN`), the channels, and a PLC variable per channel
  with what is wired to it as the comment. The window shows the stations and
  says what is left out or assumed before the file is saved.
  - Format: CAEX 2.15 with the AR APC 1.3 libraries, laid out as TwinCAT
    3.1.4024 writes it. Files are checked against the official CAEX schema;
    **importing one into TwinCAT has not been tried yet.**
  - A variable is linked to its channel only where TwinCAT's name for the
    process data is known (`Channel 3^Input`, `AI Standard Channel 1^Value`).
    Others go into the file unlinked, and the window names the terminals.
  - Left out, because the exchange covers EtherCAT and K-bus only: stations
    behind a fieldbus coupler, terminals without a coupler, a second
    controller. TwinSAFE parts are in without their safe signals.
- **Undo/redo** (Ctrl+Z/Y), duplicate, delete, Escape to cancel.

## 10. Developer tooling
- **Screenshot automation** — `npm run shots` regenerates every README
  image from the real app at 2× (retina) scale. Scenes are plain data
  (`scripts/shots/scenes.mjs`): a design to load, then steps that drive the
  actual interface — wiring through the real wire tool, header buttons,
  palette search and filters — and a region to capture. Every wire a scene
  asks for must be accepted by the app's own cable rules, a stale build is
  refused, and `--labels <scene>` lists every connection point a scene can
  wire.

## 11. Simulate (v0.2-dev)
**▶ Simulate** in the header turns the drawing into a running station. Click
push-buttons, selectors, E-stops, limit switches, sensors, breakers and
disconnects on the canvas to operate them; the docked panel holds the rest.

- **Master**: a CX on a rail, otherwise an IPC, otherwise TwinCAT 3 on the
  engineering PC, assumed cabled to the first coupler whose X1 is free.
  The runtime can be swapped for any **EtherCAT master**: Beckhoff TwinCAT
  (CX7000…C6930, user mode), CODESYS EtherCAT Master SL (Windows, RTE,
  Linux, ARM64, Raspberry Pi) or Omron Sysmac (NX1P2…NY5). Each runtime's
  cycle time, scan cost and memory come from `src/plcsim/masters.js`. No
  non-EtherCAT PLCs are included.
- **Bus**: slaves are found by walking EtherCAT cabling from the master.
  Each E-bus segment counts, as does each EP box, drive or valve terminal
  with a bus port. Terminals before any coupler, and couplers nobody cabled,
  stay off the bus and are reported. WKC is shown as live/expected.
- **State machine**: INIT / PREOP (no process data), SAFEOP (inputs only,
  outputs held off), OP. The coupler RUN LED follows it: on, flashing or
  blinking.
- **Forcing from the canvas**: while Simulate runs, right-click a digital
  I/O clamp (rail terminal or EtherCAT box) to force it ON, again for OFF,
  again to release. Analog values are forced from the I/O table.
- **Ladder**: switch MAIN to Ladder in the Program tab. PLCSIM's rung
  editor: contacts (XIC / XIO / ONS), coils (OTE / OTL / OTU), timers,
  counters, compares, math, parallel branches; operands picked from the
  tags; power flow drawn live while it runs. Timers and counters need a
  `VAR` declaration (e.g. `T1 : TON;`) in the Structured Text tab, which
  applies to every language.
- **FBD**: or switch MAIN to FBD. PLCSIM's block canvas: VAR_IN /
  VAR_OUT, Boolean, compare, math, timers, counters, edges, latches.
  Click an output pin then an input pin to wire; click a wire to cut it;
  drag blocks by their header. Live values on the wires.
- **SFC**: or switch MAIN to SFC. Steps with N / S / R / P actions,
  transitions with Structured Text conditions, one active step at a time,
  highlighted live.
- **Program**: Structured Text with `PROGRAM`/`VAR … END_VAR` and
  `name AT %IX0.3 : BOOL;` mapping. Every channel also gets an automatic
  variable (`Term3_In1`, `Term4_Out2`…). Download with Ctrl+Enter. Compile
  errors show their line. A fresh station gets an I/O-check program: each
  output terminal mirrors the input terminal before it.
- **I/O tab**: variable, %I/%Q address, live value and forcing (TRUE/FALSE
  or an analog slider). An output that is commanded but not actually
  driving says *not driven*.
- **Electrical solver**: wires, power contacts (Up), coupler Us, feed and
  break terminals, fuses, busbars and links, all solved as 24 V / 0 V nets.
  Lamps, coils and sensors work only when really fed. Relay and contactor
  contacts follow their coils. A DO shorted to 0 V trips and says so. Up
  with no supply leaves outputs dark, with a message. A device whose supply
  pins are all unwired is assumed fed from outside the drawing (Us only,
  never Up).
- **LEDs and faces**: terminal channel LEDs follow the verified pinout.
  Coupler RUN/link/ERR/Us/Up, PSU DC OK, CX PWR/TC/ERR, stack light
  segments and buzzer, sensor output/power, relay/contactor/valve/
  valve-bank/EP-box channel LEDs, and breaker/disconnect handles all move.
  Motors and axes animate when their drive is enabled. Energised wires glow
  (red 24 V, orange AC, magenta short).
- **Faults tab**: inject an open wire, high-resistance joint (open under
  load), short to 0 V or PE, swapped wires, sensor stuck on/off, blown
  supply fuse, missing Up feed, E-bus break (that terminal and the rest of
  its station drop off) or a slave stuck in SAFEOP. Puzzle mode hides the
  list. Faults are saved with the project.
- **Supply load**: the toolbar shows each 24 V supply's live load
  (≈ A / rated A). The catalog has no per-load currents, so typical values
  per load type are used and the totals are estimates.
- **Multimeter**: V DC, V AC, Ω, continuity (beeps under 10 Ω) and mA DC.
  Click a point for the red V probe, the next for COM. A floating net reads
  a few volts of drift, never a clean 0. Ω on a live circuit warns and reads
  nonsense. mA is series-only: click the terminal where a wire lands to
  break the meter into it; probing across a supply in mA blows the meter
  fuse. A prove-dead log checks live, dead, live.
- **Oscilloscope**: 4 channels, each a point (its voltage against 0 V; a
  floating net with a DI or load on it reads 0 V) or a PLC tag. Timebase
  10 ms – 1 s/div, trigger auto / normal / single, Δt cursors, run/stop, CSV
  export. It samples once per PLC cycle, so it is a logic scope, not an
  analogue one.
- **Limits today**: TwinSAFE terminals act as plain DI/DO (no FSoE
  watchdog). Analog inputs come only from the force slider. Relay-output
  terminals (EL2622) and IO-Link process data are not modelled yet. Only
  the ST editor is mounted; PLCSIM's ladder, FBD and SFC editors come later.

---

## Recently done
- **The whole EtherCAT Box range** (315 new parts, 331 in all): EP, EtherCAT P
  (EPP), zinc (ER / ERP), stainless steel (EQ) and Ex i (EPX), with their own
  fronts, sockets and pin tables (`src/model/epbox-parts.js`, drawn by
  `src/model/epbox.js` and `src/EpBoxFace.jsx`). What Beckhoff's pages leave
  open is listed per part as "Not confirmed". New: the B17 hybrid cable,
  TwinSAFE boxes in the FSoE check, pin-2 inputs of IO-Link boxes in Simulate,
  and the PROFINET coupler boxes EP9300 / ER9320, whose boxes run behind an
  EL6631. Power sockets of the boxes are drawn but cannot be cabled yet.
- **EtherCAT Box (IP67) faces to scale** (board 10): all 16 EP / EPP / EQ
  boxes drawn in mm from Beckhoff's dimension drawings and product pictures:
  the stepped housing edges, plates and mounting holes, every socket with
  its real pin face (3- and 4-pin M8, 5- and 8-pin M12, 7/8", OCT, B23),
  LEDs, label fields and the printed X40 / X41 (EtherCAT) and X60 / X61
  (power). Wires attach to the sockets; a two-channel socket takes one wire
  per pin. EP7402-0057 is landscape with its X40 junction port, EP3182-1002
  has 2 AI + 2 DO, EP7041-0002 two inputs and an output. Hover a socket for
  its pin table. Validation now accepts the M8 EtherCAT cords and the B23
  hybrid cable.
- **KL LEDs after the product pictures**: older KL terminals (KL1104,
  KL2134, KL3054, KL3204, KL4004, KL9100) have large round LEDs, newer ones
  (KL1408, KL1418, KL2408, KL4404) eight small round LEDs on a grey panel;
  KL9100 moved to the 12 mm feed face with its verified clamps.
- **Drag-and-drop, realistic cables** with seated plugs (§4). EC1100 /
  EC1110 are drawn on the EK1100 / EK1110 faces with their push-in
  clamps (orange release buttons).
- **Simulate** (v0.2-dev, §11): PLCSIM's engine inside the configurator,
  with live I/O and LEDs.
- **Fix: removing a rail** no longer drops the project name and every
  free-placed device.
- **FSoE realism fix** — Safety over EtherCAT now models the real black-
  channel behaviour: it rides only EtherCAT cabling + the E-bus backplane,
  requires both safe I/O and a TwinSAFE Logic, and never appears on field
  wiring. New validation warning for safe I/O with no logic.
- **Visible backplane** — E-bus and power-contact potential groups drawn
  as bars in the lanes around each rail (see §1).
- **Multiple stations per rail** — devices can't be added dangling past
  an end cover (they slot in before it); a ＋ new group toggle / inspector
  gap starts a separate, visibly-gapped station on the same rail. Backplane
  and validation both run per station segment.
- **Direct wire routing** — wires hug their ports instead of dropping to
  the rail, greatly reducing overhang/coverage.
- **Powered-only LEDs** — terminal LEDs light only when the device is fed
  by a coupler/embedded PC (dark when stranded).
- **TwinSAFE master rules corrected** — EL1918 integrated logic and the
  TwinCAT Safety PLC count as FSoE masters (an EL6910 is not required).
- **EtherCAT Topology view** (see §8) + IPC accessories in the catalog
  (UPS/battery/dome; see §2).

## Roadmap / not yet done

**v0.2 plan:** see [`docs/ROADMAP-v0.2.md`](docs/ROADMAP-v0.2.md) — electrical
simulation, multimeter + oscilloscope, PLCSIM integration, TwinCAT connector.

*Original items:*
1. **Exhaustive catalog & variants** — the catalog is a broad
   representative set, not every SKU. A generated `catalog.json` scraped
   from beckhoff.com/infosys (and vendor sites) would give full family
   coverage and every variant suffix. Third-party specs are approximate.
2. **True `.xlsx`** (Office Open XML) export — currently SpreadsheetML
   `.xls` (opens as a real spreadsheet; Excel may show a format-notice).
   Bundling SheetJS would remove the notice.
3. **Real product imagery** — faces are original stylized SVG. A
   photo-accurate render would need per-part reference art.
4. **Obstacle-avoiding wire routing** with a per-wire duct override.
5. **On-canvas drag-to-reorder** of free components onto rails / groups;
   snapping and alignment guides.
6. **IO-Link topology rules** — enforce one device per master port,
   port class (A/B) compatibility, and process-data width.
7. **Cable length estimation** & wire-duct fill for the BOM.
8. **Multi-rail EtherCAT topology** (junction/branch modelling) and
   automatic frame/bandwidth calculation.
9. **Starter templates** and shareable links (the named project library
   itself now exists — see §9).
10. **Per-part datasheet deep links** for third-party brands.

*Proposed (2026-07-24 review — WAGO Smart Designer gap analysis + realism):*

Electrical accuracy
11. **Analog signal-type per channel** — 0–10 V / 4–20 mA / RTD / TC /
    2-3-4-wire per AI channel; validate against the wired sensor and flag
    missing excitation/feed.
12. **24 V load budget with diversity factor** — roll up sensor + I/O +
    coupler draw with a utilisation factor, per PSU (beyond worst-case).
13. **Heat / power-dissipation estimate** — per-device loss summed for
    cabinet thermal load + climate-control sizing hint.
14. **Power-feed auto-insert (one-click)** — the existing EL9410 /
    EL91xx / EL9080 *warnings* place the terminal at the right index.
15. **Motor↔drive sizing helper** — match AX drive to AM motor
    (current/voltage/OCT compatibility); warn on mismatch.
16. **Redundancy modelling** — EtherCAT cable ring / second master port;
    flag single points of failure.

Network / EtherCAT
17. **Bandwidth + cycle-time estimate** — process-image bytes → frame
    length → minimum cycle time; warn when device count exceeds a target.
18. **Logical topology view** — network graph of couplers/junctions/EP
    boxes showing EtherCAT traversal order (line/star/tree).
19. **Hot-Connect group modelling** — define groups, assign devices,
    validate ID switches per group.
20. **ESI import** — parse Beckhoff/vendor ESI XML to auto-populate
    identity + PDO/process-data (biggest accuracy multiplier).
21. **Firmware / HW revision fields** — per terminal, warn on known
    coupler/terminal incompatibilities.
22. **Scan-compare** — import a real TwinCAT `EtherCAT > Scan` and diff
    against the design (missing / extra / mismatched); closes the loop on
    the existing XML and AutomationML exports.

Documentation / export
23. **Cable schedule (from–to list)** — wire#, from device.point, to
    device.point, type, gauge, length → CSV/Excel.
24. **Auto device tags + terminal numbering** — IEC 81346 designations
    and terminal numbers flowing into BOM, marking, and cable schedule.
25. **Spare-capacity report** — free DI/DO/AI/AO channels, spare E-bus
    mA, spare Up amps, spare rail mm, as a "% spare" summary.
26. **BOM enrichment** — group by manufacturer, optional unit price /
    lead-time, subtotals → purchasing-ready.
27. **Print-ready sheet + title block** — A3 layout PDF with a real
    title block (project, author, rev, date).

Layout / workflow
28. **Cabinet / enclosure layout** — place rails, wireways/ducts and
    DIN-rail lengths in a cabinet outline; rail-fill % and duct-fill %.
29. **Starter templates / station library** — droppable pre-built rails
    and reusable sub-assemblies.
30. **Project revisions + change history** — named snapshots with a diff.

WAGO-Smart-Designer parity items still open: terminal-strip modelling
with jumpers/potential-combs, marker-strip printout, parametric part
finder, CAE (EPLAN/WSCAD/Zuken) interchange, CAD/DXF geometry export.
The "no non-electrical parts" rule blocks mechanical accessory
enforcement (end plates / end stops); revisit that rule if that check is
wanted.
