/* Beckhoff EtherCAT Box (IP67): verified data and to-scale faces.
 *
 * Sources (beckhoff.com, read 2026-12-13):
 *  - the dimension drawings for EPxxxx-0001, EPxxxx-x021, EPxxxx-0002,
 *    EP31x2-0002, EP5xx1-0002, EP6224-2022, EP7402-0057, EQxxxx-0022 and
 *    EPP1004-0061 (multimedia.beckhoff.com, "…__web_dimensions")
 *  - each part's product picture and the pin legend printed beside it on its
 *    product page: every pin table below comes from those legends
 *  - Infosys "EP7402": its I/O and motor sockets, and the M8 socket drawing
 *    that gives the 4-pin face (4 top left, 2 top right, 3 bottom left,
 *    1 bottom right)
 * EP7211-0034 has no dimension drawing: its face is measured from the product
 * picture, scaled to the published 60 × 150 mm.
 *
 * Everything is in mm with the origin at the housing's top-left corner; the
 * face scales it by EP_PX_PER_MM. Connection points come out in px. */
export const EP_PX_PER_MM = 2.2;

const PIN = {
  ecat: "M8 socket, 4-pin: 1 Tx+ · 2 Rx+ · 3 Rx− · 4 Tx−",
  ecatP: "M8 socket, P-coded: 1 Tx+ / GND S · 2 Rx+ / GND P · 3 Rx− / UP · 4 Tx− / US",
  pwr: "M8, 4-pin: 1 +24 V US · 2 +24 V UP · 3 GND S · 4 GND P",
  pwrGnd: "M8, 4-pin: 1 +24 V US · 2 +24 V UP · 3 GND · 4 GND",
  di8: "M8 socket, 3-pin: 1 +24 V US · 3 GND · 4 input",
  di8s: "M8 socket, 3-pin: 1 +24 V US · 3 GND S · 4 input",
  do8: "M8 socket, 3-pin: 1 +24 V UP · 3 GND P · 4 output",
  dio8: "M8 socket, 3-pin: 1 +24 V UP · 3 GND · 4 input / output",
  dioP: "M8 socket, 3-pin: 1 +24 V UP1 · 3 GND P · 4 input / output",
  do12: "M12 socket, 5-pin: 1 +24 V US · 2 output B · 3 GND · 4 output A · 5 n.c.",
  ai12: "M12 socket, 5-pin: 1 sensor supply UP · 2 input + · 3 GND P · 4 input − · 5 shield",
  aido12: "M12 socket, 5-pin: 1 sensor supply UP · 2 analog input · 3 digital output · 4 GND P · 5 shield",
  ao12: "M12 socket, 5-pin: 1 output + · 2 +24 V UP · 3 output − · 4 GND P · 5 shield",
  enc12: "M12 socket, 8-pin: 1 GND S · 2 encoder supply · 3 A · 4 /Error · 5 B · 6 Latch · 7 C · 8 Gate",
  stepMotor: "Stepper motor, M12 socket, 5-pin: 1 A1 · 2 A2 · 3 B1 · 4 B2 · 5 n.c.",
  stepSupply: "Motor supply, M12, 5-pin: 1 and 2 V motor · 3 and 4 GND motor · 5 n.c.",
  stepIo: "M12 socket, 5-pin: 1 +24 V US · 2 input B · 3 GND · 4 input A · 5 output",
  stepEnc: "Encoder, M12 socket, 5-pin: 1 GND · 2 V enc · 3 A · 4 B · 5 C",
  iol: "IO-Link Class A, M12 socket, 5-pin: 1 L+ · 2 n.c. · 3 L− · 4 C/Q · 5 n.c.",
  oct: "A U · B W · C V · 1 +brake · 2 −brake · 3 +OCT · 4 −OCT · 5 n.c. · ⏚",
  pwr78: '7/8", 5-pin: 1 GND P · 2 GND S · 3 ⏚ · 4 +24 V US · 5 +48 V UP',
  dioEq: "M12 socket, 5-pin: 1 +24 V UP · 2 input / output B · 3 GND P · 4 input / output A · 5 FE",
  dioMdr: "M8 socket, 4-pin: 1 US1 24 V out · 2 input / output B · 3 GND S · 4 input / output A",
  mdrMotor: "M8 socket, 5-pin, b-coded: 1 U · 2 V · 3 brake · 4 W · 5 GND P",
};

/* Part data. `house` is the housing drawing, `lay` the socket layout on it,
 * `inferred` what is not from a Beckhoff source. A socket's `sig` lists the
 * channels it carries: [role, pin (null = the socket's only signal), channel]. */
