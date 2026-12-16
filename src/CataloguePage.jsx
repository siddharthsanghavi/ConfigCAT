/* The catalogue: every part with its picture and a short description, to leaf
 * through by maker and category. The pictures are the app's own drawings (the
 * same ones the canvas uses), passed in as `Picture`, so a part looks here
 * exactly as it will in the design. */
import { useState, useMemo, useEffect, useRef } from "react";
import { blurb, specs, provenance, searchParts, CATEGORY_INTRO } from "./model/catalogue.js";

const PAGE = 60; // cards shown before "Show more"
// where the reader left off, kept while the app is open
let last = { brand: null, cat: null, part: null, q: "" };

/* draw a picture only while its card is near the window: the detailed fronts
 * have hundreds of shapes each */
function Lazy({ height, children }) {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver((es) => setNear(es[es.length - 1].isIntersecting), { rootMargin: "400px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className="catPic" style={{ height }}>{near ? children : null}</div>;
}

function AddButton({ id, onAdd, big }) {
  const [n, setN] = useState(0);
  return (
    <button className={`catAdd${big ? " big" : ""}`} aria-label={`Add ${id} to the design`}
      onClick={(e) => { e.stopPropagation(); onAdd(id); setN(n + 1); }}>
      {n ? `✓ Added${n > 1 ? ` × ${n}` : ""}` : big ? "Add to design" : "+ Add"}
    </button>
  );
}

function Card({ d, Picture, onOpen, onAdd }) {
  return (
    <article className="catCard" data-part={d.id}>
      <button className="catOpen" data-testid={`catpart-${d.id}`} onClick={() => onOpen(d.id)} aria-label={`${d.id}, ${d.name}: details`}>
        <Lazy height={240}><Picture d={d} maxW={206} maxH={222} /></Lazy>
        <span className="catId">{d.id}</span>
        <span className="catName">{d.name}</span>
        <span className="catDesc">{blurb(d)}</span>
      </button>
      <div className="catFoot">
        <span>{specs(d).slice(0, 2).map(([, v]) => v).join(" · ")}</span>
        <AddButton id={d.id} onAdd={onAdd} />
      </div>
    </article>
  );
}

function Detail({ d, Picture, points, brandName, catLabel, prev, next, onOpen, onAdd, onBack }) {
  const [w, h] = [460, 560];
  const link = d.url || (d.brand === "beckhoff" ? `https://www.beckhoff.com/en-us/search-results/?q=${encodeURIComponent(d.id)}` : null);
  return (
    <div data-testid="catalogue-detail">
      <div className="catBar">
        <button className="catBtn" onClick={onBack}>← {catLabel}</button>
        <span style={{ flex: 1 }} />
        <button className="catBtn" disabled={!prev} onClick={() => onOpen(prev)}>‹ {prev || "Previous"}</button>
        <button className="catBtn" disabled={!next} onClick={() => onOpen(next)}>{next || "Next"} ›</button>
      </div>
      <div className="catDetail">
        <div className="catBig"><Picture d={d} maxW={w} maxH={h} /></div>
        <div style={{ minWidth: 0 }}>
          <div className="catMaker">{brandName}</div>
          <h2>{d.id}</h2>
          <p className="catLead">{d.name}</p>
          <p>{blurb(d)}</p>
          <AddButton key={d.id} id={d.id} onAdd={onAdd} big />
          <table><tbody>
            {specs(d).map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}
          </tbody></table>
          {points.length > 0 && (
            <details open={points.length <= 12}>
              <summary>Connections ({points.length})</summary>
              <table><tbody>
                {points.map(([label, text], i) => <tr key={i}><th scope="row">{label}</th><td>{text.startsWith(`${label} — `) ? text.slice(label.length + 3) : text}</td></tr>)}
              </tbody></table>
            </details>
          )}
          <ul className="catNotes">{provenance(d).map((t) => <li key={t}>{t}</li>)}</ul>
          {link && <a href={link} target="_blank" rel="noreferrer">{d.url ? "Directory entry" : `Look up ${d.id} on beckhoff.com`} ↗</a>}
        </div>
      </div>
    </div>
  );
}

export default function CataloguePage({ tree, byId, Picture, pointsOf, target, onAdd, onClose }) {
  const [at, setAt] = useState(last);
  const [limit, setLimit] = useState(PAGE);
  const [added, setAdded] = useState(0);
  const main = useRef(null), scroll = useRef(0), search = useRef(null);
  const go = (to) => { setAt((a) => ({ ...a, part: null, ...to })); };
  useEffect(() => { last = at; }, [at]);
  useEffect(() => { setLimit(PAGE); }, [at.brand, at.cat, at.q]);
  // a new page starts at the top; closing a part returns to where the list was
  const list = `${at.brand}/${at.cat}/${at.q}`, was = useRef(list);
  useEffect(() => {
    main.current.scrollTop = !at.part && was.current === list ? scroll.current : 0;
    was.current = list;
  }, [at.part, list]);
  const open = (part) => {
    if (!at.part) scroll.current = main.current.scrollTop;
    setAt((a) => ({ ...a, part }));
  };
  const add = (id) => { onAdd(id); setAdded((n) => n + 1); };

  // the design behind the page must not react to Delete and the like
  useEffect(() => {
    search.current?.focus();
    const h = (e) => {
      e.stopPropagation();
      if (e.key !== "Escape") return;
      setAt((a) => { if (a.part) return { ...a, part: null }; if (a.q) return { ...a, q: "" }; setTimeout(onClose); return a; });
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, []);

  const co = tree.find((c) => c.brand === at.brand) || null;
  const cat = co?.cats.find((c) => c.key === at.cat) || null;
  const q = at.q.trim();
  const ids = useMemo(() => (q
    ? searchParts(tree.flatMap((c) => c.cats.flatMap((k) => k.ids)), byId, q, (d) => tree.find((c) => c.brand === d.brand)?.name || "")
    : cat ? cat.ids : []), [tree, q, cat]);
  const listed = q || cat;
  const part = at.part && byId[at.part];
  const i = part ? ids.indexOf(part.id) : -1;
  const title = q ? `Results for “${q}”` : cat ? cat.label : co ? co.name : "Catalogue";
  const k = co && cat ? co.cats.indexOf(cat) : -1;
  const total = tree.reduce((n, c) => n + c.n, 0);

  // a category's sample: a part from the middle of its list
  const tile = (c, key) => {
    const d = byId[key.ids[Math.floor(key.ids.length / 2)]];
    return (
      <button key={`${c.brand}/${key.key}`} className="catTile" onClick={() => go({ brand: c.brand, cat: key.key, q: "" })}>
        <Lazy height={130}><Picture d={d} maxW={180} maxH={116} /></Lazy>
        <b>{key.label}</b>
        <span>{key.ids.length} part{key.ids.length === 1 ? "" : "s"}</span>
      </button>
    );
  };

  return (
    <div className="catPage" role="dialog" aria-label="Parts catalogue" data-testid="catalogue">
      <div className="catHead">
        <button className="catBtn" onClick={onClose}>← Back to the design</button>
        <b style={{ fontSize: 16 }}>Catalogue</b>
        <input ref={search} type="search" aria-label="Search the catalogue" placeholder={`Search ${total.toLocaleString("en-US")} parts by number, function or maker`}
          value={at.q} onChange={(e) => go({ q: e.target.value })} />
        <span className="catMuted" aria-live="polite">{added ? `${added} added · ` : ""}rail parts go to {target}</span>
      </div>
      <div className="catBody">
        <nav className="catNav scroll" aria-label="Makers and categories">
          <button className={!co && !q ? "on" : ""} onClick={() => go({ brand: null, cat: null, q: "" })}>Overview</button>
          {tree.map((c) => (
            <div key={c.brand}>
              <button className={`co${co === c && !cat && !q ? " on" : ""}`} aria-expanded={co === c}
                onClick={() => go({ brand: c.brand, cat: c.cats.length === 1 ? c.cats[0].key : null, q: "" })}>
                <span>{c.name}</span><i>{c.n}</i>
              </button>
              {(co === c || (!co && c.brand === "beckhoff")) && c.cats.map((x) => (
                <button key={x.key} data-testid={`cat-${c.brand}-${x.key}`} className={`sub${cat === x && !q ? " on" : ""}`} onClick={() => go({ brand: c.brand, cat: x.key, q: "" })}>
                  <span>{x.label}</span><i>{x.ids.length}</i>
                </button>
              ))}
            </div>
          ))}
        </nav>
        <main ref={main} className="catMain scroll">
          {part ? (
            <Detail d={part} Picture={Picture} points={pointsOf(part)} brandName={tree.find((c) => c.brand === part.brand)?.name}
              catLabel={listed ? title : "Catalogue"} prev={i > 0 ? ids[i - 1] : null} next={i >= 0 ? ids[i + 1] : null}
              onOpen={open} onAdd={add} onBack={() => open(null)} />
          ) : (
            <>
              <h2>{title}</h2>
              {listed ? (
                <>
                  <p className="catMuted">
                    {!q && co ? `${co.name} · ` : ""}{ids.length} part{ids.length === 1 ? "" : "s"}.{" "}
                    {!q && co.brand === "beckhoff" ? CATEGORY_INTRO[cat.key] || "" : ""}
                  </p>
                  {ids.length === 0 && <p>No part matches. Try a shorter number such as “EL32”, or a function such as “servo”.</p>}
                  <div className="catGrid">
                    {ids.slice(0, limit).map((id) => <Card key={id} d={byId[id]} Picture={Picture} onOpen={open} onAdd={add} />)}
                  </div>
                  {ids.length > limit && (
                    <button className="catBtn" style={{ margin: "18px auto", display: "block" }} onClick={() => setLimit(limit + PAGE)}>
                      Show {Math.min(PAGE, ids.length - limit)} more of {ids.length}
                    </button>
                  )}
                  {!q && co.cats.length > 1 && (
                    <div className="catBar" style={{ marginTop: 22 }}>
                      {k > 0 && <button className="catBtn" onClick={() => go({ cat: co.cats[k - 1].key })}>← {co.cats[k - 1].label}</button>}
                      <span style={{ flex: 1 }} />
                      {k < co.cats.length - 1 && <button className="catBtn" onClick={() => go({ cat: co.cats[k + 1].key })}>{co.cats[k + 1].label} →</button>}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <p className="catMuted">{co ? `${co.n} parts in ${co.cats.length} categories.` : `${total.toLocaleString("en-US")} parts from ${tree.length} makers. Pick a category to leaf through it.`}</p>
                  {(co ? [co] : tree.slice(0, 1)).map((c) => (
                    <div key={c.brand}>
                      {!co && <h3>{c.name}</h3>}
                      <div className="catGrid">{c.cats.map((x) => tile(c, x))}</div>
                    </div>
                  ))}
                  {!co && (
                    <>
                      <h3>Other makers</h3>
                      <div className="catMakers">
                        {tree.slice(1).map((c) => (
                          <button key={c.brand} className="catBtn" onClick={() => go({ brand: c.brand, cat: c.cats.length === 1 ? c.cats[0].key : null })}>{c.name} <i>{c.n}</i></button>
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export const CATALOGUE_CSS = `
  .catPage{position:fixed;inset:0;z-index:55;background:#EDEFF1;color:#1C2126;display:flex;flex-direction:column;font-size:13px}
  .catPage button{font:inherit;color:inherit;cursor:pointer}
  .catPage button:focus-visible,.catPage input:focus-visible,.catPage a:focus-visible,.catPage summary:focus-visible{outline:2px solid #2563EB;outline-offset:1px}
  .catHead{display:flex;align-items:center;gap:14px;padding:12px 20px;background:#fff;border-bottom:1px solid #D9DDE1}
  .catHead input{flex:1;max-width:520px;border:1px solid #D9DDE1;border-radius:8px;padding:8px 12px;font:inherit}
  .catMuted{color:#5A636D}
  .catBtn{border:1px solid #D9DDE1;background:#fff;border-radius:8px;padding:7px 12px}
  .catBtn:hover:not(:disabled){border-color:#8A929B}
  .catPage .catBtn:disabled{opacity:.4;cursor:default}
  .catPage i{font-style:normal;color:#5A636D;font-size:11.5px}
  .catBody{flex:1;min-height:0;display:grid;grid-template-columns:270px 1fr}
  .catNav{overflow:auto;background:#fff;border-right:1px solid #D9DDE1;padding:10px 8px}
  .catNav button{width:100%;display:flex;justify-content:space-between;gap:8px;text-align:left;border:0;background:none;border-radius:6px;padding:6px 10px}
  .catNav .co{font-weight:700}
  .catNav .sub{padding-left:22px}
  .catNav button:hover{background:#F2F4F6}
  .catNav button.on{background:#1C2126;color:#fff}
  .catNav button.on i{color:#C9CED3}
  .catMain{overflow:auto;padding:22px 28px 40px}
  .catMain h2{margin:0 0 4px;font-size:22px}
  .catMain h3{margin:24px 0 10px;font-size:15px}
  .catMain p{margin:0 0 14px;line-height:1.5;max-width:75ch}
  .catGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(224px,1fr));gap:14px}
  .catCard,.catTile{background:#fff;border:1px solid #D9DDE1;border-radius:10px;overflow:hidden}
  .catCard{display:flex;flex-direction:column}
  .catCard:hover,.catTile:hover{border-color:#8A929B}
  .catOpen{flex:1;display:flex;flex-direction:column;align-items:stretch;text-align:left;border:0;background:none;padding:0 12px}
  .catPic{display:flex;align-items:center;justify-content:center;background:#F6F7F8;margin:0 -12px 10px;pointer-events:none}
  .catPic svg,.catBig svg{display:block;max-width:100%;height:auto}
  .catId{font:700 14px ui-monospace,Consolas,monospace;overflow-wrap:anywhere}
  .catName{font-weight:600;margin:2px 0 4px}
  .catDesc{color:#4B545D;font-size:12px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
  .catFoot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px 12px;font-size:11.5px;color:#5A636D}
  .catPage .catAdd{border:1px solid #1C2126;background:#fff;color:#1C2126;border-radius:7px;padding:5px 10px;font-weight:600;white-space:nowrap}
  .catPage .catAdd:hover,.catPage .catAdd.big{background:#1C2126;color:#fff}
  .catAdd.big{padding:9px 18px;margin-bottom:16px}
  .catTile{display:flex;flex-direction:column;text-align:left;padding:0 12px 12px}
  .catTile span{color:#5A636D;font-size:12px}
  .catMakers{display:flex;flex-wrap:wrap;gap:8px}
  .catBar{display:flex;gap:8px;margin-bottom:16px}
  .catDetail{display:grid;grid-template-columns:minmax(280px,480px) minmax(300px,1fr);gap:28px;align-items:start;background:#fff;border:1px solid #D9DDE1;border-radius:12px;padding:24px}
  .catBig{display:flex;justify-content:center;background:#F6F7F8;border-radius:8px;padding:14px;pointer-events:none}
  .catMaker{font-size:12px;font-weight:700;color:#5A636D}
  .catPage .catLead{font-size:15px;font-weight:600}
  .catDetail table{border-collapse:collapse;width:100%;margin-bottom:14px}
  .catDetail th,.catDetail td{text-align:left;vertical-align:top;padding:6px 10px 6px 0;border-bottom:1px solid #E6E9EC;font-size:12.5px}
  .catDetail th{font-weight:600;min-width:90px;white-space:nowrap}
  .catDetail summary{cursor:pointer;font-weight:700;margin-bottom:6px}
  .catNotes{margin:0 0 14px;padding-left:18px;color:#4B545D;font-size:12px;line-height:1.5}
  @media (max-width:900px){.catBody{grid-template-columns:190px 1fr}.catMain{padding:16px}.catDetail{grid-template-columns:1fr}.catHead{flex-wrap:wrap}}
`;
