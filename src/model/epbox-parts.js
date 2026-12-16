/* Beckhoff EtherCAT Box range: what each part is. The faces are drawn from
 * this by ./epbox.js, and the catalog entries come from epCatalog() below.
 *
 * Sources (read 2026-12-13 … 2026-12-16):
 *  - beckhoff.com: the product page of every part listed here, for its size,
 *    channels and the pin legend printed beside its picture
 *  - infosys.beckhoff.com, where the product page leaves something open: the
 *    EP1xxx, EP23xx, EP3744, EP4378, EP622x, EP7041-4032, EP7047-1032, EP7402,
 *    EP741x, EP8309, EP8601, EP9300, EP9521, EQxxxx, EPP1321, EPP3504, EPP9001
 *    and EPP9022 manuals
 * What is not from one of these is listed under `inferred` on the part. */
export const EP_PX_PER_MM = 2.2;

export const PIN = {
  ecat: "M8 socket, 4-pin: 1 Tx+ · 2 Rx+ · 3 Rx− · 4 Tx−",
  ecatX: "M8 socket, 4-pin: 1 Rx+ · 2 Tx+ · 3 Tx− · 4 Rx−", // the outputs of the EP9224-2037
  ecatD: "M12 socket, D-coded: 1 Tx+ · 2 Rx+ · 3 Tx− · 4 Rx−",
  ecatP: "M8 socket, P-coded: 1 Tx+ / GND S · 2 Rx+ / GND P · 3 Rx− / UP · 4 Tx− / US",
  b17: "B17 ENP: EtherCAT on the 4 small contacts · 5 GND P · 6 ⏚ · 7 UP · 8 GND S · 9 US",
  pwr: "M8, 4-pin: 1 +24 V US · 2 +24 V UP · 3 GND S · 4 GND P",
  pwrGnd: "M8, 4-pin: 1 +24 V US · 2 +24 V UP · 3 GND · 4 GND",
  pwrSG: "M8, 4-pin: 1 +24 V US · 2 +24 V UP · 3 GND S · 4 GND",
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
  pwr78v24: '7/8", 5-pin: 1 GND P · 2 GND S · 3 ⏚ · 4 +24 V US · 5 +24 V UP',
  pwrL: "M12, L-coded, 5-pin: 1 +24 V US · 2 GND P · 3 GND S · 4 +24 V UP · 5 ⏚",
  pwrL48: "M12, L-coded, 5-pin: 1 +24 V US · 2 GND P · 3 GND S · 4 +48 V UP · 5 ⏚",
  dioEq: "M12 socket, 5-pin: 1 +24 V UP · 2 input / output B · 3 GND P · 4 input / output A · 5 FE",
  dioMdr: "M8 socket, 4-pin: 1 US1 24 V out · 2 input / output B · 3 GND S · 4 input / output A",
  mdrMotor: "M8 socket, 5-pin, b-coded: 1 U · 2 V · 3 brake · 4 W · 5 GND P",
  mdrMotor48: "M8 socket, 4-pin, a-coded: 1 V · 2 W · 3 GND P · 4 U",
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
  "EP5151-0002": { w: 30, h: 126.5, house: "h30", lay: "enc", x1: PIN.enc12, pwrPin: PIN.pwr,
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

/* ---- the rest of the range, one row per socket arrangement ------------- */
// supplies, grounds and contacts, as the legends name them
const US = "+24 V US", UP = "+24 V UP", G = "GND", GS = "GND S", GP = "GND P", NC = "n.c.", FE = "FE", SH = "shield", IO = "input / output";
const m8 = (a, c, d) => `M8 socket, 3-pin: 1 ${a} · 3 ${c} · 4 ${d}`;
const m8q = (a, b, c, d) => `M8 socket, 4-pin: 1 ${a} · 2 ${b} · 3 ${c} · 4 ${d}`;
const m12 = (a, b, c, d, e) => `M12 socket, 5-pin: 1 ${a} · 2 ${b} · 3 ${c} · 4 ${d} · 5 ${e}`;
const pair = (what) => (a, c, e) => m12(a, `${what} B`, c, `${what} A`, e);
const DI2 = pair("input"), DO2 = pair("output"), IO2 = pair(IO);

/* Sockets: { pin: legend, sig: [[role, pin], …] }. A role is di, do, dio (a
 * channel that can be either), ai, ao or iol (an IO-Link port); pin null means
 * the socket has one signal only. Channel numbers are given below. */
const many = (n, pin, ...sig) => Array.from({ length: n }, (_, i) => ({ pin: typeof pin === "function" ? pin(i + 1) : pin, sig }));
const one = (n, role, pin) => many(n, pin, [role, null]);          // one channel per socket
const two = (n, role, pin) => many(n, pin, [role, 4], [role, 2]);  // channel A on pin 4, B on pin 2
const mix8 = (a, b) => [a, a, b, b, a, a, b, b];                   // X01, X02, X05, X06 are one kind, the rest another
const contacts = (role, from, n) => Array.from({ length: n }, (_, i) => [role, from + i]);

const RTD = m12("RL+", "R+", "RL−", "R−", SH);
const TC = m12("compensation A", "input +", "GND A", "input −", SH);
const AI_V = m12("+Uv", "input +", "−Uv", "input −", SH);
const AI_2 = { pin: m12("sensor supply UP", "input 1", GP, "input 2", SH), sig: [["ai", 2], ["ai", 4]] };
const UNUSED = { pin: "M12 socket, not connected", off: true };
const IOL_A = "IO-Link Class A, M12 socket, 5-pin: 1 L+ · 2 digital input · 3 L− · 4 C/Q · 5 n.c.";
const IOL_AD = "IO-Link Class A, M12 socket, 5-pin: 1 L+ · 2 digital input / output · 3 L− · 4 C/Q · 5 n.c.";
const IOL_B = "IO-Link Class B, M12 socket, 5-pin: 1 L+ · 2 P24 · 3 L− · 4 C/Q · 5 N24";
const portA = { pin: IOL_A, sig: [["iol", 4], ["di", 2]], note: "Class A" };
const portB = { pin: IOL_B, sig: [["iol", 4]], note: "Class B" };

// the four sockets of the stepper boxes: motor, motor supply, I/O, encoder
const STEP_V = "Motor supply, M12 socket, 5-pin: 1 and 2 V motor · 3 and 4 GND motor · 5 n.c.";
// the 5 A versions take their motor supply on a plug
const STEP_PLUG = { pin: "Motor supply, M12 plug, 5-pin: 1 and 2 V motor · 3 and 4 GND motor", male: true };
const stepper = (gnd, supply = { pin: STEP_V }) => [{ pin: PIN.stepMotor }, supply,
  { pin: m12(US, "input B", gnd, "input A", "output"), sig: [["di", 4], ["di", 2], ["do", 5]] },
  { pin: `Encoder, ${m12(gnd, "V enc", "A", "B", "C")}` }];
const dcMotors = (gnd) => [{ pin: `DC motors, ${m12("A1", "A2", "B1", "B2", NC)}` }, { pin: STEP_V },
  ...[1, 2].map((n) => ({ pin: `Encoder ${n}, ${m12(gnd, "V enc", "A", "B", "C")}` }))];
const serial1 = (gnd) => [
  { pin: `RS232, ${m12("Vcc", "Tx", GS, "Rx", SH)}` },
  { pin: `RS485 / RS422 TX, ${m12("Tx−", "Tx+", GS, "Vcc", SH)}` },
  { pin: `RS422 RX, ${m12("Rx−", "Rx+", GS, "Vcc", SH)}` },
  { pin: m12(US, `${IO} B`, gnd, `${IO} A`, "reserved"), sig: [["dio", 4], ["dio", 2]] }];
const serial2 = (vcc, gnd) => [1, 2].flatMap((n) => [
  { pin: `Channel ${n}, RS422 / RS485, ${m12("TxD−", "TxD+", "RxD−", "RxD+", SH)}` },
  { pin: `Channel ${n}, RS232, ${m12(vcc, "TxD", gnd, "RxD", SH)}` }]);

// D-sub and M16 sockets carry many channels; a signal's pin is its contact
const dsub = (role, from, t) => [{ pin: `D-sub 25 socket: ${t}`, sig: contacts(role, from, 16) }];
const DSUB24 = [{ pin: "D-sub 25 socket: 1–12 output 1–12 · 13 GND P · 14–25 output 13–24", sig: [...contacts("do", 1, 12), ...contacts("do", 14, 12)] }];
const dsub8x8 = (t) => [{ pin: `D-sub 25 socket: 1–8 input 1–8 · 9–16 output 1–8 · ${t}`, sig: [...contacts("di", 1, 8), ...contacts("do", 9, 8)] }];
const dsub9 = (gnd) => [1, 2].map((n) => ({ pin: `X${n}, D-sub 9 socket: 1–8 output ${8 * n - 7}–${8 * n} · 9 ${gnd}`, sig: contacts("do", 1, 8) }));
const M16_DO = [{ pin: "M16 socket, 19-pin: A–H output 1–8 · J, K, L output 9–11 · M GND P · N, O, P, R, S output 12–16 · T n.c. · U GND P",
  sig: [..."ABCDEFGHJKLNOPRS"].map((c) => ["do", c]) }];
// two spring-force plugs with 10 rows each: 24 V, eight signals, 0 V
const plugs = (a, b, v, gnd) => [a, b].map((role, i) => ({
  pin: `X0${i + 1}, spring-force plug (ZS2001, ordered separately): 24 ${v} · 0–7 ${{ di: "input", do: "output", dio: IO }[role]} · 0V ${gnd}`,
  word: "contact", sig: contacts(role, 0, 8) }));

// boxes whose sockets differ from one another
const LED_OUT = [
  { pin: `X01 LED, ${m12("LED +", NC, "LED −", NC, SH)}` },
  { pin: `X02 supply, ${m12("24 V LED", "24 V LED", "GND LED", "GND LED", SH)}` },
  ...[3, 4].map((n) => ({ pin: `X0${n} camera, ${m12("24 V cam", "trigger in", GS, "trigger out", SH)}`, sig: [["di", 2], ["do", 4]] }))];
const AIR = [...two(2, "di", m8q(US, "input", GS, "input")), ...many(2, m8q(US, "output", GS, "input"), ["di", 4], ["do", 2])];
const AI_AO_DIO = mix8(
  { pin: m12("+24 V UP1", "analog input", GP, IO, "analog output"), sig: [["ai", 2], ["dio", 4], ["ao", 5]] },
  { pin: m12("+24 V UP1", "–", GP, IO, SH), sig: [["dio", 4]] });
const MULTI = [
  ...many(2, m12(US, "analog input", GS, "not used", FE), ["ai", 2]),
  { pin: `Inputs or tacho, ${DI2(US, GS, FE)}`, sig: [["di", 4], ["di", 2]] },
  ...many(4, IO2(UP, GP, FE), ["dio", 4], ["dio", 2]),
  { pin: `PWM and analog output, ${m12("PWM out / +24 V UP", "GND analog", "GND PWM", "analog out", FE)}`, sig: [["do", 1], ["ao", 4]] }];
const MULTI8 = [
  { pin: `X01 analog input, ${m12(US, "voltage input", GS, "current input", SH)}`, sig: [["ai", null]], led: ["AI", "ERRI"] },
  { pin: `X02 digital inputs, ${m12(US, "DI2", GS, "DI1", FE)}`, sig: [["di", 4], ["di", 2]], led: ["DI1", "DI2"] },
  { pin: `X03 inputs 3 and 4 or outputs 1 and 2, ${m12(US, "DIO2", GS, "DIO1", FE)}`, sig: [["dio", 4], ["dio", 2]], led: ["DIO1", "DIO2"] },
  { pin: `X04 digital outputs or PWM, ${m12(NC, "DO2", GP, "DO1", FE)}`, sig: [["do", 4], ["do", 2]], led: ["DO1", "DO2"] },
  { pin: `X05 analog output, ${m12(US, "voltage output", GS, "current output", SH)}`, sig: [["ao", null]], led: ["AO", "ERRO"] },
  { pin: `X06 digital inputs, ${m12(US, "DI4", GS, "DI3", FE)}`, sig: [["di", 4], ["di", 2]], led: ["DI3", "DI4"] },
  { pin: `X07, wired in parallel with X03, ${m12(US, "DIO2", GS, "DIO1", FE)}`, led: ["DIO1'", "DIO2'"] },
  { pin: `X08 digital inputs, counter or encoder, ${m12(US, "C2", GS, "C1", FE)}`, sig: [["di", 4], ["di", 2]], led: ["C1", "C2"] }];
const STEP_BISS = [
  { pin: `X01, ${m12(US, "SET output", G, "input 1", "⏚")}`, sig: [["di", 4], ["do", 2]] },
  { pin: `X02, ${m12(US, "DIR output", G, "input 2", "⏚")}`, sig: [["di", 4], ["do", 2]] },
  { pin: `X03 motor brake, ${m12(NC, NC, G, "brake", "⏚")}` },
  { pin: `X04 stepper motor, ${m12("A1", "A2", "B1", "B2", "⏚")}` },
  { pin: "X05 BiSS C encoder, M12 socket, 8-pin: 1 encoder − · 2 encoder + · 3 Clock+ · 4 Clock− · 5 Data+ · 6 Data− · 7 SET · 8 DIR", enc: true }];
const STEP_FOC = [
  { pin: "X01, not connected", led: ["", "n.c."] }, { pin: "X02, not connected", led: ["", "n.c."] },
  { pin: `X03 encoder with 5 V supply, ${m12(GS, "+5 V", "A", "B", "C")}`, led: ["ENC_A", "ENC 5V"] },
  { pin: `X04 encoder with 24 V supply, ${m12(GS, "+24 V US", "A", "B", "C")}`, led: ["ENC_B", "ENC 24V"] },
  { pin: `X05, ${m12("+24 V US1", "DI2", GS, "DI1", FE)}`, sig: [["di", 4], ["di", 2]], led: ["DI1", "DI2"] },
  { pin: `X06 latch input, ${m12("+24 V US1", NC, GS, "latch", FE)}`, sig: [["di", 4]], led: ["LATCH", "LTC"] },
  { pin: `X07 motor brake, ${m12(NC, NC, GS, "brake", FE)}`, led: ["BRAKE", "BRK"] },
  { pin: `X08 stepper motor, ${m12("A1", "A2", "B1", "B2", FE)}`, led: ["MOTOR", "ENA"] }];
const barIo = (n) => many(n, m12(US, `${IO} B`, GS, `${IO} A`, NC), ["dio", 4], ["dio", 2]);
const pulse = (n) => `pulse output ${n}`;
const TS_IN = { pin: m12(pulse(1), "safe input 1", pulse(2), "safe input 2", NC), sig: [["di", 2], ["di", 4]] };
const TS_IN2 = { pin: "M12 socket, 5-pin: 2 safe input 1 · 4 safe input 2 · 1 and 3 pulse outputs, or 24 V and 0 V", sig: [["di", 2], ["di", 4]] };
const TS_OUT = { pin: "M12 socket, 5-pin: 4 safe output · 5 FE", sig: [["do", 4]] };

const ROWS = [];
const B = (ids, form, socks = [], o = {}) => ROWS.push([ids, form, socks, o]);

// the small print at a socket's two LEDs: left, middle, right
const L_STEP = "S _ R|V _ O|1 DI 2|C E A", L_DC = "1 M 2|1 V 2|C E A|C E A", L_SER = "R 1 T|R 2 T|R 3 T|R 4 T", L_SER1 = "R 1 T|R 2 T|R 3 T|A 4 B";

// --- digital inputs
B("ER1008-0001 ER1018-0001 EP1098-0001 ER1098-0001 EP1258-0001 ER1258-0001", "30 m8x8", one(8, "di", m8(US, G, "input")), { pwr: "g" });
B("EPP1008-0001 EPP1018-0001 EPP1098-0001 EPP1258-0001", "30 m8x8", one(8, "di", m8(US, GS, "input")));
B("EP1008-0701", "30i m8x8", one(8, "di", m8(US, GS, "input")));
B("EP1008-0002 ER1008-0002 EP1018-0002 ER1018-0002 EP1258-0002 ER1258-0002 EP1518-0002 ER1518-0002", "30 m12x4", two(4, "di", DI2(US, G, NC)), { pwr: "g" });
B("EPP1008-0002 EP1018-4002 EPP1018-0002 EPP1258-0002 EP1258-0502 EPP1518-0002", "30 m12x4", two(4, "di", DI2(US, GS, NC)));
B("EQ1008-0002", "39 m12x4", two(4, "di", DI2(US, G, NC)), { pwr: "g" });
B("EP1008-0022 ER1008-0022", "60 m12x8", many(8, m12(US, NC, GS, "input A", FE), ["di", 4]));
B("EPP1008-0022", "60 m12x8", many(8, m12(US, NC, GS, "input A", NC), ["di", 4]));
B("EPP1004-0061", "30s m8x4", one(4, "di", m8("+24 V US1", GS, "input")));
B("ER1809-0021 EPP1809-0021 EP1819-0021 ER1819-0021 EPP1819-0021", "60 m8x16", one(16, "di", m8(US, GS, "input")));
B("EP1809-0022 EP1839-0022 EPP1839-0022", "60 m12x8", two(8, "di", (n) => DI2(`+24 V US${n}`, GS, FE)));
B("ER1809-0022 EP1819-0022 ER1819-0022", "60 m12x8", two(8, "di", DI2(US, GS, FE)));
B("EPP1809-0022 EPP1819-0022", "60 m12x8", two(8, "di", DI2(US, GS, NC)));
B("EQ1809-0022", "72 m12x8", two(8, "di", DI2(US, GS, FE)));
B("EP1809-0042", "60l m12x8", two(8, "di", DI2(US, GS, FE)), { bus: "d" });
B("EP1839-0042", "60l m12x8", two(8, "di", (n) => DI2(`+24 V US${n}`, GS, FE)), { bus: "d" });
B("EP1819-0005 EPP1819-0005", "30 m8x8", two(8, "di", m8q(US, "input B", GS, "input A")));
B("EP1816-0003", "30 plugs", plugs("di", "di", US, G), { pwr: "g" });
B("EPP1816-0003", "30 plugs", plugs("di", "di", US, GS));
B("EP1816-0703 EPP1816-0703", "30i plugs", plugs("di", "di", US, GS));
B("EP1816-0008", "30 dsub25", dsub("di", 1, "1–16 input 1–16 · 17–22 +24 V US · 23–25 GND"), { pwr: "g" });
B("EPP1816-0008", "30 dsub25", dsub("di", 1, "1–16 input 1–16 · 17–22 +24 V US · 23–25 GND S"));
B("EP1816-1008 EP1816-3008 EPP1816-3008", "30 dsub25", dsub("di", 3, "1 +24 V US · 2 GND S · 3–18 input 1–16 · 19–22 +24 V US · 23–25 GND S"));
// --- digital outputs
B("EP2008-0001 ER2008-0001 EP2028-0001 ER2028-0001 EP2038-0001 ER2038-0001", "30 m8x8", one(8, "do", m8(US, G, "output")), { pwr: "g" });
B("EPP2008-0001 EPP2028-0001 EPP2038-0001", "30 m8x8", one(8, "do", m8(UP, GP, "output")));
B("EP2008-0701", "30i m8x8", one(8, "do", m8(UP, GP, "output")));
B("EP2028-0002 ER2028-0002 EP2038-0002 ER2038-0002", "30 m12x4", two(4, "do", DO2(US, G, NC)), { pwr: "g" });
B("ER2008-0002", "30 m12x4", two(4, "do", DO2(UP, G, NC)), { pwr: "g" });
B("EPP2008-0002 EPP2028-0002 EPP2038-0002", "30 m12x4", two(4, "do", DO2(UP, GP, NC)));
B("EQ2008-0002", "39 m12x4", two(4, "do", DO2(US, G, NC)), { pwr: "g" });
B("EP2008-0022", "60 m12x8", many(8, m12(UP, NC, GP, "output A", FE), ["do", 4]));
B("ER2008-0022", "60 m12x8", many(8, m12(US, NC, G, "output A", FE), ["do", 4]));
B("EPP2008-0022", "60 m12x8", many(8, m12(UP, NC, GP, "output A", NC), ["do", 4]));
B("EP2028-0032", "60l m12x8", many(8, m12("+24 V UP1", "output A (same as pin 4)", GP, "output A", FE), ["do", 4]), { nums: false });
B("ER2028-1032", "60l m12x8", many(8, m12(US, "output A (same as pin 4)", "output GND", "output A", FE), ["do", 4]), { bus: "d" });
B("EP2038-0042", "60l m12x8", many(8, m12(NC, NC, GP, "output A", FE), ["do", 4]), { bus: "d" });
B("ER2809-0021", "60 m8x16", one(16, "do", m8(US, G, "output")));
B("EPP2809-0021", "60 m8x16", one(16, "do", m8(UP, GP, "output")));
B("EP2809-0022", "60 m12x8", two(8, "do", DO2(UP, GP, FE)));
B("ER2809-0022", "60 m12x8", two(8, "do", DO2(US, G, FE)));
B("EPP2809-0022", "60 m12x8", two(8, "do", DO2(UP, GP, NC)));
B("EQ2809-0022", "72 m12x8", two(8, "do", DO2(UP, GP, FE)));
B("EP2809-0042", "60l m12x8", two(8, "do", DO2(UP, GP, FE)), { bus: "d" });
B("EP2839-0022 EPP2839-0022", "60 m12x8", two(8, "do", DO2(NC, GP, FE)));
B("EP2839-0042", "60l m12x8", two(8, "do", DO2(NC, GP, FE)), { bus: "d" });
B("EP2816-0003", "30 plugs", plugs("do", "do", US, G), { pwr: "g" });
B("EPP2816-0003", "30 plugs", plugs("do", "do", UP, GP));
B("EP2816-0703", "30i plugs", plugs("do", "do", UP, GP));
B("EP2816-0008", "30 dsub25", dsub("do", 1, "1–16 output 1–16 · 17–22 +24 V US · 23–25 GND"), { pwr: "g" });
B("EPP2816-0008", "30 dsub25", dsub("do", 1, "1–16 output 1–16 · 17–22 +24 V · 23–25 GND P"));
B("EP2817-0008 EPP2817-0008", "30 dsub25", DSUB24);
B("EP2816-0010", "30 dsub9", dsub9(G), { pwr: "g" });
B("EPP2816-0010", "30 dsub9", dsub9(GP));
B("EP2816-0004", "30 m16", M16_DO, { pwr: "g" });
B("EPP2816-0004", "30 m16", M16_DO);
B("EP2534-0002", "30 m12x4", one(4, "do", m12(NC, NC, "PWM −", "PWM +", SH)), { leg: "1 _ _|2 _ _|3 _ _|4 _ _" });
B("EP2624-0002 ER2624-0002 EPP2624-0002", "30 m12x4", many(4, m12(UP, "contact 13", GP, "contact 14", NC), ["do", 4]), { leg: "1 _ _|2 _ _|3 _ _|4 _ _" });
B("EPP2596-0002", "30 m12x4", LED_OUT, { leg: "S 1 P|L 2 V|_ 3 _|_ 4 _" });
// --- digital inputs and outputs
B("EP2308-0001 EP2318-0001 EP2328-0001", "30 m8x8", [...one(4, "di", m8(US, G, "input")), ...one(4, "do", m8(US, G, "output"))], { pwr: "g" });
B("ER2308-0001 ER2318-0001 ER2328-0001", "30 m8x8", [...one(4, "di", m8(UP, G, "input")), ...one(4, "do", m8(UP, G, "output"))], { pwr: "g" });
B("EPP2308-0001 EPP2318-0001 EPP2328-0001", "30 m8x8", [...one(4, "di", m8(US, GS, "input")), ...one(4, "do", m8(UP, GP, "output"))]);
B("EP2308-0002 EP2318-0002 EP2328-0002", "30 m12x4", [...two(2, "di", DI2(US, G, NC)), ...two(2, "do", DO2(US, G, NC))], { pwr: "g" });
B("ER2308-0002 ER2318-0002 ER2328-0002", "30 m12x4", [...two(2, "di", DI2(UP, G, NC)), ...two(2, "do", DO2(UP, G, NC))], { pwr: "g" });
B("EPP2308-0002 EPP2318-0002 EPP2328-0002", "30 m12x4", [...two(2, "di", DI2(US, GS, NC)), ...two(2, "do", DO2(UP, GP, NC))]);
B("EP1859-0042", "60l m12x8", [...two(4, "di", DI2(US, GS, FE)), ...two(4, "do", DO2(UP, GP, FE))], { bus: "d" });
B("EPP1859-0022", "60 m12x8", [...two(4, "di", DI2(US, GS, FE)), ...two(4, "do", DO2(UP, GP, FE))]);
B("EP2316-0003", "30 plugs", plugs("di", "do", US, G), { pwr: "g" });
B("EPP2316-0003", "30 plugs", plugs("di", "do", US, GS));
B("EP2316-0008", "30 dsub25", dsub8x8("17–22 +24 V US · 23–25 GND"), { pwr: "g" });
B("EPP2316-0008", "30 dsub25", dsub8x8("17–19 +24 V US1 · 20–22 +24 V UP1 · 23 GND S · 24–25 GND P"));
// --- channels that can be an input or an output
B("ER2338-0001 EP2338-1001 ER2338-1001", "30 m8x8", one(8, "dio", m8(UP, G, IO)), { pwr: "g" });
B("EPP2338-0001 EPP2338-1001", "30 m8x8", one(8, "dio", m8(UP, GP, IO)));
B("EP2338-0002 ER2338-0002 EP2338-1002 ER2338-1002", "30 m12x4", two(4, "dio", IO2(UP, G, NC)), { pwr: "g" });
B("EPP2338-0002 EPP2338-1002", "30 m12x4", two(4, "dio", IO2(UP, GP, NC)));
B("EP2338-2002 EPP2338-2002", "30 m12x4", [...two(2, "dio", IO2(US, GS, NC)), ...two(2, "dio", IO2(UP, GP, NC))]);
B("EP2338-3002", "30 m12x4", two(4, "dio", IO2(UP, GP, FE)));
B("EP2339-0021 ER2339-0021 EPP2339-0021 EP2339-0121 EP2349-0021 ER2349-0021 EPP2349-0021", "60 m8x16", one(16, "dio", m8(UP, GP, IO)));
B("EP2339-0022 ER2339-0022 EP2349-0022 ER2349-0022", "60 m12x8", two(8, "dio", IO2(UP, GP, FE)));
B("EPP2339-0022 EPP2349-0022", "60 m12x8", two(8, "dio", IO2(UP, GP, NC)));
B("EP2339-0042", "60l m12x8", two(8, "dio", IO2(UP, GP, FE)), { bus: "d" });
B("EP2339-0003", "30 plugs", plugs("dio", "dio", UP, G), { pwr: "g" });
B("EPP2339-0003", "30 plugs", plugs("dio", "dio", UP, GP));
B("EP2339-0703 EPP2339-0703", "30i plugs", plugs("dio", "dio", UP, GP));
// --- analog inputs and outputs, measurement
B("EP3048-0002 EPP3048-0002", "30 m12x4", two(4, "ai", m12("sensor supply UP", "input 2", GP, "input 1", SH)));
B("EP3048-1002", "30 m12x4", two(4, "ai", m12("sensor supply US", "input 2", GP, "input 1", SH)));
B("EP3162-0002", "30 m12x4", ["A", "B"].map((c) => ({ pin: m12(`+24 V U${c}`, "analog input", `GND ${c}`, `GND ${c}`, SH), sig: [["ai", 2]] })));
B("ER3174-0002 EPP3174-0002 EP3174-0092", "30 m12x4", one(4, "ai", PIN.ai12));
B("EQ3174-0002", "39 m12x4", one(4, "ai", PIN.ai12));
B("EP3184-0002 ER3184-0002 EPP3184-0002 EPP3184-0802", "30 m12x4", many(4, m12("sensor supply UP", "input +", GP, "reserved", SH), ["ai", 2]));
B("EP3184-1002 ER3184-1002", "30 m12x4", [{ ...AI_2, nums: [1] }, UNUSED, { ...AI_2, nums: [2] }, UNUSED], { leg: "R 1 E|R 2 E|R 3 E|R 4 E" });
B("EP3204-0002 ER3204-0002 EPP3204-0002", "30 m12x4", one(4, "ai", RTD));
B("EQ3204-0002", "39 m12x4", one(4, "ai", RTD));
B("EP3314-0002 ER3314-0002 EPP3314-0002", "30 m12x4", one(4, "ai", TC));
B("EP3314-0702", "30i m12x4", one(4, "ai", TC));
B("EQ3314-0002", "39 m12x4", one(4, "ai", TC));
B("EP3754-0002 EPP3754-0002", "30 m12x4", one(4, "ai", AI_V));
B("EP3754-0702 EPP3754-0702", "30i m12x4", one(4, "ai", AI_V), { leg: "1 _ 2|3 _ 4|5 _ 6|7 _ 8" });
// one measuring bridge; the four sockets are connected to each other inside
B("EP3356-0022 EPP3356-0022", "60 bridge", many(4, m12("+UREF", "+UD", "−UREF", "−UD", SH)).map((s, i) => (i ? s : { ...s, sig: [["ai", null]] })));
B("EPP3504-0023", "60 plug6", one(4, "ai", "spring-force plug, 6 contacts (ordered separately): 1 IN1+ · 2 IN1− · 3 IN2+ · 4 IN2− · 5 UV+ · 6 UV−"));
B("ERP3504-0022", "60 right4", one(4, "ai", "M12 socket, 8-pin"));
B("EP3632-0001 EPP3632-0001", "30 m8x2", one(2, "ai", m8q(NC, "input +", GS, "input −")));
B("EP3744-0041 EP3744-1041 EP3744-2041 EP3744-3041 EPP3744-0041 EPP3744-1041", "30 air", AIR);
B("EP3751-0160 EP3751-0260", "30s acc");
B("EP3752-0000 EPP3752-0000", "30 axes");
B("ER4174-0002", "30 m12x4", one(4, "ao", PIN.ao12), { pwr: "g" });
B("EPP4174-0002", "30 m12x4", one(4, "ao", PIN.ao12));
B("EP4304-1002 EPP4304-1002 EP4314-1002 EPP4314-1002", "30 m12x4", many(2, m12(UP, "analog input +", GP, "digital input", "analog output +"), ["ai", 2], ["di", 4], ["ao", 5]));
B("EP4374-0002 ER4374-0002 EPP4374-0002", "30 m12x4", [...one(2, "ai", PIN.ai12), ...one(2, "ao", PIN.ao12)]);
B("EP4378-1022", "60 m12x8", AI_AO_DIO);
B("EP8309-1022 ER8309-1022", "60 m12x8", MULTI);
B("EP8601-0022", "60 m12x8", MULTI8);
// --- encoders, serial ports, IO-Link
B("EP5001-0002 EPP5001-0002", "30 enc", [], { x1: "M12 socket, 8-pin: 1 GND S · 2 sensor supply · 3 Clock+ · 4 Clock− · 5 Data+ · 6 Data− · 7 Set · 8 Direction", leds: "A B C" });
B("EP5101-0002 EPP5101-0002 EP5101-1002 EPP5101-1002", "30 enc", [], { x1: "M12 socket, 8-pin: 1 GND S · 2 Vcc · 3 A · 4 /A · 5 B · 6 /B · 7 C · 8 /C", leds: "A B C" });
B("EP5101-0011 EPP5101-0011 EP5101-2011", "30 dsub15", [], { x1: "D-sub 15 socket: 1 A · 2 GND S · 3 B · 4 Vcc · 5 and 6 n.c. · 7 /C · 8 Latch · 9 /A · 10 GND S · 11 /B · 12 Vcc · 13 /ERR · 14 C · 15 Gate" });
B("EPP5151-0002", "30 enc", [], { x1: PIN.enc12 });
B("EP6001-0002", "30 m12x4", serial1(GS), { leg: L_SER1, print: "RS232|RS485 / 422 TX|RS422 RX|DIO" });
B("ER6001-0002", "30 m12x4", serial1(GS), { pwr: "sg", leg: L_SER1, print: "RS232|RS485 / 422 TX|RS422 RX|DIO" });
B("EPP6001-0002", "30 m12x4", serial1(G), { leg: L_SER1, print: "RS232|RS485 / 422 TX|RS422 RX|DIO" });
B("EP6002-0002", "30 m12x4", serial2("Vcc", "GND iso"), { leg: L_SER, print: "RS485 / 422|RS232|RS485 / 422|RS232" });
B("ER6002-0002", "30 m12x4", serial2("+5 V", G), { pwr: "g", leg: L_SER, print: "RS485 / 422|RS232|RS485 / 422|RS232" });
B("EPP6002-0002", "30 m12x4", serial2("+5 V", "GND iso"), { leg: L_SER, print: "RS485 / 422|RS232|RS485 / 422|RS232" });
B("EP6222-0002", "30 m12x4", [portA, portA], { leg: "1 _ 2|3 _ 4" });
B("EP6224-0002 EP6224-0092", "30 m12x4", Array(4).fill({ ...portA, note: "" }));
B("EPP6224-0002", "30 m12x4", Array(4).fill(portA));
B("EP6224-3002", "30 m12x4", Array(4).fill({ ...portB, note: "" }));
B("EP6224-3022", "60 iol4", [portB, portB, portB, portB]);
B("EP6224-0042", "60l m12x8", mix8({ pin: DI2(US, GS, FE), sig: [["di", 4], ["di", 2]] }, { pin: PIN.iol, sig: [["iol", 4]] }), { bus: "d" });
B("EPP6224-0522", "60 m12x8", mix8(portA, { pin: IO2(UP, GP, FE), sig: [["dio", 4], ["dio", 2]] }), { nums: false });
B("EP6228-0022", "60 m12x8", many(8, PIN.iol, ["iol", 4]), { nums: false });
B("EPP6228-0022", "60 m12x8", many(8, IOL_A, ["iol", 4], ["di", 2]), { nums: false });
B("EP6228-0042", "60l m12x8", many(8, IOL_A, ["iol", 4], ["di", 2]), { bus: "d" });
B("EP6228-0044", "60l m12x8", many(8, IOL_AD, ["iol", 4], ["dio", 2]).map((s) => ({ ...s, note: "Class A" })), { bus: "d", pwr: "L" });
B("EP6228-3032", "60l m12x8", Array(8).fill(portB));
B("EP6228-3034", "60l m12x8", Array(8).fill(portB), { pwr: "L" });
B("EP6228-3132", "60l m12x8", mix8(portA, portB));
B("EP6228-3142", "60l m12x8", mix8(portA, portB), { bus: "d" });
// --- motion
B("ER7041-0002 EP7041-1002 ER7041-1002", "30 m12x4", stepper(G), { pwr: "g", axes: 1, leg: L_STEP });
B("EP7041-2002 ER7041-2002 EP7041-3002 ER7041-3002 EP7041-3102", "30 m12x4", stepper(G, STEP_PLUG), { pwr: "g", axes: 1, leg: L_STEP });
B("EPP7041-1002", "30 m12x4", stepper(GS), { axes: 1, leg: L_STEP });
B("EPP7041-3002", "30 m12x4", stepper(GS, STEP_PLUG), { axes: 1, leg: L_STEP });
B("EP7041-4032", "60l step", STEP_BISS, { pwr: "78r", up: "Up 50 V", axes: 1 });
B("EP7047-1032", "60l m12x8", STEP_FOC, { pwr: "78v", axes: 1 });
B("EP7211-0035", "60l drive", [], { pwr: "78v", axes: 1 });
B("EP7342-0002 ER7342-0002", "30 m12x4", dcMotors(G), { pwr: "g", axes: 2, leg: L_DC });
B("EPP7342-0002", "30 m12x4", dcMotors(GS), { axes: 2, leg: L_DC });
B("EP7402-0067 EP7402-0167", "174 roller", [], { bus: "b23", pwr: null, axes: 2 });
B("EP7412-0071 EP7412-9071", "309 bar", barIo(2), { pwr: null, axes: 2 });
B("EP7414-0071 EP7414-9071", "309 bar", barIo(4), { pwr: null, axes: 4 });
// --- junctions, EtherCAT P feeds, power distribution, system
B("EP1111-0000", "30 ids", [], { pwr: "g" });
B("EPP1111-0000", "30 ids");
B("EP1122-0001 EP1122-8001", "30 junction", [], { out: ["X1", "X2"], net: "m8" });
B("EP1312-0001", "30 junction", [], { out: ["X50", "X51"], net: "p", title: "2 Port|EtherCAT P|Junction" });
B("EPP1322-0001", "30 junction", [], { bus: "m8>p", pwr: "s", out: ["X51", "X52"], net: "p" });
B("EPP1332-0001", "30 junction", [], { pwr: "s", out: ["X52", "X53"], net: "p" });
B("EPP1342-0001", "30 junction", [], { out: ["X52", "X53"], net: "p" });
B("EPP1321-0060", "30s feed", [], { bus: "m8>p", pwr: "s" });
B("EPP9001-0060", "30s out", [], { bus: "p>m8", pwr: "out" });
B("EPP9022-0060 EPP9022-9060", "30s diag", [], { pwr: "volt" });
B("EP6070-0060", "30s key");
B("EP6080-0000", "30 nvram");
B("EP6090-0000 EPP6090-0000", "60 display");
B("EP6601-0002", "30 m12x1");
B("EP9128-0021", "60 hub8", [], { out: ["X02", "X03", "X04", "X05", "X06", "X07"], net: "m8" });
B("EP9208-1035", "60l pdist", many(8, "M12 socket, L-coded: 1 +48 V · 2 GND P · 3 +24 V · 4 GND S · 5 ⏚"), { bus: null, pwr: "78v" });
B("EP9214-0023 EP9224-0023", "60 dist", many(4, PIN.pwr), { pwr: "78" });
B("EP9214-0024 EP9224-0024", "60 dist", many(4, PIN.pwr), { pwr: "L" });
B("EP9224-0037", "60l enpP", [], { bus: "b17", pwr: null, out: ["X52", "X53", "X54", "X55"], net: "p" });
B("EP9224-2037", "60l enpE", [], { bus: "b17", pwr: null, out: ["X40", "X41", "X42", "X43"], net: "m8" });
B("EP9300-0022", "60 pn", [], { bus: "pn" });
B("ER9320-0022", "60 pnz", [], { bus: "pn" });
B("EP9521-0020", "60 fibre", [], { out: ["X2"], net: "fo" });
B("EP9576-1032", "60l chopper", [], { pwr: "78v", up: "Up 48 V" });
B("EP9576-1034", "60l chopper", [], { pwr: "Lv", up: "Up 48 V" });
// --- TwinSAFE
B("EP1908-0002", "30 m12x4", Array(4).fill(TS_IN), { pwr: "g", safe: 1 });
B("EP1918-0002", "30 m12x4", Array(4).fill(TS_IN2), { safe: 2 });
B("EP1957-0022", "60 m12x8", mix8(TS_IN2, TS_OUT), { safe: 2 });
B("EP2918-0032", "60l m12x8", one(8, "do", "M12 socket, 5-pin"), { safe: 2 });
// --- intrinsically safe sensor circuits (Ex i)
B("EPX1058-0022", "60 m12x8", many(8, m12("sensor supply", "reserved", "reserved", "input", "reserved"), ["di", 4]), { nums: false });
B("EPX3158-0022", "60 m12x8", one(8, "ai", "M12 socket, 5-pin"), { nums: false });
B("EPX2004-0022", "60 low4", one(4, "do", "M12 socket, 5-pin"));
B("EPX3184-0022 EPX3184-0092 EPX3314-0022", "60 low4", one(4, "ai", "M12 socket, 5-pin"));
B("EPX3204-0022", "60 low4", one(4, "ai", m12("RL+", "R+", "RL−", "R−", "reserved")));

/* ---- what a part does, by its number ------------------------------------
 * The series (EP, EPP with EtherCAT P, ER in die-cast zinc, EQ in stainless
 * steel, EPX for hazardous areas) share numbers, so one line serves them all;
 * a full part number takes precedence where a series differs.
 * [description, palette name when the channel count does not say it] */
const F3 = "3 ms filter", F10 = "10 µs filter", IO8 = "8 channels, each a 24 V input or an output", IO16 = "16 channels, each a 24 V input or an output";
const STEP = "stepper motor up to 48 V DC", ENC = "incremental encoder input";
const INC = `1 ${ENC}, 5 V differential (RS422) or TTL`;
const ABOUT = {
  "1004-0061": [`4 digital inputs 24 V DC, ${F3}`],
  "1008-0001 1008-0002 1008-0022": [`8 digital inputs 24 V DC, ${F3}`],
  "1008-0701": [`8 digital inputs 24 V DC, ${F3}, with ID switch`, "8-Ch DI, ID Switch"],
  "1018-0001 1018-0002": [`8 digital inputs 24 V DC, ${F10}`],
  "1018-4002": [`8 digital inputs 24 V DC, ${F10}, separate grounds for US and UP`],
  "1098-0001": [`8 digital inputs 24 V DC, ${F10}, ground switching`],
  "1258-0001 1258-0002": [`8 digital inputs 24 V DC, 2 of them with timestamp, 1 µs filter`, "8-Ch DI, Timestamp"],
  "EP1258-0002 EPP1258-0001 EPP1258-0002": [`8 digital inputs 24 V DC, 2 of them with timestamp, ${F10}`, "8-Ch DI, Timestamp"],
  "1258-0502": [`8 digital inputs 24 V DC with multi-timestamp, 1 µs filter`, "8-Ch DI, Timestamp"],
  "1518-0002": ["8 digital inputs 24 V DC, 2 of them usable as 1 kHz counters", "8-Ch DI, Counter"],
  "1809-0021 1809-0022 1809-0042": [`16 digital inputs 24 V DC, ${F3}`],
  "1816-0003 1816-0008 1819-0005 1819-0021 1819-0022": [`16 digital inputs 24 V DC, ${F10}`],
  "1816-0703": [`16 digital inputs 24 V DC, ${F10}, with ID switch`, "16-Ch DI, ID Switch"],
  "1816-1008": [`16 digital inputs 24 V DC, ${F10}, special pin assignment`],
  "1816-3008": [`16 digital inputs 24 V DC, ${F10}, and two 3-axis accelerometers`, "16-Ch DI + Accelerometers"],
  "1839-0022 1839-0042": ["16 digital inputs 24 V DC with extended diagnostics"],
  "1859-0022 1859-0042": [`8 digital inputs 24 V DC, ${F3}, and 8 digital outputs 24 V DC 0.5 A`],
  "2008-0001 2008-0002 2008-0022": ["8 digital outputs 24 V DC 0.5 A"],
  "2008-0701": ["8 digital outputs 24 V DC 0.5 A, with ID switch", "8-Ch DO, ID Switch"],
  "2028-0001 2028-0002 2028-1032": ["8 digital outputs 24 V DC 2 A"],
  "2028-0032": ["8 digital outputs 24 V DC 2.8 A"],
  "2038-0001 2038-0002": ["8 digital outputs 24 V DC 2 A with diagnostics"],
  "2038-0042": ["8 digital outputs 24 V DC 2 A with extended diagnostics"],
  "2308-0001 2308-0002": [`4 digital inputs 24 V DC, ${F3}, and 4 digital outputs 24 V DC 0.5 A`],
  "2316-0003 2316-0008": [`8 digital inputs 24 V DC, ${F10}, and 8 digital outputs 24 V DC 0.5 A`],
  "2318-0001 2318-0002": [`4 digital inputs 24 V DC, ${F10}, and 4 digital outputs 24 V DC 0.5 A`],
  "2328-0001 2328-0002": [`4 digital inputs 24 V DC, ${F3}, and 4 digital outputs 24 V DC 2 A`],
  "2338-0001 2338-0002 2338-3002": [`${IO8} 0.5 A, ${F10}`],
  "2338-1001 2338-1002": [`${IO8} 0.5 A, ${F3}`],
  "2338-2002": [`${IO8} 0.5 A, ${F10}; sockets 1 and 2 are supplied from US`],
  "2339-0003 2339-0021 2339-0022 2339-0042": [`${IO16} 0.5 A, ${F3}`],
  "2339-0121": [`${IO16} 0.5 A, ${F3}, ground switching`],
  "2339-0703": [`${IO16} 0.5 A, ${F3}, with ID switch`, "16-Ch DI/DO, ID Switch"],
  "2349-0021 2349-0022": [`${IO16} 0.5 A, ${F10}`],
  "2534-0002": ["4 PWM outputs 24 V DC 2 A, current-controlled", "4-Ch PWM Output"],
  "2596-0002": ["1 LED output 0…24 V, up to 3 A pulsed or 1.2 A continuous, with trigger inputs and outputs for cameras", "LED Output"],
  "2624-0002": ["4 relay outputs (make contacts) 25 V AC 0.5 A / 30 V DC 2 A", "4-Ch Relay"],
  "2809-0021 2809-0022 2809-0042 2816-0003 2816-0004 2816-0008 2816-0010": ["16 digital outputs 24 V DC 0.5 A"],
  "2816-0703": ["16 digital outputs 24 V DC 0.5 A, with ID switch", "16-Ch DO, ID Switch"],
  "2817-0008": ["24 digital outputs 24 V DC 0.5 A"],
  "2839-0022 2839-0042": ["16 digital outputs 24 V DC 0.5 A with extended diagnostics"],
  "3048-0002": ["8 single-ended analog inputs ±20 mA, 16 bit"],
  "3048-1002": ["8 single-ended analog inputs ±20 mA, 16 bit, sensor supply from US"],
  "3162-0002": ["2 electrically isolated analog inputs ±10 V / ±20 mA, 16 bit"],
  "3174-0002": ["4 differential analog inputs ±10 V / 0/4…20 mA, 16 bit"],
  "3174-0092": ["4 differential analog inputs ±10 V / 0/4…20 mA, 16 bit, TwinSAFE SC"],
  "3184-0002 3184-1002": ["4 single-ended analog inputs ±10 V / 0/4…20 mA, 16 bit"],
  "3184-0802": ["4 single-ended analog inputs 4…20 mA, 16 bit, HART"],
  "3204-0002": ["4 resistance thermometer inputs (Pt100), 16 bit", "4-Ch RTD"],
  "3314-0002": ["4 thermocouple inputs, 16 bit", "4-Ch Thermocouple"],
  "3314-0702": ["4 thermocouple inputs, 16 bit, with ID switch", "4-Ch Thermocouple, ID Switch"],
  "3356-0022": ["1 input for a load cell (full bridge), 24 bit; up to 4 cells in parallel", "Load Cell"],
  "EPP3504-0023": ["4 measuring bridge inputs (full, half or quarter bridge), 24 bit, 10 ksps", "4-Ch Measuring Bridge"],
  "ERP3504-0022": ["4 measuring bridge inputs (full, half or quarter bridge), 24 bit, 10 ksps", "4-Ch Measuring Bridge"],
  "3632-0001": ["2 inputs for IEPE accelerometers, 16 bit, 50 ksps", "2-Ch IEPE"],
  "3744-0041": ["4 differential pressure inputs 0…1 bar against a reference port, 6 digital inputs and 2 digital outputs", "4-Ch Pressure"],
  "3744-1041": ["4 differential pressure inputs 0…7 bar against a reference port, 6 digital inputs and 2 digital outputs", "4-Ch Pressure"],
  "3744-2041": ["4 high-precision differential pressure inputs 0…1 bar against a reference port, 6 digital inputs and 2 digital outputs", "4-Ch Pressure"],
  "3744-3041": ["4 differential pressure inputs 0…12 bar against a reference port, 6 digital inputs and 2 digital outputs", "4-Ch Pressure"],
  "3751-0160": ["built-in 3-axis accelerometer", "Accelerometer"],
  "3751-0260": ["built-in 3-axis accelerometer and 3-axis gyroscope", "Accelerometer + Gyroscope"],
  "3752-0000": ["two built-in 3-axis accelerometers", "2 Accelerometers"],
  "3754-0002": ["4 analog inputs for voltage, current or resistance sensors"],
  "3754-0702": ["4 analog inputs for voltage, current or resistance sensors, with ID switch", "4-Ch AI, ID Switch"],
  "4174-0002": ["4 analog outputs ±10 V / 0/4…20 mA, 16 bit"],
  "4304-1002": ["2 analog inputs and 2 analog outputs ±10 V, 16 bit, and 2 digital inputs 24 V DC"],
  "4314-1002": ["2 analog inputs and 2 analog outputs ±20 mA, 16 bit, and 2 digital inputs 24 V DC"],
  "4374-0002": ["2 analog inputs and 2 analog outputs ±10 V / 0/4…20 mA, 16 bit"],
  "4378-1022": ["4 analog inputs and 4 analog outputs ±10 V / ±20 mA, 16 bit, and 8 channels, each a 24 V input or an output"],
  "5001-0002": ["1 SSI encoder input", "SSI Encoder"],
  "5101-0002 5101-0011": [`${INC}, 1 MHz`, "Incremental Encoder"],
  "5101-1002": [`${INC}, 1 MHz, 24 V encoder supply`, "Incremental Encoder"],
  "5101-2011": [`${INC}, 5 MHz`, "Incremental Encoder"],
  "5151-0002": [`1 ${ENC}, 24 V HTL, 100 kHz`, "1-Ch Encoder"],
  "6001-0002": ["1 serial port RS232, RS422 or RS485, and 2 channels, each a 24 V input or an output", "Serial Port"],
  "6002-0002": ["2 serial ports RS232, RS422 or RS485", "2 Serial Ports"],
  "6070-0060": ["license key for TwinCAT 3.1", "TwinCAT License Key"],
  "6080-0000": ["128 kB of non-volatile memory (NOVRAM)", "NOVRAM"],
  "6090-0000": ["display with navigation switch and operating hours counter", "Display"],
  "6222-0002": ["IO-Link master with 2 Class A ports and a digital input on pin 2 of each", "2-Port IO-Link Master"],
  "6224-0002": ["IO-Link master with 4 Class A ports and a digital input on pin 2 of each", "4-Port IO-Link Master"],
  "6224-0092": ["IO-Link master with 4 Class A ports and a digital input on pin 2 of each, TwinSAFE SC", "4-Port IO-Link Master"],
  "6224-0042": ["IO-Link master with 4 Class A ports, and 8 digital inputs 24 V DC", "4-Port IO-Link Master + 8 DI"],
  "6224-0522": ["IO-Link master with 4 Class A ports and a digital input with timestamp on pin 2 of each, and 8 channels, each a 24 V input or an output", "4-Port IO-Link Master + 8 DI/DO"],
  "6224-3002 6224-3022": ["IO-Link master with 4 Class B ports", "4-Port IO-Link Master, Class B"],
  "EP6228-0022": ["IO-Link master with 8 Class A ports", "8-Port IO-Link Master"],
  "6228-0022 6228-0042": ["IO-Link master with 8 Class A ports and a digital input on pin 2 of each", "8-Port IO-Link Master"],
  "6228-0044": ["IO-Link master with 8 Class A ports, pin 2 of each an input or an output", "8-Port IO-Link Master"],
  "6228-3032 6228-3034": ["IO-Link master with 8 Class B ports", "8-Port IO-Link Master, Class B"],
  "6228-3132 6228-3142": ["IO-Link master with 4 Class A ports, a digital input on pin 2 of each, and 4 Class B ports", "8-Port IO-Link Master, A + B"],
  "6601-0002": ["1 Ethernet switch port", "Ethernet Switch Port"],
  "7041-0002 7041-2002": [`${STEP} 5 A, ${ENC}, 2 digital inputs and 1 digital output`, "Stepper"],
  "7041-1002": [`${STEP} 1.5 A, ${ENC}, 2 digital inputs and 1 digital output`, "Stepper"],
  "7041-3002 7041-3102": [`${STEP} 5 A for high speeds, ${ENC}, 2 digital inputs and 1 digital output`, "Stepper, High Speed"],
  "7041-4032": [`${STEP} 5 A for high speeds, BiSS C encoder, brake output, 2 digital inputs and 2 digital outputs`, "Stepper, BiSS C"],
  "7047-1032": [`${STEP} 5 A with vector control, ${ENC}, brake output, 2 end-position inputs and a latch input`, "Stepper, Vector Control"],
  "7211-0035": ["servomotor 48 V DC 4.5 A by One Cable Technology, with safe torque off", "Servo OCT, STO"],
  "7342-0002": ["2 DC motors up to 48 V DC 3.5 A, with incremental encoder inputs", "2-Ch DC Motor"],
  "7402-0067": ["2 motor rollers 48 V DC 3.5 A rms + 8 configurable digital I/O, EtherCAT junction", "Roller Drive 48 V"],
  "7402-0167": ["2 motor rollers 48 V DC 3.5 A rms + 8 configurable digital I/O", "Roller Drive 48 V"],
  "7412-0071": ["2 brushless motors 48 V DC 4 A rms, sensorless, and 4 channels, each a 24 V input or an output", "2-Ch BLDC Motor"],
  "7412-9071": ["2 brushless motors 48 V DC 4 A rms, sensorless, safe torque off over FSoE, and 4 channels, each a 24 V input or an output", "2-Ch BLDC Motor, STO"],
  "7414-0071": ["4 brushless motors 48 V DC 4 A rms, sensorless, and 8 channels, each a 24 V input or an output", "4-Ch BLDC Motor"],
  "7414-9071": ["4 brushless motors 48 V DC 4 A rms, sensorless, safe torque off over FSoE, and 8 channels, each a 24 V input or an output", "4-Ch BLDC Motor, STO"],
  "8309-1022": ["2 analog inputs, 2 digital inputs (tacho), 8 channels, each an input or an output, 1 PWM output and 1 analog output", "Multi-Function I/O"],
  "8601-0022": ["8 digital inputs, 4 digital outputs, 1 analog input, 1 analog output, counter, encoder and PWM functions set in TwinCAT", "Multi-Interface"],
  "1111-0000": ["3-digit ID switch that identifies a station", "ID Switch"],
  "1122-0001": ["EtherCAT junction with 2 ports", "2-Port Junction"],
  "1122-8001": ["EtherCAT junction with 2 ports, Fast Hot Connect", "2-Port Junction, Hot Connect"],
  "1312-0001": ["EtherCAT junction with 2 EtherCAT P ports", "2-Port EtherCAT P Junction"],
  "1321-0060": ["feeds 24 V US / UP into EtherCAT: 1 EtherCAT P output", "EtherCAT P Feed-In"],
  "1322-0001": ["feeds 24 V US / UP into EtherCAT: 3 EtherCAT P outputs", "3-Port EtherCAT P Feed-In"],
  "1332-0001": ["EtherCAT P junction with 3 outputs and a fresh 24 V US / UP feed", "3-Port Junction, Refresh"],
  "1342-0001": ["EtherCAT P junction with 3 outputs", "3-Port Junction"],
  "9001-0060": ["splits EtherCAT P into EtherCAT and a 24 V US / UP output", "EtherCAT P to EtherCAT"],
  "9022-0060": ["shows the US and UP voltage by LED and measures it", "Voltage Diagnostics"],
  "9022-9060": ["shows the US and UP voltage by LED and measures it, TwinSAFE SC", "Voltage Diagnostics"],
  "9128-0021": ["EtherCAT junction with 8 ports", "8-Port Junction"],
  "9208-1035": ["passive power distribution, 8 outputs; not an EtherCAT device", "8-Ch Power Distribution"],
  "9214-0023 9214-0024": ["24 V distribution, 4 outputs, US and UP 4 A each with electronic overload protection", "4-Ch Power Distribution"],
  "9224-0023 9224-0024": ["24 V distribution, 4 outputs, US and UP 4 A each with electronic overload protection, current measurement and data logging", "4-Ch Power Distribution, Monitored"],
  "9224-0037": ["distributes EtherCAT and power from B17 ENP to 4 EtherCAT P ports", "ENP to 4 × EtherCAT P"],
  "9224-2037": ["distributes EtherCAT and power from B17 ENP to 4 EtherCAT ports and 4 power outputs", "ENP to 4 × EtherCAT + Power"],
  "9300-0022 9320-0022": ["PROFINET RT coupler for EtherCAT Boxes", "PROFINET RT Coupler"],
  "9521-0020": ["media converter between copper and multimode fibre, 100 Mbit/s", "Fibre Media Converter"],
  "9576-1032 9576-1034": ["brake chopper with capacitors for 48 V drives", "Brake Chopper"],
  "1908-0002": ["8 safe digital inputs 24 V DC", "8 Safe DI"],
  "1918-0002": ["8 safe digital inputs 24 V DC, TwinSAFE Logic", "8 Safe DI, Logic"],
  "1957-0022": ["8 safe digital inputs 24 V DC and 4 safe digital outputs 24 V DC 0.5 A, TwinSAFE Logic", "8 Safe DI + 4 Safe DO, Logic"],
  "2918-0032": ["8 safe digital outputs 24 V DC 2 A, TwinSAFE Logic", "8 Safe DO, Logic"],
  "1058-0022": ["8 digital inputs for NAMUR sensors", "8-Ch NAMUR Input"],
  "2004-0022": ["4 digital outputs 24 V DC 50 mA"],
  "3158-0022": ["8 single-ended analog inputs 4…20 mA, 16 bit"],
  "EPX3184-0022": ["4 single-ended analog inputs 4…20 mA, 16 bit, HART"],
  "EPX3184-0092": ["4 single-ended analog inputs 4…20 mA, 16 bit, HART, TwinSAFE SC"],
  "3204-0022": ["4 resistance thermometer inputs (Pt100), 16 bit", "4-Ch RTD"],
  "3314-0022": ["4 thermocouple inputs, 16 bit", "4-Ch Thermocouple"],
};
const TEXT = {};
for (const [k, v] of Object.entries(ABOUT)) for (const n of k.split(" ")) TEXT[n] = v;

/* What is not from a Beckhoff source, or where their pages disagree. */
const UNPUBLISHED = "the sockets' pin assignment is not on the product page; the signal sits at the socket centre";
const NOTES = {
  "EP3048-1002": "the sensor supply from US follows its title; the legend on its product page prints UP, like the EP3048-0002",
  "EP2308-0002 EP2318-0002": "their product pages print the legend of the M8 version; the pin assignment is that of the EP2328-0002",
  "EP1859-0042": "which sockets are inputs follows the legend (X01–X04 in, X05–X08 out); the drawing beside it shows another split, and the housing prints nothing",
  "EPP1859-0022": "which sockets are inputs follows the EP1859-0042",
  "ER3184-1002": "its product page prints the legend of the -0002 version; the pin assignment is that of the EP3184-1002",
  "EP1839-0022 EP1839-0042 EPP1839-0022": "pin 5 is functional earth in the manual, not connected on the product page",
  "EPP1839-0022 EPP2839-0022 EPP3356-0022": "the pin assignment is that of the EP version",
  "EP2816-0703 EP2339-0703": "the plug's contacts follow the ZS2001 drawing for the input boxes",
  "EPP2816-0003 EPP2339-0003 EPP2339-0703 EPP2316-0003 EPP1816-0003 EPP1816-0703 EPP2816-0004": "the contacts follow the EP version",
  "EPP2339-0003": "its product page gives no size; it is drawn at 30 × 126.5 mm like its sister parts",
  "EP7041-4032": "the product page gives 30 × 126 mm, the manual 60 × 150 mm (used here, and what the picture shows)",
  "EPP9001-0060": "the EtherCAT output is X41 on the housing, X40 in the manual",
  "EP6601-0002": "the pin assignment of the Ethernet socket is not on the product page",
  "EP2918-0032 EPX2004-0022 EPX3158-0022 EPX3184-0022 EPX3184-0092 EPX3314-0022 ERP3504-0022": UNPUBLISHED,
  "EP1918-0002 EP1957-0022": "the sockets' pin assignment, from a search summary of the manual",
  "EPX1058-0022 EPX3204-0022": "the sockets' pin assignment, from a search summary of the manual",
  "EP7402-0067 EP7402-0167": "X20 / X21 and X40 / X60 sit one behind the other on the end faces; they are drawn side by side",
  "EP7412-0071 EP7412-9071 EP7414-0071 EP7414-9071": "the box has fixed cables with plugs; they are drawn as short leads, and the digital I/O plugs as sockets on the housing",
};

const FORM = { "30": [30, 126.5, "h30"], "30i": [30, 155, "h30"], "30s": [30, 86, "h30s"], "60": [60, 126.5, "h60"], "60l": [60, 150, "h60l"],
  "39": [39, 160, "eq"], "72": [72, 160, "eq"], "174": [174, 60, "roller"], "309": [309, 94, "bar"] };
// the EP741x has fixed cables: room for their ends on both sides, mm
const LEAD = { bar: 42 };
const PWR = { s: PIN.pwr, g: PIN.pwrGnd, sg: PIN.pwrSG, 78: PIN.pwr78v24, "78r": PIN.pwr78v24, "78v": PIN.pwr78, L: PIN.pwrL, Lv: PIN.pwrL48, out: PIN.pwr, volt: PIN.pwr };
const count = (socks) => { const n = {}; for (const s of socks) for (const [r] of s.sig || []) n[r] = (n[r] || 0) + 1; return n; };

/* number the channels: each kind in turn, in the order the sockets come */
function numbered(socks) {
  const n = count(socks), at = {};
  let base = 0;
  for (const r of Object.keys(n)) if (r === "iol") at[r] = 0; else { at[r] = base; base += n[r]; }
  return socks.map((s) => ({ ...s, sig: (s.sig || []).map(([r, pin]) => [r === "dio" ? "do" : r, pin, ++at[r]]) }));
}

// the entries written out above: what the rows below fill in by themselves
for (const [id, s] of Object.entries(EP_SPEC)) {
  const series = id.match(/^[A-Z]+/)[0], socks = s.socks || [];
  EP_SPEC[id] = { series, lead: 0, bus: { epp: "p", roller: "b23" }[s.house] || "m8", tone: series === "EQ" ? "steel" : "dark",
    pwr: { epp: null, roller: null }[s.house] === null ? null : s.lay === "drive" ? "78v" : s.pwrPin === PIN.pwrGnd ? "g" : "s", count: count(socks), ...s };
}

const NEW_IDS = [];
// EP boxes that print X01, X02 … at the sockets, as all EtherCAT P boxes do
const NAMED = new Set("EP1018-4002 EP2338-2002 EP2338-3002 EP3048-0002 EP3048-1002 EP3754-0002 EP3754-0702 EP6222-0002 EP6224-0002 EP6224-0092 EP6224-3002".split(" "));
for (const [ids, form, socks, o] of ROWS) {
  const [size, lay] = form.split(" "), [w, h, house] = FORM[size];
  for (const id of ids.split(" ")) {
    const series = id.match(/^[A-Z]+/)[0], etherP = /P$/.test(series) && series !== "EP";
    const bus = o.bus === undefined ? (etherP ? "p" : "m8") : o.bus;
    const pwr = o.pwr !== undefined ? o.pwr : bus === "p" ? null : size === "60l" ? "78" : "s";
    const n = count(socks), inferred = [];
    if (n.dio) inferred.push(`${DIO}; the app treats ${n.dio === 1 ? "it" : `${n.do ? "those" : "all"} ${n.dio}`} as outputs`);
    for (const [k, t] of Object.entries(NOTES)) if (k.split(" ").includes(id)) inferred.push(t);
    EP_SPEC[id] = { w, h, lead: LEAD[house] || 0, house, lay, ids: size === "30i", series, bus, pwr, pwrPin: PWR[pwr], socks: numbered(socks), count: n,
      tone: o.safe ? "yellow" : series === "ER" ? "zinc" : series === "ERP" ? "silver" : series === "EQ" ? "steel" : "dark",
      x1: o.x1, leds: o.leds, names: NAMED.has(id), leg: o.leg, print: o.print, sc: /-(0092|9060)$/.test(id), out: o.out, net: o.net, up: o.up, nums: o.nums, title: o.title, axes: o.axes, safe: o.safe, inferred };
    NEW_IDS.push(id);
  }
}

/* ---- catalog entries ---------------------------------------------------- */
const SERIES = { EP: "EtherCAT Box", EPP: "EtherCAT P Box", ER: "EtherCAT Box Zinc", ERP: "EtherCAT P Box Zinc", EQ: "EtherCAT Box V4A", EPX: "EtherCAT Box Ex i" };
const SHORT = { di: "DI", do: "DO", dio: "DI/DO", ai: "AI", ao: "AO" };
const PLUG = { m8x8: "M8 3-pin", m8x16: "M8 3-pin", m8x4: "M8 3-pin", m8x2: "M8 4-pin", air: "M8 4-pin", m12x4: "M12 5-pin", m12x8: "M12 5-pin", low4: "M12 5-pin", bridge: "M12 5-pin",
  iol4: "M12 5-pin", right4: "M12 8-pin", enc: "M12 8-pin", dsub25: "D-sub 25", dsub15: "D-sub 15", dsub9: "2 × D-sub 9", m16: "M16 19-pin", plugs: "spring-force plugs", plug6: "spring-force plugs",
  step: "M12", dist: "M8 4-pin", pdist: "M12 L-coded", fibre: "LC duplex", m12x1: "M12 D-coded" };
const BUS = { m8: "EtherCAT M8", d: "EtherCAT M12 D-coded", p: "EtherCAT P (data + power) M8", "m8>p": "EtherCAT M8 in, EtherCAT P out", "p>m8": "EtherCAT P in, EtherCAT M8 out",
  b17: "EtherCAT + power B17 ENP", b23: "EtherCAT + power B23 ENP", pn: "PROFINET M12 D-coded, EtherCAT out M8" };
const FEED = { s: "24 V US / UP M8", g: "24 V US / UP M8", sg: "24 V US / UP M8", 78: '24 V US / UP 7/8"', "78r": '24 V US, UP up to 50 V, 7/8"', "78v": '24 V US, 48 V UP, 7/8"',
  L: "24 V US / UP M12 L-coded", Lv: "24 V US, 48 V UP, M12 L-coded", out: "24 V US / UP out M8", volt: "voltage measuring socket M8" };
const DEPTH = { h30s: 22, eq: 43, roller: 36.5, bar: 25 };
const mm = (v) => String(v).replace("126.5", "126");

export function epCatalog() {
  return NEW_IDS.map((id) => {
    const s = EP_SPEC[id], n = s.count, about = TEXT[id] || TEXT[id.replace(/^[A-Z]+/, "")];
    const roles = Object.keys(n).filter((r) => SHORT[r]);
    const name = about[1] || (roles.length === 1 ? `${n[roles[0]]}-Ch ${SHORT[roles[0]]}` : roles.map((r) => `${n[r]} ${SHORT[r]}`).join(" + "));
    const ipx = s.house === "eq" ? "IP69K, stainless steel" : /plug/.test(s.lay) ? "IP20" : s.house === "bar" ? "IP54" : s.tone === "zinc" || s.tone === "silver" ? "IP67, die-cast zinc" : "IP67";
    const plug = s.lay === "m8x8" && s.socks[0].sig.length > 1 ? "M8 4-pin" : PLUG[s.lay];
    const link = [BUS[s.bus], FEED[s.pwr]].filter(Boolean).join(", ");
    const size = s.house === "roller" ? "60 × 174" : `${mm(s.w)} × ${mm(s.h)}`;
    // the channels the app counts and simulates: the first kind the box has;
    // drives count their axes, IO-Link masters their ports
    const r0 = roles[0], io = s.axes || n.iol || !r0 ? null : r0 === "dio" ? "do" : r0;
    const ch = s.axes || n.iol || (io ? s.socks.reduce((c, so) => c + so.sig.filter(([r]) => r === io).length, 0) : 0);
    return {
      id, name: `${s.safe ? "TwinSAFE Box" : SERIES[s.series]} ${name}`, fn: "fld", free: true, kind: "epbox",
      fw: Math.round((s.w + 2 * s.lead) * EP_PX_PER_MM), fh: Math.round(s.h * EP_PX_PER_MM), io, ch,
      ioLabel: roles.length === 1 && io ? (r0 === "dio" ? "IO" : SHORT[r0]) : "", w: 0, ebus: 0, epMm: [s.w, s.h],
      ...(s.axes ? { motion: true } : {}), ...(n.iol ? { iolMaster: true } : {}), ...(s.bus === "p" ? { etherP: true } : {}),
      ...(s.safe ? { twinsafe: true } : {}), ...(s.safe === 2 ? { tsLogic: true } : {}),
      ...(s.bus === "pn" ? { fbc: { bus: "PROFINET RT" } } : {}), ...(s.bus === null ? { passive: true } : {}),
      desc: `${ipx}, ${about[0]}${plug ? `, ${plug}` : ""}${link ? `; ${link}` : ""}. ${size} × ${DEPTH[s.house] || 26.5} mm`,
    };
  });
}
