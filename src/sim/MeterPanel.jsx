/* Multimeter panel, floating over the canvas while Simulate is on.
 * Probes clip onto connection points: click a point for the red (V) lead,
 * the next for the black (COM) lead. In mA mode, click the terminal where
 * a wire lands to break the meter into that wire. */

import { METER_MODES, proveDead } from "./meter.js";

const C = { ink: "#1C2126", muted: "#69727C", line: "#D9DDE1", panel: "#FFFFFF", brand: "#D71920", ok: "#1F7A4D", warn: "#9A6A00", lcd: "#C9D4B8" };
const btn = { border: `1px solid ${C.line}`, background: C.panel, color: C.ink, padding: "3px 8px", borderRadius: 6, fontSize: 11.5, cursor: "pointer", fontWeight: 500 };
const on = { background: C.ink, color: "#fff", border: `1px solid ${C.ink}` };

export default function MeterPanel({ meter, setMeter, reading, label, onClose }) {
  const set = (p) => setMeter({ ...meter, ...p });
  const pd = proveDead(meter.log);
  const r = meter.blown ? { text: "FUSE", unit: "" } : reading || { text: "—", unit: "" };
  const canLog = meter.mode === "vdc" && reading && reading.value !== null && !meter.blown;
  return (
    <div style={{ width: 300, background: C.panel, border: `1px solid ${C.line}`, borderRadius: 10, boxShadow: "0 6px 24px rgba(0,0,0,.14)", padding: 10, fontSize: 12, color: C.ink }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 8 }}>
        <b style={{ fontSize: 12.5 }}>Multimeter</b>
        <span style={{ flex: 1 }} />
        <button style={btn} onClick={onClose}>Close</button>
      </div>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 8 }}>
        {Object.entries(METER_MODES).map(([k, l]) => (
          <button key={k} style={{ ...btn, ...(meter.mode === k ? on : null) }} onClick={() => set({ mode: k, wire: k === "ma" ? meter.wire : null })}>{l}</button>
        ))}
      </div>
      <div style={{ background: C.lcd, borderRadius: 6, padding: "8px 10px", fontFamily: "ui-monospace,Menlo,Consolas,monospace", display: "flex", alignItems: "baseline", gap: 8 }}>
        <span style={{ fontSize: 30, fontWeight: 700, letterSpacing: 1 }}>{r.text}</span>
        <span style={{ fontSize: 13 }}>{r.unit}</span>
        {reading?.beep && !meter.blown && <span style={{ marginLeft: "auto", fontSize: 11, fontWeight: 700 }}>♪ beep</span>}
      </div>
      {reading?.warn && !meter.blown && <div style={{ color: C.brand, marginTop: 6 }}>{reading.warn}</div>}
      {reading?.float && !meter.blown && <div style={{ color: C.warn, marginTop: 6 }}>A probe is on a floating net: this is drift, not a real voltage.</div>}
      {meter.blown && (
        <div style={{ color: C.brand, marginTop: 6 }}>
          The meter fuse blew: in mA mode the meter is a near short, so probing across a supply puts it straight across the source. Current is measured in series.
          <div><button style={{ ...btn, marginTop: 6 }} onClick={() => set({ blown: false, red: null, black: null })}>Replace the fuse</button></div>
        </div>
      )}
      <div style={{ marginTop: 8, lineHeight: 1.6 }}>
        {meter.mode === "ma" ? (
          <div><span style={{ color: C.muted }}>In series with:</span> {meter.wire ? label.wire(meter.wire) : "click the terminal where the wire lands"}</div>
        ) : (
          <>
            <div><span style={{ color: C.brand, fontWeight: 700 }}>● V</span> {meter.red ? label.pt(meter.red) : <i style={{ color: C.muted }}>{meter.next === "red" ? "click a point" : "—"}</i>}</div>
            <div><span style={{ fontWeight: 700 }}>● COM</span> {meter.black ? label.pt(meter.black) : <i style={{ color: C.muted }}>{meter.next === "black" ? "click a point" : "—"}</i>}</div>
          </>
        )}
        <button style={{ ...btn, marginTop: 4 }} onClick={() => set({ red: null, black: null, wire: null, next: "red" })}>Lift the probes</button>
      </div>
      <div style={{ borderTop: `1px solid ${C.line}`, marginTop: 8, paddingTop: 8 }}>
        <div style={{ fontSize: 10.5, fontWeight: 700, color: C.muted, letterSpacing: 0.4, marginBottom: 4 }}>PROVE DEAD (live, dead, live, in V DC)</div>
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          <button style={{ ...btn, opacity: canLog ? 1 : 0.5 }} disabled={!canLog} onClick={() => set({ log: [...meter.log, { tag: "known", value: reading.value, float: !!reading.float }] })}>Log: known live source</button>
          <button style={{ ...btn, opacity: canLog ? 1 : 0.5 }} disabled={!canLog} onClick={() => set({ log: [...meter.log, { tag: "test", value: reading.value, float: !!reading.float }] })}>Log: circuit under test</button>
          {!!meter.log.length && <button style={btn} onClick={() => set({ log: [] })}>Restart</button>}
        </div>
        <div style={{ marginTop: 6, color: pd.ok ? C.ok : C.muted }}>{pd.ok ? "✓ " : `Step ${pd.step}: `}{pd.msg}</div>
        {!!meter.log.length && (
          <div style={{ marginTop: 4, color: C.muted, fontFamily: "ui-monospace,Menlo,Consolas,monospace", fontSize: 11 }}>
            {meter.log.map((s, i) => `${s.tag === "known" ? "known" : "test"} ${s.value.toFixed(1)} V${s.float ? " (float)" : ""}`).join(" → ")}
          </div>
        )}
      </div>
    </div>
  );
}