const DIO = "each channel can be an input or an output";
export const EP_SPEC = {
  "EP1008-0001": { w: 30, h: 126.5, house: "h30", lay: "m8x8", role: "di", pin: PIN.di8, pwrPin: PIN.pwrGnd },
  "EP1018-0001": { w: 30, h: 126.5, house: "h30", lay: "m8x8", role: "di", pin: PIN.di8, pwrPin: PIN.pwrGnd },
  "EP2338-0001": { w: 30, h: 126.5, house: "h30", lay: "m8x8", role: "do", pin: PIN.dio8, pwrPin: PIN.pwrGnd,
    inferred: [`${DIO}; the app treats all 8 as outputs`] },
  "EP1809-0021": { w: 60, h: 126.5, house: "h60", lay: "m8x16", role: "di", pin: PIN.di8s, pwrPin: PIN.pwr },
  "EP2809-0021": { w: 60, h: 126.5, house: "h60", lay: "m8x16", role: "do", pin: PIN.do8, pwrPin: PIN.pwr },
  "EP2008-0002": { w: 30, h: 126.5, house: "h30", lay: "m12x4", pwrPin: PIN.pwrGnd,
    socks: [0, 1, 2, 3].map((s) => ({ pin: PIN.do12, nums: [2 * s, 2 * s + 1], sig: [["do", 4, 2 * s + 1], ["do", 2, 2 * s + 2]] })) },
  "EP3174-0002": { w: 30, h: 126.5, house: "h30", lay: "m12x4", pwrPin: PIN.pwr,
    socks: [0, 1, 2, 3].map((s) => ({ pin: PIN.ai12, nums: [s + 1], sig: [["ai", null, s + 1]] })) },
  "EP3182-1002": { w: 30, h: 126.5, house: "h30", lay: "m12x4", pwrPin: PIN.pwr,
    socks: [0, 1].map((s) => ({ pin: PIN.aido12, nums: [s + 1], sig: [["ai", 2, s + 1], ["do", 3, s + 3]] })) },
  "EP4174-0002": { w: 30, h: 126.5, house: "h30", lay: "m12x4", pwrPin: PIN.pwr,
    socks: [0, 1, 2, 3].map((s) => ({ pin: PIN.ao12, nums: [s + 1], sig: [["ao", null, s + 1]] })),
    inferred: ["the socket numbers 1–4 printed on the housing, taken from the EP3174-0002"] },
  "EP5151-0002": { w: 30, h: 126.5, house: "h30", lay: "enc", pwrPin: PIN.pwr,
    inferred: ["the L, G and E LEDs, placed from the product picture"] },
  "EP7041-0002": { w: 30, h: 126.5, house: "h30", lay: "m12x4", pwrPin: PIN.pwrGnd,
    socks: [{ pin: PIN.stepMotor }, { pin: PIN.stepSupply },
      { pin: PIN.stepIo, sig: [["di", 4, 1], ["di", 2, 2], ["do", 5, 3]] }, { pin: PIN.stepEnc }] },
  "EP6224-2022": { w: 60, h: 126.5, house: "h60", lay: "iol4", pwrPin: PIN.pwr },
  "EP7211-0034": { w: 60, h: 150, house: "h60l", lay: "drive", pwrPin: PIN.pwr78,
    inferred: ["no dimension drawing: every position is measured from the product picture, scaled to 60 × 150 mm",
      "X01–X04 drawn as 5-pin M12; the end-position inputs sit at the socket centre (their pin is not published)",
      "the OCT socket's pin layout (drawn as the 9 contacts in a ring)"] },
  "EP7402-0057": { w: 174, h: 60, house: "roller", lay: "roller",
    inferred: [`${DIO}; the app treats X01 / X05 (marked DI) as inputs and X02 / X06 (marked LC) as outputs`,
      "X20 / X21 and X40 / X60 sit one behind the other on the end faces; they are drawn side by side",
      "X40 (EtherCAT junction) and X60 (power out) connector type, from the product picture"] },
  "EQ2339-0022": { w: 72, h: 160, house: "eq", lay: "eq", role: "do", pwrPin: PIN.pwr,
    inferred: [`${DIO}; the app treats all 16 as outputs`] },
  "EPP2334-0061": { w: 30, h: 86, house: "epp", lay: "epp", role: "do", pin: PIN.dioP,
    inferred: [`${DIO}; the app treats all 4 as outputs`] },
};

export const isEpSpec = (d) => !!d && !!EP_SPEC[d.id];
export const epSize = (id) => {
  const s = EP_SPEC[id];
  return s ? { fw: Math.round(s.w * EP_PX_PER_MM), fh: Math.round(s.h * EP_PX_PER_MM) } : null;
};

/* ---- pin faces (mm offsets from a socket's centre, front view) -------- */
const at = (r, deg) => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
const TL = 225, TR = 315, BL = 135, BR = 45;
const M8F = { 4: TL, 2: TR, 3: BL, 1: BR }; // socket (Infosys EP7402)
const M8M = { 4: TR, 2: TL, 3: BR, 1: BL }; // plug: the mirror image
const M12F = { 2: TL, 3: TR, 1: BL, 4: BR }; // socket (EP2008-0002 legend), 5 in the centre
const pinXY = (map, n, d) => (n === 5 && map === M12F ? [0, 0] : at(d, map[n]));

function M8(x, y, o = {}) {
  const ro = o.ro ?? 4.6, d = o.d ?? 1.2, map = o.male ? M8M : M8F, pr = o.male ? 0.42 : 0.36;
  // 3-pin sockets sit turned on the housing: two pins high and one low
  // corner, mirrored between neighbours, as on the product pictures
  const angs = o.three === "a" ? [TL, TR, BR] : o.three === "b" ? [TL, TR, BL] : null;
  const pins = angs ? angs.map((a) => [...at(d, a), pr]) : [1, 2, 3, 4].map((n) => [...at(d, map[n]), pr]);
  return { x, y, ro, rr: o.rr ?? ro * 0.8, rg: 0, ri: o.ri ?? ro * 0.56, ins: o.ins || "black", male: !!o.male, key: false, hex: 0, pins, title: o.title || "", map, pinD: d };
}
function M12(x, y, o = {}) {
  const ro = o.ro ?? 7.9, ri = o.ri ?? 3.5, rr = o.rr ?? ro * 0.82, d = o.d ?? Math.min(1.75, ri * 0.52);
  let pins;
  if (o.ring) { // n contacts in a ring and one in the centre
    const rp = ri * 0.62;
    pins = [...Array.from({ length: o.ring }, (_, i) => [...at(rp, -90 + (360 * (i + 0.5)) / o.ring), 0.32]), [0, 0, 0.32]];
  } else pins = [...[1, 2, 3, 4].map((n) => [...at(d, M12F[n]), 0.4]), [0, 0, 0.4]];
  return { x, y, ro, rr, rg: o.rg ?? (rr + ri) / 2 + 0.2, ri, ins: o.ins || "black", male: !!o.male, key: true, hex: o.hex || 0, pins, title: o.title || "", map: M12F, pinD: d };
}
const led = (x, y, src, col = "g", r = 1) => ({ x, y, r, src, col });
const txt = (x, y, s, t, a = "middle", w = 600, dark = false) => ({ x, y, s, t, a, w, dark });
const fld = (x, y, w, h) => ({ x, y, w, h });

