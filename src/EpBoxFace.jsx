/* A Beckhoff EtherCAT Box seen from the front, to scale: the housing with its
 * plates, pockets and mounting holes, every socket with its real pin face, the
 * LEDs, the label fields and the printed text. The drawing data comes from
 * model/epbox.js in mm; one scale turns it into pixels. */
import React, { memo } from "react";
import { epFace } from "./model/epbox.js";

// socket inserts
const INS = { black: "#121416", green: "#1C7046", red: "#B3312A", orange: "#D9822B", dark: "#24282C", grey: "#8E959C", yellow: "#E9B200", pale: "#CFD3D6" };
const LED = { g: "#A6F03C", y: "#FFC83D", r: "#FF4D3D" };

// housing: dark plastic, stainless steel, die-cast zinc, its lighter finish on
// the EtherCAT P measuring box, and the yellow of the safety boxes
const TONE = {
  dark: { body: "#2A2E32", edge: "#0F1113", plate: "#383D42", plateEdge: "#17191C", pocket: "#1A1D20", cell: "#31363B", line: "#17191C", txt: "#E8EBED", ledOff: "#454B47", ledEdge: "#0B0C0D", boss: "#4A5056" },
  steel: { body: "#C3C8CD", edge: "#6F767D", plate: "#D2D6DA", plateEdge: "#8E959C", pocket: "#A6ACB2", cell: "#CBD0D4", line: "#8E959C", txt: "#30353A", ledOff: "#8D949B", ledEdge: "#6F767D", boss: "#B9BEC3" },
  zinc: { body: "#A8A59E", edge: "#6C6A64", plate: "#B7B4AD", plateEdge: "#85827B", pocket: "#92908A", cell: "#B1AEA7", line: "#75726B", txt: "#26282A", ledOff: "#85877A", ledEdge: "#5F5E57", boss: "#CBC9C3" },
  silver: { body: "#C9CCCE", edge: "#84898E", plate: "#D8DADC", plateEdge: "#A2A7AB", pocket: "#B2B6B9", cell: "#D1D4D6", line: "#8E9398", txt: "#2A2E32", ledOff: "#9AA09C", ledEdge: "#74797D", boss: "#E6E8E9" },
  yellow: { body: "#E3A900", edge: "#8F6A00", plate: "#F4BA06", plateEdge: "#B98900", pocket: "#CF9A00", cell: "#EFB400", line: "#A87C00", txt: "#1B1A16", ledOff: "#8C8552", ledEdge: "#5F4B00", boss: "#F9CB3A" },
};

const hexPoints = (x, y, r) => Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 3) * i - Math.PI / 2;
  return `${(x + r * Math.cos(a)).toFixed(2)},${(y + r * Math.sin(a)).toFixed(2)}`;
}).join(" ");

function Socket({ s }) {
  return (
    <g>
      {s.drawnOnly && s.title ? <title>{s.title}</title> : null}
      {s.hex ? <polygon points={hexPoints(s.x, s.y, s.hex)} fill="#AEB4BA" stroke="#5F666D" strokeWidth="0.25" /> : null}
      <circle cx={s.x} cy={s.y} r={s.ro} fill="#C4C9CE" stroke="#5F666D" strokeWidth="0.25" />
      <circle cx={s.x} cy={s.y} r={s.ro - 0.42} fill="none" stroke="#868D94" strokeWidth="0.55" strokeDasharray="0.3 0.42" />
      <circle cx={s.x} cy={s.y} r={s.rr} fill="#DADEE2" stroke="#7D848B" strokeWidth="0.2" />
      {s.rg ? <circle cx={s.x} cy={s.y} r={s.rg} fill="#9AA1A8" /> : null}
      <circle cx={s.x} cy={s.y} r={s.ri} fill={INS[s.ins] || INS.black} />
      {s.key ? <rect x={s.x - 0.45} y={s.y - s.ri - 0.05} width="0.9" height="0.8" rx="0.15" fill={s.rg ? "#9AA1A8" : "#DADEE2"} /> : null}
      {s.pins.map(([dx, dy, r], i) => s.male
        ? <circle key={i} cx={s.x + dx} cy={s.y + dy} r={r} fill="#E3C567" stroke="#7E6626" strokeWidth="0.1" />
        : <circle key={i} cx={s.x + dx} cy={s.y + dy} r={r} fill="#040505" stroke={s.pinRing || "#A3AAB1"} strokeWidth={s.pinRing ? 0.35 : 0.14} />)}
    </g>
  );
}

