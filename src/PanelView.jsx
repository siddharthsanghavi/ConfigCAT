/* Panel view: the station's rails laid out to scale (mm) on the mounting
 * plate of a real Rittal or SCE enclosure, with wiring ducts above and below
 * each rail, a vertical duct on the left, field wires dropping into the
 * ducts and one cable gland per field device along the bottom. Sizes come
 * from src/model/enclosures.js (read on the makers' pages). */

import React, { useMemo, useRef } from "react";
import { ENCLOSURES, enclosureById, panelLayout, smallestFit, P } from "./model/enclosures.js";

const BRANDS = [["Rittal", ["AX", "KX", "VX25"]], ["SCE", ["N", "EL"]]];
const SERIES = { AX: "AX compact", KX: "KX terminal box", VX25: "VX25 floor-standing", N: "NEMA 1 (N)", EL: "NEMA 4/12/4X (EL)" };
const mm = (v) => `${Math.round(v)} mm`;
const inch = (v) => `${(+v).toFixed(v % 1 ? 2 : 0)}″`;

export default function PanelView({ rails, wires, pos, byId, fnColor, enclId, setEncl, onClose, C, S, download }) {
  const svgRef = useRef(null);
  const auto = useMemo(() => smallestFit(rails, byId, "Rittal") || smallestFit(rails, byId) || ENCLOSURES[0], [rails, byId]);
  const e = enclosureById[enclId] || auto;
  const L = useMemo(() => panelLayout(rails, byId, e), [rails, byId, e]);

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
    if (railEnds.length === 1) {
      const f = ends.find((e2) => !at[e2.uid]);
      if (f && pos[f.uid]) fieldDev.set(f.uid, pos[f.uid].d);
    }
  });
  const glands = [...fieldDev.entries()].map(([uid, d], k, arr) => ({ uid, d, x: px + P.DUCT_W + (L.u.W - P.DUCT_W) * (k + 1) / (arr.length + 1) }));

  const VW = 760, VH = 640, M = 70;
  const s = Math.min((VW - 2 * M) / e.W, (VH - 2 * M) / e.H);
  const T = (v) => v * s;
  const W = T(e.W) + 2 * M, H = T(e.H) + 2 * M + 40;

  const pick = (id) => setEncl(id);
  const exportSvg = () => {
    const xml = new XMLSerializer().serializeToString(svgRef.current);
    download(`panel-${e.id.replace(/\s+/g, "")}.svg`, xml, "image/svg+xml");
  };

  return (
    <div style={S.modalWrap} onClick={onClose}>
      <div style={{ ...S.modal, maxWidth: "96vw", width: 1180 }} onClick={(ev) => ev.stopPropagation()} data-testid="panel-view">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <span style={{ ...S.inspId, fontSize: 16 }}>Panel · {e.brand} {e.id}</span>
          <div style={{ display: "flex", gap: 8 }}>
            <button style={S.btnGhost} onClick={exportSvg}>Export SVG</button>
            <button style={S.btnGhost} onClick={onClose}>✕ Close</button>
          </div>
        </div>
        <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
          <div className="scroll" style={{ overflow: "auto", maxHeight: "78vh", flex: "1 1 auto" }}>
            <svg ref={svgRef} width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ background: "#F6F7F8", borderRadius: 8 }}
              xmlns="http://www.w3.org/2000/svg" fontFamily="system-ui, sans-serif">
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
                        RAIL {ri + 1} · {Math.round(L.lens[ri])} / {Math.round(L.railLen)} mm{over ? " · TOO LONG" : ""}
                      </text>
                    </g>
                  );
                })}
                {/* field wires dropping into the duct below their rail */}
                {drops.map((d) => (
                  <path key={d.id} d={`M ${T(d.x)} ${T(d.y0)} L ${T(d.x)} ${T(ductY(d.ri + 1) + 8)}`} stroke="#2C4FA3" strokeWidth="1.1" fill="none" opacity="0.85" />
                ))}
                {/* glands and the cables to them */}
                {glands.map((g) => (
                  <g key={g.uid}>
                    <path d={`M ${T(g.x)} ${T(ductY(rails.length) + P.DUCT_H - 6)} L ${T(g.x)} ${T(e.H) + 14}`} stroke="#3B4148" strokeWidth="2" fill="none" />
                    <rect x={T(g.x) - 7} y={T(e.H) - 1} width="14" height="9" rx="2" fill="#4A5158" />
                    <text x={T(g.x)} y={T(e.H) + 26} fontSize="7.5" textAnchor="middle" fill="#4A5158">{g.d?.id?.slice(0, 14)}</text>
                  </g>
                ))}
                {/* dimensions */}
                <text x={T(e.W) / 2} y={-14} fontSize="10" textAnchor="middle" fill="#30363C">
                  {mm(e.W)}{e.inch ? ` (${inch(e.inch.w)})` : ""}
                </text>
                <text x={-16} y={T(e.H) / 2} fontSize="10" textAnchor="middle" fill="#30363C" transform={`rotate(-90 ${-16} ${T(e.H) / 2})`}>
                  {mm(e.H)}{e.inch ? ` (${inch(e.inch.h)})` : ""}
                </text>
              </g>
            </svg>
          </div>

          <div style={{ width: 290, flex: "0 0 auto", fontSize: 12.5 }}>
            <label style={{ display: "block", fontSize: 11, color: C.muted, marginBottom: 4 }}>Enclosure</label>
            <select aria-label="Enclosure" value={e.id} onChange={(ev) => pick(ev.target.value)} style={{ ...S.btnGhost, width: "100%" }}>
              {BRANDS.map(([b, series]) => series.map((sr) => (
                <optgroup key={b + sr} label={`${b} ${SERIES[sr]}`}>
                  {ENCLOSURES.filter((x) => x.brand === b && x.series === sr).map((x) => {
                    const ok = panelLayout(rails, byId, x).fits;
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
                const best = smallestFit(rails, byId, b);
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
                  ["Field glands", `${glands.length} (one per field device; size not chosen yet)`],
                ].filter(Boolean).map(([k, v]) => (
                  <tr key={k}><td style={{ color: C.muted, padding: "3px 6px 3px 0", verticalAlign: "top" }}>{k}</td><td style={{ padding: "3px 0" }}>{v}</td></tr>
                ))}
              </tbody>
            </table>
            <p style={{ color: C.muted, fontSize: 11, marginTop: 10 }}>
              Sizes are from the makers' product pages. Layout rules: 40 mm slotted duct above and below each rail and down the left,
              100 mm terminal height, 10 mm clearances and end stops. Free-placed devices are treated as field devices outside the panel.
            </p>
          </div>
        </div>
      </div>
    </div>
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
