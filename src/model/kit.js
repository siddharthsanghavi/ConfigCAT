/* Drawing kit for parts drawn to scale: shapes in mm, collected in a list that
 * <Still> (DriveFace.jsx) turns into SVG, and connection points that sit on
 * the drawn screws. A part calls sketch(), draws, and ends with done(). */
export const n2 = (v) => Math.round(v * 100) / 100;

/* pixels per mm of switchgear: a 45 mm contactor is about as wide as before */
export const GEAR_PX_PER_MM = 1.7;

export function sketch(w, h, k = GEAR_PX_PER_MM, ink = "#E6EAED") {
  const s = [], P = [];
  const K = {
    s,
    rect: (x, y, rw, rh, fill, o) => s.push({ el: "rect", x: n2(x), y: n2(y), width: n2(rw), height: n2(rh), fill, ...o }),
    circle: (x, y, r, fill, o) => s.push({ el: "circle", cx: n2(x), cy: n2(y), r: n2(r), fill, ...o }),
    path: (d, fill, o) => s.push({ el: "path", d, fill, ...o }),
    line: (x1, y1, x2, y2, stroke = "#2C3A47", strokeWidth = 0.25) => K.path(`M${n2(x1)} ${n2(y1)}L${n2(x2)} ${n2(y2)}`, "none", { stroke, strokeWidth }),
    text: (x, y, text, size, o = {}) => s.push({ text, x: n2(x), y: n2(y), size, fill: ink, mid: true, ...o }),
    /* a connection point; slot = its place in the saved point order */
    point: (slot, x, y, label, role, tip, r = 3.6) => P.push({ slot, x, y, r, label, role, tip }),
    /* run draw() with every shape moved by (dx, dy) */
    at(dx, dy, draw) { const n = s.length; draw(); s.push({ kids: s.splice(n), transform: `translate(${n2(dx)} ${n2(dy)})` }); },
    /* recessed terminal screw with a cross slot */
    screw(x, y, r = 3.7) {
      K.circle(x, y, r, "#15181B", { stroke: "#2C3A47", strokeWidth: 0.25 });
      K.circle(x, y, r * 0.74, "#A9AFB4", { stroke: "#5B6166", strokeWidth: 0.2 });
      const a = r * 0.52, b = r * 0.13;
      K.path(`M${n2(x - a)} ${n2(y - b)}h${n2(a - b)}v${n2(b - a)}h${n2(2 * b)}v${n2(a - b)}h${n2(a - b)}v${n2(2 * b)}h${n2(b - a)}v${n2(a - b)}h${n2(-2 * b)}v${n2(b - a)}h${n2(b - a)}z`, "#3F4549");
    },
    /* connection lug: a flat bar with a bolt hole at (x, y) */
    lug(x, y, lw, y0, y1, r = 3.6) {
      K.rect(x - lw / 2, y0, lw, y1 - y0, "#C3C7CA", { rx: 0.6, stroke: "#6B7176", strokeWidth: 0.3 });
      K.circle(x, y, r, "#3A3F44", { stroke: "#6B7176", strokeWidth: 0.3 });
    },
    /* setting dial: a dark ring, a disc and a cross slot */
    dial(x, y, r, disc = "#3F5163") {
      K.circle(x, y, r, "#1C242B");
      K.circle(x, y, r * 0.8, disc, { stroke: "#1C242B", strokeWidth: 0.2 });
      K.path(`M${n2(x - r * 0.45)} ${n2(y)}h${n2(r * 0.9)}M${n2(x)} ${n2(y - r * 0.45)}v${n2(r * 0.9)}`, "none", { stroke: "#11161A", strokeWidth: n2(r * 0.22) });
    },
    /* the maker's name as plain text on a coloured plate */
    plate(x, y, pw, ph, text, fill) {
      K.rect(x, y, pw, ph, fill);
      K.text(x + pw / 2, y + ph * 0.78, text, n2(ph * 0.76), { fill: "#FFFFFF", bold: true });
    },
    done(extra) {
      P.sort((a, b) => a.slot - b.slot);
      P.forEach((p, i) => { if (p.slot !== i) throw new Error(`point order has a gap at ${i}`); });
      return {
        w, h, k, s, W: n2(w * k), H: n2(h * k), ...extra,
        pts: P.map(({ slot: _, x, y, r, ...p }) => ({ x: n2(x * k), y: n2(y * k), size: 5, ...p, face: true, hit: { c: [n2(x * k), n2(y * k)], r: n2(r * k) } })),
      };
    },
  };
  return K;
}

/* Positions read off a drawing, as mm: the part spans px0…px1 of the picture
 * and is `mm` long in that direction. */
export const onDrawing = (px0, px1, mm, at = 0) => (p) => at + ((p - px0) * mm) / (px1 - px0);
