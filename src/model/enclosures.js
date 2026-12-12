/* Enclosure catalog for the Panel view. Every size below was read on the
 * maker's own product page (2026-12-12): rittal.com product pages
 * (WHD and "Dimensions mounting plate (W x H)") and saginawcontrol.com
 * part-number pages (H x W x D in inches, back panel H x W).
 * W, H, D are outside dimensions in mm; plate is the usable mounting
 * plate / subpanel W x H in mm. SCE inch values are kept as given. */

const IN = 25.4;
const sce = (id, series, nema, ip, h, w, d, panelId, ph, pw, mat) => ({
  id, brand: "SCE", series, nema, ip, W: w * IN, H: h * IN, D: d * IN, inch: { h, w, d },
  plate: { id: panelId, W: pw * IN, H: ph * IN, inch: { h: ph, w: pw } }, mat,
});

export const ENCLOSURES = [
  // Rittal AX compact enclosures, sheet steel, mounting plate included
  { id: "AX 1034.000", brand: "Rittal", series: "AX", W: 300, H: 400, D: 210, plate: { W: 250, H: 375 }, mat: "Sheet steel" },
  { id: "AX 1039.000", brand: "Rittal", series: "AX", W: 600, H: 380, D: 210, plate: { W: 550, H: 355 }, mat: "Sheet steel" },
  { id: "AX 1050.000", brand: "Rittal", series: "AX", W: 500, H: 500, D: 210, plate: { W: 450, H: 475 }, mat: "Sheet steel" },
  { id: "AX 1060.000", brand: "Rittal", series: "AX", W: 600, H: 600, D: 210, plate: { W: 550, H: 575 }, mat: "Sheet steel" },
  { id: "AX 1054.000", brand: "Rittal", series: "AX", W: 600, H: 600, D: 250, plate: { W: 550, H: 575 }, mat: "Sheet steel" },
  { id: "AX 1360.000", brand: "Rittal", series: "AX", W: 600, H: 600, D: 350, plate: { W: 550, H: 575 }, mat: "Sheet steel" },
  { id: "AX 1076.000", brand: "Rittal", series: "AX", W: 600, H: 760, D: 210, plate: { W: 550, H: 735 }, mat: "Sheet steel" },
  { id: "AX 1058.000", brand: "Rittal", series: "AX", W: 600, H: 800, D: 250, plate: { W: 545, H: 775 }, mat: "Sheet steel" },
  { id: "AX 1100.000", brand: "Rittal", series: "AX", W: 1000, H: 760, D: 210, plate: { W: 945, H: 735 }, mat: "Sheet steel" },
  // Rittal KX terminal boxes: no mounting plate, rail goes on the base
  { id: "KX 1530.000", brand: "Rittal", series: "KX", W: 300, H: 150, D: 120, plate: null, mat: "Sheet steel", note: "with gland plate" },
  { id: "KX 1517.000", brand: "Rittal", series: "KX", W: 300, H: 200, D: 80, plate: null, mat: "Sheet steel" },
  { id: "KX 1527.000", brand: "Rittal", series: "KX", W: 800, H: 200, D: 120, plate: null, mat: "Sheet steel" },
  // Rittal VX25 bayed floor-standing enclosures, single door, mounting plate included
  { id: "VX 8606.000", brand: "Rittal", series: "VX25", W: 600, H: 2000, D: 600, plate: { W: 499, H: 1896 }, mat: "Sheet steel" },
  { id: "VX 8806.000", brand: "Rittal", series: "VX25", W: 800, H: 2000, D: 600, plate: { W: 699, H: 1896 }, mat: "Sheet steel" },
  { id: "VX 8808.000", brand: "Rittal", series: "VX25", W: 800, H: 2000, D: 800, plate: { W: 699, H: 1896 }, mat: "Sheet steel" },
  // SCE wall-mount: N = NEMA 1 (flat subpanel MP), EL = NEMA 4/12 (bent subpanel P)
  sce("SCE-16N1206LP", "N", "1", "IP 30", 16, 12, 6, "SCE-16N12MP", 14, 10, "Carbon steel"),
  sce("SCE-24N2008LP", "N", "1", "IP 30", 24, 20, 8, "SCE-24N20MP", 22, 18, "Carbon steel"),
  sce("SCE-30N2408LP", "N", "1", "IP 30", 30, 24, 8, "SCE-30N24MP", 28, 22, "Carbon steel"),
  sce("SCE-24EL2008LP", "EL", "4, 12", "IP 66", 24, 20, 8, "SCE-24P20", 21, 17, "Carbon steel"),
  sce("SCE-24EL2008SSLP", "EL", "4X", "IP 66", 24, 20, 8, "SCE-24P20", 21, 17, "Stainless steel"),
  sce("SCE-30EL2410LP", "EL", "4, 12", "IP 66", 30, 24, 10, "SCE-30P24", 27, 21, "Carbon steel"),
];
export const enclosureById = Object.fromEntries(ENCLOSURES.map((e) => [e.id, e]));

/* Usable mounting area: the plate, or for a box without one (KX) the inside
 * of the base less 20 mm a side; that margin is an assumption, flagged. */
export const usable = (e) => e.plate ? { W: e.plate.W, H: e.plate.H, assumed: false }
  : { W: e.W - 40, H: e.H - 40, assumed: true };

// panel layout constants, mm
export const P = { DUCT_W: 40, DUCT_H: 40, TERM_H: 100, GAP: 10, END: 10 };

/* Lay the rails out on the plate: a horizontal 40 mm duct above and below
 * every rail, a vertical duct down the left. Returns sizes and fit. */
export function panelLayout(rails, byId, e) {
  const u = usable(e);
  const lens = rails.map((r) => r.items.reduce((a, x) => a + (byId[x.catId]?.w || 0), 0) + 2 * P.END);
  const needW = P.DUCT_W + P.GAP + Math.max(0, ...lens) + P.GAP;
  const needH = P.DUCT_H + rails.length * (P.GAP + P.TERM_H + P.GAP + P.DUCT_H);
  const railLen = u.W - P.DUCT_W - 2 * P.GAP;
  return { u, lens, needW, needH, railLen, fitsW: needW <= u.W, fitsH: needH <= u.H, fits: needW <= u.W && needH <= u.H };
}

/* Smallest enclosure (by plate area) that fits, optionally within a brand. */
export function smallestFit(rails, byId, brand) {
  return ENCLOSURES.filter((e) => !brand || e.brand === brand)
    .map((e) => ({ e, L: panelLayout(rails, byId, e) }))
    .filter((x) => x.L.fits)
    .sort((a, b) => a.L.u.W * a.L.u.H - b.L.u.W * b.L.u.H)[0]?.e || null;
}