/* ---- housings ----------------------------------------------------------- */
function h30(F, s, id) {
  F.outline = "M0 3.2 Q0 2.2 1 2.2 L6.5 2.2 C8 2.2 8 0 9.5 0 L27.5 0 Q30 0 30 2.5 L30 123.3 Q30 124.3 29 124.3 L24.5 124.3 C23 124.3 23 126.5 21.5 126.5 L2.5 126.5 Q0 126.5 0 124 Z";
  F.plates.push("M0.5 3.2 Q0.5 2.7 1 2.7 L6.5 2.7 C8 2.7 8 0.5 9.5 0.5 L27.5 0.5 Q29.5 0.5 29.5 2.5 L29.5 16.8 L25.8 16.8 C24.2 16.8 24.2 18.8 22.6 18.8 L7.4 18.8 C5.8 18.8 5.8 16.8 4.2 16.8 L0.5 16.8 Z",
    "M0.5 109.6 L4.2 109.6 C5.8 109.6 5.8 107.6 7.4 107.6 L22.6 107.6 C24.2 107.6 24.2 109.6 25.8 109.6 L29.5 109.6 L29.5 123.3 Q29.5 123.8 29 123.8 L24.5 123.8 C23 123.8 23 126 21.5 126 L2.5 126 Q0.5 126 0.5 124 Z");
  F.holes.push({ x: 26.5, y: 3.5, r: 1.75, b: 2.5 }, { x: 3.5, y: 123, r: 1.75, b: 2.5 });
  const zig = s.lay === "m8x8";
  const ey = zig ? 11 : 10.5, ex = zig ? [8.5, 21.5] : [8.3, 21.4], er = zig ? 4.8 : 4.4;
  F.bus.push(M8(ex[0], ey, { ro: er, ins: "green" }), M8(ex[1], ey, { ro: er, ins: "green" }));
  F.busPts.push([ex[0], ey, "X40", "m8net", `X40 — EtherCAT IN, ${PIN.ecat}`, er], [ex[1], ey, "X41", "m8net", `X41 — EtherCAT OUT, ${PIN.ecat}`, er]);
  F.leds.push(led(13, 6.3, "live"), led(17.5, 6.3, "live"), led(15.25, 15.4, "live"));
  F.texts.push(txt(15.25, 3.7, 1.5, "L/A"), txt(ex[0], 5.1, 1.8, "IN", "middle", 700), txt(ex[1], 5.1, 1.8, "OUT", "middle", 700),
    txt(15.25, 12.6, 1.3, "Run"), txt(1.4, 17.7, 1.2, "X40", "start"), txt(28.6, 17.7, 1.2, "X41", "end"));
  F.fields.push(fld(2, zig ? 99.6 : 100, 10.2, 4.9));
  F.leds.push(led(20, 104, "live", "g", 0.9), led(24.4, 104, "live", "g", 0.9));
  F.texts.push(txt(20, 101.9, 1.2, "Us"), txt(24.4, 101.9, 1.2, "Up"), txt(15, 108.9, 1.2, "24 V"));
  F.pwr.push(M8(8.3, 114.5, { ro: 4.6, male: true, title: `X60 IN — 24 V supply, ${s.pwrPin} (plug)` }),
    M8(21.5, 114.5, { ro: 4.6, title: `X61 OUT — 24 V supply onward, ${s.pwrPin} (socket)` }));
  F.texts.push(txt(15, 121.4, 1.5, id), txt(15, 124, 1.8, "BECKHOFF", "middle", 800));

  if (zig) {
    for (let n = 0; n < 8; n++) {
      const y = 25.9 + n * 9.8, even = n % 2 === 0, sx = even ? 8.5 : 22, lx = even ? 16.4 : 14.6;
      F.socks.push({ ...M8(sx, y, { ro: 4.6, three: even ? "a" : "b", title: s.pin }), sig: [[s.role, null, n + 1]], ledAt: [[lx, y]] });
      F.fields.push(even ? fld(18.6, y - 2.5, 10.4, 5.1) : fld(2, y - 2.5, 10, 5.1));
      F.texts.push(txt(lx, y - 1.9, 1.6, String(n)));
    }
  } else if (s.lay === "m12x4") {
    const ys = [29.3, 49.7, 70.1, 90.5];
    s.socks.forEach((so, i) => {
      const y = ys[i];
      F.socks.push({ ...M12(20.7, y, { ro: 7.9, rr: 6.5, rg: 5.2, ri: 3.5, title: so.pin }), sig: so.sig || [], ledAt: [[5.5, y], [10, y]] });
      F.fields.push(fld(2, y - 7, 10.3, 4.3), fld(2, y + 2.5, 10.3, 4.4));
      if (so.nums?.length === 2) F.texts.push(txt(14.6, y + 9.6, 1.7, String(so.nums[0])), txt(26.8, y + 9.6, 1.7, String(so.nums[1])));
      else if (so.nums) F.texts.push(txt(14.6, y + 9.6, 1.7, String(so.nums[0])));
    });
  } else if (s.lay === "enc") {
    F.socks.push({ ...M12(15, 30.5, { ro: 7, rr: 6.5, rg: 6, ri: 3.8, ring: 7, hex: 9.6, title: `X1 encoder — ${PIN.enc12}` }), sig: [], ledAt: [] });
    ["A", "B", "C", "L", "G", "E"].forEach((t, i) => {
      const y = [41, 46, 51, 56, 61, 67.5][i];
      F.leds.push(led(24.5, y, null)); F.texts.push(txt(26.4, y + 0.6, 1.7, t, "start"));
    });
    F.texts.push(txt(15, 46.4, 2.4, "X1", "middle", 700));
  }
}

