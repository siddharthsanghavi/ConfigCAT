/* A motor lying flat, seen from the side: shaft and key, flange, housing with
 * its type plate, connector on top. The geometry comes from model/motors.js in
 * mm; one matrix turns it into pixels. `on` turns the shaft. */
import React, { useId } from "react";
import { motorFace } from "./model/motors.js";

const str = (pts) => pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");

// shading from top to bottom: bright steel, painted tube
const STEEL = [[0, "#8B9196"], [0.1, "#C5C9CC"], [0.27, "#FCFDFD"], [0.5, "#D5D9DB"], [0.78, "#8E9499"], [0.93, "#646A6F"], [1, "#80868B"]];
const TUBE = [[0, "#59636A"], [0.1, "#88939A"], [0.26, "#5B656C"], [0.6, "#394146"], [0.9, "#22272B"], [1, "#30373C"]];
// housing: painted (similar to RAL 7016), bare aluminium, black laminations.
// channel: the recessed corners · side: the face in front of them
const SKIN = {
  paint: { channel: [[0, "#66717A"], [0.05, "#48525A"], [0.16, "#333B41"], [0.5, "#23292D"], [0.8, "#13171A"], [0.96, "#23292D"], [1, "#3B444A"]], side: [[0, "#67727A"], [0.08, "#56616A"], [0.4, "#465057"], [0.8, "#363E44"], [1, "#2A3136"]], edge: "#A9B4BB", low: "#0F1214" },
  alu: { channel: [[0, "#EDEFF0"], [0.08, "#C9CDD0"], [0.5, "#9BA1A5"], [0.9, "#6D7377"], [1, "#8F9599"]], side: [[0, "#F2F4F5"], [0.15, "#D6DADC"], [0.55, "#B6BBBF"], [1, "#8B9195"]], edge: "#FFFFFF", low: "#5C6266" },
  lam: { channel: [[0, "#4A4E51"], [0.1, "#2B2E30"], [1, "#141516"]], side: [[0, "#56595C"], [0.2, "#3D4042"], [0.7, "#2A2C2E"], [1, "#1B1D1E"]], edge: "#7B7F82", low: "#0A0B0B" },
};

function Grad({ id, y0, y1, stops }) {
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={y0} x2="0" y2={y1}>
      {stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
    </linearGradient>
  );
}

/* the feather key (or a stepper's flat) goes round with the shaft, so it is
 * drawn twice: behind the shaft, where only its flank shows past the edge, and
 * in front while it is on this side */
function Turning({ sweep, flat, on, dur, front }) {
  const still = sweep[0];
  if (front ? !on && !still.near : flat) return null;
  const part = (k, fill, edge) => (
    <polygon points={str(still[k])} fill={fill} stroke={edge} strokeWidth="0.25" strokeLinejoin="round">
      {on && <animate attributeName="points" values={sweep.map((s) => str(s[k])).join(";")} dur={`${dur}s`} repeatCount="indefinite" />}
    </polygon>
  );
  return (
    <g opacity={front && !still.near ? 0 : 1} data-testid={front ? "key" : undefined}>
      {!flat && part("body", "#70767B", "#454A4E")}{front && part("top", flat ? "#EEF0F1" : "#DDE0E2", flat ? "#A0A5A9" : "#5F656A")}
      {front && on && <animate attributeName="opacity" calcMode="discrete" values={sweep.map((s) => (s.near ? 1 : 0)).join(";")} dur={`${dur}s`} repeatCount="indefinite" />}
    </g>
  );
}

// lifting eye, standing on the housing at x = 0, y = 0
const Eye = ({ fill, t }) => (
  <g>
    <path d="M-10 0V-4.5Q-10 -8.5 -5.5 -9H5.5Q10 -8.5 10 -4.5V0Z" fill={fill} stroke="#62686D" strokeWidth={0.5 * t} />
    <path fillRule="evenodd" d="M0 -36.6A18.2 18.2 0 1 1 -0.01 -36.6ZM0 -28.4A10 10 0 1 0 0.01 -28.4Z" fill={fill} stroke="#62686D" strokeWidth={0.5 * t} />
    <path d="M-12.6 -25A14.5 14.5 0 0 1 8 -30.5" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
  </g>
);

/* the rotatable connector, its centre at x = 0 and the top of the housing at
 * y = 0, with the cable side to the right */
