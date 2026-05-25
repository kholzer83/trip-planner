import { useState } from "react";
import { useTrips } from "./useTrips";

const COLORS = ["#e85d04","#e63946","#457b9d","#2d6a4f","#6d28d9","#c77dff","#f4a261","#2196f3"];
const ICONS  = ["🏍️","🏎️","🏁","🏆","✈️","🚂","🚢","⛷️","🏔️","🎯"];

const daysUntil = (d) => {
  const t = new Date(); t.setHours(0,0,0,0);
  return Math.ceil((new Date(d) - t) / 86400000);
};
const fmtN   = (n) => parseFloat(n) || 0;
const fmtEur = (n) => Math.round(n).toLocaleString("de-AT");

const IS = {
  background:"#111", border:"1px solid #333", borderRadius:5,
  color:"#e0dbd4", padding:"6px 8px", fontSize:12,
  fontFamily:"Georgia,serif", outline:"none", width:"100%", boxSizing:"border-box",
};

function Stat({ label, value, color }) {
  return (
    <div style={{ textAlign:"center" }}>
      <div style={{ fontSize:20, fontWeight:700, color }}>{value}</div>
      <div style={{ fontSize:10, color:"#888", letterSpacing:2, textTransform:"uppercase" }}>{label}</div>
    </div>
  );
}
function Sep() { return <div style={{ width:1, background:"#2a2a2a", alignSelf:"stretch" }} />; }
function Field({ label, children, style }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:4, ...style }}>
      <label style={{ fontSize:10, color:"#888", letterSpacing:2, textTransform:"uppercase" }}>{label}</label>
      {children}
    </div>
  );
}