function h60(F, s, id, tall) {
  const H = tall ? 150 : 126.5;
  F.outline = `M0 3.5 Q0 2.5 1 2.5 L7.5 2.5 C9 2.5 9 0 10.5 0 L59 0 Q60 0 60 1 L60 ${H - 3} Q60 ${H - 2} 59 ${H - 2} L52.5 ${H - 2} C51 ${H - 2} 51 ${H} 49.5 ${H} L1 ${H} Q0 ${H} 0 ${H - 1} Z`;
  if (tall) {
    F.plates.push("M0.5 3.5 Q0.5 3 1 3 L7.5 3 C9 3 9 0.5 10.5 0.5 L26 0.5 L26 7.3 Q26 9.5 28.2 9.5 L32.8 9.5 Q35 9.5 35 7.3 L35 0.5 L59 0.5 Q59.5 0.5 59.5 1 L59.5 18.5 Q59.5 19.5 58.5 19.5 L1.5 19.5 Q0.5 19.5 0.5 18.5 Z",
      "M0.5 105.5 Q0.5 104 2 104 L58 104 Q59.5 104 59.5 105.5 L59.5 147.5 Q59.5 148 59 148 L52.5 148 C51 148 51 149.5 49.5 149.5 L34.5 149.5 L34.5 143 Q34.5 141 32.5 141 L28 141 Q26 141 26 143 L26 149.5 L1 149.5 Q0.5 149.5 0.5 149 Z");
    F.pockets.push("M26 0 L26 7.3 Q26 9.5 28.2 9.5 L32.8 9.5 Q35 9.5 35 7.3 L35 0 Z", "M26 150 L26 143 Q26 141 28 141 L32.5 141 Q34.5 141 34.5 143 L34.5 150 Z");
    F.holes.push({ x: 30.5, y: 4.5, r: 2.25, b: 3 }, { x: 57, y: 3.5, r: 1.75, b: 2.5 }, { x: 3.5, y: 146.5, r: 1.75, b: 2.5 }, { x: 30.2, y: 146, r: 2.25, b: 3 });
  } else {
    F.plates.push("M0.5 3.5 Q0.5 3 1 3 L7.5 3 C9 3 9 0.5 10.5 0.5 L25 0.5 L25 8 Q25 10.2 27.2 10.2 L32.8 10.2 Q35 10.2 35 8 L35 0.5 L59 0.5 Q59.5 0.5 59.5 1 L59.5 16.5 L57.5 16.5 C55.8 16.5 55.8 18.5 54 18.5 L6 18.5 C4.2 18.5 4.2 16.5 2.5 16.5 L0.5 16.5 Z",
      "M0.5 109 L2.5 109 C4.2 109 4.2 107 6 107 L54 107 C55.8 107 55.8 109 57.5 109 L59.5 109 L59.5 123.5 Q59.5 124 59 124 L52.5 124 C51 124 51 126 49.5 126 L35 126 L35 118.5 Q35 116.3 32.8 116.3 L27.2 116.3 Q25 116.3 25 118.5 L25 126 L1 126 Q0.5 126 0.5 125.5 Z");
    F.pockets.push("M25 0 L25 8 Q25 10.2 27.2 10.2 L32.8 10.2 Q35 10.2 35 8 L35 0 Z", "M25 126.5 L25 118.5 Q25 116.3 27.2 116.3 L32.8 116.3 Q35 116.3 35 118.5 L35 126.5 Z");
    F.holes.push({ x: 30, y: 4.5, r: 2.25, b: 3 }, { x: 56.5, y: 4, r: 1.75, b: 2.5 }, { x: 3.5, y: 123, r: 1.75, b: 2.5 }, { x: 30, y: 122.5, r: 2.25, b: 3 });
  }
  const ex = tall ? [16, 44.5] : [15, 45], ey = tall ? 10.5 : 10;
  F.bus.push(M8(ex[0], ey, { ro: 5, ins: "green" }), M8(ex[1], ey, { ro: 5, ins: "green" }));
  F.busPts.push([ex[0], ey, "X40", "m8net", `X40 — EtherCAT IN, ${PIN.ecat}`, 5], [ex[1], ey, "X41", "m8net", `X41 — EtherCAT OUT, ${PIN.ecat}`, 5]);
  F.leds.push(led(6.5, 13.3, "live"), led(30.3, 13.5, "live"), led(54.5, 13.3, "live"));
  F.texts.push(txt(ex[0], 3.9, tall ? 2.6 : 2.1, "IN", "middle", 700), txt(ex[1], 3.9, tall ? 2.6 : 2.1, "OUT", "middle", 700),
    txt(6.5, 8.6, 1.15, "Link"), txt(6.5, 10.2, 1.15, "/Act"), txt(54.5, 8.6, 1.15, "Link"), txt(54.5, 10.2, 1.15, "/Act"),
    txt(ex[0] + 6.4, 14.1, 1.25, "X40", "start"), txt(ex[1] - 6.4, 14.1, 1.25, "X41", "end"), txt(30.3, 16.9, 1.3, "Run"),
    txt(ex[0], 18.1, 1.6, id), txt(ex[1], 18.2, 2, "BECKHOFF", "middle", 800));
  if (tall) return; // the drive box draws its own middle and bottom

  F.leds.push(led(22, 111, "live"), led(38, 111, "live"));
  F.fields.push(fld(25, 108.7, 10, 4.8));
  F.texts.push(txt(20.4, 111.6, 1.35, "24V Us", "end"), txt(39.6, 111.6, 1.35, "Up 24V", "start"),
    txt(5.2, 117.6, 2, "IN", "middle", 700), txt(5.2, 119.9, 1.2, "X60"), txt(54.8, 117.6, 2, "OUT", "middle", 700), txt(54.8, 119.9, 1.2, "X61"));
  F.pwr.push(M8(15, 118.5, { ro: 5.3, male: true, title: `X60 IN — 24 V supply, ${s.pwrPin} (plug)` }),
    M8(45, 118.5, { ro: 5.3, title: `X61 OUT — 24 V supply onward, ${s.pwrPin} (socket)` }));

  const tops = [19.3, 41.2, 63.1, 85.0];
  if (s.lay === "m8x16") {
    for (let b = 0; b < 2; b++) for (let r = 0; r < 4; r++) {
      F.cells.push({ x: b ? 30.4 : 1, y: tops[r], w: 28.6, h: 21.2 });
      F.fields.push(fld(b ? 31.2 : 1.8, tops[r] + 1.2, 10.2, 4.5), fld(b ? 48 : 18.6, tops[r] + 1.2, 10.2, 4.5));
    }
    // channels run down the left block, then down the right: 0/1 top-left … 14/15 bottom-right
    for (let c = 0; c < 16; c++) {
      const b = c >> 3, r = (c & 7) >> 1, side = c & 1, xi = b * 2 + side, top = tops[r];
      const sx = [8.2, 23, 38, 52.8][xi], lx = [5, 25.5, 35, 55.5][xi];
      F.socks.push({ ...M8(sx, top + 15, { ro: 5.8, three: side ? "b" : "a", title: s.pin }), sig: [[s.role, null, c + 1]], ledAt: [[lx, top + 7.7]] });
      F.texts.push(side ? txt(lx - 1.7, top + 8.3, 1.7, String(c), "end") : txt(lx + 1.7, top + 8.3, 1.7, String(c), "start"));
    }
  } else if (s.lay === "iol4") {
    for (let col = 0; col < 2; col++) for (let r = 0; r < 2; r++) {
      const top = tops[2 + r], ox = col * 30, port = col * 2 + r + 1;
      F.cells.push({ x: 1 + col * 29.4, y: top, w: 28.6, h: 21.2 });
      F.socks.push({ ...M12(15.5 + ox, top + 13, { ro: 7.6, ri: 3.5, title: PIN.iol }), sig: [["iol", null, port]], ledAt: [[5 + ox, top + 7.5], [25.5 + ox, top + 7.5]] });
      F.fields.push(fld(2 + ox, top + 0.6, 10.5, 4.4), fld(19 + ox, top + 0.6, 10, 4.4));
      F.texts.push(txt(5 + ox, top + 11.2, 1.6, "IOL"), txt(27.8 + ox, top + 19.6, 2.3, String(port), "end"));
    }
    F.texts.push(txt(30, 38.4, 4.6, "IO-Link", "middle", 800), txt(30, 43.8, 1.9, "Class A"));
  }
}

