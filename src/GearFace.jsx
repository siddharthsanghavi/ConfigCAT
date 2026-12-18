/* Switchgear seen from the front, to scale (model/switchgear.js). The contact
 * carrier, the rotary handle and the trip slide follow the simulation. */
import React, { memo } from "react";
import { Still } from "./DriveFace.jsx";
import { gearFace } from "./model/switchgear.js";

export default memo(function GearFace({ d, sim }) {
  const F = gearFace(d), m = F.move;
  const on = d.kind === "contactor" ? !!sim?.coil : !!sim?.act;
  const word = !sim || !F.field ? "" : d.kind === "contactor" ? (on ? "ON" : "OFF") : on ? "TRIPPED" : "OK";
  return (
    <g transform={`scale(${F.k})`} fontFamily="system-ui" data-part="gear" data-on={on ? "1" : "0"}>
      <Still F={F} uid="" />
      {m.t === "carrier" && <rect x={m.x} y={m.y + (on ? m.to : 0)} width={m.w} height={m.h} rx="0.4" fill="#4A5056" stroke="#0E1113" strokeWidth="0.25" />}
      {m.t === "slide" && <rect x={m.x + (on ? m.to : 0)} y={m.y} width={m.w} height={m.h} rx="0.3" fill="#F2F4F5" />}
      {/* a breaker's `act` means switched off; the handle lies flat then */}
      {m.t === "rotary" && (
        <g transform={`translate(${m.x} ${m.y}) rotate(${on ? 0 : 90})`}>
          <path d="M-12.2 -1.6Q0 -4.6 13.2 -2.4Q13.7 0 13.2 2.4Q0 4.6 -12.2 1.6Q-13 0 -12.2 -1.6Z" fill="#2B3034" stroke="#0E1113" strokeWidth="0.3" />
          <path d="M-11.6 0h3.6" stroke="#F2F4F5" strokeWidth="0.7" />
        </g>
      )}
      {word && <text x={F.field[0]} y={F.field[1]} fontSize={F.field[2]} fontWeight="700" textAnchor="middle" fill={word === "TRIPPED" ? "#FFB4A8" : word === "OFF" ? "#C4CDD5" : "#9BE7A0"}>{word}</text>}
    </g>
  );
});
