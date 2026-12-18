/* Panel view: the station's rails laid out to scale (mm) on the mounting
 * plate of a real Rittal or SCE enclosure, with wiring ducts above and below
 * each rail, a vertical duct on the left, field wires dropping into the
 * ducts and one cable gland per field device along the bottom. Sizes come
 * from src/model/enclosures.js (read on the makers' pages). */

import React, { useMemo, useRef, useState } from "react";
import { ENCLOSURES, enclosureById, panelLayout, smallestFit, P } from "./model/enclosures.js";
import { DOOR_KINDS, PLATE_KINDS, GLAND_SIZES } from "./model/panels.js";
import { partOf } from "./model/switchgear.js";
import { RITTAL_ACC } from "./model/accessories.js";
export { DOOR_KINDS };

const BRANDS = [["Rittal", ["AX", "AX stainless", "AX plastic", "KX", "VX25"]], ["SCE", ["N", "EL"]]];
const SERIES = { AX: "AX compact, sheet steel", "AX stainless": "AX compact, stainless steel", "AX plastic": "AX plastic", KX: "KX terminal box", VX25: "VX25 floor-standing", N: "NEMA 1 (N)", EL: "NEMA 4/12/4X (EL)" };
const mm = (v) => `${Math.round(v)} mm`;
const inch = (v) => `${(+v).toFixed(v % 1 ? 2 : 0)}″`;

/* Operators that go through the door: 22 mm push-buttons, selectors and
 * pilot lamps, e-stops, and the main disconnect handle. Sizes are the
 * usual front-plate footprints, drawn schematically. */
const doorSize = (d) => d.kind === "estop" ? 60 : d.kind === "disconnect" ? 76 : 30;