function drive(F, s) {
  // EP7211-0034: hardware enable X01 / X02, end-position inputs X03 / X04,
  // the OCT motor socket X20 and 7/8" power
  const tops = [20.5, 42.5];
  const io = [
    { x: 15, r: 0, name: "X01", t: "HWE", title: "X01 HWE — hardware enable (STO), M12 socket" },
    { x: 15, r: 1, name: "X02", t: "HWE", title: "X02 HWE — hardware enable (STO), M12 socket" },
    { x: 45, r: 0, name: "X03", t: "IN B", title: "X03 IN B — end-position input B, M12 socket", sig: [["di", null, 2]] },
    { x: 45, r: 1, name: "X04", t: "IN A", title: "X04 IN A — end-position input A, M12 socket", sig: [["di", null, 1]] },
  ];
  for (const o of io) {
    const top = tops[o.r], right = o.x > 30, ox = right ? 30 : 0;
    if (!o.r) F.cells.push({ x: right ? 30.5 : 1, y: tops[0], w: 28.5, h: 21 }, { x: right ? 30.5 : 1, y: tops[1], w: 28.5, h: 21 });
    F.socks.push({ ...M12(o.x, top + 12.5, { ro: 7.3, ri: 3.4, title: o.title }), sig: o.sig || [], ledAt: right ? [[56, top + 9]] : [] });
    F.leds.push(led(4.5 + ox, top + 9, null));
    if (!right) F.leds.push(led(26, top + 9, null));
    F.fields.push(fld(2 + ox, top + 2, 10, 4.5), fld(19 + ox, top + 2, 10, 4.5));
    F.texts.push(txt(right ? 55.5 : 5, top + 11.6, 1.4, o.t), txt(right ? 56 : 5, top + 18.6, 1.5, o.name));
  }
  F.cells.push({ x: 1, y: 64.5, w: 58, h: 38.5 });
  F.socks.push({ ...M12(45, 85.5, { ro: 7.6, rr: 6.8, rg: 6, ri: 5, ring: 8, hex: 9.8, ins: "orange",
    title: `X20 motor — One Cable Technology (power and feedback): ${PIN.oct}` }), sig: [], ledAt: [], octPin: true });
  F.texts.push(txt(34, 72.6, 2.7, "X20", "middle", 700));
  [["Drv OK", "live"], ["Rd OCT", "live"], ["Enable", "run"]].forEach(([t, src], i) => { F.leds.push(led(5, 81.5 + i * 3, src, "g", 0.95)); F.texts.push(txt(6.6, 82.1 + i * 3, 1.5, t, "start")); });
  [["Limit", "g"], ["Warning", "y"], ["Error", "r"]].forEach(([t, c], i) => { F.leds.push(led(15.5, 81.5 + i * 3, null, c, 0.95)); F.texts.push(txt(17.1, 82.1 + i * 3, 1.5, t, "start")); });
  F.leds.push(led(21.5, 111.5, "live"), led(37.5, 111.5, "live"));
  F.fields.push(fld(25, 109.4, 9.5, 4.2));
  F.texts.push(txt(19.8, 112.1, 1.4, "24 V Us", "end"), txt(39.2, 112.1, 1.4, "Up 50 V", "start"),
    txt(4, 116.2, 1.7, "X60", "start"), txt(56, 116.2, 1.7, "X61", "end"), txt(14, 143.2, 3, "IN", "middle", 700), txt(44.5, 143.2, 3, "OUT", "middle", 700));
  const p5 = [[-2.6, -2.2], [2.6, -2.2], [-3.2, 1.4], [3.2, 1.4], [0, 3.4]];
  F.pwr.push(
    { x: 14, y: 126, ro: 10, rr: 8.8, rg: 0, ri: 7.4, ins: "red", male: true, key: true, hex: 0, pins: p5.map(([a, b]) => [a, b, 0.6]), title: `X60 IN — supply, ${s.pwrPin} (plug)` },
    { x: 44.5, y: 126, ro: 10, rr: 8.8, rg: 0, ri: 7.4, ins: "red", male: false, key: true, hex: 0, pins: p5.map(([a, b]) => [a, b, 0.75]), title: `X61 OUT — supply onward, ${s.pwrPin} (socket)` });
}