export default function TripPlanner({ user, onSignOut }) {
  const {
    trips, loading,
    toggleItem,
    addItem:     fsAddItem,
    deleteItem,
    updateExpense,
    addExpense:  fsAddExpense,
    deleteExpense,
    addTrip:     fsAddTrip,
    deleteTrip,
  } = useTrips();

  const [expanded, setExpanded] = useState(null);
  const [tabs, setTabs]         = useState({});
  const [niText, setNiText]     = useState({});
  const [newExp, setNewExp]     = useState({});
  const [showAdd, setShowAdd]   = useState(false);
  const [delId, setDelId]       = useState(null);
  const [nt, setNt] = useState({ name:"", dates:"", start:"", end:"", icon:"✈️", color:"#6d28d9", transport:"" });

  const toggle  = (tid, iid) => toggleItem(tid, iid);
  const addItem = async (tid) => {
    const tx = (niText[tid] || "").trim();
    if (!tx) return;
    await fsAddItem(tid, tx);
    setNiText(p => ({ ...p, [tid]: "" }));
  };
  const delItem   = (tid, iid) => deleteItem(tid, iid);
  const updateExp = (tid, eid, field, val) => updateExpense(tid, eid, field, val);
  const delExp    = (tid, eid) => deleteExpense(tid, eid);
  const addExp = async (tid) => {
    const ne = newExp[tid] || {};
    const lb = (ne.label || "").trim();
    if (!lb) return;
    await fsAddExpense(tid, { label: lb, total: parseFloat(ne.total) || 0, karin: parseFloat(ne.karin) || 0 });
    setNewExp(p => ({ ...p, [tid]: { label:"", total:"", karin:"" } }));
  };
  const addTrip = async () => {
    if (!nt.name.trim() || !nt.start) return;
    await fsAddTrip({ name: nt.name.trim(), dates: nt.dates || nt.start, dateRange: { start: nt.start, end: nt.end || nt.start }, icon: nt.icon, color: nt.color, transport: nt.transport });
    setShowAdd(false);
    setNt({ name:"", dates:"", start:"", end:"", icon:"✈️", color:"#6d28d9", transport:"" });
  };
  const doDelete = async (tid) => {
    await deleteTrip(tid);
    if (expanded === tid) setExpanded(null);
    setDelId(null);
  };
  const prog = (items) => { const d = items.filter(i => i.done).length; return { d, tot: items.length, pct: items.length ? Math.round(d / items.length * 100) : 0 }; };

  const totalDone  = trips.reduce((a,t) => a + t.items.filter(i =>  i.done).length, 0);
  const totalOpen  = trips.reduce((a,t) => a + t.items.filter(i => !i.done).length, 0);
  const totalKarin = trips.reduce((a,t) => a + t.expenses.reduce((s,e) => s + fmtN(e.karin), 0), 0);
  const totalAll   = trips.reduce((a,t) => a + t.expenses.reduce((s,e) => s + fmtN(e.total), 0), 0);

  if (loading) {
    return (
      <div style={{ background:"#0f0f0f", minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center" }}>
        <div style={{ color:"#555", fontSize:13, fontFamily:"Georgia,serif" }}>Laden…</div>
      </div>
    );
  }

  return (
    <div style={{ position:"relative", minHeight:"100vh" }}>
      <div style={{ fontFamily:"Georgia,'Times New Roman',serif", background:"#0f0f0f", minHeight:"100vh", padding:"28px 16px 48px", color:"#f0ede8" }}>

        {/* Header */}
        <div style={{ textAlign:"center", marginBottom:32 }}>
          <div style={{ fontSize:10, letterSpacing:6, color:"#555", textTransform:"uppercase", marginBottom:6 }}>Reiseplanung 2026</div>
          <h1 style={{ fontSize:30, fontWeight:400, margin:"0 0 16px", color:"#f0ede8", letterSpacing:1 }}>Karin's Trip Tracker</h1>
          <div style={{ display:"flex", justifyContent:"center", gap:14, flexWrap:"wrap", alignItems:"stretch" }}>
            <Stat label="Trips"        value={trips.length} color="#e85d04" />
            <Sep/><Stat label="Offen"        value={totalOpen}  color={totalOpen>0?"#f4a261":"#52b788"} />
            <Sep/><Stat label="Erledigt"     value={totalDone}  color="#52b788" />
            {totalAll>0 && <><Sep/><Stat label="Gesamt" value={`€ ${fmtEur(totalAll)}`} color="#888" /></>}
            <Sep/><Stat label="Kosten Karin" value={`€ ${fmtEur(totalKarin)}`} color="#34d399" />
          </div>
          <div style={{ marginTop:14, display:"flex", alignItems:"center", justifyContent:"center", gap:10 }}>
            <span style={{ fontSize:11, color:"#3a3a3a" }}>{user.email}</span>
            <button
              onClick={onSignOut}
              style={{ background:"transparent", border:"1px solid #222", borderRadius:5, color:"#3a3a3a", padding:"4px 10px", cursor:"pointer", fontSize:11, fontFamily:"inherit" }}
            >
              Abmelden
            </button>
          </div>
        </div>

        {/* Cards */}
        <div style={{ display:"flex", flexDirection:"column", gap:14, maxWidth:700, margin:"0 auto" }}>
          {trips.map(trip => {
            const {d, tot, pct} = prog(trip.items);
            const days      = daysUntil(trip.dateRange.start);
            const isOpen    = expanded === trip.id;
            const open      = trip.items.filter(i => !i.done);
            const karinSum  = trip.expenses.reduce((s,e) => s + fmtN(e.karin), 0);
            const gesamtSum = trip.expenses.reduce((s,e) => s + fmtN(e.total), 0);
            const tab       = tabs[trip.id] || "checklist";
            const ne        = newExp[trip.id] || {};
            return (
              <div key={trip.id} style={{ background:"#1a1a1a", border:`1px solid ${isOpen?trip.color:"#2a2a2a"}`, borderRadius:12, overflow:"hidden" }}>

                {/* Card header */}
                <div style={{ padding:"18px 20px", display:"flex", alignItems:"center", gap:14, cursor:"pointer" }} onClick={()=>setExpanded(isOpen?null:trip.id)}>
                  <div style={{ fontSize:24, minWidth:32, textAlign:"center" }}>{trip.icon}</div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:"flex", alignItems:"baseline", gap:10, flexWrap:"wrap" }}>
                      <span style={{ fontSize:16, fontWeight:600, color:"#f0ede8" }}>{trip.name}</span>
                      {days>0   && <span style={{ fontSize:10, color:trip.color, letterSpacing:1, fontFamily:"monospace" }}>in {days} Tagen</span>}
                      {days<=0 && days>-14 && <span style={{ fontSize:10, color:"#52b788" }}>abgeschlossen</span>}
                    </div>
                    <div style={{ fontSize:12, color:"#888", marginTop:2 }}>{trip.dates}</div>
                    <div style={{ fontSize:11, color:"#555", marginTop:1 }}>{trip.transport}</div>
                  </div>
                  <div style={{ textAlign:"right", flexShrink:0 }}>
                    <div style={{ fontSize:18, fontWeight:700, color:pct===100?"#52b788":"#f4a261" }}>{pct}%</div>
                    <div style={{ fontSize:11, color:"#555" }}>{d}/{tot}</div>
                    {karinSum>0 && <div style={{ fontSize:11, color:"#34d399", marginTop:2 }}>Karin € {fmtEur(karinSum)}</div>}
                  </div>
                </div>

                {/* Progress bar */}
                <div style={{ height:3, background:"#222" }}>
                  <div style={{ height:"100%", width:`${pct}%`, background:trip.color, transition:"width 0.4s" }} />
                </div>

                {/* Collapsed preview */}
                {!isOpen && (
                  <div style={{ padding:"10px 20px 14px" }}>
                    {open.length>0
                      ? open.map(i=><div key={i.id} style={{ fontSize:12, color:"#f4a261", padding:"2px 0", display:"flex", gap:8 }}><span>▸</span><span>{i.text}</span></div>)
                      : <div style={{ fontSize:12, color:"#52b788" }}>✓ Alles erledigt</div>
                    }
                  </div>
                )}

                {/* Expanded */}
                {isOpen && (
                  <div onClick={e=>e.stopPropagation()}>
                    {/* Tab bar */}
                    <div style={{ display:"flex", borderBottom:"1px solid #222", padding:"0 20px", alignItems:"center" }}>
                      {[["checklist","Checklist"],["budget","Ausgaben"]].map(([k,l])=>(
                        <button key={k} onClick={()=>setTabs(p=>({...p,[trip.id]:k}))} style={{ background:"none", border:"none", color:tab===k?trip.color:"#555", padding:"9px 14px 8px", cursor:"pointer", fontSize:12, fontFamily:"inherit", borderBottom:tab===k?`2px solid ${trip.color}`:"2px solid transparent", marginBottom:-1 }}>{l}</button>
                      ))}
                      <div style={{ flex:1 }} />
                      {delId===trip.id
                        ? <div style={{ display:"flex", gap:8, alignItems:"center", fontSize:12 }}>
                            <span style={{ color:"#666" }}>Löschen?</span>
                            <button onClick={()=>doDelete(trip.id)} style={{ background:"#7f1d1d", border:"none", borderRadius:4, color:"#fca5a5", padding:"3px 10px", cursor:"pointer", fontSize:12, fontFamily:"inherit" }}>Ja</button>
                            <button onClick={()=>setDelId(null)} style={{ background:"#222", border:"none", borderRadius:4, color:"#666", padding:"3px 10px", cursor:"pointer", fontSize:12, fontFamily:"inherit" }}>Nein</button>
                          </div>
                        : <button onClick={()=>setDelId(trip.id)} style={{ background:"none", border:"none", color:"#333", cursor:"pointer", fontSize:12, fontFamily:"inherit", padding:"8px 0" }}>Löschen</button>
                      }
                    </div>

                    {/* Checklist tab */}
                    {tab==="checklist" && (
                      <div style={{ padding:"14px 20px 18px" }}>
                        {trip.items.map(item=>(
                          <div key={item.id} style={{ display:"flex", alignItems:"flex-start", gap:12, padding:"8px 0", borderBottom:"1px solid #1e1e1e" }}>
                            <div onClick={()=>toggle(trip.id,item.id)} style={{ width:18, height:18, borderRadius:4, border:`2px solid ${item.done?trip.color:"#3a3a3a"}`, background:item.done?trip.color:"transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, marginTop:2, cursor:"pointer" }}>
                              {item.done && <span style={{ color:"#fff", fontSize:11, fontWeight:700 }}>✓</span>}
                            </div>
                            <span onClick={()=>toggle(trip.id,item.id)} style={{ flex:1, fontSize:13, color:item.done?"#444":"#e0dbd4", textDecoration:item.done?"line-through":"none", cursor:"pointer", lineHeight:1.5 }}>{item.text}</span>
                            <button onClick={()=>delItem(trip.id,item.id)} style={{ background:"none", border:"none", color:"#333", cursor:"pointer", fontSize:16, padding:"0 4px", lineHeight:1, flexShrink:0 }}>×</button>
                          </div>
                        ))}
                        <div style={{ display:"flex", gap:8, marginTop:12 }}>
                          <input value={niText[trip.id]||""} onChange={e=>setNiText(p=>({...p,[trip.id]:e.target.value}))} onKeyDown={e=>e.key==="Enter"&&addItem(trip.id)} placeholder="Neuer Eintrag…" style={{...IS,flex:1,padding:"8px 12px",fontSize:13}}/>
                          <button onClick={()=>addItem(trip.id)} style={{ background:trip.color, border:"none", borderRadius:6, color:"#fff", padding:"8px 14px", cursor:"pointer", fontSize:12, fontFamily:"inherit", whiteSpace:"nowrap" }}>+ Add</button>
                        </div>
                      </div>
                    )}

                    {/* Budget tab */}
                    {tab==="budget" && (
                      <div style={{ padding:"14px 20px 18px" }}>
                        <div style={{ display:"grid", gridTemplateColumns:"1fr 90px 90px 24px", gap:"0 8px", marginBottom:6 }}>
                          <span style={{ fontSize:10, color:"#555", letterSpacing:1, textTransform:"uppercase" }}>Posten</span>
                          <span style={{ fontSize:10, color:"#555", letterSpacing:1, textTransform:"uppercase", textAlign:"right" }}>Gesamt</span>
                          <span style={{ fontSize:10, color:"#34d399", letterSpacing:1, textTransform:"uppercase", textAlign:"right" }}>Karin</span>
                          <span/>
                        </div>
                        {trip.expenses.map(ex=>(
                          <div key={ex.id} style={{ display:"grid", gridTemplateColumns:"1fr 90px 90px 24px", gap:"0 8px", padding:"6px 0", borderBottom:"1px solid #1e1e1e", alignItems:"center" }}>
                            <span style={{ fontSize:13, color:"#e0dbd4", minWidth:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{ex.label}</span>
                            <input type="number" value={ex.total===0?"":ex.total} onChange={e=>updateExp(trip.id,ex.id,"total",e.target.value)}
                              placeholder="–" style={{ ...IS, textAlign:"right" }} />
                            <input type="number" value={ex.karin===0?"":ex.karin} onChange={e=>updateExp(trip.id,ex.id,"karin",e.target.value)}
                              placeholder="–" style={{ ...IS, textAlign:"right", borderColor:"#2d4a2d" }} />
                            <button onClick={()=>delExp(trip.id,ex.id)} style={{ background:"none", border:"none", color:"#333", cursor:"pointer", fontSize:16, padding:0, lineHeight:1, textAlign:"center" }}>×</button>
                          </div>
                        ))}
                        <div style={{ display:"grid", gridTemplateColumns:"1fr 90px 90px 24px", gap:"0 8px", padding:"8px 0 4px", borderTop:"1px solid #2a2a2a", marginTop:4 }}>
                          <span style={{ fontSize:12, color:"#555" }}>Summe</span>
                          <span style={{ fontSize:12, color:"#888", textAlign:"right", fontFamily:"monospace" }}>{gesamtSum>0?`€ ${fmtEur(gesamtSum)}`:"–"}</span>
                          <span style={{ fontSize:12, fontWeight:600, color:"#34d399", textAlign:"right", fontFamily:"monospace" }}>{gesamtSum>0||karinSum>0?`€ ${fmtEur(karinSum)}`:"–"}</span>
                          <span/>
                        </div>
                        <div style={{ display:"grid", gridTemplateColumns:"1fr 90px 90px 24px", gap:"0 8px", marginTop:10 }}>
                          <input value={ne.label||""} onChange={e=>setNewExp(p=>({...p,[trip.id]:{...ne,label:e.target.value}}))} placeholder="Neuer Posten…" style={{ ...IS, padding:"7px 8px" }}/>
                          <input type="number" value={ne.total||""} onChange={e=>setNewExp(p=>({...p,[trip.id]:{...ne,total:e.target.value}}))} placeholder="Gesamt" style={{ ...IS, textAlign:"right", padding:"7px 8px" }}/>
                          <input type="number" value={ne.karin||""} onChange={e=>setNewExp(p=>({...p,[trip.id]:{...ne,karin:e.target.value}}))} onKeyDown={e=>e.key==="Enter"&&addExp(trip.id)} placeholder="Karin" style={{ ...IS, textAlign:"right", padding:"7px 8px", borderColor:"#2d4a2d" }}/>
                          <button onClick={()=>addExp(trip.id)} style={{ background:trip.color, border:"none", borderRadius:5, color:"#fff", cursor:"pointer", fontSize:16, fontWeight:500, lineHeight:1, textAlign:"center" }}>+</button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Add trip */}
          <button onClick={()=>setShowAdd(true)}
            style={{ background:"transparent", border:"1px dashed #2a2a2a", borderRadius:12, color:"#444", padding:"16px", cursor:"pointer", fontSize:13, fontFamily:"inherit" }}
            onMouseEnter={e=>{e.currentTarget.style.borderColor="#555";e.currentTarget.style.color="#888";}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor="#2a2a2a";e.currentTarget.style.color="#444";}}>
            + Neue Reise hinzufügen
          </button>
        </div>
        <div style={{ textAlign:"center", marginTop:36, fontSize:10, color:"#2a2a2a", letterSpacing:2 }}>KARIN HOLZER · REISEPLANUNG 2026</div>
      </div>

      {/* Add-trip modal */}
      {showAdd && (
        <div style={{ position:"absolute", top:0, left:0, right:0, minHeight:"100%", background:"rgba(0,0,0,0.88)", display:"flex", alignItems:"flex-start", justifyContent:"center", zIndex:50, padding:"48px 16px 40px" }}
          onClick={()=>setShowAdd(false)}>
          <div style={{ background:"#1a1a1a", borderRadius:14, padding:"24px 28px", maxWidth:460, width:"100%", border:"1px solid #333", fontFamily:"Georgia,serif" }}
            onClick={e=>e.stopPropagation()}>
            <h2 style={{ margin:"0 0 20px", fontSize:17, fontWeight:400, color:"#f0ede8" }}>Neue Reise</h2>
            <div style={{ display:"flex", flexDirection:"column", gap:13 }}>
              <Field label="Name"><input value={nt.name} onChange={e=>setNt(p=>({...p,name:e.target.value}))} placeholder="z.B. Silverstone F1" style={{...IS,padding:"8px 12px",fontSize:13}}/></Field>
              <Field label="Anzeige-Datum"><input value={nt.dates} onChange={e=>setNt(p=>({...p,dates:e.target.value}))} placeholder="z.B. 10.–14.09.2026" style={{...IS,padding:"8px 12px",fontSize:13}}/></Field>
              <div style={{ display:"flex", gap:10 }}>
                <Field label="Start" style={{flex:1}}><input type="date" value={nt.start} onChange={e=>setNt(p=>({...p,start:e.target.value}))} style={{...IS,padding:"8px 12px",fontSize:13}}/></Field>
                <Field label="Ende"  style={{flex:1}}><input type="date" value={nt.end}   onChange={e=>setNt(p=>({...p,end:e.target.value}))}   style={{...IS,padding:"8px 12px",fontSize:13}}/></Field>
              </div>
              <Field label="Transport"><input value={nt.transport} onChange={e=>setNt(p=>({...p,transport:e.target.value}))} placeholder="z.B. Flug Wien–London" style={{...IS,padding:"8px 12px",fontSize:13}}/></Field>
              <div style={{ display:"flex", gap:16 }}>
                <Field label="Icon" style={{flex:1}}>
                  <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
                    {ICONS.map(ic=><button key={ic} onClick={()=>setNt(p=>({...p,icon:ic}))} style={{fontSize:18,background:nt.icon===ic?"#2a2a2a":"transparent",border:`1px solid ${nt.icon===ic?"#555":"#222"}`,borderRadius:6,padding:"3px 6px",cursor:"pointer"}}>{ic}</button>)}
                  </div>
                </Field>
                <Field label="Farbe" style={{flex:1}}>
                  <div style={{display:"flex",gap:6,flexWrap:"wrap",paddingTop:2}}>
                    {COLORS.map(c=><button key={c} onClick={()=>setNt(p=>({...p,color:c}))} style={{width:24,height:24,borderRadius:"50%",background:c,border:`3px solid ${nt.color===c?"#fff":"transparent"}`,cursor:"pointer"}}/>)}
                  </div>
                </Field>
              </div>
            </div>
            <div style={{ display:"flex", gap:10, marginTop:20, justifyContent:"flex-end" }}>
              <button onClick={()=>setShowAdd(false)} style={{ background:"transparent", border:"1px solid #2a2a2a", borderRadius:8, color:"#666", padding:"9px 18px", cursor:"pointer", fontFamily:"inherit", fontSize:13 }}>Abbrechen</button>
              <button onClick={addTrip} disabled={!nt.name.trim()||!nt.start} style={{ background:nt.color, border:"none", borderRadius:8, color:"#fff", padding:"9px 18px", cursor:"pointer", fontFamily:"inherit", fontSize:13, opacity:(!nt.name.trim()||!nt.start)?0.4:1 }}>Hinzufügen</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