export default function PanelView({ rails, wires, free = [], pos, byId, fnColor, panel = {}, enclId, setEncl, setPanel, onClose, C, S, download, inline = false, zoom = 1,
  railNos, pid, panels = [], doorOf = null, setOpDoor = null, otherPanelOf = () => null, plateOf = null, setDevPlate = null }) {
  const svgRef = useRef(null);
  // cabinet devices on this panel's plate; drawn at a schematic size (the
  // catalog has no mm outlines for them), in a band under the last duct
  const cab = free.map((f) => ({ f, d: partOf(byId[f.catId], f) })).filter((x) => x.d && PLATE_KINDS.has(x.d.kind));
  const onPlate = plateOf ? cab.filter((x) => plateOf[x.f.uid] === pid) : [];
  const devSize = (d) => ({ w: Math.max(18, Math.round((d.fw || 60) * 0.5)), h: Math.max(30, Math.round((d.fh || 80) * 0.5)) });
  const bandExtra = onPlate.length ? Math.max(...onPlate.map((x) => devSize(x.d).h)) + 2 * P.GAP : 0;
  const auto = useMemo(() => smallestFit(rails, byId, "Rittal", false, bandExtra) || smallestFit(rails, byId, null, false, bandExtra) || ENCLOSURES[0], [rails, byId, bandExtra]);
  const e = enclosureById[enclId] || auto;
  const L = useMemo(() => panelLayout(rails, byId, e, bandExtra), [rails, byId, e, bandExtra]);

  // plate geometry in enclosure mm
  const px = (e.W - L.u.W) / 2, py = (e.H - L.u.H) / 2;
  const railX = px + P.DUCT_W + P.GAP;
  const bandH = P.GAP + P.TERM_H + P.GAP + P.DUCT_H;
  const ductY = (k) => py + k * bandH;                // duct above rail k (k = rails.length: the bottom duct)
  const termY = (ri) => ductY(ri) + P.DUCT_H + P.GAP;

  // devices along each rail, in mm
  const placed = useMemo(() => rails.map((r) => {
    let x = railX + P.END;
    return r.items.map((it) => { const d = byId[it.catId]; const o = { uid: it.uid, d, x, w: d?.w || 0 }; x += o.w; return o; });
  }), [rails, byId, railX]);
  const at = {};
  placed.forEach((row, ri) => row.forEach((o) => { at[o.uid] = { ...o, ri }; }));

  // operators in the drawing that can go on the door; on by default
  const ops = free.map((f) => ({ f, d: byId[f.catId] })).filter((x) => x.d && DOOR_KINDS.has(x.d.kind));
  const off = new Set(panel.off || []);
  const onDoor = ops.filter((x) => (doorOf ? doorOf[x.f.uid] === pid : !off.has(x.f.uid)));
  const doorUids = new Set([...onDoor.map((x) => x.f.uid), ...onPlate.map((x) => x.f.uid)]);
  const [dragPos, setDragPos] = useState(null); // { uid, x, y } while dragging
  const doorPos = (x, k) => {
    if (dragPos?.uid === x.f.uid) return dragPos;
    const p = panel.door?.[x.f.uid];
    if (p) return p;
    const cols = Math.max(1, Math.floor((e.W - 80) / 80));
    return { x: 60 + (k % cols) * 80, y: 80 + Math.floor(k / cols) * 100 };
  };
  const setOnDoor = (uid, on) => setPanel((p) => {
    const o = new Set(p.off || []); on ? o.delete(uid) : o.add(uid);
    return { ...p, off: [...o] };
  });
  const nameOf = (id) => panels.find((q) => q.id === id)?.name;
  const bandY = py + P.DUCT_H + rails.length * (P.GAP + P.TERM_H + P.GAP + P.DUCT_H) + P.GAP;
  const platePos = (x, k) => {
    if (dragPos?.uid === x.f.uid) return dragPos;
    const p = panel.plate?.[x.f.uid];
    if (p) return p;
    let cx = px + P.DUCT_W + P.GAP;
    for (let i = 0; i < k; i++) cx += devSize(onPlate[i].d).w + P.GAP;
    return { x: cx, y: bandY };
  };

  // field wires: a drop from the clamp into the duct under its rail;
  // field devices: one gland each, along the bottom
  const drops = [], fieldDev = new Map();
  wires.forEach((w) => {
    const ends = [w.a, w.b];
    const railEnds = ends.filter((e2) => at[e2.uid]);
    railEnds.forEach((e2) => {
      const o = at[e2.uid], n = o.d ? (pos[e2.uid]?.geom.pts.length || 1) : 1;
      drops.push({ id: w.id + e2.uid, x: o.x + o.w * ((e2.pt % 4) + 1) / 5, y0: termY(o.ri) + P.TERM_H * (0.25 + 0.5 * Math.floor(e2.pt / 4) / Math.max(1, Math.ceil(n / 4))), ri: o.ri });
    });
    // a cable from a device on this plate to a field device (or another panel) leaves through a gland too
    const mine = new Set(onPlate.map((x) => x.f.uid));
    if (!railEnds.length && ends.some((e2) => mine.has(e2.uid))) {
      const f = ends.find((e2) => !mine.has(e2.uid));
      const other = f && otherPanelOf(f.uid);
      if (other) fieldDev.set("panel:" + other, { id: `→ ${other}` });
      else if (f && pos[f.uid] && !(doorOf && doorOf[f.uid]) && !(plateOf && plateOf[f.uid])) fieldDev.set(f.uid, pos[f.uid].d);
    }
    if (railEnds.length === 1) {
      const f = ends.find((e2) => !at[e2.uid]);
      const other = f && otherPanelOf(f.uid);
      if (other) fieldDev.set("panel:" + other, { id: `→ ${other}` });
      else if (f && pos[f.uid] && !doorUids.has(f.uid) && !(doorOf && doorOf[f.uid]) && !(plateOf && plateOf[f.uid])) fieldDev.set(f.uid, pos[f.uid].d);
    }
  });
  const glands = [...fieldDev.entries()].map(([uid, d], k, arr) => ({ uid, d, x: px + P.DUCT_W + (L.u.W - P.DUCT_W) * (k + 1) / (arr.length + 1) }));

  const VW = 860, VH = 640, M = 70, GAPF = 70;
  const s = Math.min((VW - 2 * M - GAPF) / (2 * e.W), (VH - 2 * M) / e.H) * zoom;
  const T = (v) => v * s;
  const W = 2 * T(e.W) + GAPF + 2 * M, H = T(e.H) + 2 * M + 40;
  const DX = T(e.W) + GAPF; // the door face is drawn to the right of the plate

  // drag an operator on the door (positions in door mm, from the hinge side)
  const toMm = (ev, plate = false) => {
    const r = svgRef.current.getBoundingClientRect();
    return { x: (ev.clientX - r.left - M - (plate ? 0 : DX)) / s, y: (ev.clientY - r.top - M) / s };
  };
  const dragRef = useRef(null);
  const onMove = (ev) => {
    const g = dragRef.current; if (!g) return;
    const m = toMm(ev, g.plate);
    if (g.plate) {
      setDragPos({ uid: g.uid, x: Math.max(px, Math.min(px + L.u.W - g.w, m.x - g.dx)), y: Math.max(py, Math.min(py + L.u.H - g.h, m.y - g.dy)) });
      return;
    }
    const half = g.size / 2;
    setDragPos({ uid: g.uid, x: Math.max(half + 10, Math.min(e.W - half - 10, m.x - g.dx)), y: Math.max(half + 10, Math.min(e.H - half - 10, m.y - g.dy)) });
  };
  const onUp = () => {
    const g = dragRef.current; dragRef.current = null;
    if (g && dragPos) {
      const at = { x: Math.round(dragPos.x), y: Math.round(dragPos.y) };
      if (g.plate) { if (setDevPlate) setDevPlate(g.uid, pid, at); }
      else if (setOpDoor) setOpDoor(g.uid, pid, at);
      else setPanel((p) => ({ ...p, door: { ...(p.door || {}), [g.uid]: at } }));
    }
    setDragPos(null);
  };

  const pick = (id) => setEncl(id);
  const exportSvg = () => {
    const xml = new XMLSerializer().serializeToString(svgRef.current);
    download(`panel-${e.id.replace(/\s+/g, "")}.svg`, xml, "image/svg+xml");
  };

  return (
    <div style={inline ? { padding: "10px 16px 16px" } : S.modalWrap} onClick={inline ? undefined : onClose}>
      <div style={inline ? { background: "#fff", borderRadius: 10, padding: 16, border: `1px solid ${C.line}` } : { ...S.modal, maxWidth: "96vw", width: 1180 }}
        onClick={(ev) => ev.stopPropagation()} data-testid="panel-view">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <span style={{ ...S.inspId, fontSize: 16 }}>{nameOf(pid) ? `${nameOf(pid)} · ` : "Panel · "}{e.brand} {e.id}</span>
          <div style={{ display: "flex", gap: 8 }}>
            <button style={S.btnGhost} onClick={exportSvg}>Export SVG</button>
            {!inline && <button style={S.btnGhost} onClick={onClose}>✕ Close</button>}
          </div>
        </div>
        <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flexWrap: inline ? "wrap" : "nowrap" }}>
          <div className="scroll" style={{ overflow: "auto", maxHeight: inline ? "none" : "78vh", flex: "1 1 auto", minWidth: inline ? Math.min(W, 520) : 0 }}>
            <svg ref={svgRef} width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ background: "#F6F7F8", borderRadius: 8 }}
              xmlns="http://www.w3.org/2000/svg" fontFamily="system-ui, sans-serif"
              onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp}>
              <g transform={`translate(${M},${M})`}>
                {/* enclosure body and mounting plate */}
                <rect x={-6} y={-6} width={T(e.W) + 12} height={T(e.H) + 12} rx="6" fill="#8D959D" />
                <rect x={0} y={0} width={T(e.W)} height={T(e.H)} rx="3" fill={e.mat === "Stainless steel" ? "#C9CDD1" : "#B9BFC5"} />
                <rect x={T(px)} y={T(py)} width={T(L.u.W)} height={T(L.u.H)} fill={e.plate ? "#E9ECEE" : "#D3D7DB"} stroke="#9AA2AA" strokeWidth="0.8"
                  strokeDasharray={e.plate ? "" : "5 4"} />
                {/* vertical duct */}
                <Duct x={T(px)} y={T(py)} w={T(P.DUCT_W)} h={T(L.u.H)} vertical />
                {/* horizontal ducts and rails */}
                {Array.from({ length: rails.length + 1 }).map((_, k) => (
                  <Duct key={"d" + k} x={T(px + P.DUCT_W)} y={T(ductY(k))} w={T(L.u.W - P.DUCT_W)} h={T(P.DUCT_H)} />
                ))}
                {rails.map((r, ri) => {
                  const y = termY(ri), over = L.lens[ri] > L.railLen;
                  return (
                    <g key={"r" + ri}>
                      <rect x={T(railX)} y={T(y + P.TERM_H / 2 - 17.5)} width={T(L.railLen)} height={T(35)} fill="#A7ADB3" stroke="#878D93" strokeWidth="0.6" />
                      {placed[ri].map((o) => {
                        const out = o.x + o.w > railX + L.railLen;
                        return (
                          <g key={o.uid}>
                            <rect x={T(o.x)} y={T(y)} width={Math.max(T(o.w) - 0.6, 0.8)} height={T(P.TERM_H)} rx="1"
                              fill={o.d?.coupler ? "#DADDE0" : "#F4F5F6"} stroke={out ? "#D71920" : "#7E868E"} strokeWidth={out ? 1.4 : 0.5} />
                            <rect x={T(o.x)} y={T(y)} width={Math.max(T(o.w) - 0.6, 0.8)} height={T(9)} fill={fnColor(o.d)} />
                            {T(o.w) >= 9 && (
                              <text x={T(o.x + o.w / 2)} y={T(y + P.TERM_H - 6)} fontSize={Math.min(7, T(o.w) * 0.55)} textAnchor="middle" fill="#30363C"
                                transform={`rotate(-90 ${T(o.x + o.w / 2)} ${T(y + P.TERM_H - 6)})`}>{o.d?.id}</text>
                            )}
                          </g>
                        );
                      })}
                      <text x={T(Math.min(railX + L.lens[ri], px + L.u.W - 90)) + 6} y={T(y + 12)} fontSize="8" fontWeight="700" fill={over ? "#D71920" : "#59616A"}>
                        RAIL {railNos ? railNos[ri] : ri + 1} · {Math.round(L.lens[ri])} / {Math.round(L.railLen)} mm{over ? " · TOO LONG" : ""}
                      </text>
                    </g>
                  );
                })}
                {/* field wires dropping into the duct below their rail */}
                {drops.map((d) => (
                  <path key={d.id} d={`M ${T(d.x)} ${T(d.y0)} L ${T(d.x)} ${T(ductY(d.ri + 1) + 8)}`} stroke="#2C4FA3" strokeWidth="1.1" fill="none" opacity="0.85" />
                ))}
                {/* glands and the cables to them */}
                {glands.map((g, gk) => (
                  <g key={g.uid}>
                    <path d={`M ${T(g.x)} ${T(ductY(rails.length) + P.DUCT_H - 6)} L ${T(g.x)} ${T(e.H) + 14}`} stroke="#3B4148" strokeWidth="2" fill="none" />
                    <rect x={T(g.x) - 7} y={T(e.H) - 1} width="14" height="9" rx="2" fill="#4A5158" />
                    <text x={T(g.x)} y={T(e.H) + 24 + (gk % 2) * 11} fontSize="7.5" textAnchor="middle" fill="#4A5158">{g.d?.id?.slice(0, 14)} · {panel.glands?.[g.uid] || "M20"}</text>
                  </g>
                ))}
                {/* cabinet devices on the plate (schematic size), drag to place */}
                {onPlate.map((x, k) => {
                  const p = platePos(x, k), z = devSize(x.d);
                  return (
                    <g key={x.f.uid} transform={`translate(${T(p.x)},${T(p.y)})`} style={{ cursor: "grab" }} data-testid={`plate-${x.f.uid}`}
                      onPointerDown={(ev) => { ev.stopPropagation(); const m = toMm(ev, true); dragRef.current = { uid: x.f.uid, plate: true, dx: m.x - p.x, dy: m.y - p.y, w: z.w, h: z.h }; }}>
                      <rect width={T(z.w)} height={T(z.h)} rx="2" fill="#F4F5F6" stroke="#59616A" strokeWidth="0.8" strokeDasharray="3 2" />
                      <rect width={T(z.w)} height={T(6)} fill={fnColor(x.d)} />
                      <text x={T(z.w) / 2} y={T(z.h) / 2 + 3} fontSize={Math.min(7.5, T(z.w) / 6)} textAnchor="middle" fill="#30363C">{x.d.id.replace(/^[A-Z]+-/, "").slice(0, 12)}</text>
                    </g>
                  );
                })}
                {/* dimensions */}
                <text x={T(e.W) / 2} y={-14} fontSize="10" textAnchor="middle" fill="#30363C">
                  {mm(e.W)}{e.inch ? ` (${inch(e.inch.w)})` : ""}
                </text>
                <text x={-16} y={T(e.H) / 2} fontSize="10" textAnchor="middle" fill="#30363C" transform={`rotate(-90 ${-16} ${T(e.H) / 2})`}>
                  {mm(e.H)}{e.inch ? ` (${inch(e.inch.h)})` : ""}
                </text>
              </g>

              {/* the door, seen from the front: operators through it */}
              <g transform={`translate(${M + DX},${M})`} data-testid="panel-door">
                <rect x={-6} y={-6} width={T(e.W) + 12} height={T(e.H) + 12} rx="6" fill="#8D959D" />
                <rect x={0} y={0} width={T(e.W)} height={T(e.H)} rx="3" fill={e.mat === "Stainless steel" ? "#D2D6DA" : "#C3C9CE"} />
                {[0.18, 0.82].map((f) => <rect key={f} x={-9} y={T(e.H * f) - 14} width="6" height="28" rx="2" fill="#5E666E" />)}
                <rect x={T(e.W) - 14} y={T(e.H / 2) - 18} width="8" height="36" rx="3" fill="#30363C" />
                <text x={T(e.W) / 2} y={-14} fontSize="10" textAnchor="middle" fill="#30363C">Door (front)</text>
                {onDoor.map((x, k) => {
                  const p = doorPos(x, k), sz = doorSize(x.d);
                  return (
                    <g key={x.f.uid} transform={`translate(${T(p.x)},${T(p.y)})`} style={{ cursor: "grab" }}
                      onPointerDown={(ev) => { ev.stopPropagation(); const m = toMm(ev); dragRef.current = { uid: x.f.uid, dx: m.x - p.x, dy: m.y - p.y, size: sz }; }}>
                      <DoorOperator d={x.d} r={T(sz) / 2} />
                      <text y={T(sz) / 2 + 11} fontSize="7.5" textAnchor="middle" fill="#30363C">{x.d.id.replace(/^[A-Z]+-/, "").slice(0, 16)}</text>
                    </g>
                  );
                })}
                {onDoor.length === 0 && (
                  <text x={T(e.W) / 2} y={T(e.H) / 2} fontSize="10" textAnchor="middle" fill="#5E666E">
                    No operators on this door
                  </text>
                )}
              </g>
            </svg>
          </div>

          <div style={{ width: 290, flex: "0 0 auto", fontSize: 12.5 }}>
            <label style={{ display: "block", fontSize: 11, color: C.muted, marginBottom: 4 }}>Enclosure</label>
            <select aria-label="Enclosure" value={e.id} onChange={(ev) => pick(ev.target.value)} style={{ ...S.btnGhost, width: "100%" }}>
              {BRANDS.map(([b, series]) => series.map((sr) => (
                <optgroup key={b + sr} label={`${b} ${SERIES[sr]}`}>
                  {ENCLOSURES.filter((x) => x.brand === b && x.series === sr).sort((p, q) => p.W * p.H - q.W * q.H || p.D - q.D).map((x) => {
                    const ok = panelLayout(rails, byId, x, bandExtra).fits;
                    return <option key={x.id} value={x.id}>{x.id} · {x.W.toFixed(0)}×{x.H.toFixed(0)}×{x.D.toFixed(0)} mm{ok ? "" : " (too small)"}</option>;
                  })}
                </optgroup>
              )))}
            </select>

            <div style={{ marginTop: 12, padding: 10, borderRadius: 8, background: L.fits ? "#EAF6EE" : "#FCEBEB", border: `1px solid ${L.fits ? "#9BD3AE" : "#EDA9A9"}` }}
              data-testid="panel-fit">
              <b>{L.fits ? "✓ Fits" : "✗ Does not fit"}</b>
              <div style={{ marginTop: 4, color: C.ink }}>
                Needs {mm(L.needW)} × {mm(L.needH)} of plate; has {mm(L.u.W)} × {mm(L.u.H)}.
              </div>
              {!L.fitsW && <div>A rail is longer than the {mm(L.railLen)} left beside the side duct.</div>}
              {!L.fitsH && <div>{rails.length} rails with their ducts need more height.</div>}
            </div>

            <div style={{ marginTop: 10, display: "flex", gap: 6, flexWrap: "wrap" }}>
              {["Rittal", "SCE"].map((b) => {
                const best = smallestFit(rails, byId, b, false, bandExtra);
                return best && best.id !== e.id
                  ? <button key={b} style={S.btnGhost} onClick={() => pick(best.id)}>Smallest {b}: {best.id}</button> : null;
              })}
            </div>

            <table style={{ marginTop: 12, width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <tbody>
                {[
                  ["Brand / series", `${e.brand} ${SERIES[e.series]}`],
                  ["Outside W×H×D", `${mm(e.W)} × ${mm(e.H)} × ${mm(e.D)}`],
                  e.inch && ["Outside H×W×D", `${inch(e.inch.h)} × ${inch(e.inch.w)} × ${inch(e.inch.d)}`],
                  e.nema && ["Rating", `NEMA ${e.nema} · ${e.ip}`],
                  ["Material", e.mat],
                  ["Mounting plate", e.plate ? `${e.plate.id ? e.plate.id + " · " : ""}${mm(e.plate.W)} × ${mm(e.plate.H)}` : `none: rail on the base (assumed ${mm(L.u.W)} × ${mm(L.u.H)} usable)`],
                  ["Field glands", `${glands.length} (one per field device or panel cable; in the parts list by size)`],
                ].filter(Boolean).map(([k, v]) => (
                  <tr key={k}><td style={{ color: C.muted, padding: "3px 6px 3px 0", verticalAlign: "top" }}>{k}</td><td style={{ padding: "3px 0" }}>{v}</td></tr>
                ))}
              </tbody>
            </table>
            {RITTAL_ACC[e.series] && (
              <div style={{ marginTop: 12 }} data-testid="panel-acc">
                <div style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>
                  Rittal accessories for {e.series} ({Object.values(panel.acc || {}).reduce((a, n) => a + n, 0)} added; they go in the BOM)
                </div>
                {RITTAL_ACC[e.series].map(([g, items]) => (
                  <details key={g} style={{ fontSize: 12, marginBottom: 2 }}>
                    <summary style={{ cursor: "pointer" }}>{g}</summary>
                    {items.map(([id, name]) => (
                      <label key={id} style={{ display: "flex", gap: 6, alignItems: "center", padding: "1px 0 1px 12px" }}>
                        <input type="number" min="0" max="99" value={panel.acc?.[id] || 0} style={{ width: 40, fontSize: 11.5 }}
                          onChange={(ev) => { const n = Math.max(0, Math.min(99, parseInt(ev.target.value, 10) || 0));
                            setPanel((p) => { const acc = { ...(p.acc || {}) }; if (n) acc[id] = n; else delete acc[id]; return { ...p, acc }; }); }} />
                        <span style={{ fontFamily: "ui-monospace,monospace" }}>{id}</span><span>{name}</span>
                      </label>
                    ))}
                  </details>
                ))}
              </div>
            )}
            {glands.length > 0 && (
              <div style={{ marginTop: 12 }} data-testid="gland-list">
                <div style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>Cable glands ({glands.length}), metric size per gland</div>
                {glands.map((g) => (
                  <label key={g.uid} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12, padding: "1px 0" }}>
                    <select aria-label={`Gland for ${g.d?.id}`} value={panel.glands?.[g.uid] || "M20"} style={{ fontSize: 11.5, padding: "1px 2px" }}
                      onChange={(ev) => setPanel((p) => ({ ...p, glands: { ...(p.glands || {}), [g.uid]: ev.target.value } }))}>
                      {GLAND_SIZES.map((z) => <option key={z}>{z}</option>)}
                    </select>
                    <span>{g.d?.id}</span>
                  </label>
                ))}
                <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>M20 is a default, not a fit: check each cable's outer diameter against the gland's clamping range.</div>
              </div>
            )}
            {plateOf && cab.length > 0 && (
              <div style={{ marginTop: 12 }} data-testid="plate-list">
                <div style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>Cabinet devices (drag on the plate to place)</div>
                {cab.map((x) => (
                  <label key={x.f.uid} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12, padding: "2px 0" }}>
                    <select aria-label={`Plate for ${x.d.id}`} value={plateOf[x.f.uid] ?? ""} onChange={(ev) => setDevPlate(x.f.uid, ev.target.value || null)}
                      style={{ fontSize: 11.5, padding: "1px 2px" }}>
                      {panels.map((q) => <option key={q.id} value={q.id}>{q.name} plate</option>)}
                      <option value="">field</option>
                    </select>
                    <span>{x.d.id}</span><span style={{ color: C.muted }}>{x.d.name}</span>
                  </label>
                ))}
                <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>Drawn at a schematic size: the catalog has no mm outlines for these yet.</div>
              </div>
            )}
            {ops.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>Door operators (drag on the door to place)</div>
                {ops.map((x) => (
                  <label key={x.f.uid} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12, padding: "2px 0" }}>
                    {doorOf ? (
                      <select aria-label={`Door for ${x.d.id}`} value={doorOf[x.f.uid] ?? ""} onChange={(ev) => setOpDoor(x.f.uid, ev.target.value || null)}
                        style={{ fontSize: 11.5, padding: "1px 2px" }}>
                        {panels.map((q) => <option key={q.id} value={q.id}>{q.name} door</option>)}
                        <option value="">field</option>
                      </select>
                    ) : <input type="checkbox" checked={doorUids.has(x.f.uid)} onChange={(ev) => setOnDoor(x.f.uid, ev.target.checked)} />}
                    <span>{x.d.id}</span><span style={{ color: C.muted }}>{x.d.name}</span>
                  </label>
                ))}
                <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>Operators set to "field" are field devices, with a gland.{nameOf(pid) ? "" : ""}</div>
              </div>
            )}
            <p style={{ color: C.muted, fontSize: 11, marginTop: 10 }}>
              Sizes are from the makers' product pages. Layout rules: 40 mm slotted duct above and below each rail and down the left,
              100 mm terminal height, 10 mm clearances and end stops. Sensors, valves, motors and other free-placed devices are field devices, each with a gland.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Front of a door operator, schematic: e-stop mushroom on a yellow plate,
 * disconnect handle on its plate, 22 mm button / selector / pilot lamp in
 * a square bezel. Cap colour from the part name. */