// a shape that is not a socket; its colours may name one of the housing's
const Shape = ({ s, P }) => {
  const { el: El, title, fill, stroke, ...a } = s;
  return <El {...a} fill={P[fill] || fill} stroke={P[stroke] || stroke}>{title ? <title>{title}</title> : null}</El>;
};

// what never changes is drawn once per part, however often the canvas redraws
const Housing = memo(function Housing({ F, P }) {
  return (
    <>
      {F.stubs.map((st, i) => (
        <g key={`st${i}`}>
          <title>{st.title}</title>
          <rect x={st.side === "L" ? -st.len : F.w} y={st.y - st.d / 2} width={st.len} height={st.d} rx="0.6" fill="#B4BAC0" stroke="#5F666D" strokeWidth="0.25" />
          <rect x={st.side === "L" ? -st.len : F.w + st.len - 1.8} y={st.y - st.d / 2 - 0.5} width="1.8" height={st.d + 1} rx="0.5" fill={INS[st.cap] || INS.grey} />
        </g>
      ))}
      <path d={F.outline} fill={P.body} stroke={P.edge} strokeWidth="0.3" />
      {F.cells.map((c, i) => <rect key={`c${i}`} x={c.x} y={c.y} width={c.w} height={c.h} rx="0.8" fill={P.cell} stroke={P.plateEdge} strokeWidth="0.2" />)}
      {F.plates.map((p, i) => <path key={`p${i}`} d={p} fill={P.plate} stroke={P.plateEdge} strokeWidth="0.2" />)}
      {F.pockets.map((p, i) => <path key={`k${i}`} d={p} fill={P.pocket} />)}
      {F.shapes.map((s, i) => <Shape key={`g${i}`} s={s} P={P} />)}
      {F.lines.map((p, i) => <path key={`l${i}`} d={p} fill="none" stroke={P.line} strokeWidth="0.3" />)}
      {F.holes.map((h, i) => (
        <g key={`h${i}`}>
          {h.b ? <circle cx={h.x} cy={h.y} r={h.b} fill={P.boss} /> : null}
          <circle cx={h.x} cy={h.y} r={h.r} fill="#060707" />
        </g>
      ))}
      {F.fields.map((f, i) => <rect key={`f${i}`} x={f.x} y={f.y} width={f.w} height={f.h} rx="0.35" fill={f.c || "#EEF0F2"} />)}
      {[...F.bus, ...F.pwr, ...F.socks].map((s, i) => <Socket key={`s${i}`} s={s} />)}
      {F.over.map((s, i) => <Shape key={`o${i}`} s={s} P={P} />)}
      {F.multi.map((m, i) => <rect key={`m${i}`} x={m.box[0]} y={m.box[1]} width={m.box[2]} height={m.box[3]} fill="transparent"><title>{m.title}</title></rect>)}
    </>
  );
});
const Print = memo(function Print({ F, P }) {
  return F.texts.map((t, i) => (
    <text key={i} x={t.x} y={t.y} fontSize={t.s} fontWeight={t.w} textAnchor={t.a} fill={t.lcd ? "#171A12" : t.dark ? "#2A2E32" : P.txt}
      fontFamily={t.mono ? "ui-monospace, Consolas, monospace" : undefined} transform={t.rot ? `rotate(${t.rot} ${t.x} ${t.y})` : undefined}>{t.t}</text>
  ));
});

export function EpBoxFace({ d, sim, running = false }) {
  const F = epFace(d), P = TONE[F.tone] || TONE.dark;
  // an LED shows "live" (the box has power and bus), "run", or a channel; one
  // LED for a socket with two channels shows either
  const on = (src) => (src === "live" ? !!sim?.alive : src === "run" ? !!sim && running : typeof src === "number" ? !!sim?.ch?.[src] : Array.isArray(src) && src.some(on));
  return (
    <g transform={`scale(${F.k})`} fontFamily="Inter, system-ui, sans-serif">
      <Housing F={F} P={P} />
      {F.leds.map((l, i) => {
        const lit = on(l.src), c = LED[l.col] || LED.g;
        return (
          <g key={i}>
            {lit && <circle cx={l.x} cy={l.y} r={l.r * 2.3} fill={c} opacity="0.35" />}
            <circle cx={l.x} cy={l.y} r={l.r} fill={lit ? c : P.ledOff} stroke={P.ledEdge} strokeWidth="0.15" />
          </g>
        );
      })}
      <Print F={F} P={P} />
    </g>
  );
}