function eq(F, s, id) {
  F.tone = "steel";
  F.outline = "M3.5 0 L68.5 0 C70.2 0 71.4 9.5 72 12.8 L72 147.2 C71.4 150.5 70.2 160 68.5 160 L3.5 160 C1.8 160 0.6 150.5 0 147.2 L0 12.8 C0.6 9.5 1.8 0 3.5 0 Z";
  F.plates.push("M3.5 0 L68.5 0 C70.2 0 71.4 9.5 72 12.8 L0 12.8 C0.6 9.5 1.8 0 3.5 0 Z", "M0 147.2 L72 147.2 C71.4 150.5 70.2 160 68.5 160 L3.5 160 C1.8 160 0.6 150.5 0 147.2 Z");
  F.lines.push("M0 13.3 L72 13.3", "M0 146.7 L72 146.7");
  F.holes.push({ x: 36, y: 9, r: 2.6, b: 0 }, { x: 36, y: 151, r: 2.6, b: 0 });
  F.bus.push(M8(21, 25.5, { ro: 6.4, ri: 3.2, ins: "green" }), M8(51, 25.5, { ro: 6.4, ri: 3.2, ins: "green" }));
  F.busPts.push([21, 25.5, "X40", "m8net", `X40 — EtherCAT IN, ${PIN.ecat}`, 6.4], [51, 25.5, "X41", "m8net", `X41 — EtherCAT OUT, ${PIN.ecat}`, 6.4]);
  F.leds.push(led(12, 30, "live", "g", 1.2), led(36, 30, "live", "g", 1.2), led(60, 30, "live", "g", 1.2));
  F.texts.push(txt(21, 17.6, 1.9, "IN", "middle", 700), txt(51, 17.6, 1.9, "OUT", "middle", 700), txt(12, 27.5, 1.4, "L/A"), txt(36, 27.5, 1.4, "Run"), txt(60, 27.5, 1.4, "L/A"));
  const ys = [49, 71.2, 93.3, 115.5];
  for (let k = 0; k < 8; k++) {
    const x = k < 4 ? 21 : 51, y = ys[k % 4];
    // socket k: channel 2k on pin 4 (A), 2k + 1 on pin 2 (B); left column 0–7, right 8–15
    F.socks.push({ ...M12(x, y, { ro: 9, rr: 7.4, ri: 4.2, ins: "dark", title: PIN.dioEq }),
      sig: [[s.role, 4, 2 * k + 1], [s.role, 2, 2 * k + 2]], ledAt: [[x - 11, y - 5], [x + 10.5, y - 5]] });
    F.texts.push(txt(x - 11, y + 0.6, 1.9, String(2 * k)), txt(x + 10.5, y + 0.6, 1.9, String(2 * k + 1)));
  }
  F.leds.push(led(28, 128.5, "live", "g", 1.1), led(44, 128.5, "live", "g", 1.1));
  F.texts.push(txt(28, 126.2, 1.3, "Us"), txt(44, 126.2, 1.3, "Up"), txt(36, 141.8, 2, id), txt(36, 144.6, 2.1, "BECKHOFF", "middle", 800));
  F.pwr.push(M8(21, 135.5, { ro: 6.4, ri: 3.4, male: true, title: `X60 IN — 24 V supply, ${s.pwrPin} (plug)` }),
    M8(51, 135.5, { ro: 6.4, ri: 3.4, title: `X61 OUT — 24 V supply onward, ${s.pwrPin} (socket)` }));
}

