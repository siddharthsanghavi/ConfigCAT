/* Switchgear seen from the front, to scale (model/switchgear.js). Contact
 * carriers, handles, toggles and the trip slide follow the simulation. */
import React, { memo } from "react";
import { Still } from "./DriveFace.jsx";
import { canTrip, gearFace } from "./model/switchgear.js";

// the state written in a part's label field, for dark and for light fields
const ON_DARK = { ON: "#9BE7A0", OK: "#9BE7A0", OFF: "#C4CDD5", TRIPPED: "#FFB4A8" };
const ON_LIGHT = { ON: "#0B5A28", OK: "#0B5A28", OFF: "#2B3136", TRIPPED: "#8E1219" };
const HANDLE = "M-12.2 -1.6Q0 -4.6 13.2 -2.4Q13.7 0 13.2 2.4Q0 4.6 -12.2 1.6Q-13 0 -12.2 -1.6Z";

function Moving({ m, on, tripped }) {
  const seq = Array.from({ length: m.n || 1 }, (_, i) => i);
  if (m.t === "carrier") return seq.map((i) => <rect key={i} x={m.x + i * (m.pitch || 0)} y={m.y + (on ? m.to : 0)} width={m.w} height={m.h} rx="0.4" fill="#4A5056" stroke="#0E1113" strokeWidth="0.25" />);
  if (m.t === "slide") return <rect x={m.x + (on ? m.to : 0)} y={m.y} width={m.w} height={m.h} rx="0.3" fill="#F2F4F5" />;
  if (m.t === "blue") return <rect x={m.x + (on ? m.to : 0)} y={m.y} width={m.w} height={m.h} rx="0.5" fill={m.fill} stroke="#0E1113" strokeWidth="0.2" />;
  // a push-button that stays in; its edge shows while it is out
  if (m.t === "press") {
    return (
      <>
        <rect x={m.x} y={m.y} width={m.w} height={m.h} rx="0.6" fill={m.edge} stroke="#0E1113" strokeWidth="0.3" />
        <rect x={m.x} y={m.y} width={m.w} height={m.h - (on === !!m.off ? 2.4 : 0)} rx="0.6" fill={m.fill} stroke="#0E1113" strokeWidth="0.3" />
        <text x={m.x + m.w / 2} y={m.y + 8} fontSize="4.4" textAnchor="middle" fill="#F2F4F5">{m.mark}</text>
      </>
    );
  }
  // up is on
  if (m.t === "toggle") return seq.map((i) => (
    <g key={i} transform={`translate(${m.x + i * m.pitch} ${m.y + (on ? 0 : m.to)})`}>
      <rect width={m.w} height={m.h} rx="0.7" fill={m.fill} stroke="#0E1113" strokeWidth="0.3" />
      <rect x={m.w * 0.12} y={on ? 0.8 : m.h - 2} width={m.w * 0.76} height="1.2" rx="0.5" fill="#FFFFFF" opacity="0.35" />
      <text x={m.w / 2} y={m.h * 0.64} fontSize={Math.min(4, m.w * 0.29)} fontWeight="700" textAnchor="middle" fill="#F2F4F5">{on ? "I ON" : "O OFF"}</text>
    </g>
  ));
  // a turning handle: deg = [on, off], upright when on by default
  const [a, b] = m.deg || [90, 0], turn = tripped ? m.trip ?? b : on ? a : b;
  const [ox, oy, nx, ny, size] = m.sign || [];
  return (
    <>
      <g transform={`translate(${m.x} ${m.y}) rotate(${turn}) scale(${m.len || 1})`}>
        <path d={m.d || HANDLE} fill={m.fill || "#2B3034"} stroke="#0E1113" strokeWidth="0.3" />
        <path d={m.mark || "M-11.6 0h3.6"} fill={m.markFill || "none"} stroke={m.mark ? "#A9B4BD" : "#F2F4F5"} strokeWidth={m.mark ? 0.4 : 0.7} />
      </g>
      {m.sign && <text x={m.x + (on ? nx : ox)} y={m.y + (on ? ny : oy)} fontSize={size} fontWeight="700" textAnchor="middle" fill="#F2F4F5">{on ? "I" : "O"}</text>}
    </>
  );
}

export default memo(function GearFace({ d, sim }) {
  const F = gearFace(d), act = !!sim?.act, tripped = act && canTrip(d);
  // contactors: the coil is in; overload relays: tripped; breakers and
  // switches: closed (their `act` means switched off)
  const on = d.kind === "contactor" ? !!sim?.coil : d.kind === "overload" ? act : !act;
  const word = tripped ? "TRIPPED" : d.kind === "overload" ? (on ? "TRIPPED" : "OK") : on ? "ON" : "OFF";
  const ink = F.dark ? ON_LIGHT : ON_DARK;
  const field = ([x, y, size], t) => <text x={x} y={y} fontSize={size} fontWeight="700" textAnchor="middle" fill={ink[t]}>{t}</text>;
  return (
    <g transform={`scale(${F.k})`} fontFamily="system-ui" data-part="gear" data-on={on ? "1" : "0"}>
      <Still F={F} uid="" />
      {[].concat(F.move || []).map((m, i) => <Moving key={i} m={m} on={m.second ? !!sim?.coil2 : on} tripped={tripped} />)}
      {F.led && <circle cx={F.led[0]} cy={F.led[1]} r={F.led[2]} fill={tripped && !F.err ? "#FF4D3D" : on && !tripped ? F.led[3] || "#A8DC3A" : "#26313B"} stroke="#11161A" strokeWidth="0.2" />}
      {F.led2 && sim?.coil2 && !tripped && <circle cx={F.led2[0]} cy={F.led2[1]} r={F.led2[2]} fill={F.led2[3]} stroke="#11161A" strokeWidth="0.2" />}
      {F.err && tripped && <circle cx={F.err[0]} cy={F.err[1]} r={F.err[2]} fill="#FF4D3D" stroke="#11161A" strokeWidth="0.2" />}
      {sim && F.field && field(F.field, word)}
      {sim && F.field2 && field(F.field2, sim.coil2 ? "ON" : "OFF")}
    </g>
  );
});
