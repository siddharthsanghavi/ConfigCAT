/* A motor at an angle from the front: flange, shaft and key, stepped body,
 * connector. The geometry comes from model/motors.js in flange millimetres;
 * one matrix turns it into pixels. `on` turns the shaft. */
import React, { useId } from "react";
import { motorFace, SX, SY } from "./model/motors.js";

const str = (pts) => pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
// across a bar or a side face: the normal to the motor axis, towards the lower right
const LEN = Math.hypot(SX, SY), NX = -SY / LEN, NY = SX / LEN;
const STEEL = [[0, "#8E9499"], [0.2, "#FBFCFC"], [0.45, "#D4D7DA"], [0.74, "#85898E"], [0.9, "#AEB2B5"], [1, "#74797D"]];
// body sections: painted housing, bare aluminium, black laminations
const SKIN = {
  paint: { side: [[0, "#5A5D60"], [0.1, "#4D5053"], [0.65, "#434649"], [1, "#34373A"]], top: [[0, "#75787B"], [0.45, "#626568"], [1, "#505356"]], ledge: [[0, "#85888B"], [1, "#66696C"]], step: [[0, "#53565A"], [1, "#2D2F32"]], under: "#1E2022", edge: "#8F9295", glint: "#B9BCBE" },
  alu: { side: [[0, "#C3C7CA"], [0.5, "#A3A8AC"], [1, "#7F8488"]], top: [[0, "#E3E6E8"], [1, "#C4C8CB"]], ledge: [[0, "#D7DADC"], [1, "#B4B8BC"]], step: [[0, "#9DA2A6"], [1, "#74797E"]], under: "#5C6165", edge: "#E2E5E7", glint: "#FFFFFF" },
  lam: { side: [[0, "#3B3D3F"], [0.5, "#2C2E30"], [1, "#1E1F21"]], top: [[0, "#505356"], [1, "#393B3D"]], ledge: [[0, "#494B4E"], [1, "#37393B"]], step: [[0, "#2C2E30"], [1, "#1A1B1C"]], under: "#111213", edge: "#5C5F62", glint: "#6E7174" },
};

function Grad({ id, a, b, stops }) {
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}>
      {stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
    </linearGradient>
  );
}

/* the feather key: it goes round with the shaft, so it is drawn twice, behind
 * the shaft and (while its side faces the viewer) in front of it */
function Key({ sweep, on, dur, front }) {
  const still = sweep[0];
  if (front && !on && !still.near) return null;
  const part = (k, fill) => (
    <polygon points={str(still[k])} fill={fill} stroke="#5A5F63" strokeWidth="0.25" strokeLinejoin="round">
      {on && <animate attributeName="points" values={sweep.map((s) => str(s[k])).join(";")} dur={`${dur}s`} repeatCount="indefinite" />}
    </polygon>
  );
  return (
    <g opacity={front && !still.near ? 0 : 1} data-testid={front ? "key" : undefined}>
      {part("flank", "#85898D")}{part("top", "#D9DCDE")}{part("end", "#A7ABAE")}
      {front && on && <animate attributeName="opacity" calcMode="discrete" values={sweep.map((s) => (s.near ? 1 : 0)).join(";")} dur={`${dur}s`} repeatCount="indefinite" />}
    </g>
  );
}