function DoorOperator({ d, r }) {
  const n = `${d.id} ${d.name}`.toLowerCase();
  if (d.kind === "estop") return (
    <g><circle r={r} fill="#F2C21E" stroke="#B8930A" /><circle r={r * 0.62} fill="#D71920" stroke="#9E1015" /><circle r={r * 0.3} fill="#E8454B" /></g>
  );
  if (d.kind === "disconnect") return (
    <g><rect x={-r} y={-r} width={2 * r} height={2 * r} rx="4" fill="#F2C21E" stroke="#B8930A" />
      <circle r={r * 0.55} fill="#D71920" /><rect x={-r * 0.75} y={-r * 0.16} width={r * 1.5} height={r * 0.32} rx="3" fill="#B0141A" />
      <text y={-r * 0.7} fontSize={r * 0.22} textAnchor="middle" fill="#30363C">I</text><text x={-r * 0.72} y={r * 0.1} fontSize={r * 0.22} textAnchor="middle" fill="#30363C">0</text></g>
  );
  const cap = /red|stop/.test(n) ? "#D71920" : /green|start/.test(n) ? "#1F9D4D" : /yellow|amber/.test(n) ? "#F2C21E" : /blue|reset/.test(n) ? "#2E6FD0" : /white/.test(n) ? "#F4F5F6" : "#2F343A";
  const pilot = /pilot|lamp|light/.test(n), sel = /sel/.test(n);
  return (
    <g><rect x={-r} y={-r} width={2 * r} height={2 * r} rx="3" fill="#DADDE0" stroke="#8E969E" />
      <circle r={r * 0.75} fill={pilot ? "#9FE3B0" : cap} stroke="#59616A" strokeWidth="0.6" />
      {pilot && <circle r={r * 0.45} fill="#E9FBEF" opacity="0.8" />}
      {sel && <rect x={-r * 0.14} y={-r * 0.62} width={r * 0.28} height={r * 1.24} rx="2" fill="#E6E8EA" transform="rotate(30)" />}</g>
  );
}

function Duct({ x, y, w, h, vertical }) {
  const n = Math.floor((vertical ? h : w) / 7);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="#D5D9DD" stroke="#AEB5BC" strokeWidth="0.6" />
      {Array.from({ length: n }).map((_, i) => vertical
        ? <g key={i}><rect x={x} y={y + 2 + i * 7} width={w * 0.18} height="2.4" fill="#F2F4F5" /><rect x={x + w * 0.82} y={y + 2 + i * 7} width={w * 0.18} height="2.4" fill="#F2F4F5" /></g>
        : <g key={i}><rect x={x + 2 + i * 7} y={y} width="2.4" height={h * 0.18} fill="#F2F4F5" /><rect x={x + 2 + i * 7} y={y + h * 0.82} width="2.4" height={h * 0.18} fill="#F2F4F5" /></g>)}
    </g>
  );
}
