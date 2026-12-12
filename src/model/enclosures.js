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
  { id: "AX 1003.000", brand: "Rittal", series: "AX stainless", W: 300, H: 300, D: 210, plate: { W: 250, H: 275 }, mat: "Stainless steel 1.4301" },
  { id: "AX 1005.000", brand: "Rittal", series: "AX stainless", W: 300, H: 380, D: 210, plate: { W: 250, H: 355 }, mat: "Stainless steel 1.4301" },
  { id: "AX 1006.000", brand: "Rittal", series: "AX stainless", W: 380, H: 380, D: 210, plate: { W: 330, H: 355 }, mat: "Stainless steel 1.4301" },
  { id: "AX 1007.000", brand: "Rittal", series: "AX stainless", W: 500, H: 500, D: 210, plate: { W: 450, H: 475 }, mat: "Stainless steel 1.4301" },
  { id: "AX 1008.000", brand: "Rittal", series: "AX stainless", W: 380, H: 600, D: 210, plate: { W: 330, H: 575 }, mat: "Stainless steel 1.4301" },
  { id: "AX 1009.000", brand: "Rittal", series: "AX stainless", W: 600, H: 380, D: 210, plate: { W: 550, H: 355 }, mat: "Stainless steel 1.4301" },
  { id: "AX 1010.000", brand: "Rittal", series: "AX stainless", W: 600, H: 600, D: 210, plate: { W: 550, H: 575 }, mat: "Stainless steel 1.4301" },
  { id: "AX 1011.000", brand: "Rittal", series: "AX stainless", W: 380, H: 300, D: 210, plate: { W: 330, H: 275 }, mat: "Stainless steel 1.4301" },
  { id: "AX 1012.000", brand: "Rittal", series: "AX stainless", W: 600, H: 760, D: 210, plate: { W: 550, H: 735 }, mat: "Stainless steel 1.4301" },
  { id: "AX 1013.000", brand: "Rittal", series: "AX stainless", W: 500, H: 500, D: 300, plate: { W: 450, H: 475 }, mat: "Stainless steel 1.4301" },
  { id: "AX 1014.000", brand: "Rittal", series: "AX stainless", W: 760, H: 760, D: 300, plate: { W: 705, H: 735 }, mat: "Stainless steel 1.4301" },
  { id: "AX 1015.000", brand: "Rittal", series: "AX stainless", W: 400, H: 500, D: 210, plate: { W: 350, H: 475 }, mat: "Stainless steel 1.4301" },
  { id: "AX 1016.000", brand: "Rittal", series: "AX stainless", W: 800, H: 1000, D: 300, plate: { W: 745, H: 975 }, mat: "Stainless steel 1.4301" },
  { id: "AX 1017.000", brand: "Rittal", series: "AX stainless", W: 800, H: 1200, D: 300, plate: { W: 745, H: 1175 }, mat: "Stainless steel 1.4301" },
  { id: "AX 1018.000", brand: "Rittal", series: "AX stainless", W: 1000, H: 1000, D: 300, plate: { W: 945, H: 975 }, mat: "Stainless steel 1.4301" },
  { id: "AX 1019.000", brand: "Rittal", series: "AX stainless", W: 1000, H: 1200, D: 300, plate: { W: 945, H: 1175 }, mat: "Stainless steel 1.4301" },
  { id: "AX 1031.000", brand: "Rittal", series: "AX", W: 380, H: 300, D: 210, plate: { W: 330, H: 275 }, mat: "Sheet steel" },
  { id: "AX 1033.000", brand: "Rittal", series: "AX", W: 300, H: 300, D: 210, plate: { W: 250, H: 275 }, mat: "Sheet steel" },
  { id: "AX 1037.000", brand: "Rittal", series: "AX", W: 400, H: 800, D: 300, plate: { W: 345, H: 775 }, mat: "Sheet steel" },
  { id: "AX 1038.000", brand: "Rittal", series: "AX", W: 380, H: 600, D: 210, plate: { W: 330, H: 575 }, mat: "Sheet steel" },
  { id: "AX 1045.000", brand: "Rittal", series: "AX", W: 400, H: 500, D: 210, plate: { W: 350, H: 475 }, mat: "Sheet steel" },
  { id: "AX 1055.000", brand: "Rittal", series: "AX", W: 800, H: 600, D: 300, plate: { W: 750, H: 575 }, mat: "Sheet steel" },
  { id: "AX 1057.000", brand: "Rittal", series: "AX", W: 500, H: 700, D: 250, plate: { W: 450, H: 675 }, mat: "Sheet steel" },
  { id: "AX 1059.000", brand: "Rittal", series: "AX", W: 600, H: 800, D: 400, plate: { W: 545, H: 775 }, mat: "Sheet steel" },
  { id: "AX 1073.000", brand: "Rittal", series: "AX", W: 760, H: 760, D: 300, plate: { W: 705, H: 735 }, mat: "Sheet steel" },
  { id: "AX 1077.000", brand: "Rittal", series: "AX", W: 760, H: 760, D: 210, plate: { W: 705, H: 735 }, mat: "Sheet steel" },
  { id: "AX 1090.000", brand: "Rittal", series: "AX", W: 600, H: 1000, D: 250, plate: { W: 545, H: 975 }, mat: "Sheet steel" },
  { id: "AX 1091.000", brand: "Rittal", series: "AX", W: 600, H: 1000, D: 400, plate: { W: 545, H: 975 }, mat: "Sheet steel" },
  { id: "AX 1110.000", brand: "Rittal", series: "AX", W: 1000, H: 1000, D: 300, plate: { W: 945, H: 975 }, mat: "Sheet steel" },
  { id: "AX 1114.000", brand: "Rittal", series: "AX", W: 1000, H: 1400, D: 300, plate: { W: 945, H: 1375 }, mat: "Sheet steel" },
  { id: "AX 1115.000", brand: "Rittal", series: "AX", W: 1000, H: 1400, D: 400, plate: { W: 945, H: 1375 }, mat: "Sheet steel" },
  { id: "AX 1116.000", brand: "Rittal", series: "AX", W: 1200, H: 1200, D: 400, plate: { W: 1145, H: 1175 }, mat: "Sheet steel" },
  { id: "AX 1130.000", brand: "Rittal", series: "AX", W: 1000, H: 760, D: 300, plate: { W: 945, H: 735 }, mat: "Sheet steel" },
  { id: "AX 1180.000", brand: "Rittal", series: "AX", W: 800, H: 1000, D: 300, plate: { W: 745, H: 975 }, mat: "Sheet steel" },
  { id: "AX 1181.000", brand: "Rittal", series: "AX", W: 800, H: 1000, D: 400, plate: { W: 745, H: 975 }, mat: "Sheet steel" },
  { id: "AX 1213.000", brand: "Rittal", series: "AX", W: 1000, H: 1200, D: 300, plate: { W: 945, H: 1175 }, mat: "Sheet steel" },
  { id: "AX 1214.000", brand: "Rittal", series: "AX", W: 1000, H: 1200, D: 400, plate: { W: 945, H: 1175 }, mat: "Sheet steel" },
  { id: "AX 1260.000", brand: "Rittal", series: "AX", W: 600, H: 1200, D: 300, plate: { W: 545, H: 1175 }, mat: "Sheet steel" },
  { id: "AX 1261.000", brand: "Rittal", series: "AX", W: 600, H: 1200, D: 400, plate: { W: 545, H: 1175 }, mat: "Sheet steel" },
  { id: "AX 1280.000", brand: "Rittal", series: "AX", W: 800, H: 1200, D: 300, plate: { W: 745, H: 1175 }, mat: "Sheet steel" },
  { id: "AX 1281.000", brand: "Rittal", series: "AX", W: 800, H: 1200, D: 400, plate: { W: 745, H: 1175 }, mat: "Sheet steel" },
  { id: "AX 1302.000", brand: "Rittal", series: "AX stainless", W: 300, H: 380, D: 210, plate: { W: 250, H: 355 }, mat: "Stainless steel 1.4404" },
  { id: "AX 1303.000", brand: "Rittal", series: "AX stainless", W: 380, H: 380, D: 210, plate: { W: 330, H: 355 }, mat: "Stainless steel 1.4404" },
  { id: "AX 1304.000", brand: "Rittal", series: "AX stainless", W: 600, H: 600, D: 210, plate: { W: 550, H: 575 }, mat: "Stainless steel 1.4404" },
  { id: "AX 1305.000", brand: "Rittal", series: "AX stainless", W: 1000, H: 1200, D: 300, plate: { W: 945, H: 1175 }, mat: "Stainless steel 1.4404" },
  { id: "AX 1338.000", brand: "Rittal", series: "AX", W: 380, H: 600, D: 350, plate: { W: 330, H: 575 }, mat: "Sheet steel" },
  { id: "AX 1339.000", brand: "Rittal", series: "AX", W: 600, H: 380, D: 350, plate: { W: 550, H: 355 }, mat: "Sheet steel" },
  { id: "AX 1350.000", brand: "Rittal", series: "AX", W: 500, H: 500, D: 300, plate: { W: 450, H: 475 }, mat: "Sheet steel" },
  { id: "AX 1376.000", brand: "Rittal", series: "AX", W: 600, H: 760, D: 350, plate: { W: 550, H: 735 }, mat: "Sheet steel" },
  { id: "AX 1380.000", brand: "Rittal", series: "AX", W: 380, H: 380, D: 210, plate: { W: 330, H: 355 }, mat: "Sheet steel" },
  { id: "AX 1432.000", brand: "Rittal", series: "AX plastic", W: 250, H: 350, D: 150, plate: { W: 155, H: 275 }, mat: "Plastic" },
  { id: "AX 1434.000", brand: "Rittal", series: "AX plastic", W: 300, H: 400, D: 200, plate: { W: 205, H: 325 }, mat: "Plastic" },
  { id: "AX 1444.000", brand: "Rittal", series: "AX plastic", W: 400, H: 400, D: 200, plate: { W: 305, H: 325 }, mat: "Plastic" },
  { id: "AX 1446.000", brand: "Rittal", series: "AX plastic", W: 400, H: 600, D: 200, plate: { W: 305, H: 525 }, mat: "Plastic" },
  { id: "AX 1448.000", brand: "Rittal", series: "AX plastic", W: 400, H: 400, D: 200, plate: { W: 305, H: 325 }, mat: "Plastic, viewing window" },
  { id: "AX 1449.000", brand: "Rittal", series: "AX plastic", W: 400, H: 600, D: 200, plate: { W: 305, H: 525 }, mat: "Plastic, viewing window" },
  { id: "AX 1453.000", brand: "Rittal", series: "AX plastic", W: 500, H: 500, D: 300, plate: { W: 405, H: 425 }, mat: "Plastic" },
  { id: "AX 1454.000", brand: "Rittal", series: "AX plastic", W: 500, H: 500, D: 300, plate: { W: 405, H: 425 }, mat: "Plastic, viewing window" },
  { id: "AX 1466.000", brand: "Rittal", series: "AX plastic", W: 600, H: 600, D: 200, plate: { W: 505, H: 525 }, mat: "Plastic" },
  { id: "AX 1467.000", brand: "Rittal", series: "AX plastic", W: 600, H: 600, D: 200, plate: { W: 505, H: 525 }, mat: "Plastic, viewing window" },
  { id: "AX 1468.000", brand: "Rittal", series: "AX plastic", W: 600, H: 800, D: 300, plate: { W: 505, H: 725 }, mat: "Plastic" },
  { id: "AX 1469.000", brand: "Rittal", series: "AX plastic", W: 600, H: 800, D: 300, plate: { W: 505, H: 725 }, mat: "Plastic, viewing window" },
  { id: "AX 1479.000", brand: "Rittal", series: "AX plastic", W: 800, H: 1000, D: 300, plate: { W: 705, H: 925 }, mat: "Plastic, viewing window" },
  { id: "AX 1480.000", brand: "Rittal", series: "AX plastic", W: 800, H: 1000, D: 300, plate: { W: 705, H: 925 }, mat: "Plastic" },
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
  sce("SCE-16EL1608LP", "EL", "3R, 4, 12", "IP 66", 16, 16, 8, "SCE-16P16", 13, 13, "Carbon steel"),
  sce("SCE-20EL1608LP", "EL", "3R, 4, 12", "IP 66", 20, 16, 8, "SCE-20P16", 17, 13, "Carbon steel"),
  sce("SCE-20EL2008LP", "EL", "3R, 4, 12", "IP 66", 20, 20, 8, "SCE-20P20", 17, 17, "Carbon steel"),
  sce("SCE-24EL2408LP", "EL", "3R, 4, 12", "IP 66", 24, 24, 8, "SCE-24P24", 21, 21, "Carbon steel"),
  sce("SCE-30EL2408LP", "EL", "3R, 4, 12", "IP 66", 30, 24, 8, "SCE-30P24", 27, 21, "Carbon steel"),
  sce("SCE-30EL3010LP", "EL", "3R, 4, 12", "IP 66", 30, 30, 10, "SCE-30P30", 27, 27, "Carbon steel"),
  sce("SCE-36EL3010LP", "EL", "3R, 4, 12", "IP 66", 36, 30, 10, "SCE-36P30", 33, 27, "Carbon steel"),
  sce("SCE-36EL3012LP", "EL", "3R, 4, 12", "IP 66", 36, 30, 12, "SCE-36P30", 33, 27, "Carbon steel"),
  sce("SCE-42EL3612LP", "EL", "3R, 4, 12", "IP 66", 42, 36, 12, "SCE-42P36", 39, 33, "Carbon steel"),
  sce("SCE-20N1606LP", "N", "1", "IP 30", 20, 16, 6, "SCE-20N16MP", 18, 14, "Carbon steel"),
  sce("SCE-20N1608LP", "N", "1", "IP 30", 20, 16, 8, "SCE-20N16MP", 18, 14, "Carbon steel"),
  sce("SCE-24N2408LP", "N", "1", "IP 30", 24, 24, 8, "SCE-24N24MP", 22, 22, "Carbon steel"),
  sce("SCE-36N3008LP", "N", "1", "IP 30", 36, 30, 8, "SCE-36N30MP", 34, 28, "Carbon steel"),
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
export function panelLayout(rails, byId, e, extraH = 0) {
  const u = usable(e);
  const lens = rails.map((r) => r.items.reduce((a, x) => a + (byId[x.catId]?.w || 0), 0) + 2 * P.END);
  const needW = P.DUCT_W + P.GAP + Math.max(0, ...lens) + P.GAP;
  const needH = P.DUCT_H + rails.length * (P.GAP + P.TERM_H + P.GAP + P.DUCT_H) + extraH;
  const railLen = u.W - P.DUCT_W - 2 * P.GAP;
  return { u, lens, needW, needH, railLen, fitsW: needW <= u.W, fitsH: needH <= u.H, fits: needW <= u.W && needH <= u.H };
}

/* Smallest enclosure (by plate area) that fits, optionally within a brand. */
/* Smallest enclosure that fits. Painted sheet steel (AX, KX, VX25, SCE carbon
 * steel) is preferred; stainless and plastic only when asked by series. */
const PLAIN = (e) => !/stainless|plastic/i.test(e.series + " " + e.mat);
export function smallestFit(rails, byId, brand, any = false, extraH = 0) {
  return ENCLOSURES.filter((e) => (!brand || e.brand === brand) && (any || PLAIN(e)))
    .map((e) => ({ e, L: panelLayout(rails, byId, e, extraH) }))
    .filter((x) => x.L.fits)
    .sort((a, b) => a.L.u.W * a.L.u.H - b.L.u.W * b.L.u.H)[0]?.e || null;
}
