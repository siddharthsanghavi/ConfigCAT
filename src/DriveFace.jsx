/* A Beckhoff servo drive seen from the front, to scale. The drawing comes from
 * model/drives.js in mm; one scale turns it into pixels. The display and the
 * LEDs follow the simulation; in design mode `running` stands for "its network
 * is cabled". */
import React, { memo, useId } from "react";
import { axFace } from "./model/drives.js";

const FONT = "system-ui";
const GRAD = {
  house: ["h", [[0, "#DDE0E1"], [0.04, "#F3F4F4"], [0.5, "#ECEEEE"], [0.96, "#E2E5E6"], [1, "#C9CDCF"]]],
  steel: ["v", [[0, "#D9DCDE"], [0.5, "#C4C8CB"], [1, "#B3B8BB"]]],
  brush: ["d", [[0, "#C3C6C7"], [0.35, "#B9BCBD"], [0.55, "#E9EAEA"], [0.75, "#C6C8C9"], [1, "#B4B7B8"]]],
  pocket: ["h", [[0, "#E3E5E6"], [0.5, "#F2F3F3"], [1, "#F4F5F5"]]],
  red: ["v", [[0, "#B3121B"], [0.25, "#D2141E"], [1, "#DC1B25"]]],
};

export const Still = memo(function Still({ F, uid }) {
  return F.s.map((q, i) => {
    if (q.kids) return <g key={i} transform={q.transform}><Still F={{ s: q.kids }} uid={uid} /></g>;
    if (q.text !== undefined) {
      const { text, x, y, size, fill, rot, bold, mid, end } = q;
      return (
        <text key={i} x={x} y={y} fontSize={size} fill={fill} fontWeight={bold ? 800 : 500} textAnchor={mid ? "middle" : end ? "end" : "start"}
          transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}>{text}</text>
      );
    }
    const { el: El, fill, ...a } = q;
    return <El key={i} {...a} fill={fill.startsWith("url:") ? `url(#${uid}${fill.slice(4)})` : fill} />;
  });
});

const GREEN = "#A8DC3A", RED = "#FF4D3D", DIM = "#3F4342";

export default memo(function DriveFace({ d, sim, running = false }) {
  const uid = "ax" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const F = axFace(d);
  // what the drive shows: dark without power, red without a bus, else green
  const on = !sim || sim.powered !== false, bus = on && (!sim || sim.alive), run = on && (sim ? !!sim.run : running);
  const colour = { pwr: on ? GREEN : DIM, bus: !on ? DIM : bus ? GREEN : RED, axis: !on ? DIM : !bus ? RED : GREEN, safe: !on ? DIM : GREEN, link: bus ? GREEN : DIM, link2: bus ? GREEN : DIM };
  const tone = (st) => colour[st] || DIM;
  // an axis that is ready blinks slowly, one that turns is lit steadily
  const ready = (st) => st === "axis" && bus && !run && <animate attributeName="opacity" values="1;0.25;1" dur="2s" repeatCount="indefinite" />;
  const state = !on ? "" : !bus ? "NO BUS" : run ? "RUN" : sim ? sim.esm || "" : "DriveRdy";
  return (
    <g transform={`scale(${F.k})`} fontFamily={FONT} data-part="drive" data-run={run ? "1" : "0"}>
      <defs>
        {Object.entries(GRAD).map(([n, [dir, stops]]) => (
          <linearGradient key={n} id={uid + n} x1="0" y1="0" x2={dir === "v" ? 0 : 1} y2={dir === "h" ? 0 : dir === "v" ? 1 : 0.8}>
            {stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
          </linearGradient>
        ))}
      </defs>
      <Still F={F} uid={uid} />
      {F.lamps.map((l, i) => {
        const lit = l.on === "run" ? bus : colour[l.on] === GREEN, fill = lit ? (l.rect ? "#C8F23C" : "#4FCB4A") : l.rect ? "#8E948B" : "#5E7F60";
        return (
          <g key={i}>
            {l.rect ? <rect x={l.x - l.rect[0] / 2} y={l.y - l.rect[1] / 2} width={l.rect[0]} height={l.rect[1]} rx="0.4" fill={fill} stroke="#6F767B" strokeWidth="0.2" />
              : <circle cx={l.x} cy={l.y} r={l.r} fill={fill} stroke="#3B4A3D" strokeWidth="0.4" />}
            {lit && run && !l.rect && <circle cx={l.x} cy={l.y} r={l.r} fill="#B6FF9E"><animate attributeName="opacity" values="0;1;0" dur="0.35s" repeatCount="indefinite" /></circle>}
          </g>
        );
      })}
      {F.lcd && (
        <g fontFamily="ui-monospace,monospace" fontWeight="700">
          <rect x={F.lcd.x} y={F.lcd.y} width={F.lcd.w} height={F.lcd.h} fill={on ? "#CBE9F1" : "#9FB0AC"} stroke="#8D9398" strokeWidth="0.3" />
          {on && Array.from({ length: d.ch === 2 ? 2 : 1 }).map((_, i) => (
            <text key={i} x={F.lcd.x + 1.4} y={F.lcd.y + 4.4 + i * 4.6} fontSize="3.9" fill={state === "NO BUS" ? "#B3121B" : "#2A5C86"}>{`${"AB"[i]} ${state}`}</text>
          ))}
        </g>
      )}
      {(F.disp || []).map((m, i) => (
        <g key={i} fill={tone(m.st)} data-mark={m.t}>
          {m.ring && <circle cx={m.x} cy={m.y} r="2.6" fill="none" stroke={tone(m.st)} strokeWidth="0.4" />}
          <text x={m.x} y={m.y + (m.ring ? 1.05 : 2.2)} fontSize={m.ring ? (m.t.length > 1 ? 2.4 : 3) : 6.4} textAnchor="middle">{m.t}</text>
          {ready(m.st)}
        </g>
      ))}
      {(F.words || []).map((m, i) => (
        <text key={i} x={m.x} y={m.y} fontSize="3.1" fontWeight="600" fill={tone(m.st)} data-mark={m.t}>{m.t}{ready(m.st)}</text>
      ))}
    </g>
  );
});