function epp(F, s, id) {
  F.outline = "M0 2.8 Q0 1.8 1 1.8 L7 1.8 C8.5 1.8 8.5 0 10 0 L21 0 C22.5 0 22.5 1.8 24 1.8 L24.53 1.8 A3 3 0 0 1 30 3.5 L30 82.5 Q30 83.5 29 83.5 L23 83.5 C21.5 83.5 21.5 85.5 20 85.5 L5.3 85.5 A3.5 3.5 0 0 1 0 82.5 Z";
  F.plates.push("M0.5 2.8 Q0.5 2.3 1 2.3 L7 2.3 C8.5 2.3 8.5 0.5 10 0.5 L21 0.5 C22.5 0.5 22.5 2.3 24 2.3 L24.9 2.3 A2.6 2.6 0 0 1 29.5 3.5 L29.5 17 L25.5 17 C24 17 24 19 22.5 19 L7.5 19 C6 19 6 17 4.5 17 L0.5 17 Z",
    "M0.5 68.2 L4.5 68.2 C6 68.2 6 66.2 7.5 66.2 L22.5 66.2 C24 66.2 24 68.2 25.5 68.2 L29.5 68.2 L29.5 82.8 Q29.5 83 29 83 L23 83 C21.5 83 21.5 85 20 85 L5.5 85 A3 3 0 0 1 0.5 82.5 Z");
  F.holes.push({ x: 27, y: 3.5, r: 1.75, b: 2.6 }, { x: 3.5, y: 82.5, r: 1.75, b: 2.6 });
  F.bus.push(M8(8.3, 11.6, { ro: 4.9, ins: "red" }), M8(22.3, 11.6, { ro: 4.9, ins: "red" }));
  F.busPts.push([8.3, 11.6, "X1", "m8p", `X1 — EtherCAT P IN (EtherCAT with 24 V US / UP), ${PIN.ecatP}`, 4.9],
    [22.3, 11.6, "X2", "m8p", `X2 — EtherCAT P OUT, ${PIN.ecatP}`, 4.9]);
  F.leds.push(led(13.5, 6.2, "live"), led(17.5, 6.2, "live"), led(15.3, 15.8, "live"));
  F.texts.push(txt(15.5, 3.6, 1.3, "L/A"), txt(8.3, 5.5, 1.5, "IN", "middle", 700), txt(21.6, 5.5, 1.5, "OUT", "middle", 700), txt(15.3, 13.1, 1.15, "Run"));
  [[8.3, 25.5, 16.2, 25.9, "a"], [22.3, 35.2, 14.6, 35.7, "b"], [8.3, 44.8, 16.2, 45.3, "a"], [22.3, 54.6, 14.6, 55.1, "b"]].forEach(([x, y, lx, ly, side], n) => {
    F.socks.push({ ...M8(x, y, { ro: 4.9, three: side, title: s.pin }), sig: [[s.role, null, n + 1]], ledAt: [[lx, ly]] });
    F.fields.push(side === "a" ? fld(19.5, y - 2.5, 9.5, 5.2) : fld(1.5, y - 2.2, 10, 5));
    F.texts.push(txt(lx, ly - 1.8, 1.5, String(n)));
  });
  F.fields.push(fld(1.5, 59, 10, 5));
  F.leds.push(led(19.8, 63.3, "live", "g", 0.9), led(24.2, 63.3, "live", "g", 0.9));
  F.texts.push(txt(19.8, 61.2, 1.1, "Us"), txt(24.2, 61.2, 1.1, "Up"), txt(15.2, 73.8, 2.3, "EtherCAT P", "middle", 700), txt(15.5, 77.8, 1.6, id), txt(15.5, 80.5, 1.8, "BECKHOFF", "middle", 800));
}

function roller(F) {
  F.outline = "M1.5 0 L172.5 0 Q174 0 174 1.5 L174 58.5 Q174 60 172.5 60 L1.5 60 Q0 60 0 58.5 L0 1.5 Q0 0 1.5 0 Z";
  F.cells.push({ x: 40.7, y: 0.8, w: 92.3, h: 58.4 });
  F.lines.push("M40.7 0 L40.7 60", "M133 0 L133 60");
  F.holes.push({ x: 3.6, y: 3.6, r: 2.25, b: 3 }, { x: 170.4, y: 56.4, r: 2.25, b: 3 });
  // connectors on the end faces, seen side-on from the front
  F.stubs.push({ side: "L", y: 38.5, len: 9, d: 17, cap: "red", title: "X70 — EtherCAT + 24 V supply IN, B23 ENP hybrid connector" },
    { side: "R", y: 18.7, len: 9, d: 17, cap: "grey", title: "X71 — EtherCAT + 24 V supply OUT, B23 ENP hybrid connector" },
    { side: "L", y: 12.5, len: 5, d: 6, cap: "grey", title: `X20 motor channel 1 — ${PIN.mdrMotor}` },
    { side: "L", y: 20, len: 5, d: 6, cap: "grey", title: `X21 motor channel 2 — ${PIN.mdrMotor}` },
    { side: "R", y: 39.5, len: 5, d: 6, cap: "grey", title: "X60 — 24 V supply OUT for the branch, M8" },
    { side: "R", y: 47, len: 5, d: 6, cap: "green", title: "X40 — EtherCAT junction OUT, M8" });
  F.busPts.push([1.6, 38.5, "X70", "b23", "X70 — EtherCAT + 24 V supply IN, B23 ENP hybrid connector (on the left end)", 8.5],
    [172.4, 18.7, "X71", "b23", "X71 — EtherCAT + 24 V supply OUT, B23 ENP hybrid connector (on the right end)", 8.5],
    [172.4, 47, "X40", "m8net", "X40 — EtherCAT junction OUT, a branch line to further boxes, M8 (on the right end)", 3.6]);
  const ly = [12.9, 17.5, 22.2, 30, 37, 41.7, 46.4];
  ["Motor CH1", "Warning", "Motor CH2", "Run", "24V Us", "L/A", "24V Up"].forEach((t, i) => {
    F.leds.push(led(36.4, ly[i], i < 3 ? null : "live", i === 1 ? "y" : "g", 0.95));
    F.texts.push(txt(34.6, ly[i] + 0.55, 1.45, t, "end"));
  });
  [["L/A", "live"], ["", null], ["", null], ["", null], ["24V Us' (X60)", "live"], ["L/A", "live"], ["24V Up' (X60)", "live"]].forEach(([t, src], i) => {
    F.leds.push(led(136.9, ly[i], src, "g", 0.95));
    if (t) F.texts.push(txt(138.6, ly[i] + 0.55, 1.45, t, "start"));
  });
  F.texts.push(txt(4.8, 13.3, 1.6, "X20", "start"), txt(4.8, 20.8, 1.6, "X21", "start"), txt(10.5, 39.4, 2.6, "X70", "middle", 700),
    txt(163.5, 19.6, 2.6, "X71", "middle", 700), txt(169.2, 40.3, 1.6, "X60", "end"), txt(169.2, 47.8, 1.6, "X40", "end"),
    txt(78, 37.9, 2.2, "BECKHOFF", "start", 800), txt(78, 40.4, 1.1, "Made in Germany", "start"), txt(86.5, 30.6, 1.5, "EP7402-0057", "middle", 600, true));
  F.fields.push(fld(77, 25.7, 19, 8.6));
  const socks = [
    { x: 53.2, y: 16, name: "X01", ny: 9.2, lx: 62.2, a: "DI01", b: "DI02", sig: [["di", 4, 1], ["di", 2, 2]] },
    { x: 53.2, y: 44.8, name: "X02", ny: 53.6, lx: 62.2, a: "LC1", b: "LC2", sig: [["do", 4, 5], ["do", 2, 6]] },
    { x: 118.9, y: 16, name: "X05", ny: 9.2, lx: 110.3, a: "DI03", b: "DI04", sig: [["di", 4, 3], ["di", 2, 4]] },
    { x: 118.9, y: 44.8, name: "X06", ny: 53.6, lx: 110.3, a: "LC3", b: "LC4", sig: [["do", 4, 7], ["do", 2, 8]] },
  ];
  for (const o of socks) {
    const left = o.lx < o.x;
    F.socks.push({ ...M8(o.x, o.y, { ro: 4.3, ri: 2.6, d: 1.15, title: PIN.dioMdr }), sig: o.sig, ledAt: [[o.lx, o.y - 2.4], [o.lx, o.y + 2.3]] });
    F.texts.push(txt(o.lx + (left ? -1.7 : 1.7), o.y - 1.8, 1.6, o.a, left ? "end" : "start"), txt(o.lx + (left ? -1.7 : 1.7), o.y + 2.9, 1.6, o.b, left ? "end" : "start"),
      txt(o.x, o.ny, 2, o.name, "middle", 700));
  }
}

