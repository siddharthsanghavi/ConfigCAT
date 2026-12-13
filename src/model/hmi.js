/* A simple HMI (M5): tiles bound to PLC tags, saved in doc.hmi.
 *   button  momentary: writes TRUE while held (a memory BOOL)
 *   switch  toggles a memory BOOL
 *   lamp    shows a BOOL in a colour
 *   value   shows a number, with an optional unit
 * Only memory variables can be written: an input tag is overwritten from
 * the field every scan, an output tag by the program. */
export const HMI_KINDS = { button: "Push button", switch: "Switch", lamp: "Lamp", value: "Number" };
export const HMI_COLORS = { green: "#1F9D4D", red: "#D71920", amber: "#F2A51E", blue: "#2E6FD0", white: "#E9ECEF" };
export const HMI_MAX = 24;

export function sanitizeHmi(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.items)) return null;
  const items = raw.items
    .filter((i) => i && HMI_KINDS[i.kind] && typeof i.tag === "string" && /^[A-Za-z_]\w*$/.test(i.tag))
    .slice(0, HMI_MAX)
    .map((i, k) => ({
      id: typeof i.id === "string" ? i.id.slice(0, 20) : `h${k + 1}`,
      kind: i.kind, tag: i.tag.slice(0, 64),
      label: typeof i.label === "string" ? i.label.slice(0, 24) : i.tag.slice(0, 24),
      ...(HMI_COLORS[i.color] ? { color: i.color } : {}),
      ...(typeof i.unit === "string" && i.unit ? { unit: i.unit.slice(0, 8) } : {}),
    }));
  return items.length ? { items } : null;
}

export const writable = (kind) => kind === "button" || kind === "switch";
export const nextHmiId = (items) => `h${items.reduce((m, i) => Math.max(m, +(/^h(\d+)$/.exec(i.id)?.[1] || 0)), 0) + 1}`;
