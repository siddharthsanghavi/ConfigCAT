/* Machine animation (M5): a conveyor the program can move. The belt runs on
 * the motor output, parts block the photo-eyes as they pass (the eyes'
 * inputs follow), and a pusher valve kicks parts off at the end. */
import { useEffect, useRef, useState } from "react";
import { EYE_X, PART_W, KICK_ZONE, MOTOR_KINDS, EYE_KINDS, PUSHER_KINDS, driving, stepBelt, canFeed } from "../model/machine.js";

const btn = { border: "1px solid #C9CED3", background: "#fff", borderRadius: 5, padding: "3px 8px", fontSize: 11.5, cursor: "pointer" };
const W = 480, BX = 30, BW = 420, BY = 112;

export default function MachinePanel({ machine, setMachine, sim, devices, onClose }) {
  const m = machine || { motor: null, eyes: [null, null], pusher: null, feed: false };
  const [setup, setSetup] = useState(!machine);
  const [parts, setParts] = useState([]);
  const [count, setCount] = useState({ kicked: 0, fell: 0 });
  const [beltPos, setBeltPos] = useState(0);
  const [rod, setRod] = useState(0);
  const st = useRef({ parts: [], blocked: [false, false], seq: 1, feedT: 0, rod: 0, belt: 0 });
  const live = useRef({});
  const kindOf = (uid) => devices.find((d) => d.uid === uid)?.kind;
  live.current = {
    running: !!m.motor && driving(sim.view?.dev?.[m.motor], kindOf(m.motor)) && !!sim.power,
    kick: !!m.pusher && driving(sim.view?.dev?.[m.pusher], "valve") && !!sim.power,
    feed: m.feed, eyes: m.eyes, setAct: sim.setAct,
  };

  useEffect(() => {
    let raf, last = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const L = live.current, S = st.current;
      S.rod = Math.max(0, Math.min(1, S.rod + (L.kick ? 1 : -1) * dt * 6));
      const r = stepBelt(S.parts, dt, { running: L.running, kick: S.rod > 0.8 });
      S.parts = r.parts;
      if (L.running) S.belt = (S.belt + dt * 40) % 20;
      if (L.feed && L.running) { S.feedT += dt; if (S.feedT > 2.5 && canFeed(S.parts)) { S.parts = [...S.parts, { id: S.seq++, x: 0 }]; S.feedT = 0; } }
      r.blocked.forEach((b, i) => { if (b !== S.blocked[i] && L.eyes[i]) L.setAct?.(L.eyes[i], b); });
      S.blocked = r.blocked;
      if (r.kicked || r.fell) setCount((c) => ({ kicked: c.kicked + r.kicked, fell: c.fell + r.fell }));
      setParts(S.parts); setRod(S.rod); setBeltPos(S.belt);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); live.current.eyes.forEach((e) => e && live.current.setAct?.(e, false)); };
  }, []);

  const pick = (list, val, onChange, label) => (
    <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 11.5 }}>
      <span style={{ width: 80, color: "#69727C" }}>{label}</span>
      <select value={val || ""} onChange={(e) => onChange(e.target.value || null)} style={{ ...btn, flex: 1 }}>
        <option value="">none</option>
        {list.map((d) => <option key={d.uid} value={d.uid}>{d.label}</option>)}
      </select>
    </label>
  );
  const of = (kinds) => devices.filter((d) => kinds.includes(d.kind));
  const set = (p) => setMachine({ ...m, ...p });
  const bx = (x) => BX + x * BW;
  const running = live.current.running;

  return (
    <div data-testid="machine" style={{ width: W + 20, background: "#fff", border: "1px solid #C9CED3", borderRadius: 10, boxShadow: "0 6px 20px rgba(0,0,0,.18)", fontSize: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", borderBottom: "1px solid #E3E6E9" }}>
        <b>Machine</b>
        <span style={{ color: "#69727C" }}>conveyor · {count.kicked} kicked off · {count.fell} missed</span>
        <span style={{ flex: 1 }} />
        <button style={btn} onClick={() => { st.current.parts = [...st.current.parts, { id: st.current.seq++, x: 0 }]; }} disabled={!canFeed(parts)}>+ Part</button>
        <button style={{ ...btn, ...(m.feed ? { background: "#1C2126", color: "#fff" } : null) }} onClick={() => set({ feed: !m.feed })}>Auto feed</button>
        <button style={btn} onClick={() => setSetup(!setup)}>{setup ? "Done" : "Set up"}</button>
        <button style={btn} onClick={onClose}>&#10005;</button>
      </div>
      {setup && (
        <div style={{ display: "grid", gap: 5, padding: "8px 10px", borderBottom: "1px solid #E3E6E9" }}>
          {pick(of(MOTOR_KINDS), m.motor, (v) => set({ motor: v }), "Belt motor")}
          {pick(of(EYE_KINDS), m.eyes[0], (v) => set({ eyes: [v, m.eyes[1]] }), "Infeed eye")}
          {pick(of(EYE_KINDS), m.eyes[1], (v) => set({ eyes: [m.eyes[0], v] }), "End eye")}
          {pick(of(PUSHER_KINDS), m.pusher, (v) => set({ pusher: v }), "Pusher valve")}
          <div style={{ color: "#69727C" }}>The eyes' inputs follow the parts while this panel is open. A contactor drives the belt when its coil is on, a drive when it runs.</div>
        </div>
      )}
      <svg width={W} height={236} viewBox={`0 0 ${W} 236`} style={{ display: "block", margin: "0 10px" }}>
        {/* frame and belt */}
        <rect x={BX - 14} y={BY - 2} width={BW + 28} height={30} rx={15} fill="#3A4048" />
        <rect x={BX - 10} y={BY + 2} width={BW + 20} height={22} rx={11} fill="#22272D" />
        <g stroke="#4A5563" strokeWidth={2}>
          {Array.from({ length: 23 }, (_, i) => <line key={i} x1={BX + i * 20 - 20 + beltPos} y1={BY + 3} x2={BX + i * 20 - 26 + beltPos} y2={BY + 23} />)}
        </g>
        <rect x={0} y={BY - 4} width={BX - 10} height={34} fill="#fff" />
        <rect x={BX + BW + 10} y={BY - 4} width={W - BX - BW - 10} height={34} fill="#fff" />
        <circle cx={BX - 1} cy={BY + 13} r={12} fill="#69727C" stroke="#3A4048" strokeWidth={3} />
        <circle cx={BX + BW + 1} cy={BY + 13} r={12} fill={running ? "#1F9D4D" : "#69727C"} stroke="#3A4048" strokeWidth={3} />
        <text x={BX + BW - 30} y={BY + 46} textAnchor="end" fontSize={10} fill={running ? "#1F7A4D" : "#69727C"}>{running ? "MOTOR ON" : "motor off"}</text>
        {/* photo-eyes */}
        {EYE_X.map((ex, i) => {
          const on = parts.some((p) => Math.abs(p.x - ex) < PART_W / 2);
          return (
            <g key={i}>
              <rect x={bx(ex) - 6} y={BY - 78} width={12} height={20} rx={2} fill="#F2C21E" stroke="#9A6A00" />
              <line x1={bx(ex)} y1={BY - 58} x2={bx(ex)} y2={BY - 2} stroke={on ? "#D71920" : "#F2A51E"} strokeWidth={on ? 3 : 1.5} strokeDasharray={on ? "0" : "4 3"} />
              <text x={bx(ex)} y={BY - 84} textAnchor="middle" fontSize={10} fill="#69727C">{m.eyes[i] || (i ? "end eye" : "infeed eye")}{on ? " · blocked" : ""}</text>
            </g>
          );
        })}
        {/* parts */}
        {parts.map((p) => <rect key={p.id} x={bx(p.x) - (PART_W * BW) / 2} y={BY - 26} width={PART_W * BW} height={26} rx={3} fill="#C98A3A" stroke="#8A5A1E" />)}
        {/* pusher: cylinder behind the belt, rod pushes across it */}
        <g transform={`translate(${bx((KICK_ZONE[0] + KICK_ZONE[1]) / 2)}, ${BY + 66})`}>
          <rect x={-14} y={0} width={28} height={50} rx={4} fill="#9AA3AC" stroke="#69727C" />
          <rect x={-3} y={-rod * 52} width={6} height={rod * 52 + 4} fill="#C9CED3" stroke="#69727C" />
          <rect x={-18} y={-rod * 52 - 6} width={36} height={8} rx={2} fill="#69727C" />
          <text x={22} y={30} fontSize={10} fill="#69727C">{m.pusher || "pusher"}{rod > 0.05 ? " · out" : ""}</text>
        </g>
      </svg>
    </div>
  );
}