function Connector({ c, u, t }) {
  const { C, sink, ax } = c, b = C.base[0] / 2, bh = C.base[1] - sink, r = C.d / 2, R = C.round;
  const [rd, rl] = C.ring, rr = rd / 2, end = C.fwd, cut = C.cut;
  const dark = { stroke: "#14181A", strokeWidth: 0.5 * t, strokeLinejoin: "round" };
  const screw = (x, y) => {
    const [w, h] = C.screw;
    return <path key={x} d={`M${x} ${y}V${y - h * 0.4}Q${x} ${y - h} ${x + w * 0.22} ${y - h}H${x + w * 0.78}Q${x + w} ${y - h} ${x + w} ${y - h * 0.4}V${y}Z`} fill="#C9CED1" stroke="#4B5257" strokeWidth={0.4 * t} />;
  };
  // the barrel runs out of the elbow; below it the elbow joins its base
  const join = cut ? bh : C.foot[1] - sink;
  const shell = `M${end} ${-ax - r}H${-C.back + R}Q${-C.back} ${-ax - r} ${-C.back} ${-ax - r + R}V${-join}H${cut ? b : C.foot[0] / 2}V${-ax + r}H${end}Z`;
  return (
    <g>
      {/* metal sleeve with its collar, groove and slot */}
      <rect x={end - 1} y={-ax - rr} width={rl + 1} height={rd} rx={rd * 0.05} fill={u("ring")} stroke="#70767B" strokeWidth={0.5 * t} />
      <rect x={end} y={-ax - rr * 1.07} width={rl * 0.2} height={rd * 1.07} rx={rd * 0.03} fill={u("ring")} stroke="#787E83" strokeWidth={0.4 * t} />
      <path d={`M${end + rl * 0.32} ${-ax - rr}V${-ax + rr}M${end + rl * 0.86} ${-ax - rr}V${-ax + rr}`} stroke="#6E7479" strokeWidth={0.5 * t} opacity="0.8" />
      <rect x={end + rl * 0.42} y={-ax - rr * 0.3} width={rl * 0.34} height={rr * 0.26} rx={rr * 0.08} fill="#6A7075" opacity="0.8" />

      <path d={shell} fill={u("tube")} {...dark} />
      {/* the elbow turns down here: darker towards its back, lit along the bend */}
      <path d={`M${-C.back + R} ${-ax - r}Q${-C.back} ${-ax - r} ${-C.back} ${-ax - r + R}V${-join}H${-C.back + 2.2}V${-ax - r + R + 1}Q${-C.back + 2.2} ${-ax - r + 2.2} ${-C.back + R + 1} ${-ax - r + 2.2}Z`} fill="#8E99A0" opacity="0.4" />
      <path d={`M${end - 1.1 - r * 0.04} ${-ax - r}V${-ax + r}`} stroke="#15191B" strokeWidth={0.7 * t} opacity="0.8" />
      {C.name.startsWith("M40") && <path d={`M${C.fwd - 21} ${-ax - r}V${-ax + r}M${-C.back + 7.4} ${-ax - r}V${-ax + r}`} stroke="#15191B" strokeWidth={0.5 * t} opacity="0.6" />}

      {/* base */}
      {cut ? (
        <g>
          <path d={`M${-b} 0V${-bh}H${b}V0Z`} fill="#1D2225" {...dark} />
          <path d={`M${-b} 0V${-cut[1]}H${-b + cut[0]}V${-bh}H${b - cut[0]}V${-cut[1]}H${b}V0Z`} fill={u("base")} {...dark} />
          {screw(-b + cut[0] * 0.12, -cut[1])}{screw(b - cut[0] * 0.12 - C.screw[0], -cut[1])}
        </g>
      ) : (
        <g>
          <path d={`M${-b} ${-bh}V${-join + 2}Q${-b} ${-join} ${-b + 2.4} ${-join}H${C.foot[0] / 2}V${-bh}Z`} fill="#22282C" {...dark} />
          <rect x={-C.foot[0] / 2} y={-join} width={C.foot[0]} height={join - bh} rx="0.6" fill="#3A4349" {...dark} />
          <rect x={-b} y={-bh} width={2 * b} height={bh} fill={u("base")} {...dark} />
          {screw(-b + 0.5, -bh)}{screw(b - 0.5 - C.screw[0], -bh)}
        </g>
      )}
    </g>
  );
}