// hot surface above, "do not strike the shaft" below, on a dark plate
function WarningLabel({ z, y }) {
  return (
    <g transform={`matrix(1 0 ${-SX} ${-SY} ${SX * z} ${y + SY * z})`}>
      <rect x="-12.6" y="-21" width="25.2" height="42" rx="0.8" fill="#37393B" />
      <path d="M0 -19.4L10.8 -0.9H-10.8Z" fill="#F2C230" stroke="#1B1C1D" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M-3.8 -3.2q-1.5 -2 0 -3.8t0 -3.6M0 -3.2q-1.5 -2 0 -3.8t0 -3.6M3.8 -3.2q-1.5 -2 0 -3.8t0 -3.6" fill="none" stroke="#1B1C1D" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M-4.4 0.9H4.4L10.6 7.1V14.1L4.4 20.2H-4.4L-10.6 14.1V7.1Z" fill="#37393B" stroke="#E0413A" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M-5.6 5.4L6 16.6M6 5.2L-2.4 13.4M2.2 3.8L7.4 8.8M-6.6 15.4Q-3.8 11.6 -1 15.4" fill="none" stroke="#E0413A" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
}

export default function MotorFace({ d, on = false, dur = 0.9 }) {
  const uid = "mf" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const F = motorFace(d), g = F.g, h = g.f / 2, c = F.conn, u = (n) => `url(#${uid}${n})`, t = 1 / g.k; // t: one pixel
  const sr = F.shaft.r, [ex, ey] = F.shaft.end, [pzx, pzy] = F.pilotZ;
  const Rp = g.pilot[0] / 2, Ri = (g.rim || g.pilot[0] * 0.93) / 2;
  const seal = g.seal && g.pilot[0] * 0.29;
  const skins = [...new Set(F.body.map((s) => s.skin))];
  // gradients across the depth of a face: from a line at height y, `l` down
  const across = (x, y, l) => [[x, y], [x + NX * l * NY, y + NY * l * NY]];
  const tube = (x, y, r) => [[x - NX * r, y - NY * r], [x + NX * r, y + NY * r]];
  const grad = (n, [a, b], stops) => <Grad key={n} id={uid + n} a={a} b={b} stops={stops} />;
  const depth = (n, x, y, stops) => <Grad key={n} id={uid + n} a={[x, y]} b={[x + SX * F.L, y + SY * F.L]} stops={stops} />;
  const screw = ([x, y], key) => <ellipse key={key} cx={x} cy={y} rx={c.sr} ry={c.sr * 0.62} fill="#DDE0E1" stroke="#3A3C3E" strokeWidth={0.35 * t} />;
  return (
    <g>
      <defs>
        {skins.map((s) => [
          grad(s + "side", across(h, -h + g.c[0], g.f - g.c[0] - g.c[1]), SKIN[s].side), depth(s + "top", 0, -h, SKIN[s].top),
          depth(s + "ledge", h, -h, SKIN[s].ledge), grad(s + "step", across(h - g.c[0], -h - (g.raise || 0), g.c[0] || g.c2[0] || 1), SKIN[s].step),
        ])}
        <Grad id={`${uid}plate`} a={[-h, -h * 0.4]} b={[h, h * 0.4]} stops={[[0, "#B3B6B8"], [0.14, "#D6D8D9"], [0.36, "#EDEEEE"], [0.62, "#C6C8CA"], [0.82, "#DCDEDF"], [1, "#A2A5A8"]]} />
        <Grad id={`${uid}rim`} a={[-Rp * 0.7, -Rp * 0.7]} b={[Rp * 0.7, Rp * 0.7]} stops={[[0, "#FFFFFF"], [0.45, "#CFD1D3"], [0.75, "#8E9295"], [1, "#F2F3F3"]]} />
        <Grad id={`${uid}cup`} a={[-Rp * 0.7, -Rp * 0.7]} b={[Rp * 0.7, Rp * 0.7]} stops={[[0, "#A0A3A5"], [0.4, "#BFC1C3"], [1, "#DDDFE0"]]} />
        {grad("shaft", tube(0, 0, sr), STEEL)}
        {F.shaft.collar && grad("collar", tube(0, 0, F.shaft.collar.r), STEEL)}
        {c && grad("ring", tube(...c.mouth, c.C.ring[0] / 2), [[0, "#A9ADB0"], [0.18, "#FFFFFF"], [0.5, "#E6E8E9"], [0.8, "#A4A8AB"], [1, "#7C8084"]])}
        {c && grad("con", tube(c.bodyEnd[0], c.bodyEnd[1], c.r), [[0, "#5A5C5E"], [0.14, "#7B7E80"], [0.34, "#56585A"], [0.72, "#323436"], [1, "#1B1C1D"]])}
        {c && <Grad id={`${uid}hood`} a={[0, c.yAx - c.r]} b={[0, c.yN]} stops={[[0, "#626466"], [0.25, "#3F4143"], [1, "#2E3032"]]} />}
        {c && <Grad id={`${uid}elbow`} a={[c.face[0] - c.C.w, c.yAx]} b={[c.face[0] + c.C.w, c.yAx]} stops={[[0, "#2B2C2E"], [0.3, "#3A3B3D"], [0.46, "#605D5B"], [0.6, "#414244"], [1, "#333436"]]} />}
        {seal && (
          <radialGradient id={`${uid}seal`} gradientUnits="userSpaceOnUse" cx={pzx - seal * 0.1} cy={pzy - seal * 0.1} r={seal}>
            <stop offset="0.4" stopColor={g.plain ? "#191B1D" : "#31150F"} /><stop offset="0.72" stopColor={g.plain ? "#2C2F32" : "#4D281F"} /><stop offset="1" stopColor={g.plain ? "#1D1F21" : "#3B1C14"} />
          </radialGradient>
        )}
      </defs>
      <g transform={`matrix(${F.matrix.join(" ")})`}>
        {/* body */}
        {F.body.map((s, i) => {
          const K = SKIN[s.skin];
          return (
            <g key={i} strokeLinejoin="round">
              <path d={s.under} fill={K.under} />
              <path d={s.side} fill={u(s.skin + "side")} />
              <path d={s.step} fill={u(s.skin + "step")} />
              <path d={s.ledge} fill={u(s.skin + "ledge")} />
              <path d={s.top} fill={u(s.skin + "top")} />
              <g fill="none">
                <path d={s.nook} stroke="#17181A" strokeWidth={1.1 * t} opacity="0.55" />
                <path d={s.foot} stroke="#17181A" strokeWidth={0.9 * t} opacity="0.5" />
                <path d={s.edge} stroke={K.edge} strokeWidth={1.7 * t} opacity="0.85" />
                <path d={s.rim} stroke={K.edge} strokeWidth={1.5 * t} opacity="0.85" />
                <path d={s.edge} stroke={K.glint} strokeWidth={0.5 * t} opacity="0.8" />
                <path d={s.rim} stroke={K.glint} strokeWidth={0.45 * t} opacity="0.7" />
              </g>
            </g>
          );
        })}
        {F.seams.map((p, i) => <path key={`s${i}`} d={p.d} fill="none" stroke="#111213" strokeWidth={0.6 * t} opacity={p.o} />)}
        {(F.eyes || []).map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="5" ry="2.6" fill="#1A1B1C" stroke="#85888A" strokeWidth="0.8" />)}
        {F.label && <WarningLabel {...F.label} />}

        {/* connector: screwed base, barrel and ring pointing back, elbow in front */}
        {c && (
          <g strokeLinejoin="round">
            {[c.base, c.neck].map((b, i) => b && (
              <g key={i}>
                <path d={b.right} fill={i ? "#37393B" : "#3C3E40"} />
                <path d={b.front} fill={i ? "#242628" : "#27292B"} />
                <path d={b.top} fill="#4B4D50" stroke="#66696B" strokeWidth={0.4 * t} />
                {!i && screw(c.screws[0], "r")}
              </g>
            ))}
            <path d={c.elbow} fill={u("hood")} stroke="#1B1C1D" strokeWidth={0.3 * t} />
            <path d={c.ring} fill={u("ring")} stroke="#8A8E91" strokeWidth={0.4 * t} />
            {c.notch.map((p, i) => <path key={i} d={p} fill="none" stroke="#85898C" strokeWidth={0.7 * t} opacity="0.75" />)}
            <path d={c.tail} fill={u("con")} stroke="#1B1C1D" strokeWidth={0.35 * t} />
            <path d={c.body} fill={u("con")} stroke="#1B1C1D" strokeWidth={0.35 * t} />
            {c.ribs.map((p, i) => <path key={i} d={p} fill="none" stroke="#1D1E1F" strokeWidth={0.55 * t} opacity="0.6" />)}
            <path d={c.front} fill={u("elbow")} stroke="#161718" strokeWidth={0.45 * t} />
            {!c.neck && <path d={c.apron} fill="#4B4D50" />}
            {!c.neck && <path d={c.base.front} fill="#27292B" stroke="#66696B" strokeWidth={0.3 * t} />}
            {c.screws.slice(1).map(screw)}
          </g>
        )}

        {/* flange */}
        {F.flange.depth.map(([x, y], i) => <rect key={i} x={x - h} y={y - h} width={g.f} height={g.f} rx={g.r} fill="#7F8386" />)}
        <path d={F.flange.edgeR} fill="#6F7376" />
        <path d={F.flange.edgeT} fill="#C2C5C7" />
        <rect x={-h} y={-h} width={g.f} height={g.f} rx={g.r} fill={u("plate")} stroke="#EFF0F0" strokeWidth={0.7 * t} />
        {F.holes.map(([x, y], i) => {
          const r = g.hole / 2;
          return (
            <g key={`h${i}`}>
              <circle cx={x} cy={y} r={r * 1.12} fill="#F4F5F5" />
              <circle cx={x} cy={y} r={r} fill="#4A4D50" />
              <path d={`M${x} ${y - r}A${r} ${r} 0 0 0 ${x} ${y + r}A${r * 1.5} ${r * 1.5} 0 0 0 ${x} ${y - r}Z`} fill="#141516" />
              <path d={`M${x + r * 0.5} ${y - r * 0.86}A${r} ${r} 0 0 1 ${x + r * 0.5} ${y + r * 0.86}A${r * 1.6} ${r * 1.6} 0 0 0 ${x + r * 0.5} ${y - r * 0.86}Z`} fill="#C9CCCE" />
            </g>
          );
        })}
        {F.screws.map(([x, y], i) => (
          <g key={`w${i}`}>
            <circle cx={x} cy={y} r={g.hole * 0.56} fill="#8D9194" stroke="#4E5255" strokeWidth={0.45 * t} />
            <circle cx={x} cy={y} r={g.hole * 0.42} fill="#E2E4E5" />
            <circle cx={x} cy={y} r={g.hole * 0.21} fill="#1B1C1D" />
          </g>
        ))}
        {/* pilot, seal */}
        <circle r={Rp} fill="#73777A" />
        <circle cx={pzx / 2} cy={pzy / 2} r={Rp} fill="#94989B" />
        <circle cx={pzx} cy={pzy} r={Rp} fill={u("rim")} stroke="#7D8184" strokeWidth={0.35 * t} />
        <circle cx={pzx} cy={pzy} r={Ri} fill={u("cup")} stroke="#85898C" strokeWidth={0.5 * t} />
        {seal && (
          <g>
            <circle cx={pzx} cy={pzy} r={seal} fill={g.plain ? "#34383B" : "#5B3226"} stroke="#1B0E0A" strokeWidth={0.5 * t} />
            <circle cx={pzx} cy={pzy} r={seal * 0.9} fill={u("seal")} />
            <circle cx={pzx} cy={pzy} r={sr * 1.75} fill="none" stroke={g.plain ? "#44484B" : "#6B3F31"} strokeWidth={sr * 0.18} />
          </g>
        )}
        <circle cx={pzx} cy={pzy} r={sr * 1.36} fill={seal ? "#150A07" : "#2A2C2E"} />

        {/* shaft */}
        {F.shaft.collar && <path d={F.shaft.collar.d} fill={u("collar")} />}
        {F.shaft.collar && <circle cx={F.shaft.collar.c[0]} cy={F.shaft.collar.c[1]} r={F.shaft.collar.r} fill="#C9CCCE" stroke="#7B7F82" strokeWidth={0.3 * t} />}
        {F.shaft.key && <Key sweep={F.shaft.key} on={on} dur={dur} />}
        <path d={F.shaft.bar} fill={u("shaft")} stroke="#6B6F72" strokeWidth={0.35 * t} />
        {F.shaft.key && <Key sweep={F.shaft.key} on={on} dur={dur} front />}
        <g transform={`translate(${ex.toFixed(2)} ${ey.toFixed(2)})`}>
          <circle r={sr} fill="#F6F7F7" stroke="#8A8E91" strokeWidth={0.35 * t} />
          <circle r={sr * 0.8} fill="#CDD0D2" />
          {g.flat && (
            <g>
              <path d={`M${-sr * 0.8} ${-sr * 0.6}H${sr * 0.8}`} stroke="#6D7174" strokeWidth={sr * 0.24} />
              {on && <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur={`${dur}s`} repeatCount="indefinite" />}
            </g>
          )}
          {g.bore ? <circle r={g.bore * 0.62} fill="#EDEEEF" stroke="#8A8E91" strokeWidth={0.3 * t} /> : null}
          {g.bore ? <circle r={g.bore / 2} fill="#17181A" /> : null}
        </g>
      </g>

      {/* the connector's contacts, each a wire point */}
      {F.pins && (
        <g fontFamily="system-ui" fontWeight="700">
          <title>{`Contacts of the ${F.pins.name} motor connector, seen from the cable side`}</title>
          <circle cx={F.pins.cx} cy={F.pins.cy} r={F.pins.r} fill="#D3D6D8" stroke="#7D8184" strokeWidth="0.7" />
          <circle cx={F.pins.cx} cy={F.pins.cy} r={F.pins.r - 1.6} fill="#232527" stroke="#9A9EA1" strokeWidth="0.5" />
          {F.pins.blind.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.1" fill="#45484B" />)}
          {F.pins.list.map((p) => {
            const dx = F.pins.cx - p.x, dy = F.pins.cy - p.y, l = Math.hypot(dx, dy) || 1, fs = p.big ? 4.2 : 2.9, r = p.big ? 2.2 : 1.5;
            // towards the middle, clear of the contact
            const off = r + 0.7 + (Math.abs(dx) / l) * fs * p.lb.length * 0.31 + (Math.abs(dy) / l) * fs * 0.4;
            return (
              <g key={p.lb}>
                <circle cx={p.x} cy={p.y} r={r} fill={p.lb === "⏚" ? "#A9D13B" : "#E0BE5C"} stroke="#6F5A1E" strokeWidth="0.4" />
                <text x={p.at ? p.at[0] : p.x + (dx / l) * off} y={(p.at ? p.at[1] : p.y + (dy / l) * off) + fs * 0.35} fontSize={fs} textAnchor="middle" fill="#E4E6E7">{p.lb}</text>
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
}
