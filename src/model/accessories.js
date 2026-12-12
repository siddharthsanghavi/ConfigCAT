/* Rittal system accessories listed as fitting the AX compact enclosure, read
 * from the "Accessories" tab of rittal.com's AX 1060.000 product page
 * (2026-12-12). Article numbers and names are Rittal's. Product families
 * with many variants (cable glands PRO68835 / PRO68836, wiring plan pocket
 * PRO14788) are left out until a size is chosen. Listed for AX only: other
 * series' pages have not been read yet. */

export const RITTAL_ACC = {
  AX: [
    ["Cable entry and strain relief", [
      ["2564300", "Plastic gland plate"], ["2574100", "Metal gland plate"],
      ["2564200", "Plastic gland plate, modular"], ["2564450", "Two-part gland plate with foam rubber cable clamp strip"],
    ]],
    ["Cable routing inside the enclosure", [
      ["4696000", "Support strip, 540 mm (20 pcs)"], ["4596000", "Support strip, 490 mm (20 pcs)"],
      ["8800130", "Support strip, 590 mm (20 pcs)"], ["8619410", "Cable clamp rail, 554 mm (2 pcs)"],
      ["2394100", "Base configuration rail (4 pcs)"],
    ]],
    ["Mounting systems for interior installation", [
      ["2394210", "Rail for interior installation AX"], ["8619720", "Punched section with mounting flange, 14 × 39 mm"],
      ["8619760", "Punched section with mounting flange, 14 × 39 mm"], ["8617130", "Punched section with mounting flange, 23 × 64 mm"],
      ["8617800", "Support rail 48 × 26 mm"],
    ]],
    ["19\" interior installation", [["8619500", "Swing frame, small"], ["8619510", "Swing frame, small"], ["8619520", "Swing frame, small"]]],
    ["Lighting and power distribution", [["2500100", "LED system light"]]],
    ["Operation and monitoring", [["2731010", "Viewing window"], ["2746010", "Operating panel"], ["2761010", "Viewing window"]]],
    ["Locking", [
      ["2537100", "Mini-comfort handle AX"], ["2537300", "Mini-comfort handle AX"], ["2537400", "Mini-comfort handle AX"],
      ["2537500", "Mini-comfort handle AX"], ["2420010", "Cam lock"], ["2575010", "T handle"], ["2572010", "T handle"],
      ["2577000", "Plastic handles"], ["2577010", "Plastic handles"], ["2533100", "Plastic handles"],
      ["2307000", "Lock insert"], ["2460000", "Lock insert"], ["2460650", "Lock insert"], ["2461000", "Lock insert"],
      ["2462000", "Lock insert"], ["2463000", "Lock insert"], ["2464000", "Lock insert"], ["2465000", "Lock insert"],
      ["2466000", "Lock insert"], ["2476100", "Lock cover"], ["2493000", "Lock cover"],
    ]],
    ["Panelling", [["2449010", "180° hinge"], ["2473010", "Protective roof"], ["2426500", "Dust guard trim"], ["1381660", "Interior door"], ["2519020", "Door stay"]]],
    ["Erecting and fastening", [["2584100", "Pole clamp"], ["2505510", "Wall angle"], ["2503020", "Wall mounting bracket"], ["2508020", "Wall mounting bracket"], ["1199100", "Baying kit"]]],
    ["Assembly and servicing", [["2515300", "Wiring plan pocket of sheet steel"], ["4052000", "Multitool"]]],
  ],
};
export const accById = Object.fromEntries(Object.values(RITTAL_ACC).flatMap((gs) => gs.flatMap(([, it]) => it.map(([id, name]) => [id, name]))));