/* ---- the face: drawing data (mm) and connection points (px) ------------ */
const CACHE = new Map();
export function epFace(d) {
  const key = `${d.id}|${d.ioLabel || ""}`;
  if (CACHE.has(key)) return CACHE.get(key);
  const s = EP_SPEC[d.id];
  const F = { tone: "dark", w: s.w, h: s.h, k: EP_PX_PER_MM, outline: "", plates: [], pockets: [], cells: [], lines: [], holes: [], fields: [],
    leds: [], texts: [], socks: [], bus: [], pwr: [], stubs: [], busPts: [], spec: s };
  if (s.house === "h30") h30(F, s, d.id);
  else if (s.house === "h60") h60(F, s, d.id, false);
  else if (s.house === "h60l") { h60(F, s, d.id, true); drive(F, s); }
  else if (s.house === "eq") eq(F, s, d.id);
  else if (s.house === "epp") epp(F, s, d.id);
  else if (s.house === "roller") roller(F);

  const k = EP_PX_PER_MM, pts = [];
  F.busPts.forEach(([x, y, label, port, tip, r]) => pts.push({ x: x * k, y: y * k, label, port, size: 9, face: true, tip, hit: { c: [x * k, y * k], r: r * k } }));

  // signals: one point per channel, on its pin when a socket carries several
  const sigs = [];
  for (const so of F.socks) {
    const list = (so.sig || []).map(([role, pin, c]) => {
      const [dx, dy] = pin == null ? [0, 0] : pinXY(so.map, pin, so.pinD);
      return { so, role, pin, c, dx, dy };
    });
    const off = list.filter((g) => g.dx || g.dy);
    for (const g of list) {
      if (list.length === 1 || (off.length === 1 && g === off[0])) g.hit = { c: [so.x, so.y], r: so.ro };
      else if (!g.dx && !g.dy) g.hit = { c: [so.x, so.y], r: so.ro * 0.34 };
      else { // the half of the socket on this pin's side of the other pin
        const o = off.find((q) => q !== g);
        g.hit = { half: [so.x, so.y], r: so.ro, ang: Math.atan2(g.dy - o.dy, g.dx - o.dx) };
      }
      sigs.push(g);
    }
    so.drawnOnly = !list.length && !so.octPin;
    so.ledAt?.forEach(([lx, ly], i) => {
      const sg = list[i];
      F.leds.push(led(lx, ly, !sg ? null : sg.role === "di" || sg.role === "do" ? sg.c : "live"));
    });
  }
  F.pwr.forEach((p) => { p.drawnOnly = true; });
  sigs.sort((a, b) => a.c - b.c);
  for (const g of sigs) {
    const { so, role, pin, c, dx, dy, hit } = g;
    const hpx = hit.half ? { half: [hit.half[0] * k, hit.half[1] * k], r: hit.r * k, ang: hit.ang } : { c: [hit.c[0] * k, hit.c[1] * k], r: hit.r * k };
    const x = (so.x + dx) * k, y = (so.y + dy) * k, on = pin != null ? ` — signal on pin ${pin}` : "";
    if (role === "iol") pts.push({ x, y, label: `${c} C/Q`, size: 5.5, role: null, face: true, hit: hpx, tip: `IO-Link port ${c}, C/Q — ${so.title}` });
    else {
      const R = { di: "DI", do: "DO", ai: "AI", ao: "AO" }[role];
      pts.push({ x, y, label: `${d.ioLabel || R}${c}`, size: 5.5, role, chn: c, face: true, hit: hpx, tip: `${R} channel ${c} — ${so.title}${on}` });
    }
  }
  const oct = F.socks.find((so) => so.octPin);
  if (oct) pts.push({ x: oct.x * k, y: oct.y * k, label: "X20", port: "oct", size: 10, face: true, tip: `X20 — ${oct.title.split(" — ")[1]}`, hit: { c: [oct.x * k, oct.y * k], r: oct.hex * k } });
  F.W = Math.round(s.w * k); F.H = Math.round(s.h * k); F.pts = pts;
  CACHE.set(key, F);
  return F;
}

/* geometry for freeGeom: size and connection points, px (copies: callers may annotate them) */
export function epLayout(d) {
  const F = epFace(d);
  return { W: F.W, H: F.H, pts: F.pts.map((p) => ({ ...p })), spec: F.spec };
}