// the type plate, 53 × 24.5 mm: the maker, the type and the motor's own data
const DOTS = [0b1011011, 0b1100101, 0b1001110, 0b1110011, 0b1010101, 0b1101001, 0b1111111];
function TypePlate({ p, id, rows, t }) {
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${p.s})`} fontFamily="Arial, system-ui, sans-serif" fill="#17191B">
      <rect width="53" height="24.5" rx="1.3" fill="#F3F4F4" stroke="#9FA6AB" strokeWidth={0.4 * t} />
      <text x="2.2" y="7.4" fontSize="7" fontWeight="900" textLength="33" lengthAdjust="spacingAndGlyphs">BECKHOFF</text>
      <text x="2.2" y="11.9" fontSize="4.3" fontWeight="700">{id}</text>
      {rows.map(([a, b], i) => (
        <g key={a} fontSize="2.6">
          <text x="2.2" y={15.2 + i * 2.75}>{a}</text><text x="7" y={15.2 + i * 2.75}>{b}</text>
        </g>
      ))}
      {DOTS.flatMap((row, y) => Array.from({ length: 7 }, (_, x) => (row >> (6 - x)) & 1 && <rect key={`${x}${y}`} x={44 + x} y={15.2 + y} width="1" height="1" />))}
    </g>
  );
}

export default function MotorFace({ d, on = false, dur = 0.9 }) {
  const uid = "mf" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const F = motorFace(d), { g, h, L, top, conn } = F, u = (n) => `url(#${uid}${n})`, t = 1 / g.k; // t: one pixel
  const [sd, sl] = g.shaft, sr = sd / 2, [pd, ph] = g.pilot, ch = Math.min(1.2, sr * 0.2);
  const grad = (n, y0, y1, stops) => <Grad key={n} id={uid + n} y0={y0} y1={y1} stops={stops} />;
  const skins = [...new Set(F.body.map((s) => s.skin))];
  return (
    <g>
      <defs>
        {skins.map((s) => [grad(s + "c", top, h, SKIN[s].channel), grad(s + "s", -h + g.c[0], h - g.c[1], SKIN[s].side)])}
        {grad("flange", -h, h, [[0, "#A3AEB5"], [0.03, "#7B868E"], [0.1, "#566068"], [0.5, "#434C53"], [0.9, "#2C3338"], [0.97, "#1D2225"], [1, "#343C41"]])}
        {grad("pilot", -pd / 2, pd / 2, STEEL)}
        {grad("shaft", -sr, sr, STEEL)}
        {F.eyes && grad("eye", -37, 0, [[0, "#E9ECEE"], [0.5, "#B9BFC3"], [1, "#858B90"]])}
        {conn && grad("ring", -conn.ax - conn.C.ring[0] / 2, -conn.ax + conn.C.ring[0] / 2, STEEL)}
        {conn && grad("tube", -conn.ax - conn.C.d / 2, -conn.ax + conn.C.d / 2, TUBE)}
        {conn && grad("base", -conn.C.base[1] + conn.sink, 0, [[0, "#5A646B"], [0.2, "#3F484E"], [1, "#272D31"]])}
      </defs>
      <g transform={`matrix(${F.matrix.join(" ")})`} data-part="motor">
        {(F.eyes || []).map((x) => <g key={x} transform={`translate(${x} ${-h + 0.5})`}><Eye fill={u("eye")} t={t} /></g>)}
        {conn && <g transform={`translate(${conn.x} ${conn.y + 0.3})`}><Connector c={conn} u={u} t={t} /></g>}

        {/* shaft and key, centring collar */}
        {F.turn && <Turning sweep={F.turn} flat={!!g.flat} on={on} dur={dur} />}
        <path d={`M${-sl} ${-sr + ch}L${-sl + ch} ${-sr}H${-ph}V${sr}H${-sl + ch}L${-sl} ${sr - ch}Z`} fill={u("shaft")} stroke="#5D6368" strokeWidth={0.5 * t} strokeLinejoin="round" />
        <path d={`M${-sl + ch} ${-sr}V${sr}`} stroke="#6E7479" strokeWidth={0.5 * t} opacity="0.75" />
        {F.turn && <Turning sweep={F.turn} flat={!!g.flat} on={on} dur={dur} front />}
        <rect x={-ph - 0.9} y={-sr * 1.12} width="1.4" height={sd * 1.12} fill="#23282B" />
        <rect x={-ph} y={-pd / 2} width={ph + 0.5} height={pd} rx={Math.min(0.6, ph * 0.3)} fill={u("pilot")} stroke="#6B7176" strokeWidth={0.5 * t} />

        {/* housing */}
        {F.body.map((s, i) => {
          const K = SKIN[s.skin];
          return (
            <g key={i} strokeLinejoin="round">
              <path d={s.hull} fill={u(s.skin + "c")} stroke={s.skin === "alu" ? "#747A7E" : "#15191B"} strokeWidth={0.6 * t} />
              <path d={s.low} transform={`translate(0 ${0.9 * t})`} fill="none" stroke="#000" strokeWidth={1.8 * t} opacity="0.35" />
              <path d={s.side} fill={u(s.skin + "s")} />
              <path d={s.edge} transform={`translate(0 ${-0.7 * t})`} fill="none" stroke="#000" strokeWidth={0.9 * t} opacity="0.4" />
              <path d={s.edge} fill="none" stroke={K.edge} strokeWidth={0.9 * t} opacity="0.85" />
              <path d={s.low} fill="none" stroke={K.low} strokeWidth={0.7 * t} opacity="0.8" />
              <path d={s.rim} transform={`translate(0 ${0.5 * t})`} fill="none" stroke={K.edge} strokeWidth={0.7 * t} opacity="0.7" />
            </g>
          );
        })}
        {F.seams.map((s, i) => (
          <g key={i} opacity={s.o}>
            <path d={`M${s.x} ${s.y ?? -h}V${h}`} stroke="#0E1113" strokeWidth={0.8 * t} />
            <path d={`M${s.x + 0.8 * t} ${s.y ?? -h}V${h}`} stroke="#8C979E" strokeWidth={0.5 * t} opacity="0.55" />
          </g>
        ))}

        {/* flange: painted edge, bare metal face */}
        <rect x="0" y={-h} width={g.t} height={g.f} rx={Math.min(0.8, g.t * 0.1)} fill={g.caps ? u("alus") : u("flange")} stroke="#15191B" strokeWidth={0.6 * t} />
        <path d={`M${g.t} ${-h}V${h}`} stroke="#0B0D0E" strokeWidth={1.1 * t} opacity="0.85" />
        <rect x="0" y={-h + 0.3} width={Math.max(0.9, 1.3 * t)} height={g.f - 0.6} fill={u("pilot")} />

        {F.plate && <TypePlate p={F.plate} id={d.id} rows={g.plate} t={t} />}
      </g>

      {/* the connector's contacts, each a wire point, seen from the cable side */}
      {F.pins && (
        <g fontFamily="system-ui" fontWeight="700" data-part="pins">
          <title>{`Contacts of the ${F.pins.name} motor connector, seen from the cable side`}</title>
          <path d={`M${F.pins.lead[0].join(" ")}L${F.pins.lead[1].join(" ")}`} stroke="#8B9298" strokeWidth="0.8" strokeDasharray="2.6 2" />
          <circle cx={F.pins.cx} cy={F.pins.cy} r={F.pins.r} fill="#D9DCDE" stroke="#757B80" strokeWidth="0.8" />
          <circle cx={F.pins.cx} cy={F.pins.cy} r={F.pins.r - 1.7} fill="#A4531B" stroke="#5F2F0E" strokeWidth="0.7" />
          {F.pins.blind.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.1" fill="#7C3D12" />)}
          {F.pins.list.map((p) => {
            const dx = F.pins.cx - p.x, dy = F.pins.cy - p.y, l = Math.hypot(dx, dy) || 1, fs = p.big ? 4.2 : 2.9, r = p.big ? 2.2 : 1.5;
            // towards the middle, clear of the contact
            const off = r + 0.7 + (Math.abs(dx) / l) * fs * p.lb.length * 0.31 + (Math.abs(dy) / l) * fs * 0.4;
            return (
              <g key={p.lb}>
                <circle cx={p.x} cy={p.y} r={r} fill={p.lb === "⏚" ? "#B7DD45" : "#F3DC96"} stroke="#4A260B" strokeWidth="0.5" />
                <text x={p.at ? p.at[0] : p.x + (dx / l) * off} y={(p.at ? p.at[1] : p.y + (dy / l) * off) + fs * 0.35} fontSize={fs} textAnchor="middle" fill="#FFFFFF">{p.lb}</text>
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
}
