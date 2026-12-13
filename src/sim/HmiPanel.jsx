/* The HMI (M5): tiles bound to PLC tags, run live while simulating.
 * Edit mode adds, relabels and removes tiles; doc.hmi saves them. */
import { useState } from "react";
import { HMI_KINDS, HMI_COLORS, HMI_MAX, writable, nextHmiId } from "../model/hmi.js";

const btn = { border: "1px solid #3A4048", background: "#2A2F36", color: "#E9ECEF", borderRadius: 5, padding: "3px 8px", fontSize: 11.5, cursor: "pointer" };

export default function HmiPanel({ hmi, setHmi, sim, onClose }) {
  const items = hmi?.items || [];
  const [edit, setEdit] = useState(!items.length);
  const [kind, setKind] = useState("button");
  const [tag, setTag] = useState("");
  const vals = sim.view?.tags || {};
  const names = (sim.tagNames || []).filter((n) => {
    const t = sim.tagInfo?.(n);
    if (!t) return true;
    if (writable(kind)) return t.dir === "mem" && t.type === "BOOL";
    if (kind === "lamp") return t.type === "BOOL";
    return /INT|REAL|WORD|TIME/.test(t.type);
  });
  const add = () => {
    if (!tag || items.length >= HMI_MAX) return;
    setHmi({ items: [...items, { id: nextHmiId(items), kind, tag, label: tag.replace(/^HMI_/, "").replace(/_/g, " "), ...(kind === "lamp" ? { color: "green" } : kind === "button" ? { color: /stop/i.test(tag) ? "red" : "green" } : {}) }] });
    setTag("");
  };
  const patch = (id, p) => setHmi({ items: items.map((i) => (i.id === id ? { ...i, ...p } : i)) });
  const del = (id) => { const rest = items.filter((i) => i.id !== id); setHmi(rest.length ? { items: rest } : null); };

  return (
    <div data-testid="hmi" style={{ width: 330, background: "#1E2329", color: "#E9ECEF", border: "6px solid #3A4048", borderRadius: 10, boxShadow: "0 6px 20px rgba(0,0,0,.25)", fontSize: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 8px", borderBottom: "1px solid #3A4048" }}>
        <b style={{ letterSpacing: 1 }}>HMI</b>
        <span style={{ color: "#8A939C" }}>{sim.plcRun ? "online" : "PLC stopped"}</span>
        <span style={{ flex: 1 }} />
        <button style={{ ...btn, ...(edit ? { background: "#4A5563" } : null) }} onClick={() => setEdit(!edit)}>{edit ? "Done" : "Edit"}</button>
        <button style={btn} onClick={onClose}>&#10005;</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, padding: 10 }}>
        {items.map((i) => {
          const v = vals[i.tag], on = v === true;
          const col = HMI_COLORS[i.color] || HMI_COLORS.green;
          return (
            <div key={i.id} style={{ background: "#2A2F36", borderRadius: 7, padding: 6, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, minHeight: 74 }}>
              {i.kind === "lamp" && <div style={{ width: 30, height: 30, borderRadius: "50%", background: on ? col : "#3A4048", boxShadow: on ? `0 0 12px ${col}` : "inset 0 2px 4px rgba(0,0,0,.5)" }} />}
              {i.kind === "value" && <div style={{ fontFamily: "ui-monospace, Consolas, monospace", fontSize: 20, color: "#7CF0A8", background: "#0F1317", borderRadius: 4, padding: "2px 6px", minWidth: 70, textAlign: "right" }}>{v === undefined ? "—" : typeof v === "number" ? (Number.isInteger(v) ? v : v.toFixed(2)) : String(v)}{i.unit ? <span style={{ fontSize: 11, color: "#8A939C" }}> {i.unit}</span> : null}</div>}
              {i.kind === "button" && (
                <button data-hmi={i.id} disabled={edit} style={{ width: 56, height: 32, borderRadius: 6, border: "none", background: col, color: "#fff", fontWeight: 800, cursor: edit ? "default" : "pointer", boxShadow: v ? "inset 0 3px 6px rgba(0,0,0,.45)" : "0 3px 0 rgba(0,0,0,.4)", transform: v ? "translateY(2px)" : "none" }}
                  onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* no live pointer */ } sim.writeTag(i.tag, true); }}
                  onPointerUp={() => sim.writeTag(i.tag, false)} onPointerCancel={() => sim.writeTag(i.tag, false)}>{"\u25CF"}</button>
              )}
              {i.kind === "switch" && (
                <button data-hmi={i.id} disabled={edit} onClick={() => sim.writeTag(i.tag, !on)}
                  style={{ width: 56, height: 28, borderRadius: 14, border: "none", background: on ? "#1F9D4D" : "#4A5563", position: "relative", cursor: edit ? "default" : "pointer" }}>
                  <span style={{ position: "absolute", top: 3, left: on ? 31 : 3, width: 22, height: 22, borderRadius: "50%", background: "#fff", transition: "left .12s" }} />
                </button>
              )}
              {edit ? (
                <>
                  <input value={i.label} onChange={(e) => patch(i.id, { label: e.target.value.slice(0, 24) })} style={{ width: "100%", fontSize: 11, background: "#1E2329", color: "#E9ECEF", border: "1px solid #3A4048", borderRadius: 3 }} />
                  <div style={{ display: "flex", gap: 3 }}>
                    {(i.kind === "lamp" || i.kind === "button") && Object.entries(HMI_COLORS).map(([k, c]) => <span key={k} onClick={() => patch(i.id, { color: k })} title={k} style={{ width: 12, height: 12, borderRadius: 3, background: c, cursor: "pointer", outline: i.color === k ? "2px solid #fff" : "none" }} />)}
                    {i.kind === "value" && <input value={i.unit || ""} placeholder="unit" onChange={(e) => patch(i.id, { unit: e.target.value.slice(0, 8) || undefined })} style={{ width: 44, fontSize: 11, background: "#1E2329", color: "#E9ECEF", border: "1px solid #3A4048", borderRadius: 3 }} />}
                    <span onClick={() => del(i.id)} title="Remove" style={{ cursor: "pointer", color: "#FF8A8A", marginLeft: 4 }}>{"\u2715"}</span>
                  </div>
                </>
              ) : <div style={{ fontSize: 11, color: "#C9CED3", textAlign: "center" }}>{i.label}</div>}
              {edit && <div style={{ fontSize: 10, color: "#8A939C" }}>{i.tag}</div>}
            </div>
          );
        })}
      </div>
      {edit && (
        <div style={{ padding: "0 10px 10px" }}>
          <div style={{ display: "flex", gap: 5 }}>
            <select value={kind} onChange={(e) => { setKind(e.target.value); setTag(""); }} style={{ ...btn, padding: "3px 4px" }}>
              {Object.entries(HMI_KINDS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <select value={tag} onChange={(e) => setTag(e.target.value)} style={{ ...btn, padding: "3px 4px", flex: 1, minWidth: 0 }}>
              <option value="">{names.length ? "Tag…" : "No matching tag"}</option>
              {names.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <button style={{ ...btn, opacity: tag ? 1 : 0.5 }} disabled={!tag} onClick={add}>Add</button>
          </div>
          <div style={{ color: "#8A939C", marginTop: 6, lineHeight: 1.4 }}>
            Buttons and switches write a memory BOOL declared in the program (e.g. <code>HMI_Start : BOOL;</code>); I/O tags are written by the field and the program. Lamps show any BOOL, numbers any INT / REAL.
          </div>
        </div>
      )}
    </div>
  );
}
